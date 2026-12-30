import { useRef, useState } from "react"
import { Say } from "../components/amounts"
import { Button } from "../components/controls"
import { AmountField, SelectField, TextField } from "../components/fields"
import { focusFirstProblem, SheetEnd, submit, usePlanForm } from "../components/forms"
import { Sheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { amountText, readAmount } from "../logic/amountInput"
import { monthSummary } from "../logic/budget"
import { addMonths, monthName, monthNear, monthOf } from "../logic/dates"
import {
  addGoal, changeGoal, deleteGoal, goalStatus, isGoalDateValid, nameInside, newGoalId, reachedText, startsLater, suggestedMonthly,
  thisMonthFor, type GoalInput,
} from "../logic/goals"
import { format } from "../logic/money"
import type { AppData, Goal } from "../logic/types"
import { useApp } from "../state/store"

const YEARS_AHEAD = 10
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"))

/** An empty field is nothing: "saved so far" and the monthly amount can be left out. */
const readOptional = (text: string) => {
  const read = readAmount(text)
  return !text.trim() || read.problem === messages.amountZero ? { cents: 0, problem: null } : read
}

/** The message after a goal changes: the good news when it has just been reached (UC-31). */
export function goalWords(before: AppData, id: string, otherwise: string) {
  const wasReached = before.goals.some((g) => g.id === id && goalStatus(g, today()).state === "reached")
  return (now: AppData) => {
    const goal = now.goals.find((g) => g.id === id)
    const reached = !!goal && !wasReached && goalStatus(goal, today()).state === "reached"
    return reached && now.notifications.goals ? reachedText(goal) : otherwise
  }
}

/** UC-29 and UC-32. Null adds a new goal. */
export function GoalSheet({ goal: opened, onClose }: { goal: Goal | null; onClose: () => void }) {
  // Kept as it was when it opened.
  const [goal] = useState(opened)
  const { data: atStart } = useApp()
  const [id] = useState(() => goal?.id ?? newGoalId(atStart))
  const thisMonth = monthOf(today())
  const waiting = !goal || startsLater(goal, today())
  const [start] = useState(() => {
    const from = goal?.from && goal.from > thisMonth ? goal.from : thisMonth
    return {
      name: goal?.name ?? "",
      target: goal ? amountText(goal.target.cents) : "",
      saved: goal?.saved.cents ? amountText(goal.saved.cents) : "",
      date: goal?.date ?? "",
      monthly: goal?.monthly.cents ? amountText(goal.monthly.cents) : "",
      year: from.slice(0, 4),
      month: from.slice(5, 7),
      change: "next",
    }
  })
  const [typed, setTyped] = useState(start)
  const [checked, setChecked] = useState<Partial<Record<keyof typeof start, boolean>>>({})
  const form = useRef<HTMLFormElement>(null)
  const changed = JSON.stringify(typed) !== JSON.stringify(start)
  const { app, save, leave, failed, question } = usePlanForm(onClose, changed)
  const { data } = app
  const currency = goal?.target.currency ?? data.mainCurrency
  const money = (cents: number) => format(cents, currency)
  const field = (name: keyof typeof start) => ({
    value: typed[name],
    onChange: (event: { target: { value: string } }) => setTyped({ ...typed, [name]: event.target.value }),
    onBlur: () => typed[name] && setChecked({ ...checked, [name]: true }),
  })

  const target = readAmount(typed.target)
  const saved = readOptional(typed.saved)
  const monthly = readOptional(typed.monthly)
  const amountChanged = typed.monthly !== start.monthly
  const from = waiting ? `${typed.year}-${typed.month}` : typed.change === "now" ? thisMonth : addMonths(thisMonth, 1)
  const problems = {
    name: typed.name.trim() ? null : messages.goalNameMissing,
    target: target.problem,
    saved: saved.problem,
    monthly: monthly.problem,
    date: !typed.date || typed.date === goal?.date
      ? null
      : !isGoalDateValid(typed.date, today())
        ? messages.goalDateTooEarly
        : waiting && monthOf(typed.date) < from
          ? messages.goalDateBeforeStart
          : null,
  }
  const shown = (name: keyof typeof problems) => (checked[name] ? problems[name] : null)

  const input: GoalInput | null =
    target.cents !== null && saved.cents !== null && monthly.cents !== null && !problems.date
      ? {
          name: typed.name.trim(),
          target: { cents: target.cents, currency },
          saved: { cents: saved.cents, currency },
          monthly: { cents: monthly.cents, currency },
          date: typed.date,
        }
      : null
  const apply = (now: AppData, wanted: GoalInput) =>
    goal ? changeGoal(now, id, wanted, waiting || amountChanged ? from : addMonths(thisMonth, 1), today()) : addGoal(now, id, wanted, from, today())

  // The first month of saving counts too. For a goal that has started, this month is already in "saved".
  const ideaFrom = waiting ? from : addMonths(thisMonth, 1)
  const idea = input && !problems.date ? suggestedMonthly(input.target.cents - input.saved.cents, ideaFrom, typed.date) : null
  const preview = input && input.monthly.cents > 0 && (waiting || amountChanged) ? monthSummary(apply(data, input), today()) : null
  const counted = input ? thisMonthFor(apply(data, input), id, today()) : null

  const done = () => {
    setChecked({ name: true, target: true, saved: true, monthly: true, date: true })
    if (!input || Object.values(problems).some(Boolean)) return requestAnimationFrame(() => focusFirstProblem(form.current))
    if (!changed) return leave()
    save((now) => apply(now, input), goalWords(data, id, goal ? messages.changesSaved : messages.goalAdded(input.name)))
  }

  const thisYear = Number(thisMonth.slice(0, 4))
  const months = MONTHS.filter((m) => `${typed.year}-${m}` >= thisMonth)
  return (
    <Sheet title={goal ? "Change goal" : "Add a goal"} onClose={onClose}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        <TextField label="What are you saving for?" placeholder="Such as Trip to Japan" {...field("name")} problem={shown("name")} />
        <div className="filter-row">
          <AmountField label={`Amount in ${currency === "EUR" ? "euros" : "dollars"}`} {...field("target")} problem={shown("target")} />
          <AmountField label="Saved (optional)" {...field("saved")} problem={shown("saved")} />
        </div>
        <TextField label="By when? (optional)" type="date" {...field("date")} problem={shown("date")} />
        {waiting && (
          <fieldset>
            <legend className="field-legend">Start saving</legend>
            <div className="filter-row">
              <SelectField
                label="Month"
                {...field("month")}
                options={months.map((m) => ({ value: m, label: monthName(`${typed.year}-${m}`) }))}
              />
              <SelectField
                label="Year"
                value={typed.year}
                onChange={({ target: { value: year } }) =>
                  // This year has no months before this one.
                  setTyped({ ...typed, year, month: `${year}-${typed.month}` < thisMonth ? thisMonth.slice(5, 7) : typed.month })
                }
                options={Array.from({ length: YEARS_AHEAD + 1 }, (_, i) => ({ value: String(thisYear + i), label: String(thisYear + i) }))}
              />
            </div>
          </fieldset>
        )}
        <div className="with-idea">
          <AmountField label="Set aside each month" {...field("monthly")} problem={shown("monthly")} />
          {idea !== null && typed.date && (
            <p>
              <Say>{messages.monthlyIdea(money(idea), monthNear(monthOf(typed.date), today()))}</Say>
            </p>
          )}
          {idea !== null && idea !== monthly.cents && (
            <Button look="text" onClick={() => setTyped({ ...typed, monthly: amountText(idea) })}>
              Use this amount
            </Button>
          )}
        </div>
        {!waiting && amountChanged && (
          <SelectField
            label="When does the new amount start?"
            {...field("change")}
            options={[
              { value: "next", label: "From next month" },
              { value: "now", label: "From this month" },
            ]}
          />
        )}
        <div role="status" className={preview && preview.state !== "noIncome" ? "sheet-line" : "spoken"}>
          {preview && preview.state !== "noIncome" && (
            <p>
              <Say>
                {from > thisMonth
                  ? messages.goalCountsLater(monthNear(from, today()))
                  : preview.left < 0
                    ? messages.goalOver(format(-preview.left, data.mainCurrency), monthName(thisMonth))
                    : messages.goalCountsNow(money(counted?.cents ?? 0), monthName(thisMonth), format(preview.left, data.mainCurrency))}
              </Say>
            </p>
          )}
        </div>
        <SheetEnd failed={failed} label="Save goal" />
      </form>
      {question}
    </Sheet>
  )
}

/** Asked before deleting. This month's amount goes back to what's left, and past months stay. */
export function DeleteGoalSheet({ goal, onDelete, onClose }: { goal: Goal; onDelete: () => void; onClose: () => void }) {
  const { data } = useApp()
  const [kept] = useState(() => {
    const amount = thisMonthFor(data, goal.id, today())
    const after = monthSummary(deleteGoal(data, goal.id, today()), today())
    return { amount, after }
  })
  const { amount, after } = kept
  return (
    <Sheet title={messages.deleteGoal(goal.name)} onClose={onClose}>
      <div className="sheet-line">
        {amount && after.state !== "noIncome" && after.left >= 0 && (
          <p>
            <Say>{messages.goalGivesBack(format(amount.cents, amount.currency), format(after.left, data.mainCurrency))}</Say>
          </p>
        )}
        <p>{messages.goalPastStays}</p>
      </div>
      <div className="sheet-end sheet-gap">
        <Button look="main" onClick={onClose}>
          Keep it
        </Button>
        <Button onClick={onDelete}>Delete goal</Button>
      </div>
    </Sheet>
  )
}

/** Where the money of a reached goal goes. */
export function MoveGoalSheet({ goal, onMove, onClose }: { goal: Goal; onMove: (to: string) => void; onClose: () => void }) {
  const { data } = useApp()
  const [others] = useState(() => data.goals.filter((g) => g.id !== goal.id))
  const [to, setTo] = useState(others[0]?.id ?? "")
  return (
    <Sheet title="Move it to another goal" onClose={onClose}>
      <form onSubmit={submit(() => onMove(to))} noValidate>
        <p className="sheet-line">
          <Say>{`${format(goal.saved.cents, goal.saved.currency)} from ${nameInside(goal)}`}</Say>
        </p>
        <SelectField label="Move to" value={to} onChange={(event) => setTo(event.target.value)} options={others.map((g) => ({ value: g.id, label: g.name }))} />
        <SheetEnd failed={false} label="Move it" />
      </form>
    </Sheet>
  )
}
