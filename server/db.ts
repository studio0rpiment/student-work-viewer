import { attachDatabasePool } from '@vercel/functions'
import pg from 'pg'

// Dates stay text, in the ISO form the pages expect (2026-12-10T15:00:00.123+00:00).
const iso = (v: string) => v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')
pg.types.setTypeParser(pg.types.builtins.TIMESTAMPTZ, iso)
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v)

let pool: pg.Pool | undefined

export const configured = () => !!process.env.DATABASE_URL

function connections(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 5000 })
    // An idle connection dropped by the database must not stop the server.
    pool.on('error', (e) => console.error('Idle database connection failed:', e.message))
    attachDatabasePool(pool)
  }
  return pool
}

export type Query = <T>(text: string, values?: unknown[]) => Promise<T[]>

/**
 * Run queries as one session, or as a signed-out visitor when `session` is null. The
 * database's row level security reads app.session and decides what this caller may see
 * and change (neon/schema.sql). The setting ends with the transaction.
 */
export async function as<R>(session: string | null, run: (q: Query) => Promise<R>): Promise<R> {
  const client = await connections().connect()
  let broken: Error | undefined
  try {
    await client.query('begin')
    await client.query("select set_config('app.session', $1, true)", [session ?? ''])
    const result = await run(async <T>(text: string, values: unknown[] = []) => (await client.query(text, values)).rows as T[])
    await client.query('commit')
    return result
  } catch (e) {
    await client.query('rollback').catch((err: Error) => (broken = err))
    throw e
  } finally {
    client.release(broken)
  }
}
