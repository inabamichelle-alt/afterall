import type { CSSProperties } from "react"
import { Say } from "../components/amounts"
import type { VersionId } from "../state/preview"

// The one picture each version has. Always decoration: the amount is written next to it.

const WAVE = "M0 8 C 60 0 120 0 200 8 S 340 16 400 8"

/** Above this level the water reaches the words, and its dark line would run through them. */
const WORDS_FROM = 65

/** A: the water line. B: the circle. C: the marigold bar. Their size comes from --level, 0 to 100. */
export function Level({ version, level }: { version: VersionId; level: number }) {
  if (version === "a") {
    return (
      <div className="water" data-behind-words={level > WORDS_FROM} aria-hidden="true">
        <span className="sun" />
        <svg className="wave" viewBox="0 0 400 16" preserveAspectRatio="none">
          <path className="wave-fill" d={`${WAVE} V16 H0 Z`} />
          <path className="wave-line" d={WAVE} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    )
  }
  if (version === "b") return <span className="glow" aria-hidden="true" />
  return (
    <div className="bar" aria-hidden="true">
      <span className="bar-fill" />
    </div>
  )
}

type Point = { month: string; committed: number }

/** Version A's falling line: what is already committed, month by month. Drawn from zero, so the slope is honest. */
export function FallingLine({ points, label }: { points: Point[]; label: (cents: number) => string }) {
  const highest = Math.max(...points.map((p) => p.committed), 1)
  const x = (i: number) => ((i + 0.5) * 100) / points.length
  const y = (point: Point) => 100 - (point.committed * 100) / highest
  const path = points.reduce((line, point, i) => {
    const before = points[i - 1]
    if (!before) return `M0 ${y(point)} L${x(i)} ${y(point)}`
    const middle = (x(i - 1) + x(i)) / 2
    return `${line} C${middle} ${y(before)} ${middle} ${y(point)} ${x(i)} ${y(point)}`
  }, "")
  const first = points[0]
  const last = points.at(-1)
  if (!first || !last) return null
  const line = `${path} L100 ${y(last)}`

  return (
    <div className="fall" aria-hidden="true">
      <div className="fall-labels">
        <span>
          {first.month}
          <br />
          <Say>{label(first.committed)}</Say>
        </span>
        <span>
          {last.month}
          <br />
          <Say>{label(last.committed)}</Say>
        </span>
      </div>
      <div className="fall-picture">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="wave-fill" d={`${line} V100 H0 Z`} />
          <path className="wave-line" d={line} vectorEffect="non-scaling-stroke" />
        </svg>
        {points.map((point, i) => (
          <span
            key={point.month}
            className="fall-dot"
            style={{ "--x": x(i), "--y": y(point) } as CSSProperties}
          />
        ))}
      </div>
    </div>
  )
}
