import type { BankEvent } from "../logic/bank"
import type { AppData, Expense } from "../logic/types"
import type { Situation } from "../state/store"
import { purchases } from "./purchases"
import { sampleData } from "./sample"
import { bank, nothing, overBudget, spent, withSpending } from "./scenarios"

// SAMPLE DATA for /dev/situations, which is left out of the live build.

// Names that describe themselves, so no real shop can match them.
const LONG_SHOP = "A shop with a very long name that keeps going well past the end of the line"
const LONG_CATEGORY = "Eating out with friends, family and people from work"
const LONG_COST = "Electricity, heating and hot water for the whole building"
const LONG_NOTE = "A long note about what this was, who was there, why it cost more than usual and what to do differently next time"
const VERY_LARGE = 1_234_567_89

const withoutFreelance = (late: boolean): AppData => {
  const data = sampleData()
  return {
    ...data,
    expenses: data.expenses.filter((e) => e.id !== "2027-03-freelance"),
    incomes: data.incomes.map((i) => (i.id === "freelance" && !late ? { ...i, day: 25 } : i)),
  }
}

const salary = (data: AppData, more: number): AppData => ({
  ...data,
  incomes: data.incomes.map((i) => (i.id === "salary" ? { ...i, amount: { ...i.amount, cents: i.amount.cents + more } } : i)),
  expenses: data.expenses.map((e) => (e.id === "2027-03-salary" ? { ...e, paid: { ...e.paid, cents: e.paid.cents + more } } : e)),
})

const long = (): AppData => {
  const data = salary(sampleData(), VERY_LARGE - 700_00)
  return {
    ...data,
    categories: data.categories.map((c) => (c.id === "eating-out" ? { ...c, name: LONG_CATEGORY } : c)),
    fixedCosts: data.fixedCosts.map((c) => (c.id === "electricity" ? { ...c, name: LONG_COST } : c)),
    expenses: data.expenses.map((e) => {
      if (e.id === "2027-03-21") return { ...e, merchant: LONG_SHOP, note: LONG_NOTE, paid: { cents: 999_999_99, currency: "USD" }, inBudget: false }
      return e.id === "2027-03-24" ? { ...e, merchant: LONG_SHOP } : e
    }),
  }
}

// ---------- What a bank can send (EC-20 to 30) ----------

const HOLD = spent("hold", "Fig & Ferry", 38_40, { status: "pending", categoryId: "eating-out" })
const arrives = (...expenses: Expense[]): BankEvent => ({ type: "arrives", expenses })
const incoming = (merchant: string, cents: number, more: Partial<Expense> = {}) =>
  spent("incoming", merchant, cents, { categoryId: null, checked: false, ...more })
const byHand = spent("by-hand", "Dinner", 38_40, {
  source: "manual", categoryId: "fun", date: "2027-03-16", note: "With Sam",
})

export const situations = {
  today: { label: "As today", make: () => ({ data: sampleData() }) },
  loading: { label: "Loading", make: () => ({ data: sampleData(), loading: true }) },
  empty: { label: "Nothing yet", make: () => ({ data: nothing() }) },
  "no-income": { label: "Spending, but no income", make: () => ({ data: { ...withSpending(), incomes: [], expenses: withSpending().expenses.filter((e) => e.kind !== "income") } }) },
  "bank-offline": { label: "Bank offline", make: () => ({ data: bank("offline") }) },
  "bank-expired": { label: "Bank connection expired", make: () => ({ data: bank("expired") }) },
  offline: { label: "No internet", make: () => ({ data: sampleData(), offline: true }) },
  "storage-blocked": { label: "Storage blocked", make: () => ({ data: sampleData(), blocked: true }) },
  "saving-fails": { label: "The next save fails", make: () => ({ data: sampleData(), failNextSave: true }) },
  over: { label: "Over budget", make: () => ({ data: overBudget() }) },
  zero: { label: "Exactly nothing left", make: () => ({ data: withSpending(spent("zero", "Brindlewick Homeware", 700_00)) }) },
  "income-expected": { label: "Income still expected", make: () => ({ data: withoutFreelance(false) }) },
  "income-late": { label: "Income is late", make: () => ({ data: withoutFreelance(true) }) },
  "plans-too-high": { label: "Plans higher than income", make: () => ({ data: salary(sampleData(), -2_300_00) }) },
  refund: { label: "A refund", make: () => ({ data: withSpending(spent("refund", "Tarn & Tassel", 102_00, { kind: "refund", categoryId: "shopping" })) }) },
  long: { label: "Long names and large amounts", make: () => ({ data: long() }) },
  "hold-settles": { label: "A pending payment changes (EC-20)", make: () => ({ data: withSpending(HOLD), event: { type: "settles", id: HOLD.id, cents: 42_00 } }) },
  "hold-released": { label: "A pending payment is released (EC-21)", make: () => ({ data: withSpending(HOLD), event: { type: "released", id: HOLD.id } }) },
  duplicate: { label: "A possible duplicate (EC-22)", make: () => ({ data: withSpending(HOLD), event: arrives(incoming("Fig & Ferry", 38_40)) }) },
  "added-by-hand": { label: "Added by hand before (EC-23)", make: () => ({ data: withSpending(byHand), event: arrives(incoming("Fig & Ferry", 38_40)) }) },
  transfer: { label: "Between own accounts (EC-24)", make: () => ({ data: sampleData(), event: arrives(incoming("Quillmere", 200_00)) }) },
  withdrawal: { label: "A cash withdrawal (EC-25)", make: () => ({ data: sampleData(), event: arrives(incoming("Cash machine", 60_00, { kind: "withdrawal" })) }) },
  unreadable: { label: "A name nobody knows (EC-26)", make: () => ({ data: sampleData(), event: arrives(incoming("TRX 90182", 11_00)) }) },
  "long-arrives": { label: "A long name arrives (EC-27)", make: () => ({ data: long(), event: arrives(incoming(LONG_SHOP, VERY_LARGE - 300_000_00, { paid: { cents: 999_999_99, currency: "USD" } })) }) },
  eight: { label: "8 expenses at once (EC-28)", make: () => ({ data: sampleData(), event: arrives(...purchases) }) },
  "last-month": { label: "From last month (EC-29)", make: () => ({ data: sampleData(), event: arrives(incoming("Marlow Market", 12_00, { date: "2027-02-27" })) }) },
  "cost-changed": { label: "A fixed cost changes (EC-30)", make: () => ({ data: sampleData(), event: arrives(incoming("Electricity", 71_00)) }) },
  "arrival-fails": { label: "One more to check, and saving fails", make: () => ({ data: withSpending(incoming("Fig & Ferry", 38_40, { categoryId: "eating-out" })), failNextSave: true }) },
} satisfies Record<string, { label: string; make: () => Situation }>

export type SituationName = keyof typeof situations
export const isSituation = (name: string | null): name is SituationName => !!name && Object.hasOwn(situations, name)
