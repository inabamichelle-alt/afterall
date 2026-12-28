import { DEMO_RATE } from "../config/demo"
import { sampleData } from "../data/sample"
import type { AppData, Currency, Expense, Money } from "./types"

// Helpers for the tests only.

export const TODAY = "2027-03-18"
export const MARCH = "2027-03"
export const eur = (cents: number): Money => ({ cents, currency: "EUR" })
export const usd = (cents: number): Money => ({ cents, currency: "USD" })

let count = 0
export function expense(cents: number, changes: Partial<Expense> = {}, currency: Currency = "EUR"): Expense {
  count += 1
  return {
    id: `test-${count}`,
    merchant: "Test Shop",
    paid: { cents, currency },
    rate: DEMO_RATE,
    date: TODAY,
    accountId: "ostrel",
    source: "bank",
    status: "settled",
    kind: "everyday",
    categoryId: null,
    checked: true,
    inBudget: true,
    ...changes,
  }
}

/** The sample categories and accounts, with nothing else. */
export function emptyData(changes: Partial<AppData> = {}): AppData {
  return {
    ...sampleData(),
    incomes: [],
    fixedCosts: [],
    installments: [],
    goals: [],
    goalDeposits: [],
    caps: [],
    capMoves: [],
    expenses: [],
    learned: [],
    ...changes,
  }
}

export const withExpenses = (data: AppData, ...expenses: Expense[]): AppData => ({
  ...data,
  expenses: [...data.expenses, ...expenses],
})
