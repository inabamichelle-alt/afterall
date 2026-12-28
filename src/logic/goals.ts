import { messages } from "../content/messages"
import { addMonths, monthNear, monthOf, monthsBetween } from "./dates"
import { divideUp, format } from "./money"
import type { Goal } from "./types"

export type GoalStatus = {
  toGo: number
  state: "reached" | "onTrack" | "behind" | "noDate"
  /** Months still to come, not counting this one: its amount is already in "saved". */
  monthsLeft: number | null
  /** The month the goal is reached at today's pace. Null when nothing is set aside. */
  estimatedMonth: string | null
  /** Extra cents a month that would keep the date. Null when no months are left. */
  extraMonthly: number | null
}

export function goalStatus(goal: Goal, today: string): GoalStatus {
  const month = monthOf(today)
  const monthly = goal.monthly.cents
  const toGo = Math.max(0, goal.target.cents - goal.saved.cents)
  if (toGo === 0) return { toGo, state: "reached", monthsLeft: null, estimatedMonth: null, extraMonthly: 0 }

  const estimatedMonth = monthly > 0 ? addMonths(month, divideUp(toGo, monthly)) : null
  if (!goal.date) return { toGo, state: "noDate", monthsLeft: null, estimatedMonth, extraMonthly: 0 }

  const monthsLeft = Math.max(0, monthsBetween(month, monthOf(goal.date)))
  if (toGo <= monthly * monthsLeft) return { toGo, state: "onTrack", monthsLeft, estimatedMonth, extraMonthly: 0 }
  const extraMonthly = monthsLeft > 0 ? divideUp(toGo, monthsLeft) - monthly : null
  return { toGo, state: "behind", monthsLeft, estimatedMonth, extraMonthly }
}

/** A goal date must be after this month. */
export const isGoalDateValid = (date: string, today: string) => monthOf(date) > monthOf(today)

/** What the goal takes in a coming month. The last amount is only what's missing. */
export function goalAmountIn(goal: Goal, month: string, today: string): number {
  const monthsAhead = monthsBetween(monthOf(today), month)
  if (monthsAhead < 1) return 0
  const toGo = Math.max(0, goal.target.cents - goal.saved.cents)
  const before = goal.monthly.cents * (monthsAhead - 1)
  return Math.min(goal.monthly.cents, Math.max(0, toGo - before))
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
