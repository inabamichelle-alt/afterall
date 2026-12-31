import { messages } from "../content/messages"
import { categoryOf } from "./budget"
import { addMonths, dateIn, dayAndMonth, daysBetween, isActiveIn, monthOf } from "./dates"
import { leftToPay, recordPayment, schedule } from "./installments"
import { format, sum } from "./money"
import { sameName } from "./names"
import { suggest, type KnownShop } from "./suggestions"
import type { AppData, Expense, FixedCost, Installment } from "./types"

const JOIN_WITHIN_DAYS = 3
/** A fixed cost can arrive this many days before or after its day. */
const FIXED_COST_WITHIN_DAYS = 10
/** An installment payment can arrive this many days early. Late, it is still the same payment. */
const PAYMENT_EARLY_DAYS = 10

const samePaid = (a: Expense, b: Expense) =>
  a.paid.cents === b.paid.cents && a.paid.currency === b.paid.currency

const isSpending = (expense: Expense) => expense.kind === "everyday"

// ---------- Questions about an arriving expense ----------

/** Same shop, amount and day. Both count until the person decides. */
export function findDuplicate(expenses: Expense[], incoming: Expense): Expense | null {
  if (!isSpending(incoming)) return null
  const match = expenses.find(
    (e) =>
      e.id !== incoming.id &&
      isSpending(e) &&
      e.source === incoming.source &&
      e.date === incoming.date &&
      samePaid(e, incoming) &&
      sameName(e.merchant, incoming.merchant),
  )
  return match ?? null
}

/** An expense added by hand that this one could be. Cash never arrives from a bank. */
export function findAddedByHand(data: AppData, incoming: Expense): Expense | null {
  if (!isSpending(incoming) || incoming.source !== "bank") return null
  const cash = new Set(data.accounts.filter((account) => account.type === "cash").map((account) => account.id))
  const distance = (e: Expense) => Math.abs(daysBetween(e.date, incoming.date))
  const matches = data.expenses
    .filter((e) => e.source === "manual" && isSpending(e) && !cash.has(e.accountId) && samePaid(e, incoming))
    .filter((e) => distance(e) <= JOIN_WITHIN_DAYS)
    .sort((a, b) => distance(a) - distance(b))
  return matches[0] ?? null
}

/** Joins the two. The bank's facts win; the note and category stay. */
export function joinExpenses(data: AppData, manualId: string, bankId: string): AppData {
  const manual = data.expenses.find((e) => e.id === manualId)
  const bank = data.expenses.find((e) => e.id === bankId)
  if (!manual || !bank) return data
  const { note, splits } = manual
  // The bank knows when it was paid. If it didn't say, the time added by hand stays.
  const time = bank.time ?? manual.time
  const joined: Expense = {
    ...bank,
    categoryId: manual.categoryId ?? bank.categoryId,
    checked: manual.checked,
    inBudget: manual.inBudget,
    ...(time ? { time } : {}),
    ...(note ? { note } : {}),
    ...(splits ? { splits } : {}),
  }
  return { ...data, expenses: data.expenses.filter((e) => e.id !== manualId).map((e) => (e.id === bankId ? joined : e)) }
}

/** The bank's name for a transfer is the person's other account. */
export function isOwnTransfer(data: AppData, incoming: Expense): boolean {
  return data.accounts.some((a) => a.id !== incoming.accountId && sameName(a.name, incoming.merchant))
}

/** Still in the wallet: a transfer to cash. Spent: an everyday expense to sort. */
export function answerWithdrawal(expense: Expense, answer: "spent" | "wallet"): Expense {
  return answer === "wallet"
    ? { ...expense, kind: "transfer", categoryId: null, checked: true }
    : { ...expense, kind: "everyday" }
}

// ---------- Pending payments ----------

/** A pending payment settles, sometimes at another amount. */
export function settle(expense: Expense, cents: number): { expense: Expense; message: string | null } {
  const settled: Expense = { ...expense, status: "settled", paid: { ...expense.paid, cents } }
  if (cents === expense.paid.cents) return { expense: settled, message: null }

  if (expense.splits?.length) {
    // The last part takes the difference. If it can't, the split no longer makes sense.
    const others = sum(expense.splits.slice(0, -1).map((split) => split.cents))
    if (cents > others) {
      settled.splits = expense.splits.map((split, i, all) =>
        i === all.length - 1 ? { ...split, cents: cents - others } : split,
      )
    } else {
      settled.categoryId = expense.splits[0]?.categoryId ?? null
      delete settled.splits
    }
  }
  const { currency } = expense.paid
  const name = expense.merchantAlias ?? expense.merchant
  return {
    expense: settled,
    message: messages.amountChanged(name, format(expense.paid.cents, currency), format(cents, currency)),
  }
}

/** The same for a purchase in installments: the bank settles the whole price, and the payments follow it. */
function settlePlan(data: AppData, plan: Installment, pending: Expense, cents: number): AppData {
  const updated: Installment = { ...plan, total: { ...plan.total, cents } }
  const first = schedule(updated)[0]?.amount ?? pending.paid
  return {
    ...data,
    installments: data.installments.map((i) => (i === plan ? updated : i)),
    expenses: data.expenses.map((e) => (e === pending ? { ...e, status: "settled", paid: first } : e)),
  }
}

/** A pending payment disappears. */
export function release(data: AppData, id: string): { data: AppData; message: string | null } {
  const hold = data.expenses.find((e) => e.id === id && e.status === "pending")
  if (!hold) return { data, message: null }
  const plan = data.installments.find((i) => i.id === `installment-${id}`)
  const { cents, currency } = plan?.total ?? hold.paid
  return {
    data: {
      ...data,
      expenses: data.expenses.filter((e) => e !== hold),
      // Without the purchase there is nothing to pay in installments.
      installments: data.installments.filter((i) => i !== plan),
    },
    message: messages.holdReleased(format(cents, currency), hold.merchantAlias ?? hold.merchant),
  }
}

// ---------- Fixed costs ----------

/** The planned cost this belongs to, and the month it was due: the nearest one not yet matched. */
export function matchFixedCost(data: AppData, incoming: Expense): { cost: FixedCost; month: string } | null {
  if (!isSpending(incoming)) return null
  const month = monthOf(incoming.date)
  const options = data.fixedCosts
    .filter((cost) => sameName(cost.merchant ?? cost.name, incoming.merchant))
    .flatMap((cost) =>
      [addMonths(month, -1), month, addMonths(month, 1)]
        .filter((due) => isActiveIn(cost, due))
        .filter((due) => !data.expenses.some((e) => e.linkedTo === cost.id && (e.forMonth ?? monthOf(e.date)) === due))
        .map((due) => ({
          cost,
          month: due,
          days: Math.abs(daysBetween(dateIn(due, cost.day), incoming.date)),
        })),
    )
    .filter((option) => option.days <= FIXED_COST_WITHIN_DAYS)
    .sort((a, b) => a.days - b.days)
  const best = options[0]
  return best ? { cost: best.cost, month: best.month } : null
}

/** "Use this from now on": the new amount starts next month, and past months keep the old one. */
export function updateFixedCost(data: AppData, id: string, expense: Expense): AppData {
  const month = expense.forMonth ?? monthOf(expense.date)
  return {
    ...data,
    fixedCosts: data.fixedCosts.flatMap((cost): FixedCost[] => {
      if (cost.id !== id) return [cost]
      const next = addMonths(month, 1)
      if (cost.until !== undefined && cost.until < next) return [cost]
      return [
        { ...cost, until: month },
        { ...cost, id: `${cost.id}-from-${next}`, amount: expense.paid, from: next },
      ]
    }),
  }
}

// ---------- Installments ----------

/** The plan whose next payment this is: the same name, currency and amount. */
export function matchInstallment(data: AppData, incoming: Expense): Installment | null {
  if (!isSpending(incoming)) return null
  const match = data.installments.find((installment) => {
    const next = schedule(installment).find((payment) => !payment.paid)
    return (
      next &&
      sameName(installment.name, incoming.merchantAlias ?? incoming.merchant) &&
      next.amount.cents === incoming.paid.cents &&
      next.amount.currency === incoming.paid.currency &&
      daysBetween(incoming.date, next.date) <= PAYMENT_EARLY_DAYS
    )
  })
  return match ?? null
}

/** A payment recorded by hand, such as "Mark as paid off", that now arrives from the bank. It must not count twice. */
function findRecordedByHand(data: AppData, incoming: Expense): Expense | null {
  if (!isSpending(incoming)) return null
  const match = data.expenses.find((e) => {
    if (e.kind !== "installment" || e.source !== "manual") return false
    const plan = data.installments.find((i) => i.id === e.linkedTo)
    // The bank sends the whole price of a purchase that was split into payments here.
    const whole = plan?.id === `installment-${e.id}` && plan.total.cents === incoming.paid.cents
    return (
      e.paid.currency === incoming.paid.currency &&
      (e.paid.cents === incoming.paid.cents || whole) &&
      sameName(e.merchant, incoming.merchant) &&
      Math.abs(daysBetween(e.date, incoming.date)) <= JOIN_WITHIN_DAYS
    )
  })
  return match ?? null
}

/** The installment a refund could belong to: one that was bought, with something still to pay. */
export function installmentRefunded(data: AppData, refund: Expense): Installment | null {
  if (refund.kind !== "refund" || refund.offPayments) return null
  const purchase = data.expenses.find((e) => e.id === refund.linkedTo)
  const match = data.installments.find(
    (i) => i.paid > 0 && leftToPay(i).cents > 0 && (i.id === purchase?.linkedTo || sameName(i.name, nameShown(refund))),
  )
  return match ?? null
}

const nameShown = (expense: Expense) => expense.merchantAlias ?? expense.merchant

// ---------- Arriving ----------

export type Arrival = {
  data: AppData
  expense: Expense
  question:
    | { type: "duplicate"; of: Expense; text: string }
    | { type: "addedByHand"; match: Expense }
    | { type: "withdrawal"; text: string }
    | { type: "fixedCostChanged"; cost: FixedCost; text: string }
    | null
}

/** A shop that was renamed keeps its new name for good. */
const withName = (data: AppData, incoming: Expense): Expense => {
  const alias = data.expenses.find((e) => e.merchantAlias && sameName(e.merchant, incoming.merchant))?.merchantAlias
  return alias ? { ...incoming, merchantAlias: alias } : incoming
}

/** Adds an expense from the bank. It counts at once, under the suggested category. */
export function arrive(data: AppData, arriving: Expense, knownShops: KnownShop[] = []): Arrival {
  const incoming = withName(data, arriving)
  const add = (expense: Expense, question: Arrival["question"] = null): Arrival => ({
    data: { ...data, expenses: [...data.expenses, expense] },
    expense,
    question,
  })

  if (incoming.kind === "withdrawal") return add(incoming, { type: "withdrawal", text: messages.cashWithdrawal })
  if (isSpending(incoming) && isOwnTransfer(data, incoming)) {
    return add({ ...incoming, kind: "transfer", categoryId: null, checked: true })
  }

  const fixed = matchFixedCost(data, incoming)
  if (fixed) {
    const { cost, month } = fixed
    const expense: Expense = {
      ...incoming,
      kind: "fixed",
      linkedTo: cost.id,
      checked: true,
      ...(month === monthOf(incoming.date) ? {} : { forMonth: month }),
    }
    const changed = cost.amount.cents !== incoming.paid.cents || cost.amount.currency !== incoming.paid.currency
    const text = messages.fixedCostChanged(
      cost.name,
      format(incoming.paid.cents, incoming.paid.currency),
      format(cost.amount.cents, cost.amount.currency),
    )
    return add(expense, changed ? { type: "fixedCostChanged", cost, text } : null)
  }

  const recorded = findRecordedByHand(data, incoming)
  if (recorded) {
    const expense: Expense = { ...recorded, source: "bank", accountId: incoming.accountId, status: incoming.status }
    return { data: { ...data, expenses: data.expenses.map((e) => (e === recorded ? expense : e)) }, expense, question: null }
  }
  const plan = matchInstallment(data, incoming)
  if (plan) {
    const { installment, expense } = recordPayment(plan, incoming)
    const paid = add(expense)
    return { ...paid, data: { ...paid.data, installments: data.installments.map((i) => (i === plan ? installment : i)) } }
  }

  const refunded = incoming.kind === "refund" ? data.expenses.find((e) => e.id === incoming.linkedTo) : undefined
  const suggestion = suggest(incoming.merchant, {
    learned: data.learned,
    categories: data.categories,
    knownShops,
    ...(incoming.merchantAlias ? { displayName: incoming.merchantAlias } : {}),
  })
  const expense: Expense = {
    ...incoming,
    // A refund goes back to the category its purchase came from.
    categoryId: incoming.categoryId ?? (refunded ? categoryOf(refunded) : null),
    ...(suggestion ? { suggestion } : {}),
  }

  const duplicate = findDuplicate(data.expenses, incoming)
  if (duplicate) {
    const text = messages.possibleDuplicate(format(duplicate.paid.cents, duplicate.paid.currency))
    return add(expense, { type: "duplicate", of: duplicate, text })
  }
  const match = findAddedByHand(data, incoming)
  return add(expense, match ? { type: "addedByHand", match } : null)
}

export type Question =
  | { type: "duplicate"; text: string }
  | { type: "addedByHand"; match: Expense; text: string }
  | { type: "withdrawal"; text: string }
  | { type: "installmentRefund"; installment: Installment; text: string }

/** What is still to answer about an expense, also when it was left for later. */
export function questionFor(data: AppData, expense: Expense): Question | null {
  if (expense.checked || expense.source !== "bank") return null
  if (expense.kind === "withdrawal") return { type: "withdrawal", text: messages.cashWithdrawal }
  const installment = installmentRefunded(data, expense)
  if (installment) return { type: "installmentRefund", installment, text: messages.takeOffPayments(installment.name) }
  const place = data.expenses.findIndex((e) => e.id === expense.id)
  // Only the later one of the two asks.
  const earlier = findDuplicate(data.expenses.slice(0, Math.max(0, place)), expense)
  if (earlier) {
    return { type: "duplicate", text: messages.possibleDuplicate(format(earlier.paid.cents, earlier.paid.currency)) }
  }
  const match = findAddedByHand(data, expense)
  if (!match) return null
  const text = messages.sameAsByHand(format(match.paid.cents, match.paid.currency), dayAndMonth(match.date))
  return { type: "addedByHand", match, text }
}

/** Everything a bank can send. */
export type BankEvent =
  | { type: "arrives"; expenses: Expense[]; simulated?: boolean }
  | { type: "settles"; id: string; cents: number }
  | { type: "released"; id: string }

export type Received = { data: AppData; arrivals: Arrival[]; message: string | null }

export function receive(data: AppData, event: BankEvent, knownShops: KnownShop[] = []): Received {
  if (event.type === "released") return { ...release(data, event.id), arrivals: [] }
  if (event.type === "settles") {
    const pending = data.expenses.find((e) => e.id === event.id && e.status === "pending")
    if (!pending) return { data, arrivals: [], message: null }
    const plan = data.installments.find((i) => i.id === `installment-${pending.id}`)
    if (plan) return { data: settlePlan(data, plan, pending, event.cents), arrivals: [], message: settle({ ...pending, paid: plan.total }, event.cents).message }
    const { expense, message } = settle(pending, event.cents)
    return { data: { ...data, expenses: data.expenses.map((e) => (e === pending ? expense : e)) }, arrivals: [], message }
  }
  const arrivals: Arrival[] = []
  let next = data
  for (const expense of event.expenses) {
    const arrival = arrive(next, expense, knownShops)
    arrivals.push(arrival)
    next = arrival.data
  }
  return { data: next, arrivals, message: null }
}

export const removeExpense = (data: AppData, id: string): AppData => ({
  ...data,
  expenses: data.expenses.filter((e) => e.id !== id),
})
