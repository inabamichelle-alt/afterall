import { describe, expect, it } from "vitest"
import { DEMO_RATE, now } from "../config/demo"
import { knownShops } from "../data/knownShops"
import { purchases } from "../data/purchases"
import { monthStartData, sampleData } from "../data/sample"
import { arrive, removeExpense } from "./bank"
import {
  capStatus, categoryOf, comingMonths, commitments, everydayParts, headline, messageAfter, monthSummary,
  perDayText, spentByCategory, unpaidCommitments, usualSpending,
} from "./budget"
import { monthAndYear } from "./dates"
import { goalStatus } from "./goals"
import { endMonth, isLargePurchase, leftToPay, schedule } from "./installments"
import { centsIn, format, formatBoth, sum } from "./money"
import { changeEarlier, chooseCategory, earlierElsewhere } from "./suggestions"
import { MARCH, TODAY, eur, usd } from "./testing"
import { tryPurchase } from "./tryPurchase"
import type { AppData } from "./types"

// Every figure in SDD section 10. Expected values are typed from the SDD, never calculated.

const data = sampleData()
const marchEveryday = data.expenses.filter((e) => e.date.startsWith(MARCH) && e.kind === "everyday")
const waiting = data.expenses.filter((e) => !e.checked)

describe("Section 10: the month", () => {
  it("uses the demo clock", () => {
    expect(now()).toBe("2027-03-18T14:20")
    expect(new Date(`${now()}Z`).getUTCDay()).toBe(4) // Thursday
    expect(new Date(`${now("month-start")}Z`).getUTCDay()).toBe(1) // Monday
    expect(now("month-start").slice(0, 10)).toBe("2027-03-01")
  })

  it("leaves €700.00, and €50.00 a day for 14 days", () => {
    const summary = monthSummary(data, TODAY)
    expect(summary).toMatchObject({
      income: 3_200_00, fixed: 1_147_00, installments: 250_00, goals: 250_00, everyday: 853_00,
      left: 700_00, daysLeft: 14, perDay: 50_00, state: "left", plansTooHigh: false,
      expectedIncome: [], higherIncome: [],
    })
    expect(headline(summary, "EUR")).toEqual({ amount: "€700.00", label: "left this month" })
    expect(perDayText(summary, "EUR")).toBe("About €50.00 a day until 31 March")
  })

  it("starts March with €1,553.00, waiting for €800.00", () => {
    const summary = monthSummary(monthStartData(), "2027-03-01")
    expect(summary.left).toBe(1_553_00)
    expect(summary.expectedIncome).toEqual([
      { id: "freelance", name: "Harrow & Pine", cents: 800_00, date: "2027-03-05", late: false },
    ])
  })

  it("lists income", () => {
    const income = data.expenses.filter((e) => e.kind === "income" && e.date.startsWith(MARCH))
    expect(income.map((e) => [e.merchant, e.date, formatBoth(e.paid, "EUR", e.rate)])).toEqual([
      ["Studio Belmar", "2027-03-01", "€2,400.00"],
      ["Harrow & Pine", "2027-03-05", "$880.00 · €800.00"],
    ])
  })

  it("lists fixed costs", () => {
    const fixed = commitments(data, MARCH).filter((c) => c.kind === "fixed")
    expect(fixed.map((c) => [c.name, formatBoth(c.planned, "EUR", DEMO_RATE), c.date, c.paid])).toEqual([
      ["Rent", "€950.00", "2027-03-01", true],
      ["Transit pass", "€40.00", "2027-03-02", true],
      ["Phone and internet", "€35.00", "2027-03-04", true],
      ["Health insurance", "€48.00", "2027-03-06", true],
      ["Music subscription", "$11.00 · €10.00", "2027-03-11", true],
      ["Cloud storage", "$2.20 · €2.00", "2027-03-15", true],
      ["Electricity", "€62.00", "2027-03-22", false],
    ])
  })

  it("lists installments", () => {
    const payments = commitments(data, MARCH).filter((c) => c.kind === "installment")
    expect(payments.map((c) => [c.name, formatBoth(c.planned, "EUR", DEMO_RATE), c.payment, c.date, c.paid])).toEqual([
      ["Laptop", "€90.00", { number: 4, of: 12, last: false }, "2027-03-05", true],
      ["Sofa", "€100.00", { number: 3, of: 6, last: false }, "2027-03-12", true],
      ["Winter coat", "$66.00 · €60.00", { number: 4, of: 4, last: true }, "2027-03-25", false],
    ])
    expect(data.installments.map((i) => format(i.total.cents, i.total.currency))).toEqual(["€1,080.00", "€600.00", "$264.00"])
    expect(data.installments.map((i) => monthAndYear(endMonth(i)))).toEqual(["November 2027", "June 2027", "March 2027"])
  })

  it("has €1,080.00 of installments still to pay", () => {
    const open = data.installments.map((i) => centsIn(leftToPay(i), "EUR", DEMO_RATE))
    expect(open).toEqual([720_00, 300_00, 60_00])
    expect(sum(open)).toBe(1_080_00)
  })

  it("has installment records that match their schedules", () => {
    for (const plan of data.installments) {
      const paidFromJanuary = schedule(plan).filter((p) => p.paid && p.date >= "2027-01").map((p) => [p.date, p.amount])
      const records = data.expenses.filter((e) => e.linkedTo === plan.id).map((e) => [e.date, e.paid])
      expect(records).toEqual(paidFromJanuary)
    }
  })

  it("puts Electricity next, then the last coat payment", () => {
    expect(unpaidCommitments(data, MARCH).map((c) => c.name)).toEqual(["Electricity", "Winter coat"])
  })

  it("has the goals", () => {
    const [japan, rainy] = data.goals.map((goal) => goalStatus(goal, TODAY))
    expect(japan).toMatchObject({ toGo: 1_200_00, state: "onTrack", monthsLeft: 6 })
    expect(rainy).toMatchObject({ toGo: 360_00, state: "noDate", estimatedMonth: "2027-11" })
    expect(data.goals.map((g) => [g.target.cents, g.saved.cents, g.monthly.cents])).toEqual([
      [2_600_00, 1_400_00, 200_00],
      [1_000_00, 640_00, 50_00],
    ])
  })
})

describe("Section 10: everyday spending", () => {
  it("has 24 expenses adding up to €853.00, from 1 to 18 March", () => {
    expect(marchEveryday).toHaveLength(24)
    expect(marchEveryday.at(0)?.date).toBe("2027-03-01")
    expect(marchEveryday.at(-1)?.date).toBe("2027-03-18")
    expect(marchEveryday.filter((e) => e.note)).toHaveLength(8)
  })

  it.each([
    ["groceries", 320_00, 198_00, 122_00, "fine", 4],
    ["eating-out", 240_00, 206_00, 34_00, "close", 8],
    ["rides", 80_00, 92_00, -12_00, "over", 4],
    ["shopping", 200_00, 140_00, 60_00, "fine", 2],
  ])("%s has a cap", (categoryId, cap, spent, left, state, expenses) => {
    expect(capStatus(data, categoryId, MARCH)).toEqual({ categoryId, cap, spent, left, state })
    expect(marchEveryday.filter((e) => categoryOf(e) === categoryId)).toHaveLength(expenses)
  })

  it.each([["fun", 58_00, 2], ["home", 74_00, 1], ["health", 45_00, 2], [null, 40_00, 1]])(
    "%s has no cap",
    (categoryId, spent, expenses) => {
      expect(spentByCategory(data, MARCH).get(categoryId)).toBe(spent)
      expect(marchEveryday.filter((e) => categoryOf(e) === categoryId)).toHaveLength(expenses)
      if (categoryId) expect(capStatus(data, categoryId, MARCH)).toBeNull()
    },
  )

  it("has the amounts from each shop", () => {
    const shops: Record<string, string[]> = {}
    for (const e of marchEveryday) (shops[e.merchant] ??= []).push(formatBoth(e.paid, "EUR", e.rate))
    for (const list of Object.values(shops)) list.sort()
    expect(shops).toEqual({
      "Marlow Market": ["€34.55", "€47.90", "€54.20", "€61.35"],
      "Loaf Theory": ["€18.00", "€7.50", "€8.00"],
      "Fig & Ferry": ["€42.00", "€56.00"],
      "Noodle Parade": ["€26.00", "€28.50"],
      "Corner Kettle": ["$22.00 · €20.00"],
      "Zippa Ride": ["€18.40", "€19.00", "€23.60", "€31.00"],
      "Paper Lantern Books": ["€38.00"],
      "Tarn & Tassel": ["€102.00"],
      "Velloway Cinema": ["€22.00"],
      "Wrenlight Hall": ["$39.60 · €36.00"],
      "Brindlewick Homeware": ["€74.00"],
      "Pellandine Pharmacy": ["€17.00"],
      "Dr. Imani Cole": ["€28.00"],
      "PYMT 4471 KLR": ["€40.00"],
    })
  })

  it("has 3 expenses to check", () => {
    expect(waiting.map((e) => [e.merchant, e.paid.cents, e.suggestion?.categoryId]).sort()).toEqual([
      ["Loaf Theory", 18_00, "eating-out"],
      ["PYMT 4471 KLR", 40_00, undefined],
      ["Tarn & Tassel", 102_00, "shopping"],
    ])
  })

  it("has two different past months that average exactly €1,380.00", () => {
    const january = monthSummary(data, TODAY, "2027-01").everyday
    const february = monthSummary(data, TODAY, "2027-02").everyday
    expect(january).toBe(1_412_35)
    expect(february).toBe(1_347_65)
    expect(usualSpending(data, TODAY)).toBe(1_380_00)
    const books = data.expenses.filter((e) => e.merchant === "Paper Lantern Books" && e.date.startsWith("2027-02"))
    expect(books).toHaveLength(1)
  })

  it("has unique ids, and an account in the currency paid", () => {
    expect(new Set(data.expenses.map((e) => e.id)).size).toBe(data.expenses.length)
    for (const e of [...data.expenses, ...purchases]) {
      expect(data.accounts.find((a) => a.id === e.accountId)?.currency).toBe(e.paid.currency)
    }
  })
})

describe("Section 10: the 8 simulated purchases", () => {
  // [suggested category, left after, message or question]
  const expected: [string | undefined, string, string][] = [
    ["eating-out", "€691.60", "€25.60 left for Eating out this month."],
    ["groceries", "€661.60", "€92.00 left for Groceries this month."],
    ["eating-out", "€623.20", "€12.80 over on Eating out. You still have €623.20 this month."],
    ["shopping", "€599.20", "€599.20 left this month."],
    ["shopping", "€470.20", "€69.00 over on Shopping. You still have €470.20 this month."],
    ["shopping", "€572.20", "€102.00 back from Tarn & Tassel."],
    ["eating-out", "€533.80", "Is this the same as your earlier €38.40?"],
    [undefined, "€523.80", "We're not sure about this one. Where does it go?"],
  ]

  const gifts = { id: "gifts", name: "Gifts", icon: "gift" }

  it("gives the suggestion, amount and message for each one", () => {
    let state: AppData = { ...sampleData(), categories: [...data.categories, gifts] }
    purchases.forEach((purchase, i) => {
      const [category, left, text] = expected[i] ?? [undefined, "", ""]
      const arrival = arrive(state, purchase, knownShops)
      state = arrival.data
      expect(arrival.expense.suggestion?.categoryId, purchase.merchant).toBe(category)
      expect(format(monthSummary(state, TODAY).left, "EUR"), purchase.merchant).toBe(left)

      if (i === 3) {
        // Moved to Gifts with "Just this one". There are 2 earlier ones to ask about.
        expect(earlierElsewhere(state, arrival.expense, "gifts")).toHaveLength(2)
        state = chooseCategory(state, purchase.id, "gifts")
      } else if (category) {
        state = chooseCategory(state, purchase.id, category)
      }
      const saved = state.expenses.find((e) => e.id === purchase.id) ?? purchase

      if (i === 6) expect(arrival.question).toMatchObject({ type: "duplicate", text, of: { id: "purchase-3" } })
      else if (i === 7) expect([saved.suggestion, saved.categoryId]).toEqual([undefined, null])
      else expect(messageAfter(state, saved, TODAY).text).toBe(text)
      expect(format(monthSummary(state, TODAY).left, "EUR"), "checking changes nothing").toBe(left)
    })

    expect(monthSummary(removeExpense(state, "purchase-7"), TODAY).left).toBe(562_20)
  })

  it("converts the dollar purchases", () => {
    expect(formatBoth(usd(33_00), "EUR", DEMO_RATE)).toBe("$33.00 · €30.00")
    expect(formatBoth(usd(11_00), "EUR", DEMO_RATE)).toBe("$11.00 · €10.00")
  })

  it("offers installments only for Halden Cycles", () => {
    expect(purchases.filter(isLargePurchase).map((p) => p.merchant)).toEqual(["Halden Cycles"])
  })

  it("is a best guess for Halden Cycles and sure for Loaf Theory", () => {
    const suggestionFor = (i: number) => {
      const purchase = purchases[i]
      return purchase && arrive(data, purchase, knownShops).expense.suggestion
    }
    expect(suggestionFor(4)).toEqual({
      categoryId: "shopping", level: "likely", reason: "Our best guess. Most people file Halden Cycles under Shopping.",
    })
    expect(suggestionFor(0)).toEqual({ categoryId: "eating-out", level: "sure", reason: "You usually put Loaf Theory here." })
  })

  it("moves March and February when they choose Change them", () => {
    const books = purchases[3]
    if (!books) throw new Error("missing purchase")
    let state = arrive({ ...sampleData(), categories: [...data.categories, gifts] }, books, knownShops).data
    state = changeEarlier(chooseCategory(state, books.id, "gifts"), books, "gifts")
    expect(spentByCategory(state, MARCH).get("gifts")).toBe(62_00)
    expect(spentByCategory(state, "2027-02").get("gifts")).toBe(31_50)
    expect(capStatus(state, "shopping", MARCH)?.spent).toBe(102_00)
  })
})

describe("Section 10: Try a purchase", () => {
  it("has the coming months", () => {
    const months = comingMonths(data, TODAY)
    expect(months.map((m) => m.month)).toEqual([
      "2027-04", "2027-05", "2027-06", "2027-07", "2027-08", "2027-09", "2027-10", "2027-11", "2027-12",
    ])
    expect(months.map((m) => m.installments)).toEqual([190_00, 190_00, 190_00, 90_00, 90_00, 90_00, 90_00, 90_00, 0])
    expect(months.map((m) => m.goals)).toEqual([250_00, 250_00, 250_00, 250_00, 250_00, 250_00, 50_00, 10_00, 0])
    expect(months.map((m) => m.before)).toEqual([
      1_613_00, 1_613_00, 1_613_00, 1_713_00, 1_713_00, 1_713_00, 1_913_00, 1_953_00, 2_053_00,
    ])
  })

  it.each([
    ["Bike", 600_00, 6, 1_513_00, "fits", "Every month stays above what you usually spend."],
    ["Phone", 900_00, 3, 1_313_00, "close", "April would leave €1,313.00. You usually spend about €1,380.00."],
    ["Course", 1_800_00, 4, 1_163_00, "short", "April would leave €1,163.00, about €217.00 less than you usually spend."],
  ])("%s", (_, price, payments, after, result, sentence) => {
    const outcome = tryPurchase(data, { price: eur(price), payments, firstMonth: "2027-04" }, TODAY)
    expect(outcome.tightest).toMatchObject({ month: "2027-04", after })
    expect(outcome).toMatchObject({ result, sentence })
  })
})

it("Home, categories and the list always add up to the same total", () => {
  const list = sum(marchEveryday.flatMap((e) => everydayParts(e, "EUR").map((p) => p.cents)))
  expect(list).toBe(853_00)
  expect(sum([...spentByCategory(data, MARCH).values()])).toBe(853_00)
})
