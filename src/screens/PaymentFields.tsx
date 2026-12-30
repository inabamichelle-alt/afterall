import { useRef, useState, type ReactNode } from "react"
import { Say } from "../components/amounts"
import { AmountField, TextField } from "../components/fields"
import { focusFirstProblem, SheetEnd, submit } from "../components/forms"
import { Sheet } from "../components/sheets"
import { messages } from "../content/messages"
import { readAmount, readPayments } from "../logic/amountInput"
import { nameOf } from "../logic/changes"
import { checkEach, costOf, schedule, startInstallments } from "../logic/installments"
import { format } from "../logic/money"
import type { AppData, Expense, Money } from "../logic/types"
import { useForm, whereTheyStand, type Words } from "./ExpenseSheets"

// "How many payments, and does the shop charge extra?" The same in Try a purchase and for an expense.

/** Reads the two fields. `price` is null until there is one. */
export function usePayments(price: Money | null) {
  const [typed, setTyped] = useState({ payments: "", each: "" })
  const [checked, setChecked] = useState({ payments: false, each: false })
  const { count, problem } = readPayments(typed.payments)
  const monthly = typed.each.trim() && count !== 1 ? readAmount(typed.each) : null
  const extra = price && count && monthly?.cents ? checkEach(price, count, monthly.cents) : null
  const eachProblem = monthly?.problem ?? (extra === "less" ? messages.lessThanPrice : null)
  const each = extra && extra !== "less" && extra !== "even" ? extra : undefined
  return {
    typed,
    setTyped,
    checked,
    setChecked,
    count,
    each,
    paymentsProblem: problem,
    eachProblem,
    ready: count !== null && !eachProblem,
    changed: typed.payments !== "" || typed.each !== "",
    checkAll: () => setChecked({ payments: true, each: true }),
  }
}

export type Payments = ReturnType<typeof usePayments>

export function PaymentsField({ payments, autoFocus = false }: { payments: Payments; autoFocus?: boolean }) {
  const { typed, setTyped, checked, setChecked } = payments
  return (
    <TextField
      label="Number of payments"
      inputMode="numeric"
      autoFocus={autoFocus}
      value={typed.payments}
      problem={checked.payments ? payments.paymentsProblem : null}
      onBlur={() => typed.payments && setChecked({ ...checked, payments: true })}
      onChange={(event) => setTyped({ ...typed, payments: event.target.value })}
    />
  )
}

export function EachField({ payments }: { payments: Payments }) {
  const { typed, setTyped, checked, setChecked } = payments
  // One payment is the price itself.
  if (payments.count === 1) return null
  return (
    <AmountField
      label="Monthly payment (optional)"
      hint={messages.eachHint}
      value={typed.each}
      problem={checked.each ? payments.eachProblem : null}
      onBlur={() => setChecked({ ...checked, each: true })}
      onChange={(event) => setTyped({ ...typed, each: event.target.value })}
    />
  )
}

/** "6 payments of €105.00", and what the shop charges on top (EC-42). */
export function CostWords({ price, count, each }: { price: Money; count: number; each?: Money | undefined }) {
  const plan = { total: price, payments: count, ...(each ? { each } : {}) }
  const amounts = schedule({ ...plan, id: "", name: "", firstDate: "2027-01-01", paid: 0, state: "planned" }).map((p) => p.amount.cents)
  const money = (cents: number) => format(cents, price.currency)
  const [first = 0] = amounts
  const last = amounts.at(-1) ?? first
  const { total, extra } = costOf(plan)
  return (
    <div className="cost">
      <p>
        <Say>{last === first ? messages.eachPayment(count, money(first)) : messages.lastDiffers(count, money(first), money(last))}</Say>
      </p>
      {extra.cents > 0 && (
        <p>
          <Say>{`${messages.inTotal(money(total.cents))}. ${messages.extraCost(money(extra.cents))}.`}</Say>
        </p>
      )}
    </div>
  )
}

type Save = (label: string, apply: (data: AppData) => AppData, say: Words) => void

/** Turns an expense into an installment (UC-22). `leave` is for one payment, where nothing changes. */
export function InstallmentForm({
  expense,
  payments,
  save,
  leave,
  failed,
  autoFocus = false,
  children,
}: {
  expense: Expense
  payments: Payments
  save: Save
  leave: () => void
  failed: boolean
  autoFocus?: boolean
  children?: ReactNode
}) {
  const form = useRef<HTMLFormElement>(null)
  const { count, each, ready } = payments
  const done = () => {
    payments.checkAll()
    if (!ready || count === null) return requestAnimationFrame(() => focusFirstProblem(form.current))
    if (count === 1) return leave()
    const label = messages.inPayments(nameOf(expense), count)
    save(
      label,
      (now) => startInstallments(now, expense.id, count, each),
      (now) => {
        const after = whereTheyStand(now, expense.id)
        return { ...after, text: `${label} ${after.text}` }
      },
    )
  }
  return (
    <form className="sorting" ref={form} onSubmit={submit(done)} noValidate>
      <PaymentsField payments={payments} autoFocus={autoFocus} />
      <EachField payments={payments} />
      <div className="converted" role="status">
        {ready && count !== null && <CostWords price={expense.paid} count={count} each={each} />}
        <p>{messages.firstCounts}</p>
      </div>
      <SheetEnd failed={failed} label="Save">
        {children}
      </SheetEnd>
    </form>
  )
}

export function InstallmentSheet({ expense: opened, onClose }: { expense: Expense; onClose: () => void }) {
  // Kept: once it is saved, the expense is only the first payment.
  const [expense] = useState(opened)
  const payments = usePayments(expense.paid)
  const { save, leave, failed, question } = useForm({ id: expense.id, onClose }, payments.changed)
  return (
    <Sheet title="Mark as installment" onClose={onClose}>
      <p className="sheet-line">
        {nameOf(expense)}, <Say>{format(expense.paid.cents, expense.paid.currency)}</Say>
      </p>
      <InstallmentForm expense={expense} payments={payments} save={save} leave={leave} failed={failed} />
      {question}
    </Sheet>
  )
}
