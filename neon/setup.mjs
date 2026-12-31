// npm run neon:schema [-- --passwords]
//
// Applies this repo's schema and the forms app's (FORMS_REPO) to the Neon database.
// --passwords also gives viewer_app and forms_app new random passwords and saves their
// connection strings in neon/.env. Nothing secret is printed.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { ENV_FILE, need, owner } from './env.mjs'

const files = [new URL('schema.sql', import.meta.url), path.join(need('FORMS_REPO'), 'neon/schema.sql')]
const db = await owner()
try {
  for (const f of files) await db.query(`begin; ${fs.readFileSync(f, 'utf8')}; commit;`)
  console.log('Schema applied.')
  if (process.argv.includes('--passwords')) {
    let env = fs.readFileSync(ENV_FILE, 'utf8')
    for (const [role, name] of [['viewer_app', 'VIEWER_DATABASE_URL'], ['forms_app', 'FORMS_DATABASE_URL']]) {
      const password = crypto.randomBytes(24).toString('base64url')
      await db.query(`alter role ${role} password '${password}'`)
      const url = new URL(need('NEON_OWNER_URL'))
      url.username = role
      url.password = password
      // The sites use Neon's connection pooler.
      url.hostname = url.hostname.replace(/^(ep-[a-z0-9-]+?)(-pooler)?\./, '$1-pooler.')
      env = env.replace(new RegExp(`^${name}=.*\n?`, 'm'), '').trimEnd() + `\n${name}=${url}\n`
    }
    fs.writeFileSync(ENV_FILE, env, { mode: 0o600 })
    console.log('New passwords for viewer_app and forms_app; their connection strings are in neon/.env.')
  }
} finally {
  await db.end()
}
