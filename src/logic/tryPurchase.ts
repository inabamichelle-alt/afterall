import { messages } from "../content/messages"
import { comingMonth, usualSpending } from "./budget"
import { addMonths, dateIn, monthNear, monthOf, monthsBetween } from "./dates"
import { schedule } from "./installments"
import { centsIn, format } from "./money"
import type { AppData, Installment, Money } from "./types"

export type Try = { price: Money; payments: number; firstMonth: string; each?: Money }
export type TryMonth = { month: string; income: number; before: number; after: number }
export type TryResult = {
  months: TryMonth[]
  tightest: TryMonth
  /** Null when there is no spending history to compare with. */
  result: "fits" | "close" | "short" | null
  shortBy: number
  sentence: string | null
}

const MONTHS_SHOWN = 9
const CLOSE_PERCENT = 90

/** Compares coming months with and without the purchase. Never a verdict. */
export function tryPurchase(data: AppData, purchase: Try, today: string): TryResult {
  const plan = plannedInstallment("try", "", purchase)
  const payments = new Map(schedule(plan).map((p) => [monthOf(p.date), centsIn(p.amount, data.mainCurrency, data.rate)]))

  const first = addMonths(monthOf(today), 1)
  const throughLastPayment = monthsBetween(first, purchase.firstMonth) + purchase.payments
  const months = Array.from({ length: Math.max(MONTHS_SHOWN, throughLastPayment) }, (_, i): TryMonth => {
    const month = addMonths(first, i)
    const { income, before } = comingMonth(data, month, today)
    return { month, income, before, after: before - (payments.get(month) ?? 0) }
  })

  // The first one wins when several are equal.
  const tightest = months.reduce((low, month) => (month.after < low.after ? month : low))
  const usual = usualSpending(data, today)
  if (usual === null) return { months, tightest, result: null, shortBy: 0, sentence: null }

  const money = (cents: number) => format(cents, data.mainCurrency)
  const name = monthNear(tightest.month, today)
  if (tightest.after >= usual) return { months, tightest, result: "fits", shortBy: 0, sentence: messages.tryFits }
  const shortBy = usual - tightest.after
  return tightest.after * 100 >= usual * CLOSE_PERCENT
    ? { months, tightest, result: "close", shortBy, sentence: messages.tryClose(name, money(tightest.after), money(usual)) }
    : { months, tightest, result: "short", shortBy, sentence: messages.tryShort(name, money(tightest.after), money(shortBy)) }
}

/** "Save as planned". It counts in the coming months, and not in this one. */
export function plannedInstallment(id: string, name: string, purchase: Try): Installment {
  return {
    id,
    name,
    total: purchase.price,
    payments: purchase.payments,
    firstDate: dateIn(purchase.firstMonth, 1),
    paid: 0,
    state: "planned",
    ...(purchase.each ? { each: purchase.each } : {}),
  }
}

/** ER-11: an expense with a future date. One payment, on its own day. */
export const plannedOnce = (id: string, name: string, total: Money, date: string): Installment => ({
  id, name, total, payments: 1, firstDate: date, paid: 0, state: "planned",
})

export const addPlan = (data: AppData, plan: Installment): AppData => ({ ...data, installments: [...data.installments, plan] })
