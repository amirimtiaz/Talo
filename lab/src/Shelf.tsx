import { useEffect, useState, useMemo } from 'react'
import {
  Search,
  FileUp,
  FileText,
  Plus,
  BriefcaseBusiness,
  Sparkles,
  Trash2,
  FileJson,
  Download,
  FilePenLine,
} from 'lucide-react'
import { type Workspace, type Snapshot } from './workspace'
import { Paper } from './Paper'
import { typeset } from './layout'
import { installFonts } from './fonts'
import { Modal, Warning, Delivery, backupFile, pdfFile, type Output } from './Save'
import { type EditorAction } from './ResumeLab'

function Page({ version }: { version: Snapshot }) {
  const first = useMemo(() => typeset(version.data.doc).pages[0], [version])
  return first ? <Paper lines={first} /> : null
}
export function Shelf({
  db,
  editor,
  link,
}: {
  db: Workspace
  editor: (intent?: EditorAction) => void
  link: (v: Snapshot) => void
}) {
  const [query, search] = useState(''),
    [removing, ask] = useState<Snapshot>(),
    [output, present] = useState<Output>(),
    [busy, wait] = useState(''),
    [error, fail] = useState('')
  const [fontsReady, ready] = useState(false)
  useEffect(() => {
    installFonts()
      .then(() => ready(true))
      .catch(() => fail('Page previews are unavailable. You can still open your saved versions.'))
  }, [])
  const matches = db.versions.filter((v) =>
    [v.data.name, v.data.doc.person.name, v.data.doc.style.template]
      .join(' ')
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  )
  async function get(v: Snapshot) {
    wait(v.id)
    fail('')
    try {
      present(await pdfFile(v.data.doc))
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait('')
    }
  }
  return (
    <div className="ta-page">
      <div className="ta-head">
        <div>
          <h1>Saved resumes</h1>
          <p>Open a copy to edit it. Your saved version stays intact.</p>
        </div>
        <div className="ta-actions">
          <button className="tl-outline" onClick={() => editor({ kind: 'import' })}>
            <FileUp size={16} />
            Import
          </button>
          <button className="tl-primary" onClick={() => editor({ kind: 'blank' })}>
            <Plus size={17} />
            New resume
          </button>
        </div>
      </div>
      <div className="ta-tools">
        <label className="ta-search">
          <Search size={17} />
          <input
            aria-label="Search saved resumes"
            placeholder="Search versions or templates"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button className="tl-soft" onClick={() => editor({ kind: 'quiz' })}>
          <Sparkles size={16} />
          Find my template
        </button>
      </div>
      {error && (
        <div role="alert" className="tl-alert">
          {error}
        </div>
      )}
      <div className="ta-shelf">
        {!query && (
          <section className="ta-block ta-draft">
            <FilePenLine size={28} />
            <h2>Current draft</h2>
            <p>
              Continue editing in this browser or import a resume. Save a named version when it’s ready.
            </p>
            <button className="tl-outline" onClick={() => editor()}>
              Open Resume Lab
            </button>
          </section>
        )}
        {matches.map((v) => {
          const links = db.jobs.filter((a) => a.data.resumeId === v.id)
          return (
            <section className="ta-block ta-version" key={v.id}>
              <button
                onClick={() => editor({ kind: 'open', version: v })}
                aria-label={'Open ' + v.data.name}
                className="ta-document"
              >
                {fontsReady ? <Page version={v} /> : <FileText />}
              </button>
              <div className="ta-caption">
                <button onClick={() => editor({ kind: 'open', version: v })}>{v.data.name}</button>
                <span>
                  {v.data.doc.style.template} ·{' '}
                  {new Date(v.updated).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                {links.length > 0 && (
                  <span className="ta-saved-links" title={links.map((j) => j.data.company).join(', ')}>
                    {links.map((j) => j.data.company).join(' · ')}
                  </span>
                )}
              </div>
              <div className="ta-doc-actions">
                <button onClick={() => link(v)}>
                  <BriefcaseBusiness size={15} />
                  Link to job
                </button>
                <button disabled={!!busy} onClick={() => get(v)}>
                  <Download size={15} />
                  {busy === v.id ? '…' : 'PDF'}
                </button>
                <button
                  title="Editable backup"
                  aria-label={'Back up ' + v.data.name}
                  onClick={() => present(backupFile(v.data.doc))}
                >
                  <FileJson size={16} />
                </button>
                <button
                  title={links.length ? 'Unlink from applications first' : 'Delete version'}
                  disabled={!!links.length}
                  aria-label={'Delete ' + v.data.name}
                  onClick={() => ask(v)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </section>
          )
        })}
        {!matches.length && query && <div className="ta-placeholder">No matching versions.</div>}
      </div>
      {removing && (
        <Modal title="Delete this version?" close={() => ask(undefined)} locked={db.busy}>
          <div className="tl-window-body">
            <p>“{removing.data.name}” will be removed from Saved resumes. This can’t be undone.</p>
            <Warning db={db} />
            <div className="tl-cta">
              <button onClick={() => ask(undefined)}>Cancel</button>
              <button
                className="tl-danger"
                disabled={db.busy}
                onClick={async () => {
                  if (await db.remove(removing)) ask(undefined)
                }}
              >
                Delete version
              </button>
            </div>
          </div>
        </Modal>
      )}
      {output && (
        <Delivery output={output} account={db.mode === 'account'} close={() => present(undefined)} />
      )}
    </div>
  )
}
