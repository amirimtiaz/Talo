import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'
import { PDFDocument, PDFName } from 'pdf-lib'

const bundled = await build({
  entryPoints: ['src/index.ts'],
  platform: 'node',
  format: 'esm',
  loader: { '.woff': 'binary', '.css': 'empty' },
  bundle: true,
  write: false,
  jsx: 'automatic',
  logLevel: 'silent',
})
const {
  formatDates,
  lineKey,
  searchTerms,
  reviewText,
  readResume,
  typeset,
  templates,
  defaults,
  renderPdf,
  legacyMaya: sample,
  exampleFor,
  fitOnePage,
  parseResume,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].contents).toString('base64')
)

for (const stage of ['student', 'professional'])
  for (const key of templates)
    test(
      stage + ' ' + key + ' exports one US Letter PDF with fonts and working contacts, then imports it',
      async () => {
        const doc = exampleFor(key, stage)
        const layout = typeset(doc)
        assert.deepEqual(layout.missing, [])
        assert.equal(layout.pages.length, 1)
        for (const line of layout.pages[0]) {
          assert.ok(line.y >= doc.style.margin && line.y <= 792 - doc.style.margin)
          for (const m of line.marks) assert.ok(m.x >= 0 && m.x + m.w <= 612.001)
        }
        const bytes = await renderPdf(layout, doc.title)
        const pdf = await PDFDocument.load(bytes)
        assert.equal(pdf.getPageCount(), 1)
        const page = pdf.getPage(0)
        assert.deepEqual(page.getSize(), { width: 612, height: 792 })
        assert.ok(page.node.Resources().lookup(PDFName.of('Font')).keys().length > 1)
        assert.equal(page.node.Annots().size(), doc.person.contacts.length)
        const skills = layout.pages[0].filter((r) => r.ref.section === 'skills').slice(1)
        assert.ok(skills.filter((row) => row.marks.some((m) => m.text?.endsWith(': '))).length >= 4)
        for (const l of skills)
          for (const m of l.marks.filter((m) => m.text?.endsWith(': '))) assert.ok(m.font.endsWith('2'))
        const { pdfText } = await import('../src/readPdf.ts')
        const text = await pdfText(new Uint8Array(bytes))
        const copy = parseResume(text, key, stage).doc
        assert.deepEqual(copy.person, doc.person)
        const normalized = (sections) =>
          sections.map((s) => [s.text, s.items.map(({ id, ...fields }) => fields)])
        assert.deepEqual(normalized(copy.sections), normalized(doc.sections))
      },
    )
test('Long text wraps to additional pages without losing content', () => {
  const d = readResume(sample)
  d.sections.at(-1).text = 'longword'.repeat(900)
  const l = typeset(d)
  assert.ok(l.pages.length > 1)
  const content = l.pages
    .flat()
    .filter((line) => line.ref.section === 'skills')
    .slice(1)
    .flatMap((row) => row.marks.map((m) => m.text))
    .join('')
  assert.equal(content, d.sections.at(-1).text)
  for (const row of l.pages.flat()) for (const m of row.marks) assert.ok(m.x >= 0 && m.x + m.w < 612.01)
})
test('Fit does not change content or clip the page', () => {
  const d = readResume(sample)
  d.style.line = 1.85
  assert.ok(typeset(d).pages.length > 1)
  const before = structuredClone(d),
    style = fitOnePage(d)
  assert.deepEqual(before, d)
  assert.ok(style && style.bodySize >= 9.5)
  assert.equal(typeset({ ...d, style }).pages.length, 1)
})
test('An unsupported glyph blocks export instead of silently disappearing', async () => {
  const d = readResume(sample)
  d.person.name += ' 🚀'
  const layout = typeset(d)
  assert.ok(layout.missing.length)
  await assert.rejects(renderPdf(layout), /Unsupported characters/)
})

test('Simple uses unhighlighted name text in current and migrated layouts', () => {
  for (const style of [
    defaults.Simple,
    { ...defaults.Simple, accent: '#2455a6' },
    { ...defaults.Simple, template: 'Gold', accent: '#f6ce79' },
  ]) {
    const doc = readResume({ ...sample, style })
    const layout = typeset(doc)
    const name = layout.pages[0][0]
    assert.equal(name.marks.length, 1)
    assert.equal(name.marks[0].type, 'text')
    assert.equal(name.marks[0].text, sample.person.name)
    assert.equal(name.marks[0].color, doc.style.accent)
    assert.ok(!layout.pages.flat().some((row) => row.marks.some((m) => m.type === 'rect' && m.h > 3)))
  }
})

test('All templates keep the location above the dates, including in compact sections', () => {
  const source = readResume(sample)
  const club = source.sections.find((s) => s.id === 'leadership').items[0]
  club.location = 'Austin, TX'
  club.dates = 'Jan 2020 - Jul 2021'
  const before = structuredClone(source)
  for (const template of templates) {
    const lines = typeset({ ...source, style: defaults[template] }).pages.flat()
    for (const entry of source.sections.flatMap((s) => s.items).filter((i) => i.location && i.dates)) {
      const pair = lines.filter((l) => l.ref.entry === entry.id)
      const upper = pair[0].marks.filter((m) => m.type === 'text')
      const lower = pair[1].marks.filter((m) => m.type === 'text')
      assert.deepEqual(
        upper.map((m) => m.text),
        [entry.title, entry.location],
        template,
      )
      assert.deepEqual(
        lower.map((m) => m.text),
        [entry.role, formatDates(entry.dates)],
        template,
      )
      assert.ok(Math.abs(upper[1].x + upper[1].w - lower[1].x - lower[1].w) < 0.01)
      assert.ok(pair[0].y < pair[1].y)
    }
  }
  assert.deepEqual(source, before)
})

test('The new designs retain every contact, section, skill and bullet from the same editable draft', () => {
  const d = readResume(sample)
  d.person.name = 'Renée Silva'
  d.sections[1].items[0].bullets[0] =
    'Lifted activation by 43% and recovered $1.6M for 2,000 businesses.'
  for (const template of templates) {
    const rows = typeset({ ...d, style: defaults[template] }).pages.flat()
    const body = rows
      .map((row) =>
        row.marks
          .filter((m) => m.type === 'text')
          .map((m) => m.text)
          .join(''),
      )
      .join(' ')
    const normalize = (s) => s.toLowerCase().replace(/\s+/g, '')
    const check = (s) => assert.ok(normalize(body).includes(normalize(s)), template + ' lost ' + s)
    check(d.person.name)
    check(d.person.headline)
    d.person.contacts.forEach((c) => check(c.label))
    for (const section of d.sections) {
      check(section.title)
      if (section.text) check(section.text)
      for (const item of section.items) {
        for (const value of [
          item.title,
          item.role,
          item.location,
          formatDates(item.dates),
          ...item.bullets,
        ])
          if (value) check(value)
      }
    }
    assert.ok(!body.includes(sample.person.name))
  }
})

test('Design details are shared by the page and PDF, including small caps as selectable text', () => {
  const page = (key) => typeset({ ...sample, style: defaults[key] }).pages[0]
  const jake = page('Jake’s'),
    business = page('Business'),
    standard = page('Standard')
  assert.ok(jake[0].marks[0].font.includes('TeXRoman'))
  const project = jake.find((row) => row.ref.entry === 'route')
  assert.deepEqual(
    project.marks.map((m) => m.text),
    ['Wayfinder', ' | ', 'Co-founder & Product Lead', 'Jan. 2024 - Present'],
  )
  assert.ok(
    jake
      .find((row) => row.ref.entry === 'linear' && row.ref.index === 0)
      .marks.some((m) => m.text === '54%'),
  )
  assert.equal(business[0].marks.length, 1)
  assert.ok(business[0].marks[0].font.includes('BusinessRoman'))
  assert.equal(defaults.Business.heading, 'Business Roman')
  assert.equal(defaults.Business.body, 'Business Roman')
  assert.equal(defaults.Standard.heading, 'Classic Serif')
  assert.equal(defaults.Standard.body, 'Classic Serif')
  assert.equal(standard[0].marks[0].text, sample.person.name)
  assert.equal(standard[0].marks[0].font, page('Elegant')[0].marks[0].font)
  assert.equal(standard[0].marks[0].size, page('Elegant')[0].marks[0].size)
  assert.equal(standard.at(-2).marks[0].type, 'dot')
  const dots = jake.filter((row) => row.marks[0].type === 'dot')
  assert.equal(dots.length, sample.sections.flatMap((s) => s.items.flatMap((i) => i.bullets)).length)
  for (const row of dots) {
    const m = row.marks[0]
    assert.equal(m.h, m.w)
    assert.ok(m.w > 2.5 && m.w < 3)
    assert.ok(Math.abs(row.marks[1].x - m.x - m.w / 2 - 7) < 0.001)
  }
})

test('All default headers are two lines and only web links are blue and underlined', () => {
  for (const key of templates) {
    const rows = typeset({ ...sample, style: defaults[key] }).pages[0].filter(
      (r) => r.ref.section === 'person',
    )
    assert.equal(rows.length, 2)
    assert.equal(rows[0].marks.length, 1)
    const line = rows[1].marks
    assert.ok(line.every((m) => m.type === 'text' || m.type === 'rect'))
    const parts = line.filter((m) => m.type === 'text')
    assert.equal(
      parts.map((m) => m.text).join(''),
      '213-443-1160 | LinkedIn | mayachen@gmail.com | Website',
    )
    assert.deepEqual(
      parts.filter((m) => m.url).map((m) => m.url),
      [
        'tel:2134431160',
        'https://www.linkedin.com/',
        'mailto:mayachen@gmail.com',
        'https://example.com/',
      ],
    )
    assert.equal(line.filter((m) => m.type === 'rect').length, 2)
    for (const m of parts) {
      const isWeb = !!m.url?.startsWith('https:')
      assert.equal(m.color === '#1658a8', isWeb)
      assert.equal(
        line.some((u) => u.type === 'rect' && u.x === m.x && u.w === m.w && u.color === m.color),
        isWeb,
      )
    }
    const d = readResume({ ...sample, style: defaults[key] })
    Object.assign(d.person, {
      headline: 'Product Manager',
      location: 'Seattle, WA',
      citizenship: 'U.S. citizen',
    })
    const extra = typeset(readResume(d)).pages[0].filter((r) => r.ref.section === 'person')
    assert.equal(extra.length, 2)
    assert.match(
      extra[1].marks.map((m) => m.text).join(''),
      /Website . Seattle, WA . U.S. citizen . Product Manager$/,
    )
  }
})
test('Target job text never gets printed', () => {
  const doc = readResume(sample)
  doc.target = 'Senior Data Analyst - SQL and Python'
  assert.deepEqual(typeset(doc), typeset(sample))
})

test('Long linked contacts, projects, headlines and locations wrap within the printable margins', () => {
  for (const template of templates) {
    const d = readResume({ ...sample, style: defaults[template] })
    d.person.contacts[2].label = 'unbroken'.repeat(38)
    d.person.contacts[2].url = 'mailto:maya.chen@example.com'
    d.person.headline = 'International Partnerships '.repeat(8)
    d.sections[2].items[0].role = 'Go-to-market and product engineering '.repeat(5)
    d.sections[1].items[0].location = 'A long location '.repeat(15)
    const before = structuredClone(d)
    const lines = typeset(d).pages.flat()
    const marks = lines.flatMap((l) => l.marks)
    assert.equal(
      marks
        .filter((m) => m.url === d.person.contacts[2].url)
        .map((m) => m.text)
        .join(''),
      d.person.contacts[2].label,
    )
    for (const mark of marks) {
      assert.ok(
        mark.x >= d.style.margin - 0.01 && mark.x + mark.w <= 612 - d.style.margin + 0.01,
        template,
      )
    }
    assert.deepEqual(d, before)
  }
})

test('Only Website, LinkedIn and GitHub links get color and a rule, even with custom contacts', () => {
  for (const template of templates) {
    const doc = exampleFor(template)
    doc.person.contacts.push({ label: 'Calendar', url: 'https://example.com/meet' })
    const line = typeset(doc).pages[0][1].marks
    const targets = doc.person.contacts
      .filter((c) => ['Website', 'GitHub', 'LinkedIn'].includes(c.label))
      .map((c) => c.label)
    assert.deepEqual(
      line.filter((m) => m.type === 'text' && m.color === '#1658a8').map((m) => m.text),
      targets,
    )
    assert.equal(line.filter((m) => m.type === 'rect').length, targets.length)
    for (const mark of line.filter((m) => m.type === 'text' && m.url)) {
      assert.equal(
        line.some((m) => m.type === 'rect' && m.x === mark.x && m.w === mark.w),
        targets.includes(mark.text),
      )
    }
  }
})
test('Jake’s has title-case headings, honors before coursework, bold labels and no header graphics', () => {
  for (const stage of ['student', 'professional']) {
    const doc = exampleFor('Jake’s', stage)
    doc.sections.find((s) => s.id === 'education').items[0].bullets.reverse()
    const rows = typeset(doc).pages[0]
    const edu = rows.filter((l) => l.ref.section === 'education')
    assert.equal(edu[0].marks[0].text, 'Education')
    const notes = edu.filter((l) => l.ref.index !== undefined)
    assert.deepEqual(
      notes.map((l) => l.marks[0].text),
      [...(stage === 'student' ? ['GPA: '] : []), 'Honors & Awards: ', 'Relevant Coursework: '],
    )
    assert.ok(notes.every((l) => l.marks[0].font.endsWith('2') && l.marks[1].font.endsWith('0')))
    assert.ok(rows[1].marks.every((m) => m.type === 'rect' || m.type === 'text'))
  }
})
test('Versatile uses square bullets and All-Rounder has expanded section and entry gaps', () => {
  const v = typeset(exampleFor('Versatile')).pages[0]
  const mark = v.find((l) => l.ref.section === 'experience' && l.ref.index === 0).marks[0]
  assert.equal(mark.type, 'rect')
  assert.equal(mark.w, mark.h)
  const lines = typeset(exampleFor('All-Rounder')).pages[0]
  assert.equal(lines.at(-1).ref.section, 'skills')
  assert.ok(lines.find((l) => l.ref.section === 'experience').before >= 12)
  assert.ok(lines.find((l) => l.ref.entry === 'fidelity').before >= 9)
})

test('All early-career templates give the GPA a separate line with only the label in bold', () => {
  for (const t of templates) {
    const lines = typeset(exampleFor(t)).pages[0].filter((l) => l.ref.section === 'education')
    const row = lines[3].marks.filter((m) => m.type === 'text')
    assert.equal(row[0].text, 'GPA: ', t)
    assert.match(row[0].font, /2$/)
    assert.match(row[1].text, /^3\.\d\d\/4\.00$/)
    assert.match(row[1].font, /0$/)
    assert.doesNotMatch(lines[2].marks.map((m) => m.text).join(''), /GPA/)
  }
})

test('Metrics have real bold faces across all stages while month punctuation is idempotent', () => {
  for (const stage of ['student', 'professional'])
    for (const t of templates) {
      const d = exampleFor(t, stage)
      const lines = typeset(d).pages[0]
      const bulletMarks = lines
        .filter((l) => l.ref.section === 'experience' && l.ref.index != null)
        .flatMap((l) => l.marks)
      const metrics = bulletMarks.filter((m) => m.type === 'text' && /^[€$£]?\d/.test(m.text))
      assert.ok(metrics.length > 0, t)
      assert.ok(
        metrics.every((m) => m.font.endsWith('2')),
        t,
      )
      for (const item of d.sections.flatMap((s) => s.items))
        assert.equal(formatDates(item.dates), item.dates)
      assert.ok(lines.at(-1).y > 715 && lines.at(-1).y <= 760, t)
    }
  assert.equal(formatDates('JAN 2021 – SEP 2022'), 'Jan. 2021 – Sept. 2022')
  assert.equal(formatDates('May 2020 – December 2025'), 'May 2020 – December 2025')
  assert.equal(formatDates('Jun. 2023 – Sep. 2024'), 'Jun. 2023 – Sep. 2024')
})
test('Reference styles use separate italic shapes and the professional summary is selective', () => {
  const lines = (t) => typeset(exampleFor(t)).pages[0]
  assert.match(lines('Versatile')[4].marks[0].font, /ReferenceSerif1$/)
  assert.match(lines('Modern')[4].marks[0].font, /ReferenceSerif3$/)
  assert.match(lines('All-Rounder')[4].marks[0].font, /TimesNewRoman1$/)
  const summaries = templates
    .map((t) => exampleFor(t, 'professional'))
    .filter((d) => d.sections[0].id === 'summary')
  assert.equal(summaries.length, 4)
  assert.ok(summaries.every((d) => d.sections[0].text.length < 240))
  for (const stage of ['student', 'professional']) {
    const entries = exampleFor('Elegant', stage).sections.find((s) => s.id === 'experience').items
    assert.ok(entries.some((i) => i.title === 'Boston Consulting Group (BCG)'))
  }
})

test('A line override reflows one bullet, exports and can be reset independently', async () => {
  const d = exampleFor('Standard')
  const rows = typeset(d).pages.flat()
  const b = rows.find((r) => r.ref.section === 'experience' && r.ref.part === 'bullet')
  const key = lineKey(b.ref)
  d.lineStyles = { [key]: { size: 18, font: 'Nunito', variant: 'italic' } }
  const changed = typeset(readResume(d))
  const same = changed.pages.flat().filter((l) => lineKey(l.ref) === key)
  assert.ok(same.length > rows.filter((l) => lineKey(l.ref) === key).length)
  for (const row of same)
    for (const m of row.marks.filter((m) => m.type === 'text')) {
      assert.equal(m.size, 18)
      assert.equal(m.font, 'TaloNunito1')
      assert.ok(m.x + m.w <= 612)
    }
  assert.deepEqual(changed.pages[0][0].marks, rows[0].marks)
  const bytes = await renderPdf(changed, d.title)
  const { pdfText } = await import('../src/readPdf.ts')
  const text = await pdfText(new Uint8Array(bytes))
  assert.ok(text.includes(d.person.name))
  delete d.lineStyles
  assert.deepEqual(typeset(d).pages.flat(), rows)
})
test('Exact filters are case insensitive and preserve word and programming language boundaries', () => {
  const hits = searchTerms(
    'JavaScript and NoSQL. C++ and C# in San\nFrancisco. R&D, sql.',
    'sql,java,C#,C++,C,San Francisco,SQL',
  )
  assert.deepEqual(
    hits.map((t) => t.count),
    [1, 0, 1, 1, 0, 1],
  )
})
test('Recruiter view checks actual PDF fields, separates general and job evidence, and ignores JD-only claims', async () => {
  const d = exampleFor('Custom')
  d.target = 'This role requires UnicornDB'
  const layout = typeset(d)
  const { pdfText } = await import('../src/readPdf.ts')
  const text = await pdfText(new Uint8Array(await renderPdf(layout, d.title)))
  const general = reviewText(text, d, undefined, d)
  assert.equal(general.name, d.person.name)
  assert.equal(general.jobs.length, d.sections[1].items.length)
  assert.ok(general.email && general.phone && general.positives.length)
  assert.equal(general.evidence.length, 0)
  const job = reviewText(
    text,
    d,
    {
      title: 'Designer',
      description: 'Figma and Kubernetes are preferred. 3 years of design experience required.',
      required: 'Figma, UnicornDB',
      preferred: 'Kubernetes,Design',
    },
    d,
  )
  assert.equal(job.required[0].count > 0, true)
  assert.equal(job.required[1].count, 0)
  assert.equal(job.evidence.find((t) => t.label === 'Kubernetes').kind, 'missing')
  assert.ok(job.risks.some((t) => t.detail.includes('UnicornDB')))
  assert.equal(job.manual.length, 1)
  const raw =
    'Tom Example\nExperience\nCompany A\nEngineer   Jan 2019 - Jan 2023\n• Built Python libraries for internal tools.\nSkills\nTechnical: SQL, Excel'
  const report = reviewText(raw, d, {
    title: 'Data',
    description: 'SQL and Python',
    required: '',
    preferred: '',
  })
  assert.equal(report.evidence.find((t) => t.label === 'Python').kind, 'shown')
  assert.equal(
    report.evidence.some((t) => t.label === 'Data'),
    false,
  )
  assert.equal(report.evidence.find((t) => t.label === 'SQL').kind, 'listed')
  assert.ok(report.risks.some((t) => t.label === 'Contact details'))
})
