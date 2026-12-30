import { Plus } from "lucide-react"
import { useId } from "react"
import { Link } from "react-router"
import { Say } from "../components/amounts"
import { Calculation } from "../components/calculation"
import { Button, EmptyState, LoadingRows } from "../components/controls"
import { ProgressLine } from "../components/levels"
import { AppNotices } from "../components/notices"
import { useSheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { capsIn, monthSummary, type CapStatus } from "../logic/budget"
import { monthName, monthOf } from "../logic/dates"
import { goalLine } from "../logic/goals"
import { divideDown, format } from "../logic/money"
import type { Goal } from "../logic/types"
import { useApp } from "../state/store"
import { GoalSheet } from "./GoalSheets"
import { LimitSheet } from "./LimitSheets"
import { PlanSheet } from "./PlanSheets"
import { useTitle } from "./Shell"

export function Budget() {
  const { data, loading } = useApp()
  useTitle("Budget")
  const id = useId()
  const { sheet, open, close } = useSheet<"goal" | "limit" | "income">()
  const month = monthOf(today())
  const summary = monthSummary(data, today())
  const caps = capsIn(data, month)

  return (
    <main className="screen budget" aria-busy={loading}>
      <header className="top">
        <h1 tabIndex={-1}>Budget</h1>
      </header>
      <div className="below">
        <AppNotices />

        <section className="group" aria-labelledby={`${id}-month`}>
          <h2 id={`${id}-month`}>{monthName(month)}</h2>
          {loading ? (
            <>
              <span className="spoken">{messages.loading}</span>
              <LoadingRows count={3} />
            </>
          ) : summary.state === "noIncome" ? (
            <EmptyState text={messages.noIncome}>
              <Button onClick={() => open("income")}>Add income</Button>
            </EmptyState>
          ) : (
            <Calculation summary={summary} currency={data.mainCurrency} />
          )}
        </section>

        <section className="group" aria-labelledby={`${id}-goals`}>
          <h2 id={`${id}-goals`}>Goals</h2>
          {loading ? (
            <LoadingRows count={2} />
          ) : (
            <>
              {data.goals.length > 0 ? (
                <ul>
                  {data.goals.map((goal) => (
                    <GoalRow key={goal.id} goal={goal} />
                  ))}
                </ul>
              ) : (
                <p className="empty-line">{messages.noGoals}</p>
              )}
              <Button className="add-button" onClick={() => open("goal")}>
                <Plus className="icon" aria-hidden="true" />
                Add a goal
              </Button>
            </>
          )}
        </section>

        <section className="group" aria-labelledby={`${id}-limits`}>
          <h2 id={`${id}-limits`}>Limits</h2>
          {loading ? (
            <LoadingRows count={4} />
          ) : (
            <>
              {caps.length > 0 ? <LimitTable caps={caps} labelledBy={`${id}-limits`} /> : <p className="empty-line">{messages.noCaps}</p>}
              <Button className="add-button" onClick={() => open("limit")}>
                <Plus className="icon" aria-hidden="true" />
                Add a limit
              </Button>
            </>
          )}
        </section>
      </div>

      {sheet === "goal" && <GoalSheet goal={null} onClose={close} />}
      {sheet === "limit" && <LimitSheet categoryId={null} onClose={close} />}
      {sheet === "income" && <PlanSheet kind="income" plan={null} onClose={close} />}
    </main>
  )
}

/** How much of a goal is saved, 0 to 100. */
export const goalShare = (goal: Goal) =>
  goal.target.cents > 0 ? Math.min(100, divideDown(Math.max(0, goal.saved.cents) * 100, goal.target.cents)) : 100

function GoalRow({ goal }: { goal: Goal }) {
  const { currency } = goal.target
  return (
    <li>
      <Link className="row row-link goal-row" to={`/budget/goal/${goal.id}`}>
        <span className="row-words">
          <span className="row-name">{goal.name}</span>
          <span className="row-detail">
            <Say>{goalLine(goal, today())}</Say>
          </span>
        </span>
        <span className="goal-saved">
          <Say>{`${format(goal.saved.cents, currency)} of ${format(goal.target.cents, currency)}`}</Say>
        </span>
        <ProgressLine done={goalShare(goal)} />
      </Link>
    </li>
  )
}

/** "€122.00 left", "€12.00 over" or "Nothing left". */
export const capLeftText = (cap: CapStatus, money: (cents: number) => string) =>
  cap.left < 0 ? messages.over(money(-cap.left)) : cap.left === 0 ? messages.nothingLeft : messages.left(money(cap.left))

/** The category, its limit, and what's left or over beside it. The roles stay when the columns stack. */
function LimitTable({ caps, labelledBy }: { caps: CapStatus[]; labelledBy: string }) {
  const { data } = useApp()
  const money = (cents: number) => format(cents, data.mainCurrency)
  return (
    <table className="limits" role="table" aria-labelledby={labelledBy}>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">
            Category
          </th>
          <th role="columnheader" scope="col">
            Limit
          </th>
          <th role="columnheader" scope="col">
            Left or over
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {caps.map((cap) => (
          <tr role="row" key={cap.categoryId}>
            <th role="rowheader" scope="row">
              <Link className="limit-link" to={`/budget/limit/${cap.categoryId}`}>
                <span className="row-name">{data.categories.find((c) => c.id === cap.categoryId)?.name}</span>
              </Link>
            </th>
            <td role="cell">
              <Say>{money(cap.cap)}</Say>
            </td>
            <td role="cell" className={`limit-${cap.state}`}>
              <Say>{capLeftText(cap, money)}</Say>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
