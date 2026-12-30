import { CircleAlert, Info, X } from "lucide-react"
import { useLayoutEffect, useRef, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { now } from "../config/demo"
import { messages } from "../content/messages"
import { dayAndMonth, dayBefore } from "../logic/dates"
import type { Account } from "../logic/types"
import { useApp, type Message } from "../state/store"
import { Say } from "./amounts"
import { Button, IconButton } from "./controls"
import { useSheet } from "./sheets"

/** Something failed: always an icon, words and a next step. */
export function ErrorNotice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="notice notice-error">
      <CircleAlert className="icon" aria-hidden="true" />
      <div>{children}</div>
      {action}
    </div>
  )
}

export function InfoNotice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="notice notice-info">
      <Info className="icon" aria-hidden="true" />
      <div>{children}</div>
      {action}
    </div>
  )
}

function when(updatedAt: string): string {
  const today = now().slice(0, 10)
  const date = updatedAt.slice(0, 10)
  const day = date === today ? "today" : date === dayBefore(today) ? "yesterday" : `on ${dayAndMonth(date)}`
  return `${day} at ${updatedAt.slice(11, 16)}`
}

/** "Updated today at 14:16", or what is wrong with it. */
export const accountUpdated = (account: Account) =>
  account.status === "expired" ? "Needs you to reconnect" : `Updated ${when(account.updatedAt)}`

/** What isn't working right now, and what still does. At the top of every main screen. */
export function AppNotices() {
  const app = useApp()
  const { data, refreshing } = app
  return (
    <>
      {!app.online && (
        <InfoNotice>
          <p>{messages.offline}</p>
        </InfoNotice>
      )}
      {app.storageNotice && (
        <InfoNotice action={<Button onClick={app.storageRead}>Got it</Button>}>
          <p>{messages.storageBlocked}</p>
        </InfoNotice>
      )}
      {data.rateFrom && (
        <InfoNotice>
          <p>{messages.oldRate(dayAndMonth(data.rateFrom))}</p>
        </InfoNotice>
      )}
      {data.accounts
        .filter((account) => account.status === "offline" || account.status === "expired")
        .map((account) => (
          <ErrorNotice
            key={account.id}
            action={
              <Button busy={refreshing} onClick={app.refresh}>
                {refreshing ? messages.updating : account.status === "expired" ? "Reconnect" : "Try again"}
              </Button>
            }
          >
            <p>{account.status === "expired" ? messages.reconnect(account.name) : messages.bankOffline(account.name)}</p>
            <p>{messages.lastUpdated(account.name, when(account.updatedAt))}</p>
          </ErrorNotice>
        ))}
      {app.loading && app.slow && (
        <div className="notice notice-info">
          <p>{messages.slow}</p>
          <Button onClick={app.keepWaiting}>Keep waiting</Button>
          <Button onClick={app.useSavedData}>Use saved data</Button>
        </div>
      )}
    </>
  )
}

/** One message, with what the person can do about it. */
export function MessageBar({
  message,
  onHold,
  onClose,
  onUndo,
  onSeeWhatChanged,
  onMove,
  onChoose,
}: {
  message: Message | null
  onHold: (held: boolean) => void
  onClose: () => void
  onUndo: () => void
  onSeeWhatChanged: () => void
  onMove: (categoryId: string) => void
  onChoose: (choice: NonNullable<Message["choices"]>[number]) => void
}) {
  // The page can always scroll far enough to see and press what the message covers.
  const bar = useRef<HTMLDivElement>(null)
  const shown = message !== null
  useLayoutEffect(() => {
    const element = bar.current
    const app = element?.closest<HTMLElement>(".app")
    if (!shown || !element || !app) return
    const observer = new ResizeObserver(() => app.style.setProperty("--message-room", `${element.offsetHeight}px`))
    observer.observe(element)
    return () => {
      observer.disconnect()
      app.style.removeProperty("--message-room")
    }
  }, [shown])
  const actions = message && (message.undo || message.seeWhatChanged || message.moveTo || message.retry || message.choices)
  return (
    <div
      ref={bar}
      className={message ? "message-bar" : "spoken"}
      onPointerEnter={() => onHold(true)}
      onPointerLeave={() => onHold(false)}
      onFocus={() => onHold(true)}
      onBlur={() => onHold(false)}
    >
      {/* Always there, so new messages are read aloud without interrupting. */}
      <div role="status">
        {message && (
          <p>
            <Say>{message.text}</Say>
          </p>
        )}
      </div>
      {message && <IconButton icon={X} label="Close message" onClick={onClose} />}
      {actions && (
        <div className="message-actions">
          {message.choices?.map((choice) => (
            <Button look="text" key={choice.label} onClick={() => onChoose(choice)}>
              {choice.label}
            </Button>
          ))}
          {message.undo && (
            <Button look="text" onClick={onUndo}>
              Undo
            </Button>
          )}
          {message.seeWhatChanged && (
            <Button look="text" onClick={onSeeWhatChanged}>
              {messages.seeWhatChanged}
            </Button>
          )}
          {message.moveTo && (
            <Button look="text" onClick={() => onMove(message.moveTo ?? "")}>
              Move from another category
            </Button>
          )}
          {message.retry && (
            <Button look="text" onClick={message.retry}>
              Try again
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

/** Stays at least 10 seconds, and waits while it is touched or focused. */
export function AppMessage() {
  const app = useApp()
  const navigate = useNavigate()
  const { open } = useSheet<"move">()
  return (
    <MessageBar
      message={app.message}
      onHold={app.holdMessage}
      onClose={app.closeMessage}
      onUndo={() => app.undo("message")}
      onSeeWhatChanged={() => {
        app.closeMessage()
        void navigate("/", { state: { calculation: true } })
      }}
      onMove={(categoryId) => {
        app.closeMessage()
        open("move", { about: categoryId })
      }}
      onChoose={({ onChoose, to }) => {
        app.closeMessage()
        onChoose?.()
        if (to) void navigate(to)
      }}
    />
  )
}
