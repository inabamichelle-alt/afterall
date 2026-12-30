import { useLayoutEffect, useRef, useState, type MouseEvent } from "react"
import { ButtonLink, EmptyState, LoadingRows } from "../components/controls"
import { AppNotices } from "../components/notices"
import { BackButton } from "../components/pages"
import { messages } from "../content/messages"
import { useApp } from "../state/store"
import { useTitle } from "./Shell"
import { SortForm } from "./Sorting"

/** The next expense is there at once, so the second tap of a double tap must not land on it. */
const TOO_SOON_MS = 400

/** Checks every waiting expense, one at a time (UC-11). Leaving at any moment keeps what is done. */
export function Review() {
  const { data, loading } = useApp()
  useTitle(messages.toCheckShort)
  // The list as it was at the start, newest first, so "2 of 3" keeps counting.
  const [ids] = useState(() =>
    data.expenses
      .filter((e) => !e.checked)
      .reverse()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((e) => e.id),
  )
  const [place, setPlace] = useState(0)
  const waiting = (id: string | undefined) => data.expenses.find((e) => e.id === id && !e.checked)
  // The expense stays while its form closes, and one that was checked elsewhere is passed over.
  const next = ids.findIndex((id, i) => i >= place && waiting(id))
  const expense = next < 0 ? undefined : waiting(ids[next])
  // Back and forth between those that still wait, without answering this one first.
  const before = ids.findLastIndex((id, i) => i < next && waiting(id))
  const after = ids.findIndex((id, i) => i > next && waiting(id))
  const left = data.expenses.filter((e) => !e.checked).length

  const title = useRef<HTMLHeadingElement>(null)
  const shown = useRef(expense?.id)
  const since = useRef(0)
  useLayoutEffect(() => {
    since.current = performance.now()
  }, [expense?.id])
  const ignoreTooSoon = (event: MouseEvent) => {
    if (performance.now() - since.current >= TOO_SOON_MS) return
    event.preventDefault()
    event.stopPropagation()
  }
  useLayoutEffect(() => {
    if (shown.current === expense?.id) return
    shown.current = expense?.id
    title.current?.closest(".scroller")?.scrollTo(0, 0)
    title.current?.focus({ preventScroll: true })
  }, [expense?.id])

  return (
    <main className="screen review" aria-busy={loading}>
      <header className="top top-back">
        <BackButton />
        <h1 ref={title} tabIndex={-1}>
          {messages.toCheckShort}
          {!loading && expense && <span className="count"> {messages.position(next + 1, ids.length)}</span>}
        </h1>
      </header>
      <div className="below">
        <AppNotices />
        {loading ? (
          <>
            <span className="spoken">{messages.loading}</span>
            <LoadingRows count={3} />
          </>
        ) : expense ? (
          <div onClickCapture={ignoreTooSoon}>
            <SortForm
              key={expense.id}
              onPage
              expense={expense}
              onDone={() => setPlace(next + 1)}
              onPrevious={before < 0 ? undefined : () => setPlace(before)}
              onNext={after < 0 ? undefined : () => setPlace(after)}
            />
          </div>
        ) : (
          <EmptyState text={left ? messages.checkedForNow(messages.toCheck(left)) : messages.allSorted}>
            <ButtonLink look="main" to="/">
              Go to Home
            </ButtonLink>
          </EmptyState>
        )}
      </div>
    </main>
  )
}
