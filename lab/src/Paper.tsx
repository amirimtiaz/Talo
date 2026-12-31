import { H, W, paintText, type Line } from './layout'
import { type Locator, lineKey } from './model'
export function Paper({
  lines,
  jump,
  selected,
}: {
  lines: Line[]
  jump?: (at: Locator) => void
  selected?: Locator
}) {
  return (
    <svg
      className="tl-paper"
      viewBox={'0 0 ' + W + ' ' + H}
      aria-label={jump ? 'Resume. Select any line to edit it.' : undefined}
      aria-hidden={!jump || undefined}
      role={jump ? 'group' : undefined}
    >
      {lines.map(({ marks, y, ref, advance }, i) => {
        const label = marks.flatMap((m) => (m.type === 'text' ? [m.text] : [])).join(' ')
        const links =
          jump && ref.section === 'person'
            ? marks.filter((m) => m.type === 'text' && m.url?.startsWith('http'))
            : []
        return (
          <g
            key={i}
            transform={'translate(0 ' + y + ')'}
            className={jump ? 'tl-row' : undefined}
            data-selected={(selected && lineKey(ref) === lineKey(selected)) || undefined}
            role={jump ? (links.length ? 'group' : 'button') : undefined}
            tabIndex={jump && !links.length ? 0 : undefined}
            aria-label={jump ? 'Edit ' + label : undefined}
            onClick={jump ? () => jump(ref) : undefined}
            onKeyDown={
              jump
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      jump(ref)
                    }
                  }
                : undefined
            }
          >
            {jump && (
              <rect
                className="tl-hover"
                role={links.length ? 'button' : undefined}
                tabIndex={links.length ? 0 : undefined}
                aria-label={links.length ? 'Edit contact details' : undefined}
                x={9}
                y={-0.81 * advance}
                width={W - 18}
                height={advance}
                rx={2}
              />
            )}
            {marks
              .flatMap<(typeof marks)[number]>((m) => (m.type === 'text' ? paintText(m) : [m]))
              .map((m, z) =>
                m.type === 'text' ? (
                  <text
                    key={z}
                    x={m.x}
                    y={m.y}
                    fill={m.color}
                    fontFamily={m.font}
                    fontSize={m.size}
                    textLength={m.w}
                    lengthAdjust="spacingAndGlyphs"
                    style={{ fontKerning: 'none', fontVariantLigatures: 'none', whiteSpace: 'pre' }}
                  >
                    {m.text}
                  </text>
                ) : m.type === 'rect' ? (
                  <rect key={z} fill={m.color} x={m.x} y={m.y} width={m.w} height={m.h} />
                ) : (
                  <circle key={z} fill={m.color} cx={m.x + m.w / 2} cy={m.y + m.h / 2} r={m.w / 2} />
                ),
              )}
            {links.map(
              (m, index) =>
                m.type === 'text' && (
                  <a
                    key={'link' + index}
                    href={m.url}
                    aria-label={m.text}
                    target="_blank"
                    rel="noreferrer noopener"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <rect
                      x={m.x}
                      y={-m.size}
                      width={m.w}
                      height={1.3 * m.size}
                      fill="transparent"
                      style={{ cursor: 'pointer' }}
                    />
                  </a>
                ),
            )}
          </g>
        )
      })}
    </svg>
  )
}
