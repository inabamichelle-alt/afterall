import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { AmountsHidden, withoutAmounts } from "../components/amounts"
import { BottomBar } from "../components/BottomBar"
import { Button } from "../components/controls"
import { MessageBar } from "../components/notices"
import { previewStateLabels, previewStates, type PreviewStateName } from "../data/previewStates"
import { usePreview, type Preview, type VersionId } from "../state/preview"
import { ComingUp } from "./ComingUp"
import { Home } from "./Home"
import { NewExpense } from "./NewExpense"

// Phase 2 only: the three looks side by side. Two of them, and this page, go after Michelle's choice.
// /versions?only=a&screen=new-expense&state=today shows one version without the controls.

const versions: { id: VersionId; name: string }[] = [
  { id: "a", name: "Still water" },
  { id: "b", name: "First light" },
  { id: "c", name: "Open page" },
]

const screens = [
  { id: "home", name: "Home" },
  { id: "new-expense", name: "New expense" },
  { id: "coming-up", name: "Coming up" },
] as const

export function Versions() {
  const [params] = useSearchParams()
  const only = versions.find((v) => v.id === params.get("only"))
  const state = previewStates.find((s) => s === params.get("state")) ?? "today"
  const screen = params.get("screen")
  const app = usePreview(state, screen === "coming-up" ? "coming-up" : "home", screen === "new-expense")

  const [current, setCurrent] = useState<VersionId>(only?.id ?? "a")
  const [optionsOpen, setOptionsOpen] = useState(false)
  const strip = useRef<HTMLDivElement>(null)

  // Follows a swipe, so the A, B and C buttons always show the right one.
  useEffect(() => {
    const element = strip.current
    if (!element) return
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries.find((entry) => entry.isIntersecting)?.target
        const id = seen instanceof HTMLElement ? versions.find((v) => v.id === seen.dataset.version)?.id : undefined
        if (id) setCurrent(id)
      },
      { root: element, threshold: 0.6 },
    )
    for (const panel of element.children) observer.observe(panel)
    return () => observer.disconnect()
  }, [])

  const show = (id: VersionId) => {
    setCurrent(id)
    const panel = strip.current?.querySelector<HTMLElement>(`[data-version="${id}"]`)
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    strip.current?.scrollTo({ left: panel?.offsetLeft ?? 0, behavior: still ? "auto" : "smooth" })
  }

  const { draft, screen: open, message, hidden } = app.state
  const openScreen = draft ? "new-expense" : open
  const go = (id: (typeof screens)[number]["id"]) => {
    if (id === "new-expense") app.dispatch({ type: "openNew", from: null })
    else app.dispatch({ type: "go", screen: id })
  }

  const spoken = message ? (hidden ? withoutAmounts(message.text) : message.text) : ""

  return (
    <AmountsHidden.Provider value={hidden}>
      <main className="versions" data-only={!!only}>
        {!only && (
          <div className="controls" data-version="c" data-open={optionsOpen}>
            <div className="control-group pick-version" role="group" aria-label="Version">
              {versions.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="pick"
                  aria-label={`${v.id.toUpperCase()}: ${v.name}`}
                  aria-pressed={current === v.id}
                  onClick={() => show(v.id)}
                >
                  {v.id.toUpperCase()}
                </button>
              ))}
            </div>
            <Button
              className="options-button"
              aria-expanded={optionsOpen}
              aria-controls="options"
              onClick={() => setOptionsOpen(!optionsOpen)}
            >
              Options
            </Button>
            <div className="options" id="options">
              <div className="control-group" role="group" aria-label="Screen">
                {screens.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="pick"
                    aria-pressed={openScreen === s.id}
                    onClick={() => go(s.id)}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <label className="state-select">
                State
                <select
                  value={app.state.name}
                  onChange={(event) => app.dispatch({ type: "start", name: event.target.value as PreviewStateName })}
                >
                  {previewStates.map((name) => (
                    <option key={name} value={name}>
                      {previewStateLabels[name]}
                    </option>
                  ))}
                </select>
              </label>
              <Button onClick={() => app.dispatch({ type: "start", name: "today" })}>Start again</Button>
            </div>
          </div>
        )}

        <div className="strip" ref={strip}>
          {(only ? [only] : versions).map((v) => (
            <Version key={v.id} app={app} id={v.id} name={v.name} only={!!only} />
          ))}
        </div>

        <p className="spoken" role="status">
          {spoken}
        </p>
      </main>
    </AmountsHidden.Provider>
  )
}

function Version({ app, id, name, only }: { app: Preview; id: VersionId; name: string; only: boolean }) {
  const { screen, draft } = app.state
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [screen])

  return (
    <section className="version" data-version={id} aria-label={`Version ${id.toUpperCase()}: ${name}`}>
      <p className="version-name" aria-hidden="true">
        {id.toUpperCase()}: {name}
      </p>
      <div className="phone">
        <div className="phone-content" inert={!!draft}>
          <div className="scroller" ref={scroller}>
            {screen === "home" ? <Home app={app} version={id} /> : <ComingUp app={app} version={id} />}
          </div>
          <div className="dock">
            <MessageBar app={app} />
            <BottomBar app={app} version={id} />
          </div>
        </div>
        {draft && <NewExpense key={draft.expense.id} app={app} version={id} only={only} />}
      </div>
    </section>
  )
}
