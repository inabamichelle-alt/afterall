import { useRef, useState } from "react"
import { Button } from "../components/controls"
import { AmountField, SelectField, TextField } from "../components/fields"
import { currencies, focusFirstProblem, SheetEnd, submit, usePlanForm } from "../components/forms"
import { Sheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { amountText, readAmount } from "../logic/amountInput"
import { addMonths, monthName, monthNear, monthOf } from "../logic/dates"
import { happenedThisMonth, removeFixedCost, removeIncome, saveFixedCost, saveIncome } from "../logic/plans"
import type { Currency, FixedCost, Income } from "../logic/types"
import { useApp } from "../state/store"

export type PlanKind = "cost" | "income"

const words = {
  cost: { add: "Add a fixed cost", change: "Change fixed cost", name: "What is it?", placeholder: "Such as Rent", day: "Paid on day", remove: "Remove fixed cost", stop: "Stop counting it" },
  income: { add: "Add income", change: "Change income", name: "Who pays you?", placeholder: "Such as Studio Belmar", day: "Arrives on day", remove: "Remove income", stop: "Stop counting it" },
}

/** A fixed cost or an income: the same form (UC-36). Null adds a new one. */
export function PlanSheet({ kind, plan: opened, onClose }: { kind: PlanKind; plan: FixedCost | Income | null; onClose: () => void }) {
  const [plan] = useState(opened)
  const { data: atStart } = useApp()
  const thisMonth = monthOf(today())
  const nextMonth = addMonths(thisMonth, 1)
  // What was paid or arrived this month stays as it was.
  const [fixed] = useState(() => !!plan && happenedThisMonth(atStart, plan.id, today()))
  const [start] = useState(() => ({
    name: plan?.name ?? "",
    amount: plan ? amountText(plan.amount.cents) : "",
    currency: plan?.amount.currency ?? atStart.mainCurrency,
    day: String(plan?.day ?? 1),
    from: fixed || (plan && plan.from > thisMonth) ? "next" : "now",
  }))
  const [typed, setTyped] = useState(start)
  const [removing, setRemoving] = useState(false)
  const [checked, setChecked] = useState({ name: false, amount: false })
  const form = useRef<HTMLFormElement>(null)
  const changed = JSON.stringify({ ...typed, from: "" }) !== JSON.stringify({ ...start, from: "" })
  const { save, leave, failed, question } = usePlanForm(onClose, changed)
  const text = words[kind]
  const field = (name: keyof typeof start) => ({
    value: typed[name],
    onChange: (event: { target: { value: string } }) => setTyped({ ...typed, [name]: event.target.value }),
  })

  const amount = readAmount(typed.amount)
  const name = typed.name.trim()
  const month = typed.from === "now" ? thisMonth : nextMonth

  const done = () => {
    setChecked({ name: true, amount: true })
    if (!name || amount.cents === null) return requestAnimationFrame(() => focusFirstProblem(form.current))
    if (plan && !changed) return leave()
    const input = { name, amount: { cents: amount.cents, currency: typed.currency as Currency }, day: Number(typed.day) }
    const apply = kind === "cost" ? saveFixedCost : saveIncome
    save((now) => apply(now, plan?.id ?? null, input, month), () => (plan ? messages.changesSaved : messages.planAdded(name)))
  }
  const remove = () => {
    if (!plan) return
    const apply = kind === "cost" ? removeFixedCost : removeIncome
    save((now) => apply(now, plan.id, month), () => messages.planRemovedFrom(plan.name, monthName(month)))
  }

  const when = fixed ? (
    <p className="sheet-line">{(kind === "cost" ? messages.paidAlready : messages.arrivedAlready)(plan?.name ?? "", monthNear(nextMonth, today()))}</p>
  ) : (
    <SelectField
      label="From when?"
      {...field("from")}
      options={[
        { value: "now", label: `From this month, ${monthName(thisMonth)}` },
        { value: "next", label: `From next month, ${monthName(nextMonth)}` },
      ]}
    />
  )

  if (removing && plan) {
    return (
      <Sheet title={text.remove} onClose={onClose}>
        <form onSubmit={submit(remove)} noValidate>
          <p className="sheet-shop sheet-line">{plan.name}</p>
          {when}
          <SheetEnd failed={failed} label={text.stop}>
            <Button look="text" onClick={() => setRemoving(false)}>
              Keep it
            </Button>
          </SheetEnd>
        </form>
        {question}
      </Sheet>
    )
  }

  return (
    <Sheet title={plan ? text.change : text.add} onClose={onClose}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        <TextField
          label={text.name}
          placeholder={text.placeholder}
          {...field("name")}
          problem={checked.name && !name ? messages.nameMissing : null}
          onBlur={() => typed.name && setChecked({ ...checked, name: true })}
        />
        <div className="filter-row">
          <AmountField
            label="Amount each month"
            {...field("amount")}
            problem={checked.amount ? amount.problem : null}
            onBlur={() => typed.amount && setChecked({ ...checked, amount: true })}
          />
          <SelectField label="Currency" {...field("currency")} options={currencies} />
        </div>
        <SelectField
          label={text.day}
          {...field("day")}
          options={Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: i === 30 ? "31, or the last day" : String(i + 1) }))}
        />
        {when}
        <SheetEnd failed={failed} label="Save">
          {plan && (
            <Button look="text" onClick={() => setRemoving(true)}>
              {text.remove}
            </Button>
          )}
        </SheetEnd>
      </form>
      {question}
    </Sheet>
  )
}
