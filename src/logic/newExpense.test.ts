import { describe, expect, it } from "vitest"
import { knownShops } from "../data/knownShops"
import { purchases } from "../data/purchases"
import { sampleData } from "../data/sample"
import { readSaved, startingPoint } from "../state/storage"
import { arrive, questionFor, receive } from "./bank"
import { monthSummary } from "./budget"
import { createCategory, iconFor } from "./categories"
import { addByHand, nameOf, newId, renameShop, type Edit } from "./changes"
import type { Expense } from "./types"

const TODAY = "2027-03-18"
const edit = (changes: Partial<Edit> = {}): Edit => ({
  merchant: "", paid: { cents: 12_50, currency: "EUR" }, date: TODAY, time: "", accountId: "cash", method: "cash", categoryId: null, note: "", ...changes,
})

describe("Added by hand", () => {
  it("counts at once, and waits to be checked without a category", () => {
    const data = addByHand(sampleData(), "hand-1", edit())
    expect(data.expenses.at(-1)).toMatchObject({ merchant: "Added by hand", checked: false, source: "manual", rate: 11_000 })
    expect(monthSummary(data, TODAY).left).toBe(687_50)
    expect(newId(data)).toBe("hand-2")
  })

  it("UC-09: keeps the time, and stays without one when it isn't known", () => {
    expect(addByHand(sampleData(), "x", edit({ time: "09:05" })).expenses.at(-1)?.time).toBe("09:05")
    expect(addByHand(sampleData(), "x", edit()).expenses.at(-1)).not.toHaveProperty("time")
  })

  it("remembers a shop, but never an expense without one", () => {
    const before = sampleData()
    expect(addByHand(before, "x", edit({ categoryId: "fun" })).learned).toEqual(before.learned)
    const shop = addByHand(before, "x", edit({ merchant: "Tiny Records", categoryId: "fun" }))
    expect(shop.learned.at(-1)).toEqual({ merchant: "Tiny Records", categoryId: "fun", times: 1 })
  })
})

describe("New categories", () => {
  it("chooses an icon from the words, or a tag", () => {
    const names = ["Gifts", "Dog food", "Kids' clothes", "Bus trips", "Études", "Something", "Party"]
    expect(names.map(iconFor)).toEqual(["gift", "paw-print", "baby", "plane", "tag", "tag", "tag"])
  })

  it("never uses an id twice", () => {
    const one = createCategory(sampleData(), " Gifts ")
    const two = createCategory(one.data, "Pets")
    expect(two.data.categories.slice(-2)).toEqual([
      { id: "own-1", name: "Gifts", icon: "gift" },
      { id: "own-2", name: "Pets", icon: "paw-print" },
    ])
  })
})

describe("Shop names (EC-26)", () => {
  it("changes for good, also for the next expense, and back", () => {
    const data = renameShop(sampleData(), "2027-03-20", "Klar Studio")
    const code = data.expenses.find((e) => e.id === "2027-03-20") as Expense
    expect(nameOf(code)).toBe("Klar Studio")
    const next = arrive(data, { ...purchases[0]!, merchant: "pymt 4471 klr" })
    expect(nameOf(next.expense)).toBe("Klar Studio")
    const back = renameShop(next.data, "2027-03-20", " ")
    expect(back.expenses.some((e) => e.merchantAlias)).toBe(false)
  })

  it("changes the name in the reason too", () => {
    const { data } = arrive(sampleData(), purchases[0]!, knownShops)
    const renamed = renameShop(data, "purchase-1", "The bakery")
    expect(renamed.expenses.at(-1)?.suggestion?.reason).toBe("You usually put The bakery here.")
  })
})

describe("Questions and events", () => {
  it("only the later of two duplicates asks, and only until it is checked", () => {
    let data = sampleData()
    for (const p of [purchases[2]!, purchases[6]!]) data = arrive(data, p, knownShops).data
    const [first, second] = data.expenses.slice(-2) as [Expense, Expense]
    expect(questionFor(data, first)).toBeNull()
    expect(questionFor(data, second)).toMatchObject({ type: "duplicate" })
    expect(questionFor(data, { ...second, checked: true })).toBeNull()
  })

  it("EC-28: 8 at once give the same total as one by one", () => {
    const { data, arrivals } = receive(sampleData(), { type: "arrives", expenses: purchases }, knownShops)
    expect(arrivals.filter((a) => !a.expense.checked)).toHaveLength(8)
    expect(monthSummary(data, TODAY).left).toBe(523_80)
  })

  it("a payment that is gone changes nothing", () => {
    const data = sampleData()
    expect(receive(data, { type: "settles", id: "none", cents: 1 })).toEqual({ data, arrivals: [], message: null })
    expect(receive(data, { type: "released", id: "none" })).toMatchObject({ message: null })
  })
})

it("data saved before the Demo controls starts at the first purchase", () => {
  const { simulated: _none, ...before } = startingPoint()
  expect(readSaved(JSON.stringify(before))?.simulated).toBe(0)
  expect(readSaved(JSON.stringify({ ...before, simulated: 4 }))?.simulated).toBe(4)
})
