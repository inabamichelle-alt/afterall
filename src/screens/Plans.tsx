import { Plus } from "lucide-react"
import { Button, EmptyState } from "../components/controls"
import { MenuRow, SubPage } from "../components/pages"
import { useSheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { monthName, monthNear } from "../logic/dates"
import { formatBoth } from "../logic/money"
import { listed, type Listed } from "../logic/plans"
import type { FixedCost, Income } from "../logic/types"
import { useApp } from "../state/store"
import { PlanSheet, type PlanKind } from "./PlanSheets"
import { useTitle } from "./Shell"

const pages = {
  cost: { title: "Fixed costs", add: "Add a fixed cost", empty: messages.noFixedCosts },
  income: { title: "Income", add: "Add income", empty: messages.noIncome },
}

/** Fixed costs or income: one line each, and a way to add one. */
function Plans({ kind }: { kind: PlanKind }) {
  const { data } = useApp()
  const { title, add, empty } = pages[kind]
  useTitle(title)
  const { sheet, about, open, close } = useSheet<"plan">()
  const plans: Listed<FixedCost | Income>[] = kind === "cost" ? listed(data.fixedCosts, today()) : listed(data.incomes, today())
  const amount = (plan: FixedCost | Income) => formatBoth(plan.amount, data.mainCurrency, data.rate)
  const detail = ({ item, now }: Listed<FixedCost | Income>) => {
    const when = messages.dayOfMonth(item.day)
    if (now) return `${amount(item)} · ${messages.changesFrom(monthNear(item.from, today()), amount(now))}`
    if (item.until) return `${amount(item)} · ${messages.until(monthName(item.until))}`
    if (item.from > today().slice(0, 7)) return `${amount(item)} · ${messages.from(monthNear(item.from, today()))}`
    return `${amount(item)} · ${when}`
  }
  const addButton = (
    <Button className="add-button" onClick={() => open("plan")}>
      <Plus className="icon" aria-hidden="true" />
      {add}
    </Button>
  )
  return (
    <SubPage title={title} back="/settings">
      {plans.length ? (
        <div>
          <ul>
            {plans.map((plan) => (
              <MenuRow key={plan.item.id} name={plan.item.name} detail={detail(plan)} onClick={() => open("plan", { about: plan.item.id })} />
            ))}
          </ul>
          {addButton}
        </div>
      ) : (
        <EmptyState text={empty}>{addButton}</EmptyState>
      )}
      {sheet === "plan" && <PlanSheet key={about ?? "new"} kind={kind} plan={plans.find((p) => p.item.id === about)?.item ?? null} onClose={close} />}
    </SubPage>
  )
}

export const FixedCosts = () => <Plans kind="cost" />
export const IncomePage = () => <Plans kind="income" />
