import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Circle,
  CircleCheck,
  Check,
  ArrowRight,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'
import { findEntry, type Locator, type Resume } from './model'
import { inspect, metricChanges, type Finding, type Report, type ReviewBullet } from './feedback'
import { matchJob } from './jobMatch'
import { deviceReviewer } from './deviceReview'
import type { Update } from './Content'

export function Ring({ score }: { score: number }) {
  const gradient = useId()
  return (
    <span className="tl-ring">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="0%" x2="92%" y1="0%" y2="100%">
            <stop stopColor="#138afc" />
            <stop offset=".5" stopColor="#3858f6" />
            <stop offset="1" stopColor="#8743f7" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="21" />
        <circle
          cx="24"
          cy="24"
          r="21"
          stroke={'url(#' + gradient + ')'}
          pathLength={100}
          strokeDasharray={score + ' 100'}
          strokeLinecap="round"
          transform="rotate(-90 24 24)"
        />
      </svg>
      <b>{score}</b>
    </span>
  )
}

type Props = {
  doc: Resume
  update: Update
  report: Report
  provider?: ReviewBullet
  focus: Locator
  setFocus: (ref: Locator) => void
  edit: (ref: Locator) => void
  design: () => void
}
const clear = { section: '' }
function Workshop({
  finding: f,
  provider,
  doc,
  setFocus,
  update,
  report,
}: Props & { finding: Finding }) {
  const id = useId()
  const [draft, write] = useState(f.rewrite)
  const [advice, setAdvice] = useState('')
  const [verified, verify] = useState(false)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false)
  const [device, setDevice] = useState<ReviewBullet>()
  const [resultText, setResultText] = useState('')
  const controller = useRef<AbortController | null>(null)
  useEffect(() => {
    let active = true
    if (!provider)
      void deviceReviewer().then((local) => {
        if (active && local) setDevice(() => local)
      })
    return () => {
      active = false
      controller.current?.abort()
    }
  }, [provider])
  const diff = draft.trim() !== f.bullet.trim()
  const result = inspect(draft)
  const change = metricChanges(f.bullet, draft)
  const metricDiff = !!(change.added.length || change.removed.length)
  const writer = provider ?? device
  const terms = useMemo(
    () =>
      matchJob(doc, report.findings).filter(
        (t) => t.ref?.entry === f.ref.entry && t.ref?.index === f.ref.index,
      ),
    [doc, report, f],
  )
  function revise(text: string) {
    write(text)
    verify(false)
    setAdvice('')
    setError(false)
  }
  async function ask() {
    if (!writer || busy) return
    const ac = (controller.current = new AbortController())
    setBusy(true)
    setError(false)
    try {
      const reply = await writer({
        role: f.role,
        bullet: f.bullet,
        target: doc.target,
        signal: ac.signal,
      })
      if (ac.signal.aborted) return
      if (
        typeof reply?.rewrite !== 'string' ||
        !reply.rewrite.trim() ||
        reply.rewrite.length > 2000 ||
        typeof reply?.reason !== 'string' ||
        !reply.reason.trim() ||
        reply.reason.length > 2000
      )
        throw Error()
      revise(reply.rewrite.trim())
      setAdvice(reply.reason)
    } catch {
      if (!ac.signal.aborted) setError(true)
    } finally {
      if (!ac.signal.aborted) setBusy(false)
    }
  }
  const joined = draft.trim().replace(/[.,;:]$/, '') + ', ' + resultText.trim().replace(/\.$/, '') + '.'
  const checks = [
    { label: 'Action', ok: result.action },
    { label: 'Result', ok: result.outcome },
    { label: 'Evidence', ok: result.number },
    { label: 'Clarity', ok: result.clear },
  ]
  return (
    <div className="tl-review tl-workshop">
      <button className="tl-soft" onClick={() => setFocus(clear)}>
        <ArrowLeft size={15} />
        Back to review
      </button>
      <h2>{f.issue}</h2>
      <p className="tl-note">
        {f.company}
        {f.role && ' · ' + f.role}
      </p>
      <div className="tl-original">
        <strong>Original</strong>
        <p>{f.bullet}</p>
        {f.duplicate && (
          <>
            <hr />
            <strong>Similar bullet · {f.duplicate.company}</strong>
            <p>{f.duplicate.bullet}</p>
          </>
        )}
        {terms.length > 0 && (
          <p className="tl-note">Job terms matched here · {terms.map((t) => t.label).join(', ')}</p>
        )}
      </div>
      <div className="tl-callout">
        <Sparkles size={17} />
        <span>{f.why}</span>
      </div>
      <div className="tl-field">
        <div className="tl-between">
          <label htmlFor={id}>
            {advice || f.rewrite !== f.bullet ? 'Suggested revision' : 'Your revision'}
          </label>
          {diff && (
            <button className="tl-mini" disabled={busy} onClick={() => revise(f.bullet)}>
              <RotateCcw size={13} />
              Reset
            </button>
          )}
        </div>
        <textarea
          id={id}
          value={draft}
          rows={4}
          disabled={busy}
          onChange={(e) => revise(e.target.value)}
          maxLength={2000}
        />
      </div>
      <div className="tl-revision">
        <div className="tl-between" aria-live="polite">
          <b>Bullet score</b>
          <span>{result.words} words</span>
          <strong>
            {diff && (
              <>
                {f.score}
                <ArrowRight size={14} />
              </>
            )}
            {result.score}/100
          </strong>
        </div>
        <div className="tl-ticks">
          {checks.map((c) => (
            <span key={c.label} data-ok={c.ok}>
              {c.ok ? <CircleCheck size={14} /> : <Circle size={13} />}
              {c.label}
            </span>
          ))}
        </div>
      </div>
      {advice && (
        <p role="status" className="tl-note">
          {advice}
        </p>
      )}
      {draft.trim() && diff && result.why !== f.why && (
        <p role="status" className="tl-note">
          {result.issue === 'Strong bullet'
            ? 'The revised bullet covers action, result, evidence and clarity.'
            : result.why}
        </p>
      )}
      {!f.outcome && (
        <details className="tl-build-result">
          <summary>
            <ChevronDown size={14} /> Add a result you can verify
          </summary>
          <label className="tl-field">
            What changed as a result?
            <textarea
              rows={2}
              placeholder="Finish the sentence with “which helped…” or “reducing…”"
              value={resultText}
              onChange={(e) => setResultText(e.target.value)}
              maxLength={600}
            />
          </label>
          <button
            className="tl-outline"
            disabled={busy || !resultText.trim() || !draft.trim() || joined.length > 2000}
            onClick={() => {
              revise(joined)
              setResultText('')
            }}
          >
            Add to revision
          </button>
          {joined.length > 2000 && <p className="tl-note">Shorten the text to fit 2,000 characters.</p>}
        </details>
      )}
      {writer && (
        <>
          <button className="tl-outline" disabled={busy} onClick={ask}>
            <Sparkles size={16} />
            {busy ? 'Reviewing…' : provider ? 'Request AI rewrite' : 'Rewrite on device'}
          </button>
          <p className="tl-note">
            {provider
              ? 'This sends the original bullet, role and target job to your connected AI provider.'
              : 'Uses the model already on this device.'}{' '}
            A new suggestion replaces the draft above.
          </p>
          {error && <p role="alert">Couldn’t create a rewrite. You can still edit the text here.</p>}
        </>
      )}
      {metricDiff ? (
        <div className="tl-verify">
          <strong>Check the numbers</strong>
          {!!change.removed.length && <div>Removed · {change.removed.join(', ')}</div>}
          {!!change.added.length && <div>Added · {change.added.join(', ')}</div>}
          <label>
            <input type="checkbox" checked={verified} onChange={(e) => verify(e.target.checked)} />I
            verified these changes.
          </label>
        </div>
      ) : (
        <p className="tl-note">Check the facts and your role before applying.</p>
      )}
      <div className="tl-between">
        <button className="tl-outline" onClick={() => setFocus(clear)}>
          Cancel
        </button>
        <button
          className="tl-primary"
          disabled={busy || !draft.trim() || !diff || (metricDiff && !verified)}
          onClick={() => {
            update((d) => {
              const entry = findEntry(d, f.ref)
              if (entry && entry.bullets[f.ref.index!] === f.bullet)
                entry.bullets[f.ref.index!] = draft.trim()
            })
            setFocus(clear)
          }}
        >
          <Check size={16} /> Apply revision
        </button>
      </div>
      <p className="tl-note">
        Each bullet earns up to 30 points for action, 30 for a result, 20 for evidence and 20 for
        clarity. The scorecard also checks the full document.
      </p>
    </div>
  )
}

function Scorecard({ report, edit, design }: Props) {
  return (
    <>
      {report.criteria.map((c) => (
        <details key={c.label}>
          <summary>
            <span className="tl-between">
              <span>
                {c.label}
                <ChevronDown size={13} />
              </span>
              <b>{c.value}%</b>
            </span>
            <span className="tl-track">
              <i style={{ width: c.value + '%' }} />
            </span>
          </summary>
          <p className="tl-note">
            {c.detail} Worth {c.weight} points.
          </p>
        </details>
      ))}
      <div className="tl-structure">
        <div className="tl-between">
          <h2>Document checks</h2>
          <b>
            {report.checks.filter((c) => c.ok).length}/{report.checks.length}
          </b>
        </div>
        {report.checks.map((c) => (
          <div className="tl-checkrow" key={c.label} data-ok={c.ok}>
            {c.ok ? <CircleCheck size={16} /> : <Circle size={15} />}
            {c.label}
            {!c.ok && (
              <button className="tl-mini" onClick={() => (c.ref ? edit(c.ref) : design())}>
                Edit
                <ChevronRight size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="tl-note">
        A local model estimates outcomes. Writing rules check the other criteria. Open a category to see
        its weight. These scores guide editing and can miss context.
      </p>
    </>
  )
}

const matchNames = [
  {
    kind: 'shown',
    label: 'Shown in bullets',
    help: 'Select a term to review the bullet that mentions it.',
  },
  {
    kind: 'listed',
    label: 'Listed elsewhere',
    help: 'Select a term to see where it appears. Consider a bullet that shows how you used it.',
  },
  {
    kind: 'missing',
    label: 'No mention found',
    help: 'Only add a skill if you can point to real experience.',
  },
]
function JobMatch({ doc, report, update, setFocus, edit }: Props) {
  const id = useId()
  const matches = useMemo(() => matchJob(doc, report.findings), [doc, report])
  const found = matches.filter((t) => t.kind !== 'missing').length
  return (
    <>
      <div className="tl-field">
        <div className="tl-between">
          <label htmlFor={id}>Target job</label>
          {doc.target && (
            <button
              className="tl-mini"
              onClick={() =>
                update((d) => {
                  d.target = ''
                })
              }
            >
              Clear
            </button>
          )}
        </div>
        <textarea
          id={id}
          value={doc.target}
          rows={5}
          maxLength={12000}
          placeholder="Paste a job description or a list of skills, such as SQL, Python, A/B testing, AWS…"
          onChange={(e) =>
            update((d) => {
              d.target = e.target.value
            }, 'target')
          }
        />
        <small className="tl-note">Saved in the draft and JSON backup. Excluded from the PDF.</small>
      </div>
      {matches.length > 0 ? (
        <>
          <div className="tl-coverage">
            <div className="tl-between">
              <b>Keyword coverage</b>
              <strong>
                {found} of {matches.length}
              </strong>
            </div>
            <div className="tl-track">
              <i style={{ width: (100 * found) / matches.length + '%' }} />
            </div>
          </div>
          {matchNames.map((group) => {
            const items = matches.filter((t) => t.kind === group.kind)
            return items.length ? (
              <div className="tl-keywords" key={group.kind} data-kind={group.kind}>
                <b>
                  {group.label} · {items.length}
                </b>
                <p className="tl-note">{group.help}</p>
                <div>
                  {items.map((item) =>
                    item.ref ? (
                      <button
                        key={item.label}
                        title={item.source}
                        onClick={() => (item.kind === 'shown' ? setFocus(item.ref!) : edit(item.ref!))}
                      >
                        {item.label}
                        <ChevronRight size={12} />
                      </button>
                    ) : (
                      <span key={item.label}>{item.label}</span>
                    ),
                  )}
                </div>
              </div>
            ) : null
          })}
          <p className="tl-note">
            Local phrase matching uses common skill names and aliases. It can miss related experience.
            Keyword coverage stays separate from your resume score.
          </p>
        </>
      ) : doc.target.trim() ? (
        <p className="tl-note">
          No recognized terms yet. Try a short comma-separated list of specific tools or skills.
        </p>
      ) : (
        <div className="tl-callout">
          <Sparkles size={16} />
          <span>
            See which skills your bullets demonstrate, which appear only in a list and which are missing.
          </span>
        </div>
      )}
    </>
  )
}

export function Review(props: Props) {
  const { report, focus, setFocus, edit } = props
  const [all, setAll] = useState(false)
  const [view, show] = useState('Bullets')
  const found = report.findings.find((f) => f.ref.entry === focus.entry && f.ref.index === focus.index)
  if (found)
    return <Workshop key={found.bullet + found.ref.entry + found.ref.index} {...props} finding={found} />
  const list = report.findings.filter((f) => all || f.issue !== 'Strong bullet')
  const total = report.findings.length
  return (
    <div className="tl-review">
      <div className="tl-grade">
        <Ring score={report.score} />
        <div>
          <h2>Resume score</h2>
          <p>
            {total
              ? total - report.count + ' of ' + total + ' bullets pass all checks'
              : 'Add your first bullet to begin'}
          </p>
        </div>
      </div>
      <div className="tl-switch" role="group" aria-label="Review tools">
        {['Bullets', 'Job match', 'Scorecard'].map((section) => (
          <button key={section} onClick={() => show(section)} aria-pressed={view === section}>
            {section}
          </button>
        ))}
      </div>
      {view === 'Job match' ? (
        <JobMatch {...props} />
      ) : view === 'Scorecard' ? (
        <Scorecard {...props} />
      ) : (
        <>
          <div className="tl-between">
            <h2>
              {all ? 'All bullets' : 'Suggestions'} ({list.length})
            </h2>
            {!!total && (
              <button className="tl-mini" onClick={() => setAll(!all)}>
                {all ? 'Suggestions only' : 'All bullets'}
              </button>
            )}
          </div>
          {list.map((f) => (
            <button
              className="tl-finding"
              key={f.ref.entry + '_' + f.ref.index}
              onClick={() => setFocus(f.ref)}
            >
              <span>
                {f.company}
                <b className="tl-mini-score">
                  {f.score}/100
                  <ChevronRight size={14} />
                </b>
              </span>
              <span>{f.bullet}</span>
              <strong>
                {f.issue === 'Strong bullet' ? <ShieldCheck size={15} /> : <Sparkles size={15} />}
                {f.issue}
              </strong>
            </button>
          ))}
          {!list.length &&
            (total ? (
              <p>All bullets passed these checks. Review each claim for accuracy.</p>
            ) : (
              <button className="tl-outline" onClick={() => edit({ section: 'experience' })}>
                Add work experience
              </button>
            ))}
        </>
      )}
    </div>
  )
}
