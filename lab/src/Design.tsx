import { CareerSwitch } from './CareerSwitch'
import {
  Check,
  ChevronDown,
  Minus,
  Plus,
  RotateCcw,
  LayoutTemplate,
  Type,
  SlidersHorizontal,
  Palette,
  BriefcaseBusiness,
  FileUp,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { useMemo } from 'react'
import {
  defaults,
  fonts,
  limits,
  templates,
  profiles,
  examplesByStage,
  stageOf,
  type CareerStage,
  isExample,
  type Family,
  type Resume,
  type Style,
} from './model'
import { typeset } from './layout'
import { Paper } from './Paper'
import { fontID, familyLabel } from './fonts'

type Props = {
  doc: Resume
  setStage: (stage: CareerStage) => void
  importFile: () => void
  onQuiz: () => void
  onBlank: () => void
  onExample: () => void
  setStyle: (s: Partial<Style>) => void
}
function Face({
  label,
  value,
  onChange,
}: {
  label: string
  value: Family
  onChange: (v: Family) => void
}) {
  return (
    <label className="tl-field">
      {label}
      <span className="tl-select">
        <select
          style={{
            fontFamily: fontID(value) + ',sans-serif',
            fontSize:
              value === 'Roboto' || value === 'Nunito'
                ? 15
                : value === 'Libre Caslon Text' || value === 'Business Roman'
                  ? 14
                  : value === 'TeX Roman' || value === 'Classic Serif'
                    ? 16
                    : 18,
          }}
          onChange={(e) => onChange(e.target.value as Family)}
          value={value}
        >
          {fonts.map((f) => (
            <option key={f} value={f} style={{ fontFamily: fontID(f) }}>
              {familyLabel(f)}
            </option>
          ))}
        </select>
        <ChevronDown size={15} />
      </span>
    </label>
  )
}
export function Design({ doc, setStyle, setStage, importFile, onQuiz, onBlank, onExample }: Props) {
  const s = doc.style
  const stage = stageOf(doc),
    examples = examplesByStage[stage]
  const profile = profiles[s.template],
    demo = isExample(doc)
  const cards = useMemo(
    () =>
      templates
        .filter((t) => t !== 'Custom')
        .map((t) => ({ name: t, first: typeset(examples[t]).pages[0] })),
    [examples],
  )
  const sizes = (key: 'bodySize' | 'headingSize' | 'nameSize', label: string) => {
    const [lo, hi, step] = limits[key]
    return (
      <div className="tl-field">
        {label}
        <div className="tl-step">
          <button
            aria-label={'Decrease ' + label}
            disabled={s[key] <= lo}
            onClick={() => setStyle({ [key]: Math.max(lo, s[key] - step) })}
          >
            <Minus size={14} />
          </button>
          <span>
            {s[key]} <small>pt</small>
          </span>
          <button
            aria-label={'Increase ' + label}
            disabled={s[key] >= hi}
            onClick={() => setStyle({ [key]: Math.min(hi, s[key] + step) })}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
    )
  }
  const slider = (key: 'line' | 'gap' | 'margin', label: string) => {
    const [min, max, step] = limits[key]
    return (
      <label className="tl-slider">
        <span>{label}</span>
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={s[key]}
          style={{
            background:
              'linear-gradient(to right, #2670fa 0%, var(--tl-brand) ' +
              (100 * (s[key] - min)) / (max - min) +
              '%, #e5e8f1 0)',
          }}
          onChange={(e) => setStyle({ [key]: Number(e.target.value) })}
        />
        <output>{key === 'line' ? s[key].toFixed(2) : s[key] + ' pt'}</output>
      </label>
    )
  }
  const colors = ['#171717', '#283d67', '#2455a6', '#0d7973', '#6449b9', '#904663', '#875731']
  return (
    <>
      <section className="tl-group tl-gallery">
        <button className="tl-import-button" onClick={importFile}>
          <FileUp size={18} />
          Import your resume
        </button>
        <button className="tl-find" onClick={onQuiz}>
          <Sparkles size={18} />
          <span>
            Not sure which template to use? <b>Take this short quiz!</b>
          </span>
          <ArrowRight size={17} />
        </button>
        <div className="tl-between">
          <h2>
            <LayoutTemplate size={17} />
            Templates
          </h2>
          <button
            className="tl-soft"
            title="Restore the selected template’s defaults"
            onClick={() => setStyle(demo ? examples[s.template].style : defaults[s.template])}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
        <CareerSwitch stage={stage} onChange={setStage} />
        <div className="tl-templates">
          {cards.map((t) => (
            <button
              key={t.name}
              aria-label={t.name}
              title={'Best suited for ' + profiles[t.name].suited}
              aria-description={'Best suited for ' + profiles[t.name].suited}
              aria-pressed={t.name === s.template}
              onClick={() => t.name !== s.template && setStyle(defaults[t.name])}
            >
              <div className="tl-thumbnail" data-template={t.name}>
                <Paper lines={t.first} />
                {s.template === t.name && (
                  <i>
                    <Check size={12} strokeWidth={3.2} />
                  </i>
                )}
              </div>
              <span>
                {t.name}
                <small>{profiles[t.name].field}</small>
              </span>
            </button>
          ))}
        </div>
        <button
          className="tl-custom"
          aria-label="Custom"
          aria-pressed={s.template === 'Custom'}
          onClick={() => s.template !== 'Custom' && setStyle(defaults.Custom)}
        >
          {s.template === 'Custom' ? <Check size={18} /> : <Plus size={18} />}
          <b>Custom</b>
          <span>Choose your fonts & layout</span>
        </button>
        {s.template === 'Custom' && (
          <div className="tl-custom-options">
            <button className="tl-soft" onClick={onBlank}>
              Start blank
            </button>
            <button className="tl-soft" onClick={onExample}>
              Load {examples.Custom.person.name}’s example
            </button>
          </div>
        )}
        <div className="tl-recommend" aria-live="polite">
          <div>
            <BriefcaseBusiness size={16} />
            <b>Best suited for</b>
          </div>
          <p>{profile.suited}</p>
          <span>
            {demo
              ? 'Sample · ' + doc.person.name + ' · ' + doc.title
              : stage === 'student'
                ? 'Education stays first. Switching designs keeps your content.'
                : 'Switching designs keeps your content.'}
          </span>
        </div>
      </section>
      <section className="tl-group">
        <h2>
          <Type size={17} />
          Typography
        </h2>
        <div className="tl-faces">
          <Face label="Body font" value={s.body} onChange={(body) => setStyle({ body })} />
          <Face label="Heading font" value={s.heading} onChange={(heading) => setStyle({ heading })} />
        </div>
        <div className="tl-sizes">
          {sizes('bodySize', 'Body')}
          {sizes('headingSize', 'Heading')}
          {sizes('nameSize', 'Name')}
        </div>
      </section>
      <section className="tl-group">
        <h2>
          <SlidersHorizontal size={17} />
          Spacing
        </h2>
        {slider('line', 'Line spacing')}
        {slider('gap', 'Section gap')}
        {slider('margin', 'Margins')}
      </section>
      <section className="tl-group">
        <h2>
          <Palette size={17} />
          Accent color
        </h2>
        <div className="tl-colors">
          {colors.map((c, i) => (
            <button
              key={c}
              aria-pressed={c === s.accent}
              aria-label={['Black', 'Navy', 'Blue', 'Teal', 'Purple', 'Wine', 'Brown'][i]}
              style={{ background: c }}
              onClick={() => setStyle({ accent: c })}
            >
              {c === s.accent && <Check size={15} strokeWidth={3} color="white" />}
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
