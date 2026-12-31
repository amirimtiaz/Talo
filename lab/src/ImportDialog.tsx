import { CareerSwitch } from './CareerSwitch'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ChevronDown,
  FileUp,
  ShieldCheck,
  X,
  ClipboardPaste,
  FileText,
  CheckCircle2,
} from 'lucide-react'
import { type Resume, type Style, type CareerStage, type Template, templates, profiles } from './model'
import { extractResume, ImportError, maxChars } from './files'
import { parseResume } from './parseResume'
import { Paper } from './Paper'
import { typeset } from './layout'

type Props = {
  current: Style
  initialStage: CareerStage
  onClose: () => void
  onLoad: (doc: Resume) => void
}
export function ImportDialog({ current, initialStage, onClose, onLoad }: Props) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [stage, setStage] = useState(initialStage)
  const [template, choose] = useState<Template>(current.template)
  const [step, setStep] = useState<'choose' | 'paste' | 'review'>('choose')
  const [busy, reading] = useState(false),
    [over, hover] = useState(false)
  const [text, set] = useState(''),
    [filename, name] = useState(''),
    [error, fail] = useState('')
  const request = useRef(0)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => {
      request.current++
      el.close()
    }
  }, [])
  useEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0
  }, [step])
  const parsed = useMemo(() => {
    if (step !== 'review') return null
    try {
      const parsed = parseResume(text, template, stage)
      if (template === current.template) parsed.doc.style = { ...current }
      const layout = typeset(parsed.doc)
      return { ...parsed, layout }
    } catch (e) {
      return { error: e instanceof ImportError ? e.message : 'Check your text and try again.' }
    }
  }, [text, template, current, step, stage])
  const data = parsed && 'doc' in parsed ? parsed : null
  async function read(f?: File) {
    if (!f || busy) return
    const op = ++request.current
    reading(true)
    fail('')
    try {
      const raw = await extractResume(f)
      if (request.current !== op) return
      set(raw)
      name(f.name)
      setStep('review')
    } catch (e) {
      if (request.current === op)
        fail(e instanceof ImportError ? e.message : 'Choose a different file or paste the text.')
    } finally {
      if (request.current === op) reading(false)
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      aria-labelledby={id}
      className={'tl-import-dialog' + (step === 'review' ? ' tl-import-review' : '')}
    >
      <div className="tl-between tl-modalhead">
        <h2 id={id}>{step === 'review' ? 'Review your import' : 'Import your resume'}</h2>
        <button aria-label="Close import" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <div className="tl-import-main">
        <div className="tl-import-info">
          <CareerSwitch stage={stage} onChange={setStage} />
          <label className="tl-field">
            Template
            <span className="tl-select">
              <select
                aria-label="Import template"
                value={template}
                onChange={(e) => choose(e.target.value as Template)}
              >
                {templates.map((t) => (
                  <option key={t} value={t}>
                    {t} · {profiles[t].field}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} />
            </span>
          </label>
          {step === 'choose' && (
            <>
              <input
                type="file"
                hidden
                ref={file}
                aria-label="Upload resume"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={(e) => {
                  void read(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <button
                className="tl-drop"
                data-over={over}
                disabled={busy}
                onClick={() => file.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  hover(true)
                }}
                onDragLeave={() => hover(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  hover(false)
                  void read(e.dataTransfer.files[0])
                }}
              >
                <span>
                  <FileUp size={26} />
                </span>
                <b>{busy ? 'Reading your file…' : 'Choose a file or drop it here'}</b>
                <small>PDF with text, DOCX or TXT · Up to 10 MB</small>
              </button>
              <button
                className="tl-outline"
                disabled={busy}
                onClick={() => {
                  set('')
                  name('')
                  fail('')
                  setStep('paste')
                }}
              >
                <ClipboardPaste size={17} /> Paste resume text
              </button>
              {error && (
                <p role="alert" className="tl-import-warning">
                  {error}
                </p>
              )}
              <p className="tl-privacy">
                <ShieldCheck size={17} />
                Your file is read in this browser. You can check the result before replacing your draft.
              </p>
            </>
          )}
          {step !== 'choose' && (
            <>
              {filename && (
                <div className="tl-source">
                  <FileText size={15} />
                  <span>{filename}</span>
                </div>
              )}
              <label className="tl-field">
                {step === 'paste' ? 'Resume text' : 'Extracted text'}
                <textarea
                  rows={step === 'paste' ? 10 : 8}
                  value={text}
                  spellCheck={false}
                  placeholder={
                    'Your name\nPhone | Email | Website\n\nExperience\nCompany | City, State\nRole | Dates\n• Your contribution…'
                  }
                  onChange={(e) => set(e.target.value)}
                />
              </label>
              {text.length > maxChars && step === 'paste' && (
                <p role="alert" className="tl-import-warning">
                  Paste up to 60,000 characters.
                </p>
              )}
              {step === 'paste' && (
                <p className="tl-note">
                  Use a separate line for each section heading and start each bullet with a dash or dot.
                </p>
              )}
              {parsed?.error && (
                <p role="alert" className="tl-import-warning">
                  {parsed.error}
                </p>
              )}
              {data && (
                <>
                  <div aria-live="polite" className="tl-import-check">
                    <strong>
                      <CheckCircle2 size={17} />
                      {data.doc.person.name || 'Name missing'}
                    </strong>
                    <span>
                      {data.doc.sections.length}{' '}
                      {data.doc.sections.length === 1 ? 'section' : 'sections'} · {data.bulletCount}{' '}
                      {data.bulletCount === 1 ? 'bullet' : 'bullets'} · {data.layout.pages.length}{' '}
                      {data.layout.pages.length === 1 ? 'page' : 'pages'}
                    </span>
                  </div>
                  {!!(data.warnings.length || data.layout.missing.length) && (
                    <div className="tl-import-warning">
                      {data.warnings.map((w) => (
                        <p key={w}>{w}</p>
                      ))}
                      {!!data.layout.missing.length && (
                        <p>
                          Replace unsupported characters before export ·{' '}
                          {data.layout.missing.slice(0, 8).join(' ')}
                        </p>
                      )}
                    </div>
                  )}
                  <p className="tl-note">
                    Check names, dates and line breaks. Edit the text above or adjust individual fields
                    after importing. You can undo this change until you reload.
                  </p>
                </>
              )}
            </>
          )}
          {step !== 'choose' && (
            <div className="tl-between tl-import-actions">
              <button
                className="tl-outline"
                onClick={() => {
                  setStep(step === 'review' && !filename ? 'paste' : 'choose')
                  fail('')
                }}
              >
                Back
              </button>
              {step === 'paste' ? (
                <button
                  className="tl-primary"
                  disabled={!text.trim() || text.length > maxChars}
                  onClick={() => setStep('review')}
                >
                  Review import
                </button>
              ) : (
                <button
                  className="tl-primary"
                  disabled={!data}
                  onClick={() => data?.doc && onLoad(data.doc)}
                >
                  Import resume
                </button>
              )}
            </div>
          )}
        </div>
        {data && (
          <div className="tl-import-pages" aria-label="Imported pages" tabIndex={0}>
            {data.layout.pages.map((lines, i) => (
              <Paper key={i} lines={lines} />
            ))}
          </div>
        )}
      </div>
    </dialog>
  )
}
