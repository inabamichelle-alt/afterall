import { messages } from "../content/messages"
import { savingTips } from "../content/questions"
import { capStatus, comingMonth, commitments, monthSummary, usualIn, usualSpending } from "./budget"
import { addMonths, monthName, monthNear, monthOf } from "./dates"
import { centsIn, divideDown, divideRounded, format, sum } from "./money"
import type { AppData, Category } from "./types"

// Ways to have more money left, worked out from the person's own numbers. The assistant in Help uses them.
// They are options about the budget. What to do with the money, such as investing, is never advised.

export type Advice = {
  text: string
  points?: string[]
  link?: { to: string; label: string }
  /** Questions to go on with. */
  ask?: string[]
}

export const MORE_LEFT = "How can I have more money left each month?"
const LOWER_COSTS = "How can I lower my fixed costs?"
const HOW_MUCH = "How much should I save each month?"
const budget = { to: "/budget", label: "Open Budget" }

/** How much less is realistic, in percent. More where it is a choice, less where it is needed, and nothing on health. */
const CUTS: Record<string, number> = { "eating-out": 20, shopping: 20, fun: 20, rides: 20, groceries: 10, home: 10, health: 0 }
const OTHER_CUT = 10
const EURO = 1_00
const MONTHS_A_YEAR = 12
const MOST_SPENT = 3
const roundTo = (cents: number, step: number) => divideDown(cents, step) * step

export type Cut = { category: Category; usual: number; less: number; aim: number; ownLimit: boolean }

/** What one category could be: the person's own limit when that is lower, or a percentage of what is usual. */
export function cutIn(data: AppData, category: Category, today: string): Cut | null {
  const usual = roundTo(usualIn(data, category.id, today) ?? 0, EURO)
  const percent = CUTS[category.id] ?? OTHER_CUT
  if (!usual || !percent) return null
  const share = roundTo(divideDown(usual * percent, 100), 5 * EURO)
  const cap = capStatus(data, category.id, monthOf(today))?.cap
  const toLimit = cap === undefined ? 0 : roundTo(Math.max(0, usual - cap), EURO)
  const less = Math.max(share, toLimit)
  return less ? { category, usual, less, aim: usual - less, ownLimit: toLimit >= share } : null
}

/** What each category could be, the largest change first. */
export const cutsIn = (data: AppData, today: string): Cut[] =>
  data.categories.flatMap((category) => cutIn(data, category, today) ?? []).sort((a, b) => b.less - a.less)

const cutText = (cut: Cut, data: AppData) => {
  const money = (cents: number) => format(cents, data.mainCurrency)
  return (cut.ownLimit ? messages.cutToLimit : messages.cutTo)(cut.category.name, money(cut.usual), money(cut.aim), money(cut.less))
}

/** Left in a usual month: next month's plans, and everyday spending as in the last 3 months. */
function usualLeft(data: AppData, today: string): number | null {
  const everyday = usualSpending(data, today)
  const next = comingMonth(data, addMonths(monthOf(today), 1), today)
  return everyday === null || !next.income ? null : next.before - everyday
}

const MONTHS_AHEAD = 12
/** The first installment that ends, and what it frees. */
function nextToEnd(data: AppData, today: string) {
  for (let i = 0; i <= MONTHS_AHEAD; i++) {
    const month = addMonths(monthOf(today), i)
    const last = commitments(data, month).find((c) => c.payment?.last && !c.paid)
    if (last) return { name: last.name, cents: last.cents, month }
  }
  return null
}

const isHousing = (name: string) => /\b(rent|mortgage|housing|loyer)\b/i.test(name)

function fixedCosts(data: AppData, today: string) {
  const next = addMonths(monthOf(today), 1)
  return commitments(data, next)
    .filter((c) => c.kind === "fixed")
    .sort((a, b) => a.cents - b.cents)
}

const SMALL_COSTS = 3
const listOf = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : (words[0] ?? ""))

/** "How can I optimize my budget so I have more money left for investments?" */
export function makeRoom(data: AppData, today: string, forInvesting = false): Advice | null {
  const money = (cents: number) => format(cents, data.mainCurrency)
  const cuts = cutsIn(data, today)
  if (!cuts.length) return null
  const left = usualLeft(data, today)
  const total = sum(cuts.map((cut) => cut.less))
  const small = fixedCosts(data, today)
    .filter((cost) => !isHousing(cost.name))
    .slice(0, SMALL_COSTS)
  const ending = nextToEnd(data, today)
  const [first] = cuts
  return {
    text: [
      forInvesting ? messages.roomForInvesting : null,
      left === null ? null : left >= 0 ? messages.usuallyLeft(money(left)) : messages.usuallyOver(money(-left)),
      messages.roomOptions,
    ]
      .filter(Boolean)
      .join(" "),
    points: [
      ...cuts.map((cut) => cutText(cut, data)),
      messages.cutsTogether(money(total), money(total * MONTHS_A_YEAR)),
      ...(small.length ? [messages.cutFixed(listOf(small.map((cost) => `${cost.name} (${money(cost.cents)})`)))] : []),
      ...(ending ? [messages.endingSoon(ending.name, monthNear(ending.month, today), money(ending.cents))] : []),
      messages.setAsideFirst(forInvesting ? "Investments" : "Savings"),
    ],
    link: budget,
    ask: [...(first ? [`How can I spend less on ${first.category.name}?`] : []), LOWER_COSTS, HOW_MUCH],
  }
}

/** "How can I spend less on Eating out?" */
export function spendLess(data: AppData, category: Category, today: string): Advice {
  const money = (cents: number) => format(cents, data.mainCurrency)
  const usual = roundTo(usualIn(data, category.id, today) ?? 0, EURO)
  const cut = cutIn(data, category, today)
  const tips = savingTips[category.id] ?? savingTips.other ?? []
  const hasLimit = !!capStatus(data, category.id, monthOf(today))
  return {
    text: cut
      ? `${cutText(cut, data)} ${messages.inAYear(money(cut.less * MONTHS_A_YEAR))}`
      : usual
        ? messages.noCut(category.name, money(usual))
        : messages.noHistory(category.name),
    points: tips,
    link: hasLimit ? { to: `/budget/limit/${category.id}`, label: "Open its limit" } : budget,
    ask: [MORE_LEFT],
  }
}

function lowerCosts(data: AppData, today: string): Advice | null {
  const money = (cents: number) => format(cents, data.mainCurrency)
  const costs = fixedCosts(data, today)
  if (!costs.length) return null
  const other = costs.filter((cost) => !isHousing(cost.name))
  return {
    text: messages.fixedTotal(money(sum(costs.map((cost) => cost.cents)))),
    points: [
      ...(other.length ? [messages.cutFixed(listOf(other.slice(0, SMALL_COSTS).map((cost) => `${cost.name} (${money(cost.cents)})`)))] : []),
      ...messages.fixedTips,
    ],
    link: { to: "/settings/fixed-costs", label: "Open Fixed costs" },
    ask: [MORE_LEFT],
  }
}

function spendMost(data: AppData, today: string): Advice | null {
  const money = (cents: number) => format(cents, data.mainCurrency)
  const top = data.categories
    .map((category) => ({ name: category.name, cents: roundTo(usualIn(data, category.id, today) ?? 0, EURO) }))
    .filter(({ cents }) => cents > 0)
    .sort((a, b) => b.cents - a.cents)
    .slice(0, MOST_SPENT)
  if (!top.length) return null
  const largest = fixedCosts(data, today).at(-1)
  return {
    text: messages.mostGoesTo,
    points: [
      ...top.map(({ name, cents }) => messages.aMonth(name, money(cents))),
      ...(largest ? [messages.largestFixed(largest.name, money(largest.cents))] : []),
    ],
    link: { to: "/spending", label: "Open Spending" },
    ask: [MORE_LEFT],
  }
}

const GUIDE = 20
function howMuch(data: AppData, today: string): Advice | null {
  const money = (cents: number) => format(cents, data.mainCurrency)
  const { income, goals } = comingMonth(data, addMonths(monthOf(today), 1), today)
  if (!income) return null
  return {
    text: `${messages.saveGuide(money(divideRounded(income * GUIDE, 100)))} ${goals ? messages.savingNow(money(goals), divideRounded(goals * 100, income)) : messages.notSaving} ${messages.startSmall}`,
    link: budget,
    ask: [MORE_LEFT, "How much should I keep for emergencies?"],
  }
}

function emergencies(data: AppData, today: string): Advice | null {
  const money = (cents: number) => format(cents, data.mainCurrency)
  const fixed = sum(fixedCosts(data, today).map((cost) => cost.cents))
  if (!fixed) return null
  const needs = roundTo(fixed + (usualIn(data, "groceries", today) ?? 0), EURO)
  return { text: messages.reserve(money(needs), money(needs * 3), money(needs * 6)), link: budget, ask: [HOW_MUCH] }
}

function housing(data: AppData, today: string): Advice | null {
  const next = addMonths(monthOf(today), 1)
  const { income } = comingMonth(data, next, today)
  const cost = data.fixedCosts.find((c) => isHousing(c.name) && commitments(data, next).some((planned) => planned.id === c.id))
  if (!cost || !income) return null
  const share = divideRounded(centsIn(cost.amount, data.mainCurrency, data.rate) * 100, income)
  return { text: messages.housingShare(cost.name, share), link: budget, ask: [LOWER_COSTS] }
}

/** "How much did I spend in February?" */
export function spentIn(data: AppData, today: string, month: string): Advice | null {
  const { everyday } = monthSummary(data, today, month)
  if (everyday <= 0) return null
  const usual = usualSpending(data, today)
  const money = (cents: number) => format(cents, data.mainCurrency)
  return {
    text: messages.spentInMonth(monthName(month), money(everyday), usual === null ? null : money(usual)),
    link: { to: `/spending?month=${month.slice(5)}&year=${month.slice(0, 4)}`, label: `See ${monthName(month)}` },
    ask: ["Where does most of my money go?"],
  }
}

/** The questions of the FAQ that the assistant can answer with real amounts. Null without enough data: then the FAQ's own answer is used. */
export const liveAnswers: Record<string, (data: AppData, today: string) => Advice | null> = {
  "more-left": (data, today) => makeRoom(data, today),
  "lower-costs": lowerCosts,
  "spend-most": spendMost,
  "how-much-save": howMuch,
  emergencies,
  rent: housing,
  "last-month": (data, today) => spentIn(data, today, addMonths(monthOf(today), -1)),
}
