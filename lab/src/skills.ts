import { profiles, type Template } from './model'
export type SkillLine = { label: string; value: string }
export function skillLine(line: string): SkillLine {
  const match = line.match(/^([^:\n]{0,70}): ?(.*)$/)
  return match && !/^https?$/i.test(match[1])
    ? { label: match[1], value: match[2] }
    : { label: '', value: line }
}
export const skillText = (rows: SkillLine[]) => rows.map((r) => r.label + ': ' + r.value).join('\n')

// Only classify plain lists. Explicit categories and their wording belong to the author.
export function groupSkills(raw: string, t: Template) {
  const categories = profiles[t].categories
  const lines = raw
    .split('\n')
    .map((l) => l.replace(/^[•·◦\-–]\s*/, '').trim())
    .filter(Boolean)
  if (lines.some((l) => skillLine(l).label)) {
    // A wrapped category from a PDF can continue onto a second row.
    const first = lines.findIndex((l) => !!skillLine(l).label)
    return lines
      .reduce<string[]>((acc, l, i) => {
        if (i > first && !skillLine(l).label) acc[acc.length - 1] += ' ' + l
        else acc.push(l)
        return acc
      }, [])
      .join('\n')
  }
  const terms = lines.flatMap((line) => line.split(/\s*(?:,|;|\||·)\s*/)).filter(Boolean)
  if (!terms.length) return ''
  const groups = new Map<string, string[]>()
  for (const term of terms) {
    const business = t === 'Elegant' || t === 'Business' || t === 'Modern',
      general = t === 'All-Rounder',
      engineering = t === 'Jake’s' || t === 'Versatile' || t === 'All-Rounder'
    let key = 'Other'
    if (
      /\b(?:english|spanish|french|mandarin|german|japanese|hindi|arabic|portuguese|italian|urdu|korean|chinese)\b/i.test(
        term,
      )
    )
      key = 'Languages'
    else if (/\b(?:certifi\w+|pmp|cfa|cpa|series [0-9]+|cma|frm|six sigma)\b/i.test(term))
      key = 'Certifications'
    else if (
      engineering &&
      /^(?:python|java|javascript|c|go|swift|ruby|kotlin|rust|r|sql|typescript|scala|matlab|bash|html|css|php|dart|haskell|julia)\b/i.test(
        term,
      )
    )
      key = categories[0]
    else if (
      general &&
      /mysql|postgres|mariadb|mongodb|dynamodb|redis|sqlite|snowflake|bigquery/i.test(term)
    )
      key = 'Databases'
    else if (
      general &&
      /modeling|analysis|management|planning|finance|financial|excel|research|budget|operations|forecast/i.test(
        term,
      )
    )
      key = 'Business'
    else if (
      engineering &&
      /pytorch|tensorflow|scikit|llm|machine learning|deep learning|nlp|pandas|numpy|xgboost|transformers|embeddings/i.test(
        term,
      )
    )
      key = t === 'Jake’s' ? 'AI/ML' : general ? 'Frameworks & Libraries' : 'Data & ML'
    else if (
      (t === 'Jake’s' || general) &&
      /react|django|flask|spring|node|angular|express|next\.?js|fastapi|vue|\.net/i.test(term)
    )
      key = general ? 'Frameworks & Libraries' : 'Frameworks'
    else if (
      t === 'Versatile' &&
      /regression|test|statistics|simulation|inference|time series/i.test(term)
    )
      key = 'Statistics'
    else if (t === 'Simple' && /interview|experiment|usability|research|a\/b/i.test(term))
      key = 'Research'
    else if (
      t === 'Simple' &&
      /product|growth|roadmap|pricing|priorit|discovery|activation|retention/i.test(term)
    )
      key = 'Product'
    else if (
      business &&
      /modeling|analysis|acquisition|strategy|valuation|diligence|forecast|lbo|dcf|research|m&a|management|budget|accounting/i.test(
        term,
      )
    )
      key = categories[1]
    else if (
      t === 'Standard' &&
      /management|leadership|planning|scrum|kanban|agile|scheduling|risk/i.test(term)
    )
      key = categories[0]
    else if (
      /sql|python|reporting|dashboard|excel|analytics|looker|tableau|power ?bi|amplitude|mixpanel|matlab|bigquery|visualization/i.test(
        term,
      )
    )
      key = business ? categories[0] : engineering ? categories[3] : 'Analytics'
    else if (
      /aws|cloud|docker|kubernetes|git|linux|redis|kafka|azure|postgres|jira|asana|notion|slack|miro|figma|confluence|java|powerpoint|capital iq|bloomberg|factset|pitchbook|salesforce|microsoft|sap|node|terraform|spark|snowflake/i.test(
        term,
      )
    )
      key = business ? categories[0] : t === 'Standard' ? 'Platforms' : categories[3]
    const values = groups.get(key) ?? []
    values.push(term)
    groups.set(key, values)
  }
  const order = new Set([...categories, ...groups.keys()])
  return skillText(
    [...order]
      .filter((k) => groups.has(k))
      .map((label) => ({ label, value: groups.get(label)!.join(', ') })),
  )
}
