import { api, isUnconfigured } from './api'
import students from '../data/students.json'
import type { Entry, Release, ReleaseInput, Showcase } from '../types'

export interface Loaded {
  showcase: Showcase
  entries: Entry[]
  /** true when served from students.json (no database configured). */
  fallback: boolean
}

/** The bundled JSON, shaped like a showcase so the UI has one code path. */
function fromJson(): Loaded {
  const showcase: Showcase = {
    id: 'local',
    slug: 'local',
    title: 'Slop vs. MCP + Skill',
    label_a: 'slop',
    label_b: 'mcp+skill',
    is_default: true,
    due_date: '2026-09-22',
    term: 'F26',
    slots: 2,
    tile: 22,
  }
  const entries: Entry[] = (students as { name: string; slop: string; mcp: string }[]).map((s, i) => ({
    id: `local-${i}`,
    showcase_id: 'local',
    name: s.name,
    url_a: s.slop,
    url_b: s.mcp,
    rot_a: 0,
    rot_b: 0,
    sort: i,
  }))
  return { showcase, entries, fallback: true }
}

const enc = encodeURIComponent

/** Load a showcase by slug, or the default one when slug is undefined. */
export async function loadShowcase(slug?: string): Promise<Loaded | null> {
  try {
    const found = await api<Omit<Loaded, 'fallback'> | null>('GET', `showcase${slug ? `?slug=${enc(slug)}` : ''}`)
    return found && { ...found, fallback: false }
  } catch (e) {
    if (isUnconfigured(e)) return fromJson()
    throw e
  }
}

/** Every showcase, by due date. */
export async function listShowcases(): Promise<Showcase[]> {
  try {
    return await api('GET', 'showcases')
  } catch (e) {
    if (isUnconfigured(e)) return [fromJson().showcase]
    throw e
  }
}

// ---- writes (require a signed-in admin; the database enforces it) ----

export async function saveShowcase(patch: Partial<Showcase> & { id: string }) {
  const { id, ...rest } = patch
  await api('PATCH', `showcases/${enc(id)}`, rest)
}

export async function createShowcase(input: Pick<Showcase, 'slug' | 'title' | 'label_a' | 'label_b' | 'due_date' | 'term' | 'slots'>) {
  return api<Showcase>('POST', 'showcases', input)
}

/** Removes the showcase and, via the FK cascade, all of its entries. Uploaded files stay in the bucket. */
export async function deleteShowcase(id: string) {
  await api('DELETE', `showcases/${enc(id)}`)
}

export async function saveEntry(patch: Partial<Entry> & { id: string }) {
  const { id, ...rest } = patch
  await api('PATCH', `entries/${enc(id)}`, rest)
}

export async function addEntry(showcase_id: string, sort: number) {
  return api<Entry>('POST', 'entries', { showcase_id, name: '', sort })
}

export async function removeEntry(id: string) {
  await api('DELETE', `entries/${enc(id)}`)
}

// ---- releases (students' permission to show their work) ----
// A student on the roster may add one; only an admin may read or change them (neon/schema.sql).

/** Submit a release. The answer never includes the stored row: a signed-out student may not read it. */
export async function submitRelease(input: ReleaseInput) {
  await api('POST', 'releases', input.choice === 'none' ? { ...input, show_on_viewer: false, show_in_program: false } : input)
}

/** Every release, newest first. Admin only. */
export async function listReleases(): Promise<Release[]> {
  return api('GET', 'releases')
}

/** Mark a release withdrawn now; returns the timestamp that was stored. Admin only. */
export async function withdrawRelease(id: string): Promise<string> {
  const withdrawn_at = new Date().toISOString()
  await api('PATCH', `releases/${enc(id)}`, { withdrawn_at })
  return withdrawn_at
}

/** Persist a new order: sort = index. */
export async function reorderEntries(entries: Entry[]) {
  await Promise.all(entries.map((e, i) => (e.sort === i ? null : saveEntry({ id: e.id, sort: i }))))
}
