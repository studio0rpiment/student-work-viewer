import { useEffect, useMemo, useState } from 'react'
import Disclose from '../components/Disclose'
import HomeLink from '../components/HomeLink'
import Label from '../components/Label'
import MediaFlow, { type FlowItem } from '../components/MediaFlow'
import PackedBoxes, { type Box } from '../components/PackedBoxes'
import ThemeToggle from '../components/ThemeToggle'
import Toolbar from '../components/Toolbar'
import { APP_NAME, courseForTerm } from '../site'
import { formatDue } from '../types'
import type { ThemeMode } from '../themes'
import type { BriefBlock, LevelsEntry, MediaEntry, MediaItem, PathEntry, ProjectEntry, PromptsEntry, QuestionsEntry, Writing } from '../content/types'

interface Props {
  writing: Writing
  navigate: (path: string) => void
  themeMode: ThemeMode
  onToggleTheme: () => void
}

/** A written assignment: its brief behind a triangle, then the class's work laid out to be compared. */
export default function WritingPage({ writing, navigate, themeMode, onToggleTheme }: Props) {
  useEffect(() => {
    document.title = `${writing.title} — ${APP_NAME}`
  }, [writing])

  return (
    <div className="writing-page">
      <HomeLink course={courseForTerm(writing.term)} navigate={navigate} />
      <Toolbar>
        <ThemeToggle mode={themeMode} onToggle={onToggleTheme} />
      </Toolbar>
      <main className="writing">
        <header className="writing__head">
          <h1 className="home__h1">{writing.title}</h1>
          <Label className="label--muted label--keep">{formatDue(writing)}</Label>
          <p className="writing__summary">{writing.summary}</p>
          <Disclose label="the assignment" className="brief">
            <Brief blocks={writing.brief} />
          </Disclose>
        </header>
        {writing.layout === 'questions' && <Questions entries={writing.entries} />}
        {writing.layout === 'path' && <Paths entries={writing.entries} />}
        {writing.layout === 'prompts' && <Prompts entries={writing.entries} />}
        {writing.layout === 'levels' && <Levels entries={writing.entries} />}
        {writing.layout === 'media' && <Media entries={writing.entries} />}
        {writing.layout === 'projects' && <Projects entries={writing.entries} />}
        {writing.layout === 'packed' && <Packed entries={writing.entries} shuffled={writing.shuffled} draggable={writing.draggable} />}
      </main>
    </div>
  )
}

function Brief({ blocks }: { blocks: BriefBlock[] }) {
  return (
    <>
      {blocks.map((b, i) =>
        'p' in b ? (
          <p key={i}>{b.p}</p>
        ) : 'h' in b ? (
          <p key={i} className="label label--muted">{b.h}</p>
        ) : 'q' in b ? (
          <blockquote key={i}>{b.q}</blockquote>
        ) : (
          <ul key={i}>
            {b.list.map((li) => (
              <li key={li}>{li}</li>
            ))}
          </ul>
        ),
      )}
    </>
  )
}

/**
 * Paragraph breaks in extracted text become separate paragraphs. Text after
 * "Pasted:" is the model's output the students pasted in, not their own words,
 * so it is labelled and muted.
 */
function Text({ children }: { children: string | null }) {
  if (!children) return <p className="label label--muted">—</p>
  const at = children.indexOf('Pasted:')
  const own = at === -1 ? children : children.slice(0, at).trim()
  const pasted = at === -1 ? '' : children.slice(at + 'Pasted:'.length).trim()
  const paras = (s: string) => s.split(/\n\s*\n|\n/).filter(Boolean)
  return (
    <>
      {paras(own).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      {pasted && (
        <div className="pasted">
          <span className="label label--muted">pasted from the assistant</span>
          {paras(pasted).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}
    </>
  )
}

/** Long texts start short and open in place. */
function Long({ text, label = 'read all', limit = 420 }: { text: string | null; label?: string; limit?: number }) {
  if (!text || text.length <= limit) return <Text>{text}</Text>
  const cut = text.slice(0, text.lastIndexOf(' ', limit)) + ' …'
  return (
    <details className="long">
      <summary>
        <Text>{cut}</Text>
        <span className="label label--link">{label}</span>
      </summary>
      <Text>{text}</Text>
    </details>
  )
}

/* ---------- Networks, Tokens, Embeddings: read by question ---------- */

function Questions({ entries }: { entries: QuestionsEntry[] }) {
  const sections: { key: string; title: string; render: (e: QuestionsEntry) => React.ReactNode }[] = [
    { key: 'networks', title: 'Networks · when I changed …', render: (e) => <Text>{e.networks}</Text> },
    { key: 'tokens', title: 'Tokens · I changed …', render: (e) => <Text>{e.tokens}</Text> },
    { key: 'embeddings', title: 'Embeddings · near and far', render: (e) => <Embedding e={e.embeddings} /> },
    { key: 'closing', title: 'What the Playground made visible', render: (e) => <Text>{e.closing}</Text> },
  ]
  return (
    <>
      {sections.map((s) => (
        <section key={s.key} className="writing__section">
          <h2 className="writing__h2">{s.title}</h2>
          <div className="cards">
            {entries.map((e) => (
              <article key={e.name} className="card-text">
                <Label className="label--student">{e.name}</Label>
                {s.render(e)}
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}

/** Nearby terms sit together; distant terms are pushed to opposite edges. */
function Embedding({ e }: { e: QuestionsEntry['embeddings'] }) {
  if (!e) return <p className="label label--muted">—</p>
  return (
    <div className="embed">
      {e.word && <Label className="label--muted label--keep">searched “{e.word}”</Label>}
      <div className="embed__near">
        {e.near.map((w) => (
          <span key={w}>{w}</span>
        ))}
        <Label className="label--muted">near</Label>
      </div>
      <div className="embed__far">
        <span>{e.far[0]}</span>
        <Label className="label--muted">far</Label>
        <span>{e.far.slice(1).join(' · ')}</span>
      </div>
      {e.relationship && <p className="embed__rel">{e.relationship}</p>}
    </div>
  )
}

/* ---------- Anatomy of an AI System: one traced path each ---------- */

const KIND: Record<PathEntry['stops'][number]['kind'], string> = {
  material: 'material',
  labour: 'labour',
  computing: 'computing',
  other: '',
}

function Paths({ entries }: { entries: PathEntry[] }) {
  return (
    <section className="writing__section">
      <div className="paths">
        {entries.map((e) => (
          <article key={e.name} className="path">
            <header>
              <Label className="label--student">{e.name}</Label>
              {e.title && <p className="path__title">{e.title}</p>}
            </header>
            <ol className="path__stops">
              <li className="path__echo">
                <span className="path__dot" />
                <span className="label label--muted label--keep">Amazon Echo</span>
              </li>
              {e.stops.map((s, i) => (
                <li key={i}>
                  <span className="path__dot" />
                  {KIND[s.kind] && <span className="label label--muted">{KIND[s.kind]}</span>}
                  <p className="path__label">{s.label}</p>
                  <Long text={s.caption} limit={260} />
                </li>
              ))}
            </ol>
            {e.response && (
              <Disclose label="what the trace changed">
                <Text>{e.response}</Text>
              </Disclose>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

/* ---------- Four Prompts: by pair, or by assistant ---------- */

function Prompts({ entries }: { entries: PromptsEntry[] }) {
  const [by, setBy] = useState<'pair' | 'assistant'>('pair')
  const assistants = [...new Set(entries.flatMap((e) => e.responses.map((r) => r.assistant)))]

  return (
    <section className="writing__section">
      <div className="switch">
        <span className="label label--muted">read by</span>
        {(['pair', 'assistant'] as const).map((k) => (
          <button key={k} className={`label label--link${by === k ? ' is-active' : ''}`} onClick={() => setBy(k)}>
            {k}
          </button>
        ))}
      </div>

      {by === 'pair' &&
        entries.map((e) => (
          <article key={e.names.join()} className="pair">
            <Label className="label--student">{e.names.join(' + ')}</Label>
            <p className="pair__prompt">“{e.prompt}”</p>
            {e.followup && <p className="label label--muted label--keep">then: “{e.followup}”</p>}
            <div className="cards cards--4">
              {e.responses.map((r) => (
                <div key={r.assistant} className="card-text">
                  <Label className="label--keep">{r.assistant}</Label>
                  <Long text={r.summary} limit={360} />
                  {r.pushback && (
                    <div className="pushback">
                      <span className="label label--muted">when told it was wrong</span>
                      <Text>{r.pushback}</Text>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {e.verdict && (
              <div className="verdict">
                <span className="label label--muted">which one, and why</span>
                <Text>{e.verdict}</Text>
              </div>
            )}
          </article>
        ))}

      {by === 'assistant' && (
        <div className="cards cards--4">
          {assistants.map((a) => (
            <div key={a} className="column">
              <h2 className="writing__h2">{a}</h2>
              {entries.flatMap((e) =>
                e.responses
                  .filter((r) => r.assistant === a)
                  .map((r) => (
                    <div key={e.names.join() + a} className="card-text">
                      <Label className="label--student">{e.names.join(' + ')}</Label>
                      <p className="label label--muted label--keep">“{e.prompt}”</p>
                      <Long text={r.summary} limit={360} />
                      {r.pushback && (
                        <div className="pushback">
                          <span className="label label--muted">when told it was wrong</span>
                          <Text>{r.pushback}</Text>
                        </div>
                      )}
                    </div>
                  )),
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

/* ---------- Five Levels: a staircase of use cases ---------- */

const LEVELS = ['agent with tools', 'storage + knowledge', 'memory + learning', 'multi-agent teams', 'production system']

function Levels({ entries }: { entries: LevelsEntry[] }) {
  const products = entries.filter((e) => e.product)
  const ideas = entries.filter((e) => e.visualize)
  return (
    <>
      <section className="writing__section">
        <div className="stairs">
          {LEVELS.map((name, i) => (
            <div key={name} className="stair" style={{ '--step': i } as React.CSSProperties}>
              <h2 className="writing__h2">
                {i + 1} · {name}
              </h2>
              {entries.flatMap((e) =>
                e.levels
                  .filter((l) => l.level === i + 1)
                  .map((l, j) => (
                    <div key={e.name + j} className="card-text">
                      <p className="stair__case">{l.case}</p>
                      {l.note && <Long text={l.note} limit={180} label="more" />}
                      <div className="stair__foot">
                        <Label className="label--student">{e.name}</Label>
                        {l.source && (
                          <a className="label label--link" href={l.source} target="_blank" rel="noreferrer">
                            source ↗
                          </a>
                        )}
                      </div>
                    </div>
                  )),
              )}
            </div>
          ))}
        </div>
      </section>

      {products.length > 0 && (
        <section className="writing__section">
          <h2 className="writing__h2">Products, classified</h2>
          <div className="cards">
            {products.map((e) => (
              <article key={e.name} className="card-text">
                <Label className="label--student">{e.name}</Label>
                <p className="stair__case">
                  {e.product!.name}
                  {e.product!.level ? <span className="label label--muted"> · level {e.product!.level}</span> : null}
                </p>
                <Long text={e.product!.text} />
              </article>
            ))}
          </div>
        </section>
      )}

      {ideas.length > 0 && (
        <section className="writing__section">
          <h2 className="writing__h2">How would you show it?</h2>
          <div className="cards">
            {ideas.map((e) => (
              <article key={e.name} className="card-text">
                <Label className="label--student">{e.name}</Label>
                <Long text={e.visualize} />
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

/* ---------- Media: drawings, marks, typefaces, recordings, by student or group ---------- */

/** The typefaces in use. Fonts drawn in capitals only map lowercase to their capitals. */
const SPECIMEN = 'The quick brown fox jumps over the lazy dog'
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz'

/** Each uploaded typeface gets its own family name, loaded from its file. */
const fontFamily = (src: string) => 'student-' + src.replace(/[^a-z0-9]+/gi, '-')

/** Exports first, then the drawings, the typeface, and the screenshots last. */
function rank(i: MediaItem): number {
  const c = i.caption ?? ''
  if (i.kind === 'font') return 3
  if (c === 'in the app') return 4
  if (c === 'drawing') return 2
  return 1
}

/** A new order on every visit, so no one is always first. */
function shuffle<T>(list: T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function Media({ entries: given }: { entries: MediaEntry[] }) {
  const entries = useMemo(() => shuffle(given), [given])
  const [open, setOpen] = useState<FlowItem | null>(null)
  const all = entries.flatMap((e) => [...e.items, ...(e.solo ?? []).flatMap((s) => s.items)])
  const fonts = all.filter((i) => i.kind === 'font')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Each person's work packed within their own section, captions on hover.
  const flow = (items: MediaItem[]) => (
    <MediaFlow
      items={[...items].sort((a, b) => rank(a) - rank(b)).map((i) => ({ ...i, who: i.caption ?? '' }))}
      tile={14}
      onSelect={setOpen}
      fontFamily={fontFamily}
      specimen={SPECIMEN}
    />
  )

  return (
    <>
      <style>{fonts.map((f) => `@font-face{font-family:"${fontFamily(f.src)}";src:url("${f.src}");font-display:swap}`).join('')}</style>
      {entries.map((e) => (
        <section key={e.name} className="writing__section media-entry">
          <h2 className="writing__h2">
            <span className="label--student">{e.name}</span>
            {e.members && <span> · {e.members.join(', ')}</span>}
          </h2>
          {e.note && <p className="label label--muted">{e.note}</p>}
          {e.items.length > 0 && flow(e.items)}
          {e.solo?.map((s) => (
            <div key={s.name} className="media-solo">
              <Label className="label--student">{s.name}</Label>
              {s.items.length > 0 ? flow(s.items) : <p className="label label--muted">nothing turned in yet</p>}
            </div>
          ))}
        </section>
      ))}
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          {open.kind === 'image' && (open.src.endsWith('.svg') || open.ink) && (
            <span className="lightbox__svg" style={{ maskImage: `url("${open.src}")`, WebkitMaskImage: `url("${open.src}")` }} />
          )}
          {open.kind === 'image' && !open.src.endsWith('.svg') && !open.ink && <img src={open.src} alt={open.caption ?? ''} />}
          {open.kind === 'video' && <video src={open.src} muted loop autoPlay playsInline controls />}
          {open.kind === 'font' && (
            <div className="lightbox__font" style={{ fontFamily: fontFamily(open.src) }}>
              <p className="lightbox__font-display">{SPECIMEN}</p>
              <p className="lightbox__font-text">
                {SPECIMEN}. {SPECIMEN.toUpperCase()}. {SPECIMEN.toLowerCase()}.
              </p>
              <p className="lightbox__font-small">{ALPHABET}</p>
            </div>
          )}
          {open.caption && <p className="label label--muted">{open.caption} · click or esc to close</p>}
        </div>
      )}
    </>
  )
}

/* ---------- Packed: everything together at its own shape, who on hover ---------- */

function Packed({ entries, shuffled, draggable }: { entries: MediaEntry[]; shuffled?: boolean; draggable?: boolean }) {
  const [open, setOpen] = useState<FlowItem | null>(null)
  const items: FlowItem[] = useMemo(() => {
    const all = entries.flatMap((e) => {
      const group = e.members ? `${e.name} · ${e.members.join(', ')}` : e.name
      return [
        ...e.items.filter((i) => i.kind !== 'font').map((i) => ({ ...i, who: group })),
        ...(e.solo ?? []).flatMap((s) => s.items.filter((i) => i.kind !== 'font').map((i) => ({ ...i, who: s.name }))),
      ]
    })
    return shuffled ? shuffle(all) : all
  }, [entries, shuffled])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <MediaFlow items={items} onSelect={setOpen} draggable={draggable} />
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          {open.kind === 'video' ? (
            <video src={open.src} muted loop autoPlay playsInline controls />
          ) : (
            <img src={open.src} alt={open.who} />
          )}
          <p className="label label--muted label--keep">{open.who} · click or esc to close</p>
        </div>
      )}
    </>
  )
}

/* ---------- Final Projects: a box around each project's images, packed; drag to move ---------- */

function Projects({ entries: given }: { entries: ProjectEntry[] }) {
  // A new order on every visit, the larger projects first so the boxes pack tightly.
  const entries = useMemo(
    () => shuffle(given).sort((a, b) => Number(b.items.length > 1) - Number(a.items.length > 1)),
    [given],
  )
  const [open, setOpen] = useState<FlowItem | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const boxes: Box[] = useMemo(() => {
    const flow = (items: MediaItem[], tile: number) => (
      <MediaFlow items={items.map((i) => ({ ...i, who: i.caption ?? '' }))} tile={tile} onSelect={setOpen} />
    )
    return entries.map((e) => {
      // The images fill the box: one large, or a few columns of smaller ones (two on a phone).
      const n = e.items.length === 1 ? 1 : e.items.length <= 6 ? 3 : 4
      const tile = (inner: number, cols: number) => (inner - (cols - 1) * 0.3125) / cols - 0.01
      return {
        id: e.name,
        span: n === 1 ? 1 : 2,
        content: (inner: number) => (
          <>
            <h2 className="box__head" data-grip="touch">
              <span className="label--student">{e.name}</span>
              <span> · {e.title}</span>
            </h2>
            <div data-grip="mouse">{flow(e.items, tile(inner, inner < 30 ? Math.min(n, 2) : n))}</div>
            <div className="box__text">
              <Disclose label={e.textLabel}>
                <Text>{e.text}</Text>
              </Disclose>
              {(e.process || e.processItems) && (
                <Disclose label="process">
                  {e.process && <Text>{e.process}</Text>}
                  {e.processItems && flow(e.processItems, tile(inner, inner < 30 ? 3 : 6))}
                </Disclose>
              )}
              {e.link && (
                <a className="label label--link" href={e.link} target="_blank" rel="noreferrer">
                  open the website
                </a>
              )}
            </div>
          </>
        ),
      }
    })
  }, [entries])

  return (
    <>
      <PackedBoxes boxes={boxes} />
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          {open.kind === 'video' ? (
            <video src={open.src} muted loop autoPlay playsInline controls />
          ) : (
            <img src={open.src} alt={open.who} />
          )}
          <p className="label label--muted label--keep">{open.who} · click or esc to close</p>
        </div>
      )}
    </>
  )
}
