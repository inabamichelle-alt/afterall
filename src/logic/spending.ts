import { messages } from "../content/messages"
import { categoryOf, everydayCents, expenseCents } from "./budget"
import { nameOf } from "./changes"
import { dayAndMonth, dayBefore, monthName, monthOf, weekday } from "./dates"
import { format, sum } from "./money"
import { normalize } from "./names"
import type { AppData, Category, Expense } from "./types"

/** `none` as category means "Not sorted yet". */
export type Filters = { search: string; category: string; account: string; toCheck: boolean }
export const noFilters: Filters = { search: "", category: "", account: "", toCheck: false }

/** Everything that was paid or came back, newest first. Income has its own place, in Settings. */
export function allSpending(data: AppData): Expense[] {
  return data.expenses
    .map((expense, i) => ({ expense, i }))
    .filter(({ expense }) => expense.kind !== "income")
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date) || b.i - a.i)
    .map(({ expense }) => expense)
}

/** Everyday spending and refunds, for "Latest spending" on Home. */
export const latestSpending = (data: AppData, count: number) =>
  allSpending(data).filter((e) => e.kind === "everyday" || e.kind === "refund").slice(0, count)

/** What an expense adds to "Spent this month". Transfers and expenses left out add nothing. */
export function countedCents(expense: Expense, data: AppData): number {
  if (expense.kind === "fixed" || expense.kind === "installment") return expenseCents(expense, data.mainCurrency)
  return everydayCents(expense, data.mainCurrency)
}

const nameOfCategory = (categories: Category[], id: string | null) =>
  categories.find((c) => c.id === id)?.name ?? messages.notSorted

/** "Groceries", "Split: Groceries, Home", or what it is when it has no category. */
export function categoryText(expense: Expense, categories: Category[]): string {
  if (expense.kind === "fixed") return messages.fixedCost
  if (expense.kind === "installment") return messages.installment
  if (expense.kind === "transfer") return messages.ownTransfer
  if (expense.kind === "withdrawal") return messages.withdrawal
  if (expense.splits?.length) {
    return messages.splitInto(expense.splits.map((s) => nameOfCategory(categories, s.categoryId)).join(", "))
  }
  return nameOfCategory(categories, categoryOf(expense))
}

/** The second line of a row: what needs attention first, then the note or category. */
export function rowDetail(expense: Expense, categories: Category[]): string {
  if (!expense.checked) return messages.toCheckShort
  return [
    ...(expense.kind === "refund" ? [messages.refundShort] : []),
    expense.note ?? categoryText(expense, categories),
    ...(expense.inBudget ? [] : [messages.notInBudget]),
  ].join(" · ")
}

const categoriesIn = (expense: Expense): (string | null)[] => {
  if (expense.kind !== "everyday" && expense.kind !== "refund") return []
  return expense.splits?.length ? expense.splits.map((s) => s.categoryId) : [categoryOf(expense)]
}

/** Shop, note, category or amount. 24,50 finds 24.50. */
function matches(expense: Expense, search: string, data: AppData): boolean {
  const words = normalize(search)
  if (!words) return true
  const text = [nameOf(expense), expense.merchant, expense.note ?? "", categoryText(expense, data.categories)]
  if (text.some((t) => normalize(t).includes(words))) return true
  const amount = search.replace(/[\s€$]/g, "").replace(/,(?=\d{1,2}$)/, ".").replace(/,/g, "")
  if (!/^\d+(\.\d*)?$/.test(amount)) return false
  const amounts = [
    format(expense.paid.cents, expense.paid.currency),
    format(expenseCents(expense, data.mainCurrency), data.mainCurrency),
  ].map((t) => t.replace(/[^\d.]/g, ""))
  // From the first digit, so 18 finds 18.00 and 18.40 but not 118.00.
  return amounts.some((t) => t.startsWith(amount))
}

export function findSpending(data: AppData, filters: Filters): Expense[] {
  const { search, category, account, toCheck } = filters
  return allSpending(data).filter(
    (e) =>
      (!category || categoriesIn(e).includes(category === "none" ? null : category)) &&
      (!account || e.accountId === account) &&
      (!toCheck || !e.checked) &&
      matches(e, search, data),
  )
}

export type Day = { date: string; label: string; total: number; expenses: Expense[] }
export type Month = { month: string; name: string; days: Day[] }

export function dayLabel(date: string, today: string): string {
  if (date === today) return messages.today
  return date === dayBefore(today) ? messages.yesterday : `${weekday(date)} ${dayAndMonth(date)}`
}

export function groupByDay(expenses: Expense[], data: AppData, today: string): Month[] {
  const months: Month[] = []
  for (const expense of expenses) {
    const month = monthOf(expense.date)
    let group = months.at(-1)
    if (group?.month !== month) months.push((group = { month, name: monthName(month), days: [] }))
    let day = group.days.at(-1)
    if (day?.date !== expense.date) {
      group.days.push((day = { date: expense.date, label: dayLabel(expense.date, today), total: 0, expenses: [] }))
    }
    day.expenses.push(expense)
    day.total = sum(day.expenses.map((e) => countedCents(e, data)))
  }
  return months
}

/** Why the list is empty (EM-03 to EM-06). */
export function emptyText(data: AppData, filters: Filters): string {
  const all = allSpending(data)
  if (!all.length) return messages.noSpending
  if (filters.search.trim()) return messages.nothingFound(filters.search.trim())
  if (filters.toCheck && !all.some((e) => !e.checked)) return messages.allSorted
  if (filters.category && !filters.account && !filters.toCheck) {
    if (filters.category === "none") return messages.allSorted
    const first = monthName(monthOf(all.at(-1)?.date ?? ""))
    const last = monthName(monthOf(all[0]?.date ?? ""))
    return messages.noneInCategory(nameOfCategory(data.categories, filters.category), first, last)
  }
  return messages.noMatch
}
