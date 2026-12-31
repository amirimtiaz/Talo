import { stages, stageNames, type CareerStage } from './model'
export function CareerSwitch({
  stage,
  onChange,
}: {
  stage: CareerStage
  onChange: (value: CareerStage) => void
}) {
  return (
    <div role="group" aria-label="Career stage" className="tl-career-choice">
      {stages.map((value) => (
        <button
          type="button"
          key={value}
          aria-pressed={stage === value}
          onClick={() => {
            if (stage !== value) onChange(value)
          }}
        >
          {stageNames[value]}
        </button>
      ))}
    </div>
  )
}
