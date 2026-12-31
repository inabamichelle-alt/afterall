import { describe, expect, it } from "vitest"
import { sampleData } from "../data/sample"
import { load, readSaved, save, startingPoint } from "./storage"

const memory = (start: string | null = null) => {
  let value = start
  return { getItem: () => value, setItem: (_: string, text: string) => void (value = text), read: () => value }
}
const refuses = {
  getItem: () => {
    throw new Error("blocked")
  },
  setItem: () => {
    throw new Error("blocked")
  },
}
const changed = () => ({ ...startingPoint(), hidden: true })

describe("Saved data", () => {
  it("comes back as it was", () => {
    const store = memory()
    expect(save(changed(), store)).toBe(true)
    expect(load(store)).toEqual({ saved: changed(), blocked: false, newMonth: false })
  })

  it("keeps expenses that were saved before there was a time", () => {
    const before = changed()
    const old = { ...before, data: { ...before.data, expenses: before.data.expenses.map(({ time: _time, ...rest }) => rest) } }
    const { saved } = load(memory(JSON.stringify(old)))
    expect(saved.hidden).toBe(true)
    expect(saved.data).toEqual(old.data)
  })

  it("EC-45: works without storage, and says so", () => {
    for (const store of [refuses, null]) {
      const { saved, blocked } = load(store)
      expect(blocked).toBe(true)
      expect(saved.data).toEqual(sampleData())
      expect(save(saved, store)).toBe(false)
    }
  })

  const good = () => JSON.parse(JSON.stringify(startingPoint()))
  const broken: Record<string, string> = {
    "not JSON": "{oops",
    "another shape": '"hello"',
    null: "null",
    "an older version": JSON.stringify({ ...good(), version: 0 }),
    "no expenses": JSON.stringify({ ...good(), data: { ...good().data, expenses: undefined } }),
    "an amount that isn't whole cents": (() => {
      const saved = good()
      saved.data.expenses[0].paid.cents = 12.5
      return JSON.stringify(saved)
    })(),
    "an empty item": (() => {
      const saved = good()
      saved.data.categories.push(null)
      return JSON.stringify(saved)
    })(),
    "a rate from no real day": JSON.stringify({ ...good(), data: { ...good().data, rateFrom: 17 } }),
    "a rate of zero": JSON.stringify({ ...good(), data: { ...good().data, rate: 0 } }),
  }
  it.each(Object.keys(broken))("EC-46: starts again after %s", (name) => {
    const store = memory(broken[name])
    expect(readSaved(broken[name] ?? null)).toBeNull()
    expect(load(store)).toEqual({ saved: startingPoint(), blocked: false, newMonth: false })
    expect(readSaved(store.read())).toEqual(startingPoint())
  })

  it("EC-17: remembers the day of an older exchange rate", () => {
    const saved = good()
    saved.data.rateFrom = "2027-03-17"
    expect(readSaved(JSON.stringify(saved))?.data.rateFrom).toBe("2027-03-17")
  })

  const isOld = (e: { id: string }) => /^20(1\d|2[0-6])-\d\d-h/.test(e.id)
  it.each([
    [1, (e: { id: string; date: string }) => e.date >= "2027"],
    [2, (e: { id: string }) => !isOld(e)],
  ])("adds the earlier years to data saved with version %i, and keeps every change", (version, had) => {
    const old = good()
    old.version = version
    old.hidden = true
    const all = old.data.expenses.filter(had)
    old.data.expenses = all.slice(0, -1)
    old.lastChange = { id: all.at(-1).id, label: "Deleted", before: { expenses: all } }
    const store = memory(JSON.stringify(old))
    const { saved } = load(store)
    const ids = (list?: { id: string }[]) => list?.map((e) => e.id).sort()
    const everything = startingPoint().data.expenses
    expect(saved.hidden).toBe(true)
    expect(saved.data.expenses).toHaveLength(everything.length - 1)
    // Undo gives back the deleted one, and keeps the added years.
    expect(ids(saved.lastChange?.before.expenses)).toEqual(ids(everything))
    // Only once.
    expect(load(store).saved).toEqual(saved)
  })

  it("drops only a damaged Undo", () => {
    const saved = { ...good(), hidden: true, lastChange: { id: "x", label: "", before: { expenses: [1] } } }
    expect(readSaved(JSON.stringify(saved))).toEqual({ ...startingPoint(), hidden: true, lastChange: null })
  })
})
