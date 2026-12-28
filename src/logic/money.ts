import type { Currency, Money } from "./types"

// Rates are whole numbers: 11000 means €1 = $1.10. Everything below stays in whole numbers.
const RATE_UNIT = 10_000

/** Whole-number division for positive numbers. Half a cent rounds up. */
export function divideRounded(amount: number, by: number): number {
  const doubled = 2 * amount + by
  return (doubled - (doubled % (2 * by))) / (2 * by)
}

export function divideDown(amount: number, by: number): number {
  return (amount - (amount % by)) / by
}

export function divideUp(amount: number, by: number): number {
  return divideDown(amount + by - 1, by)
}

export function convert(money: Money, to: Currency, rate: number): Money {
  return { cents: centsIn(money, to, rate), currency: to }
}

export function centsIn(money: Money, to: Currency, rate: number): number {
  if (money.currency === to) return money.cents
  // Amounts below zero round like their positive twin, so a refund cancels its purchase.
  const size = Math.abs(money.cents)
  const converted = to === "EUR" ? divideRounded(size * RATE_UNIT, rate) : divideRounded(size * rate, RATE_UNIT)
  return money.cents < 0 && converted > 0 ? -converted : converted
}

/** Splits evenly. The last part takes the difference. */
export function splitEvenly(cents: number, parts: number): number[] {
  const each = divideDown(cents, parts)
  return Array.from({ length: parts }, (_, i) => (i === parts - 1 ? cents - each * (parts - 1) : each))
}

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

const formats: Record<Currency, Intl.NumberFormat> = {
  EUR: new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }),
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
}

/** "€1,234.50", or "−€40.00" with a real minus sign. */
export function format(cents: number, currency: Currency): string {
  const size = Math.abs(cents)
  // Passed as text, so the amount never becomes a decimal number.
  const text = `${divideDown(size, 100)}.${String(size % 100).padStart(2, "0")}` as `${number}`
  return `${cents < 0 ? "−" : ""}${formats[currency].format(text)}`
}

/** "$22.00 · €20.00": the original first, and the converted amount only when it differs. */
export function formatBoth(money: Money, main: Currency, rate: number): string {
  const original = format(money.cents, money.currency)
  return money.currency === main ? original : `${original} · ${format(centsIn(money, main, rate), main)}`
}
