import { ArrowLeftRight, Pencil, Trash2 } from "lucide-react"
import { useNavigate, useParams } from "react-router"
import { MainNumber, Say } from "../components/amounts"
import { Button, ButtonLink } from "../components/controls"
import { ProgressLine } from "../components/levels"
import { AppNotices } from "../components/notices"
import { BackButton } from "../components/pages"
import { useSheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { capStatus, movedInto, removeCap, spentByCategory, spentText, usualIn } from "../logic/budget"
import { monthOf } from "../logic/dates"
import { divideDown, format } from "../logic/money"
import { useApp } from "../state/store"
import { LoadingDetail } from "./ExpenseDetail"
import { LimitSheet } from "./LimitSheets"
import { NotFound } from "./NotFound"
import { useTitle } from "./Shell"

export function LimitDetail() {
  const { categoryId = "" } = useParams()
  const app = useApp()
  const { data } = app
  const navigate = useNavigate()
  const { sheet, open, close } = useSheet<"limit" | "move">()
  const month = monthOf(today())
  const category = data.categories.find((c) => c.id === categoryId)
  const cap = capStatus(data, categoryId, month)
  useTitle(category?.name ?? "Limits")
  if (app.loading) return <LoadingDetail back="/budget" />
  if (!category) return <NotFound />

  const main = data.mainCurrency
  const money = (cents: number) => format(cents, main)
  const moved = movedInto(data, categoryId, month)
  const usual = usualIn(data, categoryId, today())
  const facts: [string, string][] = cap
    ? [
        ["Limit", money(cap.cap)],
        ...(moved ? [["Moved", `${moved > 0 ? "+" : ""}${money(moved)} this month`] as [string, string]] : []),
        // More money back than spent says so (EC-11).
        ["Spent", spentText(spentByCategory(data, month).get(categoryId) ?? 0, main)],
        ...(usual ? [["Usually", `${money(usual)} a month`] as [string, string]] : []),
      ]
    : []
  const remove = () => {
    void navigate("/budget", { replace: true })
    app.setData((now) => removeCap(now, categoryId, month), messages.capRemoved(category.name))
  }

  return (
    <main className="screen detail">
      <header className="top top-back">
        <BackButton to="/budget" />
        <h1 tabIndex={-1}>{category.name}</h1>
      </header>
      {cap ? (
        <>
          <section className="hero" data-state={cap.state === "over" ? "over" : undefined} aria-label="Limit">
            <p className="hero-number">
              <MainNumber cents={Math.abs(cap.left)} currency={main} />
            </p>
            <p className="hero-label">{cap.left < 0 ? "over its limit" : messages.leftLabel}</p>
            <ProgressLine done={cap.cap > 0 ? divideDown(cap.spent * 100, cap.cap) : 100} look={cap.state} />
          </section>
          <div className="below">
            <AppNotices />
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
            <div className="choices">
              {cap.left < 0 && (
                <Button look="main" onClick={() => open("move", { about: categoryId })}>
                  <ArrowLeftRight className="icon" aria-hidden="true" />
                  Move from another category
                </Button>
              )}
              <Button onClick={() => open("limit")}>
                <Pencil className="icon" aria-hidden="true" />
                Change limit
              </Button>
              <ButtonLink to={`/spending?category=${categoryId}`}>See its expenses</ButtonLink>
            </div>
            <div className="actions">
              <Button look="text" onClick={remove}>
                <Trash2 className="icon" aria-hidden="true" />
                Delete limit
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="below">
          <p>{messages.capRemoved(category.name)}</p>
          <div className="actions">
            <Button look="main" onClick={() => open("limit")}>
              Add a limit
            </Button>
          </div>
        </div>
      )}
      {sheet === "limit" && <LimitSheet categoryId={categoryId} onClose={close} />}
    </main>
  )
}
