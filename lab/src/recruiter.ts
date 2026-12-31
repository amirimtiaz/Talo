import { analyze } from './feedback'
import { ImportError, extractResume } from './files'
import { matchJob, matchers, normalized } from './jobMatch'
import { linkFor, stageOf, type Resume, type Locator } from './model'
import { parseResume } from './parseResume'
import type { Layout } from './layout'
import { renderPdf } from './pdf'

export type SearchProfile = { title: string; description: string; required: string; preferred: string }
export type RecruiterNote = { label: string; detail: string; quote?: string; ref?: Locator }
const plain = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim()
const terms = (s: string) => [
  ...new Map(
    s
      .split(/[,;\n]/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => [plain(t), t]),
  ).values(),
]
// Letter boundaries prevent "SQL" in NoSQL and "C" in C++. There is no stemming in a literal search.
export function searchTerms(text: string, query: string) {
  const corpus = plain(text)
  return terms(query).map((label) => {
    const literal = plain(label).replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
    const re = new RegExp('(?<![\\p{L}\\p{N}+#])' + literal + '(?![\\p{L}\\p{N}+#])', 'gu')
    const hits = Array.from(corpus.matchAll(re))
    const at = hits[0]?.index ?? 0
    return {
      label,
      count: hits.length,
      snippet: hits.length
        ? (at > 46 ? '…' : '') +
          text
            .normalize('NFKC')
            .replace(/\s+/gu, ' ')
            .trim()
            .slice(Math.max(0, at - 46), at + label.length + 66) +
          (corpus.length > at + label.length + 66 ? '…' : '')
        : '',
    }
  })
}
function locate(original: Resume | undefined, bullet: string): Locator | undefined {
  if (!original) return
  for (const s of original.sections)
    for (const item of s.items) {
      const index = item.bullets.findIndex((t) => plain(t) === plain(bullet))
      if (index >= 0) return { section: s.id, entry: item.id, index, part: 'bullet' }
    }
}
const clip = (s: string, n = 180) => (s.length <= n ? s : s.slice(0, n - 1).trimEnd() + '…')
export function reviewText(text: string, context: Resume, role?: SearchProfile, original?: Resume) {
  const { doc, warnings } = parseResume(text, context.style.template, stageOf(context))
  const { findings } = analyze(doc)
  const jobs = doc.sections.find((s) => s.id === 'experience')?.items ?? []
  const schools = doc.sections.find((s) => s.id === 'education')?.items ?? []
  const skills = doc.sections.find((s) => s.id === 'skills')?.text ?? ''
  const contacts = doc.person.contacts
  const email = contacts.find((c) => /^mailto:/.test(linkFor(c)))?.label
  const phone = contacts.find((c) => /^tel:/.test(linkFor(c)))?.label
  const links = contacts.filter((c) => /^https?:/.test(linkFor(c)))
  const positives: RecruiterNote[] = [],
    risks: RecruiterNote[] = []
  const missing = [!doc.person.name && 'name', !email && 'email', !phone && 'phone'].filter(Boolean)
  const person = original ? { section: 'person', part: 'contacts' as const } : undefined
  if (missing.length)
    risks.push({
      label: 'Contact details',
      detail:
        'Couldn’t identify ' +
        missing.join(', ') +
        '. Keep contact details as selectable text below your name.',
      ref: person,
    })
  else
    positives.push({
      label: 'Reachable candidate',
      detail: 'The name, email and phone all came through in the extracted profile.',
    })
  const disconnected = jobs.filter((j) => !j.role || !j.title || !j.dates)
  const goodJobs = jobs.length - disconnected.length
  if (goodJobs)
    positives.push({
      label: 'Readable work history',
      detail:
        goodJobs +
        (goodJobs === 1 ? ' role has' : ' roles have') +
        ' an employer, job title and date range.',
    })
  if (!jobs.length)
    risks.push({
      label: 'No work history detected',
      detail:
        'Use an Experience or Work Experience heading. Include paid work or internships if you have them.',
    })
  else if (disconnected.length)
    risks.push({
      label: 'Incomplete work history',
      detail:
        'Check the employer, title and dates for ' +
        (disconnected[0].title || disconnected[0].role || 'the first unrecognized role') +
        '. Use the same format for each role.',
    })
  if (!schools.length && stageOf(context) === 'student')
    risks.push({
      label: 'Missing education',
      detail:
        'Use a separate Education heading followed by the school, degree and expected graduation date.',
    })
  if (original) {
    const dropped = original.sections.filter(
      (s) =>
        (s.items.length || s.text.trim()) &&
        !doc.sections.some((p) => s.id === p.id || plain(s.title) === plain(p.title)),
    )
    if (dropped.length)
      risks.unshift({
        label: 'Section recognition',
        detail:
          'Check the extracted text for ' +
          dropped.map((d) => d.title).join(', ') +
          '. It may have merged into a neighboring section. Try a conventional heading.',
      })
    const expected =
      original.sections.find((s) => s.id === 'experience')?.items.filter((i) => i.title || i.role) ?? []
    if (expected.length !== jobs.length)
      risks.unshift({
        label: 'Role count changed',
        detail:
          'The editor has ' +
          expected.length +
          ' work entries. The parser recognized ' +
          jobs.length +
          '. Check how the dates and titles align in the extracted text.',
      })
    if (doc.person.name && plain(doc.person.name) !== plain(original.person.name))
      risks.unshift({
        label: 'Check the parsed name',
        detail:
          'Your draft and the extracted profile show different names. Put the name on a separate line.',
        ref: { section: 'person', part: 'name' },
      })
  }
  const measurable = findings
    .filter((f) => f.outcome && f.number && f.action && !f.duplicate)
    .sort((a, b) => b.score - a.score)
  if (measurable.length) {
    const f = measurable[0]
    positives.unshift({
      label: 'Evidence of impact',
      detail:
        measurable.length +
        ' of ' +
        findings.length +
        ' bullets pair an action with a measurable result. Here’s one from ' +
        f.company +
        '.',
      quote: clip(f.bullet),
      ref: locate(original, f.bullet),
    })
  }
  const concern = findings.find((f) => f.duplicate || f.weak || f.long || !f.outcome || !f.action)
  if (concern)
    risks.push({
      label: concern.issue,
      detail: concern.why,
      quote: clip(concern.bullet),
      ref: locate(original, concern.bullet),
    })
  if (!findings.length)
    risks.push({
      label: 'No achievement bullets detected',
      detail:
        'Check the text below. Start each contribution on a separate line with a standard bullet, then describe what changed.',
    })
  if (!skills && findings.length)
    risks.push({
      label: 'Skills are harder to scan',
      detail: 'Consider a labeled Skills section for tools or methods used in the experience bullets.',
    })
  // Job descriptions can mix qualifications and examples. Only the user's explicit lists drive filters.
  const required = role ? searchTerms(text, role.required) : []
  const preferred = role ? searchTerms(text, role.preferred) : []
  const titleMatch = role?.title
    ? jobs.find((j) => searchTerms(j.role, role.title).every((t) => t.count > 0))?.title
    : undefined
  const evidence = role
    ? matchJob({ ...doc, target: role.description }, findings).map((t) => {
        const aliases = matchers.find((m) => m.label === t.label)?.terms ?? [normalized(t.label)]
        const found = findings.find(
          (f) => f.ref.entry === t.ref?.entry && f.ref.index === t.ref?.index && t.kind === 'shown',
        )
        const literal = searchTerms(text, t.label)[0]
        const kind = t.kind === 'missing' && literal?.count ? 'listed' : t.kind
        return {
          ...t,
          kind,
          exact: Boolean(literal?.count),
          example:
            found?.bullet ??
            (kind === 'listed'
              ? literal?.snippet ||
                text.split('\n').find((line) => aliases.some((v) => normalized(line).includes(v)))
              : undefined),
          edit: found ? locate(original, found.bullet) : undefined,
        }
      })
    : []
  const manual = role
    ? role.description
        .split(/\n+|(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) =>
          /\b(?:years?|yrs?|degree|bachelor|master|phd|license|certified|certification|clearance|on[- ]site|relocat\w*|sponsor\w*|authoriz\w*|eligible|eligibility)\b/i.test(
            s,
          ),
        )
        .slice(0, 6)
    : []
  if (role) {
    const unmet = required.filter((t) => !t.count)
    if (unmet.length)
      risks.unshift({
        label: 'Required search terms absent',
        detail:
          unmet.map((t) => t.label).join(', ') +
          '. These exact terms were not found. Use the employer’s wording only when it describes your work.',
      })
    const listed = evidence.filter((t) => t.kind === 'listed')
    const absent = evidence.filter((t) => t.kind === 'missing')
    const best = evidence.find((t) => t.kind === 'shown')
    if (best)
      positives.unshift({
        label: best.label + ' in context',
        detail: (best.source || 'An entry') + ' shows this requirement in a work sample.',
        quote: clip(best.example || ''),
        ref: best.edit,
      })
    if (listed.length)
      risks.push({
        label: 'Mentioned without an example',
        detail:
          listed
            .slice(0, 5)
            .map((t) => t.label)
            .join(', ') + '. If relevant, show where you applied one and what changed.',
      })
    if (absent.length)
      risks.push({
        label: 'No evidence found',
        detail:
          absent
            .slice(0, 6)
            .map((t) => t.label)
            .join(', ') + '. Check whether the posting actually requires these terms before editing.',
      })
  }
  return {
    text,
    jobs,
    skills,
    schools,
    email,
    phone,
    links,
    name: doc.person.name,
    sections: doc.sections.map((s) => s.title),
    warnings,
    positives,
    risks,
    required,
    preferred,
    evidence,
    titleMatch,
    manual,
    role,
  }
}
export type RecruiterReport = ReturnType<typeof reviewText>
export async function scanResume(doc: Resume, layout: Layout, role?: SearchProfile, file?: File) {
  if (!file && !layout.pages[0]?.length) throw Error('Add resume content or select a file to analyze.')
  const source =
    file ??
    new File([new Uint8Array(await renderPdf(layout, doc.title)).buffer], 'resume.pdf', {
      type: 'application/pdf',
    })
  const text = await extractResume(source)
  try {
    return reviewText(text, doc, role, file ? undefined : doc)
  } catch (e) {
    if (!(e instanceof ImportError)) throw e
    return {
      text,
      problem:
        'Text was readable, but the parser could not separate the entries. Check the reading order below and use clear section headings.',
    } as const
  }
}
