import { describe, expect, it } from "vitest"
import { sampleData } from "../data/sample"
import { amountText, readAmount } from "./amountInput"
import { monthSummary, spentByCategory } from "./budget"
import { editExpense, joinSplit, setInBudget, setNote, splitExpense, splitRest } from "./changes"
import { sum } from "./money"
import { allSpending, countedCents, emptyText, findSpending, groupByDay, latestSpending, noFilters, rowDetail } from "./spending"
import { emptyData, eur, expense, MARCH, TODAY, withExpenses } from "./testing"

const data = sampleData()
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
    expect(find("39.60").map((e) => e.merchant)).toEqual(["Wrenlight Hall"])
    expect(find("36,00").map((e) => e.merchant)).toContain("Wrenlight Hall")
    expect(find("€34.55").map((e) => e.merchant)).toEqual(["Marlow Market"])
    expect(find("bakery")).toEqual([])
  })

  it("UC-14: filters by category, account and to check", () => {
    expect(findSpending(data, { ...noFilters, toCheck: true })).toHaveLength(3)
    expect(findSpending(data, { ...noFilters, account: "cash" }).every((e) => e.accountId === "cash")).toBe(true)
    expect(findSpending(data, { ...noFilters, category: "none" }).map((e) => e.merchant)).toEqual(["PYMT 4471 KLR"])
  })

  it("says why it is empty", () => {
    expect(emptyText(emptyData(), noFilters)).toBe("Your expenses will appear here.")
    expect(emptyText(data, { ...noFilters, search: "bakery" })).toBe('Nothing found for "bakery".')
    const march = withExpenses(emptyData(), expense(5_00, { categoryId: "fun" }))
    expect(emptyText(march, { ...noFilters, category: "health" })).toBe("No Health expenses in March.")
    expect(emptyText(data, { ...noFilters, category: "health" })).toBe("No Health expenses from January to March.")
    expect(emptyText(march, { ...noFilters, toCheck: true })).toBe("All sorted. Nothing to check.")
    expect(emptyText(data, { ...noFilters, category: "health", account: "cash" })).toBe("No expenses match these filters.")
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
    const edit = { merchant: "Marlow Market", paid: eur(44_55), date: "2027-03-15", accountId: "ostrel", categoryId: "home", note: "Bulbs" }
    const edited = editExpense(data, "2027-03-21", edit)
    expect(by("2027-03-21", edited)).toMatchObject({ paid: eur(44_55), date: "2027-03-15", categoryId: "home", note: "Bulbs" })
    expect(everyday(edited)).toBe(853_00 + 10_00)
    expect(editExpense(data, "2027-03-1", edit)).toBe(data)
  })

  it("UC-16: a new total goes to the last part of a split, or ends the split", () => {
    const split = splitExpense(data, "2027-03-21", [{ categoryId: "groceries", cents: 30_00 }, { categoryId: "home", cents: 4_55 }])!
    const change = (cents: number) =>
      by("2027-03-21", editExpense(split, "2027-03-21", { merchant: "Marlow Market", paid: eur(cents), date: "2027-03-16", accountId: "cash", categoryId: null, note: "" }))
    expect(change(40_00).splits?.[1]?.cents).toBe(10_00)
    expect(change(20_00).splits).toBeUndefined()
    expect(change(20_00).categoryId).toBe("groceries")
  })
})
