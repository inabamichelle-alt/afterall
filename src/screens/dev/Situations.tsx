import { situations, type SituationName } from "../../data/situations"
import { useTitle } from "../Shell"

const pages = [
  { name: "Home", to: "/" },
  { name: "Spending", to: "/spending" },
  { name: "An expense", to: "/spending/2027-03-21" },
  { name: "To check", to: "/spending/review" },
  { name: "Coming up", to: "/coming-up" },
]

/** These play on Home as soon as it opens. */
const isEvent = (name: string) => "event" in situations[name as SituationName].make()

/** Opens a screen in any state. Nothing here is saved. Left out of the live build. */
export function Situations() {
  useTitle("Situations")
  return (
    <main className="screen">
      <header className="top">
        <h1 tabIndex={-1}>Situations</h1>
      </header>
      <div className="below">
        <ul>
          {Object.entries(situations).map(([name, { label }]) => (
            <li className="dev-row" key={name}>
              <h2>{label}</h2>
              <div className="actions">
                {(isEvent(name) ? pages.slice(0, 1) : pages).map((page) => (
                  // A normal link: each situation starts with a fresh page.
                  <a className="button button-text" key={page.to} href={`${page.to}?situation=${name}`}>
                    {page.name}
                  </a>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
