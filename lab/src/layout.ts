import { skillLine } from './skills'
import {
  type Resume,
  type LineStyle,
  fonts,
  lineKey,
  type Locator,
  linkFor,
  formatDates,
  safeURL,
  ordered,
  isEducation,
  educationField,
} from './model'
import { fontID, width, unsupported, fontRuns } from './fonts'
export const W = 612,
  H = 792
export type Ink = { font: string; size: number; color: string }
type TextMark = Ink & { type: 'text'; x: number; y: number; text: string; w: number; url?: string }
type BlockMark = { type: 'rect' | 'dot'; x: number; y: number; w: number; h: number; color: string }
export type Mark = TextMark | BlockMark
export interface Line {
  marks: Mark[]
  ref: Locator
  y: number
  advance: number
  before: number
  stick: boolean
}
export type Layout = { pages: Line[][]; missing: string[] }
const clean = (t: string) => t.normalize('NFC').replace(/\s+/g, ' ').trim()
const measure = (s: string, f: Ink) => width(s, f.font, f.size)
// Only body copy uses these runs. Header contacts, dates and academic grades keep their own styling.
const metric =
  /((?:[$€£])?\b\d+(?:,\d{3})*(?:\.\d+)?(?:%|[kKmMbBxX]\b|\s+(?:million|billion|thousand)\b)?\+?)/g
function metricRuns(value: string, face: Ink, x: number, emphasis: Ink): Mark[] {
  const runs: Mark[] = []
  for (const [i, part] of value.split(metric).entries()) {
    if (!part) continue
    const mark = text(part, i % 2 ? emphasis : face, x)
    runs.push(mark)
    x += mark.w
  }
  return runs
}
function text(str: string, f: Ink, x: number, url?: string): TextMark {
  return { ...f, type: 'text', text: str, x, w: measure(str, f), y: 0, url }
}
// Preserve a single URL annotation and editing target across any fallback letters.
export function paintText(mark: TextMark) {
  let x = mark.x
  return fontRuns(mark.text, mark.font).map(({ font, text: part }) => {
    const run = text(part, { ...mark, font }, x)
    x += run.w
    return run
  })
}
function rect(x: number, y: number, w: number, h: number, color: string): BlockMark {
  return { type: 'rect', x, y, w, h, color }
}
export function wrap(t: string, f: Ink, room: number) {
  const lines: string[] = []
  for (const para of t.split('\n')) {
    let line = ''
    for (const word of clean(para).split(' ')) {
      if (!word) continue
      const test = line ? line + ' ' + word : word
      if (measure(test, f) <= room) {
        line = test
        continue
      }
      if (line) lines.push(line)
      line = ''
      let wordWidth = 0
      for (const c of word) {
        const w = measure(c, f)
        if (wordWidth + w > room) {
          lines.push(line)
          line = ''
          wordWidth = 0
        }
        line += c
        wordWidth += w
      }
    }
    if (line) lines.push(line)
  }
  return lines
}
// Keep a short final phrase together without adding another line or changing the copy.
function wrapBullet(value: string, face: Ink, room: number, emphasis: Ink) {
  const length = (s: string) =>
    s.split(metric).reduce((n, v, i) => n + measure(v, i % 2 ? emphasis : face), 0)
  const lines: string[] = []
  for (const paragraph of value.split('\n')) {
    let line = ''
    for (const word of clean(paragraph).split(' ')) {
      const added = line ? line + ' ' + word : word
      if (length(added) <= room) {
        line = added
        continue
      }
      if (line) lines.push(line)
      line = ''
      for (const c of word) {
        if (length(line + c) > room) {
          lines.push(line)
          line = ''
        }
        line += c
      }
    }
    if (line) lines.push(line)
  }
  const end = lines.length - 1
  if (end < 1 || value.includes('\n')) return lines
  while (length(lines[end]) < room * 0.24) {
    const prev = lines[end - 1]
    const cut = prev.lastIndexOf(' ')
    if (cut < 1) break
    const tail = prev.slice(cut + 1) + ' ' + lines[end]
    if (length(tail) > room * 0.48 || length(prev.slice(0, cut)) < room * 0.58) break
    lines[end - 1] = prev.slice(0, cut)
    lines[end] = tail
  }
  return lines
}
// A formatting override belongs to an authored line. Re-measure it in the new face
// before wrapping, so drawing, hit targets and PDF output continue to agree.
function styled(ink: Ink, change?: LineStyle): Ink {
  if (!change) return ink
  const base = Number(ink.font.at(-1))
  const variant = change.variant
    ? ['regular', 'italic', 'bold'].indexOf(change.variant)
    : base === 4
      ? 2
      : base === 3
        ? ink.font.includes('ReferenceSerif')
          ? 1
          : 0
        : base
  const family = change.font ?? fonts.find((f) => ink.font.startsWith(fontID(f).slice(0, -1)))!
  return {
    ...ink,
    font: change.font || change.variant ? fontID(family, variant) : ink.font,
    size: change.size ?? ink.size,
  }
}
export function typeset(doc: Resume): Layout {
  const st = doc.style
  const elegant = st.template === 'Elegant',
    simple = st.template === 'Simple',
    data = st.template === 'Versatile',
    general = st.template === 'All-Rounder',
    modern = st.template === 'Modern',
    jake = st.template === 'Jake’s',
    business = st.template === 'Business',
    standard = st.template === 'Standard'
  const px = st.bodySize,
    ln = px * st.line,
    margin = st.margin,
    R = W - margin,
    room = R - margin
  const leftEdge = margin,
    rightEdge = R
  const entryWidth = rightEdge - leftEdge
  const base: Ink = {
    font: fontID(st.body),
    size: px,
    color: business ? '#080808' : '#121215',
  }
  const bold: Ink = {
    font: fontID(elegant ? st.heading : st.body, 2),
    size: elegant ? px * 0.94 : jake ? px * 1.09 : px,
    color: '#131315',
  }
  const sub: Ink = {
    ...base,
    font: fontID(st.body, modern ? 0 : 1),
    size: elegant ? px * 1.05 : business ? px * 0.975 : px,
  }
  const hasCaps = standard && st.heading === 'Classic Serif'
  const head: Ink = {
    font: fontID(st.heading, hasCaps ? 3 : general ? 0 : jake && st.heading === 'TeX Roman' ? 4 : 2),
    size: st.headingSize,
    color: st.accent,
  }
  let name: Ink = {
    ...head,
    font: hasCaps
      ? fontID('Libre Caslon Text', 2)
      : fontID(st.heading, jake && st.heading === 'TeX Roman' ? 4 : 2),
    size: st.nameSize,
  }
  let info: Ink = {
    ...base,
    color: simple || elegant ? '#303036' : base.color,
    size: px * (standard ? 0.95 : simple || elegant ? 0.96 : 1),
  }
  const rows: Line[] = []
  let ref: Locator = { section: 'person', part: 'name' }
  const current = () => doc.lineStyles?.[lineKey(ref)]
  name = styled(name, current())
  function push(marks: Mark[], advance = ln, before = 0, stick = false) {
    if (current() && ref.part !== 'name') {
      const size = Math.max(0, ...marks.map((m) => (m.type === 'text' ? m.size : 0)))
      advance = Math.max(advance, size * st.line)
    }
    rows.push({ marks, ref, y: 0, advance, before, stick })
  }
  const center = (v: string, f: Ink) => text(v, f, (W - measure(v, f)) / 2)
  for (const [n, s] of wrap(doc.person.name, name, room - 4).entries())
    push([center(s, name)], name.size * (n ? 1.1 : jake ? 0.67 : data ? 0.76 : 0.91))

  // All templates share the same contact order and link treatment.
  ref = { section: 'person', part: 'contacts' }
  info = styled(info, current())
  const person = doc.person
  const extras = [person.location, person.citizenship, person.headline].map((label) => ({
    label: label ?? '',
    url: '',
  }))
  const contacts = [...person.contacts, ...extras].filter((c) => clean(c.label))
  const sep = ' | '
  const total = measure(contacts.map((c) => clean(c.label)).join(sep), info)
  // Keep typical optional details on the same line. Very long custom URLs wrap safely.
  if (total > room && !current()?.size)
    info.size = Math.min(info.size, Math.max(8.5, Math.floor((10 * info.size * room) / total) / 10))
  const sepWidth = measure(sep, info)
  let items: { label: string; url: string }[] = [],
    len = 0,
    firstContact = true
  function finishLine() {
    if (!items.length) return
    let x = (W - len) / 2
    const marks: Mark[] = []
    for (const [i, c] of items.entries()) {
      if (i) {
        marks.push(text(sep, info, x))
        x += sepWidth
      }
      const web =
        /^https?:\/\//i.test(c.url) &&
        (/^(?:website|linkedin|github)$/i.test(c.label) ||
          /(^|\.)(linkedin\.com|github\.com)$/i.test(new URL(c.url).hostname) ||
          (/^https?:\/\//i.test(c.label) && c.label === c.url))
      const m = text(c.label, web ? { ...info, color: '#1658a8' } : info, x, c.url)
      if (web) marks.push(rect(x, info.size * 0.19, m.w, 0.57, m.color))
      marks.push(m)
      x += m.w
    }
    const pitch = Math.max(ln, px * 1.15 + name.size * (jake ? 0.1 : data ? 0.4 : 0.23))
    push(marks, firstContact ? pitch : ln)
    firstContact = false
    items = []
    len = 0
  }
  for (const c of contacts) {
    const url = linkFor(c)
    for (const part of wrap(c.label, info, room)) {
      const w = measure(part, info)
      if (len + w + sepWidth > room) finishLine()
      len += w + (items.length ? sepWidth : 0)
      items.push({ label: part, url })
    }
  }
  finishLine()
  function pair(
    l: string,
    r: string,
    face: Ink,
    before: number,
    stick: boolean,
    url?: string,
    secondary = face,
  ) {
    l = clean(l)
    r = clean(r)
    if (!l && !r) return
    const rw = measure(r, secondary)
    const together = !r || !l || measure(l, face) + rw + px * 1.15 <= entryWidth
    if (together && rw <= entryWidth && measure(l, face) <= entryWidth) {
      push(
        [
          ...(l ? [text(l, face, leftEdge, url)] : []),
          ...(r ? [text(r, secondary, rightEdge - rw)] : []),
        ],
        Math.max(ln, face.size * 1.09),
        before,
        stick,
      )
      return
    }
    const left = wrap(l, face, entryWidth),
      right = wrap(r, secondary, entryWidth)
    for (const v of left) {
      push([text(v, face, leftEdge, url)], ln, before, true)
      before = 0
    }
    for (const v of right) {
      push([text(v, secondary, rightEdge - measure(v, secondary))], ln, before, true)
      before = 0
    }
    rows.at(-1)!.stick = stick
  }
  // Rule position, spacing, and indents in points. Gaps scale with the editor's section gap.
  const spec = {
    Elegant: {
      y: 3.55,
      h: 1.05,
      after: 5,
      first: 0.52,
      gap: 0.78,
      item: 0.59,
      indent: 30,
      dot: 15,
      radius: 0.19,
    },
    Modern: {
      y: 3.6,
      h: 0.62,
      after: 5.6,
      first: 0.5,
      gap: 0.88,
      item: 0.85,
      indent: 14.5,
      dot: 3.5,
      radius: 0.19,
    },
    Versatile: {
      y: 5.7,
      h: 0.72,
      after: 6,
      first: 0.68,
      gap: 0.68,
      item: 0.54,
      indent: 18,
      dot: 1.5,
      radius: 0.12,
    },
    'All-Rounder': {
      y: 4.1,
      h: 0.65,
      after: 5.4,
      first: 0.58,
      gap: 0.84,
      item: 0.64,
      indent: 15,
      dot: 8,
      radius: 0.113,
    },
    Simple: {
      y: 5.1,
      h: 0.8,
      after: 6,
      first: 0.52,
      gap: 0.78,
      item: 0.7,
      indent: 13,
      dot: 2,
      radius: 0.139,
    },
    'Jake’s': {
      y: 4.35,
      h: 0.52,
      after: 5.5,
      first: 0.38,
      gap: 0.65,
      item: 0.42,
      indent: 23.5,
      dot: 16.5,
      radius: 0.135,
    },
    Business: {
      y: 2.45,
      h: 0.76,
      after: 2,
      first: 0.99,
      gap: 0.96,
      item: 0.93,
      indent: 18,
      dot: 3.5,
      radius: 0.206,
    },
    Custom: {
      y: 4.5,
      h: 0.7,
      after: 5.5,
      first: 0.68,
      gap: 0.86,
      item: 0.64,
      indent: 14,
      dot: 3.5,
      radius: 0.15,
    },
    Standard: {
      y: 3.95,
      h: 0.45,
      after: 5,
      first: 0.52,
      gap: 0.96,
      item: 0.45,
      indent: 14,
      dot: 7,
      radius: 0.122,
    },
  }[st.template]
  const locationFace = data || general ? base : jake ? { ...bold, size: px } : bold
  const { indent } = spec
  function bulletMark(): Mark {
    const r = spec.radius * px
    const centerX = spec.dot
    return {
      type: data ? 'rect' : 'dot',
      x: leftEdge + centerX - r,
      y: -px * 0.295 - r,
      w: r * 2,
      h: r * 2,
      color: base.color,
    }
  }
  const metricFace = { ...base, font: fontID(st.body, 2) }
  let first = true
  for (const section of ordered(doc).sections) {
    const isText = section.kind === 'text'
    const entries = section.items.filter((i) =>
      [i.title, i.role, i.location, i.dates, ...i.bullets].some((t) => clean(t)),
    )
    if (isText ? !clean(section.text) : !entries.length) continue
    ref = { section: section.id, part: 'heading' }
    const sectionHead = styled(head, current())
    const title =
      jake || hasCaps || st.template === 'Custom' ? section.title : section.title.toUpperCase()
    const ns = wrap(title, sectionHead, room)
    const sectionGap = first ? spec.first : spec.gap
    for (const [j, label] of ns.entries()) {
      const marks: Mark[] = [text(label, sectionHead, margin)]
      if (j === ns.length - 1)
        marks.push(rect(margin, spec.y, room, spec.h, simple ? '#202025' : head.color))
      push(marks, Math.max(ln, sectionHead.size * 1.1), j ? 0 : st.gap * sectionGap, true)
    }
    first = false
    let offset = ns.length ? spec.after : 0
    if (isText) {
      const skills = section.id === 'skills'
      const bullet = standard && skills
      const inset = bullet ? indent : jake && skills ? 10 : 0
      for (const [index, line] of section.text.split('\n').entries()) {
        ref = { section: section.id, part: 'text', row: index }
        const rowInk = styled(base, current()),
          emphasis = styled(metricFace, current())
        if (!skills) {
          for (const row of wrapBullet(line, rowInk, entryWidth, emphasis)) {
            push(metricRuns(row, rowInk, leftEdge, emphasis), ln, offset)
            offset = 0
          }
          continue
        }
        const row = skills ? skillLine(line) : { label: '', value: line }
        const label = clean(row.label) && clean(row.value) ? clean(row.label) + ': ' : ''
        const value = label ? row.value : skills && line.includes(':') ? row.value : line
        if (!clean(value)) continue
        const room = entryWidth - inset,
          x = leftEdge + inset
        // A label is measured in its actual bold face before wrapping the first line.
        const extra = measure(label, emphasis) - measure(label, rowInk)
        const lines = wrap(label + value, rowInk, room - Math.max(0, extra))
        for (const [index, t] of lines.entries()) {
          const isLabel = !index && label && (t.startsWith(label) || t === label.trim())
          const first = isLabel ? text(t === label.trim() ? t : label, emphasis, x) : null
          const marks: Mark[] = first ? [first] : [text(t, rowInk, x)]
          if (first && t.length > label.length)
            marks.push(text(t.slice(label.length), rowInk, x + first.w))
          if (bullet && index === 0) marks.unshift(bulletMark())
          push(marks, ln, offset)
          offset = 0
        }
      }
      continue
    }
    for (const i of entries) {
      const id = { section: section.id, entry: i.id }
      ref = { ...id, part: 'title' }
      const titleInk = styled(bold, current()),
        tagInk = styled(modern && isEducation(section) ? base : locationFace, current())
      const titleStyle = current()
      const roleRef: Locator = { ...id, part: 'role' }
      const roleStyle = doc.lineStyles?.[lineKey(roleRef)]
      const url = safeURL(i.url)
      const academic = isEducation(section)
      const bullets = i.bullets.map((t, index) => ({ t, index })).filter((b) => clean(b.t))
      if (academic && jake) {
        const rank = (t: string) =>
          /^GPA:/i.test(t)
            ? 0
            : educationField(t)?.label === 'Honors & Awards'
              ? 1
              : educationField(t)
                ? 2
                : 3
        bullets.sort((a, b) => rank(a.t) - rank(b.t))
      }
      const location = clean(i.location),
        date = formatDates(clean(i.dates))
      // A compact item with a location still gets two lines for the right column.
      if (section.kind === 'compact' && !location && (simple || elegant)) {
        const baseInk = styled(base, titleStyle),
          subInk = styled(sub, titleStyle),
          strongInk = styled(metricFace, titleStyle)
        const label = [i.title, i.role].map(clean).filter(Boolean).join(' · ')
        const dateWidth = date ? measure(date, subInk) + 6 : 0
        const desc = bullets.map((b) => clean(b.t)).join(' ')
        const separator = ' · '
        if (
          label &&
          measure(label, titleInk) +
            metricRuns(desc ? separator + desc : '', baseInk, 0, strongInk).reduce(
              (n, m) => n + m.w,
              0,
            ) +
            dateWidth <=
            entryWidth
        ) {
          const l = text(label, titleInk, leftEdge, url)
          const parts: Mark[] = [l]
          if (desc) parts.push(...metricRuns(separator + desc, baseInk, leftEdge + l.w, strongInk))
          if (date) parts.push(text(date, subInk, rightEdge - dateWidth + 6))
          push(parts, ln, offset)
        } else {
          pair(label, date, titleInk, offset, !!desc, url, subInk)
          for (const t of wrapBullet(desc, baseInk, entryWidth, strongInk))
            push(metricRuns(t, baseInk, leftEdge, strongInk), ln, label || date ? 0 : offset)
        }
        offset = 1
        continue
      }
      const title = clean(i.title),
        role = clean(i.role)
      const top = !!(title || location),
        subtitle = !!(role || date)
      const project =
        (jake || data || general) && section.id === 'projects' && !location && title && role
      const divider = ' | '
      const projectTitle = styled({ ...bold, size: px }, titleStyle)
      const projectDetails = styled(sub, titleStyle)
      const projectPipe = styled(base, titleStyle)
      const dateFace = jake ? projectTitle : data ? projectDetails : projectPipe
      const projectWidth =
        measure(title, projectTitle) + measure(divider, projectPipe) + measure(role, projectDetails)
      if (
        project &&
        !roleStyle &&
        projectWidth + (date ? measure(date, dateFace) + px : 0) <= entryWidth
      ) {
        const label = text(title, projectTitle, leftEdge, url)
        const pipe = text(divider, projectPipe, label.x + label.w)
        const parts = [label, pipe, text(role, projectDetails, pipe.x + pipe.w)]
        if (date) parts.push(text(date, dateFace, rightEdge - measure(date, dateFace)))
        push(parts, ln, offset, !!bullets.length)
      } else {
        if (top) pair(title, location, titleInk, offset, subtitle || !!bullets.length, url, tagInk)
        if (subtitle) {
          ref = roleRef
          const subtitleInk =
            modern && academic
              ? { ...sub, font: fontID(st.body, st.body === 'Reference Serif' ? 3 : 1) }
              : sub
          pair(
            role,
            date,
            styled(subtitleInk, roleStyle),
            top ? (jake ? 1 : 0) : offset,
            !!bullets.length,
            undefined,
            styled(sub, roleStyle),
          )
        }
      }
      let extra = top || subtitle ? (simple ? 1 : jake || modern || elegant ? 0 : 0.65) : offset
      for (const { t, index } of bullets) {
        ref = { ...id, index, part: 'bullet' }
        const bodyInk = styled(base, current()),
          strong = styled(metricFace, current())
        if (
          academic &&
          /^(?:GPA|Honors?(?: (?:&|and) (?:Awards|Activities))?|(?:Relevant )?Coursework|Awards|Scholarships?):/i.test(
            t,
          )
        ) {
          const field = educationField(t)
          const pair = field && jake ? field : skillLine(t)
          if (!pair.value.trim()) continue
          const label = pair.label + ': '
          const emphasis = strong
          const room = entryWidth - (data ? indent : 0)
          const x = leftEdge + (data ? indent : 0)
          const w = measure(label, emphasis)
          const lines = wrap(
            label + pair.value,
            bodyInk,
            room - Math.max(0, w - measure(label, bodyInk)),
          )
          for (const [k, line] of lines.entries()) {
            const m: Mark[] = []
            if (!k && data) m.push(bulletMark())
            if (!k && line.startsWith(label))
              m.push(text(label, emphasis, x), text(line.slice(label.length), bodyInk, x + w))
            else m.push(text(line, bodyInk, x))
            push(m, ln, extra)
            extra = 0
          }
          continue
        }
        for (const [k, row] of wrapBullet(t, bodyInk, entryWidth - indent, strong).entries()) {
          const marks = metricRuns(row, bodyInk, leftEdge + indent, strong)
          if (!k) marks.unshift(bulletMark())
          push(marks, ln, extra)
          extra = 0
        }
        extra = jake || modern ? 0 : general ? 0.6 : 0.37
      }
      offset = st.gap * spec.item
    }
  }
  const pages: Line[][] = [[]]
  const missing = new Set<string>()
  let y = margin + (business ? 11 : 0)
  for (const [idx, l] of rows.entries()) {
    let needed = l.advance
    for (let k = idx; rows[k]?.stick && rows[k + 1] && k < idx + 4; k++)
      needed += rows[k + 1].advance + rows[k + 1].before
    if (pages.at(-1)!.length && y + l.before + needed > H - margin) {
      pages.push([])
      y = margin
    }
    y += l.advance + (pages.at(-1)!.length ? l.before : 0)
    l.y = y - l.advance * 0.18
    for (const m of l.marks)
      if (m.type === 'text') for (const c of unsupported(m.font, m.text)) missing.add(c)
    pages.at(-1)!.push(l)
  }
  return { pages, missing: [...missing] }
}

// Search a small set of readable styles. Never shorten content or hide a page.
export function fitOnePage(doc: Resume) {
  if (typeset(doc).pages.length <= 1) return doc.style
  const original = doc.style
  for (const change of [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5]) {
    for (const level of [0.2, 0.4, 0.6, 0.8, 1]) {
      const floor = (current: number, min: number) => Math.min(current, min)
      const style = {
        ...original,
        margin: Math.round(original.margin - level * (original.margin - floor(original.margin, 24))),
        gap: Math.round(original.gap - level * (original.gap - floor(original.gap, 7))),
        line: Number((original.line - level * (original.line - floor(original.line, 1.14))).toFixed(2)),
        bodySize: Math.max(floor(original.bodySize, 9.5), original.bodySize - change),
      }
      if (typeset({ ...doc, style }).pages.length === 1) return style
    }
    if (original.bodySize - change <= 9.5) break
  }
  return null
}
