import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { Say } from "../components/amounts"
import { Button, ButtonLink, EmptyState, LoadingRows } from "../components/controls"
import { SearchField, SelectField } from "../components/fields"
import { AppNotices } from "../components/notices"
import { ExpenseRow } from "../components/rows"
import { useSheet } from "../components/sheets"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { accountName, connectedBanks } from "../logic/accounts"
import { spentText } from "../logic/budget"
import { monthName } from "../logic/dates"
import { sum } from "../logic/money"
import {
  allSpending, countedCents, emptyText, findSpending, foundOutside, groupByDay, noFilters, periodName, yearsIn, type Filters,
} from "../logic/spending"
import { useApp } from "../state/store"
import { AddSheet } from "./ExpenseSheets"
import { AddButton } from "./Home"
import { useTitle } from "./Shell"

const thisYear = () => today().slice(0, 4)
const thisMonth = () => today().slice(5, 7)
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"))

/** "all" in the address is an empty filter. What can't be read becomes `now`. */
const readPart = (value: string | null, isFine: (value: string) => boolean, now: string) =>
  value === "all" ? "" : value !== null && isFine(value) ? value : now

/** Spending opens on this month, so only another choice is in the address. */
const read = (params: URLSearchParams): Filters => ({
  year: readPart(params.get("year"), (year) => /^\d{4}$/.test(year), thisYear()),
  month: readPart(params.get("month"), (month) => MONTHS.includes(month), thisMonth()),
  search: params.get("search") ?? "",
  category: params.get("category") ?? "",
  account: params.get("account") ?? "",
  toCheck: params.get("check") === "1",
})

const write = ({ year, month, search, category, account, toCheck }: Filters) =>
  new URLSearchParams(
    Object.entries({
      year: year === thisYear() ? "" : year || "all",
      month: month === thisMonth() ? "" : month || "all",
      search,
      category,
      account,
      check: toCheck ? "1" : "",
    }).filter(([, value]) => value),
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
  const { sheet, open, close } = useSheet<"add">()
  const add = () => open("add")
  const { filters: asked, set } = useFilters()
  const years = yearsIn(data, today())
  // An old address can name a year without expenses.
  const filters = { ...asked, year: !asked.year || years.includes(asked.year) ? asked.year : thisYear() }
  const { year, month } = filters
  // A disconnected account stays while it has expenses.
  const used = new Set(data.expenses.map((e) => e.accountId))
  const accounts = [...new Set([...data.accounts.filter((a) => a.status !== "disconnected" || used.has(a.id)).map((a) => a.id), ...used])]
  const nothing = !allSpending(data).length
  const found = findSpending(data, filters)
  const months = groupByDay(found, data, today(), filters.category)
  const filtering = !!(year !== thisYear() || month !== thisMonth() || filters.category || filters.account || filters.toCheck)
  const total = sum(found.map((e) => countedCents(e, data, filters.category)))
  const waiting = findSpending(data, { ...noFilters, year, month, toCheck: true }).length
  const clearFilters = () => set({ year: thisYear(), month: thisMonth(), category: "", account: "", toCheck: false })

  return (
    <main className="screen spending" aria-busy={loading}>
      <header className="top top-wraps">
        <h1 tabIndex={-1}>Spending</h1>
        {!loading && !nothing && <AddButton onClick={add} />}
      </header>

      <div className="below">
        <AppNotices />

        {!loading && nothing ? (
          <EmptyState text={messages.noSpending}>
            <AddButton onClick={add} />
            {!connectedBanks(data).length && <ButtonLink to="/settings/accounts">Connect an account</ButtonLink>}
          </EmptyState>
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
                label="Month"
                value={month}
                disabled={loading}
                data-active={month !== thisMonth() || undefined}
                onChange={(event) => set({ month: event.target.value })}
                options={[
                  { value: "", label: "All months" },
                  ...MONTHS.map((m) => ({ value: m, label: monthName(`${thisYear()}-${m}`) })),
                ]}
              />
              <SelectField
                label="Year"
                value={year}
                disabled={loading}
                data-active={year !== thisYear() || undefined}
                onChange={(event) => set({ year: event.target.value })}
                options={[
                  { value: "", label: "All years" },
                  ...years.map((y) => ({ value: y, label: y })),
                ]}
              />
            </div>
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
                options={[{ value: "", label: "All accounts" }, ...accounts.map((a) => ({ value: a, label: accountName(data, a) }))]}
              />
            </div>
            <div className="filter-row filter-end">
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
              {(filtering || filters.search) && <Say>{messages.found(found.length, periodName(filters, today()), spentText(total, data.mainCurrency))}</Say>}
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
            <EmptyState text={emptyText(data, filters, today())}>
              {foundOutside(data, filters) && (
                <Button onClick={() => set({ year: "", month: "" })}>{filters.search ? "Search all dates" : "See all dates"}</Button>
              )}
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
                      <ExpenseRow key={expense.id} expense={expense} data={data} category={filters.category} showTime />
                    ))}
                  </ul>
                </section>
              ))}
            </section>
          ))}
      </div>

      {sheet === "add" && <AddSheet onClose={close} />}
    </main>
  )
}
