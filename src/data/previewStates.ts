import { DEMO_RATE } from "../config/demo"
import type { AppData, Expense } from "../logic/types"
import { purchases } from "./purchases"
import { sampleData } from "./sample"

// SAMPLE DATA for the states on /versions (Phase 2 only). Removed with the versions.

export const previewStates = ["today", "loading", "empty", "error", "over-budget", "long"] as const
export type PreviewStateName = (typeof previewStates)[number]

export const previewStateLabels: Record<PreviewStateName, string> = {
  today: "As today",
  loading: "Loading",
  empty: "Nothing yet",
  error: "Something fails",
  "over-budget": "Over budget",
  long: "Long content",
}

// Names that describe themselves, so no real shop can match them.
const LONG_SHOP = "A shop with a very long name that keeps going well past the end of the line"
const LONG_CATEGORY = "Eating out with friends, family and people from work"
const LONG_COST = "Electricity, heating and hot water for the whole building"

const LONG_LEFT = 1_234_567_89

export function previewData(state: PreviewStateName): AppData {
  const data = sampleData()
  if (state === "empty") {
    return {
      ...data,
      incomes: [],
      fixedCosts: [],
      installments: [],
      goals: [],
      goalDeposits: [],
      caps: [],
      expenses: [],
      learned: [],
    }
  }
  if (state === "error") {
    return {
      ...data,
      accounts: data.accounts.map((account) =>
        account.id === "ostrel" ? { ...account, status: "offline", updatedAt: "2027-03-17T18:05" } : account,
      ),
    }
  }
  if (state === "over-budget") {
    // 700.00 left minus 740.00: 40.00 over.
    const shelves: Expense = {
      id: "preview-over",
      merchant: "Brindlewick Homeware",
      paid: { cents: 740_00, currency: "EUR" },
      rate: DEMO_RATE,
      date: "2027-03-18",
      accountId: "ostrel",
      source: "bank",
      status: "settled",
      kind: "everyday",
      categoryId: "home",
      checked: true,
      inBudget: true,
    }
    return { ...data, expenses: [...data.expenses, shelves] }
  }
  if (state === "long") {
    const extra = LONG_LEFT - 700_00
    return {
      ...data,
      incomes: data.incomes.map((income) =>
        income.id === "salary" ? { ...income, amount: { ...income.amount, cents: income.amount.cents + extra } } : income,
      ),
      categories: data.categories.map((c) => (c.id === "eating-out" ? { ...c, name: LONG_CATEGORY } : c)),
      fixedCosts: data.fixedCosts.map((cost) => (cost.id === "electricity" ? { ...cost, name: LONG_COST } : cost)),
      expenses: data.expenses.map((e) => {
        if (e.id === "2027-03-salary") return { ...e, paid: { ...e.paid, cents: e.paid.cents + extra } }
        return e.id === "2027-03-23" ? { ...e, merchant: LONG_SHOP } : e
      }),
    }
  }
  return data
}

// Marlow Market first: it shows both currencies. Then the others from section 10.
const ORDER = [1, 0, 2, 3, 4]

/** The purchase behind "Add expense". Each one gets its own id, so it can come round again. */
export function previewPurchase(state: PreviewStateName, count: number): Expense {
  const purchase = purchases[ORDER[count % ORDER.length] ?? 0] as Expense
  const next = { ...purchase, id: `preview-${count}` }
  return state === "long" ? { ...next, merchant: LONG_SHOP, paid: { cents: 98_765_43, currency: "USD" } } : next
}
