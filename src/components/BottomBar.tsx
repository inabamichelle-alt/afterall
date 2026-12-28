import { CalendarDays, House, Receipt, Target } from "lucide-react"
import type { Preview, VersionId } from "../state/preview"

export function BottomBar({ app, version }: { app: Preview; version: VersionId }) {
  const { screen } = app.state
  const items = [
    { label: "Home", icon: House, current: screen === "home", go: () => app.dispatch({ type: "go", screen: "home" }) },
    { label: "Spending", icon: Receipt, current: false, go: app.later },
    {
      label: "Coming up",
      icon: CalendarDays,
      current: screen === "coming-up",
      go: () => app.dispatch({ type: "go", screen: "coming-up" }),
    },
    { label: "Plan", icon: Target, current: false, go: app.later },
  ]
  return (
    <nav className="bottom-bar" aria-label={`Main, version ${version.toUpperCase()}`}>
      {items.map(({ label, icon: Icon, current, go }) => (
        <button key={label} type="button" className="tab" aria-current={current ? "page" : undefined} onClick={go}>
          <span className="tab-icon">
            <Icon className="icon" aria-hidden="true" />
          </span>
          <span className="tab-label">{label}</span>
        </button>
      ))}
    </nav>
  )
}
