import { messages } from "../content/messages"
import { categoryOf, everydayParts, expenseCents } from "./budget"
import { canSort, nameOf } from "./changes"
import { dayAndMonth, dayBefore, monthName, monthNear, monthOf, yearOf, weekday } from "./dates"
import { format, sum } from "./money"
import { normalize } from "./names"
import type { AppData, Category, Expense, Money } from "./types"

/** `none` as category means "Not sorted yet". Year "2027" and month "03" are apart: an empty one means all of them. */
export type Filters = { year: string; month: string; search: string; category: string; account: string; toCheck: boolean }
export const noFilters: Filters = { year: "", month: "", search: "", category: "", account: "", toCheck: false }

/**
 * Everything that was paid or came back, newest first. Income has its own place, in Settings.
 * Within a day, what has no time comes after what has one.
 */
export function allSpending(data: AppData): Expense[] {
  return data.expenses
    .map((expense, i) => ({ expense, i }))
    .filter(({ expense }) => expense.kind !== "income")
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date) || (b.expense.time ?? "").localeCompare(a.expense.time ?? "") || b.i - a.i)
    .map(({ expense }) => expense)
}

/** Everyday spending and refunds, for "Latest spending" on Home. */
export const latestSpending = (data: AppData, count: number) =>
  allSpending(data).filter((e) => e.kind === "everyday" || e.kind === "refund").slice(0, count)

const categoryIn = (filter: string) => (filter === "none" ? null : filter)

/**
 * What an expense adds to "Spent this month". Transfers and expenses left out add nothing.
 * With a category, only the part of a split in that category counts.
 */
export function countedCents(expense: Expense, data: AppData, category = ""): number {
  if (expense.kind === "fixed" || expense.kind === "installment") {
    return category ? 0 : expenseCents(expense, data.mainCurrency)
  }
  const parts = everydayParts(expense, data.mainCurrency)
  return sum(parts.filter((part) => !category || part.categoryId === categoryIn(category)).map((part) => part.cents))
}

/** The part of a split in one category, as it was paid. Null when the whole expense is shown. */
export function partIn(expense: Expense, category: string): Money | null {
  const part = category && expense.splits?.find((s) => s.categoryId === category)
  return part ? { cents: part.cents, currency: expense.paid.currency } : null
}

/** The years to choose from, newest first: from the first expense to this year, without gaps. */
export function yearsIn(data: AppData, today: string): string[] {
  const years = allSpending(data).map((e) => yearOf(e.date))
  const last = Math.max(yearOf(today), ...years)
  const first = Math.min(yearOf(today), ...years)
  return Array.from({ length: last - first + 1 }, (_, i) => String(last - i))
}

const nameOfCategory = (categories: Category[], id: string | null) =>
  categories.find((c) => c.id === id)?.name ?? messages.notSorted

/** "Groceries", "Split: Groceries, Home", or what it is when it has no category. */
export function categoryText(expense: Expense, categories: Category[]): string {
  if (expense.kind === "fixed") return messages.fixedCost
  if (expense.kind === "installment") return messages.installment
  if (expense.kind === "transfer") return messages.ownTransfer
  if (expense.offPayments) return messages.offPayments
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
    ...(expense.inBudget || expense.offPayments ? [] : [messages.notInBudget]),
  ].join(" · ")
}

const categoriesIn = (expense: Expense): (string | null)[] => {
  if (!canSort(expense)) return []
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
  const { year, month, search, category, account, toCheck } = filters
  return allSpending(data).filter(
    (e) =>
      e.date.startsWith(year) &&
      (!month || e.date.slice(5, 7) === month) &&
      (!category || categoriesIn(e).includes(categoryIn(category))) &&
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

export function groupByDay(expenses: Expense[], data: AppData, today: string, category = ""): Month[] {
  const months: Month[] = []
  for (const expense of expenses) {
    const month = monthOf(expense.date)
    let group = months.at(-1)
    if (group?.month !== month) months.push((group = { month, name: monthNear(month, today), days: [] }))
    let day = group.days.at(-1)
    if (day?.date !== expense.date) {
      group.days.push((day = { date: expense.date, label: dayLabel(expense.date, today), total: 0, expenses: [] }))
    }
    day.expenses.push(expense)
    day.total = sum(day.expenses.map((e) => countedCents(e, data, category)))
  }
  return months
}

/** "March", "June 2026", "2026", "March, all years" or "all years". */
export function periodName({ year, month }: Pick<Filters, "year" | "month">, today: string): string {
  if (!month) return year || messages.allYears
  // Any year will do for the name of a month.
  return year ? monthNear(`${year}-${month}`, today) : `${monthName(`${monthOf(today).slice(0, 4)}-${month}`)}, ${messages.allYears}`
}

/** Why the list is empty (EM-03 to EM-06). */
export function emptyText(data: AppData, filters: Filters, today: string): string {
  const all = allSpending(data)
  if (!all.length) return messages.noSpending
  const { year, month, category, account, toCheck } = filters
  const chosen = year || month ? periodName(filters, today) : null
  const search = filters.search.trim()
  // The period is named only when there is something outside it.
  if (search) return messages.nothingFound(search, chosen && foundOutside(data, filters) ? chosen : undefined)
  if (toCheck && !all.some((e) => !e.checked)) return messages.allSorted
  if (category === "none" && !account && !toCheck && !foundOutside(data, filters)) return messages.allSorted
  if (category && category !== "none" && !account && !toCheck) {
    const first = chosen ?? monthNear(monthOf(all.at(-1)?.date ?? ""), today)
    const last = chosen ?? monthNear(monthOf(all[0]?.date ?? ""), today)
    return messages.noneInCategory(nameOfCategory(data.categories, category), first, last)
  }
  if (chosen && !category && !account && !toCheck) {
    return `${year}-${month}` === monthOf(today) ? messages.noExpenses : messages.noneIn(chosen)
  }
  return messages.noMatch
}

/** Whether the same search and filters find something outside the chosen period. */
export const foundOutside = (data: AppData, filters: Filters) =>
  !!(filters.year || filters.month) && findSpending(data, { ...filters, year: "", month: "" }).length > 0
