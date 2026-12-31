import { useRef, useEffect, useState } from 'react'
import {
  BarChart3,
  Code2,
  Boxes,
  PenTool,
  Landmark,
  Compass,
  BriefcaseBusiness,
  SlidersHorizontal,
  LayoutGrid,
  Layers,
  ChevronLeft,
  ArrowRight,
  X,
  Check,
  Sparkles,
} from 'lucide-react'
import { CareerSwitch } from './CareerSwitch'
import { type Resume, stageNames, stageOf } from './model'
import { typeset } from './layout'
import { Paper } from './Paper'
import { highlights, years, industries, recommend, type QuizAnswers } from './quiz'

const icons = {
  engineering: Code2,
  data: BarChart3,
  product: Boxes,
  design: PenTool,
  finance: Landmark,
  strategy: Compass,
  program: BriefcaseBusiness,
  operations: SlidersHorizontal,
  general: LayoutGrid,
  other: Layers,
}
const strength = [
  ['Not that good', 'My projects, studies or skills tell a stronger story.'],
  ['Okay', 'I have relevant roles and other strengths to show.'],
  ['Good', 'My work history has clear results and strong examples.'],
]
const questions = [
  'What industry are you targeting?',
  'How much experience do you have?',
  'How strong are your work experiences?',
  'What should stand out?',
  'Your template match',
]
export function Quiz({
  doc,
  onApply,
  onClose,
}: {
  doc: Resume
  onApply: (d: Resume) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    title = useRef<HTMLHeadingElement>(null)
  const [step, go] = useState(0)
  const [p, answer] = useState<Partial<QuizAnswers>>({ stage: stageOf(doc) })
  const [custom, setCustom] = useState(false)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    dialog.current!.scrollTop = 0
    setCustom(false)
  }, [step])
  const fields = ['industry', 'years', 'strength', 'focus'] as const
  const match = step === 4 ? recommend(doc, p as QuizAnswers, custom) : null
  const primary = step === 4 ? recommend(doc, p as QuizAnswers).template : null
  const choices = (options: string[], values: (string | number)[], captions?: string[]) => (
    <div className={'tl-choices ' + (step === 0 ? 'tl-industry' : '')}>
      {options.map((name, i) => {
        const key = values[i],
          isOn = p[fields[step]] === key
        const Icon = step === 0 ? icons[key as QuizAnswers['industry']] : null
        return (
          <button
            key={key}
            aria-pressed={isOn}
            onClick={() =>
              answer({
                ...p,
                [fields[step]]: key,
                ...(step === 1 ? { stage: i <= 1 ? 'student' : 'professional' } : {}),
              })
            }
          >
            {Icon && <Icon size={18} />}
            <span>
              {name}
              {captions && <small>{captions[i]}</small>}
            </span>
            <i>{isOn && <Check size={13} strokeWidth={3} />}</i>
          </button>
        )
      })}
    </div>
  )
  return (
    <dialog
      ref={dialog}
      className="tl-quiz"
      aria-labelledby="tl-quiz-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="tl-between">
        <div className="tl-kicker">
          <Sparkles size={16} /> Template finder
        </div>
        <button aria-label="Close quiz" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <div className="tl-progress">
        {fields.map((f, i) => (
          <i key={f} data-on={step >= i} />
        ))}
      </div>
      <h2 ref={title} tabIndex={-1} id="tl-quiz-title">
        {questions[step]}
      </h2>
      {step < 4 && (
        <p className="tl-quiz-sub">
          Question {step + 1} of 4 ·{' '}
          {
            [
              'Choose the closest match.',
              'Count relevant work, including internships.',
              'Think about your target role.',
              'Pick the main reason someone should interview you.',
            ][step]
          }
        </p>
      )}
      {step === 0 &&
        choices(
          Object.values(industries).map(([name]) => name),
          Object.keys(industries),
        )}
      {step === 1 && (
        <>
          {choices([...years], [0, 1, 2, 3])}
          <p className="tl-stage-label">Career stage · Adjust if needed</p>
          <CareerSwitch stage={p.stage!} onChange={(stage) => answer({ ...p, stage })} />
        </>
      )}
      {step === 2 &&
        choices(
          strength.map((s) => s[0]),
          [1, 2, 3],
          strength.map((s) => s[1]),
        )}
      {step === 3 && choices(Object.values(highlights), Object.keys(highlights))}
      {match && (
        <>
          <div className="tl-quiz-result">
            <div className="tl-sample">
              <Paper lines={typeset(match.doc).pages[0]} />
            </div>
            <div>
              <small>{stageNames[match.doc.stage!]}</small>
              <h3>{match.template}</h3>
              <p>{match.description}</p>
              <p>{match.reason}</p>
              {primary !== 'Custom' && (
                <button className="tl-soft" onClick={() => setCustom(!custom)}>
                  {custom ? 'Back to ' + primary : 'Try Custom instead'}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
          <ol className="tl-sequence" aria-label="Suggested section order">
            {match.doc.sections.map((s, i) => (
              <li key={s.id}>
                <b>{i + 1}</b>
                {s.title || 'Untitled'}
              </li>
            ))}
          </ol>
          <p className="tl-quiz-sub">
            {match.demo
              ? 'Includes ' + match.doc.person.name + '’s fictional sample.'
              : 'Your writing and individual line styles stay intact. Empty sections print only when filled.'}
          </p>
        </>
      )}
      <div className="tl-between tl-quiz-nav">
        <button onClick={() => (step ? go(step - 1) : onClose())}>
          {step ? (
            <>
              <ChevronLeft size={15} /> Back
            </>
          ) : (
            'Cancel'
          )}
        </button>
        {match ? (
          <button className="tl-primary" onClick={() => onApply(match.doc)}>
            Use {match.template}
            <Check size={17} />
          </button>
        ) : (
          <button
            className="tl-primary"
            disabled={p[fields[step]] === undefined}
            onClick={() => go(step + 1)}
          >
            {step === 3 ? 'See my match' : 'Next'}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </dialog>
  )
}
