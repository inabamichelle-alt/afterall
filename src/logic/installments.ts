import { addMonths, dateIn, dayOf, monthOf } from "./dates"
import { centsIn, format, splitEvenly, sum } from "./money"
import { messages } from "../content/messages"
import type { AppData, Expense, Installment, Money } from "./types"

export type Payment = { number: number; of: number; date: string; amount: Money; paid: boolean }

const LARGE_PURCHASE = 100_00 // euro cents
export const MOST_PAYMENTS = 24

/** Every payment with its date and amount. Payments cancelled by a refund, or paid off early, are left out. */
export function schedule(installment: Installment): Payment[] {
  const { total, payments, firstDate, paid, each } = installment
  const amounts = each ? Array.from({ length: payments }, () => each.cents) : splitEvenly(total.cents, payments)

  let refund = installment.refunded?.cents ?? 0
  for (let i = amounts.length - 1; i >= 0 && refund > 0; i--) {
    const taken = Math.min(refund, amounts[i] ?? 0)
    amounts[i] = (amounts[i] ?? 0) - taken
    refund -= taken
  }

  return amounts
    .map((cents, i) => ({
      number: i + 1,
      of: payments,
      date: dateIn(addMonths(monthOf(firstDate), i), dayOf(firstDate)),
      amount: { cents, currency: total.currency },
      paid: i < paid,
    }))
    .filter((payment) => payment.paid || (payment.amount.cents > 0 && !installment.paidOff))
}

export function leftToPay(installment: Installment): Money {
  const open = schedule(installment).filter((payment) => !payment.paid)
  return { cents: sum(open.map((payment) => payment.amount.cents)), currency: installment.total.currency }
}

/**
 * The monthly payment someone typed. "even" is the price split evenly, give or take the rounding:
 * €33.33 for €100.00 in 3 is not "less than the price".
 */
export function checkEach(price: Money, payments: number, cents: number): "even" | "less" | Money {
  const difference = cents * payments - price.cents
  if (Math.abs(difference) < payments) return "even"
  return difference < 0 ? "less" : { cents, currency: price.currency }
}

/** The month of the last payment. */
export function endMonth(installment: Installment): string {
  if (installment.paidOff) return monthOf(installment.paidOff.date)
  const last = schedule(installment).at(-1)
  return monthOf(last?.date ?? installment.firstDate)
}

/** Total and extra cost when the shop charges more than the price. */
export function costOf(installment: Pick<Installment, "total" | "payments" | "each">): { total: Money; extra: Money } {
  const { total, payments, each } = installment
  const cents = each ? each.cents * payments : total.cents
  return {
    total: { cents, currency: total.currency },
    extra: { cents: cents - total.cents, currency: total.currency },
  }
}

/** A planned purchase becomes active when the month of its first payment starts. */
export const hasStarted = (installment: Installment, today: string) =>
  installment.state !== "planned" || monthOf(installment.firstDate) <= monthOf(today)

/** Unpaid payments whose date has passed. */
export function latePayments(installment: Installment, today: string): Payment[] {
  if (!hasStarted(installment, today)) return []
  return schedule(installment).filter((payment) => !payment.paid && payment.date < today)
}

/** €100.00 or more: the sheet offers "Paying in installments?". */
export function isLargePurchase(expense: Pick<Expense, "paid" | "rate" | "kind">): boolean {
  return expense.kind === "everyday" && centsIn(expense.paid, "EUR", expense.rate) >= LARGE_PURCHASE
}

/** Only this month's: an older one would have payments that look late straight away. */
export const canPayInInstallments = (expense: Expense, today: string) =>
  expense.kind === "everyday" && expense.inBudget && (expense.forMonth ?? monthOf(expense.date)) === monthOf(today)

/** Turns an expense into an installment. The expense becomes payment 1, so the first payment counts this month. */
export function payInInstallments(
  expense: Expense,
  payments: number,
  each?: Money,
): { installment: Installment; expense: Expense } {
  const installment: Installment = {
    id: `installment-${expense.id}`,
    name: expense.merchantAlias ?? expense.merchant,
    total: expense.paid,
    payments,
    firstDate: expense.date,
    paid: 1,
    state: payments === 1 ? "done" : "active",
    ...(each ? { each } : {}),
  }
  const first = schedule(installment)[0]?.amount ?? expense.paid
  const { splits: _splits, ...rest } = expense
  return {
    installment,
    expense: { ...rest, paid: first, kind: "installment", linkedTo: installment.id, checked: true },
  }
}

/** Records the next payment. A late one still belongs to the month it was due. */
export function recordPayment(
  installment: Installment,
  expense: Expense,
): { installment: Installment; expense: Expense } {
  const next = schedule(installment).find((payment) => !payment.paid)
  if (!next) return { installment, expense }
  const paid = installment.paid + 1
  const updated = { ...installment, paid }
  const isLast = schedule(updated).every((payment) => payment.paid)
  return {
    installment: { ...updated, state: isLast ? "done" : "active" },
    expense: {
      ...expense,
      kind: "installment",
      linkedTo: installment.id,
      forMonth: monthOf(next.date),
      checked: true,
    },
  }
}

/**
 * Takes a refund off the last payments first. What is left to pay can't go below zero:
 * the rest is normal money back. The refund becomes one or two records that add up to it.
 */
export function refundInstallment(
  installment: Installment,
  refund: Expense,
): { installment: Installment; expenses: Expense[] } {
  const currency = installment.total.currency
  const open = leftToPay(installment).cents
  const value = centsIn(refund.paid, currency, refund.rate)
  const taken = Math.min(value, open)
  if (taken === 0) return { installment, expenses: [{ ...refund, kind: "refund" }] }

  const updated: Installment = {
    ...installment,
    refunded: { cents: (installment.refunded?.cents ?? 0) + taken, currency },
    state: taken === open ? "done" : installment.state,
  }
  const absorbed: Expense = { ...refund, kind: "refund", linkedTo: installment.id, inBudget: false, offPayments: true, checked: true }
  if (taken === value) return { installment: updated, expenses: [absorbed] }

  const absorbedCents = centsIn({ cents: taken, currency }, refund.paid.currency, refund.rate)
  return {
    installment: updated,
    expenses: [
      { ...absorbed, paid: { ...refund.paid, cents: absorbedCents } },
      {
        ...refund,
        id: `${refund.id}-rest`,
        kind: "refund",
        paid: { ...refund.paid, cents: refund.paid.cents - absorbedCents },
      },
    ],
  }
}

// ---------- Changes to the plans, for the screens ----------

const replace = (data: AppData, installment: Installment, expenses: Expense[]): AppData => ({
  ...data,
  installments: data.installments.map((i) => (i.id === installment.id ? installment : i)),
  expenses,
})

const planOf = (expense: Expense) => `installment-${expense.id}`

/** UC-22. One payment is a normal purchase, so nothing changes. */
export function startInstallments(data: AppData, expenseId: string, payments: number, each?: Money): AppData {
  const found = data.expenses.find((e) => e.id === expenseId)
  if (!found || payments < 2 || payments > MOST_PAYMENTS) return data
  const { installment, expense } = payInInstallments(found, payments, each)
  return {
    ...data,
    installments: [...data.installments, installment],
    expenses: data.expenses.map((e) => (e === found ? expense : e)),
  }
}

/** The expense an installment came from, while only its first payment has been made. */
export function purchaseOf(data: AppData, installment: Installment): Expense | null {
  if (installment.paid !== 1 || installment.refunded || installment.paidOff) return null
  return data.expenses.find((e) => planOf(e) === installment.id) ?? null
}

/** The opposite of `startInstallments`: the whole amount counts as one expense again. */
export function backToOnePayment(data: AppData, id: string): AppData {
  const installment = data.installments.find((i) => i.id === id)
  const purchase = installment && purchaseOf(data, installment)
  if (!installment || !purchase) return data
  const { linkedTo: _plan, ...rest } = purchase
  const expense: Expense = { ...rest, paid: installment.total, kind: "everyday", checked: purchase.categoryId !== null }
  return {
    ...data,
    installments: data.installments.filter((i) => i !== installment),
    expenses: data.expenses.map((e) => (e === purchase ? expense : e)),
  }
}

export const payOffId = (id: string) => `paid-off-${id}`

/** UC-25. What was still open counts this month, and the coming months are free. */
export function payOff(data: AppData, id: string, today: string): AppData {
  const installment = data.installments.find((i) => i.id === id)
  if (!installment) return data
  const open = leftToPay(installment)
  if (open.cents === 0) return data
  const account =
    data.accounts.find((a) => a.type === "current" && a.status !== "disconnected" && a.currency === open.currency) ??
    data.accounts.find((a) => a.status !== "disconnected")
  const expense: Expense = {
    id: payOffId(id),
    merchant: installment.name,
    paid: open,
    rate: data.rate,
    date: today,
    accountId: account?.id ?? "",
    source: "manual",
    status: "settled",
    kind: "installment",
    categoryId: null,
    checked: true,
    inBudget: true,
    linkedTo: id,
  }
  const paidOff: Installment = { ...installment, state: "done", paidOff: { expenseId: expense.id, date: today } }
  return replace(data, paidOff, [...data.expenses, expense])
}

/** Only a plan nobody has paid anything on yet. */
export const canRemovePlan = (installment: Installment) => installment.state === "planned" && installment.paid === 0

export const removePlan = (data: AppData, id: string): AppData => ({
  ...data,
  installments: data.installments.filter((i) => i.id !== id || !canRemovePlan(i)),
})

/** The first number that is free. */
export function newPlanId(data: AppData): string {
  const used = new Set(data.installments.map((i) => i.id))
  let number = 1
  while (used.has(`plan-${number}`)) number++
  return `plan-${number}`
}

/** EC-40, once they said so. The last payments go first, and the rest is normal money back. */
export function takeOffPayments(data: AppData, installmentId: string, refundId: string): AppData {
  const installment = data.installments.find((i) => i.id === installmentId)
  const refund = data.expenses.find((e) => e.id === refundId)
  if (!installment || !refund) return data
  const result = refundInstallment(installment, refund)
  const rest = result.expenses.map((e) =>
    e.offPayments ? e : { ...e, categoryId: e.categoryId ?? e.suggestion?.categoryId ?? null, checked: !!(e.categoryId ?? e.suggestion) },
  )
  return replace(data, result.installment, data.expenses.flatMap((e) => (e === refund ? rest : [e])))
}

/** "That was the last payment for your winter coat. €60.00 a month is free again." */
export function finishedText(installment: Installment, data: AppData): string {
  const last = schedule(installment).at(-1)
  const amount = format(centsIn(last?.amount ?? installment.total, data.mainCurrency, data.rate), data.mainCurrency)
  return installment.payments > 1 ? messages.installmentFinished(installment.name, amount) : messages.oncePaid(installment.name)
}
