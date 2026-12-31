import { DEMO_RATE, now, today } from "../config/demo"
import { UPDATED_MINUTES_AGO } from "../logic/catchUp"
import { addMonths, dateIn, dayOf, minutesBefore, monthOf } from "../logic/dates"
import { learn, suggest } from "../logic/suggestions"
import type { AppData, Expense, ExpenseKind, FixedCost, Installment, LearnedRule, Money } from "../logic/types"
import { history } from "./history"
import { knownShops } from "./knownShops"
import { timeFor } from "./times"

// SAMPLE DATA (SDD section 10). Every name and amount is invented.
//
// It is built around the day someone opens the demo. The amounts are the same on every day; the dates move.

const eur = (cents: number): Money => ({ cents, currency: "EUR" })
const usd = (cents: number): Money => ({ cents, currency: "USD" })

/** The plans start two months ago. */
const startOf = (month: string) => addMonths(month, -2)
/** The third month back. It counts in "usual spending", and is the last one from history.ts. */
const lastOfHistory = (month: string) => addMonths(month, -3)

// ---------- Plans ----------

const fixedCosts = (from: string): FixedCost[] => [
  { id: "rent", name: "Rent", amount: eur(950_00), day: 1, from },
  { id: "transit", name: "Transit pass", amount: eur(40_00), day: 2, from },
  { id: "phone", name: "Phone and internet", amount: eur(35_00), day: 4, from },
  { id: "insurance", name: "Health insurance", amount: eur(48_00), day: 6, from },
  { id: "music", name: "Music subscription", amount: usd(11_00), day: 11, from },
  { id: "cloud", name: "Cloud storage", amount: usd(2_20), day: 15, from },
  { id: "electricity", name: "Electricity", amount: eur(62_00), day: 22, from },
]

/** This month brings payment 4 of the laptop, 3 of the sofa and the last one of the coat. Before its day, it isn't paid yet. */
function installments(today: string): Installment[] {
  const plan = (id: string, name: string, total: Money, payments: number, day: number, thisMonth: number): Installment => {
    const paid = dayOf(today) >= day ? thisMonth : thisMonth - 1
    const firstDate = dateIn(addMonths(monthOf(today), 1 - thisMonth), day)
    return { id, name, total, payments, firstDate, paid, state: paid === payments ? "done" : "active" }
  }
  return [
    plan("laptop", "Laptop", eur(1_080_00), 12, 5, 4),
    plan("sofa", "Sofa", eur(600_00), 6, 12, 3),
    plan("coat", "Winter coat", usd(264_00), 4, 25, 4),
  ]
}

// ---------- Expenses ----------

const accountFor = (money: Money) => (money.currency === "USD" ? "quillmere" : "ostrel")

function record(id: string, date: string, merchant: string, paid: Money, kind: ExpenseKind, linkedTo?: string): Expense {
  return {
    id,
    merchant,
    paid,
    rate: DEMO_RATE,
    date,
    accountId: accountFor(paid),
    source: "bank",
    status: "settled",
    kind,
    categoryId: null,
    checked: true,
    inBudget: true,
    ...(linkedTo ? { linkedTo } : {}),
  }
}

type Row = [day: number, merchant: string, paid: Money, categoryId: string | null, extra?: Partial<Expense>]

const byHand: Partial<Expense> = { accountId: "cash", source: "manual" }
const toCheck: Partial<Expense> = { checked: false }

/** Two months ago. The notes fit any season. */
const twoMonthsAgo: Row[] = [
  [2, "Marlow Market", eur(62_40), "groceries"],
  [3, "Loaf Theory", eur(7_50), "eating-out"],
  [4, "Zippa Ride", eur(22_10), "rides"],
  [6, "Brindlewick Homeware", eur(189_00), "home", { note: "Shelves for the hallway" }],
  [7, "Fig & Ferry", eur(64_00), "eating-out", { note: "Dinner with friends" }],
  [8, "Marlow Market", eur(58_15), "groceries"],
  [9, "Velloway Cinema", eur(22_00), "fun"],
  [10, "Corner Kettle", usd(19_80), "eating-out"],
  [11, "Zippa Ride", eur(17_60), "rides"],
  [12, "Pellandine Pharmacy", eur(24_30), "health"],
  [13, "Noodle Parade", eur(31_00), "eating-out"],
  [14, "Marlow Market", eur(71_30), "groceries"],
  [15, "Brindlewick Homeware", eur(96_00), "home"],
  [16, "Wrenlight Hall", usd(59_40), "fun", { note: "Concert with Noor" }],
  [17, "Loaf Theory", eur(9_20), "eating-out", byHand],
  [18, "Fig & Ferry", eur(48_50), "eating-out"],
  [19, "Zippa Ride", eur(28_40), "rides"],
  [20, "Marlow Market", eur(49_85), "groceries"],
  [21, "Dr. Imani Cole", eur(56_00), "health"],
  [22, "Noodle Parade", eur(27_50), "eating-out"],
  [23, "Brindlewick Homeware", eur(128_00), "home"],
  [24, "Marlow Market", eur(66_20), "groceries"],
  [25, "Zippa Ride", eur(35_90), "rides", { note: "Late train" }],
  [26, "Loaf Theory", eur(12_80), "eating-out"],
  [27, "Velloway Cinema", eur(26_00), "fun"],
  [28, "Corner Kettle", usd(15_40), "eating-out"],
  [29, "Fig & Ferry", eur(61_90), "eating-out", { note: "Mum's birthday" }],
  [30, "Noodle Parade", eur(42_00), "eating-out"],
  [31, "Marlow Market", eur(68_75), "groceries"],
]

const lastMonth: Row[] = [
  [1, "Marlow Market", eur(57_35), "groceries"],
  [2, "Loaf Theory", eur(7_50), "eating-out"],
  [3, "Zippa Ride", eur(19_40), "rides"],
  [4, "Velloway Cinema", eur(24_00), "fun"],
  [5, "Marlow Market", eur(63_80), "groceries"],
  [6, "Fig & Ferry", eur(58_00), "eating-out"],
  [7, "Brindlewick Homeware", eur(214_00), "home", { note: "Desk lamp and chair" }],
  [8, "Corner Kettle", usd(17_60), "eating-out"],
  [9, "Paper Lantern Books", eur(31_50), "shopping"],
  [10, "Marlow Market", eur(45_90), "groceries"],
  [11, "Zippa Ride", eur(26_80), "rides"],
  [12, "Noodle Parade", eur(29_50), "eating-out", { note: "Lunch with Sam" }],
  [13, "Wrenlight Hall", usd(83_60), "fun", { note: "Two tickets" }],
  [14, "Fig & Ferry", eur(46_50), "eating-out"],
  [15, "Marlow Market", eur(70_25), "groceries"],
  [16, "Loaf Theory", eur(8_60), "eating-out", byHand],
  [17, "Dr. Imani Cole", eur(56_00), "health"],
  [18, "Brindlewick Homeware", eur(142_00), "home"],
  [19, "Pellandine Pharmacy", eur(19_75), "health"],
  [20, "Velloway Cinema", eur(18_50), "fun"],
  [21, "Marlow Market", eur(52_10), "groceries"],
  [22, "Zippa Ride", eur(23_20), "rides"],
  [23, "Corner Kettle", usd(24_20), "eating-out"],
  [24, "Noodle Parade", eur(33_00), "eating-out"],
  [25, "Loaf Theory", eur(14_20), "eating-out"],
  [26, "Brindlewick Homeware", eur(98_00), "home"],
  [27, "Marlow Market", eur(73_80), "groceries"],
]

/** On the 18th. On another day, spread() moves them. */
const thisMonth: Row[] = [
  [1, "Loaf Theory", eur(7_50), "eating-out", { time: "08:40" }],
  [2, "Marlow Market", eur(54_20), "groceries", { time: "18:35" }],
  [3, "Zippa Ride", eur(18_40), "rides", { time: "19:10" }],
  [4, "Fig & Ferry", eur(42_00), "eating-out", { note: "Lunch with Sam", time: "13:15" }],
  [5, "Pellandine Pharmacy", eur(17_00), "health", { time: "17:40" }],
  [6, "Marlow Market", eur(61_35), "groceries", { time: "11:20" }],
  [6, "Velloway Cinema", eur(22_00), "fun", { time: "20:30" }],
  [7, "Corner Kettle", usd(22_00), "eating-out", { note: "Call with the Boston team", time: "15:10" }],
  [8, "Zippa Ride", eur(23_60), "rides", { time: "08:15" }],
  [9, "Paper Lantern Books", eur(38_00), "shopping", { note: "Two novels", time: "16:25" }],
  [9, "Loaf Theory", eur(8_00), "eating-out", { ...byHand, time: "09:05" }],
  [10, "Noodle Parade", eur(28_50), "eating-out", { time: "13:05" }],
  [11, "Dr. Imani Cole", eur(28_00), "health", { time: "11:30" }],
  [12, "Marlow Market", eur(47_90), "groceries", { time: "10:45" }],
  [12, "Zippa Ride", eur(31_00), "rides", { note: "To the airport", time: "06:50" }],
  [13, "Wrenlight Hall", usd(39_60), "fun", { note: "Jazz concert", time: "19:20" }],
  [13, "Fig & Ferry", eur(56_00), "eating-out", { note: "Dinner with Noor", time: "21:30" }],
  [14, "Brindlewick Homeware", eur(74_00), "home", { note: "Kitchen shelf", time: "12:10" }],
  [15, "Noodle Parade", eur(26_00), "eating-out", { note: "Quick dinner", time: "19:45" }],
  [16, "PYMT 4471 KLR", eur(40_00), null, { ...toCheck, time: "12:47" }],
  [16, "Marlow Market", eur(34_55), "groceries", { ...byHand, time: "18:20" }],
  [17, "Zippa Ride", eur(19_00), "rides", { time: "08:25" }],
  [17, "Tarn & Tassel", eur(102_00), null, { ...toCheck, time: "17:35" }],
  [18, "Loaf Theory", eur(18_00), null, { ...toCheck, status: "pending", time: "08:55" }],
]

/** The first few from earlier years. The rest is in history.ts. Months that the demo has reached by now are left out. */
const earlier: Record<string, Row[]> = {
  "2025-05": [[17, "Velloway Cinema", eur(21_00), "fun"]],
  "2025-07": [[12, "Fig & Ferry", eur(72_50), "eating-out", { note: "Birthday dinner" }]],
  "2025-09": [[6, "Brindlewick Homeware", eur(118_00), "home", { note: "Rug for the bedroom" }]],
  "2025-11": [
    [8, "Marlow Market", eur(57_60), "groceries"],
    [22, "Dr. Imani Cole", eur(52_00), "health"],
  ],
  "2026-03": [[21, "Wrenlight Hall", usd(48_40), "fun", { note: "Spring concert" }]],
  "2026-06": [
    [5, "Tarn & Tassel", eur(27_50), "shopping", { note: "Summer scarf" }],
    [20, "Marlow Market", eur(83_40), "groceries", { note: "Picnic with Noor" }],
  ],
  "2026-08": [[14, "Zippa Ride", eur(41_20), "rides", { note: "Home from the beach" }]],
  "2026-10": [[9, "Noodle Parade", eur(33_80), "eating-out"]],
}

const ROWS_UNTIL = 18

/** From the 1st to today, in the same order. */
const spread = (rows: Row[], today: string): Row[] =>
  rows.map(([n, ...rest]) => [1 + Math.round(((n - 1) * (dayOf(today) - 1)) / (ROWS_UNTIL - 1)), ...rest])

const at = (time: string | undefined) => (time ? { time } : {})

const everyday = (month: string, rows: Row[]): Expense[] =>
  rows.map(([n, merchant, paid, categoryId, extra], i) => ({
    ...record(`${month}-${i + 1}`, dateIn(month, n), merchant, paid, "everyday"),
    ...at(timeFor(merchant, dateIn(month, n), extra?.note)),
    categoryId,
    ...extra,
  }))

/** Fixed costs, installments and income that arrived in a month, up to a date. */
function planned(month: string, until: string): Expense[] {
  const fixed = fixedCosts(month).map((c) => record(`${month}-${c.id}`, dateIn(month, c.day), c.name, c.amount, "fixed", c.id))
  const payments: Expense[] = [
    record(`${month}-laptop`, dateIn(month, 5), "Laptop", eur(90_00), "installment", "laptop"),
    record(`${month}-sofa`, dateIn(month, 12), "Sofa", eur(100_00), "installment", "sofa"),
    record(`${month}-coat`, dateIn(month, 25), "Winter coat", usd(66_00), "installment", "coat"),
  ]
  const income: Expense[] = [
    record(`${month}-salary`, dateIn(month, 1), "Studio Belmar", eur(2_400_00), "income", "salary"),
    record(`${month}-freelance`, dateIn(month, 5), "Harrow & Pine", usd(880_00), "income", "freelance"),
  ]
  return [...income, ...fixed, ...payments].filter((e) => e.date <= until)
}

export const earlierExpenses = (month = monthOf(today())) =>
  Object.entries(earlier)
    .filter(([then]) => then < lastOfHistory(month))
    .flatMap(([then, rows]) => everyday(then, rows))

/** Every month from January 2018 to three months ago. */
export const historyExpenses = (now = monthOf(today())): Expense[] =>
  history(lastOfHistory(now)).flatMap(([month, bought]) =>
    bought.map(({ day: n, merchant, cents, currency, categoryId, note, cash }, i) => ({
      ...record(`${month}-h${i + 1}`, dateIn(month, n), merchant, { cents, currency }, "everyday"),
      ...at(timeFor(merchant, dateIn(month, n), note)),
      categoryId,
      ...(cash ? byHand : {}),
      ...(note ? { note } : {}),
    })),
  )

/** Someone can open the demo at 8:00. What was "paid" later today has no time then. */
function notLaterThan(moment: string, expense: Expense): Expense {
  if (!expense.time || `${expense.date}T${expense.time}` <= moment) return expense
  const { time: _later, ...rest } = expense
  return rest
}

// ---------- Putting it together ----------

function build(moment: string, rows: Row[]): AppData {
  const today = moment.slice(0, 10)
  const month = monthOf(today)
  const START = startOf(month)
  const months = [START, addMonths(month, -1), month]
  const categories = [
    { id: "groceries", name: "Groceries", icon: "shopping-basket" },
    { id: "eating-out", name: "Eating out", icon: "utensils" },
    { id: "rides", name: "Rides", icon: "car" },
    { id: "shopping", name: "Shopping", icon: "shopping-bag" },
    { id: "fun", name: "Fun", icon: "ticket" },
    { id: "home", name: "Home", icon: "house" },
    { id: "health", name: "Health", icon: "heart-pulse" },
  ]
  const spending = [
    ...everyday(START, twoMonthsAgo),
    ...everyday(addMonths(month, -1), lastMonth),
    ...everyday(month, spread(rows, today)).map((e) => notLaterThan(moment, e)),
  ]
  const learned = spending
    .filter((e) => e.checked && e.categoryId)
    .reduce<LearnedRule[]>((rules, e) => learn(rules, e.merchant, e.categoryId ?? ""), [])
  const suggested = spending.map((expense) => {
    const suggestion = expense.checked ? null : suggest(expense.merchant, { learned, categories, knownShops })
    return suggestion ? { ...expense, suggestion } : expense
  })
  const updatedAt = minutesBefore(moment, UPDATED_MINUTES_AGO)

  return {
    profile: { name: "Alex Moreau", email: "alex.moreau@example.com" },
    notifications: { toCheck: true, limits: true, goals: true, payments: true },
    mainCurrency: "EUR",
    rate: DEMO_RATE,
    accounts: [
      { id: "ostrel", name: "Ostrel Bank", ending: "0418", currency: "EUR", type: "current", status: "connected", updatedAt },
      { id: "quillmere", name: "Quillmere", ending: "7725", currency: "USD", type: "current", status: "connected", updatedAt },
      { id: "cash", name: "Cash", currency: "EUR", type: "cash", status: "connected", updatedAt },
    ],
    categories,
    incomes: [
      { id: "salary", name: "Studio Belmar", amount: eur(2_400_00), day: 1, from: START },
      { id: "freelance", name: "Harrow & Pine", amount: usd(880_00), day: 5, from: START },
    ],
    fixedCosts: fixedCosts(START),
    installments: installments(today),
    goals: [
      {
        id: "japan",
        name: "Trip to Japan",
        short: "Japan",
        target: eur(2_600_00),
        saved: eur(1_400_00),
        monthly: eur(200_00),
        date: dateIn(addMonths(month, 6), 30),
      },
      { id: "rainy-day", name: "Rainy day", target: eur(1_000_00), saved: eur(640_00), monthly: eur(50_00) },
    ],
    goalDeposits: months.flatMap((month) => [
      { goalId: "japan", month, amount: eur(200_00) },
      { goalId: "rainy-day", month, amount: eur(50_00) },
    ]),
    caps: [
      { categoryId: "groceries", amount: eur(320_00), from: START },
      { categoryId: "eating-out", amount: eur(240_00), from: START },
      { categoryId: "rides", amount: eur(80_00), from: START },
      { categoryId: "shopping", amount: eur(200_00), from: START },
    ],
    capMoves: [],
    expenses: [...historyExpenses(month), ...earlierExpenses(month), ...months.flatMap((month) => planned(month, today)), ...suggested].sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    learned,
  }
}

/** Alex's data on the day the demo is opened. A fresh copy every time. */
export const sampleData = () => build(now(), thisMonth)

/** The `month-start` scenario: the 1st of this month, before any everyday spending. */
export const monthStartData = () => build(now("month-start"), [])
