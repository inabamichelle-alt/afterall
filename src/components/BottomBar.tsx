import { CalendarDays, House, Receipt } from "lucide-react"
import { NavLink } from "react-router"

// Budget and Settings join in Phase 6. A tab that leads nowhere would be a dead button.
const items = [
  { to: "/", label: "Home", icon: House },
  { to: "/spending", label: "Spending", icon: Receipt },
  { to: "/coming-up", label: "Coming up", icon: CalendarDays },
]

export function BottomBar() {
  return (
    <nav className="bottom-bar" aria-label="Main">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === "/"} className="tab">
          <span className="tab-icon">
            <Icon className="icon" aria-hidden="true" />
          </span>
          <span className="tab-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
