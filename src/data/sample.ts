import { DEMO_RATE } from "../config/demo"
import { learn, suggest } from "../logic/suggestions"
import type { AppData, Expense, ExpenseKind, FixedCost, Installment, LearnedRule, Money } from "../logic/types"
import { history } from "./history"
import { knownShops } from "./knownShops"

// SAMPLE DATA (SDD section 10). Every name and amount is invented.

const eur = (cents: number): Money => ({ cents, currency: "EUR" })
const usd = (cents: number): Money => ({ cents, currency: "USD" })

const START = "2027-01"
const PAST_MONTHS = ["2027-01", "2027-02"]
const MARCH = "2027-03"

// ---------- Plans ----------

const fixedCosts: FixedCost[] = [
  { id: "rent", name: "Rent", amount: eur(950_00), day: 1, from: START },
  { id: "transit", name: "Transit pass", amount: eur(40_00), day: 2, from: START },
  { id: "phone", name: "Phone and internet", amount: eur(35_00), day: 4, from: START },
  { id: "insurance", name: "Health insurance", amount: eur(48_00), day: 6, from: START },
  { id: "music", name: "Music subscription", amount: usd(11_00), day: 11, from: START },
  { id: "cloud", name: "Cloud storage", amount: usd(2_20), day: 15, from: START },
  { id: "electricity", name: "Electricity", amount: eur(62_00), day: 22, from: START },
]

const installments: Installment[] = [
  { id: "laptop", name: "Laptop", total: eur(1_080_00), payments: 12, firstDate: "2026-12-05", paid: 4, state: "active" },
  { id: "sofa", name: "Sofa", total: eur(600_00), payments: 6, firstDate: "2027-01-12", paid: 3, state: "active" },
  { id: "coat", name: "Winter coat", total: usd(264_00), payments: 4, firstDate: "2026-12-25", paid: 3, state: "active" },
]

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

const january: Row[] = [
  [2, "Marlow Market", eur(62_40), "groceries"],
  [3, "Loaf Theory", eur(7_50), "eating-out"],
  [4, "Zippa Ride", eur(22_10), "rides"],
  [6, "Brindlewick Homeware", eur(189_00), "home", { note: "Shelves for the hallway" }],
  [7, "Fig & Ferry", eur(64_00), "eating-out", { note: "New year dinner" }],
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

const february: Row[] = [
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

const march: Row[] = [
  [1, "Loaf Theory", eur(7_50), "eating-out"],
  [2, "Marlow Market", eur(54_20), "groceries"],
  [3, "Zippa Ride", eur(18_40), "rides"],
  [4, "Fig & Ferry", eur(42_00), "eating-out", { note: "Lunch with Sam" }],
  [5, "Pellandine Pharmacy", eur(17_00), "health"],
  [6, "Marlow Market", eur(61_35), "groceries"],
  [6, "Velloway Cinema", eur(22_00), "fun"],
  [7, "Corner Kettle", usd(22_00), "eating-out", { note: "Call with the Boston team" }],
  [8, "Zippa Ride", eur(23_60), "rides"],
  [9, "Paper Lantern Books", eur(38_00), "shopping", { note: "Two novels" }],
  [9, "Loaf Theory", eur(8_00), "eating-out", byHand],
  [10, "Noodle Parade", eur(28_50), "eating-out"],
  [11, "Dr. Imani Cole", eur(28_00), "health"],
  [12, "Marlow Market", eur(47_90), "groceries"],
  [12, "Zippa Ride", eur(31_00), "rides", { note: "To the airport" }],
  [13, "Wrenlight Hall", usd(39_60), "fun", { note: "Friday concert" }],
  [13, "Fig & Ferry", eur(56_00), "eating-out", { note: "Dinner with Noor" }],
  [14, "Brindlewick Homeware", eur(74_00), "home", { note: "Kitchen shelf" }],
  [15, "Noodle Parade", eur(26_00), "eating-out", { note: "Quick dinner" }],
  [16, "PYMT 4471 KLR", eur(40_00), null, toCheck],
  [16, "Marlow Market", eur(34_55), "groceries", byHand],
  [17, "Zippa Ride", eur(19_00), "rides"],
  [17, "Tarn & Tassel", eur(102_00), null, toCheck],
  [18, "Loaf Theory", eur(18_00), null, { ...toCheck, status: "pending" }],
]

/** The first few from earlier years. The rest is in history.ts. */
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

const day = (month: string, n: number) => `${month}-${String(n).padStart(2, "0")}`

const everyday = (month: string, rows: Row[]): Expense[] =>
  rows.map(([n, merchant, paid, categoryId, extra], i) => ({
    ...record(`${month}-${i + 1}`, day(month, n), merchant, paid, "everyday"),
    categoryId,
    ...extra,
  }))

/** Fixed costs, installments and income that arrived in a month, up to a date. */
function planned(month: string, until: string): Expense[] {
  const fixed = fixedCosts.map((c) => record(`${month}-${c.id}`, day(month, c.day), c.name, c.amount, "fixed", c.id))
  const payments: Expense[] = [
    record(`${month}-laptop`, day(month, 5), "Laptop", eur(90_00), "installment", "laptop"),
    record(`${month}-sofa`, day(month, 12), "Sofa", eur(100_00), "installment", "sofa"),
    record(`${month}-coat`, day(month, 25), "Winter coat", usd(66_00), "installment", "coat"),
  ]
  const income: Expense[] = [
    record(`${month}-salary`, day(month, 1), "Studio Belmar", eur(2_400_00), "income", "salary"),
    record(`${month}-freelance`, day(month, 5), "Harrow & Pine", usd(880_00), "income", "freelance"),
  ]
  return [...income, ...fixed, ...payments].filter((e) => e.date <= until)
}

export const earlierExpenses = () => Object.entries(earlier).flatMap(([month, rows]) => everyday(month, rows))

/** Every month from January 2018 to December 2026. */
export const historyExpenses = (): Expense[] =>
  history().flatMap(([month, bought]) =>
    bought.map(({ day: n, merchant, cents, currency, categoryId, note, cash }, i) => ({
      ...record(`${month}-h${i + 1}`, day(month, n), merchant, { cents, currency }, "everyday"),
      categoryId,
      ...(cash ? byHand : {}),
      ...(note ? { note } : {}),
    })),
  )

// ---------- Putting it together ----------

function build(today: string, marchRows: Row[], plans: Installment[]): AppData {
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
    ...everyday("2027-01", january),
    ...everyday("2027-02", february),
    ...everyday(MARCH, marchRows),
  ]
  const learned = spending
    .filter((e) => e.checked && e.categoryId)
    .reduce<LearnedRule[]>((rules, e) => learn(rules, e.merchant, e.categoryId ?? ""), [])
  const suggested = spending.map((expense) => {
    const suggestion = expense.checked ? null : suggest(expense.merchant, { learned, categories, knownShops })
    return suggestion ? { ...expense, suggestion } : expense
  })
  const months = [...PAST_MONTHS, MARCH]
  const updatedAt = `${today}T14:16`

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
    fixedCosts: structuredClone(fixedCosts),
    installments: structuredClone(plans),
    goals: [
      {
        id: "japan",
        name: "Trip to Japan",
        short: "Japan",
        target: eur(2_600_00),
        saved: eur(1_400_00),
        monthly: eur(200_00),
        date: "2027-09-30",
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
    expenses: [...historyExpenses(), ...earlierExpenses(), ...months.flatMap((month) => planned(month, today)), ...suggested].sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    learned,
  }
}

/** Alex's data on Thursday 18 March 2027. A fresh copy every time. */
export const sampleData = () => build("2027-03-18", march, installments)

/** The `month-start` scenario: Monday 1 March 2027, before any everyday spending. */
export const monthStartData = () =>
  build("2027-03-01", [], installments.map((plan) => (plan.id === "coat" ? plan : { ...plan, paid: plan.paid - 1 })))
