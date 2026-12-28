import { sameName } from "./names"
import type { AppData, Category, Expense } from "./types"

/** The category that already has this name, ignoring capitals and accents. */
export const findSameName = (categories: Category[], name: string, exceptId?: string) =>
  categories.find((category) => category.id !== exceptId && sameName(category.name, name))

/** Whether to ask where its expenses go before deleting it. */
export function isCategoryUsed(data: AppData, id: string): boolean {
  return (
    data.caps.some((cap) => cap.categoryId === id) ||
    data.expenses.some((e) => e.categoryId === id || e.suggestion?.categoryId === id || hasSplit(e, id))
  )
}

const hasSplit = (expense: Expense, id: string) => !!expense.splits?.some((split) => split.categoryId === id)

/** Moves everything to another category and removes the cap. */
export function deleteCategory(data: AppData, id: string, moveTo: string): AppData {
  if (id === moveTo) return data
  return {
    ...data,
    categories: data.categories.filter((category) => category.id !== id),
    caps: data.caps.filter((cap) => cap.categoryId !== id),
    learned: data.learned.map((rule) => (rule.categoryId === id ? { ...rule, categoryId: moveTo } : rule)),
    expenses: data.expenses.map((expense) => {
      const moved = { ...expense }
      if (expense.categoryId === id) moved.categoryId = moveTo
      if (expense.suggestion?.categoryId === id) {
        // The old reason names the deleted category, or a choice that wasn't made for the new one.
        if (expense.categoryId === null) moved.categoryId = moveTo
        delete moved.suggestion
      }
      if (expense.splits && hasSplit(expense, id)) {
        const cents = new Map<string, number>()
        for (const split of expense.splits) {
          const target = split.categoryId === id ? moveTo : split.categoryId
          cents.set(target, (cents.get(target) ?? 0) + split.cents)
        }
        moved.splits = [...cents].map(([categoryId, amount]) => ({ categoryId, cents: amount }))
      }
      return moved
    }),
  }
}
