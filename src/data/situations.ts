import type { BankEvent } from "../logic/bank"
import { startInstallments } from "../logic/installments"
import { addPlan, plannedInstallment, plannedOnce } from "../logic/tryPurchase"
import type { AppData, Expense, Goal } from "../logic/types"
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

const withoutHealth = (): AppData => {
  const data = sampleData()
  return { ...data, expenses: data.expenses.filter((e) => e.categoryId !== "health" || !e.date.startsWith("2027-03")) }
}
/** €50.00 more than planned from Harrow & Pine. */
const higherIncome = (): AppData => {
  const data = sampleData()
  return {
    ...data,
    expenses: data.expenses.map((e) => (e.id === "2027-03-freelance" ? { ...e, paid: { ...e.paid, cents: e.paid.cents + 55_00 } } : e)),
  }
}

const long = (): AppData => {
  const data = salary(sampleData(), VERY_LARGE - 700_00)
  return {
    ...data,
    profile: { name: "Alexandria Bartholomea Fontaine-Winterbourne-Moreau", email: "a.very.long.address.that.keeps.going@mail.example.com" },
    goals: data.goals.map((g) => ({ ...g, name: LONG_COST, target: { ...g.target, cents: VERY_LARGE } })),
    caps: data.caps.map((c) => (c.categoryId === "eating-out" ? { ...c, amount: { ...c.amount, cents: 999_999_99 } } : c)),
    learned: data.learned.map((r, i) => (i === 0 ? { ...r, merchant: LONG_SHOP } : r)),
    categories: data.categories.map((c) => (c.id === "eating-out" ? { ...c, name: LONG_CATEGORY } : c)),
    fixedCosts: data.fixedCosts.map((c) => (c.id === "electricity" ? { ...c, name: LONG_COST } : c)),
    installments: data.installments.map((i) => (i.id === "sofa" ? { ...i, name: LONG_COST, total: { ...i.total, cents: 999_999_00 } } : i)),
    expenses: data.expenses.map((e) => {
      if (e.id === "2027-03-21") return { ...e, merchant: LONG_SHOP, note: LONG_NOTE, paid: { cents: 999_999_99, currency: "USD" }, inBudget: false }
      return e.id === "2027-03-24" ? { ...e, merchant: LONG_SHOP } : e
    }),
  }
}

// ---------- What a bank can send (EC-20 to 30) ----------

const HOLD = spent("hold", "Fig & Ferry", 38_40, { status: "pending", categoryId: "eating-out" })
const arrives = (...expenses: Expense[]): BankEvent => ({ type: "arrives", expenses: expenses.map((e) => ({ time: "14:20", ...e })) })
const incoming = (merchant: string, cents: number, more: Partial<Expense> = {}) =>
  spent("incoming", merchant, cents, { categoryId: null, checked: false, ...more })

// ---------- Installments (EC-40 to 42) ----------

const LATE_SOFA = (): AppData => {
  const data = sampleData()
  return {
    ...data,
    installments: data.installments.map((i) => (i.id === "sofa" ? { ...i, paid: 2 } : i)),
    expenses: data.expenses.filter((e) => e.id !== "2027-03-sofa"),
  }
}
/** Tarn & Tassel, €102.00 in 3, and Brindlewick Homeware, €74.00 in 4 with an extra cost. */
const inPayments = (): AppData =>
  startInstallments(startInstallments(sampleData(), "2027-03-23", 3), "2027-03-18", 4, { cents: 20_00, currency: "EUR" })
const planned = (): AppData => {
  const bike = plannedInstallment("plan-1", "Bike", { price: { cents: 600_00, currency: "EUR" }, payments: 6, firstMonth: "2027-04" })
  return addPlan(addPlan(sampleData(), bike), plannedOnce("plan-2", "Concert tickets", { cents: 50_00, currency: "EUR" }, "2027-03-25"))
}

const byHand = spent("by-hand", "Dinner", 38_40, {
  source: "manual", categoryId: "fun", date: "2027-03-16", time: "20:10", note: "With Sam",
})

const goal = (changes: Partial<Goal>): AppData => {
  const data = sampleData()
  return { ...data, goals: data.goals.map((g, i) => (i === 0 ? { ...g, ...changes } : g)) }
}
const reached = (): AppData => {
  const data = sampleData()
  const [first] = data.goals
  if (!first) return data
  const bike = { id: "bike", name: "A new bike", target: { cents: 600_00, currency: "EUR" }, saved: { cents: 0, currency: "EUR" }, monthly: { cents: 0, currency: "EUR" } } as const
  return { ...data, goals: [{ ...first, saved: first.target }, bike] }
}
/** Eating out goes over its limit once this is sorted. `room` is what the other limits have left. */
const overLimit = (room: boolean): AppData => {
  const data = withSpending(spent("over-limit", "Fig & Ferry", 400_00, { categoryId: "eating-out" }))
  return room ? data : { ...data, caps: data.caps.filter((c) => c.categoryId === "eating-out") }
}
const noBank = (): AppData => {
  const data = sampleData()
  return { ...data, accounts: data.accounts.map((a) => (a.type === "cash" ? a : { ...a, status: "disconnected" })) }
}

export const situations = {
  today: { label: "As today", make: () => ({ data: sampleData() }) },
  loading: { label: "Loading", make: () => ({ data: sampleData(), loading: true }) },
  empty: { label: "Nothing yet", make: () => ({ data: nothing() }) },
  "no-income": { label: "Spending, but no income", make: () => ({ data: { ...withSpending(), incomes: [], expenses: withSpending().expenses.filter((e) => e.kind !== "income") } }) },
  "bank-offline": { label: "Bank offline", make: () => ({ data: bank("offline") }) },
  "bank-expired": { label: "Bank connection expired", make: () => ({ data: bank("expired") }) },
  "rate-old": { label: "Today's exchange rate isn't available (EC-17)", make: () => ({ data: { ...sampleData(), rateFrom: "2027-03-17" } }) },
  offline: { label: "No internet", make: () => ({ data: sampleData(), offline: true }) },
  "storage-blocked": { label: "Storage blocked", make: () => ({ data: sampleData(), blocked: true }) },
  "saving-fails": { label: "The next save fails", make: () => ({ data: sampleData(), failNextSave: true }) },
  over: { label: "Over budget", make: () => ({ data: overBudget() }) },
  zero: { label: "Exactly nothing left", make: () => ({ data: withSpending(spent("zero", "Brindlewick Homeware", 700_00)) }) },
  "income-expected": { label: "Income still expected", make: () => ({ data: withoutFreelance(false) }) },
  "income-late": { label: "Income is late", make: () => ({ data: withoutFreelance(true) }) },
  "plans-too-high": { label: "Plans higher than income", make: () => ({ data: salary(sampleData(), -2_300_00) }) },
  refund: { label: "A refund", make: () => ({ data: withSpending(spent("refund", "Tarn & Tassel", 102_00, { kind: "refund", categoryId: "shopping" })) }) },
  "last-day": { label: "The last day of the month (EC-03)", make: () => ({ data: sampleData(), now: "2027-03-31T14:20" }) },
  "income-higher": { label: "More income than planned (EC-07)", make: () => ({ data: higherIncome() }) },
  "refund-old": { label: "A refund for last month's purchase (EC-10)", make: () => ({ data: sampleData(), event: arrives(incoming("Brindlewick Homeware", 98_00, { kind: "refund", categoryId: "home" })) }) },
  "refund-larger": { label: "A refund larger than what was spent (EC-11)", make: () => ({ data: withSpending(spent("refund", "Tarn & Tassel", 160_00, { kind: "refund", categoryId: "shopping" })) }) },
  "empty-health": { label: "Nothing in Health this month (EM-05)", make: () => ({ data: withoutHealth() }) },
  tiny: { label: "One cent (EC-14)", make: () => ({ data: withSpending(spent("tiny", "Loaf Theory", 1, { categoryId: "eating-out" })) }) },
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
  "payment-late": { label: "An installment payment is late (EC-41)", make: () => ({ data: LATE_SOFA() }) },
  "late-arrives": { label: "The late payment arrives", make: () => ({ data: LATE_SOFA(), event: arrives(incoming("Sofa", 100_00)) }) },
  "last-payment": { label: "The last installment payment", make: () => ({ data: sampleData(), event: arrives(incoming("Winter coat", 66_00, { paid: { cents: 66_00, currency: "USD" }, accountId: "quillmere" })) }) },
  "in-payments": { label: "Purchases in installments (EC-42)", make: () => ({ data: inPayments() }) },
  "installment-refund": { label: "A refund on an installment (EC-40)", make: () => ({ data: inPayments(), event: arrives(incoming("Tarn & Tassel", 102_00, { kind: "refund", linkedTo: "2027-03-23" })) }) },
  "goal-behind": { label: "A goal is behind", make: () => ({ data: goal({ date: "2027-05-15" }) }) },
  "goal-reached": { label: "A goal is reached", make: () => ({ data: reached() }) },
  "goal-later": { label: "A goal that starts later", make: () => ({ data: { ...goal({ from: "2027-06" }), goalDeposits: [] } }) },
  "over-limit": { label: "Over a limit", make: () => ({ data: overLimit(true) }) },
  "no-room": { label: "Over a limit, and no other limit has room", make: () => ({ data: overLimit(false) }) },
  "connect-fails": { label: "The next bank can't be connected (ER-03)", make: () => ({ data: sampleData(), failNextConnect: true }) },
  "no-bank": { label: "Every bank disconnected", make: () => ({ data: noBank() }) },
  planned: { label: "Planned purchases", make: () => ({ data: planned() }) },
  "arrival-fails": { label: "One more to check, and saving fails", make: () => ({ data: withSpending(incoming("Fig & Ferry", 38_40, { categoryId: "eating-out" })), failNextSave: true }) },
} satisfies Record<string, { label: string; make: () => Situation }>

export type SituationName = keyof typeof situations
export const isSituation = (name: string | null): name is SituationName => !!name && Object.hasOwn(situations, name)
