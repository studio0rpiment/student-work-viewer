import { useCallback, useEffect, useRef, useState } from 'react'
import HomeLink from '../components/HomeLink'
import Label from '../components/Label'
import ThemeToggle from '../components/ThemeToggle'
import Toolbar from '../components/Toolbar'
import { getPrivateWork, listFullPrivateWork, signPaths, type PrivateCourse, type PrivateFile, type PrivatePage } from '../lib/privateCourses'
import { APP_NAME } from '../site'
import type { ThemeMode } from '../themes'
import { formatDue } from '../types'

interface Props {
  course: PrivateCourse
  slug: string
  navigate: (path: string) => void
  themeMode: ThemeMode
  onToggleTheme: () => void
}

/** What the page shows: one person's assignments, or one assignment's people. */
interface View {
  title: string
  meta: string
  intro: PrivateFile[]
  sections: { slug: string | null; title: string; note?: string | null; files: PrivateFile[] }[]
}

/** The address names an assignment or a person; assignments are looked up first. */
async function load(course: PrivateCourse, slug: string): Promise<View | null> {
  const assignment = course.assignments.find((a) => a.slug === slug)
  if (assignment) {
    const all = await listFullPrivateWork(course.slug)
    return {
      title: assignment.title,
      meta: formatDue({ due_date: assignment.date, term: course.term }),
      intro: [],
      sections: all.flatMap((w) => {
        const s = w.sections.find((x) => x.title === assignment.title)
        return s ? [{ slug: w.slug, title: w.name, note: w.title, files: s.files }] : []
      }),
    }
  }
  const w = await getPrivateWork(course.slug, slug)
  return (
    w && {
      title: w.title ?? w.name,
      meta: w.title ? w.name : '',
      intro: w.sections.filter((s) => !s.title).flatMap((s) => s.files),
      sections: w.sections
        .filter((s) => s.title)
        .map((s) => ({ slug: course.assignments.find((a) => a.title === s.title)?.slug ?? null, title: s.title, files: s.files })),
    }
  )
}

const small = (p: PrivatePage) => `${p.src}-s.webp`
const large = (p: PrivatePage) => `${p.src}.webp`

/** Work in a private course, by person (the final work first) or by assignment, each file as its pages in order. */
export default function PrivateWorkPage({ course, slug, navigate, themeMode, onToggleTheme }: Props) {
  const [work, setWork] = useState<View | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  /** The open page: its file's pages and its place among them. */
  const [open, setOpen] = useState<{ pages: PrivatePage[]; at: number; title: string } | null>(null)
  const [full, setFull] = useState<{ src: string; url: string } | null>(null)
  const signedAt = useRef(0)

  useEffect(() => {
    let live = true
    setWork(null)
    setMessage(null)
    window.scrollTo(0, 0)
    load(course, slug)
      .then((w) => {
        if (!live) return
        setWork(w)
        if (!w) setMessage('nothing here')
      })
      .catch((e: Error) => live && setMessage(e.message))
    return () => {
      live = false
    }
  }, [course, slug])

  useEffect(() => {
    document.title = `${work?.title ?? course.title} — ${APP_NAME}`
  }, [work, course.title])

  const sign = useCallback(() => {
    if (!work) return
    signedAt.current = Date.now()
    const paths = [...new Set(work.sections.flatMap((s) => s.files.flatMap((f) => f.pages.map(small))))]
    signPaths(paths)
      .then(setUrls)
      .catch((e: Error) => setMessage(e.message))
  }, [work])
  useEffect(sign, [sign])
  // An image further down can load after its address has expired: sign them again, at most once a minute.
  const expired = () => {
    if (Date.now() - signedAt.current > 60_000) sign()
  }

  const page = open?.pages[open.at]
  useEffect(() => {
    if (!page) return
    let live = true
    signPaths([large(page)])
      .then((u) => live && u[large(page)] && setFull({ src: page.src, url: u[large(page)] }))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [page])

  const step = useCallback(
    (by: number) => setOpen((o) => o && { ...o, at: Math.min(o.pages.length - 1, Math.max(0, o.at + by)) }),
    [],
  )
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, step])

  return (
    <div className="writing-page">
      <HomeLink course={{ ...course, description: undefined, links: [] }} navigate={navigate} />
      <Toolbar>
        <ThemeToggle mode={themeMode} onToggle={onToggleTheme} />
      </Toolbar>
      <main className="writing">
        {message && <Label className="label--muted">{message}</Label>}
        {work && (
          <header className="writing__head">
            <h1 className="home__h1">{work.title}</h1>
            <Label className="label--muted label--keep">{[work.meta, 'private, only you'].filter(Boolean).join(' · ')}</Label>
            {work.intro.map((f, i) => <PlainText key={i} text={f.text ?? ''} />)}
          </header>
        )}
        {work?.sections.map((s) => (
          <section key={s.title} className="writing__section">
            <h2 className="writing__h2 private-h2">
              {s.slug ? (
                <a
                  className="label label--link label--keep"
                  href={`/classes/${course.slug}/${s.slug}`}
                  onClick={(e) => {
                    e.preventDefault()
                    navigate(`/classes/${course.slug}/${s.slug}`)
                  }}
                >
                  {s.title}
                </a>
              ) : (
                <Label className="label--keep">{s.title}</Label>
              )}
              {s.note && <Label className="label--muted label--keep">{s.note}</Label>}
            </h2>
            {s.files.map((f, i) => (
              <div key={i} className="private-file">
                {(f.label || f.link) && (
                  <p className="private-file__head">
                    {f.label && <Label className="label--keep">{f.label}</Label>}
                    {f.link && (
                      <a className="label label--link" href={f.link} target="_blank" rel="noreferrer">
                        open in drive ↗
                      </a>
                    )}
                  </p>
                )}
                {f.text && (
                  <div className="private-text">
                    <PlainText text={f.text} />
                  </div>
                )}
                {f.pages.length > 0 && (
                  <div className="private-pages">
                    {f.pages.map((p, n) => (
                      <button
                        key={p.src}
                        type="button"
                        className="private-page"
                        style={{ aspectRatio: `${p.w} / ${p.h}` }}
                        aria-label={`${s.title}, page ${n + 1}`}
                        onClick={() => setOpen({ pages: f.pages, at: n, title: s.title })}
                      >
                        {urls[small(p)] && <img src={urls[small(p)]} alt="" loading="lazy" onError={expired} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}
      </main>
      {open && page && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${open.title}, page ${open.at + 1}`} onClick={() => setOpen(null)}>
          {/* The small one shows until the large one arrives. */}
          <img src={full?.src === page.src ? full.url : urls[small(page)]} alt={`${open.title}, page ${open.at + 1}`} style={{ aspectRatio: `${page.w} / ${page.h}` }} />
          <p className="label label--muted label--keep private-steps" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="label label--link text-button" disabled={open.at === 0} onClick={() => step(-1)}>
              previous
            </button>
            <span>
              {open.at + 1} / {open.pages.length}
            </span>
            <button type="button" className="label label--link text-button" disabled={open.at === open.pages.length - 1} onClick={() => step(1)}>
              next
            </button>
            <button type="button" className="label label--link text-button" onClick={() => setOpen(null)}>
              close
            </button>
          </p>
        </div>
      )}
    </div>
  )
}

function PlainText({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').filter(Boolean).map((l, i) =>
        l.startsWith('## ') ? (
          <h3 key={i}>{l.slice(3)}</h3>
        ) : (
          <p key={i} className={l.startsWith('- ') ? 'is-item' : undefined}>
            {l}
          </p>
        ),
      )}
    </>
  )
}
