import { useId, useRef, useState } from "react"
import { useNavigate } from "react-router"
import { Say } from "../components/amounts"
import { LoadingRows, Placeholder } from "../components/controls"
import { AmountField, SelectField, TextField } from "../components/fields"
import { AppNotices } from "../components/notices"
import { MonthKey, MonthRow } from "../components/rows"
import { currencies, focusFirstProblem, SheetEnd, submit } from "../components/forms"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { readAmount } from "../logic/amountInput"
import { addMonths, monthNear, monthOf } from "../logic/dates"
import { newPlanId } from "../logic/installments"
import { divideDown, format, formatBoth } from "../logic/money"
import { addPlan, plannedInstallment, tryPurchase, type Try } from "../logic/tryPurchase"
import type { Currency, Money } from "../logic/types"
import { useApp } from "../state/store"
import { BackButton } from "../components/pages"
import { CostWords, EachField, PaymentsField, usePayments } from "./PaymentFields"
import { useTitle } from "./Shell"

const START_WITHIN_MONTHS = 12

/** Each coming month before and after a purchase, and one sentence. Never a verdict (UC-23). */
export function TryPurchase() {
  const app = useApp()
  const { data, loading } = app
  const navigate = useNavigate()
  const id = useId()
  useTitle("Try a purchase")
  const main = data.mainCurrency
  const nextMonth = addMonths(monthOf(today()), 1)
  const [typed, setTyped] = useState({ name: "", price: "", currency: main as string, month: nextMonth })
  const [priceChecked, setPriceChecked] = useState(false)
  const [failed, setFailed] = useState(false)
  const saved = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const field = (name: keyof typeof typed) => ({
    value: typed[name],
    onChange: (event: { target: { value: string } }) => setTyped({ ...typed, [name]: event.target.value }),
  })

  const read = readAmount(typed.price)
  const price: Money | null = read.cents === null ? null : { cents: read.cents, currency: typed.currency as Currency }
  const payments = usePayments(price)
  const purchase: Try | null =
    price && payments.ready && payments.count
      ? { price, payments: payments.count, firstMonth: typed.month, ...(payments.each ? { each: payments.each } : {}) }
      : null
  const result = purchase && tryPurchase(data, purchase, today())
  const hasIncome = data.incomes.length > 0

  const save = () => {
    setPriceChecked(true)
    payments.checkAll()
    if (!purchase) return requestAnimationFrame(() => focusFirstProblem(form.current))
    if (saved.current) return
    const name = typed.name.trim() || messages.plannedPurchase
    const planId = newPlanId(data)
    const done = app.change({
      id: planId,
      label: messages.isPlanned(name),
      apply: (now) => addPlan(now, plannedInstallment(planId, name, purchase)),
      say: () => ({ text: messages.isPlanned(name) }),
    })
    setFailed(!done)
    if (!done) return
    saved.current = true
    void navigate("/coming-up", { replace: true })
  }

  return (
    <main className="screen try" aria-busy={loading}>
      <header className="top top-back">
        <BackButton to="/coming-up" />
        <h1 tabIndex={-1}>Try a purchase</h1>
      </header>
      <div className="below">
        <AppNotices />
        {loading ? (
          <>
            <span className="spoken">{messages.loading}</span>
            <Placeholder size="line" />
            <LoadingRows count={5} />
          </>
        ) : (
          <>
            <form className="page-form" ref={form} onSubmit={submit(save)} noValidate>
              <TextField label="What is it? (optional)" {...field("name")} />
              <div className="filter-row">
                <AmountField
                  label="Price"
                  {...field("price")}
                  problem={priceChecked ? read.problem : null}
                  onBlur={() => typed.price && setPriceChecked(true)}
                />
                <SelectField label="Currency" {...field("currency")} options={currencies} />
              </div>
              <div className="filter-row">
                <PaymentsField payments={payments} />
                <SelectField
                  label="First payment"
                  {...field("month")}
                  options={Array.from({ length: START_WITHIN_MONTHS }, (_, i) => {
                    const month = addMonths(nextMonth, i)
                    return { value: month, label: monthNear(month, today()) }
                  })}
                />
              </div>
              <EachField payments={payments} />

              <div className="result" role="status">
                {result && purchase ? (
                  <>
                    {hasIncome && result.sentence && (
                      <p className="result-sentence">
                        <Say>{result.sentence}</Say>
                      </p>
                    )}
                    {purchase.price.currency !== main && (
                      <p>
                        <Say>{formatBoth(purchase.price, main, data.rate)}</Say>
                      </p>
                    )}
                    <CostWords price={purchase.price} count={purchase.payments} each={purchase.each} />
                  </>
                ) : (
                  // With both typed, the problem is written beside its field.
                  !(typed.price && payments.typed.payments) && <p className="empty-line">{messages.tryEmpty}</p>
                )}
              </div>
              <SheetEnd failed={failed} label="Save as planned" />
            </form>

            {result && (
              <section className="group" aria-labelledby={`${id}-months`}>
                <h2 id={`${id}-months`}>{messages.leftBefore}</h2>
                {hasIncome ? (
                  <>
                    <MonthKey />
                    <ol>
                      {result.months.map(({ month, income, before, after }) => (
                        <MonthRow
                          key={month}
                          name={monthNear(month, today())}
                          note={before === after ? messages.noChange : messages.before(format(before, main))}
                          left={format(after, main)}
                          share={after > 0 && income > 0 ? divideDown(after * 100, income) : 0}
                        />
                      ))}
                    </ol>
                  </>
                ) : (
                  <p className="empty-line">{messages.noIncome}</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  )
}
