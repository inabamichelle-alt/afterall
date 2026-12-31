import { describe, expect, it } from "vitest"
import { messages } from "../content/messages"
import { questions } from "../content/questions"
import { sampleData } from "../data/sample"
import { nothing, spent, withSpending } from "../data/scenarios"
import { readSaved, startingPoint } from "../state/storage"
import { accountName, connect, connectedBanks, disconnect, methodOf } from "./accounts"
import { cutsIn } from "./advice"
import { answer, searchQuestions } from "./assistant"
import { capsIn, capStatus, changeMainCurrency, messageAfter, monthSummary, moveCap, removeCap, setCap, soonText, usualIn } from "./budget"
import { changeCategory, deleteCategory } from "./categories"
import { addByHand } from "./changes"
import {
  addGoal, changeGoal, deleteGoal, goalAmountIn, goalLine, goalStatus, keepGoal, laterDate, moveGoal, spendGoal, suggestedMonthly, thisMonthFor,
} from "./goals"
import { format } from "./money"
import { initialsOf } from "./names"
import { happenedThisMonth, listed, removeFixedCost, saveFixedCost, saveIncome } from "./plans"
import type { AppData } from "./types"

const TODAY = "2027-03-18"
const MARCH = "2027-03"
const APRIL = "2027-04"
const eur = (cents: number) => ({ cents, currency: "EUR" as const })
const data = sampleData()
const left = (of: AppData, month = MARCH) => monthSummary(of, TODAY, month).left
const goalOf = (of: AppData, id: string) => of.goals.find((g) => g.id === id)!

describe("Fixed costs and income (UC-36)", () => {
  const rent = data.fixedCosts.find((c) => c.name.startsWith("Rent"))!
  const electricity = data.fixedCosts.find((c) => c.name === "Electricity")!
  const dearer = saveFixedCost(data, rent.id, { name: rent.name, day: rent.day, amount: eur(rent.amount.cents + 50_00) }, APRIL)

  it("changes from next month, and leaves this month and the past alone", () => {
    expect(left(dearer)).toBe(left(data))
    expect(monthSummary(dearer, TODAY, APRIL).fixed).toBe(monthSummary(data, TODAY, APRIL).fixed + 50_00)
    expect(monthSummary(dearer, TODAY, "2027-02").fixed).toBe(monthSummary(data, TODAY, "2027-02").fixed)
  })

  it("shows one line for each, in the same place", () => {
    const lines = listed(dearer.fixedCosts, TODAY)
    expect(lines.map((l) => l.item.name)).toEqual(data.fixedCosts.map((c) => c.name))
    const line = lines.find((l) => l.item.name === rent.name)!
    expect(line.now?.amount).toEqual(rent.amount)
    // Changing it again replaces the version that hasn't started.
    const again = saveFixedCost(dearer, line.item.id, { name: rent.name, day: 3, amount: eur(900_00) }, APRIL)
    expect(again.fixedCosts).toHaveLength(dearer.fixedCosts.length)
    expect(listed(again.fixedCosts, TODAY).find((l) => l.item.name === rent.name)?.item).toMatchObject({ day: 3, from: APRIL })
  })

  it("changes this month too, when it isn't paid yet", () => {
    expect(happenedThisMonth(data, rent.id, TODAY)).toBe(true)
    expect(happenedThisMonth(data, electricity.id, TODAY)).toBe(false)
    const lower = saveFixedCost(data, electricity.id, { name: "Electricity", day: 22, amount: eur(electricity.amount.cents - 10_00) }, MARCH)
    expect(left(lower)).toBe(left(data) + 10_00)
  })

  it("stops from a month on", () => {
    const without = removeFixedCost(data, rent.id, APRIL)
    expect(left(without)).toBe(left(data))
    expect(monthSummary(without, TODAY, APRIL).fixed).toBe(monthSummary(data, TODAY, APRIL).fixed - rent.amount.cents)
    expect(listed(without.fixedCosts, TODAY).find((l) => l.item.id === rent.id)?.item.until).toBe(MARCH)
    expect(listed(without.fixedCosts, "2027-04-02").some((l) => l.item.id === rent.id)).toBe(false)
  })

  it("UC-41: works from nothing, without a bank or a goal", () => {
    const income = saveIncome(nothing(), null, { name: "Studio Belmar", amount: eur(1_000_00), day: 1 }, MARCH)
    const both = saveFixedCost(income, null, { name: "Rent", amount: eur(400_00), day: 2 }, MARCH)
    const summary = monthSummary(both, TODAY)
    expect(summary).toMatchObject({ income: 1_000_00, fixed: 400_00, goals: 0, left: 600_00, expectedIncome: [] })
  })
})

describe("Goals", () => {
  const input = { name: "A new bike", target: eur(600_00), saved: eur(0), monthly: eur(100_00), date: "" }

  it("UC-29: counts from the month it starts", () => {
    const now = addGoal(data, "bike", input, MARCH, TODAY)
    expect(left(now)).toBe(600_00)
    expect(thisMonthFor(now, "bike", TODAY)).toEqual(eur(100_00))
    const later = addGoal(data, "bike", input, "2027-06", TODAY)
    expect(left(later)).toBe(700_00)
    expect(goalAmountIn(goalOf(later, "bike"), "2027-05", TODAY)).toBe(0)
    expect(goalAmountIn(goalOf(later, "bike"), "2027-06", TODAY)).toBe(100_00)
    expect(goalLine(goalOf(later, "bike"), TODAY)).toContain("Saving starts in June")
  })

  it("suggests an amount that reaches it, and never a cent too little", () => {
    expect(suggestedMonthly(600_00, APRIL, "2027-09-30")).toBe(100_00)
    const monthly = suggestedMonthly(100_00, APRIL, "2027-06-30")!
    expect(monthly * 3).toBeGreaterThanOrEqual(100_00)
    expect(suggestedMonthly(600_00, APRIL, "")).toBeNull()
  })

  it("UC-32: deleting gives back everything saved, and keeps the past", () => {
    const without = deleteGoal(data, "japan", TODAY)
    const summary = monthSummary(without, TODAY)
    expect(summary.left).toBe(2_100_00)
    expect(summary.freed).toBe(1_200_00)
    expect(summary.income + summary.freed - summary.fixed - summary.installments - summary.goals - summary.everyday).toBe(summary.left)
    // It isn't there again next month.
    expect(monthSummary(without, "2027-04-01").freed).toBe(0)
    expect(monthSummary(without, TODAY, "2027-02").goals).toBe(monthSummary(data, TODAY, "2027-02").goals)
    expect(without.goals.map((g) => g.id)).toEqual(["rainy-day"])
  })

  it("UC-32: a new monthly amount starts when it is chosen", () => {
    const japan = goalOf(data, "japan")
    const wanted = { name: japan.name, target: japan.target, saved: japan.saved, monthly: eur(250_00), date: japan.date! }
    expect(left(changeGoal(data, "japan", wanted, APRIL, TODAY))).toBe(700_00)
    expect(left(changeGoal(data, "japan", wanted, MARCH, TODAY))).toBe(650_00)
  })

  it("UC-30: behind schedule says so, and offers a later date that works", () => {
    const behind = { ...goalOf(data, "japan"), date: "2027-05-15" }
    expect(goalStatus(behind, TODAY).state).toBe("behind")
    const date = laterDate(behind, TODAY)!
    expect(goalStatus({ ...behind, date }, TODAY).state).toBe("onTrack")
  })

  it("UC-31: a reached goal stays, is spent, or moves to another one", () => {
    const reached = { ...data, goals: data.goals.map((g) => (g.id === "japan" ? { ...g, saved: g.target } : g)) }
    expect(goalStatus(goalOf(reached, "japan"), TODAY).state).toBe("reached")
    expect(goalLine(goalOf(keepGoal(reached, "japan"), "japan"), TODAY)).toBe("Reached. The money stays here.")
    expect(spendGoal(reached, "japan").goals.map((g) => g.id)).toEqual(["rainy-day"])
    // What was set aside this month was really set aside.
    expect(left(spendGoal(reached, "japan"))).toBe(left(reached))
    const moved = moveGoal(reached, "japan", "rainy-day")
    expect(goalOf(moved, "rainy-day").saved.cents).toBe(640_00 + 2_600_00)
    expect(moved.goals).toHaveLength(1)
  })
})

describe("Limits", () => {
  it("UC-26: sets, changes and removes one, from this month on", () => {
    const more = setCap(data, "groceries", eur(400_00), MARCH)
    expect(capStatus(more, "groceries", MARCH)?.cap).toBe(400_00)
    expect(capStatus(more, "groceries", "2027-02")?.cap).toBe(320_00)
    const without = removeCap(data, "groceries", MARCH)
    expect(capStatus(without, "groceries", MARCH)).toBeNull()
    expect(capStatus(without, "groceries", "2027-02")?.cap).toBe(320_00)
    expect(capsIn(without, MARCH).map((c) => c.categoryId)).not.toContain("groceries")
  })

  it("shows usual spending as a guide, or nothing without a history", () => {
    expect(usualIn(data, "groceries", TODAY)).toBeGreaterThan(0)
    expect(usualIn(nothing(), "groceries", TODAY)).toBeNull()
  })

  it("UC-28: moves for this month only, and the total of the limits stays", () => {
    const total = (of: AppData, month: string) => capsIn(of, month).reduce((sum, cap) => sum + cap.cap, 0)
    const room = capStatus(data, "shopping", MARCH)!.left
    const moved = moveCap(data, "shopping", "eating-out", Math.min(room, 10_00), MARCH)!
    expect(total(moved, MARCH)).toBe(total(data, MARCH))
    expect(capsIn(moved, APRIL)).toEqual(capsIn(data, APRIL))
    expect(moveCap(data, "shopping", "eating-out", room + 1, MARCH)).toBeNull()
  })

  it("UC-45: says nothing about a limit when that is off", () => {
    const over = spent("over-limit", "Fig & Ferry", 400_00, { categoryId: "eating-out" })
    const on = withSpending(over)
    expect(messageAfter(on, over, TODAY)).toMatchObject({ action: "moveFromAnother", categoryId: "eating-out" })
    const off = { ...on, notifications: { ...on.notifications, limits: false } }
    expect(messageAfter(off, over, TODAY).action).not.toBe("moveFromAnother")
  })
})

describe("Accounts (UC-35)", () => {
  it("disconnecting keeps or removes past expenses, never the plan", () => {
    const kept = disconnect(data, "ostrel", true)
    expect(kept.expenses).toEqual(data.expenses)
    expect(connectedBanks(kept).map((a) => a.id)).toEqual(["quillmere"])
    const removed = disconnect(data, "ostrel", false)
    expect(removed.expenses.some((e) => e.accountId === "ostrel" && e.source === "bank" && e.kind === "everyday")).toBe(false)
    expect(removed.expenses.filter((e) => e.source === "manual")).toEqual(data.expenses.filter((e) => e.source === "manual"))
    const { income, fixed, installments, goals } = monthSummary(data, TODAY)
    expect(monthSummary(removed, TODAY)).toMatchObject({ income, fixed, installments, goals })
    // Connecting it again doesn't make a second one.
    expect(connect(kept, "ostrel", `${TODAY}T14:20`).accounts).toHaveLength(data.accounts.length)
  })

  it("adds an expense paid by card or transfer without a bank", () => {
    const paid = { merchant: "Tiny Records", paid: eur(10_00), date: TODAY, time: "", categoryId: "fun", note: "" }
    const card = addByHand(nothing(), "x", { ...paid, accountId: "other", method: "card" })
    expect(card.expenses).toHaveLength(1)
    expect(methodOf(card.expenses[0]!, card)).toBe("card")
    expect(accountName(card, "other")).toBe("Another account")
  })
})

describe("Categories (UC-37) and the main currency (UC-38)", () => {
  it("EC-34: deleting moves the expenses and what was learned, and drops the limit", () => {
    const after = deleteCategory(data, "groceries", "home")
    expect(after.expenses.some((e) => e.categoryId === "groceries")).toBe(false)
    expect(after.learned.some((r) => r.categoryId === "groceries")).toBe(false)
    expect(after.caps.some((c) => c.categoryId === "groceries")).toBe(false)
    expect(left(after)).toBe(700_00)
  })

  it("renames and changes the icon, and nothing else", () => {
    const after = changeCategory(data, "groceries", " Food ", "sprout")
    expect(after.categories.find((c) => c.id === "groceries")).toEqual({ id: "groceries", name: "Food", icon: "sprout" })
    expect(after.expenses).toEqual(data.expenses)
  })

  it("EC-18: previews every limit and goal, and keeps what was paid", () => {
    const { data: after, preview } = changeMainCurrency(data, "USD")
    expect(preview).toHaveLength(data.caps.length + data.goals.length)
    expect(after.expenses).toEqual(data.expenses)
    expect(preview.every((line) => line.after.currency === "USD" && Number.isInteger(line.after.cents))).toBe(true)
  })
})

describe("Payments in the next 3 days (UC-45)", () => {
  it("counts today and 3 days from now, and nothing after", () => {
    expect(soonText(data, "2027-03-18")).toBeNull()
    expect(soonText(data, "2027-03-19")).toBe("Electricity, €62.00, is due on 22 March.")
    expect(soonText(data, "2027-03-22")).toBe("2 payments in the next 3 days, €122.00 in total.")
    const off = { ...data, notifications: { ...data.notifications, payments: false } }
    expect(soonText(off, "2027-03-22")).toBeNull()
  })
})

describe("My account", () => {
  it.each([["Alex Moreau", "AM"], ["alex", "A"], ["  ", ""], ["Ana de la Cruz", "AC"], ["Élodie Ødegaard", "ÉØ"], ["李 小龍", "李小"]])("%s shows %s", (name, initials) => {
    expect(initialsOf(name)).toBe(initials)
  })

  it("adds the new parts to data saved before Phase 6, and keeps every change", () => {
    const { profile: _profile, notifications: _notifications, ...before } = startingPoint().data
    const old = { ...startingPoint(), version: 3, hidden: true, data: { ...before, mainCurrency: "USD" } }
    const saved = readSaved(JSON.stringify(old))
    expect(saved).toMatchObject({ hidden: true, data: { mainCurrency: "USD", notifications: { goals: true } } })
    expect(saved?.data.expenses).toHaveLength(before.expenses.length)
  })
})

describe("Help (UC-43 and UC-44)", () => {
  const says = (text: string, of = data) => answer(text, of, TODAY)

  it("answers each question of the FAQ with its own answer", () => {
    // Without data, no question has an answer with amounts.
    for (const q of questions) expect([q.question, says(q.question, nothing()).text]).toEqual([q.question, q.answer])
  })

  // Asked the way people ask, not with the words of the FAQ.
  it.each([
    ["my bank wont connect", "connect-fails"],
    ["a transaction is missing", "not-updated"],
    ["I was charged twice??", "duplicate"],
    ["is it safe to use", "safe"],
    ["do you sell my data", "data"],
    ["how do I rename a category", "edit-categories"],
    ["i got my money back from a shop", "refund"],
    ["I'm a freelancer with irregular income", "irregular"],
    ["how do I change my rent", "change-income"],
    ["can I turn off notifications", "notifications"],
    ["are you a robot", "assistant"],
    ["overspent this month help", "over"],
    ["how to pay off my installments early", "pay-off"],
    ["credit card bill", "credit-card"],
    ["how do i chnage a catgory that is wrong", "wrong-category"],
    ["how do I delete a goal", "goal-change"],
    ["how do I reduce my limit for fun", "limit-change"],
    ["I lost my job, what now", "income-drops"],
    ["I can't pay my electricity bill", "cant-pay"],
    ["how do I stop impulse buying", "impulse"],
    ["can I export to excel", "export"],
  ])("understands: %s", (text, id) => {
    expect(says(text).text).toBe(questions.find((q) => q.id === id)?.answer)
  })

  it("answers from their own numbers", () => {
    expect(says("How much do I have left?").text).toBe("You have €700.00 left this month. About €50.00 a day until 31 March.")
    expect(says("how much is left in groceries").text).toMatch(/^Groceries: €[\d.,]+ spent this month\. €[\d.,]+ left of its limit\.$/)
    expect(says("how is my japan goal going").text).toContain("€1,200.00 to go.")
    expect(says("what is my next payment").text).toBe("Your next payment is Electricity, €62.00 on 22 March.")
    expect(says("how much is left", nothing()).text).toContain("income first")
  })

  it.each([
    "How can I optimize my budget so I have more money left for investments?",
    "how can i invest more each month",
    "how much can I invest every month?",
    "I want to invest, where can I cut costs?",
  ])("shows how to free money for investing: %s", (text) => {
    const { text: words, points = [] } = says(text)
    expect(words).toContain("What to invest in is your choice")
    expect(points).toContain("Eating out: from about €296.00 to €240.00 a month, your own limit. €56.00 less.")
    expect(points).toContain("Shopping: from about €90.00 to €75.00 a month. €15.00 less.")
    // Health is never a place to cut.
    expect(points.join()).not.toContain("Health:")
  })

  it.each([
    "where can I cut costs", "how do i save more money", "how to reduce my expenses", "which expenses should I cut first",
    "how much should I decrease in each category", "I spend too much, what can I do", "help me optimise my spending",
  ])("gives amounts for each category: %s", (text) => {
    const cuts = cutsIn(data, TODAY)
    const total = cuts.reduce((sum, cut) => sum + cut.less, 0)
    expect(cuts.every((cut) => cut.usual - cut.less === cut.aim && cut.aim > 0)).toBe(true)
    expect(says(text).points).toContain(messages.cutsTogether(format(total, "EUR"), format(total * 12, "EUR")))
  })

  it("answers about one category, one month and the whole budget with real amounts", () => {
    expect(says("i want to save money on groceries").text).toBe(
      "Groceries: from about €370.00 to €320.00 a month, your own limit. €50.00 less. That's €600.00 in a year.",
    )
    expect(says("what did I spend in january").text).toMatch(/^In January you spent €/)
    expect(says("How much should I save each month?").text).toContain("€640.00 a month. Your goals take €250.00 now, about 8%.")
    expect(says("is my rent too high").text).toContain("Rent takes about 30% of yours.")
    for (const q of ["What is my biggest expense", "which subscriptions can I cancel"]) expect(says(q).points?.length).toBeGreaterThan(1)
  })

  it("every question it offers to go on with has an answer", () => {
    const offered = questions.flatMap((q) => says(q.question).ask ?? [])
    expect(offered.length).toBeGreaterThan(5)
    for (const text of offered) expect([text, says(text).text]).not.toEqual([text, messages.assistantUnknown])
  })

  it("never says whether to buy, and gives no investment advice", () => {
    expect(says("Should I buy a new phone?").text).toContain("your choice")
    expect(says("can I afford a car").link?.to).toBe("/coming-up/try")
    expect(says("which stocks should I buy").text).toContain("can't say what to invest in")
    for (const text of ["What should I invest in?", "should I invest in crypto", "is it a good time to invest", "how much tax will I pay"])
      expect([text, says(text).points]).toEqual([text, undefined])
  })

  it("says when it doesn't know", () => {
    expect(says("how do I cook pasta").text).toMatch(/^I don't have an answer/)
    expect(says("???").text).toMatch(/^I don't have an answer/)
    expect(says("hello").text).toBe("Hello. What would you like to know?")
    expect(says("Thank you!").text).toBe("You're welcome.")
  })

  it("finds questions while the word is still being typed", () => {
    expect(searchQuestions("refu").map((q) => q.id)).toContain("refund")
    expect(searchQuestions("zzz")).toEqual([])
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length)
  })
})
