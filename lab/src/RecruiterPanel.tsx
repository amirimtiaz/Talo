import { useState, useRef } from 'react'
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  CircleCheck,
  FileText,
  FileUp,
  ScanSearch,
  Search,
  X,
} from 'lucide-react'
import { scanResume, searchTerms, type RecruiterNote, type RecruiterReport } from './recruiter'
import type { Locator, Resume } from './model'
import type { Layout } from './layout'
import type { Update } from './Content'
import { ImportError } from './files'

type Edit = (ref: Locator) => void
function Notes({ items, positive, edit }: { items: RecruiterNote[]; positive?: boolean; edit: Edit }) {
  return (
    <section className={'tl-notes ' + (positive ? 'tl-pros' : 'tl-cons')}>
      <h3>
        {positive ? <CircleCheck size={17} /> : <CircleAlert size={17} />}
        {positive ? 'What stands out' : 'What to improve'}
      </h3>
      {!items.length && (
        <p>
          {positive
            ? 'Add a clear example of your contribution and its outcome.'
            : 'No immediate issues from these checks. Double-check names, dates and evidence for accuracy.'}
        </p>
      )}
      {items.map((n, i) => (
        <div key={i}>
          <b>{n.label}</b>
          <p>{n.detail}</p>
          {n.quote && <blockquote>{n.quote}</blockquote>}
          {n.ref && (
            <button className="tl-soft" onClick={() => edit(n.ref!)}>
              Edit in resume <ArrowUpRight size={13} />
            </button>
          )}
        </div>
      ))}
    </section>
  )
}

function TextView({ text }: { text: string }) {
  const [q, query] = useState('')
  const results = searchTerms(text, q)
  const count = results.filter((r) => r.count > 0).length
  return (
    <>
      <details className="tl-box">
        <summary>
          <Search size={15} />
          Test a keyword search
        </summary>
        <label className="tl-field">
          Exact terms, separated by commas
          <input
            value={q}
            maxLength={200}
            placeholder="SQL, Python, user research"
            onChange={(e) => query(e.target.value)}
          />
        </label>
        {results.length > 0 && (
          <>
            <p aria-live="polite">
              All terms {count === results.length ? 'match' : 'don’t match'} · Any term{' '}
              {count ? 'matches' : 'doesn’t match'}
            </p>
            {results.map((t) => (
              <div className="tl-hit" key={t.label}>
                <b>
                  {t.label} · {t.count} {t.count === 1 ? 'hit' : 'hits'}
                </b>
                <p>{t.snippet}</p>
              </div>
            ))}
          </>
        )}
      </details>
      <details className="tl-box">
        <summary>
          <FileText size={15} />
          Extracted text
        </summary>
        <p>Check the reading order, contact links and any missing details.</p>
        <pre tabIndex={0}>{text}</pre>
      </details>
    </>
  )
}
function RoleView({ r, edit }: { r: RecruiterReport; edit: Edit }) {
  if (!r.role) return null
  const filters = [
    ['Required', r.required],
    ['Preferred', r.preferred],
  ] as const
  return (
    <section className="tl-box tl-fit-role">
      <h3>Evidence for {r.role.title || 'this job'}</h3>
      {r.role.title && (
        <p>
          {r.titleMatch
            ? 'Title phrase found at ' + r.titleMatch + '.'
            : 'No work title contains this exact phrase. Equivalent roles may use different titles.'}
        </p>
      )}
      {filters.map(([name, items]) => {
        if (!items.length) return null
        const found = items.filter((t) => t.count > 0).length
        const pass = name === 'Required' ? found === items.length : found > 0
        return (
          <div className="tl-filter" key={name}>
            <b>
              {name} · {name === 'Required' ? 'all' : 'any'} terms
            </b>
            <p>
              {found} of {items.length} found · {pass ? 'Matches this filter' : 'Outside this filter'}
            </p>
            {items.map((t) => (
              <span data-found={!!t.count} key={t.label}>
                {t.count ? <Check size={12} /> : <X size={12} />}
                {t.label}
              </span>
            ))}
          </div>
        )
      })}
      {r.evidence.length ? (
        <>
          <p>
            Expand a term to see the evidence. This list includes related wording. Keyword filters use
            exact phrases.
          </p>
          {(['shown', 'listed', 'missing'] as const).map((kind, i) => {
            const subset = r.evidence.filter((t) => t.kind === kind)
            if (!subset.length) return null
            return (
              <div key={kind} className={'tl-evidence tl-' + kind}>
                <b>
                  {['In a bullet', 'Mentioned only', 'Not found'][i]} · {subset.length}
                </b>
                {subset.map((t) =>
                  t.kind === 'missing' ? (
                    <span key={t.label}>{t.label}</span>
                  ) : (
                    <details key={t.label}>
                      <summary>
                        {t.label}
                        <small>{t.exact ? 'Exact' : 'Related wording'}</small>
                      </summary>
                      <p>{t.source}</p>
                      {t.example && <blockquote>{t.example}</blockquote>}
                      {t.edit && (
                        <button className="tl-soft" onClick={() => edit(t.edit!)}>
                          Edit bullet <ArrowUpRight size={13} />
                        </button>
                      )}
                    </details>
                  ),
                )}
              </div>
            )
          })}
        </>
      ) : (
        <p>
          No familiar job terms detected. Add the exact skills from this posting under Required or
          Preferred and scan again.
        </p>
      )}
      {r.manual.length > 0 && (
        <details className="tl-qualifications">
          <summary>Verify manually · {r.manual.length}</summary>
          <p>
            Check these requirements yourself. The scan can’t verify eligibility or years in a specialty.
          </p>
          {r.manual.map((s, i) => (
            <blockquote key={i}>{s}</blockquote>
          ))}
        </details>
      )}
    </section>
  )
}
function Snapshot({ r }: { r: RecruiterReport }) {
  return (
    <div className="tl-box tl-snapshot">
      <div className="tl-kicker">Recruiter view</div>
      <h3>{r.name || 'Name not detected'}</h3>
      <p>{[r.email, r.phone].filter(Boolean).join(' · ') || 'Contact information not detected'}</p>
      {r.links.length > 0 && <p>{r.links.map((l) => l.label).join(' · ')}</p>}
      <div className="tl-history-list">
        {r.jobs.length > 0 ? (
          r.jobs.slice(0, 3).map((j) => (
            <div key={j.id}>
              <b>{j.role || 'Title not detected'}</b>
              <p>{[j.title, j.location].filter(Boolean).join(' · ')}</p>
              <small>{j.dates || 'Dates not detected'}</small>
            </div>
          ))
        ) : (
          <p>No roles detected</p>
        )}
      </div>
      <details>
        <summary>
          Full profile · {r.jobs.length} {r.jobs.length === 1 ? 'role' : 'roles'}, {r.schools.length}{' '}
          {r.schools.length === 1 ? 'school' : 'schools'}
        </summary>
        {r.jobs.slice(3).map((j) => (
          <p key={j.id}>{[j.role, j.title, j.dates].filter(Boolean).join(' · ')}</p>
        ))}
        {r.schools.map((s) => (
          <p key={s.id}>
            <b>{s.title}</b>
            <br />
            {[s.role, s.dates].filter(Boolean).join(' · ')}
          </p>
        ))}
        {r.skills && <p className="tl-raw-skills">{r.skills}</p>}
        <p>Sections found · {r.sections.join(', ')}</p>
        {r.warnings.map((w) => (
          <p key={w}>{w}</p>
        ))}
      </details>
    </div>
  )
}
const sources = [
  ['Lever · Resume parsing', 'https://help.lever.co/s/article/Understanding-Resume-Parsing'],
  [
    'Greenhouse · Parsing errors',
    'https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse',
  ],
  [
    'Greenhouse · Keyword filters',
    'https://support.greenhouse.io/hc/en-us/articles/27104809835291-Talent-Filtering',
  ],
  [
    'Greenhouse · Application review',
    'https://support.greenhouse.io/hc/en-us/articles/4401963991707-Application-review-stage',
  ],
]
type Props = { initialTitle?: string; doc: Resume; layout: Layout; update: Update; edit: Edit }
type Scan = Awaited<ReturnType<typeof scanResume>>
export function Recruiter({ doc, layout, update, edit, initialTitle = '' }: Props) {
  const [targeted, target] = useState(!!initialTitle)
  const [title, job] = useState(initialTitle),
    [required, must] = useState(''),
    [preferred, prefer] = useState('')
  const [file, select] = useState<File>()
  const [working, busy] = useState(false),
    [error, fail] = useState('')
  const [saved, save] = useState<{ doc: Resume; scan: Scan }>()
  const input = useRef<HTMLInputElement>(null)
  const [expanded, expand] = useState(true)
  const result = saved?.doc === doc ? saved.scan : undefined
  function reset() {
    save(undefined)
    fail('')
    expand(true)
  }
  async function run() {
    reset()
    busy(true)
    try {
      const scan = await scanResume(
        doc,
        layout,
        targeted
          ? { title: title.trim(), description: doc.target.trim(), required, preferred }
          : undefined,
        file,
      )
      save({ doc, scan })
      expand(false)
    } catch (e) {
      fail(
        e instanceof ImportError
          ? e.message
          : layout.missing.length
            ? 'Resolve unsupported characters before scanning.'
            : 'Couldn’t extract this resume. Add content or choose a readable file.',
      )
    } finally {
      busy(false)
    }
  }
  return (
    <div className="tl-ats">
      <section className="tl-ats-header">
        <h2>
          <ScanSearch size={19} />
          Recruiter Analysis / ATS
        </h2>
        <p>See what a parser picks up and what a recruiter might question. Files stay on this device.</p>
      </section>
      <div className="tl-career-choice" role="group" aria-label="Analysis mode">
        {['General', 'Specific role'].map((t, i) => (
          <button
            key={t}
            disabled={working}
            aria-pressed={targeted === !!i}
            onClick={() => {
              if (targeted !== !!i) {
                target(!!i)
                reset()
              }
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {!result || expanded ? (
        <>
          <div className="tl-source">
            <FileText size={17} />
            <span>{file?.name || 'Current resume PDF'}</span>
            <input
              type="file"
              ref={input}
              hidden
              aria-label="Original resume"
              accept=".pdf,.docx,.txt"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) {
                  reset()
                  select(f)
                }
                e.target.value = ''
              }}
            />
            {file ? (
              <button
                className="tl-soft"
                disabled={working}
                onClick={() => {
                  reset()
                  select(undefined)
                }}
              >
                Use draft
              </button>
            ) : (
              <button className="tl-soft" disabled={working} onClick={() => input.current?.click()}>
                <FileUp size={14} /> Use file
              </button>
            )}
          </div>
          {file && <small>Checking the original file leaves the editor untouched.</small>}
          {targeted && (
            <>
              <label className="tl-field">
                Target role
                <input
                  value={title}
                  disabled={working}
                  maxLength={110}
                  placeholder="e.g. Data analyst"
                  onChange={(e) => {
                    reset()
                    job(e.target.value)
                  }}
                />
              </label>
              <label className="tl-field">
                Job description
                <textarea
                  rows={5}
                  disabled={working}
                  value={doc.target}
                  maxLength={12000}
                  placeholder="Paste the duties and qualifications from the posting…"
                  onChange={(e) => {
                    reset()
                    update((d) => (d.target = e.target.value), 'target')
                  }}
                />
                <small>Shared with AI Review in this draft.</small>
              </label>
              <div className="tl-filters">
                <label className="tl-field">
                  Required terms · all
                  <input
                    value={required}
                    disabled={working}
                    maxLength={260}
                    placeholder="SQL, Excel"
                    onChange={(e) => {
                      reset()
                      must(e.target.value)
                    }}
                  />
                </label>
                <label className="tl-field">
                  Preferred terms · any
                  <input
                    value={preferred}
                    disabled={working}
                    maxLength={260}
                    placeholder="Python, Tableau"
                    onChange={(e) => {
                      reset()
                      prefer(e.target.value)
                    }}
                  />
                </label>
                <small>Optional exact filters. Separate terms with commas.</small>
              </div>
            </>
          )}
          <button
            className="tl-primary"
            disabled={working || (targeted && !doc.target.trim()) || (!file && !layout.pages[0]?.length)}
            onClick={run}
          >
            <ScanSearch size={17} />
            {working ? 'Reading resume…' : targeted ? 'Compare with job' : 'Analyze resume'}
          </button>
          {!file && !layout.pages[0]?.length && <p>Add content or choose an original file.</p>}
        </>
      ) : (
        <div className="tl-between tl-run-info">
          <span>{file?.name || 'Current resume PDF'}</span>
          <button className="tl-soft" onClick={() => expand(true)}>
            Change inputs
          </button>
        </div>
      )}
      {error && (
        <p className="tl-scan-error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <>
          <div role="status" className="tl-scan-status">
            {'problem' in result
              ? result.problem
              : 'Scan complete · ' + result.sections.length + ' sections recognized'}
          </div>
          {!('problem' in result) && (
            <>
              <Snapshot r={result} />
              <RoleView r={result} edit={edit} />
              <Notes items={result.positives} positive edit={edit} />
              <Notes items={result.risks} edit={edit} />
            </>
          )}
          <TextView text={result.text} />
        </>
      )}
      <small>
        Local simulation. Employers use different settings. This can’t predict a hiring decision.
      </small>
      <details className="tl-box tl-sources">
        <summary>How it works & sources</summary>
        <p>
          Talo reads the exported PDF or original PDF, DOCX or TXT file and reconstructs a candidate
          profile. General review looks for readable fields and evidence of impact across industries.
        </p>
        <p>
          Role review checks common terms and synonyms against your entries. Exact searches ignore case
          and extra spaces. Required terms must all appear. Preferred terms need one match. Only the
          resume is checked, so application answers and employer rules are outside this view.
        </p>
        {sources.map(([name, url]) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {name}
            <ArrowUpRight size={13} />
          </a>
        ))}
      </details>
    </div>
  )
}
