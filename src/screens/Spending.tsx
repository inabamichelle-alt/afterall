import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { Say } from "../components/amounts"
import { Button, EmptyState, LoadingRows } from "../components/controls"
import { SearchField, SelectField } from "../components/fields"
import { AppNotices } from "../components/notices"
import { ExpenseRow } from "../components/rows"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { spentText } from "../logic/budget"
import { allSpending, emptyText, findSpending, groupByDay, type Filters } from "../logic/spending"
import { useApp } from "../state/store"
import { useTitle } from "./Shell"

const read = (params: URLSearchParams): Filters => ({
  search: params.get("search") ?? "",
  category: params.get("category") ?? "",
  account: params.get("account") ?? "",
  toCheck: params.get("check") === "1",
})

const write = ({ search, category, account, toCheck }: Filters) =>
  new URLSearchParams(
    Object.entries({ search, category, account, check: toCheck ? "1" : "" }).filter(([, value]) => value),
  )

/**
 * Search and filters are also in the address, so they are still there after opening an expense.
 * The fields don't wait for the address: that would lose letters while typing.
 */
function useFilters() {
  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useState(() => read(params))
  const address = write(read(params)).toString()
  const written = useRef(address)
  useEffect(() => {
    // Only when the address changed for another reason, such as the Spending tab.
    if (address === written.current) return
    written.current = address
    setFilters(read(new URLSearchParams(address)))
  }, [address])
  const set = (changes: Partial<Filters>) => {
    const next = { ...filters, ...changes }
    setFilters(next)
    const wanted = write(next)
    written.current = wanted.toString()
    setParams(wanted, { replace: true })
  }
  return { filters, set }
}

export function Spending() {
  const { data, loading } = useApp()
  useTitle("Spending")
  const { filters, set } = useFilters()
  const nothing = !allSpending(data).length
  const found = findSpending(data, filters)
  const months = groupByDay(found, data, today())
  const filtering = !!(filters.category || filters.account || filters.toCheck)
  const waiting = data.expenses.filter((e) => !e.checked).length
  const clearFilters = () => set({ category: "", account: "", toCheck: false })

  return (
    <main className="screen spending" aria-busy={loading}>
      <header className="top">
        <h1 tabIndex={-1}>Spending</h1>
      </header>

      <div className="below">
        <AppNotices />

        {!loading && nothing ? (
          <EmptyState text={messages.noSpending} />
        ) : (
          <div className="filters">
            <SearchField
              label="Search"
              placeholder="Shop, note, category or amount"
              value={filters.search}
              disabled={loading}
              onSearch={(search) => set({ search })}
            />
            <div className="filter-row">
              <SelectField
                label="Category"
                value={filters.category}
                disabled={loading}
                data-active={!!filters.category || undefined}
                onChange={(event) => set({ category: event.target.value })}
                options={[
                  { value: "", label: "All categories" },
                  ...data.categories.map((c) => ({ value: c.id, label: c.name })),
                  { value: "none", label: messages.notSorted },
                ]}
              />
              <SelectField
                label="Account"
                value={filters.account}
                disabled={loading}
                data-active={!!filters.account || undefined}
                onChange={(event) => set({ account: event.target.value })}
                options={[{ value: "", label: "All accounts" }, ...data.accounts.map((a) => ({ value: a.id, label: a.name }))]}
              />
            </div>
            <div className="filter-row">
              <label className="chip">
                <input
                  type="checkbox"
                  checked={filters.toCheck}
                  disabled={loading}
                  onChange={(event) => set({ toCheck: event.target.checked })}
                />
                <span className="chip-name">
                  {messages.toCheckShort} ({waiting})
                </span>
              </label>
              {filtering && (
                <Button look="text" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
            <p role="status" className={(filtering || filters.search) && found.length ? "found" : "spoken"}>
              {(filtering || filters.search) && messages.found(found.length)}
            </p>
          </div>
        )}

        {loading ? (
          <>
            <span className="spoken">{messages.loading}</span>
            <LoadingRows count={6} />
          </>
        ) : (
          !nothing &&
          !found.length && (
            <EmptyState text={emptyText(data, filters)}>
              {filters.search && <Button onClick={() => set({ search: "" })}>Clear search</Button>}
              {filtering && !filters.search && <Button onClick={clearFilters}>Clear filters</Button>}
            </EmptyState>
          )
        )}

        {!loading &&
          months.map((month) => (
            <section className="group" key={month.month} aria-labelledby={`month-${month.month}`}>
              <h2 id={`month-${month.month}`}>{month.name}</h2>
              {month.days.map((day) => (
                <section className="day" key={day.date} aria-labelledby={`day-${day.date}`}>
                  <div className="day-top">
                    <h3 id={`day-${day.date}`}>{day.label}</h3>
                    <p>
                      <span className="spoken">Total </span>
                      <Say>{spentText(day.total, data.mainCurrency)}</Say>
                    </p>
                  </div>
                  <ul>
                    {day.expenses.map((expense) => (
                      <ExpenseRow key={expense.id} expense={expense} data={data} />
                    ))}
                  </ul>
                </section>
              ))}
            </section>
          ))}
      </div>
    </main>
  )
}
