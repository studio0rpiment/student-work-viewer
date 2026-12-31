// npm run set-code
//
// Sets the sign-in code for /edit. Asks for it without showing it, stores only a scrypt
// hash, and signs every browser out.
import { randomBytes, scryptSync } from 'node:crypto'
import { owner } from './env.mjs'

const EMAIL = process.env.ADMIN_EMAIL || 'kevin@orpiment.studio'

/** One line from the keyboard, not shown. */
const ask = (question) =>
  new Promise((done) => {
    process.stdout.write(question)
    let line = ''
    process.stdin.setRawMode?.(true)
    process.stdin.setEncoding('utf8').resume()
    const read = (chunk) => {
      for (const c of chunk) {
        if (c === '\u0003') process.exit(1)
        if (c === '\r' || c === '\n') {
          process.stdin.off('data', read).pause()
          process.stdin.setRawMode?.(false)
          process.stdout.write('\n')
          return done(line)
        }
        line = c === '\u007f' ? line.slice(0, -1) : line + c
      }
    }
    process.stdin.on('data', read)
  })

if (!process.stdin.isTTY) {
  console.error('Run this in a terminal: it asks for the code.')
  process.exit(1)
}
const code = (await ask('New code: ')).trim()
if (code.length < 10) {
  console.error('Use at least 10 characters.')
  process.exit(1)
}
if (code !== (await ask('Again: ')).trim()) {
  console.error('The two codes differ. Nothing was changed.')
  process.exit(1)
}
const salt = randomBytes(16)
const hash = `scrypt$${salt.toString('base64url')}$${scryptSync(code, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('base64url')}`
const db = await owner()
await db.query('insert into private.accounts (email, code_hash, set_at) values ($1, $2, now()) on conflict (email) do update set code_hash = excluded.code_hash, set_at = now()', [EMAIL, hash])
await db.query('delete from private.sessions where email = $1', [EMAIL])
await db.end()
console.log('The new code works now. Every browser was signed out.')
