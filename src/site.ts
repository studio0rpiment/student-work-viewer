/** App name: browser tab title, favicon alt. */
export const APP_NAME = 'Student Work Viewer'

export interface CourseLink {
  label: string
  /** Absolute path on this domain, or a full URL. */
  href: string
  /** Shown on the right, like a showcase's due date. */
  note?: string
}

export interface Course {
  /** URL segment under /classes/ — lowercase, e.g. experimental-tools-f26. */
  slug: string
  /** Course number; leave empty until it is known. */
  code: string
  title: string
  /** Term code, e.g. F26. Showcases whose term matches (any case) belong to this course. */
  term: string
  /** Shown small under the title on the course page, behind a click. */
  description?: string
  /** Extra links on the course page (forms, assessments), listed under the showcases. */
  links: CourseLink[]
  /** Links shown only to a signed-in admin (/edit). The pages they open check the sign-in themselves. */
  adminLinks?: CourseLink[]
  /** Work that is planned but has no page yet: listed without a link, for a signed-in admin only. Take an item out once its page exists. */
  planned?: { label: string; note?: string }[]
  /** Only a signed-in admin sees the course. Remove this to publish it. */
  draft?: boolean
}

/**
 * Courses, newest first. Edit here, nowhere else. A showcase belongs to a course by
 * its term; if two courses ever run in the same term, give showcases a course column.
 */
export const COURSES: Course[] = [
  {
    // Placeholders until Kevin decides. The forms app's settings for this course are in its lib/course.ts:
    // keep the deliverable names the same in both.
    slug: 'prototyping-sp27',
    code: '',
    title: 'Prototyping',
    term: 'SP27',
    links: [],
    adminLinks: [{ label: 'Course Grades', href: '/classes/prototyping-sp27/final/grades', note: 'only you' }],
    planned: [
      ...Array.from({ length: 5 }, (_, i) => ({ label: `Deliverable ${i + 1}`, note: 'date to come' })),
      { label: 'Midterm', note: 'date to come' },
      ...Array.from({ length: 5 }, (_, i) => ({ label: `Deliverable ${i + 6}`, note: 'date to come' })),
      { label: 'Final Project', note: 'date to come' },
    ],
  },
  {
    slug: 'experimental-tools-f26',
    code: 'CIXD 3110/6110',
    title: 'Experimental Tools and Technology',
    term: 'F26',
    description:
      'Experimental Tools and Technology is a course that explores and instrumentalizes recent technological advancements, such as Generative AI & Large Language Models, API Integrations, Data, Sensors, GPS, and Computer Vision. Experimental Tools and Technology prepares students to deploy these technologies in response to design prompts with the ultimate goal of problem solving in a design project context. Furthermore, we will contextualize these technologies to better understand how labor, information, technological development, and their social relation affect our ability to imagine different futures and different problem solving approaches.',
    links: [
      { label: 'Midterm', href: '/classes/experimental-tools-f26/midterm', note: '20 november F26' },
      { label: 'Final Project', href: '/classes/experimental-tools-f26/final-proposal', note: '15 december F26' },
    ],
    adminLinks: [{ label: 'Course Grades', href: '/classes/experimental-tools-f26/final/grades', note: 'only you' }],
  },
]

/** "CIXD 3110/6110 · F26", or just the term while the course number is unknown. */
export const courseLabel = (c: Course) => [c.code, c.term].filter(Boolean).join(' · ')

/** The course a release is for when its link names none: the newest public one with a course number, since the release records the number. */
export const currentCourse = () => COURSES.find((c) => !c.draft && c.code)!

export const coursePath = (c: Course) => `/classes/${c.slug}`

export function findCourse(slug: string): Course | undefined {
  return COURSES.find((c) => c.slug === slug.toLowerCase())
}

/** The course a showcase belongs to, by term. */
export function courseForTerm(term: string): Course | undefined {
  return COURSES.find((c) => c.term.toLowerCase() === term.toLowerCase())
}
