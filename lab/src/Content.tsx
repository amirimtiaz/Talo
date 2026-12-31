import { SectionGrip } from './LineTools'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Award,
  BriefcaseBusiness,
  ChevronDown,
  ChevronRight,
  Code2,
  FolderKanban,
  FileUp,
  GraduationCap,
  Layers3,
  Plus,
  Sparkles,
  Trash2,
  UserRound,
} from 'lucide-react'
import { skillLine, skillText, groupSkills } from './skills'
import {
  entry,
  sectionRank,
  moveSection,
  remapStyles,
  stageOf,
  experienceTitle,
  leadershipTitle,
  educationLabels,
  educationField,
  isEducation,
  section,
  uid,
  safeURL,
  profiles,
  type Section,
  type Resume,
  type Locator,
  type Template,
} from './model'

export type Update = (fn: (copy: Resume) => void, group?: string) => void
type Props = {
  importFile: () => void
  doc: Resume
  update: Update
  focus: Locator
  setFocus: (v: Locator) => void
  review: (v: Locator) => void
}
function move<T>(items: T[], pos: number, by: number) {
  if (pos + by >= 0 && pos + by < items.length) items.splice(pos + by, 0, ...items.splice(pos, 1))
}
function Actions({
  name,
  idx,
  count,
  up = true,
  down = true,
  shift,
  remove,
}: {
  name: string
  idx: number
  count: number
  up?: boolean
  down?: boolean
  shift: (by: number) => void
  remove: () => void
}) {
  return (
    <div className="tl-actions">
      {count > 1 && (
        <>
          <button disabled={!idx || !up} aria-label={'Move ' + name + ' up'} onClick={() => shift(-1)}>
            <ArrowUp />
          </button>
          <button
            aria-label={'Move ' + name + ' down'}
            disabled={idx === count - 1 || !down}
            onClick={() => shift(1)}
          >
            <ArrowDown />
          </button>
        </>
      )}
      <button aria-label={'Remove ' + name} className="tl-danger" onClick={remove}>
        <Trash2 />
      </button>
    </div>
  )
}
function Field({
  label,
  value,
  change,
  placeholder = '',
  limit = 1000,
  link = false,
}: {
  label: string
  value: string
  change: (s: string) => void
  placeholder?: string
  limit?: number
  link?: boolean
}) {
  return (
    <label className="tl-field">
      {label}
      <input
        value={value}
        maxLength={limit}
        placeholder={placeholder}
        onChange={(e) => change(e.target.value)}
      />
      {link && value.trim() && !safeURL(value) && (
        <small>Use https://, mailto: or tel: to make this link active.</small>
      )}
    </label>
  )
}
const icons: Record<string, typeof UserRound> = {
  education: GraduationCap,
  experience: BriefcaseBusiness,
  projects: FolderKanban,
  leadership: Award,
  skills: Code2,
}
export function Content({ doc, update, focus, setFocus, review, importFile }: Props) {
  const [add, setAdd] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = panel.current?.querySelector<HTMLElement>('[data-jump]')
    if (!el) return
    el.scrollIntoView({ block: 'nearest' })
    if (focus.index != null) el.focus({ preventScroll: true })
  }, [focus])
  const toggle = (section: string) => setFocus({ section: focus.section === section ? '' : section })
  const openPerson = focus.section === 'person'
  function addSection(kind: Section['kind'], id: string = uid(), title = 'New section') {
    update((d) => d.sections.push(section(id, title, [], kind)))
    setFocus({ section: id })
    setAdd(false)
  }
  return (
    <div className="tl-edit" ref={panel}>
      <button className="tl-import-button" onClick={importFile}>
        <FileUp size={18} />
        Import your resume
      </button>
      <div className="tl-between">
        <h2>Resume content</h2>
        <button className="tl-soft" onClick={() => setAdd(!add)} disabled={doc.sections.length >= 30}>
          <Plus size={16} />
          Add section
        </button>
      </div>
      {add && (
        <div className="tl-picker">
          {['experience', 'education', 'projects', 'leadership', 'summary', 'skills']
            .filter((id) => !doc.sections.some((s) => s.id === id))
            .map((id) => {
              const label =
                id === 'experience'
                  ? experienceTitle(stageOf(doc))
                  : id === 'leadership'
                    ? leadershipTitle(stageOf(doc))
                    : id[0].toUpperCase() + id.slice(1)
              return (
                <button
                  key={id}
                  onClick={() =>
                    addSection(id === 'skills' || id === 'summary' ? 'text' : 'entries', id, label)
                  }
                >
                  {label}
                  <ChevronRight size={15} />
                </button>
              )
            })}
          {(['entries', 'compact', 'text'] as const).map((k, i) => (
            <button key={k} onClick={() => addSection(k)}>
              {['Detailed entries', 'Compact entries', 'Paragraph or skills'][i]}
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
      )}
      <div className="tl-accordion">
        <button
          className="tl-opener"
          aria-expanded={openPerson}
          onClick={() => toggle('person')}
          data-jump={openPerson || undefined}
        >
          <UserRound />
          {doc.person.name || 'Personal details'}
          <ChevronDown />
        </button>
        {openPerson && (
          <div className="tl-form">
            <Field
              label="Full name"
              value={doc.person.name}
              change={(s) => update((d) => (d.person.name = s), 'name')}
            />
            <details className="tl-optionals">
              <summary>
                Optional header details <ChevronDown size={15} />
              </summary>
              <div className="tl-optional-fields">
                <p className="tl-note">Only filled fields appear on the resume.</p>
                <Field
                  label="Occupation / Industries"
                  value={doc.person.headline}
                  placeholder="Product management / Technology"
                  change={(s) => update((d) => (d.person.headline = s), 'headline')}
                />
                <Field
                  label="Location"
                  value={doc.person.location ?? ''}
                  placeholder="City, state"
                  change={(s) => update((d) => (d.person.location = s), 'city')}
                />
                <Field
                  label="Citizenship"
                  value={doc.person.citizenship ?? ''}
                  placeholder="U.S. citizen"
                  change={(s) => update((d) => (d.person.citizenship = s), 'citizenship')}
                />
              </div>
            </details>
            {doc.person.contacts.map((c, i) => (
              <div key={i} className="tl-sub">
                <div className="tl-between">
                  <strong>
                    {['Website', 'GitHub', 'LinkedIn'].includes(c.label)
                      ? c.label
                      : c.label.includes('@')
                        ? 'Email'
                        : /^[+\d(][\d() .-]{6,}$/.test(c.label)
                          ? 'Phone'
                          : 'Contact ' + (i + 1)}
                  </strong>
                  <Actions
                    name="contact"
                    idx={i}
                    count={doc.person.contacts.length}
                    shift={(by) => update((d) => move(d.person.contacts, i, by))}
                    remove={() => update((d) => d.person.contacts.splice(i, 1))}
                  />
                </div>
                <Field
                  label="Display text"
                  value={c.label}
                  placeholder="Location, phone, email or label"
                  change={(s) => update((d) => (d.person.contacts[i].label = s), 'contact' + i)}
                />
                <Field
                  label="Link (optional)"
                  link
                  limit={2000}
                  value={c.url}
                  placeholder="Auto-detect phone or email"
                  change={(s) => update((d) => (d.person.contacts[i].url = s), 'link' + i)}
                />
              </div>
            ))}
            <button
              className="tl-soft"
              disabled={doc.person.contacts.length >= 25}
              onClick={() => update((d) => d.person.contacts.push({ url: '', label: '' }))}
            >
              <Plus size={15} />
              Add contact
            </button>
          </div>
        )}
      </div>
      <p className="tl-note tl-order-hint">
        {stageOf(doc) === 'student'
          ? 'Education and Work Experience stay first. Drag the other sections to reorder them.'
          : 'Drag a section to move it, or use the up and down keys on its handle.'}
      </p>
      {doc.sections.map((s, i) => {
        const open = focus.section === s.id
        const Icon = Object.hasOwn(icons, s.id) ? icons[s.id] : Layers3
        return (
          <div className="tl-accordion tl-sortable" key={s.id}>
            <div className="tl-between">
              <SectionGrip doc={doc} update={update} s={s} />
              <button
                className="tl-opener"
                aria-expanded={open}
                onClick={() => toggle(s.id)}
                data-jump={(open && !focus.entry) || undefined}
              >
                <Icon />
                <span>{s.title || 'Untitled'}</span>
                <ChevronDown />
              </button>
            </div>
            {open && (
              <div className="tl-form">
                <div className="tl-between">
                  <strong>Section</strong>
                  <Actions
                    name="section"
                    up={sectionRank(doc, s) >= 0 && i > 0 && sectionRank(doc, doc.sections[i - 1]) >= 0}
                    down={sectionRank(doc, s) >= 0}
                    idx={i}
                    count={doc.sections.length}
                    shift={(by) => update((d) => moveSection(d, s.id, i + by))}
                    remove={() => {
                      update((d) => {
                        remapStyles(d, s.id + '/', [])
                        d.sections.splice(i, 1)
                      })
                      setFocus({ section: '' })
                    }}
                  />
                </div>
                <Field
                  label="Section name"
                  value={s.title}
                  change={(t) => update((d) => (d.sections[i].title = t), s.id + 'title')}
                />
                {s.id === 'skills' && s.kind === 'text' ? (
                  <SkillsEditor
                    raw={s.text}
                    template={doc.style.template}
                    save={(val, key, order) =>
                      update((d) => {
                        if (order) remapStyles(d, s.id + '//text/', order)
                        d.sections[i].text = val
                      }, key)
                    }
                  />
                ) : s.kind === 'text' ? (
                  <label className="tl-field">
                    Text
                    <textarea
                      rows={7}
                      maxLength={8000}
                      value={s.text}
                      onChange={(e) =>
                        update((d) => (d.sections[i].text = e.target.value), s.id + 'text')
                      }
                    />
                  </label>
                ) : (
                  <>
                    {s.items.map((v, j) => {
                      const active = focus.entry === v.id
                      const loc = { section: s.id, entry: v.id }
                      const showEducation = isEducation(s) && doc.style.template === 'Jake’s'
                      const detailIndices = showEducation
                        ? educationLabels.map((label) =>
                            v.bullets.findIndex((b) => educationField(b)?.label === label),
                          )
                        : []

                      const edit = (
                        k: 'title' | 'location' | 'role' | 'dates' | 'url',
                        label: string,
                      ) => (
                        <Field
                          limit={2000}
                          label={label}
                          value={v[k]}
                          link={k === 'url'}
                          change={(t) => update((d) => (d.sections[i].items[j][k] = t), v.id + k)}
                        />
                      )
                      return (
                        <div key={v.id} className="tl-sub">
                          <div className="tl-between">
                            <button
                              className="tl-entry"
                              aria-expanded={active}
                              onClick={() => setFocus(active ? { section: s.id } : loc)}
                              data-jump={(active && focus.index == null) || undefined}
                            >
                              <ChevronRight size={15} />
                              <span>{v.title || 'New entry'}</span>
                            </button>
                            <Actions
                              name="entry"
                              idx={j}
                              count={s.items.length}
                              shift={(by) => update((d) => move(d.sections[i].items, j, by))}
                              remove={() =>
                                update((d) => {
                                  remapStyles(d, s.id + '/' + v.id + '/', [])
                                  d.sections[i].items.splice(j, 1)
                                })
                              }
                            />
                          </div>
                          {active && (
                            <>
                              {edit(
                                'title',
                                s.id === 'education'
                                  ? 'School'
                                  : s.id === 'projects'
                                    ? 'Project'
                                    : 'Organization',
                              )}
                              {edit('role', s.id === 'education' ? 'Degree' : 'Role or description')}
                              <div className="tl-faces">
                                {edit('location', 'Location')}
                                {edit('dates', 'Dates')}
                              </div>
                              {edit('url', 'Link (optional)')}
                              {showEducation &&
                                educationLabels.map((label, n) => {
                                  const pos = detailIndices[n]
                                  return (
                                    <label key={label} className="tl-field">
                                      {label}
                                      <textarea
                                        rows={2}
                                        data-jump={
                                          (pos >= 0 && active && focus.index === pos) || undefined
                                        }
                                        placeholder={
                                          n === 0
                                            ? 'Scholarships, academic honors, awards'
                                            : 'Courses related to your target role'
                                        }
                                        value={
                                          pos < 0 ? '' : (educationField(v.bullets[pos])?.value ?? '')
                                        }
                                        disabled={pos < 0 && v.bullets.length >= 40}
                                        maxLength={1960}
                                        onChange={(event) => {
                                          const val = event.target.value
                                          update((d) => {
                                            const notes = d.sections[i].items[j].bullets
                                            const order = notes.map((_, n) => n)
                                            if (pos >= 0 && !val) {
                                              notes.splice(pos, 1)
                                              order.splice(pos, 1)
                                            } else if (pos >= 0) notes[pos] = label + ': ' + val
                                            else if (val) {
                                              const slot = n === 0 ? 0 : detailIndices[0] + 1
                                              notes.splice(slot, 0, label + ': ' + val)
                                              order.splice(slot, 0, -1)
                                            }
                                            remapStyles(d, s.id + '/' + v.id + '/bullet/', order)
                                          }, v.id + label)
                                        }}
                                      />
                                    </label>
                                  )
                                })}
                              {v.bullets.map((b, k) =>
                                detailIndices.includes(k) ? null : (
                                  <div key={k} className="tl-bullet">
                                    <div className="tl-between">
                                      <strong>
                                        {s.kind === 'compact' ? 'Detail' : 'Bullet'}{' '}
                                        {k + 1 - detailIndices.filter((at) => at >= 0 && at < k).length}
                                      </strong>
                                      <div className="tl-actions">
                                        {s.id !== 'education' && (
                                          <button
                                            className="tl-ink"
                                            title="Review this bullet"
                                            aria-label={'Review bullet ' + (k + 1)}
                                            disabled={!b.trim()}
                                            onClick={() => review({ ...loc, index: k })}
                                          >
                                            <Sparkles />
                                          </button>
                                        )}
                                        <Actions
                                          name="bullet"
                                          idx={k}
                                          count={v.bullets.length}
                                          shift={(by) =>
                                            update((d) => {
                                              const order = v.bullets.map((_, n) => n)
                                              move(order, k, by)
                                              remapStyles(d, s.id + '/' + v.id + '/bullet/', order)
                                              move(d.sections[i].items[j].bullets, k, by)
                                            })
                                          }
                                          remove={() =>
                                            update((d) => {
                                              remapStyles(
                                                d,
                                                s.id + '/' + v.id + '/bullet/',
                                                v.bullets.map((_, n) => n).filter((n) => n !== k),
                                              )
                                              d.sections[i].items[j].bullets.splice(k, 1)
                                            })
                                          }
                                        />
                                      </div>
                                    </div>
                                    <textarea
                                      rows={3}
                                      aria-label={'Bullet ' + (k + 1)}
                                      data-jump={(active && focus.index === k) || undefined}
                                      value={b}
                                      maxLength={2000}
                                      onChange={(e) =>
                                        update(
                                          (d) => (d.sections[i].items[j].bullets[k] = e.target.value),
                                          v.id + 'bullet' + k,
                                        )
                                      }
                                    />
                                  </div>
                                ),
                              )}
                              <button
                                className="tl-soft"
                                disabled={v.bullets.length >= 40}
                                onClick={() => {
                                  update((d) => d.sections[i].items[j].bullets.push(''))
                                  setFocus({ ...loc, index: v.bullets.length })
                                }}
                              >
                                <Plus size={15} />
                                Add {s.kind === 'compact' ? 'detail' : 'bullet'}
                              </button>
                            </>
                          )}
                        </div>
                      )
                    })}
                    <button
                      className="tl-soft"
                      disabled={s.items.length >= 60}
                      onClick={() => {
                        const e = entry()
                        update((d) => d.sections[i].items.push(e))
                        setFocus({ section: s.id, entry: e.id })
                      }}
                    >
                      <Plus size={15} />
                      Add entry
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )
      })}
      <p className="tl-note">
        Select a line on the page to edit it here. Empty sections stay hidden in the PDF.
      </p>
    </div>
  )
}
function SkillsEditor({
  raw,
  template,
  save,
}: {
  raw: string
  template: Template
  save: (s: string, key?: string, order?: number[]) => void
}) {
  const [plain, setPlain] = useState(false)
  const rows = raw ? raw.split('\n').map(skillLine) : []
  const grouped = raw === '' || raw.split('\n').every((line) => /^[^:]{0,70}:/.test(line))
  const suggestions = profiles[template].categories.filter(
    (label) => !rows.some((r) => r.label === label),
  )
  const [error, fail] = useState(false)
  function store(next: typeof rows, key?: string, order?: number[]) {
    const text = skillText(next)
    fail(text.length > 8000)
    if (text.length <= 8000) save(text, key, order)
  }
  if (plain || !grouped)
    return (
      <>
        <label className="tl-field">
          Skills by category
          <textarea
            rows={8}
            maxLength={8000}
            value={raw}
            placeholder="Programming: Python, SQL"
            onChange={(e) => save(e.target.value, 'skills-text')}
          />
        </label>
        <p className="tl-note">
          Put each category on a new line. Use a colon between the label and its skills.
        </p>
        <button
          className="tl-outline"
          onClick={() => {
            if (!grouped) {
              const categorized = groupSkills(raw, template)
              store(
                categorized
                  .split('\n')
                  .filter(Boolean)
                  .map((r) => (r.includes(':') ? skillLine(r) : { label: 'Other', value: r })),
              )
            }
            setPlain(false)
          }}
        >
          {grouped ? 'Edit categories' : 'Group skills'}
        </button>
        {error && <small role="alert">Shorten your list to fit 8,000 characters.</small>}
      </>
    )
  return (
    <>
      <div className="tl-between">
        <strong>Categories</strong>
        <button className="tl-mini" onClick={() => setPlain(true)}>
          Edit as text
        </button>
      </div>
      {rows.map((row, j) => (
        <div className="tl-sub tl-skill-row" key={j}>
          <div className="tl-between">
            <strong>Category {j + 1}</strong>
            <Actions
              name="category"
              idx={j}
              count={rows.length}
              shift={(by) => {
                const indices = rows.map((_, k) => k)
                move(indices, j, by)
                move(rows, j, by)
                store(rows, undefined, indices)
              }}
              remove={() =>
                store(
                  rows.filter((_, idx) => idx !== j),
                  undefined,
                  rows.map((_, k) => k).filter((k) => k !== j),
                )
              }
            />
          </div>
          <input
            aria-label={'Category ' + (j + 1) + ' name'}
            maxLength={70}
            value={row.label}
            placeholder="Category name"
            onChange={(e) => {
              row.label = e.target.value.replaceAll(':', '')
              store(rows, 'cat-label' + j)
            }}
          />
          <textarea
            aria-label={(row.label || 'Category ' + (j + 1)) + ' skills'}
            placeholder="Separate items with commas"
            rows={2}
            value={row.value}
            onChange={(e) => {
              row.value = e.target.value.replace(/\r?\n/g, ', ')
              store(rows, 'cat-items' + j)
            }}
          />
        </div>
      ))}
      {error && <small role="alert">Shorten your list to fit 8,000 characters.</small>}
      <button
        className="tl-soft"
        onClick={() => store([...rows, { label: suggestions[0] ?? '', value: '' }])}
      >
        <Plus size={15} />
        Add category
      </button>
      {suggestions.length > 0 && (
        <p className="tl-note">
          Suggested for {template} · {suggestions.join(', ')}
        </p>
      )}
    </>
  )
}
