import { messages } from "../content/messages"
import { MOST_PAYMENTS } from "./installments"

const LARGEST = 1_000_000_00

export type AmountRead = { cents: number; problem: null } | { cents: null; problem: string }

/**
 * Reads what someone typed, without decimal arithmetic. Accepts 24.50 and 24,50,
 * spaces, currency signs and thousands: 1,234.50 or 1.234,50.
 */
export function readAmount(text: string): AmountRead {
  const problem = (message: string): AmountRead => ({ cents: null, problem: message })
  const plain = text.replace(/[\s€$]/g, "")
  if (!plain) return problem(messages.amountMissing)

  // The last separator followed by one or two digits marks the cents. The others group thousands.
  const parts = /^(\d+(?:[.,]\d{3})*|\d*)(?:[.,](\d{1,2})?)?$/.exec(plain)
  if (!parts || !/\d/.test(plain)) return problem(messages.amountNotReadable)
  const [, before = "", after = ""] = parts
  const separators = new Set(before.replace(/\d/g, ""))
  // 1.234,567.89 mixes both separators inside the thousands.
  if (separators.size > 1) return problem(messages.amountNotReadable)

  const whole = before.replace(/\D/g, "").replace(/^0+(?=\d)/, "")
  if (whole.length > 7) return problem(messages.amountTooLarge)
  const cents = Number(whole || "0") * 100 + Number(after.padEnd(2, "0"))
  if (cents === 0) return problem(messages.amountZero)
  if (cents >= LARGEST) return problem(messages.amountTooLarge)
  return { cents, problem: null }
}

/** 2450 becomes "24.50", for filling in a field. */
export const amountText = (cents: number) => {
  const rest = cents % 100
  return `${(cents - rest) / 100}.${String(rest).padStart(2, "0")}`
}

/** ER-16: whole numbers from 1 to 24. */
export function readPayments(text: string): { count: number; problem: null } | { count: null; problem: string } {
  const plain = text.trim()
  const count = /^\d{1,3}$/.test(plain) ? Number(plain) : 0
  return count >= 1 && count <= MOST_PAYMENTS ? { count, problem: null } : { count: null, problem: messages.paymentsProblem }
}
