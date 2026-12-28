import { addMonths, dateIn, dayOf, monthOf } from "./dates"
import { centsIn, splitEvenly, sum } from "./money"
import type { Expense, Installment, Money } from "./types"

export type Payment = { number: number; of: number; date: string; amount: Money; paid: boolean }

const LARGE_PURCHASE = 100_00 // euro cents

/** Every payment with its date and amount. Payments cancelled by a refund are left out. */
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
    .filter((payment) => payment.paid || payment.amount.cents > 0)
}

export function leftToPay(installment: Installment): Money {
  const open = schedule(installment).filter((payment) => !payment.paid)
  return { cents: sum(open.map((payment) => payment.amount.cents)), currency: installment.total.currency }
}

/** The month of the last payment. */
export function endMonth(installment: Installment): string {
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

/** Unpaid payments whose date has passed. */
export function latePayments(installment: Installment, today: string): Payment[] {
  if (installment.state !== "active") return []
  return schedule(installment).filter((payment) => !payment.paid && payment.date < today)
}

/** €100.00 or more: the sheet offers "Paying in installments?". */
export function isLargePurchase(expense: Pick<Expense, "paid" | "rate" | "kind">): boolean {
  return expense.kind === "everyday" && centsIn(expense.paid, "EUR", expense.rate) >= LARGE_PURCHASE
}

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
  const absorbed: Expense = { ...refund, kind: "refund", linkedTo: installment.id, inBudget: false }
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
