import { supabase } from './supabase'

/**
 * Courses that only the owner may see. Nothing about them is in this code: the courses, the
 * people, the texts and the image paths are rows the database returns to the owner's account
 * alone, and the images are in a private bucket opened with short-lived signed addresses.
 * The rules are in supabase/schema.sql (is_owner, private_courses, private_work).
 */
export interface PrivateCourse {
  slug: string
  code: string
  title: string
  term: string
  description: string | null
  /** The course page lists these by date; each opens everyone's work for it. */
  assignments: PrivateAssignment[]
}

export interface PrivateAssignment {
  slug: string
  /** The same words as the title of its section in each person's work. */
  title: string
  date: string
}

export interface PrivatePage {
  /** Path in the bucket without its ending: `<src>.webp`, and `<src>-s.webp` for the small one. */
  src: string
  w: number
  h: number
}

export interface PrivateFile {
  label?: string
  /** Plain text: `## ` starts a heading, `- ` a list item, any other line is a paragraph. */
  text?: string
  pages: PrivatePage[]
  /** The original in Drive. */
  link?: string
}

export interface PrivateSection {
  /** Empty for the statement under the project's title. */
  title: string
  files: PrivateFile[]
}

export interface PrivateWork {
  slug: string
  name: string
  title: string | null
  sections: PrivateSection[]
}

const BUCKET = 'private-work'
/** How long a signed address works, in seconds. */
const SIGNED_FOR = 600

export async function listPrivateCourses(): Promise<PrivateCourse[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('private_courses').select('slug, code, title, term, description, assignments').order('sort')
  if (error) throw error
  return data
}

/** The people in a course, for its list. */
export async function listPrivateWork(course: string): Promise<Pick<PrivateWork, 'slug' | 'name' | 'title'>[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('private_work').select('slug, name, title').eq('course', course).order('sort')
  if (error) throw error
  return data
}

export async function getPrivateWork(course: string, slug: string): Promise<PrivateWork | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('private_work')
    .select('slug, name, title, sections')
    .eq('course', course)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data
}

/** Everyone's work, for a page that shows one assignment. */
export async function listFullPrivateWork(course: string): Promise<PrivateWork[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('private_work').select('slug, name, title, sections').eq('course', course).order('sort')
  if (error) throw error
  return data
}

/** Signed addresses by path. A path the visitor may not open is left out. */
export async function signPaths(paths: string[]): Promise<Record<string, string>> {
  if (!supabase || !paths.length) return {}
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, SIGNED_FOR)
  if (error) throw error
  return Object.fromEntries(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])))
}
