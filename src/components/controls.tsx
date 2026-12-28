import type { LucideIcon } from "lucide-react"
import type { ButtonHTMLAttributes } from "react"

type Props = ButtonHTMLAttributes<HTMLButtonElement>

export function Button({ look = "secondary", className = "", ...props }: Props & { look?: "main" | "secondary" | "text" }) {
  return <button type="button" className={`button button-${look} ${className}`} {...props} />
}

/** Only for hide amounts, settings and close: everything else has a visible label. */
export function IconButton({ icon: Icon, label, ...props }: Props & { icon: LucideIcon; label: string }) {
  return (
    <button type="button" className="icon-button" aria-label={label} {...props}>
      <Icon className="icon" aria-hidden="true" />
    </button>
  )
}

/** A grey shape in the place of content that is still loading. */
export const Placeholder = ({ size }: { size: "number" | "line" | "short" }) => (
  <span className={`placeholder placeholder-${size}`} aria-hidden="true" />
)
