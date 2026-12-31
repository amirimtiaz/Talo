import { useState } from 'react'
import { ChevronRight, Sparkles, CalendarPlus, Copy, MessagesSquare, Mic, Clock3 } from 'lucide-react'
import { type Application, type Job, type Snapshot, today } from './records'
import { dayLabel } from './pipeline'
import { CompanyLogo } from './Brand'
import { plan, focusJobs, message, prep, calendarFile } from './planner'
export function Focus({ jobs, edit }: { jobs: Application[]; edit: (a: Application) => void }) {
  const active = focusJobs(jobs)
  return (
    <section className="tx-focus">
      <h2>
        <Sparkles size={19} />
        Next moves
      </h2>
      <p>
        Due tasks first, followed by offers and interviews. Open a role to prepare or schedule a
        follow-up.
      </p>
      {active.map((a) => {
        const j = a.data,
          row = plan(j)
        return (
          <button key={a.id} onClick={() => edit(a)}>
            <CompanyLogo company={j.company} logo={j.logo} />
            <span>
              <b>{j.company}</b>
              <small>{j.role}</small>
            </span>
            <span>
              <small>
                {j.stage}
                {!j.next ? ' · Suggested' : ''}
              </small>
              {row.task}
            </span>
            <span className="tx-date" data-late={!!j.due && j.due < today()}>
              {j.due ? dayLabel(j.due) : 'Plan step'}
              <ChevronRight size={16} />
            </span>
          </button>
        )
      })}
      {!active.length && <p>No active roles in this view.</p>}
    </section>
  )
}

export function Assistant({
  item,
  job,
  resume,
  sender,
  patch,
}: {
  item: Application
  job: Job
  resume?: Snapshot
  sender: string
  patch: (value: Partial<Job>) => void
}) {
  const [view, select] = useState<'prep' | 'message' | 'plan'>('plan')
  const [status, tell] = useState('')
  const { example, question } = prep(job, resume)
  const next = plan(job)
  const body = job.outreach ?? message(job, sender)
  const savedDate =
    item.rev &&
    job.due &&
    job.next &&
    job.next === item.data.next &&
    job.due === item.data.due &&
    job.company === item.data.company &&
    job.role === item.data.role
  if (!job.company.trim() || !job.role.trim() || job.stage === 'Closed') return null
  return (
    <section className="tx-coach">
      <div className="tx-tabs">
        {(
          [
            ['plan', 'Next step', Clock3],
            ['message', 'Message', MessagesSquare],
            ['prep', 'Interview', Mic],
          ] as const
        ).map(([key, name, Icon]) => (
          <button
            key={key}
            type="button"
            aria-pressed={view === key}
            onClick={() => {
              select(key)
              tell('')
            }}
          >
            <Icon size={15} />
            {name}
          </button>
        ))}
      </div>
      {view === 'plan' ? (
        <>
          <strong>{next.task}</strong>
          <div className="tx-row">
            <span>
              {job.due ? 'Scheduled for ' : 'Suggested for '}
              {dayLabel(next.date, true)}
            </span>
            {savedDate ? (
              <a
                download="Talo-follow-up.ics"
                href={'data:text/calendar;charset=utf-8,' + encodeURIComponent(calendarFile(item))}
              >
                <CalendarPlus size={15} />
                Add to calendar
              </a>
            ) : job.next && job.due ? (
              <small>Save to confirm</small>
            ) : (
              <button type="button" onClick={() => patch({ next: next.task, due: next.date })}>
                Use suggestion
              </button>
            )}
          </div>
        </>
      ) : view === 'message' ? (
        <>
          <label className="tl-field">
            Outreach draft
            <textarea
              rows={6}
              maxLength={4000}
              value={body}
              onChange={(e) => {
                patch({ outreach: e.target.value })
                tell('')
              }}
            />
          </label>
          <div className="tx-row">
            <button
              type="button"
              onClick={() => {
                patch({ outreach: message(job, sender) })
                tell('')
              }}
            >
              Regenerate
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(body)
                  tell('Copied')
                } catch {
                  tell('Select and copy the text above.')
                }
              }}
            >
              <Copy size={14} />
              Copy draft
            </button>
          </div>
          <small role="status">{status || 'Save to keep edits. Nothing is sent automatically.'}</small>
        </>
      ) : (
        <>
          <strong>{question}</strong>
          {example ? (
            <p>
              <b>From {example.company}</b> · {example.text}
            </p>
          ) : (
            <p>
              Pick a specific example. Explain your decision, your contribution and how you measured the
              result.
            </p>
          )}
          <label className="tl-field">
            Practice notes
            <textarea
              rows={3}
              placeholder="What changed because of your work?"
              maxLength={4000}
              value={job.prep || ''}
              onChange={(e) => patch({ prep: e.target.value })}
            />
          </label>
          <small>
            Ask the team at {job.company} what success in this role looks like after 90 days.
          </small>
        </>
      )}
    </section>
  )
}
