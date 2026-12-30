import { dateIn, isActiveIn, minutesBefore, monthOf } from "./dates"
import { hasStarted, recordPayment, schedule } from "./installments"
import type { AppData, Expense, ExpenseKind, Money } from "./types"

/** How long ago the banks were updated when the app opens. */
export const UPDATED_MINUTES_AGO = 4

/**
 * Someone comes back later in the same month. What was due in between has arrived from the bank:
 * income, fixed costs and installment payments. Everything they changed stays.
 */
export function catchUp(data: AppData, from: string, now: string): AppData {
  const today = now.slice(0, 10)
  const month = monthOf(today)
  const updatedAt = minutesBefore(now, UPDATED_MINUTES_AGO)
  const accounts = data.accounts.map((a) => (a.status === "connected" && a.updatedAt < updatedAt ? { ...a, updatedAt } : a))
  const banks = accounts.filter((a) => a.type === "current" && a.status === "connected")
  const [firstBank] = banks
  if (!firstBank) return { ...data, accounts }

  const isDue = (date: string) => date > from && date <= today
  const arrived = (id: string, kind: ExpenseKind) =>
    data.expenses.some((e) => e.linkedTo === id && e.kind === kind && (e.forMonth ?? monthOf(e.date)) === month)
  const record = (plan: { id: string; name: string }, paid: Money, date: string, kind: ExpenseKind): Expense => ({
    id: `${month}-${plan.id}`,
    merchant: plan.name,
    paid,
    rate: data.rate,
    date,
    accountId: (banks.find((a) => a.currency === paid.currency) ?? firstBank).id,
    source: "bank",
    status: "settled",
    kind,
    categoryId: null,
    checked: true,
    inBudget: true,
    linkedTo: plan.id,
  })

  const incomes = data.incomes
    .filter((i) => isActiveIn(i, month) && !i.leftOut?.includes(month) && isDue(dateIn(month, i.day)) && !arrived(i.id, "income"))
    .map((i) => record(i, i.amount, dateIn(month, i.day), "income"))
  const fixed = data.fixedCosts
    .filter((c) => isActiveIn(c, month) && isDue(dateIn(month, c.day)) && !arrived(c.id, "fixed"))
    .map((c) => record({ id: c.id, name: c.merchant ?? c.name }, c.amount, dateIn(month, c.day), "fixed"))
  const payments = data.installments.flatMap((installment) => {
    const next = hasStarted(installment, today) ? schedule(installment).find((p) => !p.paid) : undefined
    return next && isDue(next.date) ? [recordPayment(installment, record(installment, next.amount, next.date, "installment"))] : []
  })
  const added = [...incomes, ...fixed, ...payments.map((p) => p.expense)]
  if (!added.length) return { ...data, accounts }
  return {
    ...data,
    accounts,
    installments: data.installments.map((i) => payments.find((p) => p.installment.id === i.id)?.installment ?? i),
    expenses: [...data.expenses, ...added].sort((a, b) => a.date.localeCompare(b.date)),
  }
}
