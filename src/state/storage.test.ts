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
    expect(load(store)).toEqual({ saved: changed(), blocked: false })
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
    "a rate of zero": JSON.stringify({ ...good(), data: { ...good().data, rate: 0 } }),
  }
  it.each(Object.keys(broken))("EC-46: starts again after %s", (name) => {
    const store = memory(broken[name])
    expect(readSaved(broken[name] ?? null)).toBeNull()
    expect(load(store)).toEqual({ saved: startingPoint(), blocked: false })
    expect(readSaved(store.read())).toEqual(startingPoint())
  })

  it("drops only a damaged Undo", () => {
    const saved = { ...good(), hidden: true, lastChange: { id: "x", label: "", before: { expenses: [1] } } }
    expect(readSaved(JSON.stringify(saved))).toEqual({ ...startingPoint(), hidden: true, lastChange: null })
  })
})
