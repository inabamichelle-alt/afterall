import { ArrowLeft, ChevronRight, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import { messages } from "../content/messages"
import { useApp } from "../state/store"
import { Say } from "./amounts"
import { IconButton, LoadingRows } from "./controls"
import { AppNotices } from "./notices"

export function BackButton({ to = "/spending" }: { to?: string }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  // The first page of a visit has nothing to go back to.
  const back = () => (key === "default" ? navigate(to, { replace: true }) : navigate(-1))
  return <IconButton icon={ArrowLeft} label="Back" onClick={() => void back()} />
}

/** A page that opens from another one: a way back, its title, and grey shapes while loading. */
export function SubPage({ title, back, children }: { title: string; back: string; children: ReactNode }) {
  const { loading } = useApp()
  return (
    <main className="screen detail" aria-busy={loading}>
      <header className="top top-back">
        <BackButton to={back} />
        <h1 tabIndex={-1}>{title}</h1>
      </header>
      <div className="below">
        <AppNotices />
        {loading ? (
          <div>
            <span className="spoken">{messages.loading}</span>
            <LoadingRows count={4} />
          </div>
        ) : (
          children
        )}
      </div>
    </main>
  )
}

/** A row that opens a page or a sheet: its name, one line about it, and an arrow. */
export function MenuRow({
  icon: Icon,
  name,
  detail,
  to,
  onClick,
}: {
  icon?: LucideIcon
  name: string
  detail?: string | undefined
  to?: string
  onClick?: () => void
}) {
  const inside = (
    <>
      {Icon && <Icon className="icon" aria-hidden="true" />}
      <span className="row-words">
        <span className="row-name">{name}</span>
        {detail && (
          <span className="row-detail">
            <Say>{detail}</Say>
          </span>
        )}
      </span>
      <ChevronRight className="icon" aria-hidden="true" />
    </>
  )
  return (
    <li>
      {to ? (
        <Link className="row row-link" to={to}>
          {inside}
        </Link>
      ) : (
        <button type="button" className="row row-link row-button" onClick={onClick}>
          {inside}
        </button>
      )}
    </li>
  )
}
