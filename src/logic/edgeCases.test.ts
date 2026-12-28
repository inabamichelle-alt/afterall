import { describe, expect, it } from "vitest"
import { DEMO_RATE } from "../config/demo"
import { monthStartData, sampleData } from "../data/sample"
import {
  answerWithdrawal, arrive, findAddedByHand, findDuplicate, joinExpenses, matchFixedCost, release, settle, updateFixedCost,
} from "./bank"
import {
  capStatus, capWarning, capsWithRoom, changeMainCurrency, comingMonths, everydayCents, expenseCents, headline,
  lastMonthText, messageAfter, monthSummary, moveCap, perDayText, setCap, spentByCategory, spentText,
} from "./budget"
import { deleteCategory, findSameName, isCategoryUsed } from "./categories"
import { goalAdvice, goalStatus, isGoalDateValid } from "./goals"
import { costOf, latePayments, leftToPay, payInInstallments, recordPayment, refundInstallment, schedule } from "./installments"
import { format, formatBoth, splitEvenly, sum } from "./money"
import { MARCH, TODAY, emptyData, eur, expense, usd, withExpenses } from "./testing"
import { plannedInstallment, tryPurchase } from "./tryPurchase"
import type { AppData, Goal, Income, Installment } from "./types"
import { messages } from "../content/messages"

// The edge cases marked T in SDD section 14, by ID.
// EC-45 and EC-46 are about browser storage and arrive with it in Phase 3.

const income = (cents: number, changes: Partial<Income> = {}): Income => ({
  id: "pay", name: "Harrow & Pine", amount: eur(cents), day: 1, from: "2027-01", ...changes,
})
const plan = (changes: Partial<Installment> = {}): Installment => ({
  id: "plan", name: "Sofa", total: eur(100_00), payments: 3, firstDate: "2027-03-12", paid: 0, state: "active", ...changes,
})
const goal = (changes: Partial<Goal> = {}): Goal => ({
  id: "goal", name: "Trip", target: eur(1_000_00), saved: eur(0), monthly: eur(100_00), ...changes,
})
/** Sample data with one more expense that leaves exactly this much. */
const leaving = (left: number) => withExpenses(sampleData(), expense(700_00 - left))

describe("Money and calculations", () => {
  it("EC-01: left is exactly zero", () => {
    const summary = monthSummary(leaving(0), TODAY)
    expect(summary).toMatchObject({ left: 0, state: "zero", perDay: null })
    expect(headline(summary, "EUR")).toEqual({ amount: "€0.00", label: "left this month" })
    expect(perDayText(summary, "EUR")).toBeNull()
    expect(messages.leftThisMonth("€0.00")).toBe("€0.00 left this month.")
  })

  it("EC-02: left is below zero", () => {
    const data = withExpenses(sampleData(), expense(740_00, { id: "big" }))
    const summary = monthSummary(data, TODAY)
    expect(summary).toMatchObject({ left: -40_00, state: "over", perDay: null })
    expect(headline(summary, "EUR")).toEqual({ amount: "€40.00", label: "over this month" })
    const after = messageAfter(data, expense(1), TODAY)
    expect(after.action).toBe("seeWhatChanged")
    expect(after.text).toBe(
      "€40.00 over this month. Your Japan goal could cover it, or you can leave it as it is.",
    )
    const noGoals = { ...data, goals: [], goalDeposits: [] }
    expect(messageAfter(withExpenses(noGoals, expense(250_00)), expense(1), TODAY).text).toBe(
      "€40.00 over this month. Here's what changed.",
    )
  })

  it("EC-03: last day of the month", () => {
    const data = emptyData({ incomes: [income(100_00)] })
    const summary = monthSummary(data, "2027-03-31")
    expect(summary).toMatchObject({ daysLeft: 1, perDay: 100_00 })
    expect(headline(summary, "EUR").label).toBe("Left today")
    expect(perDayText(summary, "EUR")).toBeNull()
  })

  it("EC-04: first day of the month", () => {
    const data = monthStartData()
    const summary = monthSummary(data, "2027-03-01")
    expect(summary).toMatchObject({ fixed: 1_147_00, installments: 250_00, goals: 250_00, everyday: 0, daysLeft: 31 })
    expect(lastMonthText(data, "2027-03-01")).toBe("February ended with €205.35 left.")
    const over = withExpenses(data, expense(245_35, { date: "2027-02-10" }))
    expect(lastMonthText(over, "2027-03-01")).toBe("February ended €40.00 over.")
    expect(monthSummary(over, "2027-03-01").left, "nothing is carried over").toBe(1_553_00)
  })

  it("EC-05: expected income hasn't arrived", () => {
    const summary = monthSummary(monthStartData(), "2027-03-07")
    const [expected] = summary.expectedIncome
    expect(summary.income).toBe(3_200_00)
    expect(expected?.late).toBe(false)
    expect(messages.incomeExpected(format(expected?.cents ?? 0, "EUR"), expected?.name ?? "")).toBe(
      "Includes €800.00 still expected from Harrow & Pine",
    )
  })

  it("EC-06: expected income is 3 days late, and can be left out", () => {
    const data = monthStartData()
    const summary = monthSummary(data, "2027-03-08")
    expect(summary.expectedIncome[0]?.late).toBe(true)
    expect(messages.incomeLate("€800.00")).toBe("€800.00 hasn't arrived yet. Leave it out for now?")
    const incomes = data.incomes.map((i) => (i.id === "freelance" ? { ...i, leftOut: [MARCH] } : i))
    const without = monthSummary({ ...data, incomes }, "2027-03-08")
    expect(without).toMatchObject({ income: 2_400_00, expectedIncome: [], left: 753_00 })
    const arrived = withExpenses({ ...data, incomes }, expense(880_00, { kind: "income", linkedTo: "freelance" }, "USD"))
    expect(monthSummary(arrived, TODAY).income, "counts once it arrives").toBe(3_200_00)
  })

  it("EC-07: more income than planned", () => {
    const more = expense(850_00, { kind: "income", linkedTo: "freelance" })
    const summary = monthSummary(withExpenses(monthStartData(), more), TODAY)
    expect(summary.income).toBe(3_250_00)
    expect(summary.higherIncome).toEqual([{ name: "Harrow & Pine", cents: 50_00 }])
    expect(messages.incomeHigher("€50.00", "Harrow & Pine")).toBe("€50.00 more than planned from Harrow & Pine.")
    const extra = expense(30_00, { kind: "income" })
    expect(monthSummary(withExpenses(sampleData(), extra), TODAY).left, "income that wasn't planned").toBe(730_00)
  })

  it("EC-08: no income entered", () => {
    const data = { ...sampleData(), incomes: [], goals: [], goalDeposits: [] }
    const none = { ...data, expenses: data.expenses.filter((e) => e.kind !== "income") }
    const summary = monthSummary(none, TODAY)
    expect(summary).toMatchObject({ state: "noIncome", perDay: null, plansTooHigh: false })
    // 853.00 everyday + 1,085.00 fixed costs paid + 190.00 installments paid
    expect(summary.spent).toBe(2_128_00)
    expect(headline(summary, "EUR")).toEqual({ amount: "€2,128.00", label: "Spent this month" })
    const book = expense(58_00)
    expect(messageAfter(emptyData({ expenses: [book] }), book, TODAY).text).toBe("€58.00 spent this month.")
  })

  it("EC-09: plans are higher than income", () => {
    const data = { ...sampleData(), incomes: [income(1_500_00)] }
    const poorer = { ...data, expenses: data.expenses.filter((e) => e.kind !== "income") }
    const summary = monthSummary(poorer, TODAY)
    expect(summary.plansTooHigh).toBe(true)
    expect([summary.fixed, summary.installments, summary.goals]).toEqual([1_147_00, 250_00, 250_00])
    expect(messages.plansTooHigh).toBe("Your plans add up to more than your income this month")
  })

  it("EC-10: refunds count in the month they arrive", () => {
    const bought = expense(80_00, { date: "2027-02-20", categoryId: "shopping" })
    const back = expense(30_00, { kind: "refund", categoryId: "shopping", linkedTo: bought.id })
    const data = emptyData({ expenses: [bought, back, expense(50_00, { categoryId: "shopping" })] })
    expect(spentByCategory(data, "2027-02").get("shopping")).toBe(80_00)
    expect(spentByCategory(data, MARCH).get("shopping")).toBe(20_00)
  })

  it("EC-11: refund larger than spending", () => {
    const back = expense(20_00, { kind: "refund", categoryId: "shopping" })
    const data = { ...sampleData(), expenses: [back] }
    expect(spentText(spentByCategory(data, MARCH).get("shopping") ?? 0, "EUR")).toBe("€20.00 back")
    expect(capStatus(data, "shopping", MARCH)).toMatchObject({ spent: 0, left: 200_00 })
  })

  it("EC-12: uneven split into payments", () => {
    expect(splitEvenly(100_00, 3)).toEqual([33_33, 33_33, 33_34])
    expect(schedule(plan()).map((p) => p.amount.cents)).toEqual([33_33, 33_33, 33_34])
  })

  it("EC-14: very small amount", () => {
    expect(format(1, "EUR")).toBe("€0.01")
    expect(formatBoth(usd(1), "EUR", DEMO_RATE)).toBe("$0.01 · €0.01")
  })

  it("EC-15: short months and leap years", () => {
    const dates = (firstDate: string) => schedule(plan({ firstDate, payments: 4 })).map((p) => p.date)
    expect(dates("2027-01-31")).toEqual(["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"])
    expect(dates("2028-01-30")).toEqual(["2028-01-30", "2028-02-29", "2028-03-30", "2028-04-30"])
    expect(dates("2027-11-30")).toEqual(["2027-11-30", "2027-12-30", "2028-01-30", "2028-02-29"])
  })
})

describe("Currency", () => {
  it("EC-16: keeps the rate of the day", () => {
    const dinner = expense(22_00, { rate: 11_000 }, "USD")
    const data = { ...emptyData({ expenses: [dinner] }), rate: 12_500 }
    expect(formatBoth(dinner.paid, "EUR", dinner.rate)).toBe("$22.00 · €20.00")
    expect(monthSummary(data, TODAY).everyday).toBe(20_00)
  })

  it("EC-18: main currency changes mid-month", () => {
    const before = sampleData()
    const { data, preview } = changeMainCurrency(before, "USD")
    expect(preview.map((p) => [p.name, format(p.before.cents, "EUR"), format(p.after.cents, "USD")])).toEqual([
      ["Groceries", "€320.00", "$352.00"],
      ["Eating out", "€240.00", "$264.00"],
      ["Rides", "€80.00", "$88.00"],
      ["Shopping", "€200.00", "$220.00"],
      ["Trip to Japan", "€2,600.00", "$2,860.00"],
      ["Rainy day", "€1,000.00", "$1,100.00"],
    ])
    // Not $770.00: each amount converts and rounds first (SDD section 8), and two of them are half a cent.
    expect(monthSummary(data, TODAY)).toMatchObject({ left: 769_99, perDay: 54_99 })
    expect(data.expenses).toEqual(before.expenses)
    expect(changeMainCurrency(data, "EUR").data).toEqual(before)
  })

  it("EC-19: rounding never makes totals differ", () => {
    const shops = ["groceries", "fun", "home", null]
    const expenses = Array.from({ length: 200 }, (_, i) =>
      expense(101 + i * 37, { categoryId: shops[i % 4] ?? null, rate: 10_900 + i }, "USD"),
    )
    const split = expense(10_01, {
      splits: [{ categoryId: "fun", cents: 3_33 }, { categoryId: "home", cents: 3_33 }, { categoryId: "groceries", cents: 3_35 }],
    }, "USD")
    const data = emptyData({ expenses: [...expenses, split] })
    const list = sum(data.expenses.map((e) => expenseCents(e, "EUR")))
    expect(monthSummary(data, TODAY).everyday).toBe(list)
    expect(sum([...spentByCategory(data, MARCH).values()])).toBe(list)
    expect(everydayCents(split, "EUR")).toBe(expenseCents(split, "EUR"))
  })
})

describe("Expenses from the bank", () => {
  const fig = (changes = {}) => expense(38_40, { merchant: "Fig & Ferry", status: "pending", ...changes })

  it("EC-20: a pending payment settles at another amount", () => {
    const result = settle(fig(), 42_00)
    expect(result.message).toBe("Fig & Ferry changed from €38.40 to €42.00")
    expect(result.expense).toMatchObject({ status: "settled", paid: eur(42_00) })
    expect(settle(fig(), 38_40).message).toBeNull()
    const split = fig({ splits: [{ categoryId: "fun", cents: 20_00 }, { categoryId: "home", cents: 18_40 }] })
    expect(settle(split, 42_00).expense.splits?.map((s) => s.cents)).toEqual([20_00, 22_00])
    expect(settle(split, 15_00).expense).toMatchObject({ categoryId: "fun" })
    expect(settle(split, 15_00).expense.splits).toBeUndefined()
  })

  it("EC-21: a pending payment disappears", () => {
    const hold = fig()
    const result = release(withExpenses(sampleData(), hold), hold.id)
    expect(result.message).toBe("A €38.40 hold from Fig & Ferry was released")
    expect(monthSummary(result.data, TODAY).left).toBe(700_00)
    const settled = fig({ status: "settled" })
    expect(release(emptyData({ expenses: [settled] }), settled.id).message).toBeNull()
  })

  it("EC-22: possible duplicate", () => {
    const first = fig()
    const arrival = arrive(withExpenses(sampleData(), first), fig({ merchant: "FIG & FERRY" }))
    expect(arrival.question).toMatchObject({ type: "duplicate", text: "Is this the same as your earlier €38.40?" })
    expect(monthSummary(arrival.data, TODAY).left, "both count until they decide").toBe(623_20)
    expect(findDuplicate([first], fig({ date: "2027-03-17" }))).toBeNull()
    expect(findDuplicate([first], { ...fig(), paid: usd(38_40) })).toBeNull()
    expect(findDuplicate([first], fig({ kind: "refund" }))).toBeNull()
  })

  it("EC-23: added by hand, then arrives", () => {
    const manual = fig({ merchant: "Dinner", source: "manual", status: "settled", note: "With Sam", categoryId: "fun", date: "2027-03-15" })
    const arrival = arrive(withExpenses(sampleData(), manual), fig({ id: "bank" }))
    expect(arrival.question).toMatchObject({ type: "addedByHand", match: { id: manual.id } })
    const joined = joinExpenses(arrival.data, manual.id, "bank")
    expect(monthSummary(joined, TODAY).left).toBe(661_60)
    expect(joined.expenses.find((e) => e.id === "bank")).toMatchObject({
      merchant: "Fig & Ferry", source: "bank", date: TODAY, note: "With Sam", categoryId: "fun", checked: true,
    })
    const hand = (changes: object) => emptyData({ expenses: [{ ...manual, ...changes }] })
    expect(findAddedByHand(hand({ date: "2027-03-14" }), fig()), "4 days apart").toBeNull()
    expect(findAddedByHand(hand({ accountId: "cash" }), fig()), "paid in cash").toBeNull()
  })

  it("EC-24: transfer between own accounts", () => {
    const arrival = arrive(sampleData(), expense(200_00, { merchant: "Quillmere" }))
    expect(arrival.expense.kind).toBe("transfer")
    expect(monthSummary(arrival.data, TODAY).left).toBe(700_00)
    expect(messageAfter(arrival.data, arrival.expense, TODAY).text).toBe("Between your accounts")
  })

  it("EC-25: cash withdrawal", () => {
    const arrival = arrive(sampleData(), expense(60_00, { merchant: "ATM", kind: "withdrawal" }))
    expect(arrival.question).toMatchObject({ text: "Spent or still in your wallet?" })
    const leftWith = (answer?: "spent" | "wallet") => {
      const expenses = arrival.data.expenses.map((e) =>
        answer && e.id === arrival.expense.id ? answerWithdrawal(e, answer) : e,
      )
      return monthSummary({ ...arrival.data, expenses }, TODAY).left
    }
    expect([leftWith(), leftWith("spent"), leftWith("wallet")]).toEqual([640_00, 640_00, 700_00])
  })

  it("EC-29: dated last month", () => {
    const arrival = arrive(sampleData(), expense(12_00, { date: "2027-02-27" }))
    expect(monthSummary(arrival.data, TODAY).left).toBe(700_00)
    expect(monthSummary(arrival.data, TODAY, "2027-02").everyday).toBe(1_359_65)
    expect(messageAfter(arrival.data, arrival.expense, TODAY).text).toBe("Added to February")
  })

  it("EC-30: fixed cost arrives with a new amount", () => {
    const bill = expense(71_00, { merchant: "ELECTRICITY", date: "2027-03-22" })
    const arrival = arrive(sampleData(), bill)
    expect(arrival.question).toMatchObject({
      type: "fixedCostChanged", text: "Electricity was €71.00 instead of €62.00. Use this from now on?",
    })
    expect(monthSummary(arrival.data, "2027-03-22"), "never counted twice").toMatchObject({ fixed: 1_156_00, left: 691_00 })
    const updated = updateFixedCost(arrival.data, "electricity", arrival.expense)
    expect(monthSummary(updated, "2027-03-22").fixed).toBe(1_156_00)
    expect(monthSummary(updated, "2027-03-22", "2027-02").fixed).toBe(1_147_00)
    expect(comingMonths(updated, TODAY)[0]?.fixed).toBe(1_156_00)

    const same = arrive(sampleData(), { ...bill, paid: eur(62_00) })
    expect(same.question).toBeNull()
    expect(monthSummary(same.data, "2027-03-22").left).toBe(700_00)
  })

  it("matches a fixed cost that arrives early to the month it's due", () => {
    const rent = expense(950_00, { merchant: "Rent", date: "2027-03-30" })
    expect(matchFixedCost(sampleData(), rent)?.month).toBe("2027-04")
    const arrival = arrive(sampleData(), rent)
    expect(monthSummary(arrival.data, "2027-03-30").left).toBe(700_00)
    expect(monthSummary(arrival.data, "2027-04-02").fixed).toBe(1_147_00)
  })
})

describe("Categories, caps and goals", () => {
  it("EC-33: category name already exists", () => {
    const categories = [...sampleData().categories, { id: "cafe", name: "Cafés", icon: "coffee" }]
    expect(findSameName(categories, "  GROCERIES ")?.name).toBe("Groceries")
    expect(findSameName(categories, "cafes")?.name).toBe("Cafés")
    expect(findSameName(categories, "Groceries", "groceries"), "renaming itself").toBeUndefined()
    expect(findSameName(categories, "Gifts")).toBeUndefined()
    expect(messages.categoryExists("Groceries")).toBe("You already have Groceries.")
  })

  it("EC-34: deleting a category", () => {
    const split = expense(10_00, { splits: [{ categoryId: "shopping", cents: 6_00 }, { categoryId: "fun", cents: 4_00 }] })
    const before = withExpenses(sampleData(), split)
    expect(isCategoryUsed(before, "shopping")).toBe(true)
    expect(isCategoryUsed(emptyData(), "shopping")).toBe(false)
    const after = deleteCategory(before, "shopping", "fun")
    expect(isCategoryUsed(after, "shopping")).toBe(false)
    expect(after.categories.some((c) => c.id === "shopping")).toBe(false)
    expect(capStatus(after, "shopping", MARCH)).toBeNull()
    expect(after.learned.find((r) => r.merchant === "Paper Lantern Books")?.categoryId).toBe("fun")
    expect(spentByCategory(after, MARCH).get("fun")).toBe(58_00 + 140_00 + 10_00)
    expect(monthSummary(after, TODAY).left).toBe(monthSummary(before, TODAY).left)
  })

  it("EC-35: cap below what's already spent", () => {
    const data = sampleData()
    expect(capWarning(data, "rides", eur(50_00), MARCH)).toBe("You've already spent €92.00 here this month.")
    expect(capWarning(data, "rides", eur(92_00), MARCH)).toBeNull()
    const lower = setCap(data, "rides", eur(50_00), MARCH)
    expect(capStatus(lower, "rides", MARCH)).toMatchObject({ left: -42_00, state: "over" })
    expect(capStatus(lower, "rides", "2027-02")?.cap, "past months keep theirs").toBe(80_00)
  })

  it("EC-36: moving money between caps", () => {
    const data = sampleData()
    expect(capsWithRoom(data, "rides", MARCH).map((c) => [c.categoryId, c.left])).toEqual([
      ["groceries", 122_00], ["eating-out", 34_00], ["shopping", 60_00],
    ])
    const moved = moveCap(data, "groceries", "rides", 12_00, MARCH)
    if (!moved) throw new Error("should have moved")
    expect(capStatus(moved, "rides", MARCH)).toMatchObject({ cap: 92_00, left: 0, state: "close" })
    expect(capStatus(moved, "groceries", MARCH)).toMatchObject({ cap: 308_00, left: 110_00 })
    expect(capStatus(moved, "rides", "2027-04")?.cap, "this month only").toBe(80_00)
    expect(moveCap(data, "shopping", "rides", 60_01, MARCH)).toBeNull()

    const full = withExpenses(
      data,
      expense(122_00, { categoryId: "groceries" }),
      expense(34_00, { categoryId: "eating-out" }),
      expense(60_00, { categoryId: "shopping" }),
    )
    expect(capsWithRoom(full, "rides", MARCH), "offer to raise the cap or leave it").toEqual([])
  })

  it("EC-37: goal date in the past or this month", () => {
    expect(["2027-02-28", "2027-03-31", "2027-04-01"].map((d) => isGoalDateValid(d, TODAY))).toEqual([false, false, true])
    expect(messages.goalDateTooEarly).toBe("Choose a date after this month.")
  })

  it("EC-38: goal behind schedule", () => {
    const behind = goal({ target: eur(1_440_00), monthly: eur(200_00), date: "2027-09-30" })
    expect(goalStatus(behind, TODAY)).toMatchObject({ state: "behind", extraMonthly: 40_00, estimatedMonth: "2027-11" })
    expect(goalAdvice(behind, TODAY)).toBe("€40.00 more a month would keep September.")
    const missed = goal({ date: "2027-03-31" })
    expect(goalStatus(missed, TODAY)).toMatchObject({ state: "behind", extraMonthly: null })
    expect(goalAdvice(missed, TODAY)).toBe("Choose a later date to keep going.")
    expect(goalStatus(goal({ monthly: eur(0) }), TODAY).estimatedMonth).toBeNull()
  })

  it("EC-39: goal lowered below what's saved", () => {
    const lowered = goal({ target: eur(500_00), saved: eur(640_00), date: "2027-09-30" })
    expect(goalStatus(lowered, TODAY)).toMatchObject({ state: "reached", toGo: 0 })
    expect(comingMonths(emptyData({ goals: [lowered] }), TODAY)[0]?.goals).toBe(0)
  })
})

describe("Installments", () => {
  const data = sampleData()
  const sofa = data.installments.find((i) => i.id === "sofa") as Installment
  const refund = (cents: number) => expense(cents, { merchant: "Sofa", kind: "refund" })
  const withPlan = (installment: Installment, expenses: AppData["expenses"]) => ({
    ...data,
    installments: data.installments.map((i) => (i.id === installment.id ? installment : i)),
    expenses: [...data.expenses, ...expenses],
  })

  it("EC-40: a refund reduces the last payments first", () => {
    const some = refundInstallment(sofa, refund(150_00))
    expect(schedule(some.installment).filter((p) => !p.paid).map((p) => p.amount.cents)).toEqual([100_00, 50_00])
    expect(monthSummary(withPlan(some.installment, some.expenses), TODAY).left, "this month stays the same").toBe(700_00)

    const all = refundInstallment(sofa, refund(600_00))
    expect(leftToPay(all.installment).cents).toBe(0)
    expect(all.installment.state).toBe("done")
    expect(sum(all.expenses.map((e) => e.paid.cents))).toBe(600_00)
    expect(monthSummary(withPlan(all.installment, all.expenses), TODAY).left, "the rest is money back").toBe(1_000_00)
  })

  it("EC-41: a late payment still counts", () => {
    const late = { ...sofa, paid: 2 }
    const without = { ...withPlan(late, []), expenses: data.expenses.filter((e) => e.id !== "2027-03-sofa") }
    expect(latePayments(late, TODAY).map((p) => p.number)).toEqual([3])
    expect(latePayments(sofa, TODAY)).toEqual([])
    expect(monthSummary(without, TODAY)).toMatchObject({ installments: 250_00, left: 700_00 })
    expect(messages.installmentLate("Sofa")).toBe("The sofa payment hasn't gone through yet.")

    // It arrives in April, and still belongs to March.
    const recorded = recordPayment(late, expense(100_00, { date: "2027-04-02" }))
    const april = {
      ...without,
      installments: without.installments.map((i) => (i.id === "sofa" ? recorded.installment : i)),
      expenses: [...without.expenses, recorded.expense],
    }
    expect(monthSummary(april, "2027-04-02", MARCH).installments).toBe(250_00)
    expect(monthSummary(april, "2027-04-02").installments).toBe(190_00)
  })

  it("EC-42: payments with an extra cost", () => {
    const cost = costOf({ total: eur(600_00), payments: 6, each: eur(105_00) })
    expect(cost).toEqual({ total: eur(630_00), extra: eur(30_00) })
    expect(messages.extraCost(format(cost.extra.cents, "EUR"))).toBe("€30.00 more than paying at once")
    expect(schedule(plan({ total: eur(600_00), payments: 6, each: eur(105_00) })).every((p) => p.amount.cents === 105_00)).toBe(true)
  })

  it("EC-43: one payment works as a normal purchase", () => {
    const result = tryPurchase(data, { price: eur(200_00), payments: 1, firstMonth: "2027-04" }, TODAY)
    expect(result.months.slice(0, 2).map((m) => m.after)).toEqual([1_413_00, 1_613_00])
    expect(result).toMatchObject({ result: "fits", tightest: { month: "2027-04" } })
  })

  it("counts the first payment this month, and never toward a cap", () => {
    const bike = expense(129_00, { merchant: "Halden Cycles", categoryId: "shopping" })
    const { installment, expense: first } = payInInstallments(bike, 3)
    const after = { ...withExpenses(data, first), installments: [...data.installments, installment] }
    expect(monthSummary(after, TODAY)).toMatchObject({ installments: 293_00, everyday: 853_00, left: 657_00 })
    expect(capStatus(after, "shopping", MARCH)?.spent).toBe(140_00)
  })

  it("counts a planned purchase in the coming months only", () => {
    const planned = plannedInstallment("bike", "Bike", { price: eur(600_00), payments: 6, firstMonth: "2027-04" })
    const after = { ...data, installments: [...data.installments, planned] }
    expect(monthSummary(after, TODAY).left).toBe(700_00)
    expect(comingMonths(after, TODAY)[0]?.before).toBe(1_513_00)
  })
})
