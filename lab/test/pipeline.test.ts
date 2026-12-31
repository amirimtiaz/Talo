import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  atStage,
  calendarGrid,
  funnel,
  jobCSV,
  reached,
  scheduled,
  shiftMonth,
  shift,
  weekStart,
  weekly,
} from '../src/pipeline'
import {
  newJob,
  newPerson,
  validateRecord,
  applyOperation,
  type Application,
  type RecordItem,
  type StageCRM,
} from '../src/records'
import { companyMark, uploadedMarks } from '../src/Brand'
import { demoRecords, sampleJobs } from '../src/demoSpace'
const day = '2026-12-25'
function role(stage: StageCRM = 'Saved', added = day) {
  const app = newJob(stage)
  Object.assign(app.data, { company: 'Google', role: 'Designer', added })
  return app
}
function move(a: Application, stage: StageCRM, when = day) {
  return { ...a, rev: a.rev + 1, data: atStage(a, stage, when) }
}
test('The funnel counts first tracked dates, skips older roles and drills into the correct records', () => {
  const jobs = sampleJobs(day)
  const groups = funnel(jobs, 30, day)
  assert.deepEqual(
    groups.map((g) => g.total),
    [32, 28, 11, 3],
  )
  assert.deepEqual(
    groups.map((g) => g.ratio),
    [null, 88, 39, 27],
  )
  assert.ok(groups[2].items.some((a) => a.data.stage === 'Closed'))
  assert.equal(funnel(jobs, 0, day)[0].total, 36)
  assert.deepEqual(
    funnel([], 30, day).map((g) => g.ratio),
    [null, null, null, null],
  )
  const edge = [
    role('Applied', shift(day, -6)),
    role('Saved', shift(day, -7)),
    role('Applied', shift(day, 1)),
  ]
  assert.equal(funnel(edge, 7, day)[0].total, 1)
})
test('Entering an offer directly works. Closing it retains conversion and correcting a stage resets later milestones', () => {
  const offer = move(role(), 'Offer')
  const closed = move(offer, 'Closed', shift(day, 1))
  assert.equal(closed.data.offered, day)
  assert.equal(closed.data.applied, day)
  assert.equal(reached(closed.data), 3)
  assert.equal(reached(move(closed, 'Interview').data), 2)
  assert.equal(reached(move(offer, 'Applied').data), 1)
  assert.equal(reached(move(closed, 'Saved').data), 0)
})
test('Archiving an older job retains its prior stage without inventing a submission date', () => {
  for (const [idx, stage] of (['Saved', 'Applied', 'Interview', 'Offer'] as const).entries()) {
    const item = role(stage)
    item.rev = 3
    delete item.data.added
    const closed = move(item, 'Closed')
    assert.equal(reached(closed.data), idx)
    assert.ok(!closed.data.applied)
    assert.ok(!closed.data.interviewed)
    assert.ok(!closed.data.offered)
    assert.equal(weekly([closed], day).flatMap((r) => r.items).length, 0)
  }
})
test('Weekly submissions use local Monday boundaries with month, leap year and year transitions', () => {
  const first = weekStart(day)
  assert.equal(first, '2026-12-21')
  assert.equal(shiftMonth(day, 1), '2027-01-01')
  assert.ok(calendarGrid('2024-02-01').includes('2024-02-29'))
  assert.equal(calendarGrid('2027-02-28').length, 42)
  const jobs = [shift(first, -1), first, day, shift(day, 1)].map((d) =>
    move(role('Saved', d), 'Applied', d),
  )
  assert.deepEqual(
    weekly(jobs, day).map((d) => d.items.length),
    [1, 0, 0, 0, 1, 0, 0],
  )
})
test('Follow-ups include the network and open roles, with undated actions at the end', () => {
  const person = newPerson()
  person.data.name = 'Taylor'
  person.data.due = day
  const app = role(),
    closed = role('Closed'),
    other = role()
  closed.data.next = 'Old'
  app.data.next = 'Ask for feedback'
  other.data.due = shift(day, -2)
  assert.deepEqual(scheduled([closed, app, other], [person]), [other, person, app])
})
test('All example records validate. Edits preserve the other records and guard against stale updates', () => {
  const all: RecordItem[] = demoRecords(day).map(validateRecord)
  const profile = all.find((i) => i.kind === 'profile')!
  const result = applyOperation(all, { action: 'save', item: profile })
  assert.equal(result.length, all.length)
  assert.throws(() => applyOperation(result, { action: 'save', item: profile }), /changed elsewhere/)
  assert.throws(() => validateRecord({ ...profile, data: { ...profile.data, goal: 0 } }))
})
test('Logo matching recognizes aliases and punctuation. External sources and SVG uploads are rejected', () => {
  assert.ok(companyMark('Stripe'))
  assert.equal(companyMark('Stripe (Payments)'), companyMark('Stripe'))
  const mark = 'data:image/webp;base64,UklGRg=='
  const a = role()
  a.data.logo = mark
  assert.equal(uploadedMarks([a]).get('google'), mark)
  assert.equal(companyMark(' Stripe, Inc.'), companyMark('STRIPE'))
  assert.ok(companyMark('Google LLC'))
  assert.ok(companyMark('AWS'))
  assert.equal(companyMark('Unlisted Example 129'), undefined)
  for (const logo of [
    'https://other.test/mark.gif',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:image/png;base64,' + 'a'.repeat(64000),
  ]) {
    const job = role()
    job.data.logo = logo
    assert.throws(() => validateRecord(job))
  }
})
test('Spreadsheet export preserves commas and quotes, includes the resume, and prefixes formula-like cells', () => {
  const a = role()
  Object.assign(a.data, { notes: '"Detailed", thank you', role: '=1+1', resumeId: 'r' })
  const text = jobCSV([a], [{ id: 'r', data: { name: 'Version A' } }])
  assert.ok(text.includes('"Version A"'))
  assert.ok(text.includes('"""Detailed"", thank you"'))
  assert.ok(text.includes('"\'=1+1"'))
})

import { plan, focusJobs, prep, calendarFile, message } from '../src/planner'
test('Focus puts due tasks before offers and interviews and omits closed applications', () => {
  const waiting = role('Applied'),
    offer = role('Offer'),
    interview = role('Interview'),
    closed = role('Closed')
  waiting.data.due = shift(day, -1)
  const list = [closed, interview, offer, waiting]
  assert.deepEqual(focusJobs(list, day), [waiting, offer, interview])
  assert.equal(plan(waiting.data, day).date, waiting.data.due)
  assert.equal(list[0], closed)
})
test('Calendar exports escape event text and end the next day', () => {
  const j = role('Interview')
  Object.assign(j.data, { next: 'Prepare, then call;\r\nconfirm', due: '2026-12-31' })
  const text = calendarFile(j)
  assert.ok(text.includes('DTEND;VALUE=DATE:20270101\r\n'))
  assert.ok(text.includes('Prepare\\, then call\\;\\nconfirm'))
})
test('Message and practice suggestions use the current role and saved text is bounded', () => {
  const j = role('Applied')
  j.data.contact = 'Sofia Reyes'
  assert.match(message(j.data, 'Ethan'), /Hi Sofia,[\s\S]*Designer role at Google[\s\S]*Ethan/)
  assert.match(prep(j.data).question, /design/)
  j.data.prep = 'reason'
  j.data.outreach = 'draft'
  assert.equal(validateRecord(j), j)
  j.data.prep = 'a'.repeat(4001)
  assert.throws(() => validateRecord(j))
})
