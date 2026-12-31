import {
  blank,
  experienceTitle,
  leadershipTitle,
  ordered,
  type CareerStage,
  entry,
  readResume,
  safeURL,
  section,
  skillTitle,
  type Entry,
  type Link,
  type Resume,
  type Template,
} from './schema'
import { groupSkills } from './skills'
import { ImportError, maxChars } from './files'
const academicDetail =
  /^(?:GPA|honors?(?: (?:&|and) (?:awards|activities))?|(?:relevant )?coursework|awards|scholarships?):/i
const bullet = /^(?:[•▪▫●○◦·‣◆‒–—*]|[-+]\s|\d{1,2}[.)]\s)\s*/
const compact = (v: string) => v.replace(/\s+/g, ' ').trim()
const titleCase = (s: string) =>
  s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s/&])\w/g, (v) => v.toUpperCase()) : s
const sectionTypes: [string, RegExp][] = [
  [
    'experience',
    /^(?:(?:related|relevant|career|work|professional|employment|industry|internship|business|research|technical|selected|additional|consulting|full.time|professional work)(?: & leadership)? )?(?:experiences?|history|employment|roles?)$|^(employment history|career history|work history|employment|work & leadership|internships?|professional background)$/,
  ],
  [
    'education',
    /^(education(?: & (?:honors|training|certifications))?|academic (?:background|qualifications)|academics|qualifications|degrees?)$/,
  ],
  [
    'projects',
    /^(?:(?:featured|selected|personal|technical|relevant|key|engineering|academic|side|research|notable|independent|software|product) )?(?:projects?|project experience|projects & research|research & projects|portfolio|ventures?)(?: & (?:ventures|leadership))?$/,
  ],
  [
    'leadership',
    /^(?:(?:extracurriculars?|campus|volunteer|community)(?: & )?)?(?:leadership|volunteering|extracurriculars?|activities|volunteer work|community involvement|volunteer experience|leadership & activities|leadership & involvement)(?: experience)?$|^(?:leadership & (?:service|extracurriculars?|community|extracurricular activities)|extracurricular activities|extracurricular activities & leadership)$/,
  ],
  [
    'skills',
    /^(?:(?:technical|professional|key|core|additional|relevant|analytical|computer|product|technology|software|programming|technical & business|additional information &|interests &|tools &) )?(?:skills?|competencies|expertise|technologies|toolbox|tools|skill set)(?: & (?:abilities|tools|technologies|certifications|interests|expertise|qualifications|languages))?$|^additional (?:information|skills & interests)$/,
  ],
  [
    'summary',
    /^(?:professional |career |executive |personal |technical )?(?:profile|statement|summary|objective|about|about me|highlights|summary of qualifications)$/,
  ],
  [
    'other',
    /^(?:professional )?(certifications?|licenses?|awards?|honors?|honors & awards|languages|interests|coursework|relevant coursework|publications|training|affiliations|associations|achievements|public speaking|volunteer service|community service|certifications & licenses|licenses & certifications|patents|scholarships|military service|references|research|achievements & certifications)$/,
  ],
]
function heading(line: string) {
  const s = compact(line)
    .toLowerCase()
    .replace(/\s+(and|&)\s+/g, ' & ')
    .replace(/[:\s]+$/, '')
  return sectionTypes.find(([, pattern]) => pattern.test(s))?.[0]
}
const when =
  /(?:(?:expected(?: graduation)?|graduation(?: date)?|class of)\s*:?\s*)?(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|summer|fall|spring|winter)\.?,?\s+|\d{1,2}[/.-])?(?:19|20)\d{2}/
    .source
const dates = new RegExp(
  '\\b(' +
    when +
    '(?:\\s*(?:[-–—−]|to|through)\\s*(?:' +
    when +
    '|present|current|now|ongoing|today))?)\\s*$',
  'i',
)
const location =
  /(?:\b(?:[Rr]emote|[Hh]ybrid|[Oo]n.site)(?:\s*\([^)]+\))?$|^[\p{L} .'-]{2,38},\s*(?:[A-Z]{2}|Canada|India|UK|France|Germany|England|Mexico|United Kingdom|United States|Australia|Spain|Brazil)$)/u
const role =
  /\b(?:manager|intern|associate|analyst|engineer|scientist|director|founder|consultant|developer|specialist|president|coordinator|designer|researcher|assistant|lead|strategist|technician|teacher|fellow|officer|administrator|supervisor|accountant|architect|advisor)\b/i
const school = /\b(?:university|college|school|institute|academy|polytechnic)\b/i
const degree =
  /^(?:b\.?s\.?|b\.?a\.?|b\.?b\.?a\.?|m\.?s\.?|m\.?b\.?a\.?|ph\.?d\.?|bachelor|master|associate|doctor|diploma)\b/i
const columns = (s: string) =>
  s
    .split(/\t+|\s{2,}|\s*[|•·]\s*/)
    .map(compact)
    .filter(Boolean)
function metadata(line: string, kind: string) {
  const parts = columns(line)
  const time = parts.findIndex((v) => dates.test(v))
  const date = parts[time]?.match(dates)
  if (date) {
    const left = parts[time].slice(0, date.index).replace(/[\s|·–—-]+$/, '')
    parts.splice(time, 1, ...(left ? [left] : []))
  }
  const loc = parts.findIndex(
    (x) => location.test(x) && !role.test(x) && !school.test(x) && !degree.test(x),
  )
  const city = loc >= 0 ? parts.splice(loc, 1)[0] : ''
  let title = parts.shift() ?? '',
    description = parts.join(' | ')
  const joined = title.match(/^(.+?)\s+(?:at|@|[-–—])\s+(.+)$/i)
  if (
    kind === 'experience' &&
    joined &&
    !description &&
    (role.test(joined[1]) || role.test(joined[2]))
  ) {
    description = joined[2]
    title = joined[1]
  }
  if (
    description &&
    ((kind === 'experience' && role.test(title) && !role.test(description)) ||
      (kind === 'education' && degree.test(title) && school.test(description)))
  )
    [title, description] = [description, title]
  return { title, role: description, location: city, dates: date?.[1] ?? '' }
}
function parseEntries(lines: string[], kind: string, id: string) {
  const items: Entry[] = []
  let current: Entry | undefined,
    gap = false
  const start = (v: ReturnType<typeof metadata>) => {
    current = entry(id + '-' + (items.length + 1), v.title, v.role, v.location, v.dates)
    items.push(current)
  }
  for (const [pos, line] of lines.entries()) {
    if (!line) {
      gap = true
      continue
    }
    const marked = bullet.test(line)
    const value = compact(line.replace(bullet, ''))
    if (!value) continue
    if (marked || (kind === 'education' && academicDetail.test(value))) {
      if (!current) start(metadata('', kind))
      current!.bullets.push(value)
      gap = false
      continue
    }
    if (kind === 'leadership' && line.includes(' · ') && columns(line).length >= 3) {
      const [org, job, ...notes] = columns(line)
      const details = metadata(job, kind)
      start({ title: org, role: details.title, location: '', dates: details.dates })
      current!.bullets.push(notes.join(' · '))
      gap = false
      continue
    }
    const meta = metadata(line, kind)
    const next = lines[pos + 1] ?? ''
    const nextHeader =
      next &&
      !bullet.test(next) &&
      (dates.test(next) || columns(next).length > 1 || role.test(next) || degree.test(next))
    const continuation =
      !!current?.bullets.length &&
      !gap &&
      !/[.!?]$/.test(current.bullets.at(-1)!) &&
      !meta.dates &&
      !meta.location &&
      (!nextHeader ||
        /^[a-z]/.test(value) ||
        (!meta.role && /[.!?]$/.test(value) && value.split(' ').length >= 4))
    if (!current) start(meta)
    else if (continuation) current.bullets[current.bullets.length - 1] += ' ' + value
    else if (
      !current.bullets.length &&
      !meta.title &&
      (meta.dates || meta.location) &&
      !(meta.dates && current.dates) &&
      !(meta.location && current.location)
    ) {
      current.location ||= meta.location
      current.dates ||= meta.dates
    } else if (
      !current.bullets.length &&
      !current.role &&
      !meta.role &&
      !(meta.dates && current.dates) &&
      !(meta.location && current.location) &&
      !/^GPA\b|^coursework\b|^honors\b/i.test(value) &&
      !/[.!?]$/.test(value) &&
      value.length < 150
    ) {
      const invert =
        (kind === 'experience' && role.test(current.title) && !role.test(meta.title)) ||
        (kind === 'education' && degree.test(current.title) && school.test(meta.title))
      if (invert) {
        current.role = current.title
        current.title = meta.title
      } else current.role = meta.title
      current.location ||= meta.location
      current.dates ||= meta.dates
    } else if (
      meta.dates ||
      meta.location ||
      (value.length < 130 &&
        !/[.!?]$/.test(value) &&
        (nextHeader || gap || bullet.test(next) || meta.role))
    ) {
      start(meta)
    } else current.bullets.push(value)
    gap = false
  }
  return items
}
const contactPattern =
  /(?:https?:\/\/|www\.|(?:linkedin\.com|github\.com)\/)[^\s|•·<>]+|[a-zA-Z0-9._%+-]+@[\w.-]+\.[a-zA-Z]{2,}|(?:\+?\d{1,3}[\s.-])?(?:\(\d{2,4}\)|\d{2,4})[ .-]?\d{3,4}[ .-]?\d{4}\b|\+?\d[\d(). -]{7,}\d\b|(?:[a-z0-9-]+\.)+(?:com|org|io|dev|net|co|me|ai|design|tech|app)(?:\/[^\s|•·<>]*)?/gi
function readHeader(doc: Resume, lines: string[], warnings: string[]) {
  const phones: Link[] = [],
    profiles: Link[] = [],
    emails: Link[] = [],
    sites: Link[] = [],
    other: string[] = []
  for (const line of lines) {
    const remainder = line.replace(contactPattern, (raw: string) => {
      const s = raw.replace(/[,.;]+$/, '')
      if (s.includes('@') && !/^https?:/i.test(s)) emails.push({ label: s, url: '' })
      else if (/^[+(\d][\d(). -]+$/.test(s)) phones.push({ label: s, url: '' })
      else {
        const url = safeURL(/^https?:\/\//i.test(s) ? s : 'https://' + s)
        if (!url) return s
        const host = new URL(url).hostname
        if (/(^|\.)linkedin\.com$/i.test(host)) profiles.push({ label: 'LinkedIn', url })
        else
          sites.push({
            label: /(^|\.)github\.com$/i.test(host)
              ? 'GitHub'
              : sites.some((site) => site.label === 'Website')
                ? s
                : 'Website',
            url,
          })
      }
      return ' | '
    })
    for (const item of columns(remainder)) {
      const x = item
        .replace(
          /^(?:email|e-mail|tel(?:ephone)?|phone|cell|mobile|portfolio|linkedin|github|website|address|location|name)\s*:\s*/i,
          '',
        )
        .trim()
      if (!x || /^[,;:]+$/.test(x)) continue
      if (/^(linkedin|website|portfolio|github)$/i.test(x)) {
        if (!profiles.length && !sites.length) {
          warnings.push('Check any profile links shown without a URL.')
          sites.push({ label: x, url: '' })
        }
        continue
      }
      if (location.test(x) && !doc.person.location && !role.test(x)) doc.person.location = x
      else if (/\bcitizen(?:ship)?\b/i.test(x) && !doc.person.citizenship) doc.person.citizenship = x
      else other.push(x)
    }
  }
  doc.person.contacts = [...phones, ...profiles, ...emails, ...sites].filter(
    (c, i, a) => a.findIndex((x) => x.label === c.label && x.url === c.url) === i,
  )
  if (other.length && other[0].length < 95 && !/[!?]$/.test(other[0])) doc.person.name = other.shift()!
  if (other.length && other[0].length < 95 && !/[.!?]$/.test(other[0]))
    doc.person.headline = other.shift()!
  if (other.length) doc.sections.push(section('intro', 'Profile', [], 'text', other.join('\n')))
  if (!doc.person.name) warnings.push('No name detected. Check the first line.')
  if (!emails.length && !phones.length)
    warnings.push('No email or phone detected. Check the contact line.')
}
export type Imported = { doc: Resume; warnings: string[]; bulletCount: number }
export function parseResume(text: string, template: Template, stage: CareerStage = 'student'): Imported {
  if (!text.trim() || text.length > maxChars)
    throw new ImportError('Enter up to 60,000 characters of resume text.')
  const lines = text
    .normalize('NFKC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .split('\n')
    .map((l) => l.trim().replace(/^[\uF000-\uF8FF]/, '•'))
  const doc = blank(template, stage)
  doc.sections = []
  const warnings: string[] = []
  type Chunk = { kind: string; title: string; lines: string[] }
  const blocks: Chunk[] = []
  const top: string[] = []
  for (const line of lines) {
    const value = line.replace(/^#{1,4}\s+|:$/g, '')
    const inline = value.match(/^([^:\t]{2,45}):\s+(.+)$/)
    const kind =
      blocks.at(-1)?.kind === 'education' && academicDetail.test(value)
        ? undefined
        : heading(inline?.[1] ?? value)
    const uppercase =
      /^[\p{Lu}][\p{Lu} &/-]{2,48}$/u.test(value) &&
      !/^(?:IBM|AWS|NASA|USA|SQL|GPA|KPMG|CFA|EY|UK)$/.test(value)
    const last = blocks.at(-1)
    const custom =
      !!last &&
      uppercase &&
      !kind &&
      !last.lines.at(-1) &&
      last.lines.some(Boolean) &&
      !/[,|]/.test(value)
    if ((kind && !(inline && last?.kind === 'skills')) || custom) {
      blocks.push({
        kind: kind ?? 'other',
        title: titleCase(inline?.[1] ?? value),
        lines: inline ? [inline[2]] : [],
      })
    } else if (last) last.lines.push(line)
    else top.push(line)
  }
  const nonempty = top.filter(Boolean)
  if (!blocks.length) {
    const i = nonempty.findIndex((l) => l.search(contactPattern) !== -1)
    const count = i >= 0 && i < 4 ? i + 1 : 1
    if (nonempty.length > count)
      blocks.push({ kind: 'other', title: 'Resume details', lines: nonempty.splice(count) })
    warnings.push(
      'No standard section titles detected. Put headings like Experience, Education and Skills on separate lines to separate your entries.',
    )
  }
  readHeader(doc, nonempty, warnings)
  for (const [i, block] of blocks.entries()) {
    const { lines, kind } = block
    if (!lines.some(Boolean)) continue
    const id = kind === 'other' || doc.sections.some((s) => s.id === kind) ? 'section-' + i : kind
    if (kind === 'skills') {
      const raw = lines.filter(Boolean).join('\n')
      doc.sections.push(section(id, skillTitle(template), [], 'text', groupSkills(raw, template)))
    } else if (kind === 'other' || kind === 'summary') {
      doc.sections.push(
        section(
          id,
          block.title,
          [],
          'text',
          lines
            .filter(Boolean)
            .map(compact)
            .join(kind === 'summary' ? ' ' : '\n'),
        ),
      )
    } else {
      const items = parseEntries(lines, kind, id)
      if (items.length)
        doc.sections.push(
          section(
            id,
            id === 'leadership'
              ? leadershipTitle(stage)
              : id === 'experience' &&
                  /^(?:work |professional |internship )?experience$/i.test(block.title)
                ? experienceTitle(stage)
                : block.title,
            items,
          ),
        )
    }
  }
  if (!doc.sections.length)
    throw new ImportError('Include your experience, education or another section before importing.')
  doc.title = doc.person.name ? doc.person.name + ' – Resume' : 'Imported resume'
  if (stage === 'student' && !doc.sections.some((s) => s.id === 'education')) {
    warnings.push(
      'No education section detected. Add an Education heading above your school to list it first.',
    )
  }
  const bulletCount = doc.sections.reduce(
    (n, s) =>
      n +
      s.items.reduce(
        (v, i) => v + i.bullets.filter((b) => s.id !== 'education' || !academicDetail.test(b)).length,
        0,
      ),
    0,
  )
  if (
    doc.sections.find((s) => s.id === 'experience')?.items.some((i) => !i.title || !i.role || !i.dates)
  )
    warnings.push('Check that each employer, role and date landed together.')
  try {
    return { doc: ordered(readResume(doc), true), warnings: [...new Set(warnings)], bulletCount }
  } catch {
    throw new ImportError(
      'Some entries are too long or too numerous. Split long paragraphs into bullets or shorten the source.',
    )
  }
}
