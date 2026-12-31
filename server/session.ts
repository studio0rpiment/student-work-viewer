import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { as } from './db.js'

/** The one account that signs in at /edit. */
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'kevin@orpiment.studio'
const COOKIE = 'gw_session'
const DAYS = 30
const LINK_MINUTES = 30
const LINKS = 3
// Wrong codes: 5 per address in 15 minutes, 100 an hour from everywhere. The emailed link still works.
const PER_KEY = 5
const GLOBAL = 100

export class Refused extends Error {
  constructor(message: string, readonly status = 401) {
    super(message)
  }
}

const hash = (token: string) => createHash('sha256').update(token).digest('hex')
const newToken = () => randomBytes(32).toString('base64url')

/** The request's session, as the database knows it (a hash), or null. */
export function sessionOf(req: Request): string | null {
  const token = req.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`))?.[1]
  return token ? hash(token) : null
}

function cookie(req: Request, token: string, seconds: number): string {
  const secure = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.get('host') ?? '') ? '' : '; Secure'
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure}`
}

export interface Session {
  email: string
  admin: boolean
}

export async function whoIs(session: string | null): Promise<Session | null> {
  if (!session) return null
  const [row] = await as(session, (q) => q<{ email: string | null; admin: boolean }>('select private.session_email() as email, is_admin() as admin'))
  return row.email ? { email: row.email, admin: row.admin } : null
}

/** scrypt$<salt>$<hash>, written by neon/set-code.mjs. */
async function matches(code: string, stored: string | null): Promise<boolean> {
  const [, salt, want] = (stored ?? 'scrypt$AAAA$AAAA').split('$')
  const expected = Buffer.from(want, 'base64url')
  const got = await new Promise<Buffer>((ok, no) =>
    scrypt(code, Buffer.from(salt, 'base64url'), 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))),
  )
  return got.length === expected.length && timingSafeEqual(got, expected)
}

/** Starts a session and returns its cookie. */
async function start(req: Request, email: string): Promise<string> {
  const token = newToken()
  await as(null, async (q) => {
    await q('delete from private.sessions where expires_at < now()')
    await q(`insert into private.sessions (token_hash, email, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [hash(token), email, DAYS])
  })
  return cookie(req, token, DAYS * 86400)
}

export async function signIn(req: Request, code: unknown): Promise<string> {
  if (typeof code !== 'string' || !code || code.length > 200) throw new Refused('wrong code')
  const key = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'
  // The try is counted before the code is checked, so many at once can't slip past the limit.
  const stored = await as(null, async (q) => {
    const [n] = await q<{ mine: number; all: number }>(
      `select count(*) filter (where key = $1 and at > now() - interval '15 minutes')::int as mine, count(*)::int as all
       from private.sign_in_attempts where at > now() - interval '1 hour'`,
      [key],
    )
    if (n.mine >= PER_KEY || n.all >= GLOBAL) throw new Refused('too many tries: wait 15 minutes, or use the emailed link', 429)
    await q('insert into private.sign_in_attempts (key) values ($1)', [key])
    return (await q<{ code_hash: string | null }>('select code_hash from private.accounts where email = $1', [ADMIN_EMAIL]))[0]?.code_hash ?? null
  })
  if (!(await matches(code, stored))) throw new Refused('wrong code')
  await as(null, (q) => q(`delete from private.sign_in_attempts where key = $1 or at < now() - interval '1 day'`, [key]))
  return start(req, ADMIN_EMAIL)
}

export async function signOut(req: Request): Promise<string> {
  const session = sessionOf(req)
  if (session) await as(null, (q) => q('delete from private.sessions where token_hash = $1', [session]))
  return cookie(req, '', 0)
}

/** Emails ADMIN_EMAIL a link that signs in once. At most one a minute, and LINKS unused at a time. */
export async function sendLink(origin: string): Promise<void> {
  const token = newToken()
  const send = await as(null, async (q) => {
    await q('delete from private.sign_in_links where expires_at < now()')
    const [n] = await q<{ last: number; all: number }>(
      `select count(*) filter (where created_at > now() - interval '1 minute')::int as last, count(*)::int as all from private.sign_in_links`,
    )
    if (n.last || n.all >= LINKS) return false
    await q(`insert into private.sign_in_links (token_hash, email, expires_at) values ($1, $2, now() + make_interval(mins => $3))`, [hash(token), ADMIN_EMAIL, LINK_MINUTES])
    return true
  })
  if (!send) throw new Refused('a link was just sent: check your email', 429)
  const link = `${origin}/edit?link=${token}`
  // Only the live site sends email.
  if (process.env.VERCEL_ENV !== 'production') {
    if (!process.env.VERCEL_ENV) console.log(`[sign-in] link, not emailed: ${link}`)
    return
  }
  const { RESEND_API_KEY, MAIL_FROM } = process.env
  if (!RESEND_API_KEY || !MAIL_FROM) throw new Error('Email is not configured')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: MAIL_FROM,
      to: [ADMIN_EMAIL],
      subject: 'Sign in to the class sites',
      text: `Open this link to sign in. It works once, for ${LINK_MINUTES} minutes.\n\n${link}\n\nIf you did not ask for it, ignore this email.`,
    }),
  })
  if (!res.ok) throw new Error(`Resend answered ${res.status}`)
}

export async function openLink(req: Request, token: unknown): Promise<string> {
  const [row] =
    typeof token === 'string' && token.length < 100
      ? await as(null, (q) => q<{ email: string }>('delete from private.sign_in_links where token_hash = $1 and expires_at > now() returning email', [hash(token)]))
      : []
  if (!row) throw new Refused('that link has expired or was already used')
  return start(req, row.email)
}
