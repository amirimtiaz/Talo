import { useState, type FormEvent } from 'react'
import {
  Plus,
  Search,
  CalendarPlus,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Mail,
  Link,
  Trash2,
  UserRoundPlus,
  BriefcaseBusiness,
  UsersRound,
  Check,
} from 'lucide-react'
import { type Person, type Workspace, today, newPerson, webAddress, validateRecord } from './workspace'
import { Modal, Warning } from './Save'
import { CompanyLogo, CompanyInput } from './Brand'
import {
  shiftMonth,
  calendarGrid,
  dayLabel,
  personName,
  actionText,
  type TaskItem,
  scheduled,
} from './pipeline'
import { TaskRow } from './Dashboard'
type Controls = { db: Workspace; edit: (item: TaskItem) => void }
export function Contacts({ db, edit }: Controls) {
  const [query, setQuery] = useState('')
  const [source, select] = useState('All')
  const contacts: TaskItem[] = [
    ...db.people,
    ...db.jobs.filter((x) => x.data.contact.trim() || x.data.email.trim()),
  ]
  const results = contacts
    .filter(
      (x) =>
        (source === 'All' || (source === 'Network') === (x.kind === 'contact')) &&
        [personName(x), x.data.email, x.data.company, x.data.role]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => personName(a).localeCompare(personName(b)))
  return (
    <div className="ta-page">
      <div className="ta-head">
        <div>
          <h1>Contacts</h1>
          <p>People you’ve met and contacts on your applications.</p>
        </div>
        <button className="tl-primary" onClick={() => edit(newPerson())}>
          <UserRoundPlus size={17} />
          Add contact
        </button>
      </div>
      <div className="ta-tools">
        <label className="ta-search">
          <Search size={17} />
          <input
            aria-label="Search contacts"
            placeholder="Search people or companies"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="ta-toggle">
          {['All', 'Network', 'Applications'].map((x) => (
            <button key={x} aria-pressed={source === x} onClick={() => select(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>
      <section className="ta-block ta-persons">
        {results.map((i) => {
          const d = i.data
          return (
            <div key={i.kind + i.id} className="ta-person">
              <button onClick={() => edit(i)}>
                <CompanyLogo company={d.company || personName(i)} logo={i.data.logo} size={42} />
                <span>
                  <b>{personName(i) || d.email}</b>
                  <small>{d.company || 'Independent'}</small>
                </span>
                <span>
                  <b>{d.role || 'Contact'}</b>
                  <small>{i.kind === 'job' ? 'On application' : 'Network'}</small>
                </span>
                <span>
                  {d.due && (
                    <small>
                      {d.due < today() ? 'Overdue · ' : ''}
                      {dayLabel(d.due)}
                    </small>
                  )}
                  <span>{d.next || 'No next step'}</span>
                </span>
              </button>
              {d.email && (
                <a title={'Email ' + d.email} aria-label={'Email ' + d.email} href={'mailto:' + d.email}>
                  <Mail size={17} />
                </a>
              )}
              {i.kind === 'contact' && i.data.url && (
                <a
                  aria-label="Open profile"
                  href={webAddress(i.data.url)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Link size={17} />
                </a>
              )}
            </div>
          )
        })}
        {!results.length && (
          <div className="ta-placeholder">
            <UsersRound />
            {contacts.length
              ? 'No contacts match your filters.'
              : 'Add someone to your network or enter a contact on an application.'}
          </div>
        )}
      </section>
    </div>
  )
}
export function ContactForm({
  item,
  close,
  db,
  notify,
  link,
}: {
  item: Person
  close: () => void
  db: Workspace
  notify: (s: string) => void
  link: (p: Person) => void
}) {
  const [upload, busy] = useState(false),
    [d, set] = useState(item.data),
    [error, fail] = useState(''),
    [deleting, ask] = useState(false)
  const field = (k: keyof Person['data'], label: string, type = 'text') => (
    <label className="tl-field">
      {label}
      <input
        value={d[k]}
        required={k === 'name'}
        type={type}
        maxLength={k === 'url' ? 2048 : 300}
        onChange={(e) => set({ ...d, [k]: e.target.value })}
      />
    </label>
  )
  async function save(e: FormEvent) {
    e.preventDefault()
    if (upload) return
    const v = {
      ...item,
      data: {
        ...d,
        name: d.name.trim(),
        email: d.email.trim(),
        company: d.company.trim(),
        url: d.url.trim(),
      },
    }
    try {
      validateRecord(v)
    } catch {
      fail('Check the name, email and profile link.')
      return
    }
    if (await db.save(v)) {
      close()
      notify('Contact saved.')
    }
  }
  return (
    <Modal title={item.rev ? 'Edit contact' : 'Add contact'} wide close={close} locked={db.busy}>
      <form className="tl-window-body tc-form" onSubmit={save}>
        <div className="tc-grid">
          {field('name', 'Name')}
          <CompanyInput
            company={d.company}
            logo={d.logo}
            optional
            onBusy={busy}
            change={(company, logo) => set((v) => ({ ...v, company, logo }))}
          />
        </div>
        <div className="tc-grid">
          {field('role', 'Title')}
          {field('email', 'Email', 'email')}
        </div>
        {field('url', 'LinkedIn or website')}
        <div className="tc-grid">
          {field('next', 'Next step')}
          {field('due', 'Follow-up date', 'date')}
        </div>
        <label className="tl-field">
          Notes
          <textarea
            rows={3}
            maxLength={5000}
            value={d.notes}
            onChange={(e) => set({ ...d, notes: e.target.value })}
          />
        </label>
        {item.rev > 0 && (
          <button
            type="button"
            className="tl-soft"
            disabled={JSON.stringify(d) !== JSON.stringify(item.data)}
            onClick={() => {
              close()
              link(item)
            }}
          >
            <BriefcaseBusiness size={16} />
            Start an application with this contact
          </button>
        )}
        {error && <p role="alert">{error}</p>}
        <Warning db={db} />
        {deleting ? (
          <div className="tl-cta">
            <p>Delete this contact? Copies on jobs stay intact.</p>
            <button type="button" onClick={() => ask(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="tl-danger"
              disabled={db.busy}
              onClick={async () => {
                if (await db.remove(item)) {
                  close()
                  notify('Contact deleted.')
                }
              }}
            >
              Delete
            </button>
          </div>
        ) : (
          <div className="tl-cta">
            {item.rev > 0 ? (
              <button type="button" className="tl-danger" onClick={() => ask(true)}>
                <Trash2 size={16} />
                Delete
              </button>
            ) : (
              <button type="button" onClick={close}>
                Cancel
              </button>
            )}
            <button className="tl-primary" disabled={db.busy || upload}>
              Save contact
            </button>
          </div>
        )}
      </form>
    </Modal>
  )
}
export function Calendar({
  db,
  edit,
  done,
  create,
}: { done: (i: TaskItem) => void; create: (day: string) => void } & Controls) {
  const now = today()
  const [month, browse] = useState(now),
    [selected, show] = useState(''),
    [dueOnly, filter] = useState(false)
  const tasks = scheduled(db.jobs, db.people)
  const due = tasks.filter((i) => i.data.due && i.data.due <= now)
  const showAll = () => {
    filter(false)
    show('')
  }
  const visible = selected ? tasks.filter((i) => i.data.due === selected) : dueOnly ? due : tasks
  const step = (delta: number) => {
    browse(shiftMonth(month, delta))
    showAll()
  }
  return (
    <div className="ta-page">
      <div className="ta-head">
        <div>
          <h1>Follow-ups</h1>
          <p>
            {due.length ? due.length + ' due today or overdue' : 'You’re up to date'} · {tasks.length}{' '}
            open {tasks.length === 1 ? 'task' : 'tasks'}
          </p>
        </div>
        <button className="tl-primary" onClick={() => create(selected || now)}>
          <CalendarPlus size={17} />
          Schedule follow-up
        </button>
      </div>
      <div className="ta-agenda">
        <section className="ta-block ta-month">
          <div className="ta-block-head">
            <h2>
              {new Date(month + 'T12:00:00').toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <div>
              <button aria-label="Previous month" onClick={() => step(-1)}>
                <ChevronLeft size={17} />
              </button>
              <button
                onClick={() => {
                  browse(now)
                  show(now)
                  filter(false)
                }}
              >
                Today
              </button>
              <button aria-label="Next month" onClick={() => step(1)}>
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
          <div className="ta-days">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <b key={d}>{d}</b>
            ))}
            {calendarGrid(month).map((day) => {
              const count = tasks.filter((x) => x.data.due === day).length
              return (
                <button
                  key={day}
                  data-dim={month.slice(0, 7) !== day.slice(0, 7)}
                  data-current={day === now}
                  aria-pressed={selected === day}
                  aria-label={dayLabel(day, true) + ' · ' + count + (count === 1 ? ' task' : ' tasks')}
                  title={count + (count === 1 ? ' follow-up' : ' follow-ups')}
                  onClick={() => {
                    show(day === selected ? '' : day)
                    filter(false)
                  }}
                >
                  {Number(day.slice(-2))}
                  {!!count && <i data-over={day < now} />}
                </button>
              )
            })}
          </div>
          <div className="ta-month-foot">
            <span>
              <i />
              Scheduled
            </span>
            <span>
              <i data-over="true" />
              Overdue
            </span>
          </div>
        </section>
        <section className="ta-block ta-day-list">
          <div className="ta-block-head">
            <h2>{selected ? dayLabel(selected, true) : dueOnly ? 'Due now' : 'All tasks'}</h2>
            <div className="ta-toggle">
              <button aria-pressed={!selected && !dueOnly} onClick={showAll}>
                All
              </button>
              <button
                aria-pressed={dueOnly}
                onClick={() => {
                  filter(true)
                  show('')
                }}
              >
                Due {due.length}
              </button>
            </div>
          </div>
          {visible.map((i) => (
            <TaskRow key={i.kind + i.id} item={i} edit={edit} done={done} />
          ))}
          {!visible.length && (
            <div className="ta-placeholder">
              <CalendarX2 />
              {selected ? 'No follow-ups scheduled for this date.' : 'No open tasks here.'}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
export function PlanTask({
  db,
  day,
  close,
  notify,
  edit,
}: {
  db: Workspace
  day: string
  close: () => void
  notify: (s: string) => void
  edit: (i: Person) => void
}) {
  const items: TaskItem[] = [...db.jobs.filter((a) => a.data.stage !== 'Closed'), ...db.people]
  const [key, choose] = useState(''),
    [text, change] = useState(''),
    [date, when] = useState(day)
  const item = items.find((i) => i.kind + i.id === key)
  return (
    <Modal title="Schedule follow-up" close={close} locked={db.busy}>
      <form
        className="tl-window-body"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!item || !date || !text.trim()) return
          const next = { next: text.trim(), due: date }
          if (
            await db.save(
              item.kind === 'job'
                ? { ...item, data: { ...item.data, ...next } }
                : { ...item, data: { ...item.data, ...next } },
            )
          ) {
            close()
            notify('Scheduled for ' + dayLabel(date) + '.')
          }
        }}
      >
        <label className="tl-field">
          Role or contact
          <select required value={key} onChange={(e) => choose(e.target.value)}>
            <option value="">Choose a role or contact</option>
            {items.map((x) => (
              <option key={x.kind + x.id} value={x.kind + x.id}>
                {x.data.company ? x.data.company + ' · ' : ''}
                {x.kind === 'job' ? x.data.role : personName(x)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="tl-soft"
          onClick={() => {
            const p = newPerson()
            p.data.due = date
            p.data.next = text
            close()
            edit(p)
          }}
        >
          <Plus size={16} />
          Use a new contact
        </button>
        {item && (item.data.next || item.data.due) && (
          <p>
            Saving will replace “{actionText(item)}”
            {item.data.due ? ' on ' + dayLabel(item.data.due) : ''}.
          </p>
        )}
        <label className="tl-field">
          Next step
          <input value={text} onChange={(e) => change(e.target.value)} required maxLength={300} />
        </label>
        <label className="tl-field">
          Date
          <input type="date" value={date} onChange={(e) => when(e.target.value)} required />
        </label>
        <p>Follow-ups appear in your dashboard and calendar. Talo won’t send a message.</p>
        <Warning db={db} />
        <button disabled={!item || !text.trim() || !date || db.busy} className="tl-primary">
          <Check size={16} />
          Save follow-up
        </button>
      </form>
    </Modal>
  )
}
