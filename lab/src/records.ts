import { readResume, type Resume } from './schema'

export const stagesCRM = ['Saved', 'Applied', 'Interview', 'Offer', 'Closed'] as const
export type StageCRM = (typeof stagesCRM)[number]
export type Job = {
  company: string
  role: string
  stage: StageCRM
  location: string
  url: string
  contact: string
  email: string
  next: string
  due: string
  notes: string
  resumeId: string
  logo?: string
  added?: string
  applied?: string
  interviewed?: string
  offered?: string
  prep?: string
  outreach?: string
  description?: string
  outcome?: string
  archivedFrom?: '' | 'Saved' | 'Applied' | 'Interview' | 'Offer'
}
export type Stamp = { id: string; updated: string; rev: number }
export type Application = Stamp & { kind: 'job'; data: Job }
export type Snapshot = Stamp & { kind: 'resume'; data: { name: string; doc: Resume } }
export type ProfileData = {
  name: string
  target: string
  goal: number
  stage: 'student' | 'professional'
  field: string
}
export type Profile = Stamp & { kind: 'profile'; data: ProfileData }
export type Person = Stamp & {
  kind: 'contact'
  data: {
    name: string
    company: string
    role: string
    email: string
    url: string
    next: string
    due: string
    notes: string
    logo?: string
  }
}
export const outcomes = ['Rejected', 'No response', 'Withdrew', 'Accepted', 'Declined', 'Other']
export type RecordItem = Application | Snapshot | Person | Profile
export type SaveMode = 'account' | 'device' | 'demo'
export type Operation = { action: 'save' | 'remove'; item: RecordItem }
export const conflict = 'This item changed elsewhere. Refresh the list and check the latest version.'
export const linked = 'This version is linked to an application. Unlink it before deleting it.'
export const gone = 'The linked resume was removed. Select another version.'
export const today = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export const newPerson = (): Person => ({
  ...stamp(),
  kind: 'contact',
  data: { name: '', role: '', company: '', next: '', email: '', url: '', due: '', notes: '' },
})
export const stamp = (): Stamp => ({
  id: crypto.randomUUID(),
  updated: new Date().toISOString(),
  rev: 0,
})
export const newJob = (stage: StageCRM = 'Saved', resumeId = ''): Application => ({
  ...stamp(),
  kind: 'job',
  data: {
    company: '',
    role: '',
    stage,
    location: '',
    url: '',
    contact: '',
    email: '',
    next: '',
    due: '',
    notes: '',
    resumeId,
  },
})
export const snapshot = (name: string, doc: Resume): Snapshot => ({
  ...stamp(),
  kind: 'resume',
  data: { name: name.trim(), doc: readResume(doc) },
})
export const webAddress = (s: string) => {
  if (!s.trim()) return ''
  try {
    const u = new URL(/^https?:\/\//i.test(s.trim()) ? s.trim() : 'https://' + s.trim())
    return !u.username && !u.password && u.hostname.includes('.') && /^https?:$/.test(u.protocol)
      ? u.href
      : ''
  } catch {
    return ''
  }
}
export function validDay(day: string) {
  return (
    typeof day === 'string' &&
    (day === '' ||
      (/^\d{4}-\d{2}-\d{2}$/.test(day) &&
        Number.isFinite(Date.parse(day)) &&
        new Date(day).toISOString().slice(0, 10) === day))
  )
}
const short = (s: string) => typeof s === 'string' && s.length <= 300
const emailOK = (s: string) => short(s) && (!s || /^[^@\s?&#]+@[^@\s?&#]+\.[^@\s?&#]+$/.test(s))
const urlOK = (s: string) => typeof s === 'string' && s.length <= 2048 && (!s || !!webAddress(s))
function validLogo(v: unknown) {
  return (
    v === undefined ||
    v === '' ||
    (typeof v === 'string' &&
      v.length <= 64000 &&
      /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(v))
  )
}
export function validJob(job: Job) {
  return (
    !!job &&
    [job.company, job.role, job.location, job.contact, job.email, job.next].every(
      (s) => typeof s === 'string' && s.length <= 300,
    ) &&
    !!job.company.trim() &&
    !!job.role.trim() &&
    stagesCRM.includes(job.stage) &&
    typeof job.url === 'string' &&
    job.url.length <= 2048 &&
    (!job.url || !!webAddress(job.url)) &&
    (!job.email || /^[^@\s?&#]+@[^@\s?&#]+\.[^@\s?&#]+$/.test(job.email)) &&
    typeof job.due === 'string' &&
    (!job.due || /^\d{4}-\d{2}-\d{2}$/.test(job.due)) &&
    [job.due, job.added, job.applied, job.interviewed, job.offered].every(
      (d) => d === undefined || validDay(d),
    ) &&
    (job.archivedFrom === undefined ||
      ['', 'Saved', 'Applied', 'Interview', 'Offer'].includes(job.archivedFrom)) &&
    (job.outcome === undefined || job.outcome === '' || outcomes.includes(job.outcome)) &&
    [job.prep, job.outreach].every(
      (t) => t === undefined || (typeof t === 'string' && t.length <= 4000),
    ) &&
    (job.description === undefined ||
      (typeof job.description === 'string' && job.description.length <= 12000)) &&
    validLogo(job.logo) &&
    typeof job.notes === 'string' &&
    job.notes.length <= 5000 &&
    typeof job.resumeId === 'string' &&
    /^[\w-]{0,90}$/.test(job.resumeId)
  )
}
export function validateRecord(item: RecordItem): RecordItem {
  if (
    !item ||
    typeof item.id !== 'string' ||
    !/^[\w-]{1,90}$/.test(item.id) ||
    !Number.isSafeInteger(item.rev) ||
    item.rev < 0 ||
    !item.data
  )
    throw Error('Invalid record.')

  if (item.kind === 'job' && validJob(item.data)) return item
  if (item.kind === 'profile') {
    const d = item.data
    if (
      item.id === 'profile' &&
      [d.name, d.target, d.field].every(short) &&
      d.name.trim() &&
      Number.isSafeInteger(d.goal) &&
      d.goal >= 1 &&
      d.goal <= 100 &&
      ['student', 'professional'].includes(d.stage)
    )
      return item
  }
  if (item.kind === 'contact') {
    const d = item.data
    if (
      [d.name, d.company, d.role, d.next].every(short) &&
      d.name.trim() &&
      validDay(d.due) &&
      validLogo(d.logo) &&
      emailOK(d.email) &&
      urlOK(d.url) &&
      typeof d.notes === 'string' &&
      d.notes.length <= 5000
    )
      return item
  }
  if (
    item.kind === 'resume' &&
    typeof item.data.name === 'string' &&
    item.data.name.trim() &&
    item.data.name.length <= 100
  ) {
    readResume(item.data.doc)
    return item
  }
  throw Error('Check the required fields, email address and job link.')
}
export function applyOperation(all: RecordItem[], { item, action }: Operation): RecordItem[] {
  validateRecord(item)
  const prev = all.find((v) => v.id === item.id && v.kind === item.kind)
  if ((prev?.rev ?? 0) !== item.rev || (!prev && action === 'remove')) throw Error(conflict)
  const rest = all.filter((v) => v !== prev)
  if (action === 'remove') {
    if (item.kind === 'resume' && rest.some((v) => v.kind === 'job' && v.data.resumeId === item.id))
      throw Error(linked)
    return rest
  }
  if (
    item.kind === 'job' &&
    item.data.resumeId &&
    !all.some((v) => v.kind === 'resume' && v.id === item.data.resumeId)
  )
    throw Error(gone)
  if (item.kind === 'resume' && prev) throw Error('Save a new version to keep the original.')
  return [{ ...item, rev: item.rev + 1, updated: new Date().toISOString() }, ...rest]
}
