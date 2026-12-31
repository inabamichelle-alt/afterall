// Calendar arithmetic on plain strings. No time zones, and never the real clock.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const DAY_MS = 86_400_000

const two = (n: number) => String(n).padStart(2, "0")

export const monthOf = (date: string) => date.slice(0, 7)
export const dayOf = (date: string) => Number(date.slice(8, 10))
export const yearOf = (month: string) => Number(month.slice(0, 4))
const monthNumber = (month: string) => Number(month.slice(5, 7))

export function daysInMonth(month: string): number {
  return new Date(Date.UTC(yearOf(month), monthNumber(month), 0)).getUTCDate()
}

export function addMonths(month: string, count: number): string {
  const index = yearOf(month) * 12 + monthNumber(month) - 1 + count
  const inYear = ((index % 12) + 12) % 12
  return `${(index - inYear) / 12}-${two(inYear + 1)}`
}

/** How many months from one to the other. March to September is 6. */
export function monthsBetween(from: string, to: string): number {
  return (yearOf(to) - yearOf(from)) * 12 + monthNumber(to) - monthNumber(from)
}

/** The 29th, 30th and 31st move to the last day of shorter months. */
export function dateIn(month: string, day: number): string {
  return `${month}-${two(Math.min(day, daysInMonth(month)))}`
}

/** How many days from one date to the other. Negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
}

/** Days left in the month, including today. */
export function daysRemaining(today: string): number {
  return daysInMonth(monthOf(today)) - dayOf(today) + 1
}

export function monthName(month: string): string {
  return MONTHS[monthNumber(month) - 1] ?? month
}

/** "November 2027" */
export const monthAndYear = (month: string) => `${monthName(month)} ${yearOf(month)}`

/** Adds the year only when it isn't this year. */
export function monthNear(month: string, today: string): string {
  return yearOf(month) === yearOf(monthOf(today)) ? monthName(month) : monthAndYear(month)
}

export const weekday = (date: string) => WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()] ?? ""

export const dayBefore = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10)

/** "22 March" */
export const dayAndMonth = (date: string) => `${dayOf(date)} ${monthName(monthOf(date))}`

/** "Thursday 18 March", or "Saturday 9 June 2018" in another year. */
export const fullDate = (date: string, today: string) => `${weekday(date)} ${dayOf(date)} ${monthNear(monthOf(date), today)}`

/** "Thursday 18 March at 14:20", or only the day when the time isn't known. "at" stays with the time on a narrow screen. */
export const withTime = (day: string, time: string | undefined) => (time ? `${day} at\u00a0${time}` : day)

export function isActiveIn(item: { from: string; until?: string }, month: string): boolean {
  return item.from <= month && (item.until === undefined || month <= item.until)
}

/** "2027-03-18T14:20" and 4 make "2027-03-18T14:16". */
export const minutesBefore = (moment: string, minutes: number) =>
  new Date(Date.parse(`${moment}Z`) - minutes * 60_000).toISOString().slice(0, 16)

/** Whole minutes between two moments written "2027-03-18T14:20". */
export const minutesBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}Z`) - Date.parse(`${from}Z`)) / 60_000)
