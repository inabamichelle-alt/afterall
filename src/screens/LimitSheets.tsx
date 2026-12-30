import { useRef, useState } from "react"
import { Say } from "../components/amounts"
import { CreateCategory } from "../components/categoryEditing"
import { Button } from "../components/controls"
import { AmountField, SelectField } from "../components/fields"
import { focusFirstProblem, SheetEnd, submit, usePlanForm } from "../components/forms"
import { Sheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { amountText, readAmount } from "../logic/amountInput"
import { capStatus, capsWithRoom, capWarning, moveCap, setCap, usualIn, type CapStatus } from "../logic/budget"
import { isActiveIn, monthOf } from "../logic/dates"
import { format } from "../logic/money"
import type { AppData } from "../logic/types"
import { useApp } from "../state/store"

const categoryName = (data: AppData, id: string) => data.categories.find((c) => c.id === id)?.name ?? ""

/** What is typed, without what moved here this month. */
const setAmount = (data: AppData, categoryId: string) =>
  data.caps.find((cap) => cap.categoryId === categoryId && isActiveIn(cap, monthOf(today())))?.amount

/** UC-26: a category and an amount, with usual spending as a guide. Null adds a new one. */
export function LimitSheet({ categoryId, onClose }: { categoryId: string | null; onClose: () => void }) {
  const month = monthOf(today())
  const { data: atStart } = useApp()
  const [before] = useState(() => {
    const amount = categoryId ? setAmount(atStart, categoryId) : undefined
    return amount ? amountText(amount.cents) : ""
  })
  const [category, setCategory] = useState(categoryId ?? "")
  const [typed, setTyped] = useState(before)
  const [checked, setChecked] = useState({ category: false, amount: false })
  const form = useRef<HTMLFormElement>(null)
  const changed = category !== (categoryId ?? "") || typed !== before
  const { app, save, leave, failed, question } = usePlanForm(onClose, changed)
  const { data } = app
  const { mainCurrency: currency } = data

  const amount = readAmount(typed)
  const usual = category ? usualIn(data, category, today()) : null
  const warning = category && amount.cents !== null ? capWarning(data, category, { cents: amount.cents, currency }, month) : null
  // Only categories without a limit can get a new one.
  const free = data.categories.filter((c) => c.id === category || !capStatus(data, c.id, month))

  const done = () => {
    setChecked({ category: true, amount: true })
    if (!category || amount.cents === null) return requestAnimationFrame(() => focusFirstProblem(form.current))
    if (!changed) return leave()
    const money = { cents: amount.cents, currency }
    save(
      (now) => setCap(now, category, money, month),
      (now) => messages.capSaved(categoryName(now, category), format(money.cents, currency)),
    )
  }

  return (
    <Sheet title={categoryId ? "Change limit" : "Add a limit"} onClose={onClose}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        {categoryId ? (
          <p className="sheet-shop sheet-line">{categoryName(data, categoryId)}</p>
        ) : (
          <div>
            <SelectField
              label="Category"
              value={category}
              problem={checked.category && !category ? messages.chooseCategory : null}
              onChange={(event) => setCategory(event.target.value)}
              options={[{ value: "", label: "Choose one" }, ...free.map((c) => ({ value: c.id, label: c.name }))]}
            />
            <CreateCategory
              data={data}
              onCreate={app.addCategory}
              onChoose={(id) => free.some((c) => c.id === id) || !capStatus(data, id, month) ? setCategory(id) : undefined}
            />
          </div>
        )}
        <AmountField
          label="The most to spend each month"
          value={typed}
          problem={checked.amount ? amount.problem : null}
          onBlur={() => typed && setChecked({ ...checked, amount: true })}
          onChange={(event) => setTyped(event.target.value)}
        />
        <div role="status" className={category ? "sheet-line guide" : "spoken"}>
          {category && (
            <p>
              <Say>{usual ? messages.usualInCategory(format(usual, currency)) : messages.noUsual}</Say>
            </p>
          )}
          {warning && (
            <p>
              <Say>{warning}</Say>
            </p>
          )}
        </div>
        <SheetEnd failed={failed} label="Save limit" />
      </form>
      {question}
    </Sheet>
  )
}

/** UC-28: moves money from another limit, for this month only. Both new values are shown before saving. */
export function MoveSheet({ categoryId, onClose, onRaise }: { categoryId: string; onClose: () => void; onRaise: () => void }) {
  const month = monthOf(today())
  const { data } = useApp()
  // As they were when it opened: they change while the sheet is closing.
  const [target] = useState(() => capStatus(data, categoryId, month))
  const [room] = useState<CapStatus[]>(() => capsWithRoom(data, categoryId, month))
  const [name] = useState(() => categoryName(data, categoryId))
  const missing = Math.max(0, -(target?.left ?? 0))
  // The one with the most to give comes first.
  const [first] = useState(() => [...room].sort((a, b) => b.left - a.left)[0])
  const [start] = useState(() => (first && missing > 0 ? amountText(Math.min(missing, first.left)) : ""))
  const [from, setFrom] = useState(first?.categoryId ?? "")
  const [typed, setTyped] = useState(start)
  const [checked, setChecked] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const changed = typed !== start || from !== (first?.categoryId ?? "")
  const { save, failed, question } = usePlanForm(onClose, changed)
  const money = (cents: number) => format(cents, data.mainCurrency)

  if (!target || !first) {
    return (
      <Sheet title="Move from another category" onClose={onClose}>
        <p className="sheet-line">{messages.noRoom}</p>
        <div className="sheet-end sheet-gap">
          {target && (
            <Button look="main" onClick={onRaise}>
              Raise the limit
            </Button>
          )}
          <Button look="text" onClick={onClose}>
            Leave it
          </Button>
        </div>
      </Sheet>
    )
  }

  const source = room.find((cap) => cap.categoryId === from) ?? first
  const sourceName = categoryName(data, source.categoryId)
  const amount = readAmount(typed)
  const problem = amount.problem ?? (amount.cents > source.left ? messages.moveTooMuch(money(source.left), sourceName) : null)
  const done = () => {
    setChecked(true)
    if (problem || amount.cents === null) return requestAnimationFrame(() => focusFirstProblem(form.current))
    const { cents } = amount
    save(
      (now) => moveCap(now, source.categoryId, categoryId, cents, month) ?? now,
      () => messages.capMoved(money(cents), sourceName, name),
    )
  }

  return (
    <Sheet title="Move from another category" onClose={onClose}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        <p className="sheet-line">
          <Say>{`${name}: ${target.left < 0 ? messages.over(money(-target.left)) : messages.nothingLeft}`}</Say>
          <br />
          {messages.moveThisMonth}
        </p>
        <SelectField
          label="Move from"
          value={source.categoryId}
          onChange={(event) => setFrom(event.target.value)}
          options={room.map((cap) => ({ value: cap.categoryId, label: categoryName(data, cap.categoryId) }))}
        />
        <AmountField
          label="Amount"
          value={typed}
          problem={checked ? problem : null}
          onBlur={() => typed && setChecked(true)}
          onChange={(event) => setTyped(event.target.value)}
        />
        {!problem && amount.cents !== null && (
          <dl className="calculation" aria-label="The new limits">
            {[
              { name: sourceName, cap: source.cap - amount.cents, left: source.left - amount.cents },
              { name, cap: target.cap + amount.cents, left: target.left + amount.cents },
            ].map((after) => (
              <div key={after.name}>
                <dt>{after.name}</dt>
                <dd>
                  <Say>
                    {`${money(after.cap)}, ${after.left < 0 ? messages.over(money(-after.left)) : after.left === 0 ? "nothing left" : messages.left(money(after.left))}`}
                  </Say>
                </dd>
              </div>
            ))}
          </dl>
        )}
        <SheetEnd failed={failed} label="Move it" />
      </form>
      {question}
    </Sheet>
  )
}
