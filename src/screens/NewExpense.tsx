import {
  Car, Check, ChevronDown, HeartPulse, House, ShoppingBag, ShoppingBasket, Tag, Ticket, Utensils, X,
  type LucideIcon,
} from "lucide-react"
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import { Say } from "../components/amounts"
import { Button, IconButton, Placeholder } from "../components/controls"
import { ErrorNotice } from "../components/notices"
import { messages } from "../content/messages"
import { categoryOf } from "../logic/budget"
import { dayAndMonth } from "../logic/dates"
import { centsIn, format } from "../logic/money"
import type { AppData, Category } from "../logic/types"
import type { Preview, VersionId } from "../state/preview"

const icons: Record<string, LucideIcon> = {
  "shopping-basket": ShoppingBasket,
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  ticket: Ticket,
  house: House,
  "heart-pulse": HeartPulse,
}

const OTHERS = 3

/** The categories used most often, first. */
function byUse(data: AppData): Category[] {
  const uses = (id: string) => data.expenses.filter((e) => categoryOf(e) === id).length
  return [...data.categories].sort((a, b) => uses(b.id) - uses(a.id))
}

const FOCUSABLE = "button:not(:disabled), input, [tabindex='0']"

export function NewExpense({ app, version, only }: { app: Preview; version: VersionId; only: boolean }) {
  const { state, dispatch, loading } = app
  const { draft, data } = state
  const id = useId()
  const sheet = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [all, setAll] = useState(false)
  const openedHere = draft?.from === version

  // Focus moves in, and back to where it was. Only in the version it was opened from.
  useEffect(() => {
    if (!openedHere) return
    const before = document.activeElement
    title.current?.focus({ preventScroll: true })
    return () => {
      if (before instanceof HTMLElement) requestAnimationFrame(() => before.focus({ preventScroll: true }))
    }
  }, [openedHere])

  if (!draft) return null
  const { expense } = draft
  const account = data.accounts.find((a) => a.id === expense.accountId)
  const main = data.mainCurrency
  const suggestedId = categoryOf(expense)
  const suggested = data.categories.find((c) => c.id === suggestedId)
  const others = byUse(data).filter((c) => c.id !== suggestedId)
  const visible = all
    ? [...(suggested ? [suggested] : []), ...others]
    : [...(suggested ? [suggested] : []), ...others.slice(0, OTHERS)]
  const changed = draft.categoryId !== suggestedId || !suggested
  const reason = suggested ? expense.suggestion?.reason : messages.noSuggestion

  const close = () => dispatch({ type: "closeSheet" })
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") return close()
    if (event.key !== "Tab") return
    const items = [...(sheet.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    const first = items[0]
    const last = items.at(-1)
    const active = document.activeElement
    if (event.shiftKey && (active === first || active === title.current)) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  return (
    <div className="sheet-layer">
      <div className="sheet-behind" onClick={close} />
      <div
        ref={sheet}
        className="sheet"
        role="dialog"
        aria-modal={only || undefined}
        aria-labelledby={`${id}-title`}
        onKeyDown={onKeyDown}
      >
        <div className="sheet-top">
          <h2 id={`${id}-title`} ref={title} tabIndex={-1}>
            New expense
          </h2>
          <IconButton icon={X} label="Close" onClick={close} />
        </div>

        {loading ? (
          <div className="sheet-facts" aria-busy="true">
            <span className="spoken">{messages.loading}</span>
            <Placeholder size="number" />
            <Placeholder size="line" />
            <Placeholder size="line" />
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              dispatch({ type: "save" })
            }}
          >
            <div className="sheet-facts">
              <p className="sheet-shop">{expense.merchantAlias ?? expense.merchant}</p>
              <p className="sheet-amount">
                <Say>{format(expense.paid.cents, expense.paid.currency)}</Say>
              </p>
              {expense.paid.currency !== main && (
                <p className="sheet-converted">
                  <Say>{format(centsIn(expense.paid, main, expense.rate), main)}</Say>
                </p>
              )}
              <p className="sheet-when">{dayAndMonth(expense.date)}</p>
              <p className="sheet-account">
                {account?.name}
                {account?.ending && `, ending ${account.ending}`}
              </p>
            </div>

            <fieldset className="categories" aria-describedby={`${id}-reason`}>
              <legend>Category</legend>
              <p id={`${id}-reason`} className="reason">
                {reason}
              </p>
              <div className="chips">
                {visible.map((category) => {
                  const Icon = icons[category.icon] ?? Tag
                  return (
                    <label className="chip" key={category.id}>
                      <input
                        type="radio"
                        name={`${id}-category`}
                        checked={draft.categoryId === category.id}
                        onChange={() => dispatch({ type: "choose", categoryId: category.id })}
                      />
                      <Icon className="icon" aria-hidden="true" />
                      <span className="chip-name">{category.name}</span>
                      <Check className="icon chip-check" aria-hidden="true" />
                    </label>
                  )
                })}
              </div>
              {!all && others.length > OTHERS && (
                <Button look="text" onClick={() => setAll(true)}>
                  All categories
                  <ChevronDown className="icon" aria-hidden="true" />
                </Button>
              )}
            </fieldset>

            <div className="field">
              <label htmlFor={`${id}-note`}>What was it? (optional)</label>
              <input
                id={`${id}-note`}
                type="text"
                autoComplete="off"
                value={draft.note}
                onChange={(event) => dispatch({ type: "note", note: event.target.value })}
              />
            </div>

            <div className="sheet-end">
              <div role="alert">
                {draft.problem && (
                  <ErrorNotice>
                    <p>{draft.problem === "saving" ? messages.notSaved : messages.chooseCategory}</p>
                  </ErrorNotice>
                )}
              </div>
              <Button look="main" type="submit">
                {draft.problem === "saving" ? "Try again" : changed ? "Save" : "Looks right"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
