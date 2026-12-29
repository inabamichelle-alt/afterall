import { useState } from "react"
import { Say } from "../components/amounts"
import { CategoryPicker } from "../components/categories"
import { Button, Placeholder } from "../components/controls"
import { TextField } from "../components/fields"
import { ErrorNotice } from "../components/notices"
import { Sheet } from "../components/sheets"
import { messages } from "../content/messages"
import { categoryOf } from "../logic/budget"
import { nameOf } from "../logic/changes"
import { dayAndMonth } from "../logic/dates"
import { centsIn, format } from "../logic/money"
import type { AppData, Expense } from "../logic/types"

/**
 * The sheet for an expense that arrives: the layout of version B in the chosen look.
 * It is on /dev/components until Phase 4 connects it to the app.
 */
export function NewExpense({
  expense,
  data,
  loading = false,
  onSave,
  onClose,
}: {
  expense: Expense
  data: AppData
  loading?: boolean
  /** False when it couldn't be saved. What was typed stays. */
  onSave: (categoryId: string, note: string) => boolean
  onClose: () => void
}) {
  const suggested = categoryOf(expense)
  const [chosen, setChosen] = useState(suggested)
  const [note, setNote] = useState(expense.note ?? "")
  const [problem, setProblem] = useState<"category" | "saving" | null>(null)
  const account = data.accounts.find((a) => a.id === expense.accountId)
  const main = data.mainCurrency

  return (
    <Sheet title="New expense" onClose={onClose}>
      {loading ? (
        <div className="sheet-facts" aria-busy="true">
          <span className="spoken">{messages.loading}</span>
          <Placeholder size="number" />
          <Placeholder size="line" />
          <Placeholder size="line" />
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!chosen) return setProblem("category")
            if (!onSave(chosen, note)) setProblem("saving")
          }}
        >
          <div className="sheet-facts">
            <p className="sheet-shop">{nameOf(expense)}</p>
            <p className="sheet-amount">
              <Say>{format(expense.paid.cents, expense.paid.currency)}</Say>
            </p>
            {expense.paid.currency !== main && (
              <p className="sheet-converted">
                <Say>{format(centsIn(expense.paid, main, expense.rate), main)}</Say>
              </p>
            )}
            <p className="sheet-when">{dayAndMonth(expense.date)}</p>
            <p className="sheet-when">
              {account?.name}
              {account?.ending && `, ending ${account.ending}`}
            </p>
          </div>

          <CategoryPicker
            data={data}
            first={suggested}
            chosen={chosen}
            reason={suggested ? (expense.suggestion?.reason ?? null) : messages.noSuggestion}
            onChoose={(id) => {
              setChosen(id)
              setProblem(null)
            }}
          />

          <TextField label="What was it? (optional)" value={note} onChange={(event) => setNote(event.target.value)} />

          <div className="sheet-end">
            <div role="alert">
              {problem && (
                <ErrorNotice>
                  <p>{problem === "saving" ? messages.notSaved : messages.chooseCategory}</p>
                </ErrorNotice>
              )}
            </div>
            <Button look="main" type="submit">
              {problem === "saving" ? "Try again" : chosen === suggested && suggested ? "Looks right" : "Save"}
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  )
}
