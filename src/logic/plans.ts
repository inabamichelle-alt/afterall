import { addMonths, dateIn, isActiveIn, monthOf } from "./dates"
import { expenseMonth } from "./budget"
import type { AppData, FixedCost, Income } from "./types"

// Fixed costs and income change from a month on. What was true before stays, as an earlier version (UC-36).

type Version = { id: string; from: string; until?: string }

/** Every version of one cost has the same start: "rent" and "rent-from-2027-04". */
const rootOf = (id: string) => id.replace(/-from-\d{4}-\d{2}$/, "")
const versionsOf = <T extends Version>(list: T[], id: string) => list.filter((item) => rootOf(item.id) === rootOf(id))

/** Ends every version at `month`, and starts the new one there. Null only ends them. The place in the list stays. */
function changeFrom<T extends Version>(list: T[], id: string, month: string, next: T | null): T[] {
  const root = rootOf(id)
  const isOther = (item: T) => rootOf(item.id) !== root
  const same = versionsOf(list, id)
  const ended = same.filter((item) => item.from < month).map((item) => (isActiveIn(item, month) ? { ...item, until: addMonths(month, -1) } : item))
  const versions = [...ended]
  if (next) {
    const { until: _until, ...open } = next
    const replaced = same.find((item) => item.from === month)?.id
    versions.push({ ...open, id: replaced ?? (same.length ? `${root}-from-${month}` : root), from: month } as T)
  }
  const at = same.length ? list.findIndex((item) => !isOther(item)) : list.length
  return [...list.slice(0, at), ...versions, ...list.slice(at).filter(isOther)]
}

export type Listed<T> = {
  /** The latest version, which is the one to change. */
  item: T
  /** What counts now, when the latest one starts later. */
  now: T | null
}

/** One line for each cost or income that still counts this month or later. */
export function listed<T extends Version>(list: T[], today: string): Listed<T>[] {
  const month = monthOf(today)
  return [...new Set(list.map((item) => rootOf(item.id)))].flatMap((root): Listed<T>[] => {
    const versions = list.filter((item) => rootOf(item.id) === root)
    const item = versions.reduce((latest, other) => (other.from > latest.from ? other : latest))
    if (item.until !== undefined && item.until < month) return []
    const now = item.from > month ? (versions.find((other) => isActiveIn(other, month)) ?? null) : null
    return [{ item, now }]
  })
}

/** Already paid or arrived this month: a change can only start next month. */
export const happenedThisMonth = (data: AppData, id: string, today: string) =>
  data.expenses.some(
    (e) => (e.kind === "fixed" || e.kind === "income") && !!e.linkedTo && rootOf(e.linkedTo) === rootOf(id) && expenseMonth(e) === monthOf(today),
  )

const freeId = (list: Version[], start: string) => {
  let number = 1
  while (list.some((item) => rootOf(item.id) === `${start}-${number}`)) number++
  return `${start}-${number}`
}

export type PlanInput = Pick<FixedCost, "name" | "amount" | "day">

/** `id` is null for a new one. */
export function saveFixedCost(data: AppData, id: string | null, input: PlanInput, month: string): AppData {
  const before = data.fixedCosts.find((cost) => cost.id === id)
  // The bank keeps calling it by its old name.
  const merchant = before && before.name !== input.name ? { merchant: before.merchant ?? before.name } : {}
  const next: FixedCost = { ...before, ...merchant, ...input, id: id ?? freeId(data.fixedCosts, "cost"), from: month }
  return { ...data, fixedCosts: changeFrom(data.fixedCosts, next.id, month, next) }
}

export const removeFixedCost = (data: AppData, id: string, month: string): AppData => ({
  ...data,
  fixedCosts: changeFrom(data.fixedCosts, id, month, null),
})

export function saveIncome(data: AppData, id: string | null, input: PlanInput, month: string): AppData {
  const before = data.incomes.find((income) => income.id === id)
  const next: Income = { ...before, ...input, id: id ?? freeId(data.incomes, "income"), from: month }
  return { ...data, incomes: changeFrom(data.incomes, next.id, month, next) }
}

export const removeIncome = (data: AppData, id: string, month: string): AppData => ({
  ...data,
  incomes: changeFrom(data.incomes, id, month, null),
})

/** Whether the day of a plan has passed this month. */
export const dayPassed = (day: number, today: string) => dateIn(monthOf(today), day) < today
