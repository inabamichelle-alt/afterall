import { banks } from "../data/banks"
import { messages } from "../content/messages"
import type { Account, AppData, Expense, PayMethod } from "./types"

// The simulated bank connection (UC-35), and how an expense added by hand was paid.

/** Bank accounts that are connected, also when the bank can't be reached for a while. */
export const connectedBanks = (data: AppData) =>
  data.accounts.filter((account) => account.type === "current" && account.status !== "disconnected")

export const banksToConnect = (data: AppData) => banks.filter((bank) => !connectedBanks(data).some((a) => a.id === bank.id))

export function connect(data: AppData, id: string, now: string): AppData {
  const bank = banks.find((b) => b.id === id)
  if (!bank) return data
  const account: Account = { ...bank, type: "current", status: "connected", updatedAt: now }
  const known = data.accounts.some((a) => a.id === id)
  // Bank accounts come before cash.
  const others = data.accounts.filter((a) => a.type === "current")
  const cash = data.accounts.filter((a) => a.type === "cash")
  return {
    ...data,
    accounts: known ? data.accounts.map((a) => (a.id === id ? account : a)) : [...others, account, ...cash],
  }
}

/** What goes when past expenses are removed. The plan for the month and anything added by hand stay. */
export const removable = (expense: Expense, accountId: string) =>
  expense.accountId === accountId &&
  expense.source === "bank" &&
  !expense.offPayments &&
  (expense.kind === "everyday" || expense.kind === "refund" || expense.kind === "withdrawal")

export const disconnect = (data: AppData, id: string, keepExpenses: boolean): AppData => ({
  ...data,
  accounts: data.accounts.map((a) => (a.id === id ? { ...a, status: "disconnected" } : a)),
  expenses: keepExpenses ? data.expenses : data.expenses.filter((e) => !removable(e, id)),
})

// ---------- Added by hand ----------

/** A card or transfer from an account that isn't in the app. */
export const OTHER_ACCOUNT = "other"

export const cashId = (data: AppData) => data.accounts.find((a) => a.type === "cash")?.id ?? OTHER_ACCOUNT

/** Expenses from before the question existed: cash, or a card. */
export const methodOf = (expense: Expense, data: AppData): PayMethod =>
  expense.method ?? (expense.accountId === cashId(data) ? "cash" : "card")

export const accountName = (data: AppData, id: string) => data.accounts.find((a) => a.id === id)?.name ?? messages.otherAccount
