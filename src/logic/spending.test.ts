import { describe, expect, it } from "vitest"
import { sampleData } from "../data/sample"
import { amountText, readAmount } from "./amountInput"
import { monthSummary, spentByCategory, usualSpending } from "./budget"
import { editExpense, joinSplit, setInBudget, setNote, splitExpense, splitRest } from "./changes"
import { fullDate, withTime } from "./dates"
import { sum } from "./money"
import {
  allSpending, countedCents, emptyText, findSpending, foundOutside, groupByDay, latestSpending, noFilters, partIn, periodName, rowDetail, yearsIn,
} from "./spending"
import { emptyData, eur, expense, MARCH, TODAY, withExpenses } from "./testing"

const data = sampleData()
/** "2027-03", "2027", "-03" for every March, or "" for everything. */
const at = (period: string) => ({ year: period.slice(0, period.startsWith("-") ? 0 : 4), month: period.slice(-3).startsWith("-") ? period.slice(-2) : "" })
const find = (search: string) => findSpending(data, { ...noFilters, search })
const names = (search: string) => [...new Set(find(search).map((e) => e.merchant))]
const everyday = (d = data) => monthSummary(d, TODAY).everyday
const by = (id: string, d = data) => d.expenses.find((e) => e.id === id)!

describe("Reading an amount (ER-07 to ER-10)", () => {
  it.each([
    ["24.50", 24_50], ["24,50", 24_50], ["€24.50", 24_50], [" 24 ", 24_00], ["24.5", 24_50], ["24.", 24_00],
    [".50", 50], ["0.01", 1], ["1,234.50", 1_234_50], ["1.234,50", 1_234_50], ["1,234", 1_234_00],
    ["1 234,5", 1_234_50], ["999,999.99", 999_999_99], ["0024.50", 24_50], ["$33", 33_00], ["1.15", 1_15], ["24.505,1", 24_505_10],
  ])("%s", (text, cents) => expect(readAmount(text)).toEqual({ cents, problem: null }))

  it.each([
    ["", "Enter an amount."], ["  ", "Enter an amount."], ["0", "Enter an amount above zero."], ["0,00", "Enter an amount above zero."],
    ["24 and a half", "Use numbers only, like 24.50."], ["-5", "Use numbers only, like 24.50."],
    ["1.2.3", "Use numbers only, like 24.50."], ["1e5", "Use numbers only, like 24.50."], [".", "Use numbers only, like 24.50."],
    ["1000000", "Enter an amount under 1,000,000."], ["99999999999", "Enter an amount under 1,000,000."],
  ])("%s", (text, problem) => expect(readAmount(text)).toEqual({ cents: null, problem }))

  it("fills a field with what it can read again", () => {
    for (const cents of [1, 9, 10, 99, 1_00, 24_50, 999_999_99]) expect(readAmount(amountText(cents)).cents).toBe(cents)
  })
})

describe("Spending list", () => {
  it("shows the newest first, without income", () => {
    const all = allSpending(data)
    expect(all[0]?.merchant).toBe("Loaf Theory")
    expect(all.some((e) => e.kind === "income")).toBe(false)
    expect(all.map((e) => e.date)).toEqual(all.map((e) => e.date).sort().reverse())
    expect(latestSpending(data, 5)).toHaveLength(5)
  })

  it("shows the latest of a day first, and what has no time after it", () => {
    const more = withExpenses(
      emptyData(),
      ...(["08:15", undefined, "21:40", "21:40"] as const).map((time, i) => expense(1_00, { id: `${i}`, ...(time ? { time } : {}) })),
    )
    expect(allSpending(more).map((e) => e.id)).toEqual(["3", "2", "0", "1"])
  })

  it("EC-19: the days of March add up to what Home counts", () => {
    const march = groupByDay(allSpending(data), data, TODAY).find((m) => m.month === MARCH)!
    expect(sum(march.days.map((d) => d.total))).toBe(monthSummary(data, TODAY).spent)
    const spending = allSpending(data).filter((e) => e.date.startsWith(MARCH) && e.kind === "everyday")
    expect(sum(spending.map((e) => countedCents(e, data)))).toBe(853_00)
  })

  it("EC-19: a category filter adds up to its cap", () => {
    for (const { id } of data.categories) {
      const found = findSpending(data, { ...noFilters, category: id }).filter((e) => e.date.startsWith(MARCH))
      expect(sum(found.map((e) => countedCents(e, data))), id).toBe(spentByCategory(data, MARCH).get(id) ?? 0)
    }
  })

  it("filters by month, and Shopping in March is €140.00", () => {
    const total = (period: string) => {
      const found = findSpending(data, { ...noFilters, ...at(period), category: "shopping" })
      return [found.length, sum(found.map((e) => countedCents(e, data, "shopping")))]
    }
    expect(total(MARCH)).toEqual([2, 140_00])
    expect(total("2027-02")).toEqual([1, 31_50])
    expect(total("2027")).toEqual([3, 171_50])
    expect(total("2026")).toEqual([8, 552_30])
    expect(total("2025")).toEqual([6, 366_00])
    expect(total("")[0]).toBe(6 * 8 + 8 + 3)
  })

  it("the earlier years change nothing on Home, in the averages or in what was learned", () => {
    const before = { ...data, expenses: data.expenses.filter((e) => e.date >= "2027") }
    const old = data.expenses.filter((e) => e.date < "2027")
    expect(old).toHaveLength(1008)
    expect(old.every((e) => e.checked && e.categoryId)).toBe(true)
    expect(monthSummary(data, TODAY)).toEqual(monthSummary(before, TODAY))
    expect(usualSpending(data, TODAY)).toBe(1_380_00)
    expect(data.learned.find((r) => r.merchant === "Paper Lantern Books")?.times).toBe(2)
    // The chips in "Check category" are in order of use.
    const byUse = (d: typeof data) => {
      const uses = (id: string) => d.expenses.filter((e) => e.categoryId === id).length
      return d.categories.map((c) => c.id).sort((a, b) => uses(b) - uses(a))
    }
    expect(byUse(data)).toEqual(byUse(before))
    // The history of these decides what the expenses to check and the simulated purchases say.
    const left = ["Loaf Theory", "Paper Lantern Books", "Halden Cycles", "PYMT 4471 KLR"]
    expect(old.some((e) => left.includes(e.merchant))).toBe(false)
  })

  it("has expenses in every month since January 2018, the same on every load", () => {
    const months = new Set(data.expenses.filter((e) => e.kind === "everyday").map((e) => e.date.slice(0, 7)))
    expect(months.size).toBe(9 * 12 + 3)
    expect(new Set(data.expenses.map((e) => e.id)).size).toBe(data.expenses.length)
    expect(data.expenses.every((e) => Number.isSafeInteger(e.paid.cents) && e.paid.cents > 0)).toBe(true)
    expect(data.expenses.every((e) => new Date(`${e.date}T00:00:00Z`).toISOString().startsWith(e.date))).toBe(true)
    expect(data.expenses.every((e) => e.date <= TODAY)).toBe(true)
    expect(sampleData()).toEqual(data)
  })

  it("lists every year since the first expense", () => {
    expect(yearsIn(data, TODAY)).toEqual(Array.from({ length: 10 }, (_, i) => String(2027 - i)))
    expect(yearsIn(emptyData(), TODAY)).toEqual(["2027"])
    const older = withExpenses(emptyData(), expense(5_00, { date: "2024-06-30" }))
    expect(yearsIn(older, TODAY)).toEqual(["2027", "2026", "2025", "2024"])
  })

  it("names the period", () => {
    const names = ["2027-03", "2026-06", "2026", "-03", ""].map((p) => periodName(at(p), TODAY))
    expect(names).toEqual(["March", "June 2026", "2026", "March, all years", "all years"])
  })

  it("finds one month in every year", () => {
    const found = findSpending(data, { ...noFilters, ...at("-03") })
    expect(new Set(found.map((e) => e.date.slice(0, 7))).size).toBe(10)
    expect(found.every((e) => e.date.slice(5, 7) === "03")).toBe(true)
    expect(fullDate("2018-06-09", TODAY)).toBe("Saturday 9 June 2018")
    expect(fullDate(TODAY, TODAY)).toBe("Thursday 18 March")
    expect(withTime(fullDate(TODAY, TODAY), "14:20")).toBe("Thursday 18 March at\u00a014:20")
    expect(withTime(fullDate(TODAY, TODAY), undefined)).toBe("Thursday 18 March")
  })

  it("names the year of a month that isn't this year", () => {
    const older = withExpenses(emptyData(), expense(5_00), expense(5_00, { date: "2024-06-30" }))
    expect(groupByDay(allSpending(older), older, TODAY).map((m) => m.name)).toEqual(["March", "June 2024"])
  })

  it("counts only the part of a split in the chosen category", () => {
    const split = splitExpense(data, "2027-03-18", [{ categoryId: "home", cents: 50_00 }, { categoryId: "fun", cents: 24_00 }])!
    const found = findSpending(split, { ...noFilters, ...at(MARCH), category: "fun" })
    expect(found.map((e) => e.id)).toContain("2027-03-18")
    const total = sum(found.map((e) => countedCents(e, split, "fun")))
    expect(total).toBe(spentByCategory(split, MARCH).get("fun"))
    expect(sum(groupByDay(found, split, TODAY, "fun").flatMap((m) => m.days.map((d) => d.total)))).toBe(total)
    expect(partIn(by("2027-03-18", split), "fun")).toEqual(eur(24_00))
    expect(partIn(by("2027-03-18", split), "")).toBeNull()
    expect(partIn(by("2027-03-1"), "eating-out")).toBeNull()
  })

  it("a refund lowers the total of its category", () => {
    const back = withExpenses(emptyData(), expense(10_00, { categoryId: "fun" }), expense(12_00, { kind: "refund", categoryId: "fun" }))
    expect(sum(allSpending(back).map((e) => countedCents(e, back, "fun")))).toBe(-2_00)
  })

  it("names the days", () => {
    const [march] = groupByDay(allSpending(data), data, TODAY)
    expect(march?.days.slice(0, 3).map((d) => d.label)).toEqual(["Today", "Yesterday", "Tuesday 16 March"])
  })

  it("leaves transfers and expenses left out of the total", () => {
    const more = withExpenses(emptyData(), expense(10_00), expense(5_00, { inBudget: false }), expense(7_00, { kind: "transfer" }), expense(3_00, { kind: "refund" }))
    expect(groupByDay(allSpending(more), more, TODAY)[0]?.days[0]?.total).toBe(7_00)
  })

  it("UC-13: finds by shop, note, category and amount", () => {
    expect(names("fig")).toEqual(["Fig & Ferry"])
    expect(find("two novels").map((e) => e.merchant)).toEqual(["Paper Lantern Books"])
    expect(names("health")).toEqual(expect.arrayContaining(["Dr. Imani Cole", "Pellandine Pharmacy"]))
    expect(find("102").map((e) => e.merchant)).toContain("Tarn & Tassel")
    expect(find("39.60").map((e) => e.merchant)).toContain("Wrenlight Hall")
    expect(find("36,00").map((e) => e.merchant)).toContain("Wrenlight Hall")
    expect(find("€34.55").map((e) => e.merchant)).toContain("Marlow Market")
    expect(find("bakery")).toEqual([])
  })

  it("UC-14: filters by category, account and to check", () => {
    expect(findSpending(data, { ...noFilters, toCheck: true })).toHaveLength(3)
    expect(findSpending(data, { ...noFilters, account: "cash" }).every((e) => e.accountId === "cash")).toBe(true)
    expect(findSpending(data, { ...noFilters, category: "none" }).map((e) => e.merchant)).toEqual(["PYMT 4471 KLR"])
  })

  it("says why it is empty", () => {
    expect(emptyText(emptyData(), noFilters, TODAY)).toBe("Your expenses will appear here.")
    expect(emptyText(data, { ...noFilters, search: "bakery" }, TODAY)).toBe('Nothing found for "bakery".')
    const march = withExpenses(emptyData(), expense(5_00, { categoryId: "fun" }))
    expect(emptyText(march, { ...noFilters, category: "health" }, TODAY)).toBe("No Health expenses in March.")
    expect(emptyText(data, { ...noFilters, category: "health" }, TODAY)).toBe("No Health expenses from January 2018 to March.")
    expect(emptyText(march, { ...noFilters, toCheck: true }, TODAY)).toBe("All sorted. Nothing to check.")
    const before = withExpenses(emptyData(), expense(5_00, { categoryId: "health", date: "2027-02-10", note: "Two novels" }))
    expect(emptyText(before, { ...noFilters, ...at(MARCH) }, TODAY)).toBe("A fresh month. Nothing spent yet.")
    expect(emptyText(before, { ...noFilters, ...at(MARCH), category: "health" }, TODAY)).toBe("No Health expenses in March.")
    expect(emptyText(before, { ...noFilters, ...at(MARCH), search: "two novels" }, TODAY)).toBe('Nothing found for "two novels" in March.')
    expect(emptyText(before, { ...noFilters, ...at(MARCH), search: "bakery" }, TODAY)).toBe('Nothing found for "bakery".')
    expect(emptyText(before, { ...noFilters, ...at("2027-01") }, TODAY)).toBe("No expenses in January.")
    expect(emptyText(before, { ...noFilters, ...at("2026") }, TODAY)).toBe("No expenses in 2026.")
    expect(emptyText(before, { ...noFilters, ...at("-06") }, TODAY)).toBe("No expenses in June, all years.")
    expect(emptyText(before, { ...noFilters, ...at("2027-11") }, TODAY)).toBe("No expenses in November.")
    expect(emptyText(before, { ...noFilters, ...at("2026-06"), category: "health" }, TODAY)).toBe("No Health expenses in June 2026.")
    expect(emptyText(before, { ...noFilters, ...at("2027"), category: "fun" }, TODAY)).toBe("No Fun expenses in 2027.")
    expect(foundOutside(before, { ...noFilters, ...at(MARCH), category: "health" })).toBe(true)
    expect(foundOutside(before, { ...noFilters, ...at(MARCH), category: "fun" })).toBe(false)
    expect(emptyText(data, { ...noFilters, category: "health", account: "cash" }, TODAY)).toBe("No expenses match these filters.")
  })
})

describe("Changing an expense", () => {
  it("UC-08: saves, trims and removes a note", () => {
    const noted = setNote(data, "2027-03-1", "  Croissant ")
    expect(by("2027-03-1", noted).note).toBe("Croissant")
    expect("note" in by("2027-03-1", setNote(noted, "2027-03-1", " "))).toBe(false)
  })

  it("UC-17: left out of the budget, it stays in the list", () => {
    const out = setInBudget(data, "2027-03-18", false)
    expect(everyday(out)).toBe(853_00 - 74_00)
    expect(allSpending(out)).toHaveLength(allSpending(data).length)
    expect(rowDetail(by("2027-03-18", out), out.categories)).toBe("Kitchen shelf · Not in your budget")
  })

  it("UC-15: splits only when the parts equal the total", () => {
    const parts = (a: number, b: number) => [{ categoryId: "home", cents: a }, { categoryId: "fun", cents: b }]
    expect(splitExpense(data, "2027-03-18", parts(50_00, 20_00))).toBeNull()
    expect(splitExpense(data, "2027-03-18", parts(74_00, 0))).toBeNull()
    expect(splitExpense(data, "2027-03-18", [{ categoryId: "home", cents: 74_00 }])).toBeNull()
    expect(splitExpense(data, "2027-03-18", [{ categoryId: "home", cents: 70_00 }, { categoryId: "home", cents: 4_00 }])).toBeNull()
    const six = ["home", "fun", "rides", "health", "shopping", "groceries"].map((categoryId, i) => ({ categoryId, cents: i ? 10_00 : 24_00 }))
    expect(splitExpense(data, "2027-03-18", six)).toBeNull()
    const split = splitExpense(data, "2027-03-18", parts(50_00, 24_00))!
    expect(everyday(split)).toBe(853_00)
    expect(spentByCategory(split, MARCH).get("fun")).toBe(58_00 + 24_00)
    expect(rowDetail({ ...by("2027-03-18", split), note: undefined as never }, split.categories)).toBe("Split: Home, Fun")
    expect(by("2027-03-18", joinSplit(split, "2027-03-18"))).toEqual(by("2027-03-18"))
  })

  it("ER-12: says what is still to assign", () => {
    expect(splitRest(74_00, [50_00, 18_00])).toBe(6_00)
    expect(splitRest(74_00, [50_00, 30_00])).toBe(-6_00)
    expect(splitRest(74_00, [null, null])).toBe(74_00)
  })

  it("UC-16: edits only what was added by hand, and every total follows", () => {
    const edit = { merchant: "Marlow Market", paid: eur(44_55), date: "2027-03-15", time: "07:30", accountId: "ostrel", method: "card", categoryId: "home", note: "Bulbs" } as const
    const edited = editExpense(data, "2027-03-21", edit)
    expect(by("2027-03-21", edited)).toMatchObject({ paid: eur(44_55), date: "2027-03-15", time: "07:30", categoryId: "home", note: "Bulbs" })
    expect(everyday(edited)).toBe(853_00 + 10_00)
    expect(editExpense(data, "2027-03-1", edit)).toBe(data)
    expect(by("2027-03-21", editExpense(data, "2027-03-21", { ...edit, time: "" }))).not.toHaveProperty("time")
  })

  it("UC-16: a new total goes to the last part of a split, or ends the split", () => {
    const split = splitExpense(data, "2027-03-21", [{ categoryId: "groceries", cents: 30_00 }, { categoryId: "home", cents: 4_55 }])!
    const change = (cents: number) =>
      by("2027-03-21", editExpense(split, "2027-03-21", { merchant: "Marlow Market", paid: eur(cents), date: "2027-03-16", time: "", accountId: "cash", method: "cash", categoryId: null, note: "" }))
    expect(change(40_00).splits?.[1]?.cents).toBe(10_00)
    expect(change(20_00).splits).toBeUndefined()
    expect(change(20_00).categoryId).toBe("groceries")
  })
})
