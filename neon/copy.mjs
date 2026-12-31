// npm run neon:copy [-- --check | --went-live]
//
// Copies the class sites' rows and files from Supabase to Neon and compares them. It only
// reads from Supabase. Run it as often as needed: each run makes Neon match Supabase, all
// tables in one transaction. --check compares without changing anything. --went-live copies
// nothing: it marks Neon as the live database, and from then on only --check runs.
//
// Prints table and bucket names, counts and checksums. Never rows, names or file paths.
import crypto from 'node:crypto'
import { AwsClient } from 'aws4fetch'
import { need, owner } from './env.mjs'

process.loadEnvFile(need('SUPABASE_ENV_FILE'))
const SUPABASE = need('SUPABASE_URL').replace(/\/+$/, '').replace(/\/rest\/v1$/, '')
const KEY = need('SUPABASE_SERVICE_ROLE_KEY')
const headers = { apikey: KEY, ...(KEY.startsWith('eyJ') ? { Authorization: `Bearer ${KEY}` } : {}) }

// Parents before children. The columns are the primary key, for reading page by page.
const course = (p) => [
  [`${p}course_students`, 'sid'], [`${p}midterm_review`, 'sid'], [`${p}midterm_feedback`, 'sid,k'],
  [`${p}final_review`, 'sid'], [`${p}final_feedback`, 'sid,k'], [`${p}course_work`, 'sid,item'],
  [`${p}form_codes`, 'form,email'], [`${p}form_code_attempts`, 'id'], [`${p}form_drafts`, 'id'],
]
const TABLES = [
  ['admins', 'email'], ['showcases', 'id'], ['entries', 'id'], ['releases', 'id'], ['private_courses', 'slug'], ['private_work', 'id'],
  ...course(''), ['meeting_bookings', 'slot'], ['meeting_events', 'id'], ['meeting_sync', 'id'], ...course('sp27_prototyping_'),
]
const SEQUENCES = ['form_code_attempts', 'meeting_events', 'sp27_prototyping_form_code_attempts']
const BUCKETS = ['uploads', 'midterm-zines', 'final-media', 'private-work']
// Images in the public bucket are saved in entries as full addresses. On Neon they are /files/…,
// an address on the site itself, forwarded to the bucket by vercel.json.
const OLD_FILES = `${SUPABASE}/storage/v1/object/public/uploads/`
const NEW_FILES = '/files/'

const check = process.argv.includes('--check')
let bad = 0
const report = (ok, line) => {
  if (!ok) bad++
  console.log(`${ok ? 'ok ' : 'NO '} ${line}`)
}

async function get(url, init = {}) {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { ...init, headers: { ...headers, ...init.headers } }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }))
    if (res.ok) return res
    if (i === 3 || (res.status >= 400 && res.status < 500 && res.status !== 429)) throw new Error(`Supabase answered ${res.status} for ${new URL(url).pathname.split('/').slice(0, 6).join('/')}`)
    await new Promise((r) => setTimeout(r, 500 * 2 ** i))
  }
}

/** Every row of a table as JSON text, untouched by JavaScript's number parsing. */
async function readTable(table, key) {
  const pages = []
  for (let from = 0, total = 1; from < total; from += 1000) {
    const res = await get(`${SUPABASE}/rest/v1/${table}?select=*&order=${key}&limit=1000&offset=${from}`, { headers: { Prefer: 'count=exact' } })
    total = Number(res.headers.get('content-range').split('/')[1])
    pages.push(await res.text())
  }
  return pages
}

/** The source rows as they should be on Neon, in a temporary table. */
async function stage(db, table, pages) {
  await db.query(`create temp table src (like public.${table})`)
  for (const p of pages) await db.query(`insert into src select * from jsonb_populate_recordset(null::public.${table}, $1::jsonb)`, [p])
  // Nothing may be lost in reading: the staged rows must give back the same JSON.
  let n = 0
  for (const p of pages) n += (await db.query(`select count(*)::int n from (select value from jsonb_array_elements($1::jsonb) except all select to_jsonb(s) from src s) x`, [p])).rows[0].n
  if (table === 'entries')
    await db.query('update src set url_a = replace(url_a, $1, $2), url_b = replace(url_b, $1, $2)', [OLD_FILES, NEW_FILES])
  return n
}

const SUM = (t) => `select count(*)::int n, coalesce(md5(string_agg(md5(t::text), '' order by md5(t::text))), '-') sum from ${t} t`

async function copyRows(db) {
  await db.query('begin')
  await db.query("set local timezone = 'UTC'")
  const source = new Map()
  for (const [t, key] of TABLES) source.set(t, await readTable(t, key))
  if (!check) await db.query(`truncate ${[...TABLES.map(([t]) => `public.${t}`), 'private.roster'].join(', ')}`)
  for (const [t] of TABLES) {
    const lost = await stage(db, t, source.get(t))
    if (!check) await db.query(`insert into public.${t} select * from src`)
    const a = (await db.query(SUM('src'))).rows[0]
    const b = (await db.query(SUM(`public.${t}`))).rows[0]
    report(!lost && a.n === b.n && a.sum === b.sum, `${t}: ${a.n} rows in Supabase, ${b.n} on Neon, checksum ${b.sum.slice(0, 12)}`)
    await db.query('drop table src')
  }
  // The roster is in a schema Supabase's API does not serve. It was filled from the midterm
  // codes; compare its checksum with Supabase's (query in NEON-MIGRATION.md).
  if (!check) {
    await db.query(`insert into private.roster (email) select distinct lower(email) from public.form_codes where form = 'midterm'`)
    for (const t of SEQUENCES) await db.query(`select setval('public.${t}_id_seq', greatest((select max(id) from public.${t}), 1), exists (select 1 from public.${t}))`)
    await db.query(`insert into private.accounts (email) values ('kevin@orpiment.studio') on conflict do nothing`)
  }
  const r = (await db.query(`select count(*)::int n, md5(string_agg(email, ',' order by email)) sum from private.roster`)).rows[0]
  console.log(`    private.roster: ${r.n} rows on Neon, checksum ${r.sum} (compare by hand)`)
  if (bad) {
    await db.query('rollback')
    throw new Error('The rows do not match. Nothing was changed on Neon.')
  }
  await db.query('commit')
}

// ---------- files ----------

const s3 = new AwsClient({ accessKeyId: need('S3_ACCESS_KEY_ID'), secretAccessKey: need('S3_SECRET_ACCESS_KEY'), region: need('S3_REGION'), service: 's3' })
const enc = (p) => p.split('/').map((s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join('/')
const neonUrl = (bucket, path) => `${need('S3_ENDPOINT')}/${bucket}/${enc(path)}`
const md5 = (b) => crypto.createHash('md5').update(b).digest('hex')

async function listSupabase(bucket, prefix = '') {
  const out = []
  for (let offset = 0; ; offset += 1000) {
    const res = await get(`${SUPABASE}/storage/v1/object/list/${bucket}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }),
    })
    const items = await res.json()
    for (const i of items) {
      const path = prefix ? `${prefix}/${i.name}` : i.name
      if (i.id === null) out.push(...(await listSupabase(bucket, path)))
      else out.push({ path, size: i.metadata.size, type: i.metadata.mimetype, cache: i.metadata.cacheControl })
    }
    if (items.length < 1000) return out
  }
}

const xml = (s) => s.replace(/&(lt|gt|quot|apos|amp|#(\d+)|#x([\da-f]+));/gi, (_, n, d, h) => (d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[n]))

async function listNeon(bucket) {
  const out = new Map()
  for (let token = ''; ; ) {
    const res = await s3.fetch(`${need('S3_ENDPOINT')}/${bucket}?list-type=2${token && `&continuation-token=${encodeURIComponent(token)}`}`)
    const body = await res.text()
    if (!res.ok) throw new Error(`Neon answered ${res.status} listing ${bucket}`)
    for (const [, c] of body.matchAll(/<Contents>(.*?)<\/Contents>/gs))
      out.set(xml(c.match(/<Key>(.*?)<\/Key>/s)[1]), { size: Number(c.match(/<Size>(\d+)/)[1]), etag: xml(c.match(/<ETag>(.*?)<\/ETag>/s)[1]).replaceAll('"', '') })
    token = xml(body.match(/<NextContinuationToken>(.*?)</)?.[1] ?? '')
    if (!token) return out
  }
}

async function pool(items, n, fn) {
  const queue = [...items]
  await Promise.all(Array.from({ length: n }, async () => { while (queue.length) await fn(queue.shift()) }))
}

async function copyFiles(bucket) {
  const source = await listSupabase(bucket)
  const there = await listNeon(bucket)
  const paths = new Set(source.map((f) => f.path))
  let sent = 0
  let wrong = 0
  await pool(source, 8, async (f) => {
    // Every file is read from Supabase and compared with what Neon returns, byte for byte (by SHA-256).
    const bytes = Buffer.from(await (await get(`${SUPABASE}/storage/v1/object/${bucket}/${enc(f.path)}`)).arrayBuffer())
    const same = there.get(f.path)?.size === bytes.length && there.get(f.path)?.etag === md5(bytes)
    if (!same && !check) {
      const put = await s3.fetch(neonUrl(bucket, f.path), { method: 'PUT', body: bytes, headers: { 'Content-Type': f.type, 'Cache-Control': f.cache || 'max-age=3600' } })
      if (!put.ok) throw new Error(`Neon answered ${put.status} for a file in ${bucket}`)
      sent++
    }
    const back = await s3.fetch(neonUrl(bucket, f.path))
    const sha = (b) => crypto.createHash('sha256').update(b).digest('hex')
    if (bytes.length !== f.size || !back.ok || back.headers.get('content-type') !== f.type || sha(Buffer.from(await back.arrayBuffer())) !== sha(bytes)) wrong++
  })
  // A file deleted from Supabase since the last copy.
  const extra = [...there.keys()].filter((k) => !paths.has(k))
  if (!check) for (const k of extra) await s3.fetch(neonUrl(bucket, k), { method: 'DELETE' })
  const now = await listNeon(bucket)
  const total = (l) => l.reduce((n, f) => n + f.size, 0)
  report(!wrong && now.size === source.length && total([...now.values()]) === total(source), `${bucket}: ${source.length} files, ${total(source)} bytes in Supabase; ${now.size} files, ${total([...now.values()])} bytes on Neon; ${sent} sent, ${wrong} differ`)
}

const db = await owner()
try {
  if (process.argv.includes('--went-live')) {
    await db.query('insert into private.went_live default values')
    console.log('Marked as live: this script will not copy again.')
    process.exit()
  }
  if (!check && (await db.query('select 1 from private.went_live')).rowCount) throw new Error('Neon is the live database now: copying again would overwrite new work. Nothing was changed.')
  await copyRows(db)
  for (const b of BUCKETS) await copyFiles(b)
  if (bad) throw new Error('The files do not match. Run it again.')
  console.log(check ? 'Neon matches Supabase.' : 'Copied. Neon matches Supabase.')
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  await db.end()
}
