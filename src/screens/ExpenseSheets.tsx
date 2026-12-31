import { Plus, Trash2 } from "lucide-react"
import { useRef, useState } from "react"
import { Say } from "../components/amounts"
import { CategoryPicker } from "../components/categories"
import { CreateCategory, EditCategories } from "../components/categoryEditing"
import { Button } from "../components/controls"
import { AmountField, SelectField, TextField } from "../components/fields"
import { currencies, focusFirstProblem, SheetEnd, submit } from "../components/forms"
import { ConfirmDialog, Sheet, useLeaveCheck } from "../components/sheets"
import { clock, isStillToCome, today } from "../config/demo"
import { messages } from "../content/messages"
import { knownShops } from "../data/knownShops"
import { cashId, connectedBanks, methodOf, OTHER_ACCOUNT, accountName } from "../logic/accounts"
import { amountText, readAmount } from "../logic/amountInput"
import { categoryOf, messageAfter, monthSummary } from "../logic/budget"
import {
  addByHand, canSort, editExpense, joinSplit, MOST_PARTS, nameOf, newId, renameShop, setNote, splitExpense, splitRest, type Edit,
} from "../logic/changes"
import { dayAndMonth } from "../logic/dates"
import { hasStarted, newPlanId } from "../logic/installments"
import { format, formatBoth, centsIn } from "../logic/money"
import { isNamed, sameName } from "../logic/names"
import { changeEarlier, chooseCategory, earlierElsewhere, suggest } from "../logic/suggestions"
import { addPlan, plannedOnce } from "../logic/tryPurchase"
import type { AppData, Currency, Expense, PayMethod } from "../logic/types"
import { useApp, type AppStore, type Message } from "../state/store"

type Props = { expense: Expense; onClose: () => void }
export type Words = (data: AppData) => Omit<Message, "undo">

/** Saving, ER-05, and the question before leaving, the same for every sheet. */
export function useForm({ id, onClose, onPage = false }: { id: string; onClose: () => void; onPage?: boolean }, changed: boolean) {
  const app = useApp()
  const [failed, setFailed] = useState(false)
  const { leave, question, isDone } = useLeaveCheck(changed, onClose, onPage)
  const save = (
    label: string,
    apply: (data: AppData) => AppData,
    say: Words = () => ({ text: label }),
    onlyFromMessage = false,
  ) => {
    if (isDone()) return
    const saved = app.change({ id, label, apply, say, onlyFromMessage })
    setFailed(!saved)
    if (saved) leave()
  }
  return { app, save, leave, failed, question }
}

/** The message about where they stand, with a way to see what changed when the month is over. */
export function whereTheyStand(data: AppData, id: string): Omit<Message, "undo"> {
  const expense = data.expenses.find((e) => e.id === id)
  if (!expense) return { text: messages.changesSaved }
  const { text, action, categoryId } = messageAfter(data, expense, today())
  return {
    text,
    ...(action === "seeWhatChanged" ? { seeWhatChanged: true } : {}),
    ...(action === "moveFromAnother" && categoryId ? { moveTo: categoryId } : {}),
  }
}

/**
 * The message after someone sorts an expense. A confirmed suggestion says where they stand.
 * A correction says what is remembered, and asks once about earlier expenses from the same shop.
 */
export function sortWords(app: AppStore, expense: Expense, categoryId: string, confirming: boolean): { label: string; say: Words } {
  const category = app.data.categories.find((c) => c.id === categoryId)?.name ?? ""
  const name = nameOf(expense)
  // A shop that was corrected in Settings keeps its category there, so only this expense moves.
  const fixed = app.data.learned.some((r) => r.byHand && r.categoryId !== categoryId && sameName(r.merchant, expense.merchant))
  const label = isNamed(expense) && !fixed ? messages.moved(category, name) : messages.movedOnly(category)
  const say: Words = (data) => {
    if (confirming) return whereTheyStand(data, expense.id)
    if (fixed) return { text: label }
    const earlier = earlierElsewhere(data, expense, categoryId).length
    if (!earlier) return { text: label }
    const changed = messages.changedEarlier(earlier, category)
    const changeThem = () =>
      app.changeOrSay({
        id: expense.id,
        label: changed,
        apply: (latest) => changeEarlier(latest, expense, categoryId),
        say: () => ({ text: changed }),
      })
    return {
      text: `${label} ${messages.changeEarlier(earlier, name)}`,
      choices: [{ label: "Change them", onChoose: changeThem }, { label: "Just this one" }],
    }
  }
  return { label, say }
}

/** What there is to do about the category: check a suggestion, choose one, or change it. */
export const categoryAction = (expense: Expense) =>
  !categoryOf(expense) ? "Choose a category" : expense.checked ? "Change category" : "Check category"

export function CategorySheet(props: Props) {
  const { expense, onClose } = props
  const now = categoryOf(expense)
  const [chosen, setChosen] = useState(now)
  const [problem, setProblem] = useState<string | null>(null)
  const { app, save, leave, failed, question } = useForm({ id: expense.id, onClose }, chosen !== now)
  const confirming = !expense.checked && chosen !== null && chosen === now

  const done = () => {
    if (!chosen) return setProblem(messages.chooseCategory)
    // Nothing to change.
    if (expense.checked && chosen === now) return leave()
    const { label, say } = sortWords(app, expense, chosen, confirming)
    save(label, (data) => chooseCategory(data, expense.id, chosen), say)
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
          onCreate={app.addCategory}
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
  const { save, leave, failed, question } = useForm({ id: expense.id, onClose }, changed)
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

/** The new name is for good: every expense from this shop, and the next ones (EC-26). */
export function NameSheet({ expense, onClose, nested = false }: Props & { nested?: boolean }) {
  const [asking, setAsking] = useState(false)
  const before = nameOf(expense)
  const [name, setName] = useState(before)
  const changed = name.trim() !== before
  const { save, leave, failed, question } = useForm({ id: expense.id, onClose }, changed)
  const done = () => {
    if (!changed) return leave()
    const label = name.trim() && name.trim() !== expense.merchant ? messages.renamed(name.trim()) : messages.renamedBack(expense.merchant)
    save(label, (data) => renameShop(data, expense.id, name))
  }
  return (
    // Over another sheet, closing isn't a step back in the history, so it asks here.
    <Sheet title="Change name" onClose={() => (nested && changed ? setAsking(true) : onClose())}>
      <form onSubmit={submit(done)} noValidate>
        <TextField
          label="Name"
          hint={messages.bankName(expense.merchant)}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <SheetEnd failed={failed} label="Save" />
      </form>
      {question}
      {asking && (
        <ConfirmDialog
          title={messages.leaveForm}
          action="Leave without saving"
          keep="Keep editing"
          onKeep={() => setAsking(false)}
          onAction={onClose}
        />
      )}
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
  const { app, save, leave, failed, question } = useForm({ id: expense.id, onClose }, changed)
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
              <CreateCategory
                data={app.data}
                about={`for part ${i + 1}`}
                onCreate={app.addCategory}
                onChoose={(categoryId) => change(part.key, { categoryId })}
              />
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
        <EditCategories
          onDeleted={(gone, to) => setParts((now) => now.map((p) => (p.categoryId === gone ? { ...p, categoryId: to } : p)))}
        />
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

type Typed = Record<"merchant" | "amount" | "currency" | "date" | "time" | "accountId" | "method" | "categoryId" | "note", string>

export const methods: { value: PayMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "transfer", label: "Bank transfer" },
]

/** The time can stay empty. A time that is half typed, or still to come today, can't be saved. */
function useTime({ date, time }: Typed) {
  const input = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const check = () => {
    const found = input.current?.validity.badInput
      ? messages.timeUnfinished
      : time && isStillToCome(date, time)
        ? messages.timeStillToCome
        : null
    setProblem(found)
    return found
  }
  return { check, clear: () => setProblem(null), props: { ref: input, problem, onBlur: check } }
}

/** How it was paid, and from which account. Works without a connected bank. */
function PaidWith({ data, typed, onChange }: { data: AppData; typed: Typed; onChange: (changes: Partial<Typed>) => void }) {
  const accounts = connectedBanks(data).map((a) => a.id)
  const known = typed.method === "cash" || typed.accountId === OTHER_ACCOUNT ? accounts : [...new Set([...accounts, typed.accountId])]
  return (
    <div className="filter-row">
      <SelectField
        label="How did you pay?"
        value={typed.method}
        options={methods}
        onChange={({ target }) =>
          onChange({
            method: target.value,
            // Another way to pay with the same bank keeps the account.
            ...(target.value === "cash" ? { accountId: cashId(data) } : typed.method === "cash" ? { accountId: accounts[0] ?? OTHER_ACCOUNT } : {}),
          })
        }
      />
      {typed.method !== "cash" && known.length > 0 && (
        <SelectField
          label="Account"
          value={typed.accountId}
          options={[...known, OTHER_ACCOUNT].map((id) => ({ value: id, label: accountName(data, id) }))}
          onChange={({ target }) => onChange({ accountId: target.value })}
        />
      )}
    </div>
  )
}

/** Only the amount is required (UC-09). In the other currency, both amounts and the rate are shown (UC-10). */
export function AddSheet({ onClose }: { onClose: () => void }) {
  const app = useApp()
  const { data } = app
  const { mainCurrency: main, rate } = data
  const [id] = useState(() => newId(data))
  const [start] = useState<Typed>(() => ({
    merchant: "",
    amount: "",
    currency: main,
    date: today(),
    time: clock() ?? "",
    accountId: cashId(data),
    method: "cash",
    categoryId: "",
    note: "",
  }))
  const [typed, setTyped] = useState(start)
  const [checked, setChecked] = useState({ amount: false, date: false })
  const form = useRef<HTMLFormElement>(null)
  const changed = JSON.stringify(typed) !== JSON.stringify(start)
  const { save, failed, question } = useForm({ id, onClose }, changed)
  const field = (name: keyof Typed) => ({
    value: typed[name],
    onChange: (event: { target: { value: string } }) => setTyped({ ...typed, [name]: event.target.value }),
  })

  const merchant = typed.merchant.trim()
  const suggestion = merchant ? suggest(merchant, { learned: data.learned, categories: data.categories, knownShops }) : null
  // Their own choice stays, whatever they type after it.
  const chosen = typed.categoryId || suggestion?.categoryId || null
  const amount = readAmount(typed.amount)
  const currency = typed.currency as Currency
  const inFuture = typed.date > today()
  const time = useTime(typed)
  // Until they choose one, the time is now. For another day nobody knows it.
  const [timeChosen, setTimeChosen] = useState(false)
  const changeDate = (date: string) => {
    setTyped({ ...typed, date, ...(timeChosen ? {} : { time: date === today() ? start.time : "" }) })
    time.clear()
  }
  const dateProblem = !typed.date ? messages.dateMissing : inFuture ? messages.dateForComingUp : null

  /** ER-11. It becomes a plan: it has no category or note, so a note is only used when there is no shop. */
  const addToComingUp = () => {
    setChecked({ amount: true, date: true })
    if (amount.cents === null) return requestAnimationFrame(() => focusFirstProblem(form.current))
    const paid = { cents: amount.cents, currency }
    const name = merchant || typed.note.trim() || messages.plannedPurchase
    const plan = plannedOnce(newPlanId(data), name, paid, typed.date)
    // This month's plans count from today, like Electricity does.
    const say: Words = (now) => {
      const { left, state } = monthSummary(now, today())
      const counts = hasStarted(plan, today()) && state !== "noIncome"
      if (!counts) return { text: messages.addedToComingUp }
      return left < 0
        ? { text: `${messages.addedToComingUp} ${messages.monthOver(format(-left, main))}`, seeWhatChanged: true }
        : { text: `${messages.addedToComingUp} ${messages.leftThisMonth(format(left, main))}` }
    }
    save(messages.addedToComingUp, (now) => addPlan(now, plan), say, true)
  }

  const done = () => {
    setChecked({ amount: true, date: true })
    const timeProblem = time.check()
    if (amount.cents === null || dateProblem || timeProblem) {
      return requestAnimationFrame(() => focusFirstProblem(form.current))
    }
    const { date, accountId, note } = typed
    const method = typed.method as PayMethod
    const edit: Edit = { merchant, paid: { cents: amount.cents, currency }, date, time: typed.time, accountId, method, categoryId: chosen, note }
    save(
      messages.added,
      (now) => addByHand(now, id, edit),
      (now) => {
        const after = whereTheyStand(now, id)
        // "Added to February" already says it.
        return date < `${today().slice(0, 7)}-01` ? after : { ...after, text: `${messages.added} ${after.text}` }
      },
      true,
    )
  }

  return (
    <Sheet title="New expense" onClose={onClose}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        <div className="filter-row">
          <AmountField
            label="Amount"
            {...field("amount")}
            problem={checked.amount ? amount.problem : null}
            onBlur={() => setChecked({ ...checked, amount: true })}
          />
          <SelectField label="Currency" {...field("currency")} options={currencies} />
        </div>
        <div role="status" className={currency !== main && amount.cents !== null ? "converted" : "spoken"}>
          {currency !== main && amount.cents !== null && (
            <>
              <p className="converted-amount">
                <Say>{formatBoth({ cents: amount.cents, currency }, main, rate)}</Say>
              </p>
              <p>{messages.demoRate(format(centsIn({ cents: 100, currency: "EUR" }, "USD", rate), "USD"))}</p>
              {data.rateFrom && <p>{messages.oldRate(dayAndMonth(data.rateFrom))}</p>}
            </>
          )}
        </div>
        <TextField label="Shop (optional)" {...field("merchant")} />
        <CategoryPicker
          data={data}
          first={suggestion?.categoryId ?? null}
          chosen={chosen}
          reason={!merchant || (typed.categoryId && typed.categoryId !== suggestion?.categoryId) ? null : (suggestion?.reason ?? messages.noSuggestion)}
          onChoose={(categoryId) => setTyped((now) => ({ ...now, categoryId }))}
          onCreate={app.addCategory}
        />
        <div className="filter-row">
          <TextField
            label="Date"
            type="date"
            value={typed.date}
            onChange={(event) => changeDate(event.target.value)}
            problem={checked.date ? dateProblem : null}
            onBlur={() => setChecked({ ...checked, date: true })}
          />
          <TextField
            label="Time (optional)"
            type="time"
            value={typed.time}
            {...time.props}
            onChange={(event) => {
              setTyped({ ...typed, time: event.target.value })
              setTimeChosen(true)
              time.clear()
            }}
          />
        </div>
        {checked.date && inFuture && <Button onClick={addToComingUp}>Add to Coming up</Button>}
        <PaidWith data={data} typed={typed} onChange={(changes) => setTyped({ ...typed, ...changes })} />
        <TextField label="What was it? (optional)" {...field("note")} />
        <SheetEnd failed={failed} label="Save" />
      </form>
      {question}
    </Sheet>
  )
}

/** Everything about an expense added by hand can be changed (UC-16). */
export function EditSheet(props: Props) {
  const { expense, onClose } = props
  const app = useApp()
  const split = !!expense.splits?.length
  const [start] = useState<Typed>(() => ({
    merchant: expense.merchant,
    amount: amountText(expense.paid.cents),
    currency: expense.paid.currency,
    date: expense.date,
    time: expense.time ?? "",
    accountId: expense.accountId,
    method: methodOf(expense, app.data),
    categoryId: categoryOf(expense) ?? "",
    note: expense.note ?? "",
  }))
  const [typed, setTyped] = useState(start)
  const [checked, setChecked] = useState({ amount: false, date: false })
  const form = useRef<HTMLFormElement>(null)
  const changed = JSON.stringify(typed) !== JSON.stringify(start)
  const { save, leave, failed, question } = useForm({ id: expense.id, onClose }, changed)
  const { categories } = app.data
  const field = (name: keyof Typed) => ({
    value: typed[name],
    onChange: (event: { target: { value: string } }) => setTyped({ ...typed, [name]: event.target.value }),
  })

  const amount = readAmount(typed.amount)
  const dateProblem = !typed.date ? messages.dateMissing : typed.date > today() ? messages.dateInFuture : null
  const time = useTime(typed)

  const done = () => {
    setChecked({ amount: true, date: true })
    const timeProblem = time.check()
    if (amount.cents === null || dateProblem || timeProblem) {
      return requestAnimationFrame(() => focusFirstProblem(form.current))
    }
    if (!changed) return leave()
    const edit: Edit = {
      // Only the amount is required.
      merchant: typed.merchant.trim() || messages.byHand,
      paid: { cents: amount.cents, currency: typed.currency as Currency },
      date: typed.date,
      time: typed.time,
      accountId: typed.accountId,
      method: typed.method as PayMethod,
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
            options={currencies}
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
          <TextField
            label="Time (optional)"
            type="time"
            value={typed.time}
            {...time.props}
            onChange={(event) => {
              setTyped({ ...typed, time: event.target.value })
              time.clear()
            }}
          />
        </div>
        <PaidWith data={app.data} typed={typed} onChange={(changes) => setTyped({ ...typed, ...changes })} />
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
