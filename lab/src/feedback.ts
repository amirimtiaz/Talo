import { linkFor, type Locator, type Resume } from './model'

export type Advice = { reason: string; rewrite: string }
export type ReviewBullet = (input: {
  bullet: string
  role: string
  target: string
  signal: AbortSignal
}) => Promise<Advice>
export type Finding = {
  ref: Locator
  bullet: string
  company: string
  role: string
  issue: string
  why: string
  rewrite: string
  outcome: boolean
  weak: boolean
  long: boolean
  number: boolean
  words: number
  action: boolean
  clear: boolean
  score: number
  opener: string
  repeated: boolean
  duplicate?: { company: string; ref: Locator; bullet: string }
  measures: string[]
}

// Hand-labeled synthetic examples only. A small weighted word classifier
// predicts whether a bullet describes a result or describes activity alone.
const training = [
  [
    'Cut shipping times by two days',
    'Reduced customer churn from 10% to 5%',
    'Tripled weekly sales',
    'Brought repeat orders up by 10%',
    'Grew adoption to 800 users',
    'Increased usage across three regions',
    'Expanded adoption to four cities',
    'Raised annual revenue by $50k',
    'Redesigned checkout, improving conversion by 6%',
    'Decreased latency by 45%',
    'Fixed a billing bug that saved $12,000',
    'Streamlined workflows and saved six hours weekly',
    'Built a tool that removed a manual step',
    'Created alerts that prevented downtime',
    'Replaced manual exports, saving two hours each day',
    'Improved customer satisfaction',
    'Won first place in the competition',
    'Drove a 4% lift in conversion',
    'Recovered $20k in overcharges',
    'Lifted retention by 20%',
    'Eliminated duplicate records',
    'Reduced reporting time from days to minutes',
    'Built a tool used by 200 students',
    'Automated the process, freeing up staff time',
    'Increased paid conversions by 18%',
    'Boosted onboarding completion by 25%',
    'Grew it to 50 monthly users',
    'Led a pilot that cut support calls',
    'Improved rankings and lowered costs',
    'Generated $5k in new revenue',
    'Helped reduce delivery delays by 15%',
  ],
  [
    'Responsible for marketing analysis',
    'Prepared financial reports',
    'Developed new features in Python',
    'Conducted 20 interviews',
    'Reviewed submissions monthly',
    'Worked on an onboarding flow',
    'Managed a team of five analysts',
    'Coordinated with engineering teams',
    'Built a tracking spreadsheet',
    'Led project planning sessions',
    'Helped with design',
    'Maintained a dashboard for 200 accounts',
    'Trained staff on new tools',
    'Created a guide for teams',
    'Supported 4 customers',
    'Partnered with designers',
    'Analyzed engagement data',
    'Wrote documentation',
    'Ran quality checks on reports',
    'Presented findings to leadership',
    'Defined priorities for the roadmap',
    'Researched trends in the industry',
    'Built an app for students',
    'Ran ten workshops',
    'Analyzed sales to improve conversions',
    'Designed a product to increase usage',
    'Worked on improving the upgrade flow',
    'Organized events',
    'Prepared a budget of $50k',
    'Proposed a way to reduce costs',
    'Tracked retention and activation',
  ],
]
function terms(s: string) {
  return (
    s
      .toLowerCase()
      .replace(
        /\b(?:to|for|towards|on)\s+(improv\w*|increas\w*|sav\w*|reduc\w*|cut\w*|boost\w*)/g,
        'objective',
      )
      .replace(/\bcutting\b/g, 'cut')
      .replace(/\b(?:doubl|tripl)(ed|ing)/g, 'tripled')
      .replace(/\bgrew|growing\b/g, 'grew')
      .replace(/\brecov(?:ered|ering)/g, 'recovered')
      .replace(/increas\w+/g, 'increased')
      .replace(/reduc\w+/g, 'reduced')
      .replace(/improv\w+/g, 'improved')
      .match(/[a-z]+/g) ?? []
  )
}
const groups = training.map((group) => group.map((v) => new Set(terms(v))))
const weights = new Map<string, number>()
for (const word of new Set(groups.flatMap((group) => group.flatMap((words) => [...words])))) {
  const hits = groups.map((group) => group.filter((words) => words.has(word)).length)
  weights.set(word, Math.log((hits[0] + 0.5) / (hits[1] + 0.5)))
}
export function predictsOutcome(bullet: string) {
  // A goal or forecast is not necessarily an observed result.
  const observed = bullet
    .split(/[,;] (?!\d)|\b(?:but|and)\b/i)
    .filter(
      (s) =>
        !/\b(?:aim(?:s|ed|ing)?|expect(?:ed|ing)?|target(?:ed|ing)?|goals?|forecast(?:ed)?|would|could|might|hoped|projected|predict(?:ed)?|potential|proposed|trying|planned|never|not|didn['’]t|failed to|intended|designed to|will)\b/i.test(
          s,
        ),
    )
    .join(' ')
    .replace(
      /\b(?:to|toward[s]?|on|for|of)\s+(?:help\s+)?(?:improv|increas|sav|reduc|cut|boost|grow|lift|expand|decreas|recover|eliminat|doubl|tripl|rais|generat|driv)\w*/gi,
      '',
    )
  if (
    /\b(?:rose|fell|dropped by|went from|climbed|lowered|lifted|halved|prevented|eliminated|adopted by|used by|resulted in|led to|enabled|unblocked|secured|won|shipped to|qualified for|informed|prompted|led \w+ to|saved|recovered|avoided|decreased|boosted|earned|grew|increased|reduced|cut|raised|improved|increasing|reducing|saving|lowering|recovering|improving|cutting)\b/i.test(
      observed,
    )
  )
    return true
  const ignore =
    /^(a|an|the|to|they|it|that|this|by|in|and|for|after|up|from|across|of|off|during|before|with|as|per|over|on|into|or|new|each|at|user|users|customer|team|customer|hours|time|days|first|monthly|weekly|billing|records|six|one|two|orders|sales|companies|regions|data|support|monthly|manual|step|work|usage|churn|retention|activation|conversion|adoption|staff|costs|revenue|product|pilot|was|launch|took|created|built|tool|today)$/
  const hits = [...new Set(terms(observed))]
    .filter((w) => !ignore.test(w))
    .map((w) => weights.get(w) ?? 0)
  // Prefer distinctive terms over background vocabulary shared by both classes.
  return hits.some((w) => w >= 1) && hits.reduce((s, w) => s + (w > 0 ? w : w * 0.16), 0) >= 0.4
}

const weakStart =
  /^(?:worked (?:on|with)|was (?:responsible for|tasked with)|responsible for|duties included|in charge of|assisted (?:on|in|with)|helped (?:to )?|participated in|involved in|i (?:was|am)|tasked with)\b/i
const stronger: Record<string, string> = {
  creating: 'Created',
  building: 'Built',
  writing: 'Wrote',
  running: 'Ran',
  managing: 'Managed',
  maintaining: 'Maintained',
  improving: 'Improved',
  developing: 'Developed',
  designing: 'Designed',
  organizing: 'Organized',
  tracking: 'Tracked',
  implementing: 'Implemented',
  analyzing: 'Analyzed',
  delivering: 'Delivered',
  planning: 'Planned',
  testing: 'Tested',
  launching: 'Launched',
  preparing: 'Prepared',
  coordinating: 'Coordinated',
  reducing: 'Reduced',
  increasing: 'Increased',
  streamlining: 'Streamlined',
  automating: 'Automated',
  leading: 'Led',
  supporting: 'Supported',
}
export function suggest(input: string) {
  let text = input.trim().replace(/^I\s+(?=[a-z]+ed\b|built\b|wrote\b|led\b)/i, '')
  text = text
    .replace(
      /^(?:worked on|responsible for|was responsible for|duties included|tasked with|in charge of) (\w+)\b/i,
      (original, v: string) => stronger[v.toLowerCase()] ?? original,
    )
    .replace(/^helped to /i, 'Helped ')
    .replace(/\bin order to\b/gi, 'to')
    .replace(/\bon a (daily|weekly|monthly) basis\b/gi, '$1')
    .replace(/\b(a total of|successfully|effectively|proactively|various|actually|really)\s+/gi, '')
    .replace(
      /\bwas able to (build|create|write|design|develop|launch|reduce|increase)\b/gi,
      (_, verb: string) =>
        ({
          build: 'built',
          create: 'created',
          write: 'wrote',
          design: 'designed',
          develop: 'developed',
          launch: 'launched',
          reduce: 'reduced',
          increase: 'increased',
        })[verb.toLowerCase()] ?? verb,
    )
    .replace(/ +/g, ' ')
    .trim()
  if (!text) return input
  return text[0].toUpperCase() + text.slice(1)
}
// Match quantities separately from years, version numbers and identifiers like B2B.
const amounts =
  /(?<![\w.])(?:[+−-]?[$£€]?\d+(?:,\d{3})*(?:\.\d+)?(?:[kKmMbB](?:n)?\b|[xX](?!\w)|%|\+|×|(?=\b))|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|doubled|tripled|halved|hundreds|thousands|millions)\b)/gi
function measures(text: string) {
  return Array.from(text.matchAll(amounts))
    .filter((m) => {
      if (
        /^(?:19|20)\d\d$/.test(m[0]) &&
        !/^\s+(?:users|requests|customers|clients|records|accounts)\b/i.test(
          text.slice(m.index! + m[0].length),
        )
      )
        return false
      return !/\b(?:version|python|java|node|sql server|office|windows|excel|react|phase|q|fy)\s*$/i.test(
        text.slice(0, m.index),
      )
    })
    .map((m) => m[0])
}
// Compare a multiset rather than the order, so result-first rewrites keep their metrics.
export function metricChanges(before: string, after: string) {
  const values = (s: string) => Array.from(s.matchAll(amounts), (m) => m[0])
  const added = values(after),
    removed: string[] = []
  for (const v of values(before)) {
    const i = added.findIndex((n) => n.toLowerCase() === v.toLowerCase())
    if (i === -1) removed.push(v)
    else added.splice(i, 1)
  }
  return { added, removed }
}
const questionBank: [RegExp, string][] = [
  [
    /roadmap|prioriti[sz]|backlog/i,
    'Which item moved up or off the roadmap because of your work? Name the decision and the customer problem it addressed.',
  ],
  [
    /dashboard|report|\bdata\b|\bsql\b|analysis|dataset/i,
    'Who used the analysis, and what decision did it change? If it saved time, compare the old and new turnaround.',
  ],
  [
    /pricing|revenue|sales|clients?|marketing|campaign/i,
    'Did the work win a customer, shorten a sales cycle or change a buying decision? Pick one outcome you can verify.',
  ],
  [
    /budget|forecast|financial|costs?|audit|investment/i,
    'Which spending or investment decision did this inform? If you measured it, give the savings or change in forecast accuracy.',
  ],
  [
    /workshop|coach|mentor|train|teach|tutor/i,
    'What could participants do afterward? Name something they shipped, a skill they demonstrated or a milestone they reached.',
  ],
  [
    /feature|design|research|interviews|tickets|surveys?|experiment|a\/b/i,
    'What did you learn, and which design or launch decision changed as a result?',
  ],
  [
    /automat|software|engineer|\bapi\b|system|deploy|service|infrastructure/i,
    'What changed for the people using this system? Compare reliability, processing time or cost if you measured it.',
  ],
  [
    /operat|workflow|process|coordinat|teams?|meeting/i,
    'Which handoff, bottleneck or delay did you resolve? Name who could move forward because of it.',
  ],
]
// Broad English action cues. Uncommon verbs can still need human judgment.
const verbs = new Set(
  'achieve advance advise analy[sz]e analyze architect assess assist audit automate bring brought build built capture choose chose co-author co-founded co-led coach coled collaborate collect conduct consolidate construct contribute coordinate create cut define deliver deploy design develop diagnose direct draw drew drive drove earn edit enable engineer establish evaluate execute expand facilitate find fix forecast found fund fundraise gave generate give grew grow guide handle head hire host identify implement improve increase innovate introduce launch lead led made maintain make manage meet mentor met model monitor negotiate operate organize oversaw oversee own partner perform plan prepare present process produce provide publish put ran rebuild rebuilt recruit redesign reduce release report represent research resolve retain review roll run save scale schedule secure seek sell serve set ship sold speak spearhead spoke start streamline supervise support sustain take taught teach test took track train translate uncover validate win won work write wrote'.split(
    ' ',
  ),
)
export function inspect(
  bullet: string,
  company = '',
  role = '',
  ref: Locator = { section: 'experience' },
): Finding {
  const v = bullet.trim(),
    words = v ? v.split(/\s+/).length : 0
  const weak = weakStart.test(v) || /^(?:duties|assisted|i |worked |helped )/i.test(v)
  const opener = v.match(/^[a-z-]+/i)?.[0].toLowerCase() ?? ''
  const numbers = measures(v),
    number = numbers.length > 0,
    long = words > 28
  const outcome = predictsOutcome(v),
    rewrite = suggest(v)
  const action = !weak && (verbs.has(opener) || /^[a-z-]{2,}ed$/.test(opener))
  const clear = words >= 5 && !long && (weak || v === rewrite)
  const score = Number(action) * 30 + Number(outcome) * 30 + Number(number) * 20 + Number(clear) * 20
  let issue = 'Strong bullet',
    why = 'The action, result and scale are clear. Make sure the outcome reflects your contribution.'
  if (weak || !action) {
    issue = 'Lead with your contribution'
    why = weak
      ? 'Replace the generic opening with what you personally did. Keep shared credit if you supported someone else.'
      : 'Start with a specific action you took, then name what you delivered and who benefited.'
  } else if (long) {
    issue = 'Trim this bullet'
    why =
      'At ' +
      words +
      ' words, this covers a lot. Keep the action and strongest result together. Move a separate accomplishment to its own bullet.'
  } else if (words < 5) {
    issue = 'Add specific detail'
    why = 'Name what you delivered, who used it and what changed.'
  } else if (!outcome) {
    issue = 'Show what changed'
    const prompt =
      questionBank.find(([pattern]) => pattern.test(v))?.[1] ??
      'What changed for a person, team or customer because of this work? A decision or a concrete improvement counts.'
    why = (number ? '“' + numbers[0] + '” shows scale. ' : '') + prompt
  } else if (!number) {
    issue = 'Add evidence'
    why =
      'You describe a result. Can you support it with a count, a time saved or a before-and-after comparison? Keep it qualitative if you lack reliable numbers.'
  } else if (rewrite !== v) {
    issue = 'Tighten the wording'
    why = 'Keep the action and evidence. Remove words that repeat the same idea.'
  }
  return {
    ref,
    company,
    role,
    bullet,
    issue,
    why,
    weak,
    long,
    number,
    outcome,
    rewrite,
    action,
    clear,
    score,
    words,
    opener,
    repeated: false,
    measures: numbers,
  }
}

function flagRepetition(findings: Finding[]) {
  const counts = new Map<string, number>()
  const index = new Map<string, number[]>()
  const signatures = findings.map((f) => {
    counts.set(f.opener, 1 + (counts.get(f.opener) || 0))
    return new Set(f.bullet.toLowerCase().match(/[\p{L}\p{N}%$]+/gu) ?? [])
  })
  findings.forEach((f, i) => {
    f.repeated = f.action && (counts.get(f.opener) ?? 0) >= 3
    const matches = new Map<number, number>()
    for (const t of signatures[i]) {
      const prior = index.get(t) ?? []
      for (const j of prior) matches.set(j, 1 + (matches.get(j) ?? 0))
      prior.push(i)
      index.set(t, prior)
    }
    for (const [j, n] of matches) {
      const size = Math.max(signatures[i].size, signatures[j].size)
      if (n === size || (n >= 7 && n / size >= 0.85)) {
        const prev = findings[j]
        f.duplicate = { company: prev.company, ref: prev.ref, bullet: prev.bullet }
        f.issue = 'Differentiate similar bullets'
        f.why =
          'This closely matches another bullet at ' +
          prev.company +
          '. Highlight a distinct decision, audience or result, or keep just one.'
        break
      }
    }
    if (!f.duplicate && f.repeated && f.issue === 'Strong bullet') {
      f.issue = 'Vary the opening'
      f.why =
        'You start ' +
        counts.get(f.opener) +
        ' bullets with “' +
        f.bullet.trim().split(/\s+/)[0] +
        '”. Choose a verb that distinguishes the work you did here.'
    }
  })
}

export function analyze(doc: Resume, pages = 1) {
  const findings: Finding[] = []
  for (const s of doc.sections) {
    if (s.id === 'education' || s.kind === 'text') continue
    for (const item of s.items)
      item.bullets.forEach((b, index) => {
        if (b.trim())
          findings.push(
            inspect(b, item.title || s.title, item.role, { section: s.id, entry: item.id, index }),
          )
      })
  }
  flagRepetition(findings)
  const fraction = (fn: (f: Finding) => boolean) =>
    findings.length ? Math.round((100 * findings.filter(fn).length) / findings.length) : 0
  const sections = doc.sections.filter((s) =>
    s.kind === 'text'
      ? s.text.trim()
      : s.items.some((i) => i.title.trim() || i.bullets.some((b) => b.trim())),
  )
  const jobs =
    sections
      .find((s) => s.id === 'experience')
      ?.items.filter((i) => i.title || i.role || i.dates || i.bullets.some(Boolean)) ?? []
  const missing = jobs.find((i) => !i.role.trim() || !i.dates.trim() || !i.title.trim())
  const person = { section: 'person' }
  const contacts = doc.person.contacts.map(linkFor)
  const checks: { label: string; ok: boolean; ref?: Locator }[] = [
    { label: 'Full name', ok: !!doc.person.name.trim(), ref: person },
    { label: 'Email address', ok: contacts.some((c) => /^mailto:\S+@\S+\.\S+$/i.test(c)), ref: person },
    {
      label: 'Phone number',
      ok: contacts.some((c) => /^tel:/i.test(c) && c.replace(/\D/g, '').length >= 7),
      ref: person,
    },
    {
      label: 'Education or work history',
      ok: sections.some((s) => s.id === 'experience' || s.id === 'education'),
      ref: { section: 'education' },
    },
    { label: 'Two or more filled sections', ok: sections.length >= 2, ref: { section: 'experience' } },
    {
      label: 'Employer, role and dates',
      ok: jobs.length > 0 && !missing,
      ref: { section: 'experience', entry: missing?.id },
    },
    {
      label: 'Up to two pages at 9.5 pt or larger',
      ok: !!sections.length && pages <= 2 && doc.style.bodySize >= 9.5,
    },
  ]
  const criteria = [
    {
      label: 'Outcomes',
      value: fraction((f) => f.outcome),
      weight: 30,
      detail: 'Share of bullets with a likely result. A target or task alone does not count.',
    },
    {
      label: 'Ownership',
      value: fraction((f) => f.action),
      weight: 20,
      detail: 'Share starting with a specific action, without an indirect opening.',
    },
    {
      label: 'Evidence',
      value: fraction((f) => f.number),
      weight: 15,
      detail:
        'Share with a quantity or comparison. A count can show scale even when the result is qualitative.',
    },
    {
      label: 'Clarity',
      value: fraction((f) => f.clear),
      weight: 10,
      detail: 'Share with 5–28 words and no extra phrasing to trim.',
    },
    {
      label: 'Variety',
      value: fraction((f) => !f.duplicate && !f.repeated),
      weight: 10,
      detail: 'Share with distinct wording and an opening verb used fewer than three times.',
    },
    {
      label: 'Structure',
      value: Math.round((100 * checks.filter((c) => c.ok).length) / checks.length),
      weight: 15,
      detail: 'Share of the document checks passed below.',
    },
  ]
  const score = Math.round(criteria.reduce((n, c) => n + (c.value * c.weight) / 100, 0))
  const rank = (f: Finding) =>
    f.duplicate
      ? 0
      : f.weak && f.rewrite !== f.bullet
        ? 1
        : !f.action
          ? 2
          : !f.outcome
            ? 3
            : f.issue === 'Strong bullet'
              ? 6
              : f.repeated
                ? 5
                : 4
  findings.sort((a, b) => rank(a) - rank(b) || a.score - b.score)
  return {
    findings,
    score,
    criteria,
    checks,
    count: findings.filter((f) => f.issue !== 'Strong bullet').length,
  }
}
export type Report = ReturnType<typeof analyze>
