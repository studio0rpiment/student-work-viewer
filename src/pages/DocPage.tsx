import { useEffect, useState } from 'react'
import HomeLink from '../components/HomeLink'
import ThemeToggle from '../components/ThemeToggle'
import Toolbar from '../components/Toolbar'
import { APP_NAME, courseForTerm } from '../site'
import type { Doc, DocSection, DocTab } from '../content/docs'
import type { ThemeMode } from '../themes'

interface Props {
  doc: Doc
  navigate: (path: string) => void
  themeMode: ThemeMode
  onToggleTheme: () => void
}

/**
 * A course document, laid out like the midterm: contents bar with the due date on the left, text on the right.
 * A document with more than one tab shows a tab bar under the title; the open tab is `?tab=<id>` in the address.
 */
export default function DocPage({ doc, navigate, themeMode, onToggleTheme }: Props) {
  const [tabId, setTabId] = useState(() => new URLSearchParams(location.search).get('tab'))
  const tab: DocTab = doc.tabs.find((t) => t.id === tabId) ?? doc.tabs[0]

  useEffect(() => {
    document.title = `${doc.title} — ${APP_NAME}`
  }, [doc])

  function openTab(id: string) {
    setTabId(id)
    // The first tab is the plain address, so existing links keep working.
    const search = id === doc.tabs[0].id ? '' : `?tab=${id}`
    history.replaceState(null, '', location.pathname + search)
    window.scrollTo(0, 0)
  }

  return (
    <div className="doc-layout">
      <HomeLink course={courseForTerm(doc.term)} navigate={navigate} />
      <Toolbar>
        <ThemeToggle mode={themeMode} onToggle={onToggleTheme} />
      </Toolbar>

      <nav className="doc-toc" aria-label="Contents">
        <p className="doc-toc__due">
          <span>Due</span>
          <span>{tab.due}</span>
        </p>
        <ol>
          {tab.sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>{s.tocLabel ?? s.heading}</a>
              {s.outline && (
                <ul className="doc-toc__outline">
                  {s.outline.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <main className="doc">
        <header className="doc__head">
          <h1>
            {doc.title} <span className="doc__accent">{doc.term}</span>
          </h1>
          <p className="doc__subtitle">{doc.subtitle}</p>
          <p className="doc__subtitle">Due {tab.due}</p>
        </header>

        {doc.tabs.length > 1 && (
          <div className="doc__tabs" role="tablist">
            {doc.tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={t.id === tab.id}
                className="doc__tab"
                onClick={() => openTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <div role={doc.tabs.length > 1 ? 'tabpanel' : undefined}>
          {tab.intro && <div className="doc__intro doc__prose">{tab.intro}</div>}

          {groupSections(tab.sections).map((group) =>
            group.length > 1 ? (
              <div key={group[0].id} className="doc__columns">
                {group.map(renderSection)}
              </div>
            ) : (
              renderSection(group[0])
            ),
          )}
        </div>
      </main>
    </div>
  )
}

function renderSection(s: DocSection) {
  return (
    <section key={s.id} id={s.id} className="doc__section">
      <h2>
        {s.headingHref ? (
          <a href={s.headingHref} target="_blank" rel="noreferrer">
            {s.heading}
          </a>
        ) : (
          s.heading
        )}
      </h2>
      <div className="doc__prose">{s.body}</div>
    </section>
  )
}

/** Runs of consecutive `paired` sections become one group; every other section is a group of one. */
function groupSections(sections: DocSection[]): DocSection[][] {
  const groups: DocSection[][] = []
  for (const s of sections) {
    const last = groups[groups.length - 1]
    if (s.paired && last?.[0].paired) last.push(s)
    else groups.push([s])
  }
  return groups
}
