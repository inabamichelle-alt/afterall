import { afterEach, describe, expect, it } from "vitest"
import { setTestDate } from "../config/demo"
import { monthStartData, sampleData } from "../data/sample"
import { load, startingPoint, type Saved } from "../state/storage"
import { availableIn, capsIn, monthSummary, usualSpending } from "./budget"
import { catchUp } from "./catchUp"
import { addMonths, dateIn, daysInMonth, monthOf } from "./dates"
import { goalStatus } from "./goals"
import { latePayments } from "./installments"

// The demo follows the real day (SDD section 10). The amounts are the same on every one.

const at = (day: string) => `${day}T14:20`
const open = (day: string) => {
  setTestDate(at(day))
  return sampleData()
}
afterEach(() => setTestDate(undefined))

/** Every day from December 2026 to February 2029, with a leap year and every length of month. */
const days = Array.from({ length: 27 }, (_, i) => addMonths("2026-12", i)).flatMap((month) =>
  Array.from({ length: daysInMonth(month) }, (_, i) => dateIn(month, i + 1)),
)

describe("The real day", () => {
  it("starts from the same amounts on every day", () => {
    for (const day of days) {
      const data = open(day)
      const month = monthOf(day)
      const summary = monthSummary(data, day)
      const ofMonth = data.expenses.filter((e) => e.kind === "everyday" && monthOf(e.date) === month)
      expect([day, summary.left, summary.everyday, availableIn(summary)]).toEqual([day, 700_00, 853_00, 1_553_00])
      expect([day, ofMonth.length, data.expenses.filter((e) => !e.checked).length]).toEqual([day, 24, 3])
      expect([day, usualSpending(data, day)]).toEqual([day, 1_380_00])
      expect([day, capsIn(data, month).map((c) => c.left)]).toEqual([day, [122_00, 34_00, -12_00, 60_00]])
      expect([day, data.goals.map((g) => goalStatus(g, day).state)]).toEqual([day, ["onTrack", "noDate"]])
    }
  })

  it("has a time for every purchase, and never one that is still to come", () => {
    for (const moment of ["2027-03-18T14:20", "2027-03-01T08:00", "2027-03-02T00:01", "2028-02-29T23:59"]) {
      setTestDate(moment)
      const everyday = sampleData().expenses.filter((e) => e.kind === "everyday")
      const today = moment.slice(0, 10)
      expect(everyday.filter((e) => e.date < today && !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time ?? ""))).toEqual([])
      expect(everyday.filter((e) => e.time && `${e.date}T${e.time}` > moment)).toEqual([])
      expect(sampleData().expenses.filter((e) => e.kind !== "everyday" && e.time)).toEqual([])
    }
  })

  it("has nothing in the future, nothing late and no id twice", () => {
    for (const day of days) {
      const data = open(day)
      expect([day, data.expenses.filter((e) => e.date > day).length]).toEqual([day, 0])
      expect([day, data.installments.filter((i) => latePayments(i, day).length > 0).length]).toEqual([day, 0])
      expect([day, monthSummary(data, day).expectedIncome.filter((i) => i.late).length]).toEqual([day, 0])
      expect([day, new Set(data.expenses.map((e) => e.id)).size]).toEqual([day, data.expenses.length])
      // Real days only: no 31 February.
      expect([day, data.expenses.filter((e) => dateIn(monthOf(e.date), Number(e.date.slice(8))) !== e.date).length]).toEqual([day, 0])
    }
  })

  it("has €1,553.00 on the 1st of every month, before anything is spent", () => {
    expect(monthSummary(monthStartData(), "2027-03-01").left).toBe(1_553_00)
    for (const day of days.filter((d) => d.endsWith("-01"))) {
      const data = open(day)
      const unspent = { ...data, expenses: data.expenses.filter((e) => e.kind !== "everyday" || e.date !== day) }
      expect([day, monthSummary(unspent, day).left]).toEqual([day, 1_553_00])
    }
  })
})

describe("Coming back on another day", () => {
  const store = (saved: Saved) => {
    let value = JSON.stringify(saved)
    return { getItem: () => value, setItem: (_: string, text: string) => void (value = text) }
  }
  /** Saved on one day, with something changed, and opened on another. */
  const comeBack = (from: string, to: string) => {
    const data = open(from)
    const saved = { ...startingPoint(), hidden: true, data: { ...data, goals: data.goals.slice(0, 1) } }
    setTestDate(at(to))
    return load(store(saved))
  }

  it("keeps every change later in the same month, and what was due has arrived", () => {
    const { saved, newMonth } = comeBack("2027-03-18", "2027-03-26")
    expect(newMonth).toBe(false)
    expect(saved.day).toBe("2027-03-26")
    expect(saved.data.goals).toHaveLength(1)
    expect(saved.data.expenses.find((e) => e.id === "2027-03-electricity")?.date).toBe("2027-03-22")
    expect(saved.data.installments.find((i) => i.id === "coat")).toMatchObject({ paid: 4, state: "done" })
    // They were already counted, so nothing else moves.
    expect(monthSummary(saved.data, "2027-03-26").left).toBe(700_00)
    expect(saved.data.installments.filter((i) => latePayments(i, "2027-03-26").length > 0)).toEqual([])
  })

  it("brings the same payments as opening it fresh on that day, and never twice", () => {
    const early = open("2027-03-01")
    const later = catchUp(early, "2027-03-01", at("2027-03-31"))
    const fresh = open("2027-03-31")
    const plans = (data: typeof early) => data.expenses.filter((e) => e.kind !== "everyday" && monthOf(e.date) === "2027-03").map((e) => e.id).sort()
    expect(plans(later)).toEqual(plans(fresh))
    expect(later.installments).toEqual(fresh.installments)
    expect(monthSummary(later, "2027-03-31").left).toBe(700_00)
    expect(catchUp(later, "2027-03-01", at("2027-03-31")).expenses).toHaveLength(later.expenses.length)
  })

  it("updates the banks later on the same day, and keeps Undo", () => {
    open("2027-03-18")
    const morning = startingPoint()
    const lastChange = { id: "x", label: "Moved", before: {} }
    setTestDate("2027-03-18T21:30")
    const { saved } = load(store({ ...morning, lastChange }))
    expect(saved.data.accounts.map((a) => a.updatedAt)).toEqual(Array(3).fill("2027-03-18T21:26"))
    expect(saved.lastChange).toEqual(lastChange)
    expect(saved.data.expenses).toEqual(morning.data.expenses)
  })

  it("works just after midnight, also on the 1st", () => {
    setTestDate("2027-04-01T00:02")
    expect(sampleData().accounts[0]?.updatedAt).toBe("2027-03-31T23:58")
    expect(monthSummary(sampleData(), "2027-04-01").left).toBe(700_00)
  })

  it("starts again in another month, and says so", () => {
    for (const to of ["2027-04-01", "2028-03-18", "2027-02-28"]) {
      const { saved, newMonth } = comeBack("2027-03-18", to)
      expect(newMonth).toBe(true)
      expect(saved).toEqual({ ...startingPoint(), hidden: true })
    }
  })

  it("starts again from data saved when the demo was always in March 2027", () => {
    const { day: _day, ...old } = { ...startingPoint() }
    setTestDate(at("2026-12-30"))
    expect(load(store(old as Saved)).newMonth).toBe(true)
  })
})
