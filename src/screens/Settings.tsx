import { Bell, Building2, CalendarDays, Coins, HandCoins, Lightbulb, Pencil, Plus, RotateCcw, Shapes, Trash2 } from "lucide-react"
import { useId, useState } from "react"
import { useNavigate } from "react-router"
import { Say } from "../components/amounts"
import { CategoryPicker } from "../components/categories"
import { CategoryEditSheet, CategoryList } from "../components/categoryEditing"
import { Button, EmptyState } from "../components/controls"
import { SelectField, Switch } from "../components/fields"
import { currencies, SheetEnd, submit, usePlanForm } from "../components/forms"
import { MenuRow, SubPage } from "../components/pages"
import { ConfirmDialog, Sheet, useSheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { connectedBanks } from "../logic/accounts"
import { changeMainCurrency } from "../logic/budget"
import { format } from "../logic/money"
import { listed } from "../logic/plans"
import { correctRule, moveShop, shopElsewhere } from "../logic/suggestions"
import type { Currency, LearnedRule, Notifications } from "../logic/types"
import { useApp } from "../state/store"
import { useTitle } from "./Shell"

const currencyName = (currency: Currency) => (currency === "EUR" ? "the euro" : "the US dollar")
const names = (list: { name: string }[], empty: string) => (list.length ? list.map((item) => item.name).join(", ") : empty)

export function Settings() {
  const app = useApp()
  const { data } = app
  useTitle("Settings")
  const id = useId()
  const navigate = useNavigate()
  const { sheet, open, close } = useSheet<"currency">()
  const [asking, setAsking] = useState(false)
  const on = Object.values(data.notifications).filter(Boolean).length

  return (
    <SubPage title="Settings" back="/account">
      <section className="group" aria-labelledby={`${id}-money`}>
        <h2 id={`${id}-money`}>Your money</h2>
        <ul>
          <MenuRow icon={Coins} name="Main currency" detail={data.mainCurrency === "EUR" ? "Euro (€)" : "US dollar ($)"} onClick={() => open("currency")} />
          <MenuRow icon={Building2} name="Accounts" detail={names(connectedBanks(data), "None connected")} to="/settings/accounts" />
          <MenuRow icon={HandCoins} name="Income" detail={names(listed(data.incomes, today()).map((p) => p.item), "None yet")} to="/settings/income" />
          <MenuRow icon={CalendarDays} name="Fixed costs" detail={names(listed(data.fixedCosts, today()).map((p) => p.item), "None yet")} to="/settings/fixed-costs" />
        </ul>
      </section>

      <section className="group" aria-labelledby={`${id}-categories`}>
        <h2 id={`${id}-categories`}>Your categories</h2>
        <ul>
          <MenuRow icon={Shapes} name="Categories" detail={names(data.categories, "None yet")} to="/settings/categories" />
          <MenuRow icon={Lightbulb} name="What Afterall has learned" detail={names(data.learned.map((r) => ({ name: r.merchant })), "Nothing yet")} to="/settings/learned" />
        </ul>
      </section>

      <section className="group" aria-labelledby={`${id}-app`}>
        <h2 id={`${id}-app`}>The app</h2>
        <ul>
          <MenuRow icon={Bell} name="Notifications" detail={`${on} of 4 on`} to="/settings/notifications" />
        </ul>
        <Switch label="Hide amounts" hint="Every amount shows as dots, on every screen." checked={app.hidden} onChange={app.toggleHidden} />
      </section>

      <section className="group" aria-labelledby={`${id}-demo`}>
        <h2 id={`${id}-demo`}>About this demo</h2>
        <p>{messages.aboutDemo}</p>
        {!app.separate && (
          <Button look="text" onClick={() => setAsking(true)}>
            <RotateCcw className="icon" aria-hidden="true" />
            Reset the demo
          </Button>
        )}
      </section>

      {sheet === "currency" && <CurrencySheet onClose={close} />}
      {asking && (
        <ConfirmDialog
          title={messages.resetDemo}
          action="Reset demo"
          keep="Keep it"
          onKeep={() => setAsking(false)}
          onAction={() => {
            setAsking(false)
            app.reset()
            void navigate("/", { replace: true })
          }}
        />
      )}
    </SubPage>
  )
}

/** UC-38 and EC-18: limits and goals convert, and the new values are shown before saving. */
function CurrencySheet({ onClose }: { onClose: () => void }) {
  const { data } = useApp()
  const [before] = useState(data)
  const [chosen, setChosen] = useState<string>(before.mainCurrency)
  const changed = chosen !== before.mainCurrency
  const { save, leave, failed, question } = usePlanForm(onClose, changed)
  const to = chosen as Currency
  const { preview } = changeMainCurrency(before, to)
  return (
    <Sheet title="Main currency" onClose={onClose}>
      <form
        onSubmit={submit(() => (changed ? save((now) => changeMainCurrency(now, to).data, () => messages.mainCurrencyIs(currencyName(to))) : leave()))}
        noValidate
      >
        <SelectField label="Currency" value={chosen} onChange={(event) => setChosen(event.target.value)} options={currencies} />
        <p className="sheet-line">{messages.currencyHow}</p>
        {changed && preview.length > 0 && (
          <dl className="calculation" aria-label="Limits and goals after the change">
            {preview.map((line) => (
              <div key={line.name}>
                <dt>{line.name}</dt>
                <dd>
                  <Say>{`${format(line.before.cents, line.before.currency)} becomes ${format(line.after.cents, line.after.currency)}`}</Say>
                </dd>
              </div>
            ))}
          </dl>
        )}
        <SheetEnd failed={failed} label="Save" />
      </form>
      {question}
    </Sheet>
  )
}

/** UC-37 */
export function Categories() {
  const { data } = useApp()
  useTitle("Categories")
  const { sheet, about, open, close } = useSheet<"category">()
  return (
    <SubPage title="Categories" back="/settings">
      <div>
        <CategoryList onOpen={(id) => open("category", { about: id })} />
        <Button className="add-button" onClick={() => open("category")}>
          <Plus className="icon" aria-hidden="true" />
          Create new category
        </Button>
      </div>
      {sheet === "category" && (
        <CategoryEditSheet key={about ?? "new"} category={data.categories.find((c) => c.id === about) ?? null} onClose={close} />
      )}
    </SubPage>
  )
}

/** UC-39: each rule can be corrected or removed. What was already sorted stays where it is, unless they say so. */
export function Learned() {
  const app = useApp()
  const { learned, categories } = app.data
  useTitle("What Afterall has learned")
  const { sheet, about, open, close } = useSheet<"rule">()
  const editing = sheet === "rule" ? learned.find((r) => r.merchant === about) : undefined
  return (
    <SubPage title="What Afterall has learned" back="/settings">
      {learned.length ? (
        <ul>
          {learned.map((rule) => (
            <li className="row" key={rule.merchant}>
              <span className="row-words">
                <span className="row-name">{rule.merchant}</span>
                <span className="row-detail">
                  {categories.find((c) => c.id === rule.categoryId)?.name ?? messages.notSorted} · {rule.byHand ? messages.learnedByHand : messages.learnedTimes(rule.times)}
                </span>
              </span>
              <span className="row-actions">
                <Button look="text" aria-label={`Edit ${rule.merchant}`} onClick={() => open("rule", { about: rule.merchant })}>
                  <Pencil className="icon" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  look="text"
                  aria-label={`Remove ${rule.merchant}`}
                  onClick={() =>
                    app.setData((now) => ({ ...now, learned: now.learned.filter((r) => r.merchant !== rule.merchant) }), messages.learnedRemoved(rule.merchant))
                  }
                >
                  <Trash2 className="icon" aria-hidden="true" />
                  Remove
                </Button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState text={messages.noLearned} />
      )}
      {editing && <RuleSheet key={editing.merchant} rule={editing} onClose={close} />}
    </SubPage>
  )
}

/** Another category for one shop, from now on. Then it asks once about the expenses that are already there. */
function RuleSheet({ rule, onClose }: { rule: LearnedRule; onClose: () => void }) {
  const [start] = useState(rule)
  const { merchant } = start
  const [chosen, setChosen] = useState<string | null>(start.categoryId)
  const { app, save, leave, failed, question } = usePlanForm(onClose, chosen !== start.categoryId)
  const done = () => {
    if (!chosen || chosen === start.categoryId) return leave()
    save(
      (now) => correctRule(now, merchant, chosen),
      (data) => {
        const category = data.categories.find((c) => c.id === chosen)?.name ?? ""
        const text = messages.learnedCorrected(merchant, category)
        const earlier = shopElsewhere(data, merchant, chosen).length
        if (!earlier) return text
        const changeThem = () => app.setData((now) => moveShop(now, merchant, chosen), messages.changedEarlier(earlier, category))
        return {
          text: `${text} ${messages.changeEarlier(earlier, merchant)}`,
          choices: [{ label: "Change them", onChoose: changeThem }, { label: "Only new ones" }],
        }
      },
    )
  }
  return (
    <Sheet title={`Edit ${merchant}`} onClose={onClose}>
      <form onSubmit={submit(done)} noValidate>
        <CategoryPicker data={app.data} first={start.categoryId} chosen={chosen} onChoose={setChosen} onCreate={app.addCategory} />
        <SheetEnd failed={failed} label="Save" />
      </form>
      {question}
    </Sheet>
  )
}

const switches: { name: keyof Notifications; label: string; hint: string }[] = [
  { name: "toCheck", label: "New expenses to check", hint: messages.notifyToCheck },
  { name: "limits", label: "Close to a limit, or over it", hint: messages.notifyLimits },
  { name: "goals", label: "Goal reached", hint: messages.notifyGoals },
  { name: "payments", label: "Payments in the next 3 days", hint: messages.notifyPayments },
]

/** UC-45. The switch itself says what changed, so there is no message. */
export function NotificationSettings() {
  const app = useApp()
  useTitle("Notifications")
  return (
    <SubPage title="Notifications" back="/settings">
      <p>{messages.notificationsHow}</p>
      <div className="switches">
        {switches.map(({ name, label, hint }) => (
          <Switch key={name} label={label} hint={hint} checked={app.data.notifications[name]} onChange={(on) => app.setNotification(name, on)} />
        ))}
      </div>
    </SubPage>
  )
}
