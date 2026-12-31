// The data types from SDD section 17. Money is always whole cents.
// Months are written "2027-03" and dates "2027-03-18".

export type Currency = "EUR" | "USD"
export type Money = { cents: number; currency: Currency }

export type ExpenseKind = "everyday" | "fixed" | "installment" | "refund" | "transfer" | "income" | "withdrawal"

export type Suggestion = { categoryId: string; level: "sure" | "likely"; reason: string }

export type PayMethod = "card" | "cash" | "transfer"

/** Cents are in the currency paid. The last part takes any rounding difference. */
export type Split = { categoryId: string; cents: number }

export type Expense = {
  id: string
  merchant: string
  merchantAlias?: string
  /** Always positive. The kind says whether money went out or came back. */
  paid: Money
  /** Dollars for 1 euro on that day × 10,000: 11000 is $1.10. */
  rate: number
  date: string
  /** "14:20", when it is known. Only purchases have one: payments of a plan don't need it. */
  time?: string
  accountId: string
  source: "bank" | "manual"
  /** How it was paid. Only when added by hand. */
  method?: PayMethod
  status: "pending" | "settled"
  kind: ExpenseKind
  categoryId: string | null
  suggestion?: Suggestion
  checked: boolean
  inBudget: boolean
  /** A refund that lowered the payments still to come, so it doesn't count as money back too. */
  offPayments?: boolean
  note?: string
  splits?: Split[]
  /** Installment, fixed cost, income or refunded expense. */
  linkedTo?: string
  /** The month a late or early payment was due, when it differs from the date. */
  forMonth?: string
}

export type Installment = {
  id: string
  name: string
  total: Money
  payments: number
  firstDate: string
  paid: number
  state: "active" | "planned" | "done"
  /** The real monthly payment, when the shop charges extra. */
  each?: Money
  /** Taken off the last payments first. */
  refunded?: Money
  /** Paid off early: the expense that holds everything that was still open. */
  paidOff?: { expenseId: string; date: string }
}

export type FixedCost = {
  id: string
  name: string
  /** The name the bank shows, when it differs from the name. */
  merchant?: string
  amount: Money
  day: number
  from: string
  until?: string
}

export type Goal = {
  id: string
  name: string
  /** Used inside sentences: "Your Japan goal". */
  short?: string
  target: Money
  saved: Money
  monthly: Money
  date?: string
  /** The month saving starts, when it is later than the month it was added in. */
  from?: string
  /** Reached, and the person chose to leave the money here. */
  kept?: boolean
}

/** Already included in the goal's saved amount. */
export type GoalDeposit = { goalId: string; month: string; amount: Money }

/** What a deleted goal had from earlier months. It counts in the month it was deleted. */
export type GoalRelease = { month: string; amount: Money }

export type Cap = { categoryId: string; amount: Money; from: string; until?: string }
export type CapMove = { month: string; from: string; to: string; amount: Money }
export type Category = { id: string; name: string; icon: string }
export type LearnedRule = {
  merchant: string
  categoryId: string
  times: number
  /** Corrected in Settings. It stays until the person changes it there or removes it. */
  byHand?: boolean
}

export type Income = {
  id: string
  name: string
  amount: Money
  day: number
  from: string
  until?: string
  /** Months the person chose to leave this income out of. */
  leftOut?: string[]
}

export type Account = {
  id: string
  name: string
  ending?: string
  currency: Currency
  type: "current" | "cash"
  /** A disconnected account keeps its name, for the expenses that stay. */
  status: "connected" | "offline" | "expired" | "disconnected"
  updatedAt: string
}

/** Both can be empty. */
export type Profile = { name: string; email: string }

/** What the app may say by itself. */
export type Notifications = { toCheck: boolean; limits: boolean; goals: boolean; payments: boolean }

export type AppData = {
  profile: Profile
  notifications: Notifications
  mainCurrency: Currency
  /** Today's rate, used for anything not paid yet. */
  rate: number
  /** Only while today's rate isn't available: the day the last one is from (EC-17). */
  rateFrom?: string
  accounts: Account[]
  categories: Category[]
  incomes: Income[]
  fixedCosts: FixedCost[]
  installments: Installment[]
  goals: Goal[]
  goalDeposits: GoalDeposit[]
  goalReleases?: GoalRelease[]
  caps: Cap[]
  capMoves: CapMove[]
  expenses: Expense[]
  learned: LearnedRule[]
}
