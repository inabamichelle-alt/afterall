import { CircleAlert, X } from "lucide-react"
import type { ReactNode } from "react"
import { messages } from "../content/messages"
import type { Preview } from "../state/preview"
import { Say } from "./amounts"
import { Button, IconButton } from "./controls"

/** Something failed: always an icon, words and a next step. */
export function ErrorNotice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="notice-error">
      <CircleAlert className="icon" aria-hidden="true" />
      <div>{children}</div>
      {action}
    </div>
  )
}

export function BankNotice({ app }: { app: Preview }) {
  const account = app.state.data.accounts.find((a) => a.status === "offline")
  if (!account) return null
  const time = account.updatedAt.slice(11)
  return (
    <ErrorNotice
      action={
        <Button disabled={app.state.refreshing} onClick={() => app.dispatch({ type: "refresh" })}>
          {app.state.refreshing ? messages.updating : "Try again"}
        </Button>
      }
    >
      <p>{messages.bankOffline(account.name)}</p>
      <p>{messages.lastUpdated(account.name, `yesterday at ${time}`)}</p>
    </ErrorNotice>
  )
}

export function SlowNotice({ app }: { app: Preview }) {
  if (!app.loading || !app.state.slow) return null
  return (
    <div className="notice-slow">
      <p>{messages.slow}</p>
      <Button onClick={() => app.dispatch({ type: "slow", slow: false })}>Keep waiting</Button>
      <Button onClick={() => app.dispatch({ type: "start", name: "today" })}>Use saved data</Button>
    </div>
  )
}

/** Stays at least 10 seconds, and waits while it is touched or focused. */
export function MessageBar({ app }: { app: Preview }) {
  const { message } = app.state
  if (!message) return null
  const hold = (held: boolean) => () => app.dispatch({ type: "holdMessage", held })
  return (
    <div
      className="message-bar"
      onPointerEnter={hold(true)}
      onPointerLeave={hold(false)}
      onFocus={hold(true)}
      onBlur={hold(false)}
    >
      <p>
        <Say>{message.text}</Say>
      </p>
      <IconButton icon={X} label="Close message" onClick={() => app.dispatch({ type: "closeMessage" })} />
      {(message.undo || message.action) && (
        <div className="message-actions">
          {message.undo && (
            <Button look="text" onClick={() => app.dispatch({ type: "undo" })}>
              Undo
            </Button>
          )}
          {message.action === "seeWhatChanged" && (
            <Button look="text" onClick={() => app.dispatch({ type: "seeWhatChanged" })}>
              {messages.seeWhatChanged}
            </Button>
          )}
          {message.action === "moveFromAnother" && (
            <Button look="text" onClick={app.later}>
              Move from another category
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
