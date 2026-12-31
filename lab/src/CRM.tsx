import { useState, type FormEvent } from 'react'
import {
  Plus,
  Search,
  CalendarClock,
  LayoutGrid,
  List,
  ChevronDown,
  RefreshCcw,
  FileText,
  UserRound,
  BriefcaseBusiness,
  CalendarDays,
  Handshake,
  Archive,
  Trash2,
  Mail,
  Check,
  Globe,
  GripVertical,
  Bookmark,
} from 'lucide-react'
import {
  type Snapshot,
  type Application,
  type Job,
  type Workspace,
  type StageCRM,
  newJob,
  stagesCRM,
  webAddress,
  today,
  validJob,
} from './workspace'
import { CompanyInput, CompanyLogo } from './Brand'
import { Assistant, Focus } from './Focus'
import { Sparkles } from 'lucide-react'
import { atStage } from './pipeline'
import { outcomes } from './records'
import { Destination, Warning, Modal } from './Save'
const stageIcons = [Bookmark, BriefcaseBusiness, CalendarDays, Handshake, Archive]
const isDue = (j: Job) => Boolean(j.due && j.stage !== 'Closed' && j.due <= today())
function shortDate(iso: string) {
  const date = new Date(iso + 'T12:00:00')
  return iso === today()
    ? 'Today'
    : date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        ...(today().slice(0, 4) !== iso.slice(0, 4) ? { year: 'numeric' } : {}),
      })
}
type Props = {
  selection?: { name: string; ids: string[] } | null
  clearSelection?: () => void
  tailor?: (job: Application) => void
  db: Workspace
  edit: Application | null
  setEdit: (v: Application | null) => void
  notify: (s: string) => void
  open: (v: Snapshot) => void
}
export function CRM({ db, edit, setEdit, notify, open, selection, clearSelection, tailor }: Props) {
  const [q, query] = useState(''),
    [due, filter] = useState(false),
    [view, switchView] = useState(selection ? 'list' : 'board'),
    [drag, dragging] = useState('')
  const list = view === 'list'
  const [target, setTarget] = useState<StageCRM>()
  const visible = db.jobs.filter(
    ({ data: j, id }) =>
      (!selection || selection.ids.includes(id)) &&
      (!due || isDue(j)) &&
      [j.company, j.role, j.contact, j.email, j.location, j.notes, j.next, j.prep, j.outreach]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  )
  const count = db.jobs.filter((j) => isDue(j.data)).length
  function add(stage?: StageCRM) {
    db.clear()
    setEdit(newJob(stage))
  }
  async function move(item: Application, stage: StageCRM) {
    if (item.data.stage !== stage && (await db.save({ ...item, data: atStage(item, stage) })))
      notify(item.data.company + ' moved to ' + stage + '.')
  }
  const boardEmpty = !db.jobs.length && !db.busy && !db.error
  function card(item: Application) {
    const j = item.data
    const resume = db.versions.find((v) => v.id === j.resumeId)
    return (
      <article
        className="tc-card"
        key={item.id}
        data-dragging={item.id === drag}
        draggable={!list && !db.busy}
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = 'move'
          e.dataTransfer.setData('text/plain', item.id)
          dragging(item.id)
        }}
        onDragEnd={() => {
          dragging('')
          setTarget(undefined)
        }}
      >
        <button
          className="tc-card-open"
          aria-label={'Edit ' + j.company + ' · ' + j.role}
          onClick={() => {
            db.clear()
            setEdit(item)
          }}
        >
          <span className="tc-company">
            <CompanyLogo company={j.company} logo={j.logo} />
            <span>
              <b>{j.company}</b>
              {j.location && <small>{j.location}</small>}
            </span>
            {!list && <GripVertical size={16} />}
          </span>
          <strong>{j.role}</strong>
          <span className="tc-meta">
            {j.stage === 'Closed' && j.outcome && <span>{j.outcome}</span>}
            {j.contact && (
              <span>
                <UserRound size={14} />
                {j.contact}
              </span>
            )}
            {resume && (
              <span>
                <FileText size={14} />
                {resume.data.name}
              </span>
            )}
          </span>
          <span className="tc-next">
            {j.next && <span>{j.next}</span>}
            {j.due && j.stage !== 'Closed' && (
              <small data-due={isDue(j)}>
                <CalendarClock size={14} />
                {j.due < today() ? 'Overdue · ' : ''}
                {shortDate(j.due)}
              </small>
            )}
          </span>
        </button>
        <label className="tc-stage" data-stage={j.stage}>
          <select
            disabled={db.busy}
            aria-label={'Stage for ' + j.company + ' · ' + j.role}
            value={j.stage}
            onChange={(e) => move(item, e.target.value as StageCRM)}
          >
            {stagesCRM.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
      </article>
    )
  }
  return (
    <main className="tc-main">
      <div className="tc-wrap">
        <div className="tc-heading">
          <div>
            <div className="tc-kicker">
              <i />
              Career CRM
            </div>
            <h1>Applications</h1>
            <p>
              {boardEmpty
                ? 'Track roles, people and the resume you sent.'
                : db.jobs.filter((x) => x.data.stage !== 'Closed').length +
                  ' active · ' +
                  db.jobs.filter((x) => x.data.stage === 'Interview').length +
                  ' in interview · ' +
                  db.jobs.filter((x) => x.data.stage === 'Offer').length +
                  ' at offer stage'}
            </p>
          </div>
          <button className="tl-primary" onClick={() => add()}>
            <Plus size={18} />
            Add application
          </button>
        </div>
        <div className="tc-bar">
          <label className="tc-search">
            <Search size={17} />
            <input
              aria-label="Search applications"
              placeholder="Search roles, companies, contacts"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </label>
          <button className="tc-due" aria-pressed={due} onClick={() => filter(!due)}>
            <CalendarClock size={17} />
            Follow-ups due <b>{count}</b>
          </button>
          <div className="tc-view">
            <button aria-pressed={view === 'board'} onClick={() => switchView('board')}>
              <LayoutGrid size={15} />
              Board
            </button>
            <button aria-pressed={list} onClick={() => switchView('list')}>
              <List size={17} />
              List
            </button>
            <button aria-pressed={view === 'focus'} onClick={() => switchView('focus')}>
              <Sparkles size={15} />
              Focus
            </button>
          </div>
        </div>
        {selection && (
          <div className="ta-filter">
            {selection.name}
            <button onClick={clearSelection}>Show all applications</button>
          </div>
        )}
        <Warning db={db} />
        {db.busy && !db.jobs.length && <p role="status">Loading applications…</p>}
        {boardEmpty && (
          <div className="tc-intro">
            <div className="tc-art" aria-hidden="true">
              <span>
                <FileText size={25} />
              </span>
              <span>
                <BriefcaseBusiness size={28} />
              </span>
              <span>
                <Check size={25} />
              </span>
            </div>
            <div>
              <h2>Start with a role you’re interested in</h2>
              <p>
                Enter the company and role. You can add a recruiter, a follow-up date and a saved resume
                whenever you’re ready.
              </p>
            </div>
            <button className="tl-outline" onClick={() => add('Saved')}>
              <Bookmark size={16} />
              Save a role
            </button>
          </div>
        )}
        {!visible.length && (q || due) && (
          <div className="tc-nothing">
            {due && !count ? 'No follow-ups due.' : 'No matches for these filters.'}
            <button
              className="tl-soft"
              onClick={() => {
                filter(false)
                query('')
              }}
            >
              Show all
            </button>
          </div>
        )}
        {view === 'focus' ? (
          <Focus jobs={visible} edit={setEdit} />
        ) : list ? (
          <div className="tc-list">{visible.map(card)}</div>
        ) : (
          <div className="tc-board">
            {stagesCRM.map((s, i) => {
              const apps = visible.filter((r) => r.data.stage === s)
              const Icon = stageIcons[i]
              return (
                <section
                  key={s}
                  data-stage={s}
                  className="tc-column"
                  data-target={s === target}
                  aria-label={s + ' applications'}
                  onDragOver={(e) => {
                    if (drag) {
                      e.preventDefault()
                      setTarget(s)
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    dragging('')
                    setTarget(undefined)
                    const item = db.jobs.find((j) => j.id === drag)
                    if (item) void move(item, s)
                  }}
                >
                  <div className="tc-col-title">
                    <Icon size={17} />
                    <b>{s}</b>
                    <span>{apps.length}</span>
                    <button aria-label={'Add to ' + s} onClick={() => add(s)}>
                      <Plus size={17} />
                    </button>
                  </div>
                  {apps.map(card)}
                  {!apps.length && (
                    <button className="tc-add" onClick={() => add(s)}>
                      <Plus size={15} />
                      {s === 'Saved' ? 'Save role' : 'Add application'}
                    </button>
                  )}
                </section>
              )
            })}
          </div>
        )}
        <div className="tc-info">
          <span>
            {view !== 'board'
              ? 'Open a role to update its details.'
              : 'Drag cards between stages or select a stage on a card.'}
          </span>
          <Destination db={db} />
          <button className="tl-soft" disabled={db.busy} onClick={db.refresh}>
            <RefreshCcw size={14} />
            Refresh
          </button>
        </div>
      </div>
      {edit && (
        <JobModal
          key={edit.id}
          item={edit}
          db={db}
          close={() => setEdit(null)}
          saved={(s) => {
            setEdit(null)
            filter(false)
            query('')
            clearSelection?.()
            notify(s)
          }}
          open={open}
          tailor={tailor}
        />
      )}
    </main>
  )
}

export function JobModal({
  tailor,
  item,
  db,
  close,
  open,
  saved,
}: {
  item: Application
  tailor?: Props['tailor']
  db: Workspace
  close: () => void
  open: Props['open']
  saved: (s: string) => void
}) {
  const [j, change] = useState(() => (item.rev ? item.data : atStage(item, item.data.stage))),
    [err, invalid] = useState(''),
    [deleting, remove] = useState(false)
  const [attach, choose] = useState('')
  const [upload, setUpload] = useState(false)
  const current = db.versions.find((v) => v.id === j.resumeId)
  const set = (key: keyof Job, s: string) => {
    invalid('')
    change((v) => (key === 'stage' ? atStage({ ...item, data: v }, s as StageCRM) : { ...v, [key]: s }))
  }
  function field(key: keyof Job, label: string, placeholder: string, type = 'text', required = false) {
    return (
      <label className="tl-field">
        {label}
        <input
          type={type}
          required={required}
          value={j[key] ?? ''}
          onChange={(e) => set(key, e.target.value)}
          max={key === 'applied' ? today() : undefined}
          maxLength={key === 'url' ? 2048 : 300}
          placeholder={placeholder}
        />
      </label>
    )
  }
  const existing = db.jobs.find((a) => a.id === attach)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (db.busy || upload) return
    const data = existing
      ? { ...existing.data, resumeId: j.resumeId }
      : (Object.fromEntries(
          Object.entries(j).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]),
        ) as Job)
    if (data.applied && data.applied > today()) {
      invalid('Choose a submission date of today or earlier.')
      return
    }
    if (!validJob(data)) {
      invalid('Enter a company and role, and check any email or job link.')
      return
    }
    if (await db.save({ ...(existing || item), data }))
      saved(
        data.company +
          (existing
            ? ' linked to this resume.'
            : item.rev
              ? ' updated.'
              : ' added to ' + data.stage + '.'),
      )
  }
  const linkedFromVersion = !item.rev && !!item.data.resumeId
  return (
    <Modal
      title={
        item.rev ? 'Edit application' : linkedFromVersion ? 'Link resume to job' : 'Add application'
      }
      wide
      locked={db.busy}
      close={close}
    >
      <form className="tl-window-body tc-form" onSubmit={submit}>
        {linkedFromVersion && db.jobs.length > 0 && (
          <label className="tl-field">
            Application
            <span className="tl-select">
              <select value={attach} onChange={(e) => choose(e.target.value)}>
                <option value="">New application</option>
                {db.jobs.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.data.company} · {a.data.role}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </span>
          </label>
        )}
        {existing ? (
          <p>
            {existing.data.resumeId
              ? 'This replaces the resume link for this application. Both versions stay in Saved resumes.'
              : 'Attach a saved version to this application.'}
          </p>
        ) : (
          <>
            <div className="tc-grid">
              <CompanyInput
                onBusy={setUpload}
                company={j.company}
                logo={j.logo}
                change={(company, logo) => change((v) => ({ ...v, company, logo }))}
              />
              {field('role', 'Role', 'Position title', 'text', true)}
            </div>
            <div className="tc-grid">
              <label className="tl-field">
                Stage
                <span className="tl-select">
                  <select value={j.stage} onChange={(e) => set('stage', e.target.value)}>
                    {stagesCRM.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </span>
              </label>
              {field('location', 'Location', 'City or remote')}
            </div>
            <Assistant
              key={j.stage}
              job={j}
              item={item}
              resume={current}
              sender={db.profile?.data.name || ''}
              patch={(v) => change((old) => ({ ...old, ...v }))}
            />
            {j.stage !== 'Saved' && (
              <div className="tc-grid">
                {field('applied', 'Date applied', '', 'date')}
                {j.stage === 'Closed' && (
                  <label className="tl-field">
                    Outcome
                    <span className="tl-select">
                      <select value={j.outcome || ''} onChange={(e) => set('outcome', e.target.value)}>
                        <option value="">Unspecified</option>
                        {outcomes.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} />
                    </span>
                  </label>
                )}
              </div>
            )}
            {field('url', 'Job link', 'https://…')}
            {webAddress(j.url) && (
              <a className="tc-link" href={webAddress(j.url)} rel="noreferrer" target="_blank">
                <Globe size={14} />
                Open posting
              </a>
            )}
            {db.people.length > 0 && (
              <label className="tl-field">
                Use a saved contact
                <span className="tl-select">
                  <select
                    value=""
                    onChange={(e) => {
                      const p = db.people.find((v) => v.id === e.target.value)
                      if (p) change((v) => ({ ...v, contact: p.data.name, email: p.data.email }))
                    }}
                  >
                    <option value="">Select a contact to copy details</option>
                    {db.people.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.data.name} · {p.data.company}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </span>
              </label>
            )}
            <div className="tc-grid">
              {field('contact', 'Recruiter or contact', 'Full name')}
              {field('email', 'Contact email', 'name@company.com', 'email')}
            </div>
            {validJob({ ...j, company: 'c', role: 'r', url: '' }) && j.email && (
              <a className="tc-link" href={'mailto:' + j.email}>
                <Mail size={14} />
                Email contact
              </a>
            )}
            <div className="tc-grid">
              {field('next', 'Next step', 'e.g. Send a thank-you note')}
              {field('due', 'Follow-up date', '', 'date')}
            </div>
          </>
        )}
        <label className="tl-field">
          Saved resume
          <span className="tl-select">
            <select
              value={j.resumeId}
              onChange={(e) => set('resumeId', e.target.value)}
              required={!!existing}
            >
              <option value="">No version linked</option>
              {db.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.data.name} · {new Date(v.updated).toLocaleString()}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </span>
        </label>
        {current && item.rev > 0 && (
          <button
            type="button"
            className="tl-soft"
            disabled={JSON.stringify(j) !== JSON.stringify(item.data)}
            onClick={() => {
              close()
              open(current)
            }}
          >
            <FileText size={14} />
            Open linked resume
          </button>
        )}
        {!db.versions.length && <p>Save a version in Resume Lab to link it here later.</p>}
        {!existing && (
          <label className="tl-field">
            Notes
            <textarea
              value={j.notes}
              onChange={(e) => set('notes', e.target.value)}
              rows={3}
              maxLength={5000}
              placeholder="Interview details, qualifications or context…"
            />
          </label>
        )}
        {!existing && (
          <details className="ta-description" open={j.description ? true : undefined}>
            <summary>Job description</summary>
            <label className="tl-field">
              <textarea
                aria-label="Job description"
                rows={4}
                maxLength={12000}
                placeholder="Paste the posting to check your resume against the role."
                value={j.description || ''}
                onChange={(e) => set('description', e.target.value)}
              />
            </label>
            {tailor && (
              <button
                className="tl-soft"
                type="button"
                disabled={
                  upload ||
                  !j.description?.trim() ||
                  db.busy ||
                  !validJob(j) ||
                  !!(j.applied && j.applied > today())
                }
                onClick={async () => {
                  if (await db.save({ ...item, data: j })) {
                    close()
                    tailor({ ...item, data: j })
                  }
                }}
              >
                <FileText size={16} />
                Save & review resume for this role
              </button>
            )}
          </details>
        )}
        {err && (
          <div className="tl-alert" role="alert">
            {err}
          </div>
        )}
        <Warning db={db} />
        {deleting ? (
          <div className="tl-cta">
            <p>Delete this application?</p>
            <button type="button" onClick={() => remove(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="tl-danger"
              disabled={db.busy}
              onClick={async () => {
                if (await db.remove(item)) saved('Application deleted.')
              }}
            >
              Delete
            </button>
          </div>
        ) : (
          <div className="tl-cta">
            {item.rev ? (
              <button className="tl-danger" type="button" onClick={() => remove(true)}>
                <Trash2 size={15} />
                Delete
              </button>
            ) : (
              <button type="button" onClick={close}>
                Cancel
              </button>
            )}
            <button className="tl-primary" type="submit" disabled={db.busy || upload}>
              {existing ? 'Link version' : item.rev ? 'Save changes' : 'Save application'}
            </button>
          </div>
        )}
      </form>
    </Modal>
  )
}
