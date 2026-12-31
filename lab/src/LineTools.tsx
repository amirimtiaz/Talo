import { useRef, useState, useEffect } from 'react'
import { ChevronDown, GripVertical, LockKeyhole, RotateCcw, X, Type } from 'lucide-react'
import {
  fonts,
  lineKey,
  moveSection,
  sectionRank,
  type Resume,
  type Section,
  type LineStyle,
  type Locator,
} from './model'
import type { Layout } from './layout'
import type { Update } from './Content'
import { fontID, familyLabel } from './fonts'

type Props = {
  doc: Resume
  update: Update
  focus: Locator
  select: (v: Locator) => void
  layout: Layout
}
export function LineTools({ doc, focus, select, layout, update }: Props) {
  const options = new Map<string, { ref: Locator; label: string }>()
  for (const row of layout.pages.flat()) {
    const key = lineKey(row.ref)
    if (!options.has(key))
      options.set(key, {
        ref: row.ref,
        label: row.marks
          .flatMap((m) => (m.type === 'text' ? [m.text] : []))
          .join('')
          .slice(0, 72),
      })
  }
  if (!options.size) return null
  const id = lineKey(focus)
  const picked = options.get(id),
    style = doc.lineStyles?.[id] ?? {}
  function set(change: LineStyle | null) {
    if (!picked) return
    update((d) => {
      const map = (d.lineStyles ??= {})
      const patch = change ? { ...map[id], ...change } : {}
      const cleaned = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined))
      if (Object.keys(cleaned).length) map[id] = cleaned
      else delete map[id]
      if (!Object.keys(map).length) delete d.lineStyles
    })
  }
  const sizeMax = focus.part === 'name' ? 36 : 22
  return (
    <section className="tl-line-tools" aria-label="Line formatting">
      <div className="tl-toolstrip">
        <Type size={16} />
        <label className="tl-line-picker">
          <select
            aria-label="Choose a line to format"
            value={picked ? id : ''}
            onChange={(e) => select(options.get(e.target.value)?.ref ?? { section: '' })}
          >
            <option value="">Format one line…</option>
            {Array.from(options, ([key, v]) => (
              <option key={key} value={key}>
                {v.label}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
        {picked && (
          <>
            <button
              aria-label="Reset line formatting"
              title="Reset line formatting"
              disabled={!doc.lineStyles?.[id]}
              onClick={() => set(null)}
            >
              <RotateCcw size={15} />
            </button>
            <button
              aria-label="Close line formatting"
              title="Close line formatting"
              onClick={() => select({ section: focus.section, entry: focus.entry })}
            >
              <X size={16} />
            </button>
          </>
        )}
      </div>
      {picked && (
        <div className="tl-line-fields">
          <label>
            Line font
            <div>
              <select
                aria-label="Line font"
                value={style.font ?? ''}
                onChange={(e) => set({ font: (e.target.value || undefined) as LineStyle['font'] })}
              >
                <option value="">Template</option>
                {fonts.map((f) => (
                  <option key={f} value={f} style={{ fontFamily: fontID(f) }}>
                    {familyLabel(f)}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </div>
          </label>
          <label>
            Size
            <div>
              <select
                aria-label="Line size"
                value={style.size ?? ''}
                onChange={(e) => set({ size: Number(e.target.value) || undefined })}
              >
                <option value="">Auto</option>
                {Array.from({ length: 1 + (sizeMax - 8) * 2 }, (_, i) => 8 + i * 0.5).map((n) => (
                  <option key={n} value={n}>
                    {n} pt
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </div>
          </label>
          <label>
            Style
            <div>
              <select
                aria-label="Line style"
                value={style.variant ?? ''}
                onChange={(e) => set({ variant: (e.target.value || undefined) as LineStyle['variant'] })}
              >
                <option value="">Auto</option>
                <option value="regular">Regular</option>
                <option value="bold">Bold</option>
                <option value="italic">Italic</option>
              </select>
              <ChevronDown size={14} />
            </div>
          </label>
        </div>
      )}
    </section>
  )
}

// Handle both direct manipulation of section headings on the sheet and the sidebar list.
// Native pointer capture also works on touch screens and across page boundaries.
type DragProps = { doc: Resume; update: Update; s: Section; sheet?: boolean; top?: number }
export function SectionGrip({ doc, update, s, sheet, top }: DragProps) {
  const locked = sectionRank(doc, s) < 0,
    name = s.title || 'Untitled section'
  const cleanup = useRef<() => void>(() => {})
  const [drag, setDrag] = useState(false)
  useEffect(() => () => cleanup.current(), [])
  const index = doc.sections.findIndex((v) => s.id === v.id)
  const target = useRef(index)
  const slot = sheet ? 'sheet' : 'list'
  const title = locked
    ? 'Education comes first and Work Experience comes second for students.'
    : 'Drag to reorder, or use the up and down keys.'
  if (locked)
    return sheet ? null : (
      <span className="tl-lock" title={title} aria-label={title}>
        <LockKeyhole size={14} />
      </span>
    )
  return (
    <button
      type="button"
      className={'tl-grip' + (sheet ? ' tl-sheet-grip' : '')}
      data-grip={slot}
      data-position={index}
      aria-label={'Move ' + name}
      title={title}
      style={sheet ? { top: top + '%' } : undefined}
      data-moving={drag || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          cleanup.current()
          return
        }
        if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
        e.preventDefault()
        const to = index + (e.key === 'ArrowUp' ? -1 : 1)
        if (!doc.sections[to] || sectionRank(doc, doc.sections[to]) < 0) return
        update((d) => moveSection(d, s.id, to))
        if (sheet)
          requestAnimationFrame(
            () =>
              e.target instanceof HTMLElement &&
              e.target
                .closest('.tl-canvas')
                ?.querySelector<HTMLElement>('[data-grip="sheet"][data-position="' + to + '"]')
                ?.focus(),
          )
      }}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary) return
        const handle = e.currentTarget
        const scope = handle.closest<HTMLElement>(sheet ? '.tl-canvas' : '.tl-inside')!
        const list = Array.from(scope.querySelectorAll<HTMLElement>('[data-grip="' + slot + '"]'))
        const mark = (button: HTMLElement) =>
          sheet ? button : button.closest<HTMLElement>('.tl-accordion')!
        let active: HTMLElement = handle,
          frame = 0,
          y = e.clientY
        target.current = index
        handle.setPointerCapture(e.pointerId)
        setDrag(true)
        const move = (ev: PointerEvent) => {
          y = ev.clientY
          draw()
        }
        function draw() {
          let distance = Infinity
          for (const item of list) {
            const r = item.getBoundingClientRect()
            const delta = Math.abs(r.top + r.height / 2 - y)
            if (delta < distance) {
              distance = delta
              active = item
            }
            delete mark(item).dataset.drop
          }
          target.current = Number(active.dataset.position)
          if (target.current !== index)
            mark(active).dataset.drop = target.current < index ? 'before' : 'after'
        }
        const scroll = () => {
          const bounds = scope.getBoundingClientRect()
          if (y < bounds.top + 35 || y > bounds.bottom - 35) {
            scope.scrollTop += y < bounds.top + 35 ? -9 : 9
            draw()
          }
          frame = requestAnimationFrame(scroll)
        }
        frame = requestAnimationFrame(scroll)
        function end(ev: PointerEvent) {
          y = ev.clientY
          draw()
          cleanup.current()
          if (target.current !== index) update((d) => moveSection(d, s.id, target.current))
        }
        function cancel() {
          for (const item of list) delete mark(item).dataset.drop
          cancelAnimationFrame(frame)
          handle.removeEventListener('pointermove', move)
          handle.removeEventListener('pointerup', end)
          handle.removeEventListener('lostpointercapture', cancel)
          handle.removeEventListener('pointercancel', cancel)
          cleanup.current = () => {}
          setDrag(false)
        }
        cleanup.current = cancel
        handle.addEventListener('pointermove', move)
        handle.addEventListener('pointerup', end)
        handle.addEventListener('lostpointercapture', cancel)
        handle.addEventListener('pointercancel', cancel)
      }}
    >
      <GripVertical size={17} />
    </button>
  )
}
