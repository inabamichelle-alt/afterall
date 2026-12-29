import { LoaderCircle, type LucideIcon } from "lucide-react"
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { Link, type LinkProps } from "react-router"

type Look = "main" | "secondary" | "text"
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>

export function Button({
  look = "secondary",
  busy = false,
  disabled = false,
  className = "",
  children,
  ...props
}: ButtonProps & { look?: Look; busy?: boolean }) {
  return (
    <button
      type="button"
      className={`button button-${look} ${className}`}
      aria-busy={busy || undefined}
      disabled={busy || disabled}
      {...props}
    >
      {busy && <LoaderCircle className="icon busy" aria-hidden="true" />}
      {children}
    </button>
  )
}

/** Looks like a button, goes to a page. */
export function ButtonLink({ look = "secondary", ...props }: LinkProps & { look?: Look }) {
  return <Link className={`button button-${look}`} {...props} />
}

/** Only for hide amounts, settings, close and back: everything else has a visible label. */
export function IconButton({
  icon: Icon,
  label,
  className = "",
  ...props
}: ButtonProps & { icon: LucideIcon; label: string }) {
  return (
    <button type="button" className={`icon-button ${className}`} aria-label={label} {...props}>
      <Icon className="icon" aria-hidden="true" />
    </button>
  )
}

/** A grey shape in the place of content that is still loading. */
export const Placeholder = ({ size }: { size: "number" | "line" | "short" }) => (
  <span className={`placeholder placeholder-${size}`} aria-hidden="true" />
)

export function LoadingRows({ count }: { count: number }) {
  return (
    <ul>
      {Array.from({ length: count }, (_, i) => (
        <li className="row" key={i}>
          <Placeholder size="line" />
          <Placeholder size="short" />
        </li>
      ))}
    </ul>
  )
}

/** One line about why it's empty, and one action when there is one. */
export const EmptyState = ({ text, children }: { text: string; children?: ReactNode }) => (
  <div className="empty">
    <p>{text}</p>
    {children}
  </div>
)
