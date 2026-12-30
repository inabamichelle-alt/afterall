import { messages } from "../content/messages"
import { addMonths, dateIn, monthNear, monthOf, monthsBetween } from "./dates"
import { divideUp, format } from "./money"
import type { AppData, Goal, Money } from "./types"

export type GoalStatus = {
  toGo: number
  state: "reached" | "onTrack" | "behind" | "noDate"
  /** Months of saving still to come, not counting this one: its amount is already in "saved". */
  monthsLeft: number | null
  /** The month the goal is reached at today's pace. Null when nothing is set aside. */
  estimatedMonth: string | null
  /** Extra cents a month that would keep the date. Null when no months are left. */
  extraMonthly: number | null
}

/** The next month that adds something: next month, or later when saving hasn't started. */
const nextSaving = (goal: Goal, today: string) => {
  const next = addMonths(monthOf(today), 1)
  return goal.from && goal.from > next ? goal.from : next
}

/** Saving starts in a later month. */
export const startsLater = (goal: Goal, today: string) => !!goal.from && goal.from > monthOf(today)

export function goalStatus(goal: Goal, today: string): GoalStatus {
  const monthly = goal.monthly.cents
  const toGo = Math.max(0, goal.target.cents - goal.saved.cents)
  if (toGo === 0) return { toGo, state: "reached", monthsLeft: null, estimatedMonth: null, extraMonthly: 0 }

  const before = addMonths(nextSaving(goal, today), -1)
  const estimatedMonth = monthly > 0 ? addMonths(before, divideUp(toGo, monthly)) : null
  if (!goal.date) return { toGo, state: "noDate", monthsLeft: null, estimatedMonth, extraMonthly: 0 }

  const monthsLeft = Math.max(0, monthsBetween(before, monthOf(goal.date)))
  if (toGo <= monthly * monthsLeft) return { toGo, state: "onTrack", monthsLeft, estimatedMonth, extraMonthly: 0 }
  const extraMonthly = monthsLeft > 0 ? divideUp(toGo, monthsLeft) - monthly : null
  return { toGo, state: "behind", monthsLeft, estimatedMonth, extraMonthly }
}

/** A goal date must be after this month. */
export const isGoalDateValid = (date: string, today: string) => monthOf(date) > monthOf(today)

/** What the goal takes in a coming month. The last amount is only what's missing. */
export function goalAmountIn(goal: Goal, month: string, today: string): number {
  const monthsBefore = monthsBetween(nextSaving(goal, today), month)
  if (monthsBefore < 0) return 0
  const toGo = Math.max(0, goal.target.cents - goal.saved.cents)
  return Math.min(goal.monthly.cents, Math.max(0, toGo - goal.monthly.cents * monthsBefore))
}

/** What to say when a goal is behind. The screen also offers `estimatedMonth` as a later date. */
export function goalAdvice(goal: Goal, today: string): string | null {
  const status = goalStatus(goal, today)
  if (status.state !== "behind" || !goal.date) return null
  if (status.extraMonthly === null) return messages.goalNeedsLaterDate
  return messages.goalNeedsMore(
    format(status.extraMonthly, goal.monthly.currency),
    monthNear(monthOf(goal.date), today),
  )
}

/** "€1,200.00 to go. On track for September." (UC-30) */
export function goalLine(goal: Goal, today: string): string {
  const { toGo, state, estimatedMonth } = goalStatus(goal, today)
  if (state === "reached") return goal.kept ? messages.goalKept : messages.goalReachedShort
  const parts = [messages.toGo(format(toGo, goal.target.currency))]
  if (startsLater(goal, today)) parts.push(messages.savingStarts(monthNear(goal.from ?? "", today)))
  if (state === "onTrack" && goal.date) parts.push(messages.onTrack(monthNear(monthOf(goal.date), today)))
  if (state === "behind") parts.push(goalAdvice(goal, today) ?? "")
  if (state === "noDate" && estimatedMonth) parts.push(messages.aboutMonth(monthNear(estimatedMonth, today)))
  return parts.join(" ")
}

export const nameInside = (goal: Goal) => goal.short ?? goal.name
export const reachedText = (goal: Goal) => messages.goalReached(format(goal.target.cents, goal.target.currency), nameInside(goal))

/** The amount a month that reaches the target in time. Counts the first and the last month. Null without a date. */
export function suggestedMonthly(toGo: number, from: string, date: string): number | null {
  const months = date ? monthsBetween(from, monthOf(date)) + 1 : 0
  return months > 0 && toGo > 0 ? divideUp(toGo, months) : null
}

// ---------- Changes ----------

const depositIn = (data: AppData, goalId: string, month: string) => data.goalDeposits.find((d) => d.goalId === goalId && d.month === month)

/** Sets what this month puts aside. The saved amount moves with it. */
function depositThisMonth(data: AppData, goal: Goal, month: string): AppData {
  const already = depositIn(data, goal.id, month)?.amount.cents ?? 0
  const without = goal.saved.cents - already
  // Never more than what is missing.
  const cents = Math.min(goal.monthly.cents, Math.max(0, goal.target.cents - without))
  const { currency } = goal.target
  const deposits = data.goalDeposits.filter((d) => d.goalId !== goal.id || d.month !== month)
  return {
    ...data,
    goals: data.goals.map((g) => (g.id === goal.id ? { ...goal, saved: { cents: without + cents, currency } } : g)),
    goalDeposits: cents > 0 ? [...deposits, { goalId: goal.id, month, amount: { cents, currency } }] : deposits,
  }
}

export type GoalInput = { name: string; target: Money; saved: Money; monthly: Money; date: string }

export function newGoalId(data: AppData): string {
  let number = 1
  // A goal that was spent leaves its past months behind.
  while (data.goals.some((g) => g.id === `goal-${number}`) || data.goalDeposits.some((d) => d.goalId === `goal-${number}`)) number++
  return `goal-${number}`
}

/** From this month, its first amount counts at once. From a later one, nothing does until then. */
export function addGoal(data: AppData, id: string, input: GoalInput, from: string, today: string): AppData {
  const { date, ...rest } = input
  const later = from > monthOf(today)
  const goal: Goal = { id, ...rest, ...(date ? { date } : {}), ...(later ? { from } : {}) }
  const next = { ...data, goals: [...data.goals, goal] }
  return later ? next : depositThisMonth(next, goal, monthOf(today))
}

/** `from` is the month the monthly amount changes. Past months stay as they were (UC-32). */
export function changeGoal(data: AppData, id: string, input: GoalInput, from: string, today: string): AppData {
  const before = data.goals.find((g) => g.id === id)
  if (!before) return data
  const { date, ...rest } = input
  const { date: _date, from: _from, kept, short, ...same } = before
  const month = monthOf(today)
  // While saving hasn't started, or when it is put off, the first month is kept.
  const later = startsLater(before, today) && from > month
  const goal: Goal = {
    ...same,
    ...rest,
    ...(short && rest.name === before.name ? { short } : {}),
    ...(date ? { date } : {}),
    ...(later ? { from } : {}),
    ...(kept && rest.saved.cents >= rest.target.cents ? { kept } : {}),
  }
  const next = { ...data, goals: data.goals.map((g) => (g.id === id ? goal : g)) }
  const amountChanged = before.monthly.cents !== goal.monthly.cents || startsLater(before, today)
  return amountChanged && from === month ? depositThisMonth(next, goal, month) : next
}

/** Everything saved goes back to what's left this month. Past months stay as they were. */
export function deleteGoal(data: AppData, id: string, today: string): AppData {
  const goal = data.goals.find((g) => g.id === id)
  if (!goal) return data
  const month = monthOf(today)
  const { currency } = goal.saved
  const earlier = goal.saved.cents - (depositIn(data, id, month)?.amount.cents ?? 0)
  return {
    ...data,
    goals: data.goals.filter((g) => g.id !== id),
    goalDeposits: data.goalDeposits.filter((d) => d.goalId !== id || d.month !== month),
    goalReleases: [...(data.goalReleases ?? []), ...(earlier > 0 ? [{ month, amount: { cents: earlier, currency } }] : [])],
  }
}

export const thisMonthFor = (data: AppData, id: string, today: string) => depositIn(data, id, monthOf(today))?.amount ?? null

// ---------- A goal that is reached (UC-31) ----------

export const keepGoal = (data: AppData, id: string): AppData => ({
  ...data,
  goals: data.goals.map((g) => (g.id === id ? { ...g, kept: true } : g)),
})

/** The money was used for what it was for. What was set aside stays set aside. */
export const spendGoal = (data: AppData, id: string): AppData => ({ ...data, goals: data.goals.filter((g) => g.id !== id) })

export function moveGoal(data: AppData, id: string, to: string): AppData {
  const goal = data.goals.find((g) => g.id === id)
  if (!goal || id === to || !data.goals.some((g) => g.id === to)) return data
  return {
    ...data,
    goals: data.goals
      .filter((g) => g.id !== id)
      .map((g) => (g.id === to ? { ...g, saved: { ...g.saved, cents: g.saved.cents + goal.saved.cents } } : g)),
  }
}

/** The last day of the month a goal is reached at today's pace, as its new date (EC-38). */
export const laterDate = (goal: Goal, today: string): string | null => {
  const { estimatedMonth } = goalStatus(goal, today)
  return estimatedMonth ? dateIn(estimatedMonth, 31) : null
}
