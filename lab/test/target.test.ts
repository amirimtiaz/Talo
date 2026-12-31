import { test } from 'node:test'
import assert from 'node:assert/strict'
import { legacyMaya as sample, readResume } from '../src/model'
import { analyze } from '../src/feedback'
import { matchJob } from '../src/jobMatch'
import { deviceReviewer } from '../src/deviceReview'

test('Job match separates evidence, mentions and missing terms without giving credit for the job itself', () => {
  const doc = readResume(sample)
  const a = analyze(doc)
  assert.deepEqual(matchJob(doc, a.findings), [])
  doc.target =
    'Product Manager with SQL, Python, A/B testing, AWS and NoSQL. Lead cross-functional teams.'
  const list = matchJob(doc, a.findings)
  const get = (key: string) => list.find((t) => t.label === key)
  assert.equal(get('SQL')?.kind, 'shown')
  assert.equal(get('A/B testing')?.ref?.entry, 'stripe')
  assert.equal(get('Python')?.kind, 'listed')
  assert.equal(get('Python')?.ref?.section, 'skills')
  assert.equal(get('AWS')?.kind, 'missing')
  assert.equal(get('NoSQL')?.kind, 'missing')
  assert.equal(get('Cross-functional')?.kind, 'missing')
  assert.equal(analyze(doc).score, a.score)
  doc.target = 'TypeScript, C++, C#, NoSQL, JavaScript, Databricks'
  const terms = matchJob(doc, a.findings).map((t) => t.label)
  assert.ok(terms.includes('C++') && terms.includes('C#') && terms.includes('Databricks'))
  assert.ok(!terms.includes('Java') && !terms.includes('SQL'))
})
test('On-device provider only uses an available model and releases the session', async () => {
  let sessions = 0,
    closed = 0
  const model = {
    availability: async () => 'available',
    create: async () => {
      sessions++
      return {
        prompt: async (text: string) => {
          assert.ok(!text.includes('mayachen@'))
          return '- Improved retention by 13%.'
        },
        destroy: () => {
          closed++
        },
      }
    },
  }
  assert.equal(await deviceReviewer({ ...model, availability: async () => 'downloadable' }), undefined)
  const review = await deviceReviewer(model)
  assert.equal(sessions, 0)
  assert.ok(review)
  const request = {
    role: 'Analyst',
    bullet: 'Worked on improving retention by 13%.',
    target: 'Analyst',
    signal: new AbortController().signal,
  }
  assert.equal((await review(request)).rewrite, 'Improved retention by 13%.')
  assert.equal(closed, 1)
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(review({ ...request, signal: controller.signal }))
  assert.equal(sessions, 1)
  const broken = await deviceReviewer({
    ...model,
    create: async () => ({
      prompt: async () => {
        throw Error('busy')
      },
      destroy: () => {
        closed++
      },
    }),
  })
  await assert.rejects(broken!(request), /busy/)
  assert.equal(closed, 2)
})
