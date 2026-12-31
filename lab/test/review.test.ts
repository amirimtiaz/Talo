import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyze, inspect, metricChanges, predictsOutcome, suggest } from '../src/feedback'
import {
  legacyMaya as sample,
  blank,
  defaults,
  readResume,
  safeURL,
  linkFor,
  templates,
} from '../src/model'

test('Round-trips the document without sharing mutable references', () => {
  const doc = readResume(JSON.parse(JSON.stringify(sample)))
  assert.deepEqual(doc, sample)
  doc.sections[1].items[0].bullets[0] = 'Replaced'
  assert.notEqual(doc.sections[1].items[0].bullets[0], sample.sections[1].items[0].bullets[0])
  for (const t of templates) assert.doesNotThrow(() => readResume({ ...doc, style: defaults[t] }))
})
test('Malformed input, duplicate IDs, invalid templates and layout overflow are rejected', () => {
  const doc = blank()
  for (const invalid of [
    null,
    { version: 0 },
    { ...doc, sections: [doc.sections[0], doc.sections[0]] },
    { ...doc, style: { ...doc.style, template: 'bad' } },
    { ...doc, style: { ...doc.style, line: NaN } },
    { ...doc, style: { ...doc.style, margin: 10000 } },
  ])
    assert.throws(() => readResume(invalid))
})
test('Active links exclude executable and file schemes', () => {
  assert.equal(safeURL('javascript:alert(1)'), '')
  assert.equal(safeURL('file:///home/document'), '')
  assert.equal(safeURL('https://example.com/'), 'https://example.com/')
  assert.equal(linkFor({ label: 'test@example.com', url: '' }), 'mailto:test@example.com')
  assert.equal(linkFor({ label: '+1 200-555-0000', url: '' }), 'tel:+12005550000')
})
test('The local model distinguishes activity from outcomes on simple examples', () => {
  assert.equal(predictsOutcome('Reduced checkout errors by 14%.'), true)
  assert.equal(predictsOutcome('Facilitated 25 roadmap meetings.'), false)
  assert.equal(predictsOutcome('Led workflow changes, cutting turnaround from weeks to days.'), true)
  assert.equal(inspect('Created SQL dashboards for the accounting team.').issue, 'Show what changed')
  assert.equal(inspect('Worked on a new landing page.').weak, true)
  assert.ok(inspect('word '.repeat(32)).long)
})
test('Local fixes retain existing metrics and never insert missing numbers', () => {
  assert.equal(suggest('Worked on improving retention by 13%.'), 'Improved retention by 13%.')
  assert.equal(suggest('Responsible for building a dashboard.'), 'Built a dashboard.')
  assert.equal(suggest('Worked on customer support.'), 'Worked on customer support.')
})
test('Scores are explainable, empty state is zero and accepted edits move the score', () => {
  assert.equal(analyze(blank()).score, 0)
  const doc = readResume(sample),
    base = analyze(doc)
  assert.equal(
    base.criteria.reduce((a, b) => a + b.weight, 0),
    100,
  )
  assert.equal(base.findings[0].ref.entry, 'linear')
  doc.sections[1].items[0].bullets[1] = base.findings[0].rewrite
  assert.ok(analyze(doc).score > base.score)
  assert.ok(analyze(doc).count < base.count)
  assert.equal(analyze(sample).score, base.score)
})

test('The nine public names are ordered and old drafts are upgraded on a copy', () => {
  assert.deepEqual(templates, [
    'Standard',
    'Simple',
    'Jake’s',
    'Versatile',
    'Business',
    'Elegant',
    'Modern',
    'All-Rounder',
    'Custom',
  ])
  for (const [oldName, newName] of [
    ['Classic', 'Elegant'],
    ['Gold', 'Simple'],
    ['Clean', 'Simple'],
  ] as const) {
    const old = {
      ...sample,
      style: {
        ...defaults[newName],
        template: oldName,
        margin: 32,
        accent: oldName === 'Gold' ? '#f6ce79' : '#2455a6',
      },
    }
    const migrated = readResume(old)
    assert.equal(migrated.style.template, newName)
    assert.equal(migrated.style.margin, 32)
    assert.equal(migrated.style.accent, oldName === 'Gold' ? defaults.Simple.accent : '#2455a6')
    assert.deepEqual(migrated.sections, sample.sections)
    assert.equal(old.style.template, oldName)
    assert.deepEqual(readResume(migrated), migrated)
  }
})

test('An untouched 0.3 Maya draft migrates in place without overwriting custom content', () => {
  const old = readResume(sample)
  old.style = { ...defaults.Business, heading: 'Classic Serif', body: 'Classic Serif' }
  old.person = {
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
  old.sections[1].items[0].bullets[0] = 'Custom edit'
  const migrated = readResume(old)
  assert.deepEqual(migrated.person, sample.person)
  assert.equal(migrated.style.body, 'Business Roman')
  assert.equal(migrated.sections[1].items[0].bullets[0], 'Custom edit')
  old.person.contacts[1].label = 'Other number'
  assert.deepEqual(readResume(old), old)
  assert.throws(() => readResume({ ...old, person: { ...old.person, location: 42 } }))
})
test('Evidence, outcomes and goals receive separate checks', () => {
  assert.equal(inspect('Interviewed 25 users about the new feature.').number, true)
  assert.equal(inspect('Interviewed 25 users about the new feature.').outcome, false)
  for (const s of [
    'Planned a campaign to increase retention by 30%.',
    'Built a dashboard to reduce inventory costs by 15%.',
    'Created a new tool projected to save $50K.',
    'The new flow did not increase conversions.',
    'Tracked weekly churn for the customer success team.',
  ]) {
    assert.equal(inspect(s).outcome, false, s)
  }
  for (const s of [
    'Created custom data models in Python 3.',
    'Managed B2B reporting in 2024.',
    'Built the original v2 release of the app.',
  ])
    assert.equal(inspect(s).number, false, s)
  assert.equal(inspect('Cut monthly processing time from 12 hours to 3.').score, 100)
  assert.ok(inspect('Built a dashboard used by the revenue team.').outcome)
  assert.match(inspect('Produced sales dashboards for 10 branches.').why, /decision/)
  assert.match(inspect('Led onboarding workshops for 10 analysts.').why, /participants/)
})
test('Quantity comparison handles multiple values, percentages and reordering', () => {
  assert.deepEqual(
    metricChanges('Saved $1.4M across 1,200 merchants.', 'For 1,200 merchants, saved $1.4M.'),
    { added: [], removed: [] },
  )
  assert.deepEqual(metricChanges('From 54% to 71% in six weeks.', 'From 54% to 72% in six weeks.'), {
    added: ['72%'],
    removed: ['71%'],
  })
  assert.deepEqual(
    metricChanges('Reached 12 departments and 12 teams.', 'Reached 12 departments and teams.'),
    { added: [], removed: ['12'] },
  )
})
test('Review prioritizes cross-entry repetition and identifies incomplete roles', () => {
  const doc = readResume(sample)
  const role = doc.sections[1].items[0],
    other = doc.sections[1].items[1]
  other.bullets.push(role.bullets[0].replace('team onboarding', 'client onboarding'))
  other.dates = ''
  other.bullets.push('Built a replacement system and cut annual costs by 15%.')
  const result = analyze(doc)
  assert.equal(result.findings[0].duplicate?.company, 'Linear')
  assert.ok(result.findings.some((f) => f.repeated && f.opener === 'built'))
  assert.equal(result.checks.find((c) => !c.ok)?.ref?.entry, 'stripe')
  assert.ok(result.score < analyze(sample).score)
})
