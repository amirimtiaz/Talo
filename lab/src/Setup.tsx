import { useState, useEffect } from 'react'
import {
  GraduationCap,
  BriefcaseBusiness,
  Check,
  FileDown,
  LogOut,
  ChevronDown,
  Target,
  UserRound,
  Cloud,
  HardDrive,
} from 'lucide-react'
import { type Profile, type Workspace, type ProfileData, stamp } from './workspace'
import { industries } from './quiz'
import { Warning } from './Save'
import { jobCSV } from './pipeline'
import { Brand } from './Brand'
export const fieldTemplate = (s: string) =>
  Object.hasOwn(industries, s) ? industries[s as keyof typeof industries][1] : 'Standard'
export const freshProfile = (name: string): ProfileData => ({
  name: name.trim().slice(0, 80),
  stage: 'student',
  goal: 5,
  target: '',
  field: 'program',
})

export function Setup({
  db,
  initial,
  cancel,
  finish,
  editing = false,
  logout,
}: {
  db: Workspace
  initial: ProfileData
  cancel: () => void
  finish: () => void
  editing?: boolean
  logout?: string
}) {
  const [data, set] = useState(initial),
    [goal, goalSet] = useState(String(initial.goal))
  const [url, download] = useState('')
  const state = (fields: Partial<ProfileData>) => set((v) => ({ ...v, ...fields }))
  const account = db.mode === 'account'
  const csvRevision = db.jobs.map((j) => j.id + ':' + j.rev).join(',')
  useEffect(() => {
    if (!editing || !db.jobs.length) {
      download('')
      return
    }
    const link = URL.createObjectURL(
      new Blob([jobCSV(db.jobs, db.versions)], { type: 'text/csv;charset=utf-8' }),
    )
    download(link)
    return () => URL.revokeObjectURL(link)
  }, [editing, csvRevision])
  const form = (
    <form
      className="ta-setup-form"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!data.name.trim() || db.busy) return
        const next: Profile = {
          ...(db.profile ?? stamp()),
          kind: 'profile',
          id: 'profile',
          data: { ...data, name: data.name.trim(), target: data.target.trim(), goal: Number(goal) },
        }
        if (await db.save(next)) finish()
      }}
    >
      <label className="tl-field">
        Your name
        <input
          required
          placeholder="Full name"
          autoComplete="name"
          maxLength={80}
          value={data.name}
          onChange={(e) => state({ name: e.target.value })}
        />
      </label>
      <fieldset>
        <legend>Career stage</legend>
        <div className="ta-stage-choice">
          {(['student', 'professional'] as const).map((v) => (
            <button
              type="button"
              key={v}
              aria-pressed={data.stage === v}
              onClick={() => state({ stage: v })}
            >
              {v === 'student' ? <GraduationCap size={19} /> : <BriefcaseBusiness size={18} />}
              {v === 'student' ? 'Student / early career' : 'Career professional'}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="ta-profile-facts">
        <label className="tl-field">
          Industry
          <span className="ta-select">
            <select value={data.field} onChange={(e) => state({ field: e.target.value })}>
              {Object.entries(industries).map(([key, v]) => (
                <option key={key} value={key}>
                  {v[0]}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </span>
        </label>
        <label className="tl-field">
          Target role (optional)
          <input
            placeholder="e.g. Product manager"
            maxLength={120}
            value={data.target}
            onChange={(e) => state({ target: e.target.value })}
          />
        </label>
      </div>
      <label className="tl-field">
        Weekly application goal
        <div className="ta-number">
          <Target size={17} />
          <input
            type="number"
            required
            min="1"
            max="100"
            inputMode="numeric"
            value={goal}
            onChange={(e) => goalSet(e.target.value)}
          />
          applications per week
        </div>
      </label>
      <p className="ta-hint">
        We suggest <b>{fieldTemplate(data.field)}</b> for this field. You can change templates anytime in
        Resume Lab.
      </p>
      <Warning db={db} />
      <div className="ta-actions">
        <button className="tl-primary" disabled={db.busy || !data.name.trim()}>
          {editing ? (
            <>
              <Check size={16} />
              Save changes
            </>
          ) : (
            'Create workspace'
          )}
        </button>
        <button className="tl-soft" type="button" onClick={cancel}>
          {editing ? 'Cancel' : 'Back'}
        </button>
      </div>
    </form>
  )
  if (!editing)
    return (
      <div className="ta-setup">
        <div className="ta-setup-inner">
          <button className="ta-home" onClick={cancel}>
            <Brand />
          </button>
          <div className="ta-block">
            <h1>Make Talo yours</h1>
            <p>Choose a starting point for your job search.</p>
            {form}
          </div>
        </div>
      </div>
    )
  return (
    <div className="ta-page">
      <div className="ta-head">
        <div>
          <h1>Settings</h1>
          <p>Personalize your dashboard and resume preferences.</p>
        </div>
      </div>
      <div className="ta-settings">
        <section className="ta-block">
          <h2>
            <UserRound size={18} />
            Your profile
          </h2>
          {form}
        </section>
        <section className="ta-block">
          <h2>
            {account ? <Cloud size={19} /> : <HardDrive size={19} />}
            {account ? 'Private account' : db.mode === 'demo' ? 'Demo workspace' : 'Device workspace'}
          </h2>
          <p>
            {account
              ? 'Named versions, contacts and applications are available on devices signed in to this account. The working draft stays in this browser.'
              : db.mode === 'demo'
                ? 'Example records and edits stay in this tab. They never appear in your personal workspace.'
                : 'This browser stores your workspace locally. Clearing its data removes the records.'}
          </p>
          {url && (
            <a href={url} download="Talo_Applications.csv" className="tl-outline">
              <FileDown size={16} />
              Export applications (CSV)
            </a>
          )}
          {logout && (
            <a href={logout} target="_top" className="tl-outline">
              <LogOut size={16} />
              Sign out
            </a>
          )}
        </section>
      </div>
    </div>
  )
}
