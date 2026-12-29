import { Plus, Trash2 } from "lucide-react"
import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { Say } from "../components/amounts"
import { CategoryPicker } from "../components/categories"
import { Button } from "../components/controls"
import { AmountField, SelectField, TextField } from "../components/fields"
import { ErrorNotice } from "../components/notices"
import { Sheet, useLeaveCheck } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { amountText, readAmount } from "../logic/amountInput"
import { categoryOf, messageAfter } from "../logic/budget"
import {
  canSort, editExpense, joinSplit, MOST_PARTS, nameOf, setNote, splitExpense, splitRest, type Edit,
} from "../logic/changes"
import { format } from "../logic/money"
import { chooseCategory } from "../logic/suggestions"
import type { AppData, Currency, Expense } from "../logic/types"
import { useApp, type Message } from "../state/store"

type Props = { expense: Expense; onClose: () => void }
type Words = (data: AppData) => Omit<Message, "undo">

/** Saving, ER-05, and the question before leaving, the same for every sheet. */
function useForm({ expense, onClose }: Props, changed: boolean) {
  const app = useApp()
  const [failed, setFailed] = useState(false)
  const { leave, question, isDone } = useLeaveCheck(changed, onClose)
  const save = (label: string, apply: (data: AppData) => AppData, say: Words = () => ({ text: label })) => {
    if (isDone()) return
    const saved = app.change({ id: expense.id, label, apply, say })
    setFailed(!saved)
    if (saved) leave()
  }
  return { app, save, leave, failed, question }
}

function SheetEnd({ failed, problem, label, children }: { failed: boolean; problem?: string | null; label: string; children?: ReactNode }) {
  return (
    <div className="sheet-end">
      <div role="alert">
        {(failed || problem) && (
          <ErrorNotice>
            <p>{failed ? messages.notSaved : problem}</p>
          </ErrorNotice>
        )}
      </div>
      <Button look="main" type="submit">
        {failed ? "Try again" : label}
      </Button>
      {children}
    </div>
  )
}

const submit = (then: () => void) => (event: FormEvent) => {
  event.preventDefault()
  then()
}

/** The message about where they stand, with a way to see what changed when the month is over. */
export function whereTheyStand(data: AppData, id: string): Omit<Message, "undo"> {
  const expense = data.expenses.find((e) => e.id === id)
  if (!expense) return { text: messages.changesSaved }
  const { text, action } = messageAfter(data, expense, today())
  return { text, ...(action === "seeWhatChanged" ? { seeWhatChanged: true } : {}) }
}

/** What there is to do about the category: check a suggestion, choose one, or change it. */
export const categoryAction = (expense: Expense) =>
  !categoryOf(expense) ? "Choose a category" : expense.checked ? "Change category" : "Check category"

export function CategorySheet(props: Props) {
  const { expense, onClose } = props
  const now = categoryOf(expense)
  const [chosen, setChosen] = useState(now)
  const [problem, setProblem] = useState<string | null>(null)
  const { app, save, leave, failed, question } = useForm(props, chosen !== now)
  const name = app.data.categories.find((c) => c.id === chosen)?.name ?? ""
  const confirming = !expense.checked && chosen !== null && chosen === now

  const done = () => {
    if (!chosen) return setProblem(messages.chooseCategory)
    // Nothing to change.
    if (expense.checked && chosen === now) return leave()
    const label = messages.moved(name, nameOf(expense))
    save(label, (data) => chooseCategory(data, expense.id, chosen), (data) =>
      confirming ? whereTheyStand(data, expense.id) : { text: label },
    )
  }

  return (
    <Sheet title={categoryAction(expense)} onClose={onClose}>
      <form onSubmit={submit(done)} noValidate>
        <CategoryPicker
          data={app.data}
          titled={false}
          first={now}
          chosen={chosen}
          reason={expense.checked ? null : (expense.suggestion?.reason ?? messages.noSuggestion)}
          onChoose={(id) => {
            setChosen(id)
            setProblem(null)
          }}
        />
        <SheetEnd failed={failed} problem={problem} label={confirming ? "Looks right" : "Save"} />
      </form>
      {question}
    </Sheet>
  )
}

export function NoteSheet(props: Props) {
  const { expense, onClose } = props
  const before = expense.note ?? ""
  const [note, setText] = useState(before)
  const changed = note.trim() !== before
  const { save, leave, failed, question } = useForm(props, changed)
  const done = () => {
    if (!changed) return leave()
    save(note.trim() ? messages.noteSaved : messages.noteRemoved, (data) => setNote(data, expense.id, note))
  }
  return (
    <Sheet title={before ? "Edit note" : "Add a note"} onClose={onClose}>
      <form onSubmit={submit(done)} noValidate>
        <TextField label="What was it?" value={note} onChange={(event) => setText(event.target.value)} />
        <SheetEnd failed={failed} label="Save" />
      </form>
      {question}
    </Sheet>
  )
}

type Part = { key: number; categoryId: string; amount: string }

export function SplitSheet(props: Props) {
  const { expense, onClose } = props
  const { currency, cents: total } = expense.paid
  const [start] = useState<Part[]>(() =>
    expense.splits?.length
      ? expense.splits.map((s, key) => ({ key, categoryId: s.categoryId, amount: amountText(s.cents) }))
      : [
          { key: 0, categoryId: categoryOf(expense) ?? "", amount: "" },
          { key: 1, categoryId: "", amount: "" },
        ],
  )
  const [parts, setParts] = useState(start)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [tried, setTried] = useState(false)
  const changed = JSON.stringify(parts) !== JSON.stringify(start)
  const form = useRef<HTMLFormElement>(null)
  const { app, save, leave, failed, question } = useForm(props, changed)
  const { categories } = app.data

  const read = parts.map((part) => readAmount(part.amount))
  const rest = splitRest(total, read.map((r) => r.cents))
  const money = (cents: number) => format(cents, currency)
  const restText = rest > 0 ? messages.toAssign(money(rest)) : rest < 0 ? messages.tooMuch(money(-rest)) : messages.assigned
  const repeated = (part: Part) =>
    !!part.categoryId && parts.some((p) => p.key < part.key && p.categoryId === part.categoryId)

  const change = (key: number, changes: Partial<Part>) =>
    setParts(parts.map((part) => (part.key === key ? { ...part, ...changes } : part)))

  const done = () => {
    setTried(true)
    const splits = parts.map((part, i) => ({ categoryId: part.categoryId, cents: read[i]?.cents ?? 0 }))
    if (parts.some((part) => !part.categoryId || repeated(part)) || read.some((r) => r.problem) || rest !== 0) {
      return requestAnimationFrame(() => focusFirstProblem(form.current))
    }
    if (!changed) return leave()
    save(messages.splitSaved(parts.length), (data) => splitExpense(data, expense.id, splits) ?? data)
  }

  const first = categories.find((c) => c.id === expense.splits?.[0]?.categoryId)
  return (
    <Sheet title={expense.splits?.length ? "Edit split" : "Split into categories"} onClose={onClose}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        <p className="sheet-line">
          {nameOf(expense)}, <Say>{money(total)}</Say>
        </p>
        <ol className="parts">
          {parts.map((part, i) => (
            <li key={part.key}>
              <div className="part-top">
                <h3>Part {i + 1}</h3>
                {parts.length > 2 && (
                  <Button
                    look="text"
                    aria-label={`Remove part ${i + 1}`}
                    onClick={() => {
                      setParts(parts.filter((p) => p.key !== part.key))
                      form.current?.closest("dialog")?.querySelector<HTMLElement>("h2")?.focus()
                    }}
                  >
                    <Trash2 className="icon" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>
              <div className="filter-row">
                <SelectField
                  label="Category"
                  value={part.categoryId}
                  problem={
                    tried && !part.categoryId ? messages.chooseCategory : repeated(part) ? messages.sameCategory : null
                  }
                  onChange={(event) => change(part.key, { categoryId: event.target.value })}
                  options={[{ value: "", label: "Choose one" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
                />
                <AmountField
                  label={`Amount in ${currency === "EUR" ? "euros" : "dollars"}`}
                  value={part.amount}
                  problem={tried || checked[part.key] ? (read[i]?.problem ?? null) : null}
                  onBlur={() => part.amount && setChecked({ ...checked, [part.key]: true })}
                  onChange={(event) => change(part.key, { amount: event.target.value })}
                />
              </div>
            </li>
          ))}
        </ol>
        <p className="rest" data-wrong={(tried && rest !== 0) || undefined} role="status" tabIndex={-1}>
          <Say>{restText}</Say>
        </p>
        {parts.length < Math.min(MOST_PARTS, categories.length) && (
          <Button
            look="text"
            onClick={() =>
              setParts([...parts, { key: Math.max(...parts.map((p) => p.key)) + 1, categoryId: "", amount: "" }])
            }
          >
            <Plus className="icon" aria-hidden="true" />
            Add a part
          </Button>
        )}
        <SheetEnd failed={failed} label="Save">
          {first && (
            <Button
              look="text"
              onClick={() => save(messages.splitRemoved(first.name), (data) => joinSplit(data, expense.id))}
            >
              Remove the split
            </Button>
          )}
        </SheetEnd>
      </form>
      {question}
    </Sheet>
  )
}

/** On save, the focus moves to the first field with a problem. */
function focusFirstProblem(form: HTMLElement | null) {
  form?.querySelector<HTMLElement>("[aria-invalid=true], [data-wrong]")?.focus()
}

type Typed = Record<"merchant" | "amount" | "currency" | "date" | "accountId" | "categoryId" | "note", string>

/** Everything about an expense added by hand can be changed (UC-16). */
export function EditSheet(props: Props) {
  const { expense, onClose } = props
  const split = !!expense.splits?.length
  const [start] = useState<Typed>(() => ({
    merchant: expense.merchant,
    amount: amountText(expense.paid.cents),
    currency: expense.paid.currency,
    date: expense.date,
    accountId: expense.accountId,
    categoryId: categoryOf(expense) ?? "",
    note: expense.note ?? "",
  }))
  const [typed, setTyped] = useState(start)
  const [checked, setChecked] = useState({ amount: false, date: false })
  const form = useRef<HTMLFormElement>(null)
  const changed = JSON.stringify(typed) !== JSON.stringify(start)
  const { app, save, leave, failed, question } = useForm(props, changed)
  const { accounts, categories } = app.data
  const field = (name: keyof Typed) => ({
    value: typed[name],
    onChange: (event: { target: { value: string } }) => setTyped({ ...typed, [name]: event.target.value }),
  })

  const amount = readAmount(typed.amount)
  const dateProblem = !typed.date ? messages.dateMissing : typed.date > today() ? messages.dateInFuture : null

  const done = () => {
    setChecked({ amount: true, date: true })
    if (amount.cents === null || dateProblem) {
      return requestAnimationFrame(() => focusFirstProblem(form.current))
    }
    if (!changed) return leave()
    const edit: Edit = {
      // Only the amount is required.
      merchant: typed.merchant.trim() || messages.byHand,
      paid: { cents: amount.cents, currency: typed.currency as Currency },
      date: typed.date,
      accountId: typed.accountId,
      categoryId: split ? null : typed.categoryId || null,
      note: typed.note,
    }
    save(messages.changesSaved, (data) => editExpense(data, expense.id, edit), (data) => {
      const after = whereTheyStand(data, expense.id)
      return { ...after, text: `${messages.changesSaved} ${after.text}` }
    })
  }

  return (
    <Sheet title="Edit expense" onClose={onClose}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        <div className="filter-row">
          <AmountField
            label="Amount"
            {...field("amount")}
            problem={checked.amount ? amount.problem : null}
            onBlur={() => setChecked({ ...checked, amount: true })}
          />
          <SelectField
            label="Currency"
            {...field("currency")}
            options={[
              { value: "EUR", label: "Euro (€)" },
              { value: "USD", label: "US dollar ($)" },
            ]}
          />
        </div>
        <TextField label="Shop (optional)" {...field("merchant")} />
        <div className="filter-row">
          <TextField
            label="Date"
            type="date"
            max={today()}
            {...field("date")}
            problem={checked.date ? dateProblem : null}
            onBlur={() => setChecked({ ...checked, date: true })}
          />
          <SelectField
            label="Account"
            {...field("accountId")}
            options={accounts.map((a) => ({ value: a.id, label: a.name }))}
          />
        </div>
        {!split && canSort(expense) && (
          <SelectField
            label="Category"
            {...field("categoryId")}
            options={[
              ...(start.categoryId ? [] : [{ value: "", label: messages.notSorted }]),
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        )}
        <TextField label="What was it? (optional)" {...field("note")} />
        <SheetEnd failed={failed} label="Save" />
      </form>
      {question}
    </Sheet>
  )
}
