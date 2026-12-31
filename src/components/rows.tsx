import { Link } from "react-router"
import { messages } from "../content/messages"
import { nameOf } from "../logic/changes"
import { formatBoth } from "../logic/money"
import { partIn, rowDetail } from "../logic/spending"
import type { AppData, Expense } from "../logic/types"
import { Say } from "./amounts"
import { Swatch, TwoPartBar } from "./levels"

/**
 * With a category, a split shows its part in that category, so the list adds up to its total.
 * The time is only for a list that already says the day.
 */
export function ExpenseRow({
  expense,
  data,
  category = "",
  showTime = false,
}: {
  expense: Expense
  data: AppData
  category?: string
  showTime?: boolean
}) {
  const whole = formatBoth(expense.paid, data.mainCurrency, expense.rate)
  const part = partIn(expense, category)
  const amount = part ? formatBoth(part, data.mainCurrency, expense.rate) : whole
  return (
    <li>
      <Link className="row row-link" to={`/spending/${expense.id}`} data-out={!expense.inBudget || undefined}>
        <span className="row-words">
          <span className="row-name">{nameOf(expense)}</span>
          <span className="row-detail">
            {showTime && expense.time && `${expense.time} · `}
            {part && <Say>{`${messages.partOf(whole)} · `}</Say>}
            {rowDetail(expense, data.categories)}
          </span>
        </span>
        <span className="row-amount">
          <Say>{expense.kind === "refund" ? `+${amount}` : amount}</Say>
        </span>
      </Link>
    </li>
  )
}

/** One month: a two-part bar, with what's left before everyday spending at its end. */
export function MonthRow({
  name,
  left,
  note,
  share,
  ending = [],
}: {
  name: string
  left: string
  /** Beside the name: what's committed, or what was left before a purchase. */
  note: string
  /** How much of the income is left, 0 to 100. */
  share: number
  ending?: string[]
}) {
  return (
    <li className="month">
      <span className="month-name">{name}</span>
      <span className="month-committed">
        <Say>{note}</Say>
      </span>
      <span className="month-amount">
        <TwoPartBar left={share} />
        <span className="month-left">
          <Say>{left}</Say>
        </span>
      </span>
      {ending.length > 0 && <span className="month-ending">{messages.lastPaymentOf(ending.join(", "))}</span>}
    </li>
  )
}

/** What the two parts of the month bars mean. */
export const MonthKey = () => (
  <p className="key">
    <span>
      <Swatch part="used" /> Committed
    </span>
    <span>
      <Swatch part="left" /> Left
    </span>
  </p>
)
