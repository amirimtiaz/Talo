import { useEffect, useState, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  BriefcaseBusiness,
  Check,
  Cloud,
  Download,
  FileJson,
  FileText,
  FolderOpen,
  HardDrive,
  Printer,
  RefreshCcw,
  Save,
  Share,
  Trash2,
  X,
} from 'lucide-react'
import { type Resume } from './model'
import { typeset } from './layout'
import { Paper } from './Paper'
import { renderPdf } from './pdf'
import { snapshot, type Workspace, type Snapshot } from './workspace'

export function Modal({
  title,
  children,
  close,
  wide = false,
  locked = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
  locked?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className={'tl-window' + (wide ? ' tl-roomy' : '')}
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (!locked) close()
      }}
    >
      <div className="tl-window-top">
        <h2>{title}</h2>
        <button aria-label="Close" disabled={locked} onClick={close} type="button">
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function Warning({ db }: { db: Workspace }) {
  if (!db.error) return null
  return (
    <div role="alert" className="tl-alert">
      {db.error}{' '}
      <button className="tl-soft" onClick={db.refresh} type="button">
        <RefreshCcw size={14} />
        Refresh list
      </button>
    </div>
  )
}
export function Destination({ db }: { db: Workspace }) {
  return (
    <span className="tl-destination">
      {db.mode === 'account' ? (
        <>
          <Cloud size={15} />
          Private account
        </>
      ) : (
        <>
          <HardDrive size={15} />
          {db.mode === 'demo' ? 'Demo session' : 'This browser'}
        </>
      )}
    </span>
  )
}
export function SaveWindow({
  doc,
  db,
  close,
  saved,
  backup,
}: {
  doc: Resume
  db: Workspace
  close: () => void
  saved: (v: Snapshot) => void
  backup: () => void
}) {
  const [name, set] = useState(doc.title.trim().slice(0, 100))
  const [error, fail] = useState('')
  async function save() {
    try {
      const v = snapshot(name, doc)
      if (await db.save(v)) saved(v)
    } catch {
      fail('This version could not be saved. Try downloading an editable backup.')
    }
  }
  return (
    <Modal title="Save resume" locked={db.busy} close={close}>
      <form
        className="tl-window-body"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim() && !db.busy) void save()
        }}
      >
        <div className="tl-version-card">
          <FileText />
          <div>
            <b>{doc.person.name || 'Untitled resume'}</b>
            <span>{doc.style.template} · Editable version</span>
          </div>
        </div>
        <label className="tl-field">
          Version name
          <input
            required
            autoFocus
            maxLength={100}
            value={name}
            onChange={(e) => set(e.target.value)}
            placeholder="e.g. Summer analyst · Finance"
          />
        </label>
        <p>
          {db.mode === 'account'
            ? 'Open this version from Saved on any device signed in to this account.'
            : db.mode === 'demo'
              ? 'Saved versions stay in this demo tab only.'
              : 'Open this version from Saved in this browser. Keep a backup if you change devices.'}{' '}
          Your earlier versions stay intact.
        </p>
        <Warning db={db} />
        {error && <p role="alert">{error}</p>}
        <div className="tl-cta">
          <button type="button" className="tl-soft" onClick={backup}>
            <FileJson size={16} />
            Backup file
          </button>
          <button className="tl-primary" disabled={db.busy || !name.trim()} type="submit">
            <Save size={16} />
            Save version
          </button>
        </div>
      </form>
    </Modal>
  )
}
export type Output = { file: File; doc?: Resume; pages?: number }
export function baseName(name: string) {
  return (
    name
      .trim()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .slice(0, 98)
      .replace(/^_+|_+$/g, '') || 'Talo'
  )
}
export function backupFile(doc: Resume): Output {
  return {
    file: new File([JSON.stringify(doc, null, 2)], baseName(doc.title) + '.json', {
      type: 'application/json',
    }),
  }
}
export async function pdfFile(doc: Resume): Promise<Output> {
  const layout = typeset(doc)
  if (!layout.pages[0]?.length) throw Error('Add your name or some content before exporting.')
  const bytes = await renderPdf(layout, doc.title)
  return {
    file: new File(
      [new Uint8Array(bytes).buffer],
      baseName(doc.person.name || doc.title) + '_Resume.pdf',
      { type: 'application/pdf' },
    ),
    doc,
    pages: layout.pages.length,
  }
}
export function Versions({
  db,
  close,
  open,
  track,
  deliver,
}: {
  db: Workspace
  close: () => void
  open: (s: Snapshot) => void
  track: (s: Snapshot) => void
  deliver: (out: Output) => void
}) {
  const [pending, confirm] = useState(''),
    [exporting, wait] = useState(false),
    [error, fail] = useState('')
  const [q, search] = useState('')
  const entries = db.versions.filter((v) =>
    (v.data.name + ' ' + v.data.doc.person.name + ' ' + v.data.doc.style.template)
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  )
  return (
    <Modal title="Saved resumes" close={close} locked={exporting} wide>
      <div className="tl-window-body">
        <div className="tl-between">
          <Destination db={db} />
          <button type="button" disabled={db.busy} className="tl-soft" onClick={db.refresh}>
            <RefreshCcw size={14} />
            Refresh
          </button>
        </div>
        {db.versions.length > 3 && (
          <input
            placeholder="Search saved resumes"
            aria-label="Search saved resumes"
            onChange={(e) => search(e.target.value)}
            value={q}
          />
        )}
        <Warning db={db} />
        {error && <p role="alert">{error}</p>}
        {!entries.length && (
          <p>
            {db.busy
              ? 'Loading…'
              : q
                ? 'No matching versions.'
                : 'Use Save in Resume Lab to keep an editable version here and link it to a job.'}
          </p>
        )}
        {entries.map((v) => {
          const count = db.jobs.filter((j) => j.data.resumeId === v.id).length
          return (
            <section key={v.id} className="tl-file-row">
              <div className="tl-version-card">
                <FileText />
                <div>
                  <b>{v.data.name}</b>
                  <span>
                    {v.data.doc.style.template} ·{' '}
                    {new Date(v.updated).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                    {count ? ' · ' + count + ' linked' : ''}
                  </span>
                </div>
                {!count && (
                  <button
                    title="Delete version"
                    aria-label={'Delete ' + v.data.name}
                    onClick={() => confirm(v.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              {pending === v.id ? (
                <div className="tl-cta">
                  <p>Delete this version?</p>
                  <button onClick={() => confirm('')}>Cancel</button>
                  <button
                    className="tl-danger"
                    disabled={db.busy}
                    onClick={async () => {
                      if (await db.remove(v)) confirm('')
                    }}
                  >
                    Delete
                  </button>
                </div>
              ) : (
                <div className="tl-file-actions">
                  <button onClick={() => open(v)}>
                    <FolderOpen size={16} />
                    Open
                  </button>
                  <button
                    disabled={exporting}
                    onClick={async () => {
                      wait(true)
                      fail('')
                      try {
                        deliver(await pdfFile(v.data.doc))
                      } catch (e) {
                        fail((e as Error).message)
                      } finally {
                        wait(false)
                      }
                    }}
                  >
                    <Download size={16} />
                    PDF
                  </button>
                  <button onClick={() => deliver(backupFile(v.data.doc))}>
                    <FileJson size={16} />
                    Backup
                  </button>
                  <button onClick={() => track(v)}>
                    <BriefcaseBusiness size={16} />
                    Link to job
                  </button>
                </div>
              )}
            </section>
          )
        })}
      </div>
    </Modal>
  )
}

export function Delivery({
  output,
  close,
  account,
}: {
  output: Output
  close: () => void
  account: boolean
}) {
  const { file, doc, pages } = output
  const [href, set] = useState(''),
    [payload, ready] = useState(''),
    [message, info] = useState('')
  const shareable = (() => {
    try {
      return !!navigator.share && !!navigator.canShare?.({ files: [file] })
    } catch {
      return false
    }
  })()
  useEffect(() => {
    const url = URL.createObjectURL(file)
    set(url)
    const reader = new FileReader()
    reader.onload = () => ready(String(reader.result).split(',')[1] || '')
    reader.readAsDataURL(file)
    return () => {
      reader.abort()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    }
  }, [file])
  const share = async () => {
    try {
      await navigator.share({ files: [file], title: file.name })
      info('File sent to the selected destination.')
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        info('Sharing is unavailable. Try Download or open the file in your browser.')
    }
  }
  const onDownload = () =>
    info(
      'If the download doesn’t start, ' +
        (doc ? 'open the PDF or use Print.' : 'use Share or copy the backup text.'),
    )
  const layout = doc ? typeset(doc) : null
  return (
    <Modal title={doc ? 'Export PDF' : 'Editable backup'} close={close}>
      <div className="tl-window-body">
        <div className="tl-version-card">
          {doc ? <FileText /> : <FileJson />}
          <div>
            <b>{file.name}</b>
            <span>
              {pages ? pages + (pages === 1 ? ' page · ' : ' pages · ') : 'JSON · '}
              {Math.ceil(file.size / 1024)} KB
            </span>
          </div>
        </div>
        <p>
          {shareable
            ? 'On iPhone or iPad, tap Share and choose Save to Files.'
            : doc
              ? 'Download the PDF or open it to save a copy from your browser.'
              : 'Reopen this file using Open Talo JSON in the file menu.'}
        </p>
        {shareable && (
          <button className="tl-primary" onClick={share}>
            <Share size={17} />
            Share / Save to Files
          </button>
        )}
        {account && payload && payload.length < 5500000 ? (
          <form
            action="/api/export"
            method="post"
            encType="multipart/form-data"
            className="tl-downloads"
            target="_blank"
            rel="noopener"
          >
            <input type="hidden" name="data" value={payload} />
            <input type="hidden" name="name" value={file.name} />
            <button
              type="submit"
              name="view"
              value="download"
              className={shareable ? 'tl-outline' : 'tl-primary'}
              onClick={onDownload}
            >
              <Download size={16} />
              Download {doc ? 'PDF' : 'JSON'}
            </button>
            {doc && (
              <button className="tl-outline" type="submit" name="view" value="inline">
                <FileText size={16} />
                Open PDF
              </button>
            )}
          </form>
        ) : (
          href && (
            <div className="tl-downloads">
              <a href={href} download={file.name} className="tl-primary" onClick={onDownload}>
                <Download size={16} />
                Download {doc ? 'PDF' : 'JSON'}
              </a>
              {doc && (
                <a className="tl-outline" href={href} target="_blank" rel="noopener noreferrer">
                  <FileText size={16} />
                  Open PDF
                </a>
              )}
            </div>
          )
        )}
        {message && <p role="status">{message}</p>}
        <div className="tl-between">
          {doc ? (
            <button className="tl-soft" onClick={() => window.print()}>
              <Printer size={16} />
              Print / Save as PDF
            </button>
          ) : (
            <button
              className="tl-soft"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(await file.text())
                  info('Backup copied. Save it in a plain text file ending in .json.')
                } catch {
                  info('Clipboard access was blocked. Use the download link.')
                }
              }}
            >
              Copy backup text
            </button>
          )}
          {account && href && (
            <a className="tl-local-link" download={file.name} href={href}>
              Local download
            </a>
          )}
        </div>
        {account && (
          <small>
            Open and Download use a private file response. Local download keeps the export on this
            device.
          </small>
        )}
      </div>
      {layout &&
        createPortal(
          <div className="tl-print-pages tl-root">
            <style>
              {
                '@media print{@page{size:letter;margin:0}html,body{margin:0!important;padding:0!important;overflow:visible!important;height:auto!important}body>*:not(.tl-print-pages),dialog,dialog::backdrop{display:none!important}body>.tl-print-pages{width:8.5in!important;height:auto!important;overflow:visible!important;display:block!important}.tl-print-pages .tl-paper{display:block;break-after:page;width:8.5in;height:11in}.tl-print-pages .tl-paper:last-child{break-after:auto}}'
              }
            </style>
            {layout.pages.map((p, i) => (
              <Paper key={i} lines={p} />
            ))}
          </div>,
          document.body,
        )}
    </Modal>
  )
}
