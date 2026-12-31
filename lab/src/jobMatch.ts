import type { Finding } from './feedback'
import type { Resume, Locator } from './model'

// Phrase boundaries keep SQL apart from NoSQL, Java apart from JavaScript, and C# apart from C++.
const vocabulary = [
  'Product discovery|customer discovery',
  'Product management|product manager|product managers',
  'Project management|project manager',
  'Program management|program manager',
  'Roadmaps|roadmap|roadmapping',
  'Product strategy',
  'Prioritization|prioritizing|prioritize',
  'Requirements|requirements gathering',
  'Market research',
  'Product analytics',
  'Product launches|product launch',
  'Go-to-market|gtm',
  'User research|customer research|user interviews|customer interviews',
  'User experience|ux',
  'User interface|ui',
  'A/B testing|a/b tests|a/b test|ab testing|split testing',
  'Experimentation|experiments|experiment design|experimental design',
  'Retention',
  'Activation',
  'Conversion|conversions',
  'Growth',
  'Payments|payment',
  'SaaS',
  'B2B',
  'B2C',
  'E-commerce|ecommerce',
  'Agile',
  'Scrum',
  'Jira',
  'Confluence',
  'Figma',
  'Prototyping|prototypes|prototype',
  'Accessibility|wcag|accessible design',
  'Design systems|design system',
  'Interaction design',
  'Illustrator|adobe illustrator',
  'Usability testing|usability tests',
  'Clinical research',
  'Patient care',
  'Inventory management',
  'Logistics',
  'ERP',
  'SAP',
  'Investment banking',
  'Mergers and acquisitions|m&a',
  'Consulting',
  'Change management',
  'Vendor management',
  'Team management',
  'Public speaking',
  'Amplitude',
  'Mixpanel',
  'Google Analytics|ga4',
  'Looker',
  'Notion',
  'Data analysis|data analytics|analyzed data|analyzing data',
  'Data visualization|data visualisation',
  'Dashboards|dashboard',
  'ETL|extract transform load',
  'Data pipelines|data pipeline',
  'Data modeling|data modelling',
  'Business intelligence',
  'SQL|structured query language',
  'NoSQL',
  'PostgreSQL|postgres',
  'MySQL',
  'Snowflake',
  'BigQuery',
  'Excel|spreadsheets in excel',
  'Power BI|powerbi',
  'Tableau',
  'PowerPoint',
  'Python',
  'Pandas',
  'NumPy',
  'R',
  'Statistics|statistical analysis',
  'Regression|regression analysis',
  'Forecasting|forecast|forecasts',
  'Machine learning|ml',
  'Artificial intelligence|ai',
  'Generative AI|genai|gen ai',
  'LLMs|llm|large language model|large language models',
  'NLP|natural language processing',
  'PyTorch',
  'TensorFlow',
  'Java',
  'JavaScript|js',
  'TypeScript|ts',
  'C++',
  'C#',
  'Go|golang',
  'Rust',
  'Swift',
  'Kotlin',
  'Ruby',
  'React|react.js|reactjs',
  'Node.js|nodejs',
  'Next.js|nextjs',
  'Vue|vue.js',
  'Angular',
  'HTML|html5',
  'CSS|css3',
  'REST|restful',
  'APIs|api',
  'Git',
  'GitHub',
  'CI/CD|continuous integration',
  'Docker',
  'Kubernetes|k8s',
  'Linux',
  'Terraform',
  'AWS|amazon web services',
  'Azure',
  'Google Cloud|gcp',
  'Cloud computing',
  'System design',
  'Cybersecurity',
  'Financial modeling|financial modelling',
  'Accounting',
  'Valuation',
  'Due diligence',
  'Financial analysis',
  'Capital markets',
  'Budgeting|budget|budgets',
  'Risk management',
  'Portfolio management',
  'Auditing|audit',
  'Supply chain',
  'Operations',
  'Process improvement',
  'Procurement',
  'Salesforce',
  'CRM|customer relationship management',
  'Customer success',
  'Marketing',
  'Sales',
  'Lead generation',
  'Negotiation|negotiating',
  'Compliance',
  'Stakeholder management|stakeholder engagement',
  'Cross-functional|cross functionally',
  'Partnerships',
  'Leadership|team leadership',
  'Mentoring|mentorship|mentored|coached',
  'Communication|communications',
  'Presentation skills|presentations',
  'Collaboration|collaborate|collaborated',
  'Problem solving',
]
export const normalized = (s: string) =>
  ' ' +
  s
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, ' ')
    .trim() +
  ' '
export const matchers = vocabulary.map((row) => {
  const words = row.split('|')
  return { label: words[0], terms: words.map(normalized) }
})
export type JobTerm = {
  label: string
  kind: 'shown' | 'listed' | 'missing'
  ref?: Locator
  source?: string
}
export function matchJob(doc: Resume, findings: Finding[]): JobTerm[] {
  if (!doc.target.trim()) return []
  const target = normalized(
    doc.target.replace(/\bgo(?:ing)?[- ]to[- ]market\b/gi, 'GTM').replace(/\bgo\b|\br\b/g, ''),
  )
  const recognized = matchers.filter((row) => row.terms.some((term) => target.includes(term)))
  // Also recognize uncommon tools and specialties entered as a short comma-separated list.
  if (doc.target.trim().length <= 320 && /[,;\n]/.test(doc.target)) {
    for (const part of doc.target.split(/[,;\n]/)) {
      const label = part.trim()
      const term = normalized(label)
      if (
        !/^[a-zA-Z][a-zA-Z0-9+.#& -]{1,42}$/.test(label) ||
        label.split(/\s+/).length > 4 ||
        /\b(and|with|must|need|experience|to|we|you|required|skills|or|using|in|preferred)\b/i.test(
          label,
        ) ||
        recognized.some((r) => r.terms.some((t) => term.includes(t)))
      )
        continue
      recognized.push({ label, terms: [term] })
    }
  }
  const bullets = findings.map((f) => ({ text: normalized(f.bullet), f }))
  const entries = doc.sections.flatMap((s) =>
    s.kind === 'text'
      ? [{ text: normalized(s.text), ref: { section: s.id }, source: s.title }]
      : s.items.map((i) => ({
          text: normalized([i.role, i.title, ...(s.id === 'education' ? i.bullets : [])].join(' ')),
          ref: { section: s.id, entry: i.id },
          source: i.title || s.title,
        })),
  )
  return recognized.map(({ label, terms }) => {
    const has = ({ text }: { text: string }) => terms.some((t) => text.includes(t))
    const evidence = bullets.find(has)?.f
    if (evidence) return { label, kind: 'shown', ref: evidence.ref, source: evidence.company }
    const listed = entries.find(has)
    return listed
      ? { label, kind: 'listed', ref: listed.ref, source: listed.source }
      : { label, kind: 'missing' }
  })
}
