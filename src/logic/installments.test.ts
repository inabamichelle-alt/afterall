import { describe, expect, it } from "vitest"
import { sampleData } from "../data/sample"
import { readPayments } from "./amountInput"
import { arrive, questionFor, receive } from "./bank"
import { capStatus, comingMonths, commitments, monthSummary, nextPayments, stillToPay } from "./budget"
import { canEdit, canSort } from "./changes"
import {
  backToOnePayment, canPayInInstallments, checkEach, endMonth, finishedText, latePayments, leftToPay, payOff, payOffId,
  purchaseOf, removePlan, schedule, startInstallments, takeOffPayments,
} from "./installments"
import { sum } from "./money"
import { countedCents, findSpending, noFilters } from "./spending"
import { MARCH, TODAY, eur, expense, usd, withExpenses } from "./testing"
import { addPlan, plannedInstallment, plannedOnce, tryPurchase } from "./tryPurchase"
import type { AppData, Installment } from "./types"

const data = sampleData()
const plan = (from: AppData, id: string) => from.installments.find((i) => i.id === id) as Installment
const left = (from: AppData) => monthSummary(from, TODAY).left
const before = (from: AppData) => comingMonths(from, TODAY).map((m) => m.before)
/** Everything the list of March shows must be what Home counts. */
const listed = (from: AppData) => sum(findSpending(from, { ...noFilters, year: "2027", month: "03" }).map((e) => countedCents(e, from)))
const TARN = "2027-03-23"

describe("UC-25: pay off early", () => {
  it("counts the sofa this month, and frees the next ones", () => {
    const after = payOff(data, "sofa", TODAY)
    expect(left(after)).toBe(400_00)
    expect(before(after).slice(0, 4)).toEqual([1_713_00, 1_713_00, 1_713_00, 1_713_00])
    expect(leftToPay(plan(after, "sofa")).cents).toBe(0)
    expect(schedule(plan(after, "sofa"))).toHaveLength(3)
    expect(endMonth(plan(after, "sofa"))).toBe(MARCH)
    expect(stillToPay(after, TODAY)).toBe(780_00)
    expect(listed(after) - listed(data)).toBe(300_00)
  })

  it("can take the month over", () => {
    expect(left(payOff(data, "laptop", TODAY))).toBe(-20_00)
  })

  it("changes nothing this month for a last payment that already counted", () => {
    const after = payOff(data, "coat", TODAY)
    expect(left(after)).toBe(700_00)
    expect(nextPayments(after, TODAY).some((c) => c.id === "coat")).toBe(false)
  })

  it("does nothing the second time", () => {
    const once = payOff(data, "sofa", TODAY)
    expect(payOff(once, "sofa", TODAY)).toBe(once)
  })

  it("is one record when the bank sends it too", () => {
    const paid = payOff(data, "sofa", TODAY)
    const arrival = arrive(paid, expense(300_00, { merchant: "Sofa", date: "2027-03-20" }))
    expect(left(arrival.data)).toBe(400_00)
    expect(arrival.data.expenses).toHaveLength(paid.expenses.length)
    expect(arrival.expense).toMatchObject({ id: payOffId("sofa"), source: "bank" })
  })

  it("can't be edited or sorted as an expense", () => {
    const record = payOff(data, "sofa", TODAY).expenses.at(-1)!
    expect([canEdit(record), canSort(record)]).toEqual([false, false])
  })
})

describe("UC-22: from an expense to an installment, and back", () => {
  const after = startInstallments(data, TARN, 3)

  it("counts the first payment this month, and the next ones later", () => {
    // 102.00 leaves everyday spending, and 34.00 joins the installments.
    expect(monthSummary(after, TODAY)).toMatchObject({ installments: 284_00, everyday: 751_00, left: 768_00 })
    expect(before(after).slice(0, 3)).toEqual([1_579_00, 1_579_00, 1_613_00])
    expect(capStatus(after, "shopping", MARCH)?.spent).toBe(38_00)
  })

  it("goes back to exactly what it was", () => {
    const back = backToOnePayment(after, `installment-${TARN}`)
    expect(back.installments).toEqual(data.installments)
    expect(back.expenses).toEqual(data.expenses)
  })

  it("stays as it is with one payment", () => {
    expect(startInstallments(data, TARN, 1)).toBe(data)
    expect(startInstallments(data, TARN, 25)).toBe(data)
  })

  it("is only for this month's spending", () => {
    const can = (id: string) => canPayInInstallments(data.expenses.find((e) => e.id === id)!, TODAY)
    expect([can(TARN), can("2027-03-rent"), can("2027-02-7")]).toEqual([true, false, false])
  })

  it("can't go back once more was paid", () => {
    const next = arrive(after, expense(34_00, { merchant: "Tarn & Tassel", date: "2027-04-17" })).data
    expect(plan(next, `installment-${TARN}`).paid).toBe(2)
    expect(purchaseOf(next, plan(next, `installment-${TARN}`))).toBeNull()
  })

  it("follows a pending purchase that settles or is released", () => {
    const held = startInstallments(withExpenses(data, expense(129_00, { id: "hold", merchant: "Halden Cycles", status: "pending" })), "hold", 3)
    const same = receive(held, { type: "settles", id: "hold", cents: 129_00 })
    expect(same.message).toBeNull()
    expect(left(same.data)).toBe(left(held))
    const more = receive(held, { type: "settles", id: "hold", cents: 150_00 })
    expect(more.message).toBe("Halden Cycles changed from €129.00 to €150.00")
    expect(schedule(plan(more.data, "installment-hold")).map((p) => p.amount.cents)).toEqual([50_00, 50_00, 50_00])
    expect(left(more.data)).toBe(650_00)
    const gone = receive(held, { type: "released", id: "hold" })
    expect(gone.message).toBe("A €129.00 hold from Halden Cycles was released")
    expect([left(gone.data), gone.data.installments.length]).toEqual([700_00, 3])
  })

  it("is one record when the bank sends a purchase that was added by hand", () => {
    const byHand = startInstallments(withExpenses(data, expense(129_00, { id: "by-hand", merchant: "Halden Cycles", source: "manual" })), "by-hand", 3)
    const arrival = arrive(byHand, expense(129_00, { merchant: "Halden Cycles" }))
    expect(left(arrival.data)).toBe(657_00)
    expect(arrival.data.expenses).toHaveLength(byHand.expenses.length)
  })
})

describe("Payments from the bank", () => {
  it("matches the last coat payment, and says so", () => {
    const arrival = arrive(data, expense(66_00, { merchant: "Winter coat", accountId: "quillmere" }, "USD"))
    const coat = plan(arrival.data, "coat")
    expect(coat.state).toBe("done")
    expect(left(arrival.data)).toBe(700_00)
    expect(finishedText(coat, arrival.data)).toBe("That was the last payment for your winter coat. €60.00 a month is free again.")
  })

  it("EC-41: matches a late payment to the month it was due", () => {
    const late = {
      ...data,
      installments: data.installments.map((i) => (i.id === "sofa" ? { ...i, paid: 2 } : i)),
      expenses: data.expenses.filter((e) => e.id !== "2027-03-sofa"),
    }
    expect(left(late)).toBe(700_00)
    const arrival = arrive(late, expense(100_00, { merchant: "Sofa", date: "2027-04-02" }))
    expect(arrival.expense.forMonth).toBe(MARCH)
    expect(latePayments(plan(arrival.data, "sofa"), "2027-04-02")).toEqual([])
    expect(monthSummary(arrival.data, "2027-04-02").installments).toBe(190_00)
  })

  it("leaves another amount, or a payment that is far away, as an expense", () => {
    expect(arrive(data, expense(99_00, { merchant: "Sofa" })).expense.kind).toBe("everyday")
    expect(arrive(data, expense(100_00, { merchant: "Sofa" })).expense.kind).toBe("everyday") // due 12 April
  })
})

describe("EC-40: a refund on something paid in installments", () => {
  const paying = startInstallments(data, TARN, 3)
  const arrival = arrive(paying, expense(102_00, { id: "back", merchant: "Tarn & Tassel", kind: "refund", linkedTo: TARN, checked: false }))

  it("asks first, and counts as money back until then", () => {
    expect(questionFor(arrival.data, arrival.expense)).toMatchObject({
      type: "installmentRefund",
      text: "Take this off your Tarn & Tassel payments?",
    })
    expect(left(arrival.data)).toBe(870_00)
  })

  it("cancels the payments to come, and the rest is money back", () => {
    const after = takeOffPayments(arrival.data, `installment-${TARN}`, "back")
    expect(leftToPay(plan(after, `installment-${TARN}`)).cents).toBe(0)
    expect(before(after)).toEqual(before(data))
    // 768.00 with the first payment of 34.00, and those 34.00 come back.
    expect(left(after)).toBe(802_00)
    expect(sum(after.expenses.filter((e) => e.id.startsWith("back")).map((e) => e.paid.cents))).toBe(102_00)
  })

  it("asks nothing about other refunds", () => {
    const normal = arrive(data, expense(102_00, { merchant: "Tarn & Tassel", kind: "refund", linkedTo: TARN, checked: false }))
    expect(questionFor(normal.data, normal.expense)).toBeNull()
  })
})

describe("Planned purchases", () => {
  const bike = plannedInstallment("plan-1", "Bike", { price: eur(600_00), payments: 6, firstMonth: "2027-04" })

  it("counts the bike from April, and can be removed", () => {
    const after = addPlan(data, bike)
    expect([left(after), before(after)[0], stillToPay(after, TODAY)]).toEqual([700_00, 1_513_00, 1_080_00])
    expect(removePlan(after, "plan-1").installments).toEqual(data.installments)
    expect(removePlan(after, "sofa"), "only planned ones").toEqual(after)
  })

  it("becomes active when its first month starts", () => {
    const after = addPlan(data, bike)
    expect(commitments(after, "2027-04").some((c) => c.id === "plan-1")).toBe(true)
    expect(stillToPay(after, "2027-04-01") - stillToPay(data, "2027-04-01")).toBe(600_00)
  })

  it("ER-11: a payment later this month counts now", () => {
    const after = addPlan(data, plannedOnce("plan-1", "Tickets", eur(50_00), "2027-03-25"))
    expect(left(after)).toBe(650_00)
    expect(nextPayments(after, TODAY).map((c) => c.name).slice(0, 3)).toEqual(["Electricity", "Winter coat", "Tickets"])
    expect(left(addPlan(data, plannedOnce("plan-1", "Tickets", eur(50_00), "2027-04-02")))).toBe(700_00)
  })

  it("tries a purchase in dollars, with an extra cost, and over a new year", () => {
    const dollars = tryPurchase(data, { price: usd(660_00), payments: 6, firstMonth: "2027-04" }, TODAY)
    expect(dollars.tightest.after).toBe(1_513_00)
    const extra = tryPurchase(data, { price: eur(600_00), payments: 6, firstMonth: "2027-04", each: eur(105_00) }, TODAY)
    expect(extra.tightest.after).toBe(1_508_00)
    const long = tryPurchase(data, { price: eur(2_400_00), payments: 24, firstMonth: "2027-04" }, TODAY)
    expect([long.months.length, long.months.at(-1)?.month]).toEqual([24, "2029-03"])
  })
})

describe("What someone types", () => {
  it.each([["1", 1], ["24", 24], [" 6 ", 6], ["0", null], ["25", null], ["", null], ["3.5", null], ["six", null]])(
    "ER-16: %j payments",
    (text, count) => {
      const read = readPayments(text)
      expect(read.count).toBe(count)
      expect(read.problem).toBe(count ? null : "Choose between 1 and 24 payments.")
    },
  )

  it("EC-42: knows an extra cost from rounding", () => {
    expect(checkEach(eur(600_00), 6, 105_00)).toEqual(eur(105_00))
    expect(checkEach(eur(600_00), 6, 100_00)).toBe("even")
    expect([checkEach(eur(100_00), 3, 33_33), checkEach(eur(100_00), 3, 33_34)]).toEqual(["even", "even"])
    expect(checkEach(eur(600_00), 6, 90_00)).toBe("less")
  })
})
