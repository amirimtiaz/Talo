import { type Application, type Job, today, type Snapshot } from './records'
import { shift } from './pipeline'

export function plan(j: Job, day = today()) {
  const suggestions = {
    Saved: ['Tailor your resume and check the application deadline', 1],
    Applied: ['Follow up about the hiring timeline', 7],
    Interview: ['Prepare two examples and a question for the team', 1],
    Offer: ['Confirm the decision deadline and compare the full package', 1],
    Closed: ['Write down one lesson from the process', 0],
  } as const
  const [task, delay] = suggestions[j.stage]
  let date = shift(j.stage === 'Applied' && j.applied ? j.applied : day, delay)
  if (date < day) date = day
  return { task: j.next || task, date: j.due || date }
}

export function focusJobs(input: Application[], day = today()) {
  const rank = (a: Job) =>
    a.due && a.due <= day
      ? 0
      : a.stage === 'Offer'
        ? 1
        : a.stage === 'Interview'
          ? 2
          : a.stage === 'Saved'
            ? 3
            : 4
  return input
    .filter((a) => a.data.stage !== 'Closed')
    .sort(
      ({ data: a }, { data: b }) =>
        rank(a) - rank(b) ||
        plan(a, day).date.localeCompare(plan(b, day).date) ||
        a.company.localeCompare(b.company),
    )
}
export function message(j: Job, sender: string) {
  const name = j.contact.trim().split(/\s+/)[0]
  const intro = name ? 'Hi ' + name + ',' : 'Hello,'
  const opening = {
    Saved:
      'I’m interested in the ' +
      j.role +
      ' role at ' +
      j.company +
      '. Could you share what the team would like the new hire to accomplish in the first few months?',
    Applied:
      'I applied for the ' +
      j.role +
      ' role at ' +
      j.company +
      ' and wanted to check on the hiring timeline. Is there anything else I can share to help with your review?',
    Interview:
      'I’m looking forward to speaking with the team about the ' +
      j.role +
      ' role at ' +
      j.company +
      '. Is there a particular project or topic you’d like me to prepare for our discussion?',
    Offer:
      'Thank you for offering me the ' +
      j.role +
      ' position at ' +
      j.company +
      '. Could you confirm the deadline for my decision and share the written details of the compensation package?',
    Closed:
      'Thank you for considering me for the ' +
      j.role +
      ' role at ' +
      j.company +
      '. If you have any feedback on my application, I’d appreciate it.',
  }
  return [intro, opening[j.stage], sender ? 'Best,\n' + sender : 'Thank you!'].join('\n\n')
}
export function prep(j: Job, resume?: Snapshot) {
  const corpus = (j.role + ' ' + (j.description || '')).toLowerCase()
  const q = [
    [
      /sql|analytics|data analyst|experiment/,
      'How would you check whether a change in a key metric was real or a data quality issue?',
    ],
    [
      /engineer|software|developer/,
      'Tell me about a technical decision where you had to trade speed for reliability. How did you test it?',
    ],
    [
      /design|research|figma/,
      'Describe a time user feedback changed a design decision. How did you validate the change?',
    ],
    [
      /banking|financ|invest|valuation/,
      'Which assumption in your analysis had the biggest effect on the recommendation, and how did you test it?',
    ],
    [
      /product|program|roadmap/,
      'When stakeholders wanted different outcomes, how did you decide what to ship first?',
    ],
    [
      /operations|supply chain/,
      'How did you identify a bottleneck, and what changed after you addressed it?',
    ],
  ] as const
  const question =
    q.find(([pattern]) => pattern.test(corpus))?.[1] ||
    'What was a difficult decision you made on a team, and what did you learn from the outcome?'
  const terms = new Set(
    corpus
      .match(/[a-z0-9+#]{3,}/g)
      ?.filter(
        (s) =>
          ![
            'the',
            'and',
            'for',
            'with',
            'you',
            'from',
            'are',
            'our',
            'your',
            'work',
            'this',
            'will',
            'that',
          ].includes(s),
      ),
  )
  const examples = resume?.data.doc.sections
    .flatMap((s) =>
      s.items.flatMap((it) =>
        it.bullets.map((text) => {
          const words = new Set(text.toLowerCase().match(/[a-z0-9+#]{3,}/g))
          return { text, company: it.title, score: [...words].filter((t) => terms.has(t)).length }
        }),
      ),
    )
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
  return { question, example: examples?.[0] }
}
export function calendarFile(item: Application) {
  const { due, company, role, next } = item.data
  const escape = (s: string) =>
    s
      .replaceAll('\\', '\\\\')
      .replace(/\r\n|\n|\r/g, '\\n')
      .replace(/[,;]/g, (m) => '\\' + m)
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Talo//Career Workspace//EN',
    'BEGIN:VEVENT',
    'UID:' + item.id + '-' + due + '@talo.local',
    'DTSTAMP:' + stamp,
    'DTSTART;VALUE=DATE:' + due.replaceAll('-', ''),
    'DTEND;VALUE=DATE:' + shift(due, 1).replaceAll('-', ''),
    'SUMMARY:' + escape(company + ' · ' + (next || 'Follow up')),
    'DESCRIPTION:' + escape(role),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
  return lines
    .map((line) => {
      let value = '',
        len = 0
      for (const c of line) {
        const n = new TextEncoder().encode(c).length
        if (len + n > 74) {
          value += '\r\n '
          len = 1
        }
        value += c
        len += n
      }
      return value
    })
    .join('\r\n')
}
