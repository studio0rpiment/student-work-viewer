/** A refused or failed request. `code` is the database's or server's reason, when it gave one. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message)
  }
}

/** One request to this site's own server (server/app.ts). The session cookie goes along by itself. */
export async function api<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    method,
    ...(body !== undefined && { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(data?.error ?? `something went wrong (${res.status})`, res.status, data?.code)
  return data as T
}

/** True when the server has no database: the app then shows src/data/students.json, read-only. */
export const isUnconfigured = (e: unknown) => e instanceof ApiError && e.code === 'no-database'
