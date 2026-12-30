import { Banknote, CalendarX2, Undo2, Wallet } from "lucide-react"
import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { MainNumber, Say } from "../components/amounts"
import { Button } from "../components/controls"
import { AppNotices, InfoNotice } from "../components/notices"
import { Sheet, useSheet } from "../components/sheets"
import { SheetEnd, submit } from "../components/forms"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { comingMonth, monthSummary } from "../logic/budget"
import { addMonths, dayAndMonth, monthAndYear, monthName, monthNear, monthOf, yearOf } from "../logic/dates"
import {
  backToOnePayment, canRemovePlan, costOf, endMonth, hasStarted, latePayments, leftToPay, payOff, payOffId, purchaseOf, removePlan, schedule,
} from "../logic/installments"
import { centsIn, format, formatBoth, sum } from "../logic/money"
import type { AppData, Installment } from "../logic/types"
import { useApp } from "../state/store"
import { BackButton } from "../components/pages"
import { LoadingDetail } from "./ExpenseDetail"
import { useForm, whereTheyStand } from "./ExpenseSheets"
import { NotFound } from "./NotFound"
import { useTitle } from "./Shell"

export function InstallmentDetail() {
  const { id } = useParams()
  const { data, loading } = useApp()
  // Shown until the next screen is there, once it has been removed.
  const [leaving, setLeaving] = useState<Installment | null>(null)
  const installment = data.installments.find((i) => i.id === id) ?? (leaving?.id === id ? leaving : null)
  if (loading) return <LoadingDetail />
  return installment ? <Detail key={installment.id} installment={installment} onLeave={setLeaving} /> : <NotFound />
}

/** "12 January", with the year when it isn't this one. */
const near = (date: string) => (yearOf(date) === yearOf(today()) ? dayAndMonth(date) : `${dayAndMonth(date)} ${yearOf(date)}`)

/** Where an installment stands, in one line. The same in the list and on its own page. */
export function installmentLine(installment: Installment): string[] {
  const { payments, firstDate } = installment
  const next = schedule(installment).find((p) => !p.paid)
  if (!hasStarted(installment, today())) return [messages.plannedFrom(payments, monthNear(monthOf(firstDate), today()))]
  if (!next) return []
  if (payments === 1) return [messages.onePaymentOn(near(next.date))]
  return [`${messages.payment(next.number, next.of)} is next.`, messages.ends(monthNear(endMonth(installment), today()))]
}

function Detail({ installment, onLeave }: { installment: Installment; onLeave: (installment: Installment) => void }) {
  const app = useApp()
  const { data } = app
  const navigate = useNavigate()
  const { sheet, open, close } = useSheet<"payOff">()
  const { id, name } = installment
  useTitle(name)

  const main = data.mainCurrency
  const toPay = leftToPay(installment)
  const { currency } = toPay
  const money = (cents: number) => format(cents, currency)
  const payments = schedule(installment)
  const late = latePayments(installment, today())
  const { total, extra } = costOf(installment)
  const started = hasStarted(installment, today())
  const final = installment.paidOff && data.expenses.find((e) => e.id === installment.paidOff?.expenseId)
  const paid = sum(payments.filter((p) => p.paid).map((p) => p.amount.cents)) + (final?.paid.cents ?? 0)
  const purchase = purchaseOf(data, installment)
  const facts: [string, string][] = [
    ["Total", money(total.cents)],
    ...(extra.cents > 0 ? [["Extra", messages.extraCost(money(extra.cents))] as [string, string]] : []),
    ...(installment.refunded ? [["Money back", money(installment.refunded.cents)] as [string, string]] : []),
    ...(paid > 0 ? [["Paid so far", money(paid)] as [string, string]] : []),
    [toPay.cents > 0 ? "Ends" : "Ended", monthAndYear(endMonth(installment))],
  ]

  const remove = () => {
    onLeave(installment)
    app.changeOrSay(
      {
        id,
        label: messages.planRemoved(name),
        apply: (now) => removePlan(now, id),
        say: () => ({ text: messages.planRemoved(name) }),
        onlyFromMessage: true,
      },
      () => void navigate("/coming-up", { replace: true }),
    )
  }
  const oneAgain = () => {
    onLeave(installment)
    app.changeOrSay(
      {
        id: purchase?.id ?? id,
        label: messages.oneAgain(name),
        apply: (now) => backToOnePayment(now, id),
        say: (now) => {
          const after = whereTheyStand(now, purchase?.id ?? "")
          return { ...after, text: `${messages.oneAgain(name)} ${after.text}` }
        },
      },
      () => void navigate("/coming-up", { replace: true }),
    )
  }

  return (
    <main className="screen detail">
      <header className="top top-back">
        <BackButton to="/coming-up" />
        <h1 tabIndex={-1}>{name}</h1>
      </header>

      <section className="hero" aria-label="Still to pay">
        <p className="hero-number">
          <MainNumber cents={toPay.cents} currency={currency} />
        </p>
        <p className="hero-label">{messages.stillToPayShort}</p>
        {currency !== main && toPay.cents > 0 && (
          <p className="hero-note">
            <Say>{format(centsIn(toPay, main, data.rate), main)}</Say>
          </p>
        )}
        {toPay.cents > 0 && (
          <p className="hero-note">
            {!started && `${messages.plannedShort}. `}
            {installmentLine(installment).join(" ")}
          </p>
        )}
      </section>

      <div className="below">
        <AppNotices />
        {late.length > 0 && (
          <InfoNotice>
            <p>{messages.installmentLate(name)}</p>
          </InfoNotice>
        )}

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

        {(started && toPay.cents > 0) || purchase || canRemovePlan(installment) ? (
          <div className="choices">
            {started && toPay.cents > 0 && (
              <Button onClick={() => open("payOff")}>
                <Banknote className="icon" aria-hidden="true" />
                Pay off early
              </Button>
            )}
            {purchase && (
              <Button onClick={oneAgain}>
                <Wallet className="icon" aria-hidden="true" />
                Back to one payment
              </Button>
            )}
            {canRemovePlan(installment) && (
              <Button onClick={remove}>
                <CalendarX2 className="icon" aria-hidden="true" />
                Remove from Coming up
              </Button>
            )}
          </div>
        ) : null}

        <section className="group" aria-labelledby="payments">
          <h2 id="payments">Payments</h2>
          <ol>
            {payments.map((payment) => (
              <li className="row" key={payment.number}>
                <span className="row-words">
                  <span className="row-name">{messages.payment(payment.number, payment.of)}</span>
                  <span className="row-detail">
                    {/* A planned purchase knows its month, not its day. */}
                    {started ? near(payment.date) : monthNear(monthOf(payment.date), today())}
                    {payment.paid ? `\u00a0· ${messages.paidShort}` : late.includes(payment) ? `\u00a0· ${messages.lateShort}` : ""}
                  </span>
                </span>
                <span className="row-amount">
                  <Say>{formatBoth(payment.amount, main, data.rate)}</Say>
                </span>
              </li>
            ))}
            {final && (
              <li className="row">
                <span className="row-words">
                  <span className="row-name">{messages.paidOffLabel}</span>
                  <span className="row-detail">{near(final.date)}</span>
                </span>
                <span className="row-amount">
                  <Say>{formatBoth(final.paid, main, final.rate)}</Say>
                </span>
              </li>
            )}
          </ol>
        </section>

        {app.lastChange?.id === id && (
          <div className="actions">
            <Button look="text" onClick={() => app.undo("detail")}>
              <Undo2 className="icon" aria-hidden="true" />
              Undo last change
            </Button>
          </div>
        )}
      </div>

      {sheet === "payOff" && <PayOffSheet installment={installment} onClose={close} />}
    </main>
  )
}

/** What paying it all now does to this month and the next ones (UC-25). */
function PayOffSheet({ installment, onClose }: { installment: Installment; onClose: () => void }) {
  const { id, name } = installment
  const { app, save, failed } = useForm({ id, onClose }, false)
  const { data } = app
  const main = data.mainCurrency
  // Kept: once it is saved, there is nothing left to pay while the sheet is closing.
  const toPay = leftToPay(installment)
  const apply = (now: AppData) => payOff(now, id, today())
  const now = monthSummary(data, today())
  const after = monthSummary(apply(data), today())
  const next = addMonths(monthOf(today()), 1)
  const freed = comingMonth(apply(data), next, today()).before - comingMonth(data, next, today()).before
  const lines: [string, string][] = [
    [messages.toPayNow, formatBoth(toPay, main, data.rate)],
    ...(now.state === "noIncome"
      ? []
      : ([
          [messages.leftNow(monthName(now.month)), format(now.left, main)],
          after.left < 0
            ? [messages.overAfter, format(-after.left, main)]
            : [messages.leftAfter, format(after.left, main)],
        ] as [string, string][])),
  ]
  const done = () =>
    save(messages.paidOff(name), apply, (latest) => {
      const words = whereTheyStand(latest, payOffId(id))
      return { ...words, text: `${messages.paidOff(name)} ${words.text}` }
    })

  return (
    <Sheet title="Pay off early" onClose={onClose}>
      <form onSubmit={submit(done)} noValidate>
        <p className="sheet-line">{messages.payOffHow}</p>
        <dl className="calculation">
          {lines.map(([label, value], i) => (
            <div key={label} className={i > 0 && i === lines.length - 1 ? "total" : undefined}>
              <dt>{label}</dt>
              <dd>
                <Say>{value}</Say>
              </dd>
            </div>
          ))}
        </dl>
        {freed > 0 && (
          <p className="sheet-line">
            <Say>{messages.freeFrom(format(freed, main), monthNear(next, today()))}</Say>
          </p>
        )}
        <SheetEnd failed={failed} label="Mark as paid off" />
      </form>
    </Sheet>
  )
}
