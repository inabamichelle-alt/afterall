import { useId, useState } from "react"
import { MainNumber, Say } from "../components/amounts"
import { Button, EmptyState, LoadingRows, Placeholder } from "../components/controls"
import { AppNotices } from "../components/notices"
import { MonthKey, MonthRow } from "../components/rows"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { comingMonths, commitments, nextPayments, stillToPay } from "../logic/budget"
import { dayAndMonth, monthName, monthNear } from "../logic/dates"
import { endMonth, leftToPay, schedule } from "../logic/installments"
import { divideDown, format, formatBoth } from "../logic/money"
import { useApp } from "../state/store"
import { useTitle } from "./Shell"

// For reading only. Try a purchase, installment details and their changes come in Phase 5.

const PREVIEW = 5
const MONTHS = 9

export function ComingUp() {
  const { data, loading } = useApp()
  useTitle("Coming up")
  const id = useId()
  const [all, setAll] = useState(false)
  const main = data.mainCurrency
  const money = (cents: number) => format(cents, main)

  const open = data.installments.filter((i) => i.state === "active" && leftToPay(i).cents > 0)
  const payments = nextPayments(data, today())
  const shown = all ? payments : payments.slice(0, PREVIEW)
  const months = comingMonths(data, today(), MONTHS).map((m) => ({
    ...m,
    name: monthNear(m.month, today()),
    share: m.before > 0 && m.income > 0 ? divideDown(m.before * 100, m.income) : 0,
    committed: m.fixed + m.installments + m.goals,
    ending: commitments(data, m.month, { planned: true })
      .filter((c) => c.payment?.last)
      .map((c) => c.name),
  }))

  return (
    <main className="screen coming-up" aria-busy={loading}>
      <header className="top">
        <h1 tabIndex={-1}>Coming up</h1>
      </header>

      <section className="hero" aria-label="Installments">
        {loading ? (
          <>
            <span className="spoken">{messages.loading}</span>
            <Placeholder size="number" />
            <Placeholder size="line" />
          </>
        ) : open.length ? (
          <>
            <p className="hero-number">
              <MainNumber cents={stillToPay(data)} currency={main} />
            </p>
            <p className="hero-label">{messages.stillToPay}</p>
          </>
        ) : (
          <p className="empty-line">{messages.noInstallments}</p>
        )}
      </section>

      <div className="below">
        <AppNotices />

        {open.length > 0 && !loading && (
          <ul aria-label="Installments, one by one">
            {open.map((installment) => {
              const next = schedule(installment).find((p) => !p.paid)
              return (
                <li className="row" key={installment.id}>
                  <span className="row-words">
                    <span className="row-name">{installment.name}</span>
                    <span className="row-detail">
                      {next && <span className="phrase">{messages.payment(next.number, next.of)} is next.</span>}{" "}
                      <span className="phrase">{messages.ends(monthNear(endMonth(installment), today()))}</span>
                    </span>
                  </span>
                  <span className="row-amount">
                    <Say>{formatBoth(leftToPay(installment), main, data.rate)}</Say>
                  </span>
                </li>
              )
            })}
          </ul>
        )}

        <section className="group" aria-labelledby={`${id}-months`}>
          <h2 id={`${id}-months`}>{messages.leftBefore}</h2>
          {loading ? (
            <LoadingRows count={PREVIEW} />
          ) : data.incomes.length ? (
            <>
              <MonthKey />
              <ol>
                {months.map((m) => (
                  <MonthRow
                    key={m.month}
                    name={m.name}
                    left={money(m.before)}
                    committed={money(m.committed)}
                    share={m.share}
                    ending={m.ending}
                  />
                ))}
              </ol>
            </>
          ) : (
            <EmptyState text={messages.noIncome} />
          )}
        </section>

        <section className="group" aria-labelledby={`${id}-payments`}>
          <h2 id={`${id}-payments`}>Next payments</h2>
          {loading ? (
            <LoadingRows count={PREVIEW} />
          ) : payments.length ? (
            <>
              <ul>
                {shown.map((payment) => (
                  <li className="row" key={`${payment.id}-${payment.date}`}>
                    <span className="row-words">
                      <span className="row-name">{payment.name}</span>
                      <span className="row-detail">
                        {dayAndMonth(payment.date)}
                        {payment.payment && ` · ${messages.payment(payment.payment.number, payment.payment.of)}`}
                      </span>
                    </span>
                    <span className="row-amount">
                      <Say>{formatBoth(payment.planned, main, data.rate)}</Say>
                    </span>
                  </li>
                ))}
              </ul>
              {payments.length > PREVIEW && (
                <Button look="text" aria-expanded={all} onClick={() => setAll(!all)}>
                  {all ? "Show fewer" : `See all until the end of ${monthName(months[0]?.month ?? "")}`}
                </Button>
              )}
            </>
          ) : (
            <EmptyState text={messages.noFixedCosts} />
          )}
        </section>
      </div>
    </main>
  )
}
