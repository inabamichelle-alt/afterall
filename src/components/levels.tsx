import type { CSSProperties } from "react"

// Every bar has two parts, read from left to right: yellow is what's spent or committed, then dark blue is what's left.
// Always decoration: the amounts are written next to it (SDD section 12).

/** `left` goes from 0 to 100. */
export function TwoPartBar({ left }: { left: number }) {
  return (
    <span
      className="bar"
      data-part={left <= 0 ? "none" : left >= 100 ? "all" : "some"}
      style={{ "--level": Math.min(100, Math.max(0, left)) } as CSSProperties}
      aria-hidden="true"
    >
      <span className="bar-left" />
    </span>
  )
}

export const Swatch = ({ part }: { part: "left" | "used" }) => <span className={`swatch swatch-${part}`} aria-hidden="true" />

/** How much of a cap or goal is used. The words beside it say the same. */
export function ProgressLine({ done, look = "fine" }: { done: number; look?: "fine" | "close" | "over" }) {
  return (
    <span
      className={`progress progress-${look}`}
      style={{ "--level": Math.min(100, Math.max(0, done)) } as CSSProperties}
      aria-hidden="true"
    >
      <span />
    </span>
  )
}
