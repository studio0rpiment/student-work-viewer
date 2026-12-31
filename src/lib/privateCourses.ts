import { api } from './api'

/**
 * Courses that only the owner may see. Nothing about them is in this code: the courses, the
 * people, the texts and the image paths are rows the database returns to the owner's session
 * alone, and the images are in a private bucket opened with signed addresses that last 10
 * minutes. The rules are in neon/schema.sql (is_owner, private_courses, private_work).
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

const enc = encodeURIComponent

export async function listPrivateCourses(): Promise<PrivateCourse[]> {
  return api('GET', 'private-courses')
}

/** The people in a course, for its list. */
export async function listPrivateWork(course: string): Promise<Pick<PrivateWork, 'slug' | 'name' | 'title'>[]> {
  return api('GET', `private-work/${enc(course)}`)
}

/** Everyone's work, for a page that shows one assignment. */
export async function listFullPrivateWork(course: string): Promise<PrivateWork[]> {
  return api('GET', `private-work/${enc(course)}?full=1`)
}

export async function getPrivateWork(course: string, slug: string): Promise<PrivateWork | null> {
  return api('GET', `private-work/${enc(course)}/${enc(slug)}`)
}

/** Signed addresses by path; none for a visitor who may not open them. */
export async function signPaths(paths: string[]): Promise<Record<string, string>> {
  return paths.length ? api('POST', 'private-files', { paths }) : {}
}
