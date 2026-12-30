import { useEffect } from "react"
import { useRouteError } from "react-router"
import { Button, ButtonLink } from "../components/controls"
import { embedded, openScenario } from "../config/address"
import { messages } from "../content/messages"
import { useTitle } from "./Shell"

export function NotFound() {
  useTitle("Page not found")
  return (
    <main className="screen">
      <header className="top">
        <h1 tabIndex={-1}>{messages.notFound}</h1>
      </header>
      <div className="below">
        <div className="actions">
          <ButtonLink look="main" to="/">
            Go to Home
          </ButtonLink>
        </div>
      </div>
    </main>
  )
}

/** ER-20. The saved data isn't touched. */
export function Unexpected() {
  const error = useRouteError()
  useEffect(() => console.error(error), [error])
  return (
    <div className="stage" data-embedded={embedded || undefined}>
      <div className="app">
        <main className="scroller screen">
          <header className="top">
            <h1>{messages.unexpected}</h1>
          </header>
          <div className="below">
            <div className="actions">
              <Button look="main" onClick={() => openScenario(null)}>
                Reload
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
