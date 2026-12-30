import { Fragment, useId, useState } from "react"
import { Link } from "react-router"
import { MainNumber, Say } from "../components/amounts"
import { Button, ButtonLink, EmptyState, LoadingRows, Placeholder } from "../components/controls"
import { AppNotices, InfoNotice } from "../components/notices"
import { MonthKey, MonthRow } from "../components/rows"
import { useSheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { comingMonths, commitments, nextPayments, stillToPay } from "../logic/budget"
import { dayAndMonth, monthName, monthNear } from "../logic/dates"
import { hasStarted, latePayments, leftToPay } from "../logic/installments"
import { divideDown, format, formatBoth } from "../logic/money"
import type { Installment } from "../logic/types"
import { useApp } from "../state/store"
import { installmentLine } from "./InstallmentDetail"
import { PlanSheet } from "./PlanSheets"
import { useTitle } from "./Shell"

const PREVIEW = 5
const MONTHS = 9

export function ComingUp() {
  const { data, loading } = useApp()
  useTitle("Coming up")
  const id = useId()
  const [all, setAll] = useState(false)
  const { sheet, open: openSheet, close } = useSheet<"income" | "cost">()
  const main = data.mainCurrency
  const money = (cents: number) => format(cents, main)

  const unpaid = data.installments.filter((i) => leftToPay(i).cents > 0)
  const open = unpaid.filter((i) => hasStarted(i, today()))
  const planned = unpaid.filter((i) => !hasStarted(i, today()))
  const late = open.filter((i) => latePayments(i, today()).length > 0)
  const isPlanned = (id: string) => planned.some((i) => i.id === id)
  const payments = nextPayments(data, today())
  const shown = all ? payments : payments.slice(0, PREVIEW)
  const months = comingMonths(data, today(), MONTHS).map((m) => ({
    ...m,
    name: monthNear(m.month, today()),
    share: m.before > 0 && m.income > 0 ? divideDown(m.before * 100, m.income) : 0,
    committed: m.fixed + m.installments + m.goals,
    ending: commitments(data, m.month)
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
              <MainNumber cents={stillToPay(data, today())} currency={main} />
            </p>
            <p className="hero-label">{messages.stillToPay}</p>
          </>
        ) : (
          <p className="empty-line">{messages.noInstallments}</p>
        )}
        {!loading && (
          <div className="hero-action">
            <ButtonLink look="main" to="/coming-up/try">
              Try a purchase
            </ButtonLink>
          </div>
        )}
      </section>

      <div className="below">
        <AppNotices />

        {!loading &&
          late.map((installment) => (
            <InfoNotice key={installment.id}>
              <p>{messages.installmentLate(installment.name)}</p>
            </InfoNotice>
          ))}

        {open.length > 0 && !loading && (
          <ul aria-label="Installments, one by one">
            {open.map((installment) => (
              <InstallmentRow key={installment.id} installment={installment} />
            ))}
          </ul>
        )}

        {planned.length > 0 && !loading && (
          <section className="group" aria-labelledby={`${id}-planned`}>
            <h2 id={`${id}-planned`}>{messages.plannedShort}</h2>
            <ul>
              {planned.map((installment) => (
                <InstallmentRow key={installment.id} installment={installment} />
              ))}
            </ul>
          </section>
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
                    note={messages.committed(money(m.committed))}
                    share={m.share}
                    ending={m.ending}
                  />
                ))}
              </ol>
            </>
          ) : (
            <EmptyState text={messages.noIncome}>
              <Button onClick={() => openSheet("income")}>Add income</Button>
            </EmptyState>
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
                        {isPlanned(payment.id)
                          ? `\u00a0· ${messages.plannedShort}`
                          : payment.payment && `\u00a0· ${messages.payment(payment.payment.number, payment.payment.of)}`}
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
              {data.fixedCosts.length > 0 && (
                <ButtonLink look="text" to="/settings/fixed-costs">
                  Edit fixed costs
                </ButtonLink>
              )}
            </>
          ) : (
            <EmptyState text={messages.noFixedCosts}>
              <Button onClick={() => openSheet("cost")}>Add a fixed cost</Button>
            </EmptyState>
          )}
        </section>
      </div>
      {sheet === "income" && <PlanSheet kind="income" plan={null} onClose={close} />}
      {sheet === "cost" && <PlanSheet kind="cost" plan={null} onClose={close} />}
    </main>
  )
}

function InstallmentRow({ installment }: { installment: Installment }) {
  const { data } = useApp()
  return (
    <li>
      <Link className="row row-link" to={`/coming-up/installment/${installment.id}`}>
        <span className="row-words">
          <span className="row-name">{installment.name}</span>
          <span className="row-detail">
            {installmentLine(installment).map((words, i) => (
              <Fragment key={words}>
                {i > 0 && " "}
                <span className="phrase">{words}</span>
              </Fragment>
            ))}
          </span>
        </span>
        <span className="row-amount">
          <Say>{formatBoth(leftToPay(installment), data.mainCurrency, data.rate)}</Say>
        </span>
      </Link>
    </li>
  )
}
