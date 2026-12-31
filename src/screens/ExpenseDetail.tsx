import { CalendarDays, CalendarPlus, ListChecks, Pencil, Split, Store, StickyNote, Tag, Trash2, Undo2 } from "lucide-react"
import { useNavigate, useParams } from "react-router"
import { MainNumber, Say } from "../components/amounts"
import { Button, ButtonLink, Placeholder } from "../components/controls"
import { Switch } from "../components/fields"
import { AppNotices } from "../components/notices"
import { BackButton } from "../components/pages"
import { useSheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { methodOf } from "../logic/accounts"
import { messageAfter } from "../logic/budget"
import { questionFor, removeExpense } from "../logic/bank"
import { canEdit, canLeaveOut, canRename, canSort, canSplit, nameOf, setInBudget } from "../logic/changes"
import { fullDate, withTime } from "../logic/dates"
import { canPayInInstallments } from "../logic/installments"
import { centsIn, format } from "../logic/money"
import { categoryText } from "../logic/spending"
import type { Account, Expense } from "../logic/types"
import { useApp } from "../state/store"
import { categoryAction, CategorySheet, EditSheet, methods, NameSheet, NoteSheet, SplitSheet } from "./ExpenseSheets"
import { InstallmentSheet } from "./PaymentFields"
import { ArrivalSheet } from "./Sorting"
import { useTitle } from "./Shell"

type SheetName = "installment" | "check" | "name" | "category" | "note" | "split" | "edit"

export function ExpenseDetail() {
  const { id } = useParams()
  const { data, loading } = useApp()
  const expense = data.expenses.find((e) => e.id === id && e.kind !== "income")
  if (loading) return <LoadingDetail />
  // A new one starts from scratch: no sheet or typed words stay behind.
  return expense ? <Detail key={expense.id} expense={expense} /> : <Removed />
}

const accountText = (account: Account | undefined) =>
  account ? `${account.name}${account.ending ? `, ending ${account.ending}` : ""}` : messages.otherAccount

function Detail({ expense }: { expense: Expense }) {
  const app = useApp()
  const { data } = app
  const navigate = useNavigate()
  const { sheet, open, close } = useSheet<SheetName>()
  const name = nameOf(expense)
  useTitle(name)

  // Such as a possible duplicate: it comes before the category.
  const asked = questionFor(data, expense) !== null
  const installment = data.installments.find((i) => i.id === expense.linkedTo)
  const { paid, rate } = expense
  const main = data.mainCurrency
  const other = paid.currency !== main
  const facts: [string, string][] = [
    ["Date", withTime(fullDate(expense.date, today()), expense.time)],
    ...(expense.source === "manual" && canSort(expense)
      ? [["Paid with", methods.find((m) => m.value === methodOf(expense, data))?.label ?? ""] as [string, string]]
      : []),
    // "Cash" is already there.
    ...(expense.source === "manual" && methodOf(expense, data) === "cash"
      ? []
      : [["Account", accountText(data.accounts.find((a) => a.id === expense.accountId))] as [string, string]]),
    ...(expense.splits?.length || !canSort(expense)
      ? []
      : [["Category", categoryText(expense, data.categories)] as [string, string]]),
    ...(expense.note ? [["Note", expense.note] as [string, string]] : []),
  ]
  const marks = [
    ...(expense.kind === "refund" ? [messages.refundShort] : []),
    ...(canSort(expense) ? [] : [categoryText(expense, data.categories)]),
    ...(expense.checked ? [] : [messages.toCheckShort]),
    ...(expense.inBudget || expense.offPayments ? [] : [messages.notInBudget]),
    ...(expense.source === "manual" ? [messages.byHand] : []),
  ]

  const count = (inBudget: boolean) =>
    app.changeOrSay({
      id: expense.id,
      label: inBudget ? messages.backIn : messages.leftOut,
      apply: (now) => setInBudget(now, expense.id, inBudget),
      say: (now) => {
        const after = messageAfter(now, { ...expense, inBudget }, today())
        return {
          text: `${inBudget ? messages.backIn : messages.leftOut} ${after.text}`,
          ...(after.action === "seeWhatChanged" ? { seeWhatChanged: true } : {}),
        }
      },
    })

  const remove = () =>
    app.changeOrSay(
      {
        id: expense.id,
        label: messages.deleted,
        apply: (now) => removeExpense(now, expense.id),
        say: () => ({ text: messages.deleted }),
        onlyFromMessage: true,
      },
      () => void navigate("/spending", { replace: true }),
    )

  return (
    <main className="screen detail">
      <header className="top top-back">
        <BackButton />
        <h1 tabIndex={-1}>{name}</h1>
      </header>

      <section className="hero" aria-label="Amount">
        <p className="hero-number">
          <MainNumber cents={paid.cents} currency={paid.currency} {...(expense.kind === "refund" ? { text: `+${format(paid.cents, paid.currency)}` } : {})} />
        </p>
        {other && (
          <>
            <p className="hero-label">
              <Say>{format(centsIn(paid, main, rate), main)}</Say>
            </p>
            <p className="hero-note">{messages.demoRate(format(centsIn({ cents: 100, currency: "EUR" }, "USD", rate), "USD"))}</p>
          </>
        )}
        {marks.length > 0 && <p className="hero-note">{marks.join(" · ")}</p>}
        {expense.status === "pending" && <p className="hero-note">{messages.pending}</p>}
      </section>

      <div className="below">
        <AppNotices />

        <dl className="facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          {expense.splits?.map((part) => (
            <div key={part.categoryId}>
              <dt>{data.categories.find((c) => c.id === part.categoryId)?.name ?? messages.notSorted}</dt>
              <dd>
                <Say>{format(part.cents, paid.currency)}</Say>
              </dd>
            </div>
          ))}
        </dl>

        <div className="choices">
          {asked && (
            <Button look="main" onClick={() => open("check")}>
              <ListChecks className="icon" aria-hidden="true" />
              Check expense
            </Button>
          )}
          {!asked && canSort(expense) && !expense.splits?.length && (
            <Button look={expense.checked ? "secondary" : "main"} onClick={() => open("category")}>
              <Tag className="icon" aria-hidden="true" />
              {categoryAction(expense)}
            </Button>
          )}
          <Button onClick={() => open("note")}>
            <StickyNote className="icon" aria-hidden="true" />
            {expense.note ? "Edit note" : "Add a note"}
          </Button>
          {canSplit(expense) && data.categories.length > 1 && (
            <Button onClick={() => open("split")}>
              <Split className="icon" aria-hidden="true" />
              {expense.splits?.length ? "Edit split" : "Split into categories"}
            </Button>
          )}
          {!asked && canPayInInstallments(expense, today()) && (
            <Button onClick={() => open("installment")}>
              <CalendarPlus className="icon" aria-hidden="true" />
              Mark as installment
            </Button>
          )}
          {installment && (
            <ButtonLink to={`/coming-up/installment/${installment.id}`}>
              <CalendarDays className="icon" aria-hidden="true" />
              See installment
            </ButtonLink>
          )}
          {canRename(expense) && (
            <Button onClick={() => open("name")}>
              <Store className="icon" aria-hidden="true" />
              Change name
            </Button>
          )}
          {canEdit(expense) && (
            <Button onClick={() => open("edit")}>
              <Pencil className="icon" aria-hidden="true" />
              Edit expense
            </Button>
          )}
        </div>

        {canLeaveOut(expense) ? (
          <Switch label="Count in my budget" hint={messages.countHelp} checked={expense.inBudget} onChange={count} />
        ) : (
          expense.kind !== "transfer" && !expense.offPayments && (
            <p className="quiet-line">
              <CalendarDays className="icon" aria-hidden="true" />
              {messages.planned}
            </p>
          )
        )}

        {expense.source === "bank" && <p className="empty-line">{messages.fromBank}</p>}

        {(app.lastChange?.id === expense.id || canEdit(expense)) && (
          <div className="actions">
            {app.lastChange?.id === expense.id && (
              <Button look="text" onClick={() => app.undo("detail")}>
                <Undo2 className="icon" aria-hidden="true" />
                Undo last change
              </Button>
            )}
            {canEdit(expense) && (
              <Button look="text" onClick={remove}>
                <Trash2 className="icon" aria-hidden="true" />
                Delete expense
              </Button>
            )}
          </div>
        )}
      </div>

      {sheet === "check" && <ArrivalSheet expense={expense} onClose={close} />}
      {sheet === "name" && canRename(expense) && <NameSheet expense={expense} onClose={close} />}
      {sheet === "category" && canSort(expense) && <CategorySheet expense={expense} onClose={close} />}
      {sheet === "installment" && <InstallmentSheet expense={expense} onClose={close} />}
      {sheet === "note" && <NoteSheet expense={expense} onClose={close} />}
      {sheet === "split" && canSplit(expense) && <SplitSheet expense={expense} onClose={close} />}
      {sheet === "edit" && canEdit(expense) && <EditSheet expense={expense} onClose={close} />}
    </main>
  )
}

/** ER-19: it was deleted, or the address is old. */
function Removed() {
  useTitle(messages.removed)
  return (
    <main className="screen">
      <header className="top">
        <h1 tabIndex={-1}>{messages.removed}</h1>
      </header>
      <div className="below">
        <div className="actions">
          <ButtonLink look="main" to="/spending" replace>
            See spending
          </ButtonLink>
        </div>
      </div>
    </main>
  )
}

export function LoadingDetail({ back }: { back?: string }) {
  useTitle(messages.loading)
  return (
    <main className="screen detail" aria-busy="true">
      <header className="top top-back">
        <BackButton {...(back ? { to: back } : {})} />
        <h1 tabIndex={-1}>{messages.loading}</h1>
      </header>
      <section className="hero">
        <Placeholder size="number" />
        <Placeholder size="line" />
      </section>
      <div className="below">
        <AppNotices />
        <Placeholder size="line" />
        <Placeholder size="line" />
      </div>
    </main>
  )
}
