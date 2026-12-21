import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { packSkyline } from '../lib/skyline'

export interface Box {
  id: string
  /** How many columns wide; fewer when the screen has fewer. */
  span: number
  /** Drawn for the width inside the box, in rem. */
  content: (inner: number) => ReactNode
}

/** How far the pointer moves before a press becomes a drag, in px. */
const DRAG_START = 4
const GAP_REM = 1
/** Columns are at least this wide, in rem, and stretch to fill the page. */
const COLUMN = 24
/** The box's own padding and border on both sides, in rem (.box in styles.css). */
const FRAME = 1.625

/**
 * Bordered boxes packed together (skyline, as on the image pages), each as tall as its content:
 * when a box grows (a text opened inside it) the others make room.
 * Boxes can be dragged by anything marked `data-grip`. With a mouse that includes the images,
 * where a click without a drag still opens one; on a touch screen only the heading drags,
 * so the page can still be scrolled.
 */
export default function PackedBoxes({ boxes }: { boxes: Box[] }) {
  const host = useRef<HTMLDivElement>(null)
  const els = useRef<Record<string, HTMLElement | null>>({})
  const [width, setWidth] = useState(0)
  const [heights, setHeights] = useState<Record<string, number>>({})
  const [moved, setMoved] = useState<Record<string, { x: number; y: number }>>({})
  const [stack, setStack] = useState<string[]>([])
  const drag = useRef<{ box: string; id: number; x0: number; y0: number; dx: number; dy: number; on: boolean } | null>(null)
  const dragged = useRef(false)

  useLayoutEffect(() => {
    const ro = new ResizeObserver((list) => {
      for (const e of list) {
        if (e.target === host.current) setWidth(e.contentRect.width)
        else {
          const el = e.target as HTMLElement
          const h = el.offsetHeight
          setHeights((s) => (s[el.dataset.box!] === h ? s : { ...s, [el.dataset.box!]: h }))
        }
      }
    })
    if (host.current) ro.observe(host.current)
    Object.values(els.current).forEach((el) => el && ro.observe(el))
    return () => ro.disconnect()
  }, [boxes])

  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const { rects, height } = useMemo(() => {
    if (!width) return { rects: [], height: 0 }
    const gap = GAP_REM * rem
    const columns = Math.max(1, Math.floor((width + gap) / (COLUMN * rem + gap)))
    const column = (width - (columns - 1) * gap) / columns
    return packSkyline(
      boxes.map((b) => {
        const span = Math.min(b.span, columns)
        return { w: Math.floor(span * column + (span - 1) * gap), h: heights[b.id] ?? 0 }
      }),
      width,
      gap,
    )
  }, [boxes, heights, width, rem])

  const down = (box: string) => (e: PointerEvent<HTMLElement>) => {
    dragged.current = false
    const grip = (e.target as HTMLElement).closest<HTMLElement>('[data-grip]')
    if (!grip || e.button !== 0 || (e.pointerType !== 'mouse' && grip.dataset.grip !== 'touch')) return
    const m = moved[box] ?? { x: 0, y: 0 }
    drag.current = { box, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: m.x, dy: m.y, on: false }
  }
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const x = e.clientX - d.x0
    const y = e.clientY - d.y0
    if (!d.on) {
      if (Math.hypot(x, y) < DRAG_START) return
      d.on = true
      dragged.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
      setStack((s) => [...s.filter((v) => v !== d.box), d.box])
    }
    setMoved((m) => ({ ...m, [d.box]: { x: d.dx + x, y: d.dy + y } }))
  }
  const up = (e: PointerEvent<HTMLElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null
  }

  return (
    <div ref={host} className="boxes" style={{ height }}>
      {boxes.map((b, n) => {
        const r = rects[n]
        const m = moved[b.id]
        return (
          <article
            key={b.id}
            data-box={b.id}
            ref={(el) => {
              els.current[b.id] = el
            }}
            className="box"
            style={{
              ...(r && { left: r.x, top: r.y, width: r.w }),
              visibility: r && heights[b.id] ? 'visible' : 'hidden',
              ...(m && { transform: `translate(${m.x}px, ${m.y}px)` }),
              ...(stack.includes(b.id) && { zIndex: 1 + stack.indexOf(b.id) }),
            }}
            onPointerDown={down(b.id)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onDragStart={(e) => e.preventDefault()}
            onClickCapture={(e) => {
              if (!dragged.current) return
              dragged.current = false
              e.preventDefault()
              e.stopPropagation()
            }}
          >
            {r && b.content(r.w / rem - FRAME)}
          </article>
        )
      })}
    </div>
  )
}
