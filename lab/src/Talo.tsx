import { useEffect, useState, useRef, useMemo } from 'react'
import {
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Compass,
  CircleHelp,
  Search,
  Check,
  FileText,
  UserRound,
  Settings2,
} from 'lucide-react'
import { Landing, navLinks, type Identity } from './Landing'
import { Brand, CompanyLogo, CompanyMarks, uploadedMarks } from './Brand'
import {
  useWorkspace,
  today,
  newJob,
  type Application,
  type Snapshot,
  type StageCRM,
  type SaveMode,
} from './workspace'
import { CRM, JobModal } from './CRM'
import { Editor, type EditorAction } from './ResumeLab'
import { Shelf } from './Shelf'
import { Modal, Warning } from './Save'
import { Setup, freshProfile, fieldTemplate } from './Setup'
import { Dashboard, type Route } from './Dashboard'
import { sampleKey, startDemo } from './demoSpace'
import { Contacts, Calendar, ContactForm, PlanTask } from './Organizer'
import { type TaskItem, scheduled, initials, personName } from './pipeline'
import { exampleFor, type Template } from './model'

const path = (demo: boolean, page: Route) => '#/' + (demo ? 'demo/' : '') + page
const home = () => {
  window.location.hash = '/'
}
function route() {
  const [first, second] = window.location.hash.slice(2).split('/')
  const demo = first === 'demo',
    key = demo ? second : first
  return { demo, page: navLinks.find((t) => t[0] === key)?.[0] }
}
const local: Identity = { source: 'local', name: '', signedIn: false }
export function TaloApp({ identity = local }: { identity?: Identity }) {
  const [where, location] = useState<ReturnType<typeof route>>({ demo: false, page: undefined })
  const [error, fail] = useState('')
  const [chosen, chooseTemplate] = useState<Template>()
  useEffect(() => {
    const update = () => {
      const hash = route()
      const gated = identity.source !== 'local' && !identity.signedIn
      if (hash.demo) {
        try {
          startDemo()
        } catch {
          fail('Demo storage is blocked. Allow browser storage and try again.')
          home()
          return
        }
      }
      if (gated && !hash.demo && hash.page) {
        home()
        return
      }
      location(hash)
    }
    const dest = new URLSearchParams(window.location.search).get('welcome')
    if (identity.signedIn && dest)
      window.history.replaceState(
        null,
        '',
        path(false, dest === 'editor' || dest === 'applications' ? dest : 'dashboard'),
      )
    update()
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted && identity.signedIn) window.location.reload()
    }
    window.addEventListener('hashchange', update)
    window.addEventListener('pageshow', restored)
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('pageshow', restored)
    }
  }, [identity])
  const visit = (page: Route, demo = false) => {
    fail('')
    window.location.hash = path(demo, page)
  }
  if (!where.page)
    return (
      <div className="tl-root ta-shell">
        <Landing
          identity={identity}
          enter={(p) => visit(p)}
          preview={(p, template) => {
            chooseTemplate(template)
            visit(p, true)
          }}
          error={error}
        />
      </div>
    )
  const mode = where.demo ? 'demo' : identity.signedIn ? 'account' : 'device'
  return (
    <Member
      key={mode}
      chosen={where.demo ? chosen : undefined}
      mode={mode}
      page={where.page}
      identity={identity}
      go={(p) => visit(p, where.demo)}
    />
  )
}
type Props = {
  chosen?: Template
  mode: SaveMode
  page: Route
  go: (page: Route) => void
  identity: Identity
}
function Member({ mode, page, go, identity, chosen }: Props) {
  const demo = mode === 'demo'
  const key = demo
    ? sampleKey
    : identity.storageId
      ? 'talo:account:' + identity.storageId
      : 'talo:lab:demo:v1'
  const db = useWorkspace(mode, key)
  const [collapsed, shrink] = useState(false),
    [menu, show] = useState(false)
  const [editorActive, activate] = useState(page === 'editor')
  const [action, request] = useState<EditorAction>()
  const [selected, edit] = useState<TaskItem | null>(null)
  const [plan, arrange] = useState('')
  const [selection, filter] = useState<{ name: string; ids: string[] } | null>(null)
  const [message, tell] = useState(''),
    [confirmDone, complete] = useState<TaskItem>()
  const [searching, search] = useState(false),
    [q, query] = useState('')
  const [helper, help] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const tasks = scheduled(db.jobs, db.people)
  const due = tasks.filter((i) => i.data.due && i.data.due <= today()).length
  const profile = db.profile?.data || freshProfile(identity.name)
  const firstName = profile.name || 'My profile'
  const firstVisit = !db.profile && !db.jobs.length && !db.versions.length && !db.people.length
  const initialDoc = useMemo(
    () =>
      chosen ? exampleFor(chosen, 'student') : exampleFor(fieldTemplate(profile.field), profile.stage),
    [chosen, profile.field, profile.stage],
  )
  useEffect(() => {
    show(false)
    search(false)
    if (page === 'editor') activate(true)
    if (page !== 'applications') filter(null)
    if (root.current)
      root.current
        .querySelectorAll<HTMLElement>('.ta-portal>.ta-page,.ta-portal>.tc-main')
        .forEach((el) => {
          el.scrollTop = 0
        })
  }, [page])
  useEffect(() => {
    const onHash = () => {
      edit(null)
      arrange('')
      complete(undefined)
      help(false)
    }
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') show(false)
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        query('')
        search(true)
      }
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('keydown', keys)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('keydown', keys)
    }
  }, [])
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => tell(''), 4700)
      return () => clearTimeout(timer)
    }
  }, [message])
  function editor(intent?: EditorAction) {
    request(intent)
    activate(true)
    edit(null)
    go('editor')
  }
  function open(version: Snapshot) {
    editor({ kind: 'open', version })
  }
  function tailor(job: Application) {
    editor({ kind: 'target', job })
  }
  function select(i: TaskItem | null) {
    db.clear()
    edit(i)
  }
  function add(s: StageCRM = 'Saved') {
    select(newJob(s))
  }
  function visit(p: Route) {
    if (p === 'applications') filter(null)
    show(false)
    search(false)
    go(p)
  }
  function link(v: Snapshot) {
    select(newJob('Saved', v.id))
  }
  const close = () => edit(null)
  const job = selected?.kind === 'job' ? selected : null
  const actions = {
    go: visit,
    add,
    edit: select,
    done: complete,
    importResume: () => editor({ kind: 'import' }),
    choose: (items: Application[], label: string) => {
      filter({
        name: label + ' · ' + items.length + ' ' + (items.length === 1 ? 'role' : 'roles'),
        ids: items.map((i) => i.id),
      })
      go('applications')
    },
  }
  async function markDone(item: TaskItem) {
    const done = { due: '', next: '' }
    if (
      await db.save(
        item.kind === 'job'
          ? { ...item, data: { ...item.data, ...done } }
          : { ...item, data: { ...item.data, ...done } },
      )
    ) {
      complete(undefined)
      tell('Follow-up completed.')
    }
  }
  if (!db.ready)
    return (
      <div className="tl-root ta-center" role="status">
        <Brand />
        Opening workspace…
      </div>
    )
  if (firstVisit && !db.initialized)
    return (
      <div className="tl-root ta-shell">
        <div className="ta-setup">
          <div className="ta-setup-inner">
            <Brand />
            <div className="ta-block">
              <h1>Couldn’t open workspace</h1>
              <Warning db={db} />
              <button className="tl-soft" onClick={home}>
                Back to Talo
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  const term = q.trim().toLowerCase()
  const results = [
    ...db.jobs.map((x) => ({
      name: x.data.company,
      details: [x.data.role, x.data.contact, x.data.stage].filter(Boolean).join(' · '),
      logo: <CompanyLogo company={x.data.company} logo={x.data.logo} />,
      use: () => select(x),
    })),
    ...db.people.map((x) => ({
      name: x.data.name,
      details: x.data.company + ' · Contact',
      logo: <UserRound size={20} />,
      use: () => select(x),
    })),
    ...db.versions.map((x) => ({
      name: x.data.name,
      details: x.data.doc.style.template + ' · Resume',
      logo: <FileText size={20} />,
      use: () => open(x),
    })),
  ]
    .filter((v) => (v.name + ' ' + v.details).toLowerCase().includes(term))
    .slice(0, 12)
  return (
    <CompanyMarks.Provider value={uploadedMarks([...db.jobs, ...db.people])}>
      <div ref={root} className="tl-root ta-app" data-compact={collapsed} data-page={page}>
        <header className="ta-mobile-bar">
          <button
            onClick={() => show(!menu)}
            aria-label="Toggle workspace navigation"
            aria-expanded={menu}
          >
            <Menu size={23} />
          </button>
          <Brand />
          <button
            onClick={() => {
              query('')
              search(true)
            }}
            aria-label="Search workspace"
          >
            <Search size={21} />
          </button>
        </header>
        {menu && (
          <button className="ta-shade" aria-label="Close navigation" onClick={() => show(false)} />
        )}
        <aside className="ta-side" data-open={menu}>
          <div className="ta-lockup">
            <button aria-label="Talo home" onClick={home}>
              <Brand />
            </button>
            <button
              title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
              onClick={() => shrink(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
            <button className="ta-close-menu" aria-label="Close menu" onClick={() => show(false)}>
              <X size={18} />
            </button>
          </div>
          <button
            className="ta-quick"
            title="Search workspace"
            onClick={() => {
              show(false)
              query('')
              search(true)
            }}
          >
            <Search size={17} />
            <span>Search</span>
            <kbd>{/Mac|iP(hone|ad)/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
          </button>
          <nav aria-label="Workspace navigation">
            {navLinks.map(([id, label, Icon], index) => (
              <div key={id}>
                {index === 0 && <small>Workspace</small>}
                {index === 4 && <small>Resumes</small>}
                {index === 6 && <hr />}
                <button
                  title={label}
                  aria-label={label}
                  aria-current={page === id ? 'page' : undefined}
                  aria-pressed={page === id}
                  onClick={() => visit(id)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {id === 'calendar' && due > 0 && <i>{due}</i>}
                </button>
              </div>
            ))}
          </nav>
          <div className="ta-bottom">
            <button
              className="ta-helper"
              title="Workspace guide"
              onClick={() => {
                show(false)
                help(true)
              }}
            >
              <CircleHelp size={18} />
              <span>Quick guide</span>
            </button>
            <button title="Profile and settings" className="ta-who" onClick={() => visit('settings')}>
              <span>{initials(firstName)}</span>
              <div>
                {firstName}
                <small>
                  {demo ? 'Demo session' : mode === 'account' ? 'Private workspace' : 'On this device'}
                </small>
              </div>
              <Settings2 size={15} />
            </button>
          </div>
        </aside>
        <div className="ta-portal">
          {demo && (
            <div className="ta-demo">
              <Compass size={15} />
              Demo workspace<span> · Changes stay in this tab</span>
              <button onClick={home}>Exit demo</button>
            </div>
          )}
          {db.error && <Warning db={db} />}
          {page === 'dashboard' && (
            <Dashboard profile={profile} jobs={db.jobs} people={db.people} actions={actions} />
          )}
          {page === 'applications' && (
            <CRM
              db={db}
              edit={job}
              setEdit={select}
              notify={tell}
              open={open}
              selection={selection}
              clearSelection={() => filter(null)}
              tailor={tailor}
            />
          )}
          {page === 'contacts' && <Contacts db={db} edit={select} />}
          {page === 'calendar' && <Calendar db={db} edit={select} done={complete} create={arrange} />}
          {page === 'resumes' && <Shelf db={db} editor={editor} link={link} />}
          {page === 'settings' && (
            <Setup
              db={db}
              editing
              initial={profile}
              cancel={() => visit('dashboard')}
              finish={() => {
                visit('dashboard')
                tell('Settings saved.')
              }}
              logout={!demo ? identity.logout : undefined}
            />
          )}
          {(editorActive || page === 'editor') && (
            <div className="ta-editor" hidden={page !== 'editor'}>
              <Editor
                inside
                db={db}
                storageKey={key}
                workspaceMode={mode}
                initialDocument={initialDoc}
                action={action}
                library={() => visit('resumes')}
                track={link}
              />
            </div>
          )}
        </div>
        {selected?.kind === 'contact' && (
          <ContactForm
            key={selected.id}
            item={selected}
            db={db}
            notify={tell}
            close={close}
            link={(p) => {
              const item = newJob()
              select({
                ...item,
                data: {
                  ...item.data,
                  company: p.data.company,
                  logo: p.data.logo || '',
                  contact: p.data.name,
                  email: p.data.email,
                },
              })
            }}
          />
        )}
        {job && page !== 'applications' && (
          <JobModal
            key={job.id}
            db={db}
            item={job}
            close={close}
            open={open}
            tailor={tailor}
            saved={(s) => {
              close()
              tell(s)
            }}
          />
        )}
        {plan && <PlanTask day={plan} db={db} notify={tell} edit={select} close={() => arrange('')} />}
        {confirmDone && (
          <Modal title="Complete this follow-up?" close={() => complete(undefined)} locked={db.busy}>
            <div className="tl-window-body">
              <p>{confirmDone.data.next || personName(confirmDone) || confirmDone.data.role}</p>
              <p>This clears the next step and date. No messages will be sent.</p>
              <Warning db={db} />
              <div className="tl-cta">
                <button onClick={() => complete(undefined)}>Cancel</button>
                <button className="tl-primary" disabled={db.busy} onClick={() => markDone(confirmDone)}>
                  <Check size={16} />
                  Mark complete
                </button>
              </div>
            </div>
          </Modal>
        )}
        {searching && (
          <Modal title="Search workspace" wide close={() => search(false)}>
            <div className="tl-window-body ta-finder">
              <input
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && results.length) {
                    e.preventDefault()
                    search(false)
                    results[0].use()
                  }
                }}
                placeholder="Company, role, contact or resume"
                aria-label="Search everything"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
              {results.map((i, k) => (
                <button
                  key={k}
                  onClick={() => {
                    search(false)
                    i.use()
                  }}
                >
                  {i.logo}
                  <span>
                    <b>{i.name}</b>
                    <small>{i.details}</small>
                  </span>
                </button>
              ))}
              {!results.length && (
                <p>
                  {term
                    ? 'No matches. Try another company, role or name.'
                    : 'Your applications, contacts and saved resumes will appear here.'}
                </p>
              )}
            </div>
          </Modal>
        )}
        {helper && (
          <Modal title="Quick guide" close={() => help(false)}>
            <div className="tl-window-body ta-guide">
              <p>
                <b>Applications</b> · Save roles or record a submission. Enter a company for its logo or
                tap the logo to add your own. Paste a posting in Job description to open a targeted
                review.
              </p>
              <p>
                <b>Resume Lab</b> · Import your resume or edit an example. Save each tailored version and
                select Link to job in Saved resumes.
              </p>
              <p>
                <b>Follow-ups</b> · Set a next step and date on a role or contact. Mark it complete when
                you’ve followed up.
              </p>
              <p>
                <b>Overview</b> · Click a funnel count to see the matching roles. Use Settings to change
                your weekly goal or download applications.
              </p>
              <button className="tl-primary" onClick={() => help(false)}>
                Got it
              </button>
            </div>
          </Modal>
        )}
        {message && (
          <div className="tl-toast" role="status">
            {message}
            <button onClick={() => tell('')} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </CompanyMarks.Provider>
  )
}
