export const fonts = [
  'EB Garamond',
  'Libre Caslon Text',
  'Neuton',
  'Roboto',
  'Nunito',
  'TeX Roman',
  'Classic Serif',
  'Business Roman',
  'Reference Serif',
  'Times New Roman',
] as const
export type Family = (typeof fonts)[number]
export const templates = [
  'Standard',
  'Simple',
  'Jake’s',
  'Versatile',
  'Business',
  'Elegant',
  'Modern',
  'All-Rounder',
  'Custom',
] as const
export const stages = ['student', 'professional'] as const
export type CareerStage = (typeof stages)[number]
export const stageNames = { student: 'Student / Early Career', professional: 'Career Professional' }
export type Template = (typeof templates)[number]
export type Style = {
  template: Template
  body: Family
  heading: Family
  bodySize: number
  headingSize: number
  nameSize: number
  line: number
  gap: number
  margin: number
  accent: string
}
export type Link = { label: string; url: string }
export type Entry = {
  id: string
  title: string
  role: string
  location: string
  dates: string
  url: string
  bullets: string[]
}
export type Section = {
  id: string
  title: string
  kind: 'entries' | 'text' | 'compact'
  items: Entry[]
  text: string
}
export type LineStyle = { font?: Family; size?: number; variant?: 'regular' | 'italic' | 'bold' }
export type Resume = {
  lineStyles?: Record<string, LineStyle>
  manualOrder?: boolean
  version: 1
  stage?: CareerStage
  title: string
  person: { name: string; headline: string; location?: string; citizenship?: string; contacts: Link[] }
  sections: Section[]
  style: Style
  target: string
}
export type Locator = {
  section: string
  entry?: string
  index?: number
  part?: 'name' | 'contacts' | 'heading' | 'title' | 'role' | 'bullet' | 'text'
  row?: number
}
export const lineKey = (l: Locator) =>
  [l.section, l.entry || '', l.part || '', l.index ?? l.row ?? ''].join('/')

export const defaults: Record<Template, Style> = {
  Custom: {
    template: 'Custom',
    body: 'Roboto',
    heading: 'Libre Caslon Text',
    nameSize: 22,
    headingSize: 11.5,
    bodySize: 10,
    line: 1.31,
    gap: 18,
    margin: 34,
    accent: '#283d67',
  },
  Elegant: {
    template: 'Elegant',
    body: 'EB Garamond',
    heading: 'Libre Caslon Text',
    nameSize: 21,
    headingSize: 11,
    bodySize: 10.5,
    line: 1.2,
    gap: 20,
    margin: 25,
    accent: '#171717',
  },
  Modern: {
    template: 'Modern',
    body: 'Reference Serif',
    heading: 'Reference Serif',
    nameSize: 16,
    headingSize: 11,
    bodySize: 10.5,
    line: 1.22,
    gap: 18,
    margin: 44,
    accent: '#101010',
  },
  Versatile: {
    template: 'Versatile',
    body: 'Reference Serif',
    heading: 'Reference Serif',
    nameSize: 21,
    headingSize: 11,
    bodySize: 11,
    line: 1.32,
    gap: 18,
    margin: 36,
    accent: '#111111',
  },
  'All-Rounder': {
    template: 'All-Rounder',
    body: 'Times New Roman',
    heading: 'Times New Roman',
    nameSize: 20,
    headingSize: 11,
    bodySize: 10,
    line: 1.21,
    gap: 20,
    margin: 36,
    accent: '#111111',
  },
  Simple: {
    template: 'Simple',
    body: 'Nunito',
    heading: 'Nunito',
    nameSize: 18,
    headingSize: 10.5,
    bodySize: 10,
    line: 1.35,
    gap: 16,
    margin: 34,
    accent: '#171717',
  },
  'Jake’s': {
    template: 'Jake’s',
    body: 'TeX Roman',
    heading: 'TeX Roman',
    nameSize: 25,
    headingSize: 12,
    bodySize: 10,
    line: 1.22,
    gap: 18,
    margin: 29,
    accent: '#171717',
  },
  Business: {
    template: 'Business',
    body: 'Business Roman',
    heading: 'Business Roman',
    nameSize: 16,
    headingSize: 11,
    bodySize: 11,
    line: 1.16,
    gap: 18,
    margin: 18,
    accent: '#171717',
  },
  Standard: {
    template: 'Standard',
    body: 'Classic Serif',
    heading: 'Classic Serif',
    nameSize: 21,
    headingSize: 12,
    bodySize: 11,
    line: 1.24,
    gap: 19,
    margin: 29,
    accent: '#171717',
  },
}
export const limits = {
  bodySize: [8, 15, 0.5],
  headingSize: [9, 20, 0.5],
  nameSize: [16, 36, 1],
  line: [1.1, 1.85, 0.01],
  gap: [6, 28, 1],
  margin: [18, 65, 1],
} as const
export const uid = () => crypto.randomUUID()
export function entry(
  id = uid() as string,
  title = '',
  role = '',
  location = '',
  dates = '',
  bullets: string[] = [],
  url = '',
): Entry {
  return { id, title, role, location, dates, bullets, url }
}
export function section(
  id: string,
  title: string,
  items: Entry[] = [],
  kind: Section['kind'] = 'entries',
  text = '',
): Section {
  return { id, title, items, kind, text }
}
export function skillTitle(t: Template) {
  if (t === 'Business' || t === 'Elegant') return 'Additional Information & Skills'
  if (t === 'Custom') return 'Skills'
  if (t === 'Modern') return 'Additional Information'
  if (t === 'Simple') return 'Product Skills & Tools'
  return t === 'Standard' ? 'Skills & Certifications' : 'Technical Skills'
}
export const experienceTitle = (stage: CareerStage) =>
  stage === 'student' ? 'Work Experience' : 'Experience'
export const leadershipTitle = (stage: CareerStage) =>
  stage === 'student' ? 'Extracurricular Activities & Leadership' : 'Leadership'
export function stageSections(list: Section[], stage: CareerStage) {
  return list.map((s) => {
    if (s.id === 'experience' && /^(?:work |professional |internship )?experience$/i.test(s.title))
      return { ...s, title: experienceTitle(stage) }
    if (
      s.id === 'leadership' &&
      /^(?:leadership(?: & (?:extracurricular )?activities)?|extracurricular(?: activities)? & leadership)$/i.test(
        s.title,
      )
    )
      return { ...s, title: leadershipTitle(stage) }
    return s
  })
}
export const supportsProjects = (t: Template) =>
  ['Simple', 'Jake’s', 'Versatile', 'All-Rounder', 'Custom'].includes(t)
export const isEducation = (s: Section) => s.id === 'education' || /^education$/i.test(s.title.trim())
export const isSkills = (s: Section) =>
  s.id === 'skills' ||
  /^(technical skills|skills|skills & certifications|product skills & tools|additional information & skills)$/i.test(
    s.title.trim(),
  )
export const stageOf = (doc: Resume): CareerStage =>
  doc.stage ?? (doc.sections.length && isEducation(doc.sections[0]) ? 'student' : 'professional')
// A stable partition keeps the rest of the author's chosen order. Unstaged backups keep their order.
export function sectionRank(doc: Resume, s: Section) {
  if (stageOf(doc) === 'student') {
    if (isEducation(s)) return -2
    if (s.id === 'experience') return -1
  }
  if (!doc.manualOrder && doc.style.template === 'All-Rounder' && isSkills(s)) return 1
  return 0
}
export function moveSection(doc: Resume, id: string, destination: number) {
  const list = doc.sections,
    from = list.findIndex((s) => s.id === id)
  if (from < 0 || sectionRank(doc, list[from]) < 0 || !Number.isInteger(destination)) return false
  const min = list.filter((s) => sectionRank(doc, s) < 0).length
  const to = Math.max(min, Math.min(list.length - 1, destination))
  if (from === to) return false
  doc.manualOrder = true
  list.splice(to, 0, ...list.splice(from, 1))
  return true
}
export function ordered(doc: Resume, startWithExperience = false): Resume {
  const rank = (s: Section) =>
    startWithExperience && doc.stage === 'professional' && (s.id === 'experience' || s.id === 'summary')
      ? s.id === 'summary'
        ? -2
        : -1
      : sectionRank(doc, s)
  const sections = doc.sections
  if (!sections.some((s, i) => i && rank(s) < rank(sections[i - 1]))) return doc
  return { ...doc, sections: [...sections].sort((a, b) => rank(a) - rank(b)) }
}
// Keep full month names, May, seasons, years and user punctuation intact.
export const formatDates = (value: string) =>
  value.replace(
    /\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b(?!\.)/gi,
    (month) =>
      (/^sept?$/i.test(month) ? 'Sept' : month[0].toUpperCase() + month.slice(1).toLowerCase()) + '.',
  )
export const educationLabels = ['Honors & Awards', 'Relevant Coursework'] as const
export function educationField(line: string) {
  const match = line.match(/^(honors? (?:&|and) awards?|(?:relevant )?coursework):\s*/i)
  if (!match) return
  return { label: educationLabels[/^honor/i.test(line) ? 0 : 1], value: line.slice(match[0].length) }
}
export const blank = (t: Template = 'Standard', stage: CareerStage = 'student'): Resume =>
  ordered(
    {
      version: 1,
      stage,
      title: 'Untitled resume',
      person: { name: '', headline: '', contacts: [{ label: '', url: '' }] },
      sections: [
        section('education', 'Education'),
        section('experience', experienceTitle(stage)),
        ...(supportsProjects(t) ? [section('projects', 'Projects')] : []),
        section('leadership', leadershipTitle(stage), [], 'entries'),
        section('skills', skillTitle(t), [], 'text'),
      ],
      style: { ...defaults[t] },
      target: '',
    },
    true,
  )
export const legacyMaya: Resume = {
  version: 1,
  title: 'Product Manager',
  target: '',
  style: { ...defaults.Modern },
  person: {
    name: 'Maya Chen',
    headline: '',
    contacts: [
      { label: '213-443-1160', url: '' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/' },
      { label: 'mayachen@gmail.com', url: '' },
      { label: 'Website', url: 'https://example.com/' },
    ],
  },
  sections: [
    section('education', 'Education', [
      entry(
        'university',
        'University of California, Berkeley',
        'B.A. in Economics, Minor in Data Science',
        'Berkeley, CA',
        'May 2021',
        ['Dean’s List, four semesters · Research assistant, Behavioral Economics Lab'],
      ),
    ]),
    section('experience', 'Work Experience', [
      entry('linear', 'Linear', 'Product Manager, Growth', 'San Francisco, CA', 'Aug 2024 - Present', [
        'Redesigned team onboarding after 32 user interviews, increasing workspace activation from 54% to 71%.',
        'Worked on improving the upgrade flow for small teams and increased paid conversions by 18%.',
        'Built a self-serve usage dashboard with engineering that cut billing questions by 23%.',
      ]),
      entry(
        'stripe',
        'Stripe',
        'Associate Product Manager, Payments',
        'San Francisco, CA',
        'Jul 2022 - Jul 2024',
        [
          'Launched automated payment retries for 1,200 merchants, recovering $1.4M in failed payments in six months.',
          'Defined the roadmap for checkout experiments with design, engineering and risk teams.',
          'Ran nine A/B tests that lifted mobile checkout completion by 12% across three markets.',
        ],
      ),
      entry('notion', 'Notion', 'Product Analyst', 'San Francisco, CA', 'Jun 2021 - Jun 2022', [
        'Built SQL dashboards to track retention across 80,000 workspaces and identify where teams dropped off.',
        'Analyzed support tickets and customer interviews to guide the product roadmap.',
      ]),
    ]),
    section('projects', 'Projects', [
      entry('route', 'Wayfinder', 'Co-founder & Product Lead', '', 'Jan 2024 - Present', [
        'Launched a trip planning tool and grew it to 2,400 monthly users through partnerships with local guides.',
      ]),
      entry('pulse', 'Pulse', 'Product Analytics Toolkit', '', 'Mar 2023 - Nov 2023', [
        'Created an open-source library of SQL reports for product teams to track feature adoption.',
      ]),
    ]),
    section(
      'leadership',
      'Extracurricular & Leadership',
      [
        entry('mentor', 'Women in Product', 'Mentor', '', '', [
          'Coached 12 early-career product managers on discovery and experimentation.',
        ]),
        entry('club', 'Berkeley Product Club', 'Workshop Lead', '', '', [
          'Led six workshops on testing product ideas with real customers.',
        ]),
      ],
      'compact',
    ),
    section(
      'skills',
      'Skills',
      [],
      'text',
      'Product discovery, Roadmapping, Experiment design, A/B testing, User research, Product analytics, SQL, Python, Figma, Amplitude, Looker, Jira, Notion, Tableau, Git, Google Analytics',
    ),
  ],
}
// Upgrade only the exact, untouched sample header. Keep user-authored details.
const previousMaya: Resume['person'] = {
  name: 'Maya Chen',
  headline: 'Product Manager',
  contacts: [
    { label: 'San Francisco, CA', url: '' },
    { label: '(415) 555-0148', url: 'tel:+14155550148' },
    { label: 'maya.chen@example.com', url: 'mailto:maya.chen@example.com' },
    { label: 'linkedin.com/in/maya-chen-example', url: 'https://www.linkedin.com/' },
    { label: 'Portfolio', url: 'https://example.com/' },
  ],
}
function upgradeExample(doc: Resume) {
  const p = doc.person
  if (
    p.name !== previousMaya.name ||
    p.headline !== previousMaya.headline ||
    p.location ||
    p.citizenship ||
    p.contacts.length !== previousMaya.contacts.length ||
    p.contacts.some(
      (contact, i) =>
        contact.label !== previousMaya.contacts[i].label || contact.url !== previousMaya.contacts[i].url,
    )
  )
    return doc
  doc.person = structuredClone(legacyMaya.person)
  if (
    doc.style.template === 'Business' &&
    doc.style.body === 'Classic Serif' &&
    doc.style.heading === 'Classic Serif'
  ) {
    doc.style.body = defaults.Business.body
    doc.style.heading = defaults.Business.heading
    if (doc.style.margin === 20) doc.style.margin = defaults.Business.margin
    if (doc.style.line === 1.22) doc.style.line = defaults.Business.line
  }
  return doc
}
export function safeURL(value: string) {
  const v = value.trim()
  if (!v || /[\s\x00-\x1f]/.test(v)) return ''
  if (/^mailto:[^@]+@[^@]+$/i.test(v) || /^tel:\+?[\d()\-]+$/i.test(v)) return v
  try {
    const u = new URL(v)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''
  } catch {
    return ''
  }
}
export function linkFor(c: Link) {
  const s = c.label.trim()
  if (c.url.trim()) return safeURL(c.url)
  if (/^\S+@\S+\.\S+$/.test(s)) return safeURL('mailto:' + s)
  if (/^\+?[\d(). -]{7,}$/.test(s)) return safeURL('tel:' + s.replace(/[(). -]/g, ''))
  return safeURL(s)
}
export const findEntry = (d: Resume, l: Locator) =>
  d.sections.find((s) => s.id === l.section)?.items.find((i) => i.id === l.entry)
export function readResume(raw: unknown): Resume {
  const input = raw as Resume
  // Canonicalize v1 backups before validation, without mutating the caller's document.
  // Old Gold accents were pale highlighter colors, unsuitable for text on white.
  const prior: string | undefined = input?.style?.template
  const d: Resume =
    prior === 'Classic' || prior === 'Gold' || prior === 'Clean'
      ? {
          ...input,
          style:
            prior === 'Classic'
              ? { ...input.style, template: 'Elegant' }
              : {
                  ...input.style,
                  template: 'Simple',
                  accent: prior === 'Gold' ? defaults.Simple.accent : input.style.accent,
                },
        }
      : input
  const ids = new Set<string>()
  const str = (s: string, max = 1000) => typeof s === 'string' && s.length <= max
  const key = (id: string) =>
    str(id, 100) && /^[a-zA-Z0-9_-]+$/.test(id) && !ids.has(id) && !!ids.add(id)
  const arr = (a: unknown, n: number) => Array.isArray(a) && a.length <= n
  const fail = () => {
    throw Error(
      'Choose a valid Talo resume file. Export a JSON backup from the file menu to see the format.',
    )
  }
  if (
    !d ||
    d.version !== 1 ||
    (d.stage !== undefined && !stages.includes(d.stage)) ||
    !str(d.title) ||
    !str(d.target, 12000) ||
    !d.person ||
    !str(d.person.name) ||
    !str(d.person.headline) ||
    (d.person.location !== undefined && !str(d.person.location)) ||
    (d.person.citizenship !== undefined && !str(d.person.citizenship)) ||
    !arr(d.person.contacts, 25) ||
    !arr(d.sections, 30)
  )
    fail()
  for (const c of d.person.contacts) if (!c || !str(c.label) || !str(c.url, 2000)) fail()
  let total = 0
  for (const s of d.sections) {
    if (
      !s ||
      s.id === 'person' ||
      !key(s.id) ||
      !str(s.title) ||
      !str(s.text, 8000) ||
      !['text', 'entries', 'compact'].includes(s.kind) ||
      !arr(s.items, 60) ||
      (s.kind === 'text' && s.items.length > 0)
    )
      fail()
    for (const i of s.items) {
      if (
        !i ||
        !key(i.id) ||
        ![i.title, i.role, i.location, i.dates, i.url].every((t) => str(t, 2000)) ||
        !arr(i.bullets, 40) ||
        i.bullets.some((t) => !str(t, 2000))
      )
        fail()
      total += 1 + i.bullets.length
    }
  }
  if (
    total > 500 ||
    !d.style ||
    !templates.includes(d.style.template) ||
    !fonts.includes(d.style.body) ||
    !fonts.includes(d.style.heading) ||
    !str(d.style.accent, 7) ||
    !/^#[0-9A-F]{6}$/i.test(d.style.accent)
  )
    fail()
  for (const k of Object.keys(limits) as (keyof typeof limits)[]) {
    const v = d.style[k],
      [lo, hi] = limits[k]
    if (!Number.isFinite(v) || v < lo || v > hi) fail()
  }
  if (d.manualOrder !== undefined && typeof d.manualOrder !== 'boolean') fail()
  if (d.lineStyles !== undefined) {
    if (
      !d.lineStyles ||
      typeof d.lineStyles !== 'object' ||
      Array.isArray(d.lineStyles) ||
      Object.keys(d.lineStyles).length > 4000
    )
      fail()
    for (const [key, l] of Object.entries(d.lineStyles)) {
      if (
        !/^[\w-]{1,100}\/[\w-]{0,100}\/(name|contacts|heading|title|role|bullet|text)\/\d{0,4}$/.test(
          key,
        ) ||
        !l ||
        typeof l !== 'object' ||
        Array.isArray(l) ||
        (l.font !== undefined && !fonts.includes(l.font)) ||
        (l.size !== undefined &&
          (!Number.isFinite(l.size) || l.size < 8 || l.size > (key.includes('/name/') ? 36 : 22))) ||
        (l.variant !== undefined && !['regular', 'bold', 'italic'].includes(l.variant))
      )
        fail()
    }
  }
  return ordered(upgradeExample(structuredClone(d)))
}

// Keep overrides attached when bullets or skill rows move, even for repeated text.
export function remapStyles(d: Resume, prefix: string, priorIndices: number[]) {
  const map = d.lineStyles
  if (!map) return
  const old = { ...map }
  for (const key of Object.keys(map)) if (key.startsWith(prefix)) delete map[key]
  priorIndices.forEach((from, i) => {
    if (from >= 0 && old[prefix + from]) map[prefix + i] = old[prefix + from]
  })
  if (!Object.keys(map).length) delete d.lineStyles
}
