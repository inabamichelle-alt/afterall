import { CalendarDays, ChevronLeft, ChevronRight, Pencil } from "lucide-react"
import { useState } from "react"
import { createPortal } from "react-dom"
import { Say } from "../components/amounts"
import { CategoryPicker } from "../components/categories"
import { Button, Placeholder } from "../components/controls"
import { TextField } from "../components/fields"
import { ErrorNotice } from "../components/notices"
import { ConfirmDialog, Sheet } from "../components/sheets"
import { SheetEnd, submit } from "../components/forms"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { answerWithdrawal, joinExpenses, questionFor, removeExpense } from "../logic/bank"
import { categoryOf } from "../logic/budget"
import { canRename, nameOf, setNote } from "../logic/changes"
import { dayAndMonth, withTime } from "../logic/dates"
import { canPayInInstallments, isLargePurchase, leftToPay, takeOffPayments } from "../logic/installments"
import { centsIn, format } from "../logic/money"
import { isUnreadable } from "../logic/names"
import { chooseCategory } from "../logic/suggestions"
import type { AppData, Expense } from "../logic/types"
import { NameSheet, sortWords, useForm, whereTheyStand } from "./ExpenseSheets"
import { InstallmentForm, usePayments } from "./PaymentFields"


function Facts({ expense, data }: { expense: Expense; data: AppData }) {
  const account = data.accounts.find((a) => a.id === expense.accountId)
  const main = data.mainCurrency
  const { paid, rate } = expense
  return (
    <div className="sheet-facts">
      <p className="sheet-shop">{nameOf(expense)}</p>
      <p className="sheet-amount">
        <Say>{`${expense.kind === "refund" ? "+" : ""}${format(paid.cents, paid.currency)}`}</Say>
      </p>
      {paid.currency !== main && (
        <p className="sheet-converted">
          <Say>{format(centsIn(paid, main, rate), main)}</Say>
        </p>
      )}
      <p className="sheet-when">{withTime(dayAndMonth(expense.date), expense.time)}</p>
      <p className="sheet-when">
        {account?.name}
        {account?.ending && `, ending ${account.ending}`}
      </p>
    </div>
  )
}

/**
 * Sorts one expense that is waiting to be checked: first its question, if it has one, then its category.
 * In a sheet when it arrives, and on a page when several are checked in a row.
 */
export function SortForm({
  expense,
  onDone,
  onPage = false,
  onPrevious,
  onNext,
}: {
  expense: Expense
  onDone: () => void
  onPage?: boolean
  /** The expenses before and after this one, when there are any. Nothing has to be answered first. */
  onPrevious?: (() => void) | undefined
  onNext?: (() => void) | undefined
}) {
  // As it was when it opened: saving changes the expense while the sheet is still closing.
  const [suggested] = useState(() => categoryOf(expense))
  const [chosen, setChosen] = useState(suggested)
  const [note, setText] = useState(expense.note ?? "")
  const [problem, setProblem] = useState<string | null>(null)
  const [naming, setNaming] = useState(false)
  // Where they were going when they were asked about what they typed.
  const [asking, setAsking] = useState<{ go: () => void } | null>(null)
  // Kept: once it is saved, the expense is only the first payment.
  const [whole] = useState(expense)
  const payments = usePayments(whole.paid)
  // null until they first open it, so going back can give the focus to the button.
  const [paying, setPaying] = useState<boolean | null>(null)
  const changed = chosen !== suggested || note.trim() !== (expense.note ?? "") || (!!paying && payments.changed)
  const { app, save, leave, failed, question: leaving } = useForm({ id: expense.id, onClose: onDone, onPage }, changed)
  const { data } = app
  const [asked, setAsked] = useState(() => questionFor(data, expense))
  const [spent, setSpent] = useState(false)

  const later = () => {
    // In a sheet, closing asks by itself.
    if (onPage && changed) setAsking({ go: leave })
    else onDone()
  }
  const move = (go: () => void) => () => (changed ? setAsking({ go }) : go())
  const moves = (onPrevious || onNext) && (
    <div className="moves" role="group" aria-label={messages.toCheckMoves}>
      {onPrevious && (
        <Button look="text" onClick={move(onPrevious)}>
          <ChevronLeft className="icon" aria-hidden="true" />
          Previous
        </Button>
      )}
      {onNext && (
        <Button look="text" className="move-next" onClick={move(onNext)}>
          Next
          <ChevronRight className="icon" aria-hidden="true" />
        </Button>
      )}
    </div>
  )
  const questions = (
    <>
      {leaving}
      {asking && (
        <ConfirmDialog
          title={messages.leaveForm}
          action="Leave without saving"
          keep="Keep editing"
          onKeep={() => setAsking(null)}
          onAction={asking.go}
        />
      )}
    </>
  )
  const laterButton = (
    <Button look="text" onClick={later}>
      Leave it for later
    </Button>
  )
  const facts = <Facts expense={expense} data={data} />

  if (paying) {
    return (
      <>
        {moves}
        <div className="sorting">
          <Facts expense={whole} data={data} />
          <h3 className="sorting-question">{messages.payInInstallments}</h3>
          <InstallmentForm
            expense={whole}
            payments={payments}
            save={(label, apply, say) => {
              save(label, (now) => apply(setNote(now, expense.id, note)), say)
            }}
            leave={() => setPaying(false)}
            failed={failed}
            autoFocus
          >
            <Button look="text" onClick={() => setPaying(false)}>
              Keep it as one payment
            </Button>
          </InstallmentForm>
        </div>
        {questions}
      </>
    )
  }

  if (asked) {
    const answers = {
      installmentRefund: () => {
        if (asked.type !== "installmentRefund") return
        const { installment } = asked
        const value = centsIn(expense.paid, installment.total.currency, expense.rate)
        const less = Math.min(value, leftToPay(installment).cents)
        const words = messages.lessToPay(format(less, installment.total.currency), installment.name)
        const rest = value > less ? ` ${messages.restIsMoneyBack(format(value - less, installment.total.currency))}` : ""
        save(words, (now) => takeOffPayments(now, installment.id, expense.id), () => ({ text: words + rest }))
      },
      duplicate: () => save(messages.removedDuplicate, (now) => removeExpense(now, expense.id), undefined, true),
      addedByHand: () => {
        if (asked.type !== "addedByHand") return
        const { match } = asked
        const kept = match.note && match.categoryId ? "note and category are" : match.note ? "note is" : match.categoryId ? "category is" : ""
        save(messages.joined(kept), (now) => joinExpenses(now, match.id, expense.id))
      },
      withdrawal: () => {
        const answer = (now: AppData): AppData => ({
          ...now,
          expenses: now.expenses.map((e) => (e.id === expense.id ? answerWithdrawal(e, "wallet") : e)),
        })
        save(messages.ownTransfer, answer, (now) => whereTheyStand(now, expense.id))
      },
    }
    const words = {
      duplicate: ["Remove this one", "Keep both"],
      addedByHand: ["Join them", "Keep both"],
      withdrawal: ["Still in my wallet", "Spent"],
      installmentRefund: ["Take it off", "Count as money back"],
    }[asked.type]
    return (
      <>
        {moves}
        <div className="sorting">
          {facts}
          <p className="sorting-question">
            <Say>{asked.text}</Say>
          </p>
          {asked.type === "installmentRefund" && (
            <p className="sheet-line">
              <Say>{messages.takeOffHow(format(leftToPay(asked.installment).cents, asked.installment.total.currency))}</Say>
            </p>
          )}
          <div className="sheet-end">
            <div role="alert">
              {failed && (
                <ErrorNotice>
                  <p>{messages.notSaved}</p>
                </ErrorNotice>
              )}
            </div>
            <div className="actions sorting-answers">
              <Button onClick={() => answers[asked.type]()}>{words[0]}</Button>
              <Button
                onClick={() => {
                              setSpent(asked.type === "withdrawal")
                  setAsked(null)
                }}
              >
                {words[1]}
              </Button>
            </div>
            {laterButton}
          </div>
        </div>
      </>
    )
  }

  const confirming = chosen !== null && chosen === suggested
  const done = () => {
    if (!chosen) return setProblem(messages.chooseCategory)
    const { label, say } = sortWords(app, expense, chosen, confirming)
    const sort = (now: AppData) => {
      const answered = spent
        ? { ...now, expenses: now.expenses.map((e) => (e.id === expense.id ? answerWithdrawal(e, "spent") : e)) }
        : now
      return setNote(chooseCategory(answered, expense.id, chosen), expense.id, note)
    }
    save(label, sort, say)
  }
  const reason = suggested && expense.suggestion?.categoryId === suggested ? expense.suggestion.reason : null

  return (
    <>
      {moves}
      <form className="sorting" onSubmit={submit(done)} noValidate>
        {facts}
        {canRename(expense) && isUnreadable(nameOf(expense)) && (
          <Button look="text" className="sorting-name" onClick={() => setNaming(true)}>
            <Pencil className="icon" aria-hidden="true" />
            Change name
          </Button>
        )}
        <CategoryPicker
          data={data}
          first={suggested}
          chosen={chosen}
          reason={suggested ? reason : messages.noSuggestion}
          onChoose={(id) => {
            setChosen(id)
            setProblem(null)
          }}
          onCreate={app.addCategory}
        />
        <TextField label="What was it? (optional)" value={note} onChange={(event) => setText(event.target.value)} />
        {!spent && isLargePurchase(expense) && canPayInInstallments(expense, today()) && (
          <Button look="text" className="sorting-name" autoFocus={paying === false} onClick={() => setPaying(true)}>
            <CalendarDays className="icon" aria-hidden="true" />
            {messages.payInInstallments}
          </Button>
        )}
        <SheetEnd failed={failed} problem={problem} label={confirming ? "Looks right" : "Save"}>
          {laterButton}
        </SheetEnd>
      </form>
      {naming && createPortal(<NameSheet nested expense={expense} onClose={() => setNaming(false)} />, document.body)}
      {questions}
    </>
  )
}

/** The sheet for an expense that arrives: the layout of version B in the chosen look. */
export function ArrivalSheet({ expense, onClose, loading = false }: { expense: Expense; onClose: () => void; loading?: boolean }) {
  // Kept: an answered withdrawal is no longer one while the sheet is closing.
  const [title] = useState(
    expense.kind === "refund" ? messages.moneyBackTitle : expense.kind === "withdrawal" ? messages.withdrawal : "New expense",
  )
  return (
    <Sheet title={title} onClose={onClose}>
      {loading ? (
        <div className="sheet-facts" aria-busy="true">
          <span className="spoken">{messages.loading}</span>
          <Placeholder size="number" />
          <Placeholder size="line" />
          <Placeholder size="line" />
        </div>
      ) : (
        <SortForm expense={expense} onDone={onClose} />
      )}
    </Sheet>
  )
}
