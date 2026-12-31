import { today, type Application, type Job, type StageCRM, type Person } from './records'

export function shift(day: string, distance: number) {
  const d = new Date(day + 'T12:00:00')
  d.setDate(d.getDate() + distance)
  return today(d)
}
export const weekStart = (day: string) => shift(day, -((new Date(day + 'T12:00:00').getDay() + 6) % 7))
export const dayLabel = (day: string, full = false) =>
  new Date(day + 'T12:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(full ? { weekday: 'short' } : {}),
    ...(day.slice(0, 4) !== today().slice(0, 4) ? { year: 'numeric' } : {}),
  })
export const tracked = (a: Application) =>
  a.data.added ||
  (Number.isFinite(Date.parse(a.updated)) ? today(new Date(a.updated)) : a.data.applied || today())
// A job can be added directly at any stage. Never count an old updated timestamp as a submission.
export function atStage(a: Application, stage: StageCRM, day = today()): Job {
  const data = { ...a.data, stage, added: tracked(a) }
  if (stage !== 'Closed') {
    data.outcome = ''
    data.archivedFrom = ''
  } else if (a.data.stage !== 'Closed') data.archivedFrom = a.data.stage
  if (stage === 'Saved') return { ...data, applied: '', interviewed: '', offered: '' }
  if (
    stage !== 'Closed' &&
    !data.applied &&
    (a.rev === 0 || a.data.stage === 'Saved' || a.data.stage === 'Closed')
  )
    data.applied = day
  if (stage === 'Interview' && !data.interviewed) data.interviewed = day
  if (stage === 'Offer' && !data.offered) data.offered = day
  if (stage === 'Applied') {
    data.interviewed = ''
    data.offered = ''
  }
  if (stage === 'Interview') data.offered = ''
  return data
}
export function reached(j: Job) {
  const stage = j.stage === 'Closed' ? j.archivedFrom : j.stage
  if (stage === 'Offer' || j.offered || ['Accepted', 'Declined'].includes(j.outcome || '')) return 3
  if (stage === 'Interview' || j.interviewed) return 2
  return stage === 'Applied' || j.applied ? 1 : 0
}
export const bucketNames = ['Tracked', 'Applied', 'Interview+', 'Offers'] as const
export function funnel(jobs: Application[], days: number, now = today()) {
  const from = days ? shift(now, 1 - days) : ''
  const cohort = jobs.filter((a) => tracked(a) >= from && tracked(a) <= now)
  const groups = bucketNames.map((label, i) => ({
    label,
    items: cohort.filter((a) => reached(a.data) >= i),
  }))
  return groups.map(({ label, items }, i) => ({
    label,
    items,
    total: items.length,
    ratio:
      !i || !groups[i - 1].items.length
        ? null
        : Math.round((items.length * 100) / groups[i - 1].items.length),
  }))
}
export function weekly(jobs: Application[], day = today()) {
  const start = weekStart(day)
  return Array.from({ length: 7 }, (_, i) => {
    const d = shift(start, i)
    return { day: d, items: jobs.filter((j) => j.data.applied === d && d <= day) }
  })
}
export type TaskItem = Person | Application
export const personName = (p: TaskItem) => (p.kind === 'contact' ? p.data.name : p.data.contact)
export const actionText = (v: TaskItem) =>
  v.data.next || (personName(v) ? 'Follow up with ' + personName(v) : v.data.role)
export const scheduled = (jobs: Application[], people: Person[]) =>
  [...jobs.filter((x) => x.data.stage !== 'Closed'), ...people]
    .filter((x) => x.data.due || x.data.next.trim())
    .sort((a, b) => (a.data.due || 'z').localeCompare(b.data.due || 'z'))
export const initials = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?'
export const calendarGrid = (month: string) => {
  const first = weekStart(month.slice(0, 7) + '-01')
  return Array.from({ length: 42 }, (_, idx) => shift(first, idx))
}
export const shiftMonth = (day: string, delta: number) => {
  const d = new Date(day.slice(0, 7) + '-01T12:00:00')
  d.setMonth(d.getMonth() + delta)
  return today(d)
}
export function jobCSV(jobs: Application[], versions: { id: string; data: { name: string } }[]) {
  const rows = [
    [
      'Company',
      'Role',
      'Stage',
      'Outcome',
      'Location',
      'Posting',
      'Added',
      'Applied',
      'Interview stage',
      'Offer',
      'Contact',
      'Email',
      'Next step',
      'Follow-up date',
      'Resume',
      'Notes',
      'Job description',
      'Outreach draft',
      'Practice notes',
    ],
    ...jobs.map((a) => {
      const j = a.data
      return [
        j.company,
        j.role,
        j.stage,
        j.outcome,
        j.location,
        j.url,
        tracked(a),
        j.applied,
        j.interviewed,
        j.offered,
        j.contact,
        j.email,
        j.next,
        j.due,
        versions.find((v) => v.id === j.resumeId)?.data.name,
        j.notes,
        j.description,
        j.outreach,
        j.prep,
      ]
    }),
  ]
  return (
    '\ufeff' +
    rows
      .map((r) =>
        r
          .map(
            (s) =>
              '"' + ((/^\s*[=+@-]/.test(s || '') ? "'" : '') + (s || '')).replaceAll('"', '""') + '"',
          )
          .join(','),
      )
      .join('\r\n')
  )
}
