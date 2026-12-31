import { ChevronUp, FlaskConical, RotateCcw } from "lucide-react"
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react"
import { useNavigate } from "react-router"
import { Button, ButtonLink } from "../components/controls"
import { ConfirmDialog, Sheet, useSheet } from "../components/sheets"
import { embedded, openScenario, scenarioNames, type OpenScenario } from "../config/address"
import { clock } from "../config/demo"
import { messages } from "../content/messages"
import { purchases } from "../data/purchases"
import { connectedBanks } from "../logic/accounts"
import type { BankEvent } from "../logic/bank"
import type { Expense } from "../logic/types"
import { useApp } from "../state/store"

type ShellSheet = "arrival" | "demo"

/** Lets the bank send something, and opens the sheet when there is something to check. */
export function useBank() {
  const app = useApp()
  const { open, close } = useSheet<ShellSheet>()
  return (event: BankEvent, instead = false) => {
    const id = app.receive(event)
    if (id) open("arrival", { about: id, instead })
    else if (instead) close()
  }
}

// ---------- The controls ----------

/** It arrives at the moment someone taps. */
const paidNow = (expense: Expense): Expense => {
  const time = clock()
  return time ? { ...expense, time } : expense
}

function DemoControls({ inSheet = false }: { inSheet?: boolean }) {
  const app = useApp()
  const bank = useBank()
  const navigate = useNavigate()
  const id = useId()
  const [asking, setAsking] = useState(false)
  // One tap, one purchase.
  const sent = useRef(-1)
  const next = purchases[app.simulated]
  // A purchase can only arrive from a connected bank.
  const from = app.data.accounts.find((a) => a.id === next?.accountId)
  const missing = next && !connectedBanks(app.data).some((a) => a.id === next.accountId) ? (from?.name ?? "") : null
  const names = Object.entries(scenarioNames) as [OpenScenario, string][]

  const simulate = () => {
    if (!next || sent.current === app.simulated) return
    sent.current = app.simulated
    bank({ type: "arrives", expenses: [paidNow(next)], simulated: true }, inSheet)
  }
  const reset = () => {
    sent.current = -1
    setAsking(false)
    app.reset()
    // Home takes the place of this sheet, or of the screen beside the panel.
    void navigate("/", { replace: true })
  }

  return (
    <div className="demo-controls">
      <p>{messages.demoOnly}</p>
      {app.scenario ? (
        <div className="demo-part">
          <h3>{scenarioNames[app.scenario as OpenScenario]}</h3>
          <p>{messages.separate}</p>
          <Button onClick={() => openScenario(null)}>Back to the demo</Button>
        </div>
      ) : (
        <div className="demo-part">
          <h3>New expenses</h3>
          <p>{next ? messages.nextPurchase(app.simulated + 1, purchases.length) : messages.allPurchases}</p>
          {missing !== null ? (
            <>
              <p>{messages.connectFirst(missing)}</p>
              <ButtonLink to="/settings/accounts" replace={inSheet}>
                Open Accounts
              </ButtonLink>
            </>
          ) : (
          <Button onClick={next ? simulate : () => setAsking(true)} disabled={app.loading}>
            {next ? "Simulate a purchase" : "Start again"}
          </Button>
          )}
        </div>
      )}
      <div className="demo-part">
        <h3 id={id}>Jump to</h3>
        <ul className="demo-jumps" aria-labelledby={id}>
          {names
            .filter(([name]) => name !== app.scenario)
            .map(([name, label]) => (
              <li key={name}>
                <Button look="text" onClick={() => openScenario(name)}>
                  {label}
                </Button>
              </li>
            ))}
        </ul>
      </div>
      {!app.separate && (
        <Button look="text" onClick={() => setAsking(true)}>
          <RotateCcw className="icon" aria-hidden="true" />
          Reset the demo
        </Button>
      )}
      {asking && (
        <ConfirmDialog
          title={messages.resetDemo}
          action="Reset demo"
          keep="Keep it"
          onAction={reset}
          onKeep={() => setAsking(false)}
        />
      )}
    </div>
  )
}

// ---------- Where they sit ----------

const WIDE = "(min-width: 72rem)"
const listen = (change: () => void) => {
  const wide = window.matchMedia(WIDE)
  wide.addEventListener("change", change)
  return () => wide.removeEventListener("change", change)
}

/** On a computer there is room for the controls beside the app. Never in a frame. */
export const useWide = () => useSyncExternalStore(listen, () => window.matchMedia(WIDE).matches) && !embedded

/** Beside the app, on a computer. */
export function DemoPanel() {
  const id = useId()
  return (
    <aside className="demo-panel" aria-labelledby={id}>
      <h2 id={id}>Demo</h2>
      <DemoControls />
    </aside>
  )
}

/** A slim bar above the app, on a phone or in a frame. */
export function DemoBar() {
  const { open } = useSheet<ShellSheet>()
  return (
    <aside className="demo-bar" aria-label="Demo">
      <button type="button" aria-haspopup="dialog" onClick={() => open("demo")}>
        <FlaskConical className="icon" aria-hidden="true" />
        Demo
        <ChevronUp className="icon demo-arrow" aria-hidden="true" />
      </button>
    </aside>
  )
}

export function DemoSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Demo" onClose={onClose}>
      <DemoControls inSheet />
    </Sheet>
  )
}

/** Plays what a test page asked for, once the first screen is there. */
export function useFirstEvent(event: BankEvent | undefined) {
  const bank = useBank()
  const played = useRef(false)
  const play = useRef(bank)
  useEffect(() => {
    play.current = bank
  })
  useEffect(() => {
    if (!event || played.current) return
    played.current = true
    play.current(event)
  }, [event])
}
