import { as, configured } from './db.js'
import { sign } from './files.js'
import { openLink, Refused, sendLink, sessionOf, signIn, signOut, whoIs } from './session.js'

// The site's server: every address under /api. Who may read or change a row is decided by
// the database (row level security in neon/schema.sql), from the session cookie.

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

/** `set` clause for the allowed columns that are present in the body. */
function changes(body: Record<string, unknown>, allowed: readonly string[]) {
  const keys = allowed.filter((k) => k in body)
  if (!keys.length) throw new Refused('nothing to save', 400)
  return { set: keys.map((k, i) => `${k} = $${i + 2}`).join(', '), values: keys.map((k) => body[k]) }
}

function insert(table: string, body: Record<string, unknown>, allowed: readonly string[]) {
  const keys = allowed.filter((k) => k in body)
  return { text: `insert into ${table} (${keys.join(', ')}) values (${keys.map((_, i) => `$${i + 1}`).join(', ')})`, values: keys.map((k) => body[k]) }
}

const SHOWCASE = ['slug', 'title', 'label_a', 'label_b', 'is_default', 'due_date', 'term', 'slots', 'tile'] as const
const ENTRY = ['name', 'url_a', 'url_b', 'rot_a', 'rot_b', 'sort'] as const
const RELEASE = ['course', 'term', 'name', 'email', 'choice', 'show_on_viewer', 'show_in_program', 'agreed_name'] as const

const UPLOAD_MAX = 10 * 1024 * 1024
const PRIVATE_FOR = 600 // seconds a private image's address works

/** Changed rows, or a refusal: the database hides rows the caller may not change. */
const changed = (rows: unknown[]) => {
  if (!rows.length) throw new Refused('not allowed, or no longer there', 403)
  return json({ ok: true })
}

async function route(req: Request, path: string[], params: URLSearchParams, origin: string): Promise<Response> {
  const session = sessionOf(req)
  const body = async (): Promise<Record<string, unknown>> => {
    const b = await req.json().catch(() => null)
    if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Refused('bad request', 400)
    return b
  }
  const [what, id, more] = path

  switch (`${req.method} ${what}${path.length > 1 ? '/…' : ''}`) {
    // ---- sign-in ----
    case 'GET session':
      return json({ session: await whoIs(session) })
    case 'POST session':
      return json({ ok: true }, 200, { 'Set-Cookie': await signIn(req, (await body()).code) })
    case 'DELETE session':
      return json({ ok: true }, 200, { 'Set-Cookie': await signOut(req) })
    case 'POST session/…':
      if (id === 'send-link') return await sendLink(origin), json({ ok: true })
      if (id === 'open-link') return json({ ok: true }, 200, { 'Set-Cookie': await openLink(req, (await body()).token) })
      break

    // ---- showcases ----
    case 'GET showcases':
      // Chronological by due date: the course page reads as the course's progression.
      return json(await as(session, (q) => q('select * from showcases order by due_date asc nulls last, created_at')))
    case 'GET showcase': {
      const slug = params.get('slug')
      return json(
        await as(session, async (q) => {
          const [showcase] = slug
            ? await q<{ id: string }>('select * from showcases where slug = $1', [slug])
            : await q<{ id: string }>('select * from showcases where is_default')
          return showcase ? { showcase, entries: await q('select * from entries where showcase_id = $1 order by sort', [showcase.id]) } : null
        }),
      )
    }
    case 'POST showcases': {
      const { text, values } = insert('showcases', await body(), SHOWCASE)
      return json((await as(session, (q) => q(`${text} returning *`, values)))[0])
    }
    case 'PATCH showcases/…': {
      const { set, values } = changes(await body(), SHOWCASE)
      return changed(await as(session, (q) => q(`update showcases set ${set} where id = $1 returning id`, [id, ...values])))
    }
    case 'DELETE showcases/…':
      return changed(await as(session, (q) => q('delete from showcases where id = $1 returning id', [id])))

    // ---- entries ----
    case 'POST entries': {
      const { text, values } = insert('entries', await body(), ['showcase_id', ...ENTRY])
      return json((await as(session, (q) => q(`${text} returning *`, values)))[0])
    }
    case 'PATCH entries/…': {
      const { set, values } = changes(await body(), ENTRY)
      return changed(await as(session, (q) => q(`update entries set ${set} where id = $1 returning id`, [id, ...values])))
    }
    case 'DELETE entries/…':
      return changed(await as(session, (q) => q('delete from entries where id = $1 returning id', [id])))

    // ---- releases: a student on the roster may add one; only an admin may read or change them ----
    case 'POST releases': {
      const { text, values } = insert('releases', await body(), RELEASE)
      await as(session, (q) => q(text, values))
      return json({ ok: true })
    }
    case 'GET releases':
      return json(await as(session, (q) => q('select * from releases order by created_at desc')))
    case 'PATCH releases/…': {
      const { set, values } = changes(await body(), ['withdrawn_at'])
      return changed(await as(session, (q) => q(`update releases set ${set} where id = $1 returning id`, [id, ...values])))
    }

    // ---- private courses: rows only for the owner's session ----
    case 'GET private-courses':
      return json(session ? await as(session, (q) => q('select slug, code, title, term, description, assignments from private_courses order by sort')) : [])
    case 'GET private-work/…': {
      if (!session) return json(more ? null : [])
      if (more) return json((await as(session, (q) => q('select slug, name, title, sections from private_work where course = $1 and slug = $2', [id, more])))[0] ?? null)
      const columns = params.get('full') === '1' ? 'slug, name, title, sections' : 'slug, name, title'
      return json(await as(session, (q) => q(`select ${columns} from private_work where course = $1 order by sort`, [id])))
    }
    case 'POST private-files': {
      const { paths } = await body()
      if (!Array.isArray(paths) || paths.length > 2000 || !paths.every((p) => typeof p === 'string' && p.length < 500 && !p.split('/').includes('..'))) throw new Refused('bad request', 400)
      const [{ owner }] = await as(session, (q) => q<{ owner: boolean }>('select is_owner() as owner'))
      if (!owner) return json({})
      return json(Object.fromEntries(await Promise.all(paths.map(async (p: string) => [p, await sign('GET', 'private-work', p, PRIVATE_FOR)]))))
    }

    // ---- uploads: the browser sends the image straight to the public bucket ----
    case 'POST uploads': {
      const { path: file, type, size } = await body()
      if (!(await whoIs(session))?.admin) throw new Refused('sign in first')
      if (typeof type !== 'string' || !/^image\/[\w.+-]+$/.test(type)) throw new Refused('only images can be uploaded', 400)
      if (typeof size !== 'number' || !(size > 0 && size <= UPLOAD_MAX)) throw new Refused('images can be up to 10 MB', 400)
      if (typeof file !== 'string' || file.length > 300 || !/^[^/\\?#%]+\/[^/\\?#%]+$/.test(file) || file.includes('..')) throw new Refused('bad file name', 400)
      const headers = { 'Content-Type': type, 'Cache-Control': 'max-age=31536000' }
      return json({ upload: await sign('PUT', 'uploads', file, 300, { ...headers, 'Content-Length': String(size) }), headers, url: `/files/${encodeURI(file)}` })
    }
  }
  return json({ error: 'not found' }, 404)
}

/** One request to /api/<path>. */
export async function handle(req: Request, path: string): Promise<Response> {
  if (!configured()) return json({ error: 'no database configured', code: 'no-database' }, 503)
  const url = new URL(req.url)
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? url.host
  // Changes are accepted only from this site's own pages.
  const from = req.headers.get('origin')
  if (req.method !== 'GET' && (!from || !URL.canParse(from) || new URL(from).host !== host)) return json({ error: 'not allowed' }, 403)
  try {
    return await route(req, path.split('/').filter(Boolean), url.searchParams, from ?? `https://${host}`)
  } catch (e) {
    if (e instanceof Refused) return json({ error: e.message }, e.status)
    const code = (e as { code?: string }).code
    if (code === '42501') return json({ error: 'not allowed', code }, 403)
    if (code === '23505') return json({ error: 'that already exists', code }, 409)
    if (code?.startsWith('22') || code?.startsWith('23')) return json({ error: 'that can’t be saved', code }, 400)
    console.error('Request failed:', req.method, path.split('/')[0], (e as Error).message)
    return json({ error: 'something went wrong: try again' }, 500)
  }
}
