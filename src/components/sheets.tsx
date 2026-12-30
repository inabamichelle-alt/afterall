import { X } from "lucide-react"
import { useCallback, useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react"
import { useBlocker, useLocation, useNavigate } from "react-router"
import { embedded } from "../config/address"
import { messages } from "../content/messages"
import { Button, IconButton } from "./controls"

const SAME_TAP_MS = 400
const SAME_TAP_PX = 24
let lastTap = { x: 0, y: 0 }
let sheetsMoved = -Infinity

/**
 * The second tap of a double tap must not land on what a sheet covered, or on the sheet that just opened (EC-47).
 * Only a tap in the same place counts. The keyboard's clicks have no place, and always pass.
 */
window.addEventListener(
  "click",
  (event) => {
    const samePlace = Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < SAME_TAP_PX
    if (event.detail > 0 && samePlace && performance.now() - sheetsMoved < SAME_TAP_MS) {
      event.preventDefault()
      event.stopPropagation()
    } else if (event.detail > 0) lastTap = { x: event.clientX, y: event.clientY }
  },
  true,
)

/** The browser's own dialog: it holds the focus, and gives it back when it closes. */
function Dialog({
  className,
  role,
  onClose,
  children,
}: {
  className: string
  role?: "alertdialog"
  onClose: () => void
  children: (titleId: string) => ReactNode
}) {
  const id = useId()
  const box = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = box.current
    if (!dialog) return
    // Escape is ours, so that a form with changes can ask first.
    dialog.setAttribute("closedby", "none")
    dialog.showModal()
    sheetsMoved = performance.now()
    dialog.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true })
    return () => {
      dialog.close()
      sheetsMoved = performance.now()
      // The button that opened it may be gone.
      requestAnimationFrame(() => {
        // Safari leaves the focus on the sheet behind this one, not on anything in it.
        if (document.activeElement === document.body || document.activeElement instanceof HTMLDialogElement) {
          // A sheet behind this one comes first, or Escape would no longer reach it.
          const behind = [...document.querySelectorAll<HTMLElement>("dialog[open] h2")].at(-1)
          const title = behind ?? document.querySelector<HTMLElement>("h1")
          title?.focus({ preventScroll: true })
        }
      })
    }
  }, [])

  // On the whole page: in Safari, Tab can leave the sheet for the browser's own bar, and Escape still has to work.
  const close = useRef(onClose)
  // Before the sheet is drawn, so that an Escape right after it opens counts too.
  useLayoutEffect(() => {
    close.current = onClose
  }, [onClose])
  useLayoutEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      // Only the one in front.
      if ([...document.querySelectorAll("dialog[open]")].at(-1) !== box.current) return
      event.preventDefault()
      close.current()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <dialog
      ref={box}
      className={className}
      role={role}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      {children(id)}
    </dialog>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog className="sheet" onClose={onClose}>
      {(id) => (
        // One box inside, so a tap on the dialog itself is a tap beside the sheet.
        <div className="sheet-inside">
          <div className="sheet-top">
            <h2 id={id} tabIndex={-1}>
              {title}
            </h2>
            <IconButton icon={X} label="Close" onClick={onClose} />
          </div>
          {children}
        </div>
      )}
    </Dialog>
  )
}

/** Buttons name the action, never "Yes" and "No". */
export function ConfirmDialog({
  title,
  action,
  keep,
  onAction,
  onKeep,
}: {
  title: string
  action: string
  keep: string
  onAction: () => void
  onKeep: () => void
}) {
  return (
    <Dialog className="confirm" role="alertdialog" onClose={onKeep}>
      {(id) => (
        <div className="confirm-inside">
          <h2 id={id} tabIndex={-1}>
            {title}
          </h2>
          <div className="actions">
            <Button look="main" onClick={onKeep}>
              {keep}
            </Button>
            <Button onClick={onAction}>{action}</Button>
          </div>
        </div>
      )}
    </Dialog>
  )
}

const FRAME_MS = 300

/** An open sheet is a step in the history, so the Back button closes the sheet and not the screen (EC-48). */
export function useSheet<Name extends string>() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { sheet?: Name; about?: string } | null
  const { pathname, search } = location
  const open = useCallback(
    /** `about` is the expense it shows. `instead` takes the place of the sheet that is open now. */
    (sheet: Name, { about, instead = false }: { about?: string; instead?: boolean } = {}) =>
      void navigate({ pathname, search }, { state: { sheet, ...(about ? { about } : {}) }, replace: instead }),
    [navigate, pathname, search],
  )
  const going = useRef(false)
  const now = useRef(state)
  useEffect(() => {
    now.current = state
  }, [state])
  const close = useCallback(() => {
    // Going back takes a moment. A second tap must not go back twice.
    const entry = embedded ? now.current : (window.history.state as { usr?: { sheet?: string } } | null)?.usr
    if (going.current || !entry?.sheet) return
    going.current = true
    const arrived = () => (going.current = false)
    // In a frame the history is the app's own, and says nothing when it has moved.
    if (embedded) setTimeout(arrived, FRAME_MS)
    else window.addEventListener("popstate", arrived, { once: true })
    void navigate(-1)
  }, [navigate])
  return { sheet: state?.sheet ?? null, about: state?.about ?? null, open, close }
}

/** Asks before leaving a form where something was typed (EC-49). `leave` goes without asking. */
export function useLeaveCheck(changed: boolean, onLeave: () => void, onPage = false) {
  const saved = useRef(false)
  const leave = useCallback(() => {
    if (saved.current) return
    saved.current = true
    onLeave()
  }, [onLeave])
  const isDone = () => saved.current
  /** `isDone` is true once it is saved: a second tap on Save does nothing (EC-47). */
  return { leave, isDone, question: <LeaveQuestion changed={changed} isDone={isDone} onPage={onPage} /> }
}

/** Asks before Back takes the form away. One at a time: a sheet over another form leaves it to that form. */
function LeaveQuestion({ changed, isDone, onPage }: { changed: boolean; isDone: () => boolean; onPage: boolean }) {
  // A form on a page stays there when a sheet opens over it.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => changed && !isDone() && !(onPage && currentLocation.pathname === nextLocation.pathname),
  )
  // One answer to each question, however often it is tapped. Each question is a new object.
  const answered = useRef<typeof blocker>(null)
  const answer = (then: () => void) => () => {
    if (answered.current === blocker) return
    answered.current = blocker
    then()
  }
  if (blocker.state !== "blocked") return null
  return (
    <ConfirmDialog
      title={messages.leaveForm}
      action="Leave without saving"
      keep="Keep editing"
      onAction={answer(() => blocker.proceed())}
      onKeep={answer(() => blocker.reset())}
    />
  )
}
