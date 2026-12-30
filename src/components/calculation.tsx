import type { MonthSummary } from "../logic/budget"
import { format } from "../logic/money"
import type { Currency } from "../logic/types"
import { Say } from "./amounts"

/** From income to what's left, line by line. The same on Home and in Budget, so both always agree. */
export function Calculation({ id, hidden, summary, currency }: { id?: string; hidden?: boolean; summary: MonthSummary; currency: Currency }) {
  const lines: [string, number][] = [
    ["Income", summary.income],
    ["Fixed costs", -summary.fixed],
    ["Installments", -summary.installments],
    ["Goals", -summary.goals],
    ...(summary.freed ? [["From a deleted goal", summary.freed] as [string, number]] : []),
    ["Spent so far", -summary.everyday],
  ]
  return (
    <dl className="calculation" id={id} hidden={hidden}>
      {lines.map(([label, cents]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <Say>{format(cents, currency)}</Say>
          </dd>
        </div>
      ))}
      <div className="total">
        <dt>{summary.state === "over" ? "Over" : "Left"}</dt>
        <dd>
          <Say>{format(Math.abs(summary.left), currency)}</Say>
        </dd>
      </div>
    </dl>
  )
}
