import { normalize, sameName } from "./names"
import type { AppData, Category, Expense } from "./types"

/** The category that already has this name, ignoring capitals and accents. */
export const findSameName = (categories: Category[], name: string, exceptId?: string) =>
  categories.find((category) => category.id !== exceptId && sameName(category.name, name))

/** Words that decide the icon. The same simple rules as the suggestions: no AI calls. */
const ICON_WORDS: Record<string, string[]> = {
  gift: ["gift", "present", "birthday", "wedding"],
  plane: ["travel", "trip", "holiday", "vacation", "flight", "hotel"],
  "paw-print": ["pet", "dog", "cat", "vet", "animal"],
  baby: ["baby", "kid", "child", "children", "family", "daycare"],
  book: ["book", "reading", "magazine"],
  "graduation-cap": ["school", "study", "studies", "course", "class", "education", "university", "learning"],
  dumbbell: ["gym", "sport", "fitness", "yoga", "exercise"],
  bike: ["bike", "bicycle", "cycling"],
  shirt: ["clothes", "clothing", "shoe", "fashion"],
  scissors: ["hair", "beauty", "haircut", "barber", "nail"],
  coffee: ["coffee", "tea", "breakfast"],
  music: ["music", "concert", "festival"],
  gamepad: ["game", "gaming", "hobby", "hobbies"],
  sprout: ["garden", "plant", "flower"],
  wrench: ["repair", "tool", "maintenance"],
  briefcase: ["work", "office", "business"],
  "heart-handshake": ["charity", "donation", "giving"],
  smartphone: ["phone", "tech", "electronics", "gadget", "app"],
  "shopping-basket": ["food", "market", "supermarket"],
  utensils: ["restaurant", "lunch", "dinner", "takeaway", "bar", "drink"],
  car: ["car", "taxi", "parking", "fuel", "transport"],
  house: ["house", "furniture", "rent"],
  "heart-pulse": ["doctor", "medicine", "dentist", "pharmacy", "therapy"],
  ticket: ["cinema", "theatre", "museum", "event"],
}

export function iconFor(name: string): string {
  const words = normalize(name).split(" ").flatMap((word) => [word, word.replace(/s$/, ""), word.replace(/es$/, "")])
  return Object.entries(ICON_WORDS).find(([, list]) => list.some((word) => words.includes(word)))?.[0] ?? "tag"
}

/** The caller has checked that the name isn't empty or taken. */
export function createCategory(data: AppData, name: string): { data: AppData; id: string } {
  const used = new Set(data.categories.map((category) => category.id))
  let number = 1
  while (used.has(`own-${number}`)) number++
  const id = `own-${number}`
  return { id, data: { ...data, categories: [...data.categories, { id, name: name.trim(), icon: iconFor(name) }] } }
}

/** The caller has checked the name. Past expenses follow, because they only know the id. */
export const changeCategory = (data: AppData, id: string, name: string, icon: string): AppData => ({
  ...data,
  categories: data.categories.map((category) => (category.id === id ? { ...category, name: name.trim(), icon } : category)),
})

/** Every icon to choose from. */
export const categoryIcons = [...Object.keys(ICON_WORDS), "shopping-bag", "tag"]

/** How many expenses would have to move. */
export const usesOf = (data: AppData, id: string) =>
  data.expenses.filter((e) => e.categoryId === id || e.suggestion?.categoryId === id || hasSplit(e, id)).length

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
    // What moved between it and another limit goes back.
    capMoves: data.capMoves.filter((move) => move.from !== id && move.to !== id),
    // Without expenses there is nowhere to move to, and nothing left to remember.
    learned: moveTo
      ? data.learned.map((rule) => (rule.categoryId === id ? { ...rule, categoryId: moveTo } : rule))
      : data.learned.filter((rule) => rule.categoryId !== id),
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
