import { useState, type FormEvent, type ReactNode } from "react"
import { messages } from "../content/messages"
import type { AppData } from "../logic/types"
import { useApp } from "../state/store"
import { Button } from "./controls"
import { ErrorNotice } from "./notices"
import { ConfirmDialog, useLeaveCheck } from "./sheets"

// What every form shares: saving, ER-05, the question before leaving, and the first field with a problem.

export function SheetEnd({ failed, problem, label, children }: { failed: boolean; problem?: string | null; label: string; children?: ReactNode }) {
  return (
    <div className="sheet-end">
      <div role="alert">
        {(failed || problem) && (
          <ErrorNotice>
            <p>{failed ? messages.notSaved : problem}</p>
          </ErrorNotice>
        )}
      </div>
      {/* A press must not leave the field yet: its message would move this button away before the click. */}
      <Button look="main" type="submit" onMouseDown={(event) => event.preventDefault()}>
        {failed ? "Try again" : label}
      </Button>
      {children}
    </div>
  )
}

export const submit = (then: () => void) => (event: FormEvent) => {
  event.preventDefault()
  // A form in a sheet over another form is drawn outside it, but React would still tell it.
  event.stopPropagation()
  then()
}

/** On save, the focus moves to the first field with a problem. */
export function focusFirstProblem(form: HTMLElement | null) {
  form?.querySelector<HTMLElement>("[aria-invalid=true], [data-wrong]")?.focus()
}

export const currencies = [
  { value: "EUR", label: "Euro (€)" },
  { value: "USD", label: "US dollar ($)" },
]

/**
 * A form that changes the plan, the settings or a list. Everything has Undo.
 * `nested` is for a sheet over another one: closing it isn't a step back in the history, so it asks by itself.
 */
export function usePlanForm(onClose: () => void, changed: boolean, nested = false) {
  const app = useApp()
  const [failed, setFailed] = useState(false)
  const [asking, setAsking] = useState(false)
  const { leave, question, isDone } = useLeaveCheck(changed, onClose)
  const save = (apply: (data: AppData) => AppData, words: Parameters<typeof app.update>[1]) => {
    if (isDone()) return
    const saved = app.update(apply, words)
    setFailed(!saved)
    if (saved) leave()
  }
  const close = () => (nested && changed ? setAsking(true) : onClose())
  const questions = (
    <>
      {!nested && question}
      {asking && (
        <ConfirmDialog
          title={messages.leaveForm}
          action="Leave without saving"
          keep="Keep editing"
          onKeep={() => setAsking(false)}
          onAction={leave}
        />
      )}
    </>
  )
  return { app, save, leave, close, failed, question: questions }
}
