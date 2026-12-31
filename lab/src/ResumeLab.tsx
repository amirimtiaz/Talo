import { useEffect, useMemo, useRef, useState } from 'react'
import {
  FilePenLine,
  Save,
  FolderOpen,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  FileDown,
  FilePlus2,
  FileText,
  FileUp,
  Maximize2,
  Minimize2,
  Minus,
  PanelsTopLeft,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Scan,
  ScanSearch,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react'
import {
  blank,
  changeStyle,
  exampleFor,
  examplesByStage,
  changeStage,
  stageOf,
  ordered,
  readResume,
  restoreDraft,
  sample,
  type Locator,
  type Resume,
} from './model'
import { typeset, fitOnePage } from './layout'
import {
  useWorkspace,
  newJob,
  type Application,
  type Snapshot,
  type SaveMode,
  type Workspace,
} from './workspace'
import { Delivery, SaveWindow, Versions, backupFile, pdfFile, type Output } from './Save'
import { CRM } from './CRM'
import { installFonts } from './fonts'
import { analyze, type ReviewBullet } from './feedback'
import { Content, type Update } from './Content'
import { Review, Ring } from './Review'
import { Design } from './Design'
import { ImportDialog } from './ImportDialog'
import { LineTools, SectionGrip } from './LineTools'
import { Quiz } from './TemplateQuiz'
import { Recruiter } from './RecruiterPanel'
import { Paper } from './Paper'

export type ResumeLabProps = {
  workspaceMode?: SaveMode
  initialDocument?: Resume
  storageKey?: string
  onChange?: (value: Resume) => void
  reviewBullet?: ReviewBullet
  className?: string
}
const tabs = [
  ['Content', FilePenLine],
  ['Design', PanelsTopLeft],
  ['AI Review', Sparkles],
  ['ATS', ScanSearch],
] as const
type Tab = (typeof tabs)[number][0]
const none = { section: '' }
// Curves live outside the document surface, so they can never enter an export.
const CanvasLight = () => (
  <div className="tl-light" aria-hidden="true">
    <svg viewBox="0 0 980 850" preserveAspectRatio="none">
      {Array.from({ length: 18 }, (_, i) => (
        <path
          key={i}
          d={
            'M ' +
            (710 + i * 21) +
            ' -10 C 980 ' +
            (40 + i * 4) +
            ' ' +
            (700 + i * 16) +
            ' 254 1010 ' +
            (272 + i * 16)
          }
        />
      ))}
      {Array.from({ length: 20 }, (_, i) => (
        <path
          key={i}
          d={
            'M -20 ' +
            (390 + i * 11) +
            ' C ' +
            (280 - i * 5) +
            ' 610 ' +
            (-120 + i * 14) +
            ' 732 ' +
            (130 + i * 18) +
            ' 865'
          }
        />
      ))}
    </svg>
  </div>
)
function Logo() {
  return (
    <div className="tl-logo" aria-label="Talo">
      <i className="tl-mark" aria-hidden="true" />
      <span>talo</span>
    </div>
  )
}
export type EditorAction =
  | { kind: 'open'; version: Snapshot }
  | { kind: 'import' | 'quiz' | 'blank' | 'review' }
  | { kind: 'target'; job: Application }
export function ResumeLab(props: ResumeLabProps) {
  const db = useWorkspace(props.workspaceMode ?? 'device', props.storageKey ?? 'talo-lab')
  return <Editor {...props} db={db} />
}
export function Editor({
  db,
  inside,
  action,
  library,
  track,
  initialDocument,
  workspaceMode = 'device',
  storageKey,
  onChange,
  reviewBullet,
  className,
}: ResumeLabProps & {
  db: Workspace
  inside?: boolean
  action?: EditorAction
  library?: () => void
  track?: (v: Snapshot) => void
}) {
  const [doc, setDoc] = useState(() => restoreDraft(readResume(initialDocument ?? sample)))
  const [role, jobTitle] = useState('')
  const draftStore = () => (workspaceMode === 'demo' ? sessionStorage : localStorage)
  const consumed = useRef<EditorAction>(undefined)
  const [crm, setCrm] = useState(false)
  const [job, setJob] = useState<Application | null>(null)
  const [popup, pop] = useState<'save' | 'saved' | ''>('')
  const [output, deliver] = useState<Output>()
  function showLibrary() {
    setMenu(false)
    if (library) {
      library()
      return
    }
    pop('saved')
    void db.refresh()
  }
  function showSave() {
    setMenu(false)
    db.clear()
    pop('save')
  }
  function openVersion(v: Snapshot) {
    pop('')
    replace(readResume(v.data.doc), 'Open “' + v.data.name + '”')
  }
  function switchScreen(next: boolean) {
    setCrm(next)
    setWide(false)
    setMenu(false)
    if (next) void db.refresh()
  }
  function present(f: Output) {
    setMenu(false)
    pop('')
    deliver(f)
  }
  const stage = stageOf(doc)
  const [mounted, ready] = useState(false),
    [loaded, fontsReady] = useState(false)
  const preventOverwrite = useRef(false)
  const [persisted, persist] = useState(false)
  const [tab, setTab] = useState<Tab>('Design')
  const [focus, setFocus] = useState<Locator>(none)
  const [menu, setMenu] = useState(false),
    [rename, setRename] = useState(false),
    [busy, setBusy] = useState(false)
  const [notice, tell] = useState(''),
    [wide, setWide] = useState(false),
    [mobile, setMobile] = useState(false)
  const [quiz, setQuiz] = useState(false)
  const [importing, setImporting] = useState(false)
  function openImport() {
    setMenu(false)
    setImporting(true)
  }
  const [pending, requestReplacement] = useState<{ next: Resume; what: string; role?: string } | null>(
    null,
  )
  const [zoom, scale] = useState<number | null>(null),
    [view, size] = useState(850)
  const input = useRef<HTMLInputElement>(null),
    fileMenu = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLDivElement>(null)
  const undo = useRef<Resume[]>([]),
    redo = useRef<Resume[]>([]),
    last = useRef({ key: '', t: 0 })
  const history = useRef(doc)
  const notify = useRef(onChange)
  notify.current = onChange
  useEffect(() => {
    let active = true
    installFonts()
      .then(() => {
        if (active) fontsReady(true)
      })
      .catch(() => tell('Fonts could not be loaded. Refresh the editor to retry.'))
    if (storageKey) {
      try {
        const saved = draftStore().getItem(storageKey)
        if (saved) {
          const next = restoreDraft(readResume(JSON.parse(saved)))
          history.current = next
          setDoc(next)
        }
      } catch {
        preventOverwrite.current = true
        tell('Could not restore this draft. Download a JSON backup to keep this session.')
      }
    }
    ready(true)
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (!mounted) return
    if (storageKey && !preventOverwrite.current)
      try {
        const serialized = JSON.stringify(doc)
        draftStore().setItem(storageKey, serialized)
        if (draftStore().getItem(storageKey) !== serialized) throw Error()
        persist(true)
      } catch {
        persist(false)
        tell('Local autosave is unavailable. Use Save or download a backup before leaving.')
      }
    notify.current?.(structuredClone(doc))
  }, [mounted, doc, storageKey])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => tell(''), 5800)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!fileMenu.current?.contains(e.target as Node)) setMenu(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  function apply(next: Resume, group = '') {
    const ts = Date.now()
    if (!group || last.current.key !== group || ts - last.current.t > 700)
      undo.current = [...undo.current.slice(-59), history.current]
    last.current = { key: group, t: ts }
    redo.current = []
    history.current = next
    setDoc(next)
  }
  const update: Update = (change, group) => {
    const next = structuredClone(history.current)
    change(next)
    if (
      next.sections.reduce((n, s) => n + s.items.reduce((k, e) => k + 1 + e.bullets.length, 0), 0) > 500
    ) {
      tell('This file is at its entry limit.')
      return
    }
    apply(ordered(next), group)
  }
  function travel(back: boolean) {
    const from = back ? undo : redo,
      to = back ? redo : undo,
      next = from.current.pop()
    if (!next) return
    last.current.key = ''
    to.current.push(history.current)
    history.current = next
    setDoc(next)
    setFocus(none)
  }
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestReplacement(null)
        setMenu(false)
        setWide(false)
        setRename(false)
      }
      if (root?.querySelector('dialog') || (!e.ctrlKey && !e.metaKey)) return
      if (root?.classList.contains('tl-crm-mode')) return
      if (e.key.toLowerCase() === 's') {
        e.preventDefault()
        showSave()
        return
      }
      if ((e.target as HTMLElement).matches('input,textarea,select,[contenteditable]')) return
      const k = e.key.toLowerCase()
      if (k === 'z' || k === 'y') {
        e.preventDefault()
        travel(k === 'z' && !e.shiftKey)
      }
    }
    const root = canvas.current?.closest('.tl-root')
    if (!root) return
    const listener = (e: Event) => keys(e as KeyboardEvent)
    root.addEventListener('keydown', listener)
    return () => root.removeEventListener('keydown', listener)
  }, [])
  useEffect(() => {
    const el = canvas.current!
    const observe = new ResizeObserver(() => {
      if (el.clientWidth) size(el.clientWidth)
    })
    observe.observe(el)
    return () => observe.disconnect()
  }, [])
  const layout = useMemo(() => typeset(doc), [doc])
  const n = layout.pages.length
  const report = useMemo(() => analyze(doc, n), [doc, n])
  const auto = Math.min(1, Math.max(0.15, (view - (view < 500 ? 26 : view < 650 ? 44 : 86)) / 816))
  const ratio = zoom ?? auto
  function navigate(where: Tab, at: Locator = none) {
    setFocus(at)
    setTab(where)
    setMobile(false)
    setWide(false)
    if (panel.current) panel.current.scrollTop = 0
  }
  const edit = (loc: Locator) => navigate('Content', loc)
  function replace(next: Resume, what: string) {
    setMenu(false)
    requestReplacement({ next, what })
  }
  useEffect(() => {
    if (!mounted || !action || consumed.current === action) return
    consumed.current = action
    setMenu(false)
    setWide(false)
    setMobile(false)
    if (action.kind === 'import') openImport()
    if (action.kind === 'quiz') setQuiz(true)
    if (action.kind === 'open') openVersion(action.version)
    if (action.kind === 'review') navigate('AI Review')
    if (action.kind === 'blank') replace(blank(doc.style.template, stage), 'New resume')
    if (action.kind === 'target') {
      const j = action.job.data
      const original = db.versions.find((v) => v.id === j.resumeId)?.data.doc || history.current
      const next = {
        ...readResume(original),
        target: j.description || '',
        title: (j.company + ' · ' + j.role).slice(0, 100),
      }
      requestReplacement({ next, what: 'Review for ' + j.company, role: j.role })
    }
  }, [action, mounted])
  function loadPending() {
    if (!pending) return
    const { next, what } = pending
    requestReplacement(null)
    preventOverwrite.current = false
    setCrm(false)
    apply(next)
    scale(null)
    jobTitle(pending.role || '')
    navigate(pending.role ? 'ATS' : next.person.name ? 'Design' : 'Content', { section: 'person' })
    if (canvas.current) canvas.current.scrollTop = 0
    tell(what === 'New resume' ? 'Blank resume created.' : next.title + ' loaded.')
  }
  async function read(file: File) {
    try {
      if (file.size > 3000000) throw Error()
      const next = restoreDraft(readResume(JSON.parse(await file.text())))
      replace(next, 'Open “' + next.title + '”')
    } catch {
      tell('Choose a valid Talo JSON backup under 3 MB. Your current draft was kept.')
    }
  }
  async function pdf() {
    if (!layout.pages[0].length) {
      tell('Add your name or some content before exporting.')
      edit({ section: 'person' })
      return
    }
    setBusy(true)
    try {
      present(await pdfFile(doc))
    } catch (e) {
      tell(
        layout.missing.length
          ? (e as Error).message
          : 'Could not export. Check your text and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  const name = doc.title.trim() || 'Untitled resume'
  return (
    <div
      className={[
        'tl-root',
        'tl-workspace',
        crm ? 'tl-crm-mode' : '',
        wide ? 'tl-wide' : '',
        mobile ? 'tl-show-resume' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <header className="tl-header">
        {inside ? (
          <button type="button" className="ta-editor-name" onClick={showLibrary}>
            <FolderOpen size={17} />
            Saved resumes
          </button>
        ) : (
          <div className="tl-brandline">
            <Logo />
            <span className="tl-divider" />
            <nav className="tl-space-nav" aria-label="Talo workspace">
              <button aria-pressed={!crm} onClick={() => switchScreen(false)}>
                <FilePenLine size={16} />
                Resume Lab
              </button>
              <button aria-pressed={crm} onClick={() => switchScreen(true)}>
                <BriefcaseBusiness size={16} />
                CRM
              </button>
              <button onClick={showLibrary} aria-label="Saved resumes" title="Saved resumes">
                <FolderOpen size={16} />
                Saved
              </button>
            </nav>
          </div>
        )}
        {!crm && (
          <>
            <div className="tl-file" ref={fileMenu}>
              {rename ? (
                <input
                  className="tl-titleinput"
                  aria-label="Resume title"
                  autoFocus
                  onFocus={(e) => e.target.select()}
                  defaultValue={name}
                  maxLength={85}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                    if (e.key === 'Escape') {
                      e.stopPropagation()
                      setRename(false)
                    }
                  }}
                  onBlur={(e) => {
                    const val = e.currentTarget.value.trim()
                    if (val && val !== name) update((d) => (d.title = val))
                    setRename(false)
                  }}
                />
              ) : (
                <button
                  className="tl-title"
                  title="Resume file menu"
                  aria-expanded={menu}
                  onClick={() => setMenu(!menu)}
                >
                  <FileText size={17} />
                  <span>{name}</span>
                  <ChevronDown size={15} />
                </button>
              )}
              {menu && (
                <div className="tl-menu">
                  <button onClick={showSave}>
                    <Save />
                    Save version
                  </button>
                  <button onClick={showLibrary}>
                    <FolderOpen />
                    Saved resumes
                  </button>
                  <button
                    onClick={() => {
                      setMenu(false)
                      setRename(true)
                    }}
                  >
                    <Pencil />
                    Rename
                  </button>
                  <button
                    onClick={() =>
                      replace({ ...blank(doc.style.template, stage), style: doc.style }, 'New resume')
                    }
                  >
                    <FilePlus2 />
                    New resume
                  </button>
                  <button onClick={openImport}>
                    <FileUp />
                    Import your resume
                  </button>
                  <button
                    onClick={() => {
                      setMenu(false)
                      input.current?.click()
                    }}
                  >
                    <FileUp />
                    Open Talo JSON
                  </button>
                  <button
                    onClick={() => {
                      setMenu(false)
                      present(backupFile(doc))
                    }}
                  >
                    <FileDown />
                    Save JSON backup
                  </button>
                  <button
                    onClick={() =>
                      replace(
                        exampleFor(doc.style.template, stage),
                        'Load ' + examplesByStage[stage][doc.style.template].person.name + '’s example',
                      )
                    }
                  >
                    <RotateCcw />
                    Load {doc.style.template} example
                  </button>
                </div>
              )}
              <input
                hidden
                ref={input}
                type="file"
                accept=".json,application/json"
                aria-label="Open Talo file"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void read(f)
                  e.target.value = ''
                }}
              />
            </div>
            <div className="tl-tools">
              {storageKey && (
                <span
                  className="tl-status"
                  title={
                    workspaceMode === 'demo'
                      ? 'Temporary demo draft'
                      : persisted
                        ? 'Saved in this browser on this device'
                        : 'Session only'
                  }
                >
                  {persisted ? (
                    <>
                      <Check size={14} strokeWidth={2.5} />
                      {workspaceMode === 'demo' ? 'Demo draft' : 'Draft on device'}
                    </>
                  ) : (
                    'Session only'
                  )}
                </span>
              )}
              <div className="tl-history">
                <button
                  title="Undo"
                  aria-label="Undo"
                  disabled={!undo.current.length}
                  onClick={() => travel(true)}
                >
                  <Undo2 />
                </button>
                <button
                  title="Redo"
                  aria-label="Redo"
                  disabled={!redo.current.length}
                  onClick={() => travel(false)}
                >
                  <Redo2 />
                </button>
              </div>
              <button className="tl-outline tl-save" onClick={showSave} title="Save an editable version">
                <Save size={16} />
                Save
              </button>
              <button
                className="tl-primary tl-export"
                aria-label="Export PDF"
                disabled={busy}
                onClick={pdf}
              >
                <Download size={17} />
                <span>{busy ? 'Exporting…' : 'Export PDF'}</span>
              </button>
            </div>
          </>
        )}
      </header>
      {crm && <CRM db={db} edit={job} setEdit={setJob} notify={tell} open={openVersion} />}
      <div className="tl-phone">
        <button
          aria-pressed={!mobile}
          onClick={() => {
            setMobile(false)
            setWide(false)
          }}
        >
          Editor
        </button>
        <button aria-pressed={mobile} onClick={() => setMobile(true)}>
          Resume · {n} {n === 1 ? 'page' : 'pages'}
        </button>
      </div>
      <div className="tl-main">
        <aside className="tl-panel">
          <nav className="tl-tabs" aria-label="Resume editor">
            {tabs.map(([label, Icon]) => (
              <button
                key={label}
                title={label === 'ATS' ? 'Recruiter Analysis / ATS' : label}
                aria-label={label === 'ATS' ? 'Recruiter Analysis / ATS' : label}
                aria-pressed={tab === label}
                onClick={() => navigate(label)}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </nav>
          {tab === 'Content' && (
            <LineTools doc={doc} layout={layout} update={update} focus={focus} select={setFocus} />
          )}
          <div className="tl-inside" ref={panel}>
            {tab === 'Design' && (
              <Design
                onBlank={() => replace({ ...blank('Custom', stage), style: doc.style }, 'Start blank')}
                onQuiz={() => setQuiz(true)}
                onExample={() => replace(exampleFor('Custom', stage), 'Load Custom example')}
                doc={doc}
                importFile={openImport}
                setStage={(value) => {
                  if (canvas.current) canvas.current.scrollTop = 0
                  apply(changeStage(history.current, value))
                  setFocus(none)
                }}
                setStyle={(fields) => {
                  if (fields.template && fields.template !== doc.style.template && canvas.current)
                    canvas.current.scrollTop = 0
                  apply(
                    changeStyle(history.current, fields),
                    Object.keys(fields).length === 1 ? Object.keys(fields)[0] : '',
                  )
                }}
              />
            )}
            {tab === 'Content' && (
              <Content
                doc={doc}
                update={update}
                focus={focus}
                setFocus={setFocus}
                importFile={openImport}
                review={(l) => navigate('AI Review', l)}
              />
            )}
            <div hidden={tab !== 'ATS'}>
              <Recruiter
                key={role + doc.title}
                initialTitle={role}
                doc={doc}
                layout={layout}
                edit={edit}
                update={update}
              />
            </div>
            {tab === 'AI Review' && (
              <Review
                doc={doc}
                update={update}
                provider={reviewBullet}
                design={() => navigate('Design')}
                report={report}
                focus={focus}
                setFocus={(l) => navigate('AI Review', l)}
                edit={edit}
              />
            )}
          </div>
          {tab !== 'AI Review' && tab !== 'ATS' && (
            <button className="tl-score" onClick={() => navigate('AI Review')}>
              <Ring score={report.score} />
              <span>
                <b>Resume score</b>
                <span>
                  {report.count
                    ? report.count + ' suggestion' + (report.count === 1 ? '' : 's') + ' to review'
                    : 'View writing feedback'}
                </span>
              </span>
              <ChevronRight size={17} />
            </button>
          )}
        </aside>
        <main className="tl-stage">
          <CanvasLight />
          <div className="tl-toolbar">
            <span className="tl-pagesize">
              US Letter · {n} {n === 1 ? 'page' : 'pages'}
            </span>
            <div className="tl-zoom">
              {n > 1 && (
                <button
                  className="tl-fit"
                  onClick={() => {
                    const style = fitOnePage(doc)
                    if (style) update((d) => (d.style = style))
                    else
                      tell(
                        'There’s too much text to fit comfortably. Shorten a bullet or keep multiple pages.',
                      )
                  }}
                >
                  Fit one page
                </button>
              )}
              <button
                aria-label="Zoom out"
                disabled={ratio <= 0.25}
                onClick={() => scale(Math.max(0.25, ratio - 0.1))}
              >
                <Minus />
              </button>
              <button className="tl-percent" onClick={() => scale(1)} title="Actual size">
                {Math.round(ratio * 100)}%
              </button>
              <button
                aria-label="Zoom in"
                disabled={ratio >= 1.6}
                onClick={() => scale(Math.min(1.6, ratio + 0.1))}
              >
                <Plus />
              </button>
              <span />
              <button title="Fit to width" aria-label="Fit to width" onClick={() => scale(null)}>
                <Scan />
              </button>
              <button
                title={wide ? 'Show editor' : 'Hide editor'}
                aria-label={wide ? 'Show editor' : 'Hide editor'}
                onClick={() => {
                  setWide(!wide)
                  scale(null)
                }}
              >
                {wide ? <Minimize2 /> : <Maximize2 />}
              </button>
            </div>
          </div>
          {layout.missing.length > 0 && (
            <div role="alert" className="tl-warning">
              This font can’t display {layout.missing.slice(0, 8).join(' ')}. Change the text or font
              before export.
            </div>
          )}
          <div className="tl-canvas" ref={canvas}>
            <div className="tl-pages">
              {loaded &&
                layout.pages.map((lines, idx) => (
                  <div
                    key={doc.style.template + idx}
                    className="tl-sheet"
                    style={{ width: 816 * ratio }}
                  >
                    <Paper lines={lines} jump={edit} selected={tab === 'Content' ? focus : undefined} />
                    {lines.map((row, i) => {
                      if (
                        row.ref.part !== 'heading' ||
                        (i && lines[i - 1].ref.section === row.ref.section)
                      )
                        return null
                      const s = doc.sections.find((s) => s.id === row.ref.section)
                      return s ? (
                        <SectionGrip
                          key={s.id}
                          s={s}
                          doc={doc}
                          update={update}
                          sheet
                          top={((row.y - row.advance * 0.27) / 792) * 100}
                        />
                      ) : null
                    })}
                    {!lines.length && (
                      <button className="tl-empty" onClick={() => edit({ section: 'person' })}>
                        <Plus size={17} />
                        Add your details
                      </button>
                    )}
                  </div>
                ))}
              {!loaded && <div className="tl-loading">Loading fonts…</div>}
            </div>
          </div>
        </main>
      </div>
      {popup === 'save' && (
        <SaveWindow
          db={db}
          doc={doc}
          close={() => pop('')}
          backup={() => present(backupFile(doc))}
          saved={(v) => {
            pop('')
            tell('Saved “' + v.data.name + '” in Saved resumes.')
          }}
        />
      )}
      {popup === 'saved' && (
        <Versions
          db={db}
          close={() => pop('')}
          open={openVersion}
          track={(v) => {
            pop('')
            if (track) {
              track(v)
              return
            }
            setCrm(true)
            setJob(newJob('Saved', v.id))
          }}
          deliver={present}
        />
      )}
      {output && (
        <Delivery
          output={output}
          close={() => deliver(undefined)}
          account={workspaceMode === 'account'}
        />
      )}
      {quiz && (
        <Quiz
          doc={doc}
          onClose={() => setQuiz(false)}
          onApply={(next) => {
            apply(next)
            setQuiz(false)
            navigate('Design')
            scale(null)
            if (canvas.current) canvas.current.scrollTop = 0
            tell(next.style.template + ' applied. Select a line on your resume to format it.')
          }}
        />
      )}
      {importing && (
        <ImportDialog
          current={doc.style}
          initialStage={stage}
          onClose={() => setImporting(false)}
          onLoad={(next) => {
            setImporting(false)
            preventOverwrite.current = false
            apply(next)
            scale(null)
            if (canvas.current) canvas.current.scrollTop = 0
            navigate('Design')
            tell(
              'Imported into ' +
                next.style.template +
                '. Select a line to edit it or use Undo to restore your draft.',
            )
          }}
        />
      )}
      {pending && (
        <div className="tl-scrim">
          <dialog
            open
            aria-modal="true"
            aria-label="Replace current draft"
            className="tl-dialog"
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault()
                const buttons = e.currentTarget.querySelectorAll('button')
                buttons[document.activeElement === buttons[0] ? 1 : 0].focus()
              }
            }}
          >
            <h2>{pending.what}?</h2>
            <p>
              {pending.role
                ? 'This loads the linked resume or your current draft with the job description. Save a new version to keep the changes.'
                : 'This replaces your current draft in this browser. You can undo until you reload.'}
            </p>
            <div className="tl-between">
              <button className="tl-outline" autoFocus onClick={() => requestReplacement(null)}>
                Cancel
              </button>
              <button className="tl-primary" onClick={loadPending}>
                Continue
              </button>
            </div>
          </dialog>
        </div>
      )}
      {notice && (
        <div role="status" className="tl-toast">
          {notice}
          <button aria-label="Dismiss" onClick={() => tell('')}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
