import { ChevronDown, ChevronRight, Eye, EyeOff, Plus, RefreshCw, Settings } from "lucide-react"
import { useId, type CSSProperties } from "react"
import { today } from "../config/demo"
import { MainNumber, Say } from "../components/amounts"
import { Button, IconButton, Placeholder } from "../components/controls"
import { BankNotice, SlowNotice } from "../components/notices"
import { messages } from "../content/messages"
import { headline, levelLeft, monthSummary, perDayText, unpaidCommitments } from "../logic/budget"
import { dayAndMonth, monthName, monthOf } from "../logic/dates"
import { format, formatBoth } from "../logic/money"
import type { AppData, Expense } from "../logic/types"
import { waitingToCheck, type Preview, type VersionId } from "../state/preview"
import { Level } from "./visuals"

const LATEST = 5

export function Home({ app, version }: { app: Preview; version: VersionId }) {
  const { state, dispatch, loading, later } = app
  const { data } = state
  const id = useId()
  const main = data.mainCurrency
  const money = (cents: number) => format(cents, main)

  const month = monthOf(today())
  const summary = monthSummary(data, today())
  const top = headline(summary, main)
  const perDay = perDayText(summary, main)
  const level = loading ? null : levelLeft(summary)
  const hasIncome = summary.state !== "noIncome"
  const toCheck = waitingToCheck(data).length
  const next = unpaidCommitments(data, month)[0]
  const latest = data.expenses
    .filter((e) => e.kind === "everyday" || e.kind === "refund")
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.date.localeCompare(a.e.date) || b.i - a.i)
    .slice(0, LATEST)
    .map(({ e }) => e)

  const lines: [string, string][] = [
    ["Income", money(summary.income)],
    ["Fixed costs", money(-summary.fixed)],
    ["Installments", money(-summary.installments)],
    ["Set aside for goals", money(-summary.goals)],
    ["Everyday spending so far", money(-summary.everyday)],
  ]

  return (
    <div className="screen home" aria-busy={loading}>
      <header className="top">
        <h1>{monthName(month)}</h1>
        <IconButton
          icon={state.hidden ? EyeOff : Eye}
          label={state.hidden ? "Show amounts" : "Hide amounts"}
          onClick={() => dispatch({ type: "toggleHidden" })}
        />
        <IconButton icon={Settings} label="Settings" onClick={later} />
      </header>

      <section
        className="hero"
        data-state={summary.state}
        data-loading={loading}
        style={{ "--level": level ?? 0 } as CSSProperties}
        aria-label={`${monthName(month)} in one number`}
      >
        <div className="hero-words">
          {loading ? (
            <>
              <span className="spoken">{messages.loading}</span>
              <Placeholder size="number" />
              <Placeholder size="line" />
            </>
          ) : (
            <>
              <p className="hero-number">
                <MainNumber
                  cents={summary.state === "over" ? -summary.left : hasIncome ? summary.left : summary.spent}
                  currency={main}
                />
              </p>
              <p className="hero-label">{top.label}</p>
              {perDay && (
                <p className="hero-note">
                  <Say>{perDay}</Say>
                </p>
              )}
            </>
          )}
        </div>
        {level !== null && <Level version={version} level={level} />}
      </section>

      <div className="below">
        <BankNotice app={app} />
        <SlowNotice app={app} />

        {!hasIncome && !loading && (
          <div className="empty">
            <p>{messages.noIncome}</p>
            <Button onClick={later}>Add income</Button>
          </div>
        )}

        <div className="actions">
          <Button look="main" disabled={loading} onClick={() => dispatch({ type: "openNew", from: version })}>
            <Plus className="icon" aria-hidden="true" />
            Add expense
          </Button>
          {hasIncome && !loading && (
            <Button
              look="text"
              aria-expanded={state.calculationOpen}
              aria-controls={`${id}-calculation`}
              onClick={() => dispatch({ type: "toggleCalculation" })}
            >
              {summary.state === "over" ? messages.seeWhatChanged : "How we got this"}
              <ChevronDown className="icon turns" aria-hidden="true" />
            </Button>
          )}
        </div>

        {hasIncome && !loading && (
          <dl className="group calculation" id={`${id}-calculation`} hidden={!state.calculationOpen}>
            {lines.map(([label, amount]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <Say>{amount}</Say>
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
        )}

        {toCheck > 0 && !loading && (
          <button type="button" className="group check" onClick={() => dispatch({ type: "openCheck", from: version })}>
            <span>{messages.toCheck(toCheck)}</span>
            <ChevronRight className="icon" aria-hidden="true" />
          </button>
        )}

        <section className="group latest" aria-labelledby={`${id}-latest`}>
          <h2 id={`${id}-latest`}>Latest spending</h2>
          {loading ? (
            <ul>
              {Array.from({ length: LATEST }, (_, i) => (
                <li className="row" key={i}>
                  <Placeholder size="line" />
                  <Placeholder size="short" />
                </li>
              ))}
            </ul>
          ) : latest.length ? (
            <>
              <ul>
                {latest.map((e) => (
                  <ExpenseRow key={e.id} expense={e} data={data} />
                ))}
              </ul>
              <Button look="text" onClick={later}>
                See all
              </Button>
            </>
          ) : (
            <p className="empty-line">{messages.noExpenses}</p>
          )}
        </section>

        {next && !loading && (
          <p className="group next">
            <Say>{messages.next(next.name, money(next.cents), dayAndMonth(next.date))}</Say>
            {next.payment?.last && ` ${messages.lastPayment}`}
          </p>
        )}

        {!loading && (
          <div className="updated">
            <p>{state.refreshed ? messages.updatedNow : messages.updatedMinutes(4)}</p>
            <Button look="text" disabled={state.refreshing} onClick={() => dispatch({ type: "refresh" })}>
              <RefreshCw className="icon" aria-hidden="true" />
              {state.refreshing ? messages.updating : "Refresh"}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function ExpenseRow({ expense, data }: { expense: Expense; data: AppData }) {
  const category = data.categories.find((c) => c.id === expense.categoryId)?.name
  const detail = expense.checked ? (expense.note ?? category ?? messages.notSorted) : messages.toCheckShort
  const amount = formatBoth(expense.paid, data.mainCurrency, expense.rate)
  return (
    <li className="row">
      <span className="row-words">
        <span className="row-name">{expense.merchantAlias ?? expense.merchant}</span>
        <span className="row-detail">{detail}</span>
      </span>
      <span className="row-amount">
        <Say>{expense.kind === "refund" ? `+${amount}` : amount}</Say>
      </span>
    </li>
  )
}
