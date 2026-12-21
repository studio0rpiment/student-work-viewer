/**
 * Written assignments, shown as text showcases. Each lives in src/content as a
 * brief (here, in index.ts) plus an entries file extracted from the students'
 * submissions. First names only.
 */

/** A brief is a few simple blocks — no markdown parser needed. */
export type BriefBlock =
  | { p: string }
  | { list: string[] }
  | { q: string } // the assignment's question, set apart
  | { h: string }

interface WritingBase {
  slug: string
  title: string
  /** Matches a course's term, like showcases do. */
  term: string
  /** ISO date (YYYY-MM-DD). */
  due_date: string
  /** One line under the title. */
  summary: string
  brief: BriefBlock[]
}

/** Networks, Tokens, Embeddings: the same four questions, read across the class. */
export interface QuestionsEntry {
  name: string
  networks: string | null
  tokens: string | null
  embeddings: { word: string | null; near: string[]; far: string[]; relationship: string | null } | null
  closing: string | null
}

/** Anatomy of an AI System: one traced path per student. */
export interface PathEntry {
  name: string
  title: string | null
  stops: { kind: 'material' | 'labour' | 'computing' | 'other'; label: string; caption: string | null }[]
  response: string | null
}

/** Four Prompts: one prompt, four assistants, a push back, a verdict. */
export interface PromptsEntry {
  names: string[]
  prompt: string
  followup: string | null
  responses: { assistant: string; summary: string | null; pushback: string | null }[]
  verdict: string | null
}

/** Five Levels of Agentic Software: one use case per level, a product, an idea. */
export interface LevelsEntry {
  name: string
  levels: { level: number; case: string; note: string | null; source: string | null }[]
  product: { name: string; level: number | null; text: string | null } | null
  visualize: string | null
}

/** Visual work: drawings, marks, screenshots, typefaces, screen recordings. */
export interface MediaItem {
  src: string
  kind: 'image' | 'video' | 'font'
  caption: string | null
  /** A transparent export (ink, stamp, icon): drawn in the text colour, like an SVG. */
  ink?: boolean
}

/** One student, or one group (with members, and optionally each member's own take). */
export interface MediaEntry {
  name: string
  members?: string[]
  note?: string
  items: MediaItem[]
  solo?: { name: string; items: MediaItem[] }[]
}

/** Final Projects: the work, a link to it when it is online, and the student's own words about it. */
export interface ProjectEntry {
  name: string
  title: string
  link?: string
  items: MediaItem[]
  /** What the student called this text: statement, concept … */
  textLabel: string
  text: string
  process?: string
  processItems?: MediaItem[]
}

export type Writing =
  | (WritingBase & { layout: 'questions'; entries: QuestionsEntry[] })
  | (WritingBase & { layout: 'path'; entries: PathEntry[] })
  | (WritingBase & { layout: 'prompts'; entries: PromptsEntry[] })
  | (WritingBase & { layout: 'levels'; entries: LevelsEntry[] })
  | (WritingBase & { layout: 'media'; entries: MediaEntry[] })
  | (WritingBase & { layout: 'projects'; entries: ProjectEntry[] })
  /** Same data as media, but everything packed together at its own shape, like the knolling page. */
  | (WritingBase & {
      layout: 'packed'
      entries: MediaEntry[]
      /** A new order on every visit. */
      shuffled?: boolean
      /** Tiles can be dragged around the page; a click without a drag still opens one. */
      draggable?: boolean
    })
