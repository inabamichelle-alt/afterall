import { CalendarDays, House, Receipt, Wallet } from "lucide-react"
import { NavLink } from "react-router"

const items = [
  { to: "/", label: "Home", icon: House },
  { to: "/spending", label: "Spending", icon: Receipt },
  { to: "/coming-up", label: "Coming up", icon: CalendarDays },
  { to: "/budget", label: "Budget", icon: Wallet },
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
