import { useState, useId, useEffect, useRef, type CSSProperties } from 'react'
import {
  Plus,
  ChevronDown,
  CalendarDays,
  CalendarCheck2,
  FileUp,
  Goal,
  ListChecks,
  Info,
  Check,
  BriefcaseBusiness,
  FilePenLine,
  X,
} from 'lucide-react'
import { today, type Application, type Person, type ProfileData, type StageCRM } from './records'
import {
  type TaskItem,
  dayLabel,
  actionText,
  scheduled,
  funnel,
  weekly,
  tracked,
  personName,
} from './pipeline'
import { CompanyLogo } from './Brand'

export type Route =
  'dashboard' | 'applications' | 'calendar' | 'contacts' | 'editor' | 'resumes' | 'settings'
export type DashboardActions = {
  go: (p: Route) => void
  choose: (items: Application[], name: string) => void
  add: (s?: StageCRM) => void
  edit: (i: TaskItem) => void
  done: (i: TaskItem) => void
  importResume: () => void
}
export const stageTone = (s: StageCRM) => 'ta-' + s.toLowerCase()
export function TaskRow({
  item,
  edit,
  done,
}: {
  item: TaskItem
  edit: (i: TaskItem) => void
  done: (i: TaskItem) => void
}) {
  const d = item.data.due
  return (
    <div className="ta-task">
      <button
        className="ta-check"
        aria-label={'Mark complete · ' + actionText(item)}
        onClick={() => done(item)}
      >
        <Check size={14} />
      </button>
      <button className="ta-task-body" onClick={() => edit(item)}>
        <b>{actionText(item)}</b>
        <span>
          {item.data.company || personName(item)}{' '}
          {d && (
            <small className={d < today() ? 'over' : d === today() ? 'now' : ''}>
              {d === today() ? 'Today' : d < today() ? 'Overdue · ' + dayLabel(d) : dayLabel(d)}
            </small>
          )}
        </span>
      </button>
    </div>
  )
}

const hues = ['#6552f6', '#4787fb', '#1bb8cc', '#15b48b']
type FunnelData = ReturnType<typeof funnel>
function Flow({
  groups,
  choose,
  edit,
}: {
  groups: FunnelData
  choose?: DashboardActions['choose']
  edit?: DashboardActions['edit']
}) {
  const [active, show] = useState<number | null>(null)
  const [pinned, pin] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const selected = active === null ? null : groups[active]
  const dismiss = () => {
    show(null)
    pin(false)
  }
  useEffect(() => {
    if (active === null) return
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) dismiss()
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (root.current?.querySelector('.tx-peek')?.contains(document.activeElement))
          root.current.querySelector<HTMLButtonElement>('.tx-hot [aria-expanded=true]')?.focus()
        dismiss()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [active])
  const id = useId().replace(/:/g, '')
  const heights = groups.map(({ total }) =>
    total ? Math.sqrt(total / Math.max(1, groups[0].total)) * 47 : 1.25,
  )
  return (
    <div
      className="ta-flow"
      ref={root}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse' && !pinned) show(null)
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) dismiss()
      }}
    >
      <div className="ta-flow-text">
        {groups.map((g, i) => (
          <button
            key={g.label}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse' && !pinned) show(i)
            }}
            onClick={() => {
              dismiss()
              choose?.(g.items, g.label)
            }}
            disabled={!g.total}
            style={{ '--hue': hues[i] } as CSSProperties}
          >
            <span>
              <i />
              {g.label}
            </span>
            <b>{g.total}</b>
          </button>
        ))}
      </div>
      {groups[0].total === 0 ? (
        <div className="ta-new-flow">
          <ListChecks size={21} />
          No roles added in this period. Track a role or change the date range.
        </div>
      ) : (
        <>
          <svg viewBox="0 0 672 106" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              {hues.map((color, i) => (
                <linearGradient key={color} id={id + 'f' + i}>
                  <stop stopColor={color} />
                  <stop offset="1" stopColor={hues[Math.min(i + 1, 3)]} />
                </linearGradient>
              ))}
              <linearGradient id={id + 'light'} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="white" stopOpacity=".27" />
                <stop offset=".5" stopColor="white" stopOpacity="0" />
                <stop offset="1" stopColor="white" stopOpacity=".14" />
              </linearGradient>
            </defs>
            {heights.map((h, i) => {
              const x = 168 * i,
                z = x + 165,
                a = 53 - h,
                b = 53 + h
              const v = heights[i + 1] ?? h * 0.83,
                c = 53 - v,
                d = 53 + v
              const path =
                'M' +
                x +
                ' ' +
                a +
                ' C' +
                (x + 83) +
                ' ' +
                a +
                ' ' +
                (z - 64) +
                ' ' +
                c +
                ' ' +
                z +
                ' ' +
                c +
                ' L' +
                z +
                ' ' +
                d +
                ' C' +
                (z - 64) +
                ' ' +
                d +
                ' ' +
                (x + 83) +
                ' ' +
                b +
                ' ' +
                x +
                ' ' +
                b +
                'Z'
              return (
                <g key={x}>
                  <path d={path} fill={groups[i].total ? 'url(#' + id + 'f' + i + ')' : '#e2e6ef'} />
                  <path d={path} fill={'url(#' + id + 'light)'} />
                  {[0.17, 0.34, 0.5, 0.66, 0.83].map((t) => (
                    <path
                      key={t}
                      d={
                        'M' +
                        x +
                        ' ' +
                        (a + (b - a) * t) +
                        ' C' +
                        (x + 83) +
                        ' ' +
                        (a + (b - a) * t) +
                        ' ' +
                        (z - 64) +
                        ' ' +
                        (c + (d - c) * t) +
                        ' ' +
                        z +
                        ' ' +
                        (c + (d - c) * t)
                      }
                      stroke="white"
                      strokeOpacity={0.19}
                      strokeWidth="1"
                      fill="none"
                    />
                  ))}
                </g>
              )
            })}
          </svg>
          {choose && (
            <div className="tx-hot">
              {groups.map((group, i) => (
                <button
                  key={group.label}
                  disabled={!group.total}
                  aria-label={'Preview ' + group.label + ' roles'}
                  aria-expanded={active === i}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && !pinned) show(i)
                  }}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(':focus-visible') && !pinned) show(i)
                  }}
                  onKeyDown={(e) => {
                    if (
                      (e.key === 'Tab' && !e.shiftKey && pinned && active === i) ||
                      e.key === 'ArrowDown'
                    ) {
                      e.preventDefault()
                      show(i)
                      pin(true)
                      requestAnimationFrame(() =>
                        root.current?.querySelector<HTMLButtonElement>('.tx-mini')?.focus(),
                      )
                    }
                  }}
                  onClick={() => {
                    if (active === i && pinned) dismiss()
                    else {
                      show(i)
                      pin(true)
                    }
                  }}
                />
              ))}
            </div>
          )}
          <div className="ta-flow-rates">
            {groups.map(({ label, ratio }, i) => (
              <span key={label}>
                {i === 0
                  ? 'Total roles'
                  : ratio === null
                    ? '—'
                    : ratio + '% of ' + ['', 'tracked', 'applied', 'interview+'][i]}
              </span>
            ))}
          </div>
          {choose && selected && selected.total > 0 && active !== null && (
            <section
              className="tx-peek"
              aria-label={selected.label + ' preview'}
              style={
                { '--tx-accent': hues[active], '--tx-x': active * 25 + 12.5 + '%' } as CSSProperties
              }
            >
              <div>
                <strong>
                  {selected.label} · {selected.total}
                </strong>
                <button aria-label="Close preview" onClick={dismiss}>
                  <X size={16} />
                </button>
              </div>
              {selected.items.slice(0, 4).map((job) => (
                <button
                  className="tx-mini"
                  key={job.id}
                  onClick={() => {
                    dismiss()
                    edit?.(job)
                  }}
                >
                  <CompanyLogo company={job.data.company} logo={job.data.logo} size={32} />
                  <span>
                    <b>{job.data.company}</b>
                    <small>{job.data.role}</small>
                  </span>
                  <span className={'ta-pill ' + stageTone(job.data.stage)}>{job.data.stage}</span>
                </button>
              ))}
              <button
                className="tx-all"
                onClick={() => {
                  dismiss()
                  choose(selected.items, selected.label)
                }}
              >
                View all {selected.total} {selected.total === 1 ? 'role' : 'roles'} →
              </button>
            </section>
          )}
        </>
      )}
    </div>
  )
}
export function WeeklyGoal({
  jobs,
  goal,
  go,
  choose,
}: {
  jobs: Application[]
  goal: number
  go?: DashboardActions['go']
  choose?: DashboardActions['choose']
}) {
  const id = useId().replace(/:/g, '')
  const week = weekly(jobs)
  const items = week.flatMap((v) => v.items),
    n = items.length
  const pct = Math.min(n / goal, 1)
  return (
    <section className="ta-block ta-week">
      <div className="ta-block-head">
        <h2>Weekly goal</h2>
        <button
          title="Change weekly goal"
          aria-label="Change weekly goal"
          className="ta-goal"
          onClick={() => go?.('settings')}
        >
          <Goal size={18} />
        </button>
      </div>
      <button
        className="ta-gauge"
        title={n ? 'View applications from this week' : 'Change weekly goal'}
        onClick={() => (n ? choose?.(items, 'Applied this week') : go?.('settings'))}
      >
        <svg viewBox="0 0 224 128" aria-hidden="true">
          <defs>
            <linearGradient id={id + 'arc'}>
              <stop stopColor="#7846ff" />
              <stop stopColor="#465bf6" offset=".44" />
              <stop stopColor="#33c3ee" offset="1" />
            </linearGradient>
          </defs>
          <path
            d="M16 112a96 96 0 0 1 192 0"
            stroke="#eeeff8"
            strokeWidth="16"
            strokeLinecap="round"
            fill="none"
          />
          {!!pct && (
            <path
              d="M16 112a96 96 0 0 1 192 0"
              stroke={'url(#' + id + 'arc)'}
              pathLength="100"
              strokeDasharray={pct * 100 + ' 100'}
              strokeWidth="16"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {Array.from({ length: 31 }, (_, i) => (
            <line
              key={i}
              x1={112}
              y1={32}
              x2={112}
              y2={i % 5 === 0 ? 40 : 36}
              stroke="#cdd2e5"
              strokeWidth="1.35"
              transform={'rotate(' + (i * 6 - 90) + ' 112 112)'}
            />
          ))}
        </svg>
        <span>
          <strong>{n}</strong> / {goal}
        </span>
        <small>applications</small>
      </button>
      <p>
        {n >= goal
          ? 'Weekly goal reached'
          : n === 0
            ? 'Your week starts on Monday'
            : goal - n + ' more to reach your goal'}
      </p>
    </section>
  )
}
export function Dashboard({
  profile,
  jobs,
  people,
  actions,
  inPreview = false,
}: {
  profile: ProfileData
  jobs: Application[]
  people: Person[]
  actions?: DashboardActions
  inPreview?: boolean
}) {
  const [days, range] = useState(30),
    [guide, explain] = useState(false)
  const groups = funnel(jobs, days)
  const tasks = scheduled(jobs, people)
  const first = profile.name.trim().split(/\s+/)[0]
  const now = today()
  const current = jobs.filter((a) => a.data.stage !== 'Closed')
  const recent = [...jobs].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 5)
  return (
    <div className="ta-page ta-dashboard">
      <div className="ta-head">
        <div>
          <h1>{first ? (jobs.length ? 'Welcome back, ' : 'Welcome, ') + first : 'Your job search'}</h1>
          <p>
            {!jobs.length
              ? 'Start with a role you’re interested in.'
              : current.length +
                ' active ' +
                (current.length === 1 ? 'role' : 'roles') +
                ' · ' +
                current.filter((j) => j.data.stage === 'Interview').length +
                ' in interview · ' +
                current.filter((j) => j.data.stage === 'Offer').length +
                ' at offer stage'}
          </p>
        </div>
        <button className="tl-primary" onClick={() => actions?.add('Applied')}>
          <Plus size={18} />
          Add application
        </button>
      </div>
      {!jobs.length && !inPreview && (
        <section className="ta-block ta-first">
          <div>
            <strong>{profile.target || 'Your search'}</strong>
            <p>Set up a resume or save a job to revisit later.</p>
          </div>
          <button className="tl-outline" onClick={() => actions?.add('Saved')}>
            <BriefcaseBusiness size={16} />
            Save a role
          </button>
          <button className="tl-outline" onClick={() => actions?.importResume()}>
            <FileUp size={16} />
            Import resume
          </button>
        </section>
      )}
      <div className="ta-grid">
        <section className="ta-block ta-funnel">
          <div className="ta-block-head">
            <h2>
              Application funnel{' '}
              <button
                title="About this funnel"
                aria-label="About this funnel"
                aria-expanded={guide}
                onClick={() => explain(!guide)}
              >
                <Info size={15} />
              </button>
            </h2>
            <label className="ta-range">
              <CalendarDays size={15} />
              <select
                aria-label="Funnel date range"
                value={days}
                onChange={(e) => range(Number(e.target.value))}
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="0">All time</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
          {guide && (
            <div className="ta-explanation">
              <button onClick={() => explain(false)} aria-label="Close explanation">
                <X size={15} />
              </button>
              Roles first tracked in this period, including closed roles. Each step counts everyone who
              reached it or went further. Select a count to see the roles. Older entries use their last
              edit until a tracking date is recorded.
            </div>
          )}
          <Flow key={days} groups={groups} choose={actions?.choose} edit={actions?.edit} />
        </section>
        <WeeklyGoal jobs={jobs} goal={profile.goal} go={actions?.go} choose={actions?.choose} />
        <section className="ta-block ta-recent">
          <div className="ta-block-head">
            <h2>Recent applications</h2>
            <button onClick={() => actions?.go('applications')}>View all</button>
          </div>
          {!jobs.length ? (
            <div className="ta-placeholder">
              <ListChecks />
              Your saved roles and applications will appear here.
            </div>
          ) : (
            <div>
              {recent.map((item) => (
                <button key={item.id} className="ta-record" onClick={() => actions?.edit(item)}>
                  <CompanyLogo company={item.data.company} logo={item.data.logo} />
                  <span>
                    <b>{item.data.company}</b>
                    <small>{item.data.role}</small>
                  </span>
                  <span className={'ta-pill ' + stageTone(item.data.stage)}>{item.data.stage}</span>
                  <time>{dayLabel(item.data.applied || tracked(item))}</time>
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="ta-block ta-upcoming">
          <div className="ta-block-head">
            <h2>Follow-ups</h2>
            <button onClick={() => actions?.go('calendar')}>View all</button>
          </div>
          {tasks.length ? (
            tasks
              .slice(0, 5)
              .map((item) => (
                <TaskRow
                  key={item.kind + item.id}
                  item={item}
                  edit={(v) => actions?.edit(v)}
                  done={(v) => actions?.done(v)}
                />
              ))
          ) : (
            <div className="ta-placeholder">
              <CalendarCheck2 />
              You’re caught up. Add a next step to any role or contact.
            </div>
          )}
        </section>
      </div>
      {!inPreview && (
        <div className="ta-callout">
          <FilePenLine size={22} />
          <div>
            <b>Tailor your resume</b>
            <p>Paste a job description in an application to review your resume for that role.</p>
          </div>
          <button className="tl-outline" onClick={() => actions?.go('editor')}>
            Open Resume Lab
          </button>
        </div>
      )}
    </div>
  )
}
