import { ArrowLeftRight, CalendarDays, CircleCheck, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { MainNumber, Say } from "../components/amounts"
import { Button } from "../components/controls"
import { ProgressLine } from "../components/levels"
import { AppNotices } from "../components/notices"
import { BackButton } from "../components/pages"
import { useSheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { monthSummary } from "../logic/budget"
import { addMonths, fullDate, monthAndYear, monthNear, monthOf } from "../logic/dates"
import {
  changeGoal, deleteGoal, goalLine, goalStatus, keepGoal, laterDate, moveGoal, nameInside, spendGoal, startsLater, thisMonthFor, type GoalInput,
} from "../logic/goals"
import { format } from "../logic/money"
import type { Goal } from "../logic/types"
import { useApp } from "../state/store"
import { goalShare } from "./Budget"
import { LoadingDetail } from "./ExpenseDetail"
import { DeleteGoalSheet, GoalSheet, goalWords, MoveGoalSheet } from "./GoalSheets"
import { NotFound } from "./NotFound"
import { useTitle } from "./Shell"

export function GoalDetail() {
  const { id } = useParams()
  const { data, loading } = useApp()
  // Shown until Budget is there, once it is gone.
  const [leaving, setLeaving] = useState<Goal | null>(null)
  const goal = data.goals.find((g) => g.id === id) ?? (leaving?.id === id ? leaving : null)
  if (loading) return <LoadingDetail back="/budget" />
  return goal ? <Detail key={goal.id} goal={goal} onLeave={setLeaving} /> : <NotFound />
}

function Detail({ goal, onLeave }: { goal: Goal; onLeave: (goal: Goal) => void }) {
  const app = useApp()
  const { data } = app
  const navigate = useNavigate()
  const { sheet, open, close } = useSheet<"goal">()
  // Not a step in the history: the page itself goes when they are answered.
  const [asking, setAsking] = useState<"delete" | "move" | null>(null)
  const { id, name } = goal
  useTitle(name)
  const { currency } = goal.target
  const money = (cents: number) => format(cents, currency)
  const status = goalStatus(goal, today())
  const reached = status.state === "reached"
  const now = thisMonthFor(data, id, today())
  const later = status.state === "behind" ? laterDate(goal, today()) : null

  const facts: [string, string][] = [
    ["Saved", `${money(goal.saved.cents)} of ${money(goal.target.cents)}`],
    ...(goal.monthly.cents > 0 && !reached ? [["Each month", money(goal.monthly.cents)] as [string, string]] : []),
    ...(now ? [["This month", money(now.cents)] as [string, string]] : []),
    ...(startsLater(goal, today()) ? [["Starts", monthAndYear(goal.from ?? "")] as [string, string]] : []),
    ...(goal.date ? [["By", fullDate(goal.date, today())] as [string, string]] : []),
  ]

  const change = (changes: Partial<GoalInput>) => {
    const { target, saved, monthly, date = "" } = goal
    const from = startsLater(goal, today()) ? (goal.from ?? "") : addMonths(monthOf(today()), 1)
    app.setData(
      (latest) => changeGoal(latest, id, { name, target, saved, monthly, date, ...changes }, from, today()),
      messages.changesSaved,
    )
  }
  /** The goal goes, and Budget takes the place of this page. */
  const goAway = (apply: Parameters<typeof app.setData>[0], text: string) => {
    onLeave(goal)
    app.setData(apply, text)
    void navigate("/budget", { replace: true })
  }

  return (
    <main className="screen detail">
      <header className="top top-back">
        <BackButton to="/budget" />
        <h1 tabIndex={-1}>{name}</h1>
      </header>
      <section className="hero" aria-label="Goal">
        <p className="hero-number">
          <MainNumber cents={reached ? goal.saved.cents : status.toGo} currency={currency} />
        </p>
        <p className="hero-label">{reached ? "saved" : "to go"}</p>
        <ProgressLine done={goalShare(goal)} />
        <p className="hero-note">
          <Say>{reached ? (goal.kept ? messages.goalKept : messages.goalReached(money(goal.target.cents), nameInside(goal))) : goalLine(goal, today()).replace(`${messages.toGo(money(status.toGo))} `, "")}</Say>
        </p>
      </section>

      <div className="below">
        <AppNotices />
        <dl className="facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <Say>{value}</Say>
              </dd>
            </div>
          ))}
        </dl>

        <div className="choices">
          {reached && !goal.kept && (
            <Button onClick={() => app.setData((latest) => keepGoal(latest, id), messages.goalStays(money(goal.saved.cents), nameInside(goal)))}>
              <PiggyBank className="icon" aria-hidden="true" />
              Keep it here
            </Button>
          )}
          {reached && (
            <Button onClick={() => goAway((latest) => spendGoal(latest, id), messages.goalSpent(name))}>
              <CircleCheck className="icon" aria-hidden="true" />I spent it
            </Button>
          )}
          {reached && data.goals.length > 1 && (
            <Button onClick={() => setAsking("move")}>
              <ArrowLeftRight className="icon" aria-hidden="true" />
              Move it to another goal
            </Button>
          )}
          {!!status.extraMonthly && status.state === "behind" && (
            <Button onClick={() => change({ monthly: { cents: goal.monthly.cents + (status.extraMonthly ?? 0), currency } })}>
              <Plus className="icon" aria-hidden="true" />
              <span>
                Set aside <Say>{money(goal.monthly.cents + status.extraMonthly)}</Say> a month
              </span>
            </Button>
          )}
          {later && (
            <Button onClick={() => change({ date: later })}>
              <CalendarDays className="icon" aria-hidden="true" />
              Move the date to {monthNear(monthOf(later), today())}
            </Button>
          )}
          <Button onClick={() => open("goal")}>
            <Pencil className="icon" aria-hidden="true" />
            Change goal
          </Button>
        </div>
        <div className="actions">
          <Button look="text" onClick={() => setAsking("delete")}>
            <Trash2 className="icon" aria-hidden="true" />
            Delete goal
          </Button>
        </div>
      </div>

      {sheet === "goal" && <GoalSheet goal={goal} onClose={close} />}
      {asking === "delete" && (
        <DeleteGoalSheet goal={goal} onClose={() => setAsking(null)} onDelete={() => goAway((latest) => deleteGoal(latest, id, today()), goal.saved.cents > 0 && monthSummary(data, today()).state !== "noIncome" ? messages.goalDeletedMoneyBack(name) : messages.goalDeleted(name))} />
      )}
      {asking === "move" && (
        <MoveGoalSheet
          goal={goal}
          onClose={() => setAsking(null)}
          onMove={(to) => {
            const target = data.goals.find((g) => g.id === to)
            if (!target) return
            const text = goalWords(data, to, messages.goalMoved(money(goal.saved.cents), nameInside(target)))(moveGoal(data, id, to))
            goAway((latest) => moveGoal(latest, id, to), text)
          }}
        />
      )}
    </main>
  )
}
