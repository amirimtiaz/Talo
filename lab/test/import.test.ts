import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  blank,
  changeStyle,
  changeStage,
  examplesByStage,
  stages,
  defaults,
  exampleFor,
  examples,
  isExample,
  legacyMaya,
  profiles,
  restoreDraft,
  sample,
  templates,
  readResume,
} from '../src/model'
import { parseResume } from '../src/parseResume'
import { extractResume, ImportError } from '../src/files'
import { groupSkills } from '../src/skills'
import { strToU8, zipSync } from 'fflate'
import { PDFDocument } from 'pdf-lib'

test('Eighteen distinct examples pair every template with a student and a career professional', () => {
  assert.equal(sample.person.name, 'Zoe Martinez')
  assert.equal(blank().style.template, 'Standard')
  assert.equal(blank().stage, 'student')
  assert.equal(examplesByStage.professional.Standard.person.name, 'Ethan Williams')
  assert.equal(examplesByStage.professional.Business.person.name, 'Roy Mustang')
  assert.equal(
    new Set(stages.flatMap((stage) => templates.map((t) => examplesByStage[stage][t].person.name))).size,
    18,
  )
  assert.equal(profiles.Versatile.field, 'Data')
  assert.equal(profiles.Modern.field, 'Operations')
  assert.equal(profiles.Simple.field, 'Product')
  assert.equal(profiles['Jake’s'].field, 'Engineering')
  for (const stage of stages)
    for (const template of templates) {
      const doc = changeStyle(exampleFor('Modern', stage), defaults[template])
      assert.deepEqual(doc, examplesByStage[stage][template])
      assert.equal(
        doc.sections.find((s) => s.id !== 'summary')!.id,
        stage === 'student' ? 'education' : 'experience',
      )
      assert.equal(
        doc.sections.find((s) => s.id === 'experience')!.title,
        stage === 'student' ? 'Work Experience' : 'Experience',
      )
      if (template === 'All-Rounder') assert.equal(doc.sections.at(-1)!.id, 'skills')
      const cats = doc.sections.find((s) => s.id === 'skills')!
      assert.deepEqual(
        cats.text.split('\n').map((line) => line.split(':')[0]),
        profiles[template].categories,
      )
      assert.equal(
        doc.sections.some((s) => s.id === 'projects'),
        ['Simple', 'Jake’s', 'Versatile', 'All-Rounder','Custom'].includes(template),
      )
      assert.deepEqual(readResume(doc), doc)
      assert.ok(isExample(doc))
      const next = changeStage(doc, stage === 'student' ? 'professional' : 'student')
      assert.notEqual(doc.person.name, next.person.name)
      assert.deepEqual(changeStage(next, stage), doc)
    }
})
test('Saved Maya demos upgrade once, while any authorship keeps the original draft', () => {
  const old = readResume(legacyMaya)
  assert.deepEqual(restoreDraft(old), sample)
  old.person.name = 'Jordan Li'
  assert.deepEqual(restoreDraft(old), old)
  for (const t of templates) {
    const result = changeStyle(old, defaults[t])
    assert.deepEqual(result, { ...old, style: defaults[t] })
    const changed = exampleFor(t)
    changed.sections.at(-1)!.text += '\nOther: Spanish'
    assert.equal(isExample(changed), false)
    assert.equal(changeStyle(changed, defaults.Business).sections, changed.sections)
  }
  assert.ok(!isExample({ ...sample, target: 'Program manager role' }))
})

const resume = [
  'Avery Kim',
  'Product Designer',
  'Dallas, TX | 214-555-0142 | avery@example.org | linkedin.com/in/avery-example | avery.example.dev',
  'PROFESSIONAL SUMMARY',
  'Designer working on financial software.',
  'EXPERIENCE',
  'Bluebird Labs\tAustin, TX',
  'Senior Product Designer\tSep 2021 – Present',
  '• Led research sessions with 12 participants to improve',
  'the payment form.',
  '• Reduced failed submissions by 14%.',
  'Product Designer | Juniper | Chicago, IL | May 2018 - Aug 2021',
  '- Created an icon library used by 6 teams.',
  'EDUCATION',
  'Rice University | Houston, TX',
  'B.A. in Design | May 2018',
  'PROJECTS',
  'Design Library | Founder | 2023 - Present',
  '• Published 8 videos for new designers.',
  'SKILLS',
  'Figma, SQL, Jira, Python, Spanish',
].join('\n')
test('TXT import splits contacts, role-first jobs, education and projects and retains edits across styles', async () => {
  const raw = await extractResume(new File([resume], 'CV.TXT'))
  const { doc, bulletCount } = parseResume(raw, 'Business')
  assert.equal(doc.person.name, 'Avery Kim')
  assert.equal(doc.person.headline, 'Product Designer')
  assert.equal(doc.person.location, 'Dallas, TX')
  assert.deepEqual(
    doc.person.contacts.map((c) => c.label),
    ['214-555-0142', 'LinkedIn', 'avery@example.org', 'Website'],
  )
  assert.equal(doc.person.contacts[1].url, 'https://linkedin.com/in/avery-example')
  assert.equal(doc.sections[0].id, 'education')
  const [job, other] = doc.sections.find((s) => s.id === 'experience')!.items
  assert.equal(job.role, 'Senior Product Designer')
  assert.equal(job.dates, 'Sep 2021 – Present')
  assert.equal(job.bullets.length, 2)
  assert.ok(job.bullets[0].endsWith('the payment form.'))
  assert.equal(other.title, 'Juniper')
  assert.equal(other.role, 'Product Designer')
  assert.equal(bulletCount, 4)
  assert.ok(doc.sections.some((s) => s.id === 'projects'))
  assert.match(doc.sections.at(-1)!.text, /Languages: Spanish/)
  assert.ok(!isExample(doc))
  for (const t of templates)
    assert.deepEqual(changeStyle(doc, defaults[t]), { ...doc, style: defaults[t] })
})
test('DOCX import reads real zipped XML, hyperlinks, lists, headers and tables. It skips deleted text', async () => {
  const bytes = zipSync({
    'word/header1.xml': strToU8('<w:hdr><w:p><w:r><w:t>Quinn Lee</w:t></w:r></w:p></w:hdr>'),
    'word/document.xml': strToU8(
      '<w:document><w:body><w:p><w:t>quinn@example.com | </w:t><w:hyperlink r:id="rId1"><w:t>LinkedIn</w:t></w:hyperlink></w:p><w:p><w:t>Work Experience</w:t></w:p><w:tbl><w:tr><w:tc><w:p><w:t>North &amp; West</w:t></w:p></w:tc><w:tc><w:p><w:t>Seattle, WA</w:t></w:p></w:tc></w:tr></w:tbl><w:p><w:t>Operations Manager</w:t><w:tab/><w:t>2020 - Present</w:t></w:p><w:p><w:numPr><w:numId w:val="1"/></w:numPr><w:del><w:t>Removed</w:t></w:del><w:r><w:t>Managed a team of eight.</w:t></w:r></w:p></w:body></w:document>',
    ),
    'word/_rels/document.xml.rels': strToU8(
      '<Relationships><Relationship Type="relationships/hyperlink" Id="rId1" Target="https://www.linkedin.com/in/demo-quinn"/></Relationships>',
    ),
  })
  const raw = await extractResume(new File([new Uint8Array(bytes)], 'resume.docx'))
  const { doc } = parseResume(raw, 'Modern')
  assert.equal(doc.person.name, 'Quinn Lee')
  assert.ok(doc.person.contacts.some((l) => l.url === 'https://www.linkedin.com/in/demo-quinn'))
  const job = doc.sections[0].items[0]
  assert.equal(job.title, 'North & West')
  assert.equal(job.location, 'Seattle, WA')
  assert.deepEqual(job.bullets, ['Managed a team of eight.'])
  assert.equal(raw.includes('Removed'), false)
})
test('Scans, empty, malformed, oversized and unsupported files fail without returning sample text', async () => {
  const scan = await PDFDocument.create()
  scan.addPage()
  const files = [
    new File(['data'], 'cv.doc'),
    new File([], 'empty.txt'),
    new File(['not a zip'], 'cv.docx'),
    new File([new Uint8Array(11000000)], 'big.pdf'),
    new File([new Uint8Array(await scan.save())], 'scan.pdf'),
  ]
  for (const f of files) await assert.rejects(extractResume(f), ImportError)
  assert.throws(() => parseResume('', 'Modern'), ImportError)
})
test('Skill groups keep supplied categories and unknown tools', () => {
  const existing = 'Core: Accounting, financial modeling\nLeadership: Coaching'
  assert.equal(groupSkills(existing, 'Business'), existing)
  const grouped = groupSkills('Python, C++, React, PyTorch, Git, A custom tool', 'Jake’s')
  for (const s of [
    'Programming: Python, C++',
    'AI/ML: PyTorch',
    'Frameworks: React',
    'Toolkit: Git',
    'Other: A custom tool',
  ])
    assert.ok(grouped.includes(s))
})

test('A wrapped sentence ending in an acronym-led clause stays in its bullet before a new job', () => {
  const raw = [
    'Casey Gray',
    'Work experience',
    'Studio South | Portland, OR',
    'Senior Analyst | 2022 - Present',
    '• Presented feedback from clients to the',
    'CFO ahead of final negotiations.',
    'Northwind | Seattle, WA',
    'Analyst | 2019 - 2022',
    '• Prepared monthly account reviews.',
  ].join('\n')
  const { doc, bulletCount } = parseResume(raw, 'Business')
  assert.equal(bulletCount, 2)
  assert.deepEqual(doc.sections[0].items[0].bullets, [
    'Presented feedback from clients to the CFO ahead of final negotiations.',
  ])
  assert.equal(doc.sections[0].items[1].title, 'Northwind')
})

test('Changing stages reorders custom and imported documents without replacing personal details', () => {
  const { doc } = parseResume(resume, 'Business', 'professional')
  assert.equal(doc.sections[0].id, 'summary')
  const exp = doc.sections.find((s) => s.id === 'experience')!
  exp.items[0].bullets.push('My own edits')
  const student = changeStage(doc, 'student')
  assert.equal(student.sections[0].id, 'education')
  assert.deepEqual(student.person, doc.person)
  assert.deepEqual(
    changeStage(student, 'professional').sections.find((s) => s.id === 'experience'),
    exp,
  )
  assert.deepEqual(
    readResume({ ...student, sections: [...student.sections].reverse() }).sections[0],
    student.sections[0],
  )
  assert.throws(() => readResume({ ...doc, stage: 'no-such-stage' }))
  const ungrouped = {
    ...student,
    sections: [student.sections.at(-1)!, ...student.sections.slice(0, -1)],
  }
  const next = changeStyle(ungrouped, defaults['All-Rounder'])
  assert.equal(next.sections[0].id, 'education')
  assert.equal(next.sections.at(-1)?.id, 'skills')
  assert.deepEqual(
    next.sections.find((s) => s.id === 'experience'),
    { ...exp, title: 'Work Experience' },
  )
  assert.deepEqual(restoreDraft(readResume(next)), next)
})
test('Education labels in imported text stay under their degree', () => {
  const raw =
    'Alex Kim\nEXPERIENCE\nCoffee Co | Austin, TX\nAnalyst | 2025 - Present\n- Managed pricing\nEDUCATION\nRice University | Houston, TX\nB.S. in Computer Science | May 2027\nHonors & Awards: Team Prize\nRelevant Coursework: Algorithms, Databases\nSkills: Python, C++'
  const res = parseResume(raw, 'Jake’s', 'student')
  assert.deepEqual(res.doc.sections[0].items[0].bullets, [
    'Honors & Awards: Team Prize',
    'Relevant Coursework: Algorithms, Databases',
  ])
  assert.equal(res.bulletCount, 1)
  assert.equal(res.doc.person.name, 'Alex Kim')
})
