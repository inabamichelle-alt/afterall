import { DEMO_RATE } from "../config/demo"
import type { AppData, Expense } from "../logic/types"
import type { Situation } from "../state/store"
import { sampleData } from "./sample"

// SAMPLE DATA for /dev/situations, which is left out of the live build.

// Names that describe themselves, so no real shop can match them.
const LONG_SHOP = "A shop with a very long name that keeps going well past the end of the line"
const LONG_CATEGORY = "Eating out with friends, family and people from work"
const LONG_COST = "Electricity, heating and hot water for the whole building"
const LONG_NOTE = "A long note about what this was, who was there, why it cost more than usual and what to do differently next time"
const VERY_LARGE = 1_234_567_89

const spent = (id: string, merchant: string, cents: number, more: Partial<Expense> = {}): Expense => ({
  id,
  merchant,
  paid: { cents, currency: "EUR" },
  rate: DEMO_RATE,
  date: "2027-03-18",
  accountId: "ostrel",
  source: "bank",
  status: "settled",
  kind: "everyday",
  categoryId: "home",
  checked: true,
  inBudget: true,
  ...more,
})

const withSpending = (...expenses: Expense[]): AppData => {
  const data = sampleData()
  return { ...data, expenses: [...data.expenses, ...expenses] }
}

const nothing = (): AppData => ({
  ...sampleData(),
  incomes: [],
  fixedCosts: [],
  installments: [],
  goals: [],
  goalDeposits: [],
  caps: [],
  expenses: [],
  learned: [],
})

const withoutFreelance = (late: boolean): AppData => {
  const data = sampleData()
  return {
    ...data,
    expenses: data.expenses.filter((e) => e.id !== "2027-03-freelance"),
    incomes: data.incomes.map((i) => (i.id === "freelance" && !late ? { ...i, day: 25 } : i)),
  }
}

const bank = (status: "offline" | "expired"): AppData => {
  const data = sampleData()
  return {
    ...data,
    accounts: data.accounts.map((a) => (a.id === "ostrel" ? { ...a, status, updatedAt: "2027-03-17T18:05" } : a)),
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
  over: { label: "Over budget", make: () => ({ data: withSpending(spent("over", "Brindlewick Homeware", 740_00)) }) },
  zero: { label: "Exactly nothing left", make: () => ({ data: withSpending(spent("zero", "Brindlewick Homeware", 700_00)) }) },
  "income-expected": { label: "Income still expected", make: () => ({ data: withoutFreelance(false) }) },
  "income-late": { label: "Income is late", make: () => ({ data: withoutFreelance(true) }) },
  "plans-too-high": { label: "Plans higher than income", make: () => ({ data: salary(sampleData(), -2_300_00) }) },
  refund: { label: "A refund", make: () => ({ data: withSpending(spent("refund", "Tarn & Tassel", 102_00, { kind: "refund", categoryId: "shopping" })) }) },
  long: { label: "Long names and large amounts", make: () => ({ data: long() }) },
} satisfies Record<string, { label: string; make: () => Situation }>

export type SituationName = keyof typeof situations
export const isSituation = (name: string | null): name is SituationName => !!name && Object.hasOwn(situations, name)
