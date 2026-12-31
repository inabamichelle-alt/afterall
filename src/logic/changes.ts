import { messages } from "../content/messages"
import { sum } from "./money"
import { sameName } from "./names"
import { chooseCategory } from "./suggestions"
import type { AppData, Expense, Money, PayMethod, Split } from "./types"

// Changes a person makes to one expense. Every one can be undone (UC-19).

export const MOST_PARTS = 5

export const nameOf = (expense: Expense) => expense.merchantAlias ?? expense.merchant

const change = (data: AppData, id: string, how: (expense: Expense) => Expense): AppData => ({
  ...data,
  expenses: data.expenses.map((e) => (e.id === id ? how(e) : e)),
})

/** Only everyday spending and refunds have a category. Fixed costs and installments are already planned. */
export const canSort = (expense: Expense) =>
  expense.kind === "everyday" || (expense.kind === "refund" && !expense.offPayments)
export const canSplit = (expense: Expense) => expense.kind === "everyday"
export const canLeaveOut = (expense: Expense) => canSort(expense) || expense.kind === "withdrawal"
/** Records from the bank stay as the bank sent them, and payments belong to their installment. */
export const canEdit = (expense: Expense) => expense.source === "manual" && canSort(expense)

export function setNote(data: AppData, id: string, note: string): AppData {
  return change(data, id, ({ note: _before, ...rest }) => (note.trim() ? { ...rest, note: note.trim() } : rest))
}

/** Only names from the bank. An expense added by hand has its own Edit. */
export const canRename = (expense: Expense) => expense.source === "bank" && canSort(expense)

/** For good: every expense from this shop, and the next ones (EC-26). An empty name brings the bank's name back. */
export function renameShop(data: AppData, id: string, name: string): AppData {
  const shop = data.expenses.find((e) => e.id === id)
  if (!shop) return data
  const alias = name.trim()
  return {
    ...data,
    expenses: data.expenses.map((e) => {
      if (e.source !== "bank" || !sameName(e.merchant, shop.merchant)) return e
      const { merchantAlias: _before, ...rest } = e
      const renamed: Expense = alias && alias !== e.merchant ? { ...rest, merchantAlias: alias } : rest
      if (!e.suggestion) return renamed
      const reason = e.suggestion.reason.replace(nameOf(e), () => nameOf(renamed))
      return { ...renamed, suggestion: { ...e.suggestion, reason } }
    }),
  }
}

export const setInBudget = (data: AppData, id: string, inBudget: boolean): AppData =>
  change(data, id, (expense) => ({ ...expense, inBudget }))

/** What is still to assign. Below zero means too much. */
export const splitRest = (total: number, parts: (number | null)[]) => total - sum(parts.map((cents) => cents ?? 0))

/** Null when the parts don't add up, or don't use 2 to 5 different categories. */
export function splitExpense(data: AppData, id: string, splits: Split[]): AppData | null {
  const expense = data.expenses.find((e) => e.id === id)
  const first = splits[0]
  if (!expense || !first || splits.length < 2 || splits.length > MOST_PARTS) return null
  if (splits.some((s) => s.cents <= 0) || splitRest(expense.paid.cents, splits.map((s) => s.cents)) !== 0) return null
  if (new Set(splits.map((s) => s.categoryId)).size !== splits.length) return null
  return change(data, id, (e) => ({ ...e, splits, categoryId: first.categoryId, checked: true }))
}

/** Everything goes back to the category of the first part. */
export const joinSplit = (data: AppData, id: string): AppData =>
  change(data, id, ({ splits, ...rest }) => ({ ...rest, categoryId: splits?.[0]?.categoryId ?? rest.categoryId }))

export type Edit = {
  merchant: string
  paid: Money
  date: string
  /** Empty when it isn't known. */
  time: string
  accountId: string
  method: PayMethod
  /** Null leaves the category as it is, for a split expense. */
  categoryId: string | null
  note: string
}

export function editExpense(data: AppData, id: string, edit: Edit): AppData {
  const before = data.expenses.find((e) => e.id === id)
  if (!before || !canEdit(before)) return data
  const { merchant, paid, date, time, accountId, method, categoryId } = edit
  let next = change(data, id, (expense) => {
    const edited: Expense = { ...expense, merchant, paid, date, accountId, method }
    if (time) edited.time = time
    else delete edited.time
    if (merchant !== expense.merchant) delete edited.merchantAlias
    if (!expense.splits?.length || paid.cents === expense.paid.cents) return edited
    // A new total: the last part takes the difference. If it can't, the split no longer makes sense.
    const others = sum(expense.splits.slice(0, -1).map((s) => s.cents))
    if (paid.cents > others) {
      edited.splits = expense.splits.map((s, i, all) => (i === all.length - 1 ? { ...s, cents: paid.cents - others } : s))
    } else {
      delete edited.splits
      edited.categoryId = expense.splits[0]?.categoryId ?? null
    }
    return edited
  })
  next = setNote(next, id, edit.note)
  return categoryId && categoryId !== before.categoryId ? chooseCategory(next, id, categoryId) : next
}

/** An expense added by hand (UC-09). Without a category it waits under "To check". */
export function addByHand(data: AppData, id: string, edit: Edit): AppData {
  const { merchant, paid, date, time, accountId, method, categoryId, note } = edit
  const added: Expense = {
    id,
    merchant: merchant || messages.byHand,
    paid,
    rate: data.rate,
    date,
    ...(time ? { time } : {}),
    accountId,
    source: "manual",
    method,
    status: "settled",
    kind: "everyday",
    categoryId: null,
    checked: false,
    inBudget: true,
    ...(note.trim() ? { note: note.trim() } : {}),
  }
  const next = { ...data, expenses: [...data.expenses, added] }
  return categoryId ? chooseCategory(next, id, categoryId) : next
}

/** The first number that is free. */
export function newId(data: AppData): string {
  const used = new Set(data.expenses.map((e) => e.id))
  let number = 1
  while (used.has(`hand-${number}`)) number++
  return `hand-${number}`
}
