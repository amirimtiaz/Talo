import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  exampleFor,
  stageOf,
  templates,
  stages,
  changeStage,
  changeStyle,
  blank,
  stageSections,
  ordered,
  moveSection,
  section,
  readResume,
  remapStyles,
  defaults,
} from '../src/model'
import { recommend, industries, highlights, type QuizAnswers } from '../src/quiz'

const answers: QuizAnswers = {
  stage: 'professional',
  years: 3,
  industry: 'program',
  strength: 3,
  focus: 'balanced',
}
test('Stage labels work across all example and empty templates', () => {
  for (const t of templates)
    for (const stage of stages)
      for (const d of [exampleFor(t, stage), blank(t, stage)]) {
        const student = stage === 'student'
        assert.equal(stageOf(d), stage)
        assert.equal(
          d.sections.find((s) => s.id === 'experience')?.title,
          student ? 'Work Experience' : 'Experience',
        )
        assert.equal(
          d.sections.find((s) => s.id === 'leadership')?.title,
          student ? 'Extracurricular Activities & Leadership' : 'Leadership',
        )
        if (student)
          assert.deepEqual(
            d.sections.slice(0, 2).map((s) => s.id),
            ['education', 'experience'],
          )
      }
  assert.notEqual(
    exampleFor('Custom', 'student').person.name,
    exampleFor('Custom', 'professional').person.name,
  )
  assert.equal(
    stageSections([section('experience', 'Selected client work')], 'professional')[0].title,
    'Selected client work',
  )
})
test('Quiz uses portfolio layouts, student order and optional summaries across all answer combinations', () => {
  for (const industry of Object.keys(industries) as (keyof typeof industries)[])
    for (const focus of Object.keys(highlights) as (keyof typeof highlights)[])
      for (const stage of stages)
        for (const strength of [1, 2, 3] as const) {
          const r = recommend(exampleFor('Standard'), { ...answers, industry, stage, strength, focus })
          const order = r.doc.sections.map((s) => s.id)
          assert.equal(stageOf(r.doc), stage)
          if (stage === 'student') assert.deepEqual(order.slice(0, 2), ['education', 'experience'])
          else if (strength === 3) assert.equal(order.filter((s) => s !== 'summary')[0], 'experience')
          if (['engineering', 'product', 'design', 'data'].includes(industry) || focus === 'projects')
            assert.ok(order.includes('projects'))
          if (focus === 'custom') assert.equal(r.template, 'Custom')
        }
  const data = recommend(exampleFor('Custom'), { ...answers, industry: 'data', strength: 1 })
  assert.equal(data.template, 'Versatile')
  assert.equal(data.doc.sections[0].id, 'projects')
  assert.equal(recommend(exampleFor('Modern'), { ...answers, strength: 1 }).doc.sections[1].id, 'skills')
  assert.equal(recommend(exampleFor('Modern'), answers, true).template, 'Custom')
})
test('Personal drafts never pick up the sample persona, claims or projects from a quiz', () => {
  const d = exampleFor('Business')
  d.person.name = 'My own name'
  d.lineStyles = { 'person//name/': { font: 'Roboto', size: 25 } }
  const before = structuredClone(d)
  const r = recommend(d, { ...answers, industry: 'engineering' })
  assert.equal(r.demo, false)
  assert.equal(r.doc.person.name, d.person.name)
  assert.deepEqual(r.doc.lineStyles, d.lineStyles)
  assert.deepEqual(r.doc.sections.find((s) => s.id === 'projects')?.items, [])
  assert.deepEqual(
    r.doc.sections.find((s) => s.id === 'experience')?.items,
    d.sections.find((s) => s.id === 'experience')?.items,
  )
  assert.equal(r.doc.sections[0].title, 'Experience')
  assert.deepEqual(d, before)
  assert.equal(changeStage(r.doc, 'student').sections[1].title, 'Work Experience')
})
test('Drag keeps student order, releases the skills default and survives a round trip', () => {
  const d = exampleFor('All-Rounder')
  assert.equal(moveSection(d, 'education', 4), false)
  assert.equal(moveSection(d, 'experience', 4), false)
  assert.equal(moveSection(d, 'skills', 0), true)
  const restored = readResume(JSON.parse(JSON.stringify(ordered(d))))
  assert.equal(restored.sections[2].id, 'skills')
  assert.equal(changeStyle(restored, defaults.Business).person.name, d.person.name)
  const senior = exampleFor('Elegant', 'professional')
  assert.equal(moveSection(senior, 'leadership', 0), true)
  assert.equal(readResume(senior).sections[0].id, 'leadership')
})
test('Format keys follow reordered bullets and invalid overrides are rejected', () => {
  const d = exampleFor('Custom')
  const prefix = 'experience/' + d.sections[1].items[0].id + '/bullet/'
  d.lineStyles = { [prefix + '0']: { font: 'Roboto' }, [prefix + '2']: { size: 14 } }
  remapStyles(d, prefix, [2, 1, 0])
  assert.equal(readResume(d).lineStyles?.[prefix + '0'].size, 14)
  remapStyles(d, prefix, [1, 2])
  assert.deepEqual(d.lineStyles, { [prefix + '1']: { font: 'Roboto' } })
  assert.throws(() => readResume({ ...d, lineStyles: { [prefix + '0']: { size: 300 } } }))
})
