import {
  changeStage,
  exampleFor,
  isExample,
  ordered,
  section,
  supportsProjects,
  type Resume,
  type CareerStage,
  type Template,
  type Section,
} from './model'

export const industries = {
  engineering: ['Software engineering', 'Jake’s'],
  data: ['Data & analytics', 'Versatile'],
  product: ['Product management', 'Simple'],
  design: ['Design & UX', 'Custom'],
  finance: ['Finance & banking', 'Business'],
  strategy: ['Consulting & strategy', 'Elegant'],
  operations: ['Operations', 'Modern'],
  program: ['Program management', 'Standard'],
  general: ['General business', 'All-Rounder'],
  other: ['Other / mixed fields', 'Custom'],
} as const
export const years = ['Still studying', '0–2 years', '3–5 years', '6+ years'] as const
export const highlights = {
  balanced: 'A balanced overview',
  projects: 'Projects & portfolio',
  skills: 'Specialist skills',
  leadership: 'Leadership',
  custom: 'A layout I can build myself',
}
export type QuizAnswers = {
  industry: keyof typeof industries
  years: 0 | 1 | 2 | 3
  stage: CareerStage
  strength: 1 | 2 | 3
  focus: keyof typeof highlights
}
export function recommendedTemplate(a: QuizAnswers): Template {
  const choice = industries[a.industry][1]
  if (a.focus === 'custom' || (a.focus === 'projects' && !supportsProjects(choice))) return 'Custom'
  if (a.industry === 'general' && a.years === 3 && a.strength === 3 && a.focus !== 'projects')
    return 'Standard'
  return choice
}

export function recommend(doc: Resume, a: QuizAnswers, custom = false) {
  const template = custom ? 'Custom' : recommendedTemplate(a)
  const demo = isExample(doc)
  const example = exampleFor(template, a.stage)
  const next = demo ? example : changeStage(structuredClone(doc), a.stage)
  if (!demo && template !== doc.style.template) next.style = { ...example.style }
  const portfolio =
    ['product', 'design', 'engineering', 'data'].includes(a.industry) || a.focus === 'projects'
  const student = a.stage === 'student',
    strong = a.strength === 3
  // Only introduce empty, editable slots on an imported draft. No example achievements are transferred.
  const ensure = (id: string, title: string, kind: Section['kind'] = 'entries') => {
    if (
      next.sections.length < 30 &&
      !next.sections.some((s) => s.id === id || s.title.toLowerCase() === title.toLowerCase())
    )
      next.sections.push(section(id, title, [], kind))
  }
  if (student) ensure('education', 'Education')
  ensure('experience', student ? 'Work Experience' : 'Experience')
  if (portfolio) ensure('projects', 'Projects')
  if (a.focus === 'skills') ensure('skills', 'Skills', 'text')
  if (a.focus === 'leadership')
    ensure('leadership', student ? 'Extracurricular Activities & Leadership' : 'Leadership')
  const pick = ['projects', 'leadership', 'skills'].includes(a.focus)
    ? a.focus
    : portfolio
      ? 'projects'
      : a.strength === 1
        ? 'skills'
        : a.years === 3
          ? 'leadership'
          : 'experience'
  const priority = student
    ? ['education', 'experience', pick]
    : strong
      ? ['summary', 'experience', pick]
      : ['summary', pick, 'experience']
  if (portfolio) priority.push('projects')
  const rank = (s: Section) => {
    const r = priority.indexOf(s.id)
    return r < 0 ? priority.length : r
  }
  next.sections = [...next.sections].sort((a, b) => rank(a) - rank(b))
  if (template === 'All-Rounder' && pick === 'skills') next.manualOrder = true
  const result = ordered(next)
  const description = student
    ? 'Education comes first, then Work Experience.'
    : strong
      ? 'Your work history is a strength. Experience leads, following a summary if you have one.'
      : pick === 'experience'
        ? 'Start with your roles to show how your responsibilities have grown.'
        : 'Give ' +
          (pick === 'projects'
            ? 'your projects'
            : pick === 'skills'
              ? 'your skills'
              : 'your leadership') +
          ' more room near the top so recruiters see your strengths early.'
  const reason = portfolio
    ? 'Use the Projects section to show what you built and how it performed.'
    : template === 'Custom'
      ? 'You can tailor fonts and section order to your field.'
      : a.years === 3
        ? 'Use recent results to show the scale of your responsibilities.'
        : 'Lead each entry with the result that matters most to the role.'
  const rationale = {
    engineering: 'Pair each project with its stack and a measurable result.',
    data: 'Use Projects to connect your methods and tools to a decision the analysis changed.',
    product: 'Use Projects to connect a customer problem to a product change and its outcome.',
    design: 'Give each case study a project link, a design decision and a result for users.',
    finance: 'Highlight transactions, valuation work and the scale of your analysis.',
    strategy: 'Show the recommendation you made and how it changed a decision.',
    operations: 'Highlight improvements in cost, quality or delivery time.',
    program: 'Make the scope of each program and the outcome for customers easy to find.',
    general: reason,
    other: reason,
  }[a.industry]
  return {
    doc: result,
    template,
    demo,
    description,
    reason:
      a.focus === 'projects' && !['engineering', 'data', 'product', 'design'].includes(a.industry)
        ? reason
        : rationale,
    portfolio,
  }
}
