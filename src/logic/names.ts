import { messages } from "../content/messages"
import type { Expense } from "./types"

/** For comparing names: capitals, accents, punctuation and extra spaces don't matter. */
export function normalize(name: string): string {
  const plain = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  const words = plain.replace(/[^\p{L}\p{N}]+/gu, " ").trim()
  return words || plain.trim()
}

export const sameName = (a: string, b: string) => normalize(a) === normalize(b)

/** An expense added by hand without a shop is called "Added by hand". */
export const isNamed = (expense: Expense) => expense.source === "bank" || expense.merchant !== messages.byHand

/** Codes such as "PYMT 4471 KLR", which nobody would recognize (EC-26). */
export const isUnreadable = (name: string) => /\d{4,}/.test(name)
