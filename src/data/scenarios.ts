import type { OpenScenario } from "../config/address"
import { clock, DEMO_RATE, today } from "../config/demo"
import { dayBefore } from "../logic/dates"
import type { AppData, Expense } from "../logic/types"
import type { Situation } from "../state/store"
import { monthStartData, sampleData } from "./sample"

// SAMPLE DATA: the scenarios behind "Jump to" and ?scenario= (SDD section 7). They save nothing.

export const spent = (id: string, merchant: string, cents: number, more: Partial<Expense> = {}): Expense => ({
  id,
  merchant,
  paid: { cents, currency: "EUR" },
  rate: DEMO_RATE,
  date: today(),
  time: clock() ?? "00:00",
  accountId: "ostrel",
  source: "bank",
  status: "settled",
  kind: "everyday",
  categoryId: "home",
  checked: true,
  inBudget: true,
  ...more,
})

export const withSpending = (...expenses: Expense[]): AppData => {
  const data = sampleData()
  return { ...data, expenses: [...data.expenses, ...expenses] }
}

export const nothing = (): AppData => ({
  ...sampleData(),
  profile: { name: "", email: "" },
  accounts: sampleData().accounts.filter((account) => account.type === "cash"),
  incomes: [],
  fixedCosts: [],
  installments: [],
  goals: [],
  goalDeposits: [],
  caps: [],
  expenses: [],
  learned: [],
})

export const overBudget = () => withSpending(spent("over", "Brindlewick Homeware", 740_00))

export const bank = (status: "offline" | "expired"): AppData => {
  const data = sampleData()
  return {
    ...data,
    accounts: data.accounts.map((a) => (a.id === "ostrel" ? { ...a, status, updatedAt: `${dayBefore(today())}T18:05` } : a)),
  }
}

const make: Record<OpenScenario, () => AppData> = {
  "month-start": monthStartData,
  "over-budget": overBudget,
  "bank-offline": () => bank("offline"),
  empty: nothing,
}

export const startScenario = (scenario: OpenScenario): Situation => ({ data: make[scenario](), scenario })
