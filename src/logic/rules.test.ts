import { describe, expect, it } from "vitest"
import { knownShops } from "../data/knownShops"
import { sampleData } from "../data/sample"
import { capStatus, messageAfter, monthSummary, usualSpending } from "./budget"
import { centsIn, divideRounded, format } from "./money"
import { correctRule, learn, moveShop, shopElsewhere, suggest } from "./suggestions"
import { MARCH, TODAY, emptyData, eur, expense, usd, withExpenses } from "./testing"
import { tryPurchase } from "./tryPurchase"
import type { LearnedRule } from "./types"

// Rules from SDD sections 8 and 9 that no figure in section 10 covers.

describe("Money", () => {
  it("rounds half a cent up", () => {
    expect(divideRounded(5, 2)).toBe(3)
    expect(centsIn(eur(5), "USD", 11_000)).toBe(6) // 5.5
    expect(centsIn(eur(4), "USD", 11_000)).toBe(4) // 4.4
    expect(centsIn(usd(1_00), "EUR", 11_000)).toBe(91) // 90.9
  })

  it("formats with a real minus sign and full large amounts", () => {
    expect(format(-40_00, "EUR")).toBe("−€40.00")
    expect(format(1_234_567_89, "EUR")).toBe("€1,234,567.89")
    expect(format(1_234_567_89, "USD")).toBe("$1,234,567.89")
    expect(format(0, "EUR")).toBe("€0.00")
  })
})

describe("The month", () => {
  it("rounds the daily amount down", () => {
    const data = withExpenses(sampleData(), expense(1))
    expect(monthSummary(data, TODAY)).toMatchObject({ left: 699_99, perDay: 49_99 })
  })

  it("leaves out expenses that are out of the budget", () => {
    const data = withExpenses(sampleData(), expense(90_00, { inBudget: false }))
    expect(monthSummary(data, TODAY).left).toBe(700_00)
  })
})

describe("Caps", () => {
  const spending = (cents: number) => {
    const last = expense(cents, { categoryId: "fun" })
    const data = emptyData({
      incomes: [{ id: "pay", name: "Pay", amount: eur(1_000_00), day: 1, from: MARCH }],
      caps: [{ categoryId: "fun", amount: eur(100_00), from: MARCH }],
      expenses: [last],
    })
    return { state: capStatus(data, "fun", MARCH)?.state, text: messageAfter(data, last, TODAY).text }
  }

  it("is close from 80% to 100%, and over above it", () => {
    expect(spending(79_99).state).toBe("fine")
    expect(spending(80_00)).toEqual({ state: "close", text: "€20.00 left for Fun this month." })
    expect(spending(100_00)).toEqual({
      state: "close", text: "Nothing left for Fun this month. You still have €900.00 overall.",
    })
    expect(spending(100_01)).toEqual({
      state: "over", text: "€0.01 over on Fun. You still have €899.99 this month.",
    })
  })

  it("puts the whole month before the cap", () => {
    expect(spending(1_040_00).text).toBe("€40.00 over this month. Here's what changed.")
  })

  it("talks about the tightest part of a split expense", () => {
    const split = expense(20_00, { splits: [{ categoryId: "groceries", cents: 10_00 }, { categoryId: "rides", cents: 10_00 }] })
    expect(messageAfter(withExpenses(sampleData(), split), split, TODAY).text).toBe(
      "€22.00 over on Rides. You still have €680.00 this month.",
    )
  })
})

describe("Suggestions", () => {
  const { categories } = sampleData()
  const ask = (merchant: string, learned: LearnedRule[] = []) => suggest(merchant, { learned, categories, knownShops })

  it("follows the order: learned, known shop, words, no idea", () => {
    const learned = learn([], "Pellandine Pharmacy", "shopping")
    expect(ask("Pellandine Pharmacy", learned)?.categoryId).toBe("shopping")
    expect(ask("Pellandine Pharmacy")?.reason).toBe("Our best guess. Most people file Pellandine Pharmacy under Health.")
    expect(ask("Velloway Cinema")).toEqual({
      categoryId: "fun", level: "likely", reason: "Our best guess. The name mentions a cinema.",
    })
    expect(ask("PYMT 4471 KLR")).toBeNull()
    expect(ask("Marketing Desk"), "whole words only").toBeNull()
  })

  it("is sure after the same choice twice, and starts again after a switch", () => {
    const once = learn([], "Paper Lantern Books", "shopping")
    expect(ask("Paper Lantern Books", once)).toEqual({ categoryId: "shopping", level: "likely", reason: "Our best guess" })
    const twice = learn(once, "PAPER LANTERN BOOKS", "shopping")
    expect(ask("Paper Lantern Books", twice)).toEqual({
      categoryId: "shopping", level: "sure", reason: "You usually put Paper Lantern Books here.",
    })
    const switched = learn(twice, "Paper Lantern Books", "fun")
    expect(ask("Paper Lantern Books", switched)).toMatchObject({ categoryId: "fun", level: "likely" })
    expect(switched).toHaveLength(1)
  })

  it("ignores a rule for a category that no longer exists", () => {
    expect(ask("PYMT 4471 KLR", learn([], "PYMT 4471 KLR", "deleted"))).toBeNull()
  })
})

describe("Try a purchase", () => {
  it("has no sentence without spending history", () => {
    const data = emptyData()
    expect(usualSpending(data, TODAY)).toBeNull()
    expect(tryPurchase(data, { price: eur(50_00), payments: 1, firstMonth: "2027-04" }, TODAY)).toMatchObject({
      result: null, sentence: null,
    })
  })

  it("shows every month up to the last of 24 payments", () => {
    const { months } = tryPurchase(sampleData(), { price: eur(2_400_00), payments: 24, firstMonth: "2027-06" }, TODAY)
    expect(months.at(-1)?.month).toBe("2029-05")
    expect(months.at(-1)?.after).toBe(1_953_00)
  })
})

describe("A corrected shop (UC-39)", () => {
  const corrected = correctRule(sampleData(), "Loaf Theory", "groceries")
  const about = { categories: corrected.categories, knownShops }

  it("puts every new expense there, also the one that waits", () => {
    expect(suggest("Loaf Theory", { ...about, learned: corrected.learned })?.categoryId).toBe("groceries")
    expect(corrected.expenses.find((e) => e.id === "2027-03-24")?.suggestion?.categoryId).toBe("groceries")
  })

  it("isn't changed by one expense that goes elsewhere", () => {
    const learned = learn(corrected.learned, "Loaf Theory", "fun")
    expect(suggest("Loaf Theory", { ...about, learned })?.categoryId).toBe("groceries")
  })

  it("moves the earlier ones only when asked, and only that shop", () => {
    const earlier = shopElsewhere(corrected, "Loaf Theory", "groceries")
    expect(earlier).toHaveLength(8)
    const moved = moveShop(corrected, "Loaf Theory", "groceries")
    expect(shopElsewhere(moved, "Loaf Theory", "groceries")).toHaveLength(0)
    expect(moved.expenses.filter((e, i) => e !== corrected.expenses[i])).toHaveLength(8)
    expect(monthSummary(moved, TODAY).left).toBe(700_00)
  })
})
