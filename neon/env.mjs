// Settings for the scripts in this folder, from neon/.env (git-ignored; see neon/.env.example).
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

export const ENV_FILE = fileURLToPath(new URL('.env', import.meta.url))
if (fs.existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)

export function need(name) {
  const v = process.env[name]?.trim()
  if (!v) throw new Error(`${name} is missing from neon/.env`)
  return v
}

/** Connected as the tables' owner: for these scripts only, never for the sites. */
export async function owner() {
  const db = new pg.Client({ connectionString: need('NEON_OWNER_URL') })
  await db.connect()
  return db
}
