import { messages } from "../content/messages"
import { categoryOf } from "./budget"
import { isNamed, normalize, sameName } from "./names"
import type { AppData, Category, Expense, LearnedRule, Suggestion } from "./types"

// Simulated AI (SDD section 9): simple rules in the browser. No AI calls.

export type KnownShop = { merchant: string; categoryId: string }

const SURE_AFTER = 2

/** Words in a shop's name that point to one of the starting categories. */
const NAME_WORDS: Record<string, string> = {
  market: "groceries",
  supermarket: "groceries",
  bakery: "eating-out",
  cafe: "eating-out",
  restaurant: "eating-out",
  taxi: "rides",
  cinema: "fun",
  theatre: "fun",
  pharmacy: "health",
  dentist: "health",
}

/** Null means: "We're not sure about this one. Where does it go?" */
export function suggest(
  merchant: string,
  options: { learned: LearnedRule[]; categories: Category[]; knownShops?: KnownShop[]; displayName?: string },
): Suggestion | null {
  const { learned, categories, knownShops = [], displayName = merchant } = options
  const category = (id: string) => categories.find((c) => c.id === id)

  const rule = learned.find((r) => sameName(r.merchant, merchant))
  if (rule && category(rule.categoryId)) {
    return rule.byHand || rule.times >= SURE_AFTER
      ? { categoryId: rule.categoryId, level: "sure", reason: messages.learned(displayName) }
      : { categoryId: rule.categoryId, level: "likely", reason: messages.bestGuess }
  }

  const known = knownShops.find((shop) => sameName(shop.merchant, merchant))
  const knownCategory = known && category(known.categoryId)
  if (knownCategory) {
    const reason = messages.bestGuessBecause(messages.knownShop(displayName, knownCategory.name))
    return { categoryId: knownCategory.id, level: "likely", reason }
  }

  for (const word of normalize(merchant).split(" ")) {
    const id = Object.hasOwn(NAME_WORDS, word) ? NAME_WORDS[word] : undefined
    if (id && category(id)) {
      return { categoryId: id, level: "likely", reason: messages.bestGuessBecause(messages.nameMentions(word)) }
    }
  }
  return null
}

/**
 * The same choice adds up. A different one starts again at 1, so the suggestion drops to "likely".
 * What was corrected in Settings isn't changed by one expense that goes elsewhere.
 */
export function learn(rules: LearnedRule[], merchant: string, categoryId: string): LearnedRule[] {
  const rule = rules.find((r) => sameName(r.merchant, merchant))
  if (!rule) return [...rules, { merchant, categoryId, times: 1 }]
  if (rule.byHand && rule.categoryId !== categoryId) return rules
  const times = rule.categoryId === categoryId ? rule.times + 1 : 1
  return rules.map((r) => (r === rule ? { ...r, categoryId, times } : r))
}

/** UC-39: the person corrects what was learned. New expenses follow it, and so do those that still wait to be checked. */
export function correctRule(data: AppData, merchant: string, categoryId: string): AppData {
  const learned = data.learned.map((r) => (r.merchant === merchant ? { merchant, categoryId, times: 1, byHand: true } : r))
  return {
    ...data,
    learned,
    expenses: data.expenses.map((e) => {
      if (e.checked || e.categoryId || !e.suggestion || !sameName(e.merchant, merchant)) return e
      const suggestion = suggest(e.merchant, { learned, categories: data.categories, ...(e.merchantAlias ? { displayName: e.merchantAlias } : {}) })
      return suggestion ? { ...e, suggestion } : e
    }),
  }
}

const canMove = (e: Expense, merchant: string, categoryId: string) =>
  (e.kind === "everyday" || e.kind === "refund") && !e.splits?.length && sameName(e.merchant, merchant) && categoryOf(e) !== categoryId

/** Every expense from this shop that is still in another category. */
export const shopElsewhere = (data: AppData, merchant: string, categoryId: string): Expense[] =>
  data.expenses.filter((e) => canMove(e, merchant, categoryId))

/** "Change them", for a whole shop. */
export const moveShop = (data: AppData, merchant: string, categoryId: string): AppData => ({
  ...data,
  expenses: data.expenses.map((e) => (canMove(e, merchant, categoryId) ? { ...e, categoryId, checked: true } : e)),
})

/** The person confirms the suggestion or picks another category. */
export function chooseCategory(data: AppData, expenseId: string, categoryId: string): AppData {
  const expense = data.expenses.find((e) => e.id === expenseId)
  if (!expense) return data
  return {
    ...data,
    // Without a shop there is nothing to remember.
    learned: isNamed(expense) ? learn(data.learned, expense.merchant, categoryId) : data.learned,
    expenses: data.expenses.map((e) => (e.id === expenseId ? { ...e, categoryId, checked: true } : e)),
  }
}

/** Earlier expenses from the same shop that sit in another category. Split ones are left alone. */
export function earlierElsewhere(data: AppData, expense: Expense, categoryId: string): Expense[] {
  if (!isNamed(expense)) return []
  return data.expenses.filter(
    (e) => e.id !== expense.id && e.date <= expense.date && canMove(e, expense.merchant, categoryId),
  )
}

/** "Change them": also updates past months. It still counts as one choice. */
export function changeEarlier(data: AppData, expense: Expense, categoryId: string): AppData {
  const ids = new Set(earlierElsewhere(data, expense, categoryId).map((e) => e.id))
  return { ...data, expenses: data.expenses.map((e) => (ids.has(e.id) ? { ...e, categoryId, checked: true } : e)) }
}
