import { describe, expect, it } from "vitest"
import { monthStartData, sampleData } from "../data/sample"
import { levelLeft, monthSummary, nextPayments, stillToPay } from "./budget"
import { emptyData, expense, TODAY, withExpenses } from "./testing"

// The figures the Phase 2 screens add to section 10.

describe("Level for the water line, circle and marigold bar", () => {
  const level = (data = sampleData(), today = TODAY) => levelLeft(monthSummary(data, today))

  it("is 45% in the demo", () => expect(level()).toBe(45))
  it("is full at the start of the month", () => expect(level(monthStartData(), "2027-03-01")).toBe(100))
  it("stops at 0 when the month is over", () => expect(level(withExpenses(sampleData(), expense(740_00)))).toBe(0))
  it("has no level without income", () => expect(level(emptyData())).toBeNull())
})

describe("Coming up", () => {
  it("adds up what is still to pay", () => expect(stillToPay(sampleData(), TODAY)).toBe(1_080_00))
  it("lists the next payments in date order", () => {
    const next = nextPayments(sampleData(), TODAY)
    expect(next.slice(0, 3).map((p) => [p.name, p.date])).toEqual([
      ["Electricity", "2027-03-22"],
      ["Winter coat", "2027-03-25"],
      ["Rent", "2027-04-01"],
    ])
    expect(next.map((p) => p.date)).toEqual(next.map((p) => p.date).sort())
  })
})
