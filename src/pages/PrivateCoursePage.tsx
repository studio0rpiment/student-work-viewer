import { useEffect, useState } from 'react'
import Disclose from '../components/Disclose'
import Label from '../components/Label'
import ThemeToggle from '../components/ThemeToggle'
import Toolbar from '../components/Toolbar'
import { listPrivateWork, type PrivateCourse, type PrivateWork } from '../lib/privateCourses'
import { APP_NAME } from '../site'
import type { ThemeMode } from '../themes'

interface Props {
  course: PrivateCourse
  navigate: (path: string) => void
  themeMode: ThemeMode
  onToggleTheme: () => void
}

/** A private course: laid out as the other course pages, but its list is the people and their projects. */
export default function PrivateCoursePage({ course, navigate, themeMode, onToggleTheme }: Props) {
  const [work, setWork] = useState<Pick<PrivateWork, 'slug' | 'name' | 'title'>[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const base = `/classes/${course.slug}`

  useEffect(() => {
    document.title = `${course.title} ${course.term} — ${APP_NAME}`
    listPrivateWork(course.slug)
      .then(setWork)
      .catch((e: Error) => setError(e.message))
  }, [course])

  const go = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    navigate(path)
  }

  return (
    <>
      <Toolbar>
        <ThemeToggle mode={themeMode} onToggle={onToggleTheme} />
      </Toolbar>
      <main className="home">
        <header className="home__title">
          <Label className="label--muted label--keep">{[course.code, course.term, 'private, only you'].filter(Boolean).join(' · ')}</Label>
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
          {work?.map((w) => (
            <li key={w.slug}>
              <a className="home__item" href={`${base}/${w.slug}`} onClick={go(`${base}/${w.slug}`)}>
                <span className="home__item-title">{w.title ?? w.name}</span>
                {w.title && <Label className="label--muted label--keep">{w.name}</Label>}
              </a>
            </li>
          ))}
        </ul>
        <a className="label label--link" href="/classes" onClick={go('/classes')}>
          all classes
        </a>
      </main>
    </>
  )
}
