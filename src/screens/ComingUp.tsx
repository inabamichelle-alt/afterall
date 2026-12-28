import { useId, useState, type CSSProperties } from "react"
import { today } from "../config/demo"
import { MainNumber, Say } from "../components/amounts"
import { Button, Placeholder } from "../components/controls"
import { BankNotice, SlowNotice } from "../components/notices"
import { messages } from "../content/messages"
import { comingMonths, commitments, nextPayments, stillToPay } from "../logic/budget"
import { dayAndMonth, monthName, monthNear } from "../logic/dates"
import { endMonth, leftToPay, schedule } from "../logic/installments"
import { format, formatBoth } from "../logic/money"
import type { Preview, VersionId } from "../state/preview"
import { FallingLine } from "./visuals"

const PREVIEW = 5
const MONTHS = 9

export function ComingUp({ app, version }: { app: Preview; version: VersionId }) {
  const { state, loading, later } = app
  const { data } = state
  const id = useId()
  const [all, setAll] = useState(false)
  const main = data.mainCurrency
  const money = (cents: number) => format(cents, main)

  const open = data.installments.filter((i) => i.state === "active" && leftToPay(i).cents > 0)
  const payments = nextPayments(data, today())
  const shown = all ? payments : payments.slice(0, PREVIEW)
  const hasIncome = data.incomes.length > 0
  const months = comingMonths(data, today(), MONTHS).map((m) => ({
    ...m,
    name: monthNear(m.month, today()),
    committed: m.fixed + m.installments + m.goals,
    ending: commitments(data, m.month, { planned: true })
      .filter((c) => c.payment?.last)
      .map((c) => c.name),
  }))
  const most = Math.max(...months.map((m) => m.before), 1)

  return (
    <div className="screen coming-up" aria-busy={loading}>
      <header className="top">
        <h1>Coming up</h1>
      </header>

      <section className="hero plain" aria-label="Installments">
        <div className="hero-words">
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
        </div>
      </section>

      <div className="actions">
        <Button look="main" disabled={loading} onClick={later}>
          Try a purchase
        </Button>
      </div>

      <BankNotice app={app} />
      <SlowNotice app={app} />

      {open.length > 0 && !loading && (
        <ul className="group installments" aria-label="Installments, one by one">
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

      {hasIncome && !loading && version === "a" && (
        <FallingLine label={(cents) => messages.committed(money(cents))} points={months.map((m) => ({ month: m.name, committed: m.committed }))} />
      )}

      <div className="below">
        <section className="group months" aria-labelledby={`${id}-months`}>
          <h2 id={`${id}-months`}>{messages.leftBefore}</h2>
          {loading ? (
            <ul>
              {Array.from({ length: PREVIEW }, (_, i) => (
                <li className="row" key={i}>
                  <Placeholder size="short" />
                  <Placeholder size="short" />
                </li>
              ))}
            </ul>
          ) : hasIncome ? (
            <ol>
              {months.map((m) => (
                <li className="month" key={m.month}>
                  <span className="month-name">{m.name}</span>
                  <span className="month-amount">
                    {version === "c" && (
                      <span
                        className="month-bar"
                        aria-hidden="true"
                        style={{ "--share": Math.max(0, m.before) / most } as CSSProperties}
                      />
                    )}
                    <span className="month-left">
                      <Say>{money(m.before)}</Say>
                    </span>
                  </span>
                  <span className="month-committed">
                    <Say>{messages.committed(money(m.committed))}</Say>
                  </span>
                  {m.ending.length > 0 && (
                    <span className="month-ending">{messages.lastPaymentOf(m.ending.join(", "))}</span>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <div className="empty">
              <p>{messages.noIncome}</p>
              <Button onClick={later}>Add income</Button>
            </div>
          )}
        </section>

        <section className="group payments" aria-labelledby={`${id}-payments`}>
          <h2 id={`${id}-payments`}>Next payments</h2>
          {loading ? (
            <ul>
              {Array.from({ length: PREVIEW }, (_, i) => (
                <li className="row" key={i}>
                  <Placeholder size="line" />
                  <Placeholder size="short" />
                </li>
              ))}
            </ul>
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
            <div className="empty">
              <p>{messages.noFixedCosts}</p>
              <Button onClick={later}>Add a fixed cost</Button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
