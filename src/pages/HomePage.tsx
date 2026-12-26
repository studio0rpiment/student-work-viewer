import { useEffect, useState } from 'react'
import Disclose from '../components/Disclose'
import Label from '../components/Label'
import ThemeToggle from '../components/ThemeToggle'
import Toolbar from '../components/Toolbar'
import { useIsAdmin } from '../hooks/useIsAdmin'
import { listShowcases } from '../lib/data'
import { APP_NAME, courseLabel, coursePath, type Course } from '../site'
import { formatDue, type Showcase } from '../types'
import { WRITINGS } from '../content'
import type { ThemeMode } from '../themes'

interface Props {
  course: Course
  navigate: (path: string) => void
  themeMode: ThemeMode
  onToggleTheme: () => void
}

/**
 * A course page: code, term and title, then the course's showcases in due-date
 * order (earliest first) — the semester's progression — then its other links.
 */
export default function HomePage({ course, navigate, themeMode, onToggleTheme }: Props) {
  const [showcases, setShowcases] = useState<Showcase[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = `${course.title} ${course.term} — ${APP_NAME}`
    listShowcases()
      .then((all) => {
        const term = (t: string) => t.toLowerCase() === course.term.toLowerCase()
        // Written assignments sit in the same list, ordered with the showcases by due date.
        const writings = WRITINGS.filter((w) => term(w.term)).map(
          (w) => ({ id: w.slug, slug: w.slug, title: w.title, due_date: w.due_date, term: w.term }) as Showcase,
        )
        const items = [...all.filter((s) => term(s.term)), ...writings]
        items.sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
        setShowcases(items)
      })
      .catch((e: Error) => setError(e.message))
  }, [course])

  const isAdmin = useIsAdmin()
  const links = isAdmin ? [...course.links, ...(course.adminLinks ?? [])] : course.links
  const base = coursePath(course)

  return (
    <>
      <Toolbar>
        <ThemeToggle mode={themeMode} onToggle={onToggleTheme} />
      </Toolbar>
      <main className="home">
        <header className="home__title">
          <Label className="label--muted label--keep">
            {courseLabel(course)}
            {course.draft && ' · draft, only you'}
          </Label>
          <h1 className="home__h1">
            {course.title} {course.term}
          </h1>
          {course.description && (
            <Disclose label="course description" className="course-desc">
              <p>{course.description}</p>
            </Disclose>
          )}
        </header>
        <ul className="home__list">
          {error && <Label className="label--muted">{error}</Label>}
          {showcases?.map((s) => (
            <li key={s.id}>
              <a
                className="home__item"
                href={`${base}/${s.slug}`}
                onClick={(e) => {
                  e.preventDefault()
                  navigate(`${base}/${s.slug}`)
                }}
              >
                <span className="home__item-title">{s.title}</span>
                <Label className="label--muted label--keep">{formatDue(s)}</Label>
              </a>
            </li>
          ))}
          {/* These live in other apps (the forms), so they are full page loads. */}
          {showcases &&
            links.map((l) => (
              <li key={l.href}>
                <a className="home__item" href={l.href}>
                  <span className="home__item-title">{l.label}</span>
                  {l.note && <Label className="label--muted label--keep">{l.note}</Label>}
                </a>
              </li>
            ))}
          {showcases &&
            isAdmin &&
            course.planned?.map((p) => (
              <li key={p.label}>
                <span className="home__item home__item--planned">
                  <span className="home__item-title">{p.label}</span>
                  <Label className="label--muted label--keep">{[p.note, 'only you'].filter(Boolean).join(' · ')}</Label>
                </span>
              </li>
            ))}
        </ul>
        <a
          className="label label--link"
          href="/classes"
          onClick={(e) => {
            e.preventDefault()
            navigate('/classes')
          }}
        >
          all classes
        </a>
      </main>
    </>
  )
}
