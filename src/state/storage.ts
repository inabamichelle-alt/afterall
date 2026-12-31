import { earlierExpenses, historyExpenses, sampleData } from "../data/sample"
import { now, today } from "../config/demo"
import { catchUp } from "../logic/catchUp"
import { monthOf } from "../logic/dates"
import type { AppData, Expense, Notifications, Profile } from "../logic/types"

const KEY = "afterall:v1"
const VERSION = 4

/** One change that can be taken back. `id` is the expense it belongs to. */
export type Undo = { id: string; label: string; before: Partial<AppData> }

/** Everything that stays after the page closes. */
export type Saved = {
  version: typeof VERSION
  /** The day the data was last brought up to date. */
  day: string
  data: AppData
  hidden: boolean
  /** After "Log out": every address shows the welcome page until the person continues. */
  loggedOut: boolean
  lastChange: Undo | null
  /** How many of the 8 simulated purchases have arrived. */
  simulated: number
}

export const startingPoint = (data = sampleData()): Saved => ({ version: VERSION, day: today(), data, hidden: false, loggedOut: false, lastChange: null, simulated: 0 })

// ---------- Checking what was saved ----------

type Loose = Record<string, unknown>
const isObject = (value: unknown): value is Loose => typeof value === "object" && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === "string"
const isWhole = (value: unknown): value is number => Number.isSafeInteger(value)
const isDate = (value: unknown) => isText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value)
const isTime = (value: unknown) => isText(value) && /^\d{2}:\d{2}$/.test(value)
const isMoney = (value: unknown) =>
  isObject(value) && isWhole(value.cents) && (value.currency === "EUR" || value.currency === "USD")

const isExpense = (value: unknown) =>
  isObject(value) &&
  isText(value.id) &&
  isText(value.merchant) &&
  isMoney(value.paid) &&
  isWhole(value.rate) &&
  value.rate > 0 &&
  isDate(value.date) &&
  (value.time === undefined || isTime(value.time)) &&
  isText(value.accountId) &&
  isText(value.kind) &&
  typeof value.checked === "boolean" &&
  typeof value.inBudget === "boolean" &&
  (value.splits === undefined ||
    (Array.isArray(value.splits) && value.splits.every((s) => isObject(s) && isText(s.categoryId) && isWhole(s.cents))))

const named = (value: unknown) => isObject(value) && isText(value.id) && isText(value.name)

/** What each list must hold for the screens to work. */
const lists: Record<string, (item: unknown) => boolean> = {
  accounts: (a) => named(a) && isText((a as Loose).updatedAt) && isText((a as Loose).status),
  categories: (c) => named(c) && isText((c as Loose).icon),
  incomes: (i) => named(i) && isMoney((i as Loose).amount) && isWhole((i as Loose).day) && isText((i as Loose).from),
  fixedCosts: (c) => named(c) && isMoney((c as Loose).amount) && isWhole((c as Loose).day) && isText((c as Loose).from),
  installments: (i) =>
    named(i) && isMoney((i as Loose).total) && isWhole((i as Loose).payments) && isDate((i as Loose).firstDate) && isWhole((i as Loose).paid) &&
    ((i as Loose).paidOff === undefined || (isObject((i as Loose).paidOff) && isDate(((i as Loose).paidOff as Loose).date))),
  goals: (g) => named(g) && isMoney((g as Loose).target) && isMoney((g as Loose).saved) && isMoney((g as Loose).monthly),
  goalDeposits: (d) => isObject(d) && isText(d.goalId) && isText(d.month) && isMoney(d.amount),
  goalReleases: (r) => isObject(r) && isText(r.month) && isMoney(r.amount),
  caps: (c) => isObject(c) && isText(c.categoryId) && isMoney(c.amount) && isText(c.from),
  capMoves: (m) => isObject(m) && isText(m.month) && isText(m.from) && isText(m.to) && isMoney(m.amount),
  expenses: isExpense,
  learned: (r) => isObject(r) && isText(r.merchant) && isText(r.categoryId) && isWhole(r.times),
}

const listsAreFine = (data: Loose, all: boolean) =>
  Object.entries(lists).every(([name, isFine]) => {
    const list = data[name]
    // Only there once a goal was deleted.
    return list === undefined ? !all || name === "goalReleases" : Array.isArray(list) && list.every(isFine)
  })

/** Added in version 4. Anything that can't be read becomes the starting value. */
function withAccount(data: Loose): Loose {
  const start = sampleData()
  const { profile, notifications } = data
  const isProfile = (value: unknown): value is Profile => isObject(value) && isText(value.name) && isText(value.email)
  const isSet = (value: unknown): value is Notifications =>
    isObject(value) && Object.keys(start.notifications).every((name) => typeof value[name] === "boolean")
  return {
    ...data,
    profile: isProfile(profile) ? profile : start.profile,
    notifications: isSet(notifications) ? notifications : start.notifications,
  }
}

/** The older expenses that each earlier version didn't have yet. */
const missingIn = (version: unknown): Expense[] | null => {
  if (version === 1) return [...historyExpenses(), ...earlierExpenses()]
  if (version === 2) return historyExpenses()
  return version === 3 ? [] : null
}

/** Adds what is missing, also to Undo, which would take it away again. The changes someone made stay. */
function upgraded(saved: Loose): Loose {
  const missing = missingIn(saved.version)
  if (!missing || !isObject(saved.data) || !Array.isArray(saved.data.expenses)) return saved
  const add = (data: Loose) => (Array.isArray(data.expenses) ? { ...data, expenses: [...missing, ...data.expenses] } : data)
  const { lastChange } = saved
  return {
    ...saved,
    version: VERSION,
    data: add(saved.data),
    lastChange: isObject(lastChange) && isObject(lastChange.before) ? { ...lastChange, before: add(lastChange.before) } : null,
  }
}

/** Null when it is damaged or from another version. */
export function readSaved(text: string | null): Saved | null {
  if (!text) return null
  try {
    const found: unknown = JSON.parse(text)
    if (!isObject(found)) return null
    const saved = upgraded(found)
    if (saved.version !== VERSION || !isObject(saved.data)) return null
    const { data, lastChange } = saved
    if ((data.mainCurrency !== "EUR" && data.mainCurrency !== "USD") || !isWhole(data.rate) || data.rate <= 0) return null
    if (data.rateFrom !== undefined && !isDate(data.rateFrom)) return null
    if (!listsAreFine(data, true)) return null
    const undo = isObject(lastChange) && isText(lastChange.id) && isObject(lastChange.before) && listsAreFine(lastChange.before, false)
    return {
      version: VERSION,
      // Before the demo followed the real day, it was always this one.
      day: isDate(saved.day) ? (saved.day as string) : "2027-03-18",
      data: withAccount(data) as unknown as AppData,
      hidden: saved.hidden === true,
      loggedOut: saved.loggedOut === true,
      lastChange: undo ? (lastChange as unknown as Undo) : null,
      simulated: isWhole(saved.simulated) && saved.simulated > 0 ? saved.simulated : 0,
    }
  } catch {
    return null
  }
}

// ---------- The browser's storage ----------

type Store = Pick<Storage, "getItem" | "setItem">

/** Private windows and embedded pages can refuse even to name their storage. */
function browserStore(): Store | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** Later in the same month, every change stays. In another month the demo starts again, because its examples belong to one month. */
function broughtUpToDate(saved: Saved): { saved: Saved; newMonth: boolean } {
  const day = today()
  if (monthOf(saved.day) !== monthOf(day)) return { saved: { ...startingPoint(), hidden: saved.hidden }, newMonth: true }
  // A clock that was put back: nothing new has happened yet.
  if (saved.day > day) return { saved, newMonth: false }
  const data = catchUp(saved.data, saved.day, now())
  // An Undo from before the new payments would take them away again.
  const lastChange = data.expenses === saved.data.expenses ? saved.lastChange : null
  return { saved: { ...saved, day, data, lastChange }, newMonth: false }
}

/** `blocked` means the app works, but only until the page closes. */
export function load(store: Store | null = browserStore()): { saved: Saved; blocked: boolean; newMonth: boolean } {
  try {
    if (!store) return { saved: startingPoint(), blocked: true, newMonth: false }
    const found = readSaved(store.getItem(KEY))
    const { saved, newMonth } = found ? broughtUpToDate(found) : { saved: startingPoint(), newMonth: false }
    store.setItem(KEY, JSON.stringify(saved))
    return { saved, blocked: false, newMonth }
  } catch {
    return { saved: startingPoint(), blocked: true, newMonth: false }
  }
}

/** False when the browser refused. Nothing changes then. */
export function save(saved: Saved, store: Store | null = browserStore()): boolean {
  try {
    if (!store) return false
    store.setItem(KEY, JSON.stringify(saved))
    return true
  } catch {
    return false
  }
}

/** What another tab saved, if it can be read. */
export function readAgain(store: Store | null = browserStore()): Saved | null {
  try {
    return store ? readSaved(store.getItem(KEY)) : null
  } catch {
    return null
  }
}
