import { ChevronDown, ChevronRight, Eye, EyeOff, Plus, RefreshCw } from "lucide-react"
import { useId, useState } from "react"
import { Link, useLocation } from "react-router"
import { MainNumber, Say } from "../components/amounts"
import { Button, ButtonLink, EmptyState, IconButton, LoadingRows, Placeholder } from "../components/controls"
import { Swatch, TwoPartBar } from "../components/levels"
import { AppNotices } from "../components/notices"
import { ExpenseRow } from "../components/rows"
import { useSheet } from "../components/sheets"
import { now, today } from "../config/demo"
import { messages } from "../content/messages"
import { headline, lastMonthText, levelLeft, monthSummary, perDayText, unpaidCommitments, type MonthSummary } from "../logic/budget"
import { dayAndMonth, dayOf, minutesBetween, monthName, monthOf } from "../logic/dates"
import { format } from "../logic/money"
import { latestSpending } from "../logic/spending"
import type { AppData } from "../logic/types"
import { useApp } from "../state/store"
import { AddSheet } from "./ExpenseSheets"
import { useTitle } from "./Shell"

const LATEST = 5
const LAST_MONTH_UNTIL_DAY = 3

export function Home() {
  const app = useApp()
  // While the sheet of a new expense is open, the old numbers stay. They move when it closes.
  const { shown: data, loading } = app
  const { sheet, open: openSheet, close } = useSheet<"add">()
  const id = useId()
  const location = useLocation()
  const [open, setOpen] = useState((location.state as { calculation?: boolean } | null)?.calculation ?? false)
  const main = data.mainCurrency
  const money = (cents: number) => format(cents, main)

  const month = monthOf(today())
  useTitle(monthName(month))
  const summary = monthSummary(data, today())
  const top = headline(summary, main)
  const perDay = perDayText(summary, main)
  const level = levelLeft(summary)
  const available = summary.income - summary.fixed - summary.installments - summary.goals
  const hasIncome = summary.state !== "noIncome"
  const toCheck = data.expenses.filter((e) => !e.checked).length
  const next = unpaidCommitments(data, month)[0]
  const latest = latestSpending(data, LATEST)
  const spentNothing = !data.expenses.some((e) => (e.kind === "everyday" || e.kind === "refund") && monthOf(e.date) === month)
  const lastMonth = dayOf(today()) <= LAST_MONTH_UNTIL_DAY ? lastMonthText(data, today()) : null

  return (
    <main className="screen home" aria-busy={loading}>
      <header className="top">
        <h1 tabIndex={-1}>{monthName(month)}</h1>
        <IconButton
          icon={app.hidden ? EyeOff : Eye}
          label={app.hidden ? "Show amounts" : "Hide amounts"}
          onClick={app.toggleHidden}
        />
      </header>

      <section className="hero" data-state={summary.state} aria-label={`${monthName(month)} in one number`}>
        {loading ? (
          <>
            <span className="spoken">{messages.loading}</span>
            <Placeholder size="number" />
            <Placeholder size="line" />
          </>
        ) : (
          <>
            <p className="hero-number">
              {hasIncome || summary.spent >= 0 ? (
                <MainNumber
                  cents={summary.state === "over" ? -summary.left : hasIncome ? summary.left : summary.spent}
                  currency={main}
                />
              ) : (
                <MainNumber cents={summary.spent} currency={main} text={top.amount} />
              )}
            </p>
            <p className="hero-label">{top.label}</p>
            {perDay && (
              <p className="hero-note">
                <Say>{perDay}</Say>
              </p>
            )}
            {level !== null && (
              <>
                <TwoPartBar left={level} />
                {summary.everyday >= 0 && available > 0 && (
                  <p className="key">
                    <span>
                      <Swatch part="used" />
                      <Say>{messages.spentOf(money(summary.everyday), money(available))}</Say>
                    </span>
                  </p>
                )}
              </>
            )}
            {lastMonth && (
              <p className="hero-note">
                <Say>{lastMonth}</Say>
              </p>
            )}
          </>
        )}
      </section>

      <div className="below">
        <AppNotices />

        {!loading && <IncomeNotes summary={summary} money={money} />}

        {!loading && !hasIncome && <EmptyState text={messages.noIncome} />}

        {!loading && hasIncome && (
          <div className="group">
            <Button look="text" aria-expanded={open} aria-controls={`${id}-calculation`} onClick={() => setOpen(!open)}>
              {summary.state === "over" ? messages.seeWhatChanged : "How we got this"}
              <ChevronDown className="icon turns" aria-hidden="true" />
            </Button>
            <Calculation id={`${id}-calculation`} hidden={!open} summary={summary} money={money} />
          </div>
        )}

        {!loading && toCheck > 0 && (
          <Link className="check" to="/spending/review">
            <span>{messages.toCheck(toCheck)}</span>
            <ChevronRight className="icon" aria-hidden="true" />
          </Link>
        )}

        <Latest data={data} loading={loading} latest={latest} spentNothing={spentNothing} onAdd={() => openSheet("add")} />

        {!loading && next && (
          <p className="next">
            <Say>{messages.next(next.name, money(next.cents), dayAndMonth(next.date))}</Say>
            {next.payment?.last && ` ${messages.lastPayment}`}
          </p>
        )}

        {!loading && <Updated />}
      </div>

      {sheet === "add" && <AddSheet onClose={close} />}
    </main>
  )
}

/** Income that is still expected, late or higher than planned, and plans that are too high (EC-05 to 07, 09). */
function IncomeNotes({ summary, money }: { summary: MonthSummary; money: (cents: number) => string }) {
  const { setData } = useApp()
  const { month } = summary
  const leaveOut = (id: string, name: string) =>
    setData(
      (data) => ({
        ...data,
        incomes: data.incomes.map((i) => (i.id === id ? { ...i, leftOut: [...(i.leftOut ?? []), month] } : i)),
      }),
      messages.incomeLeftOut(name),
    )
  const notes = summary.expectedIncome.length + summary.higherIncome.length + (summary.plansTooHigh ? 1 : 0)
  if (!notes) return null
  return (
    <div className="notes">
      {summary.plansTooHigh && <p>{messages.plansTooHigh}</p>}
      {summary.expectedIncome.map((income) =>
        income.late ? (
          <div className="note" key={income.id}>
            <p>
              {income.name}: <Say>{messages.incomeLate(money(income.cents))}</Say>
            </p>
            <Button onClick={() => leaveOut(income.id, income.name)}>Leave it out</Button>
          </div>
        ) : (
          <p key={income.id}>
            <Say>{messages.incomeExpected(money(income.cents), income.name)}</Say>
          </p>
        ),
      )}
      {summary.higherIncome.map((income) => (
        <p key={income.name}>
          <Say>{messages.incomeHigher(money(income.cents), income.name)}</Say>
        </p>
      ))}
    </div>
  )
}

function Calculation({
  id,
  hidden,
  summary,
  money,
}: {
  id: string
  hidden: boolean
  summary: MonthSummary
  money: (cents: number) => string
}) {
  const lines: [string, number][] = [
    ["Income", summary.income],
    ["Fixed costs", -summary.fixed],
    ["Installments", -summary.installments],
    ["Goals", -summary.goals],
    ["Spent so far", -summary.everyday],
  ]
  return (
    <dl className="calculation" id={id} hidden={hidden}>
      {lines.map(([label, cents]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <Say>{money(cents)}</Say>
          </dd>
        </div>
      ))}
      <div className="total">
        <dt>{summary.state === "over" ? "Over" : "Left"}</dt>
        <dd>
          <Say>{money(Math.abs(summary.left))}</Say>
        </dd>
      </div>
    </dl>
  )
}

function Latest({
  data,
  loading,
  latest,
  spentNothing,
  onAdd,
}: {
  data: AppData
  loading: boolean
  latest: ReturnType<typeof latestSpending>
  spentNothing: boolean
  onAdd: () => void
}) {
  const id = useId()
  return (
    <section className="group" aria-labelledby={id}>
      <div className="group-top">
        <h2 id={id}>Latest spending</h2>
        {!loading && <AddButton onClick={onAdd} />}
      </div>
      {loading ? (
        <LoadingRows count={LATEST} />
      ) : (
        <>
          {spentNothing && <p className="empty-line">{messages.noExpenses}</p>}
          {latest.length > 0 && (
            <>
              <ul>
                {latest.map((expense) => (
                  <ExpenseRow key={expense.id} expense={expense} data={data} />
                ))}
              </ul>
              <ButtonLink look="text" to="/spending">
                See all
              </ButtonLink>
            </>
          )}
        </>
      )}
    </section>
  )
}

export const AddButton = ({ onClick }: { onClick: () => void }) => (
  <Button look="main" className="button-beside" onClick={onClick}>
    <Plus className="icon" aria-hidden="true" />
    Add expense
  </Button>
)

function Updated() {
  const { data, refreshing, refresh } = useApp()
  // The oldest one that still answers. Accounts that don't have their own notice.
  const times = data.accounts.filter((a) => a.type === "current" && a.status === "connected").map((a) => a.updatedAt)
  const minutes = minutesBetween(times.sort()[0] ?? now(), now())
  return (
    <div className="updated">
      <p role="status">{minutes < 1 ? messages.updatedNow : messages.updatedMinutes(minutes)}</p>
      <Button look="text" busy={refreshing} onClick={refresh}>
        {!refreshing && <RefreshCw className="icon" aria-hidden="true" />}
        {refreshing ? messages.updating : "Refresh"}
      </Button>
    </div>
  )
}
