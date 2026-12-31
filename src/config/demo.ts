// The demo runs on the real day, read once when the page opens. Its months and expenses are built around it (data/sample.ts).

const two = (n: number) => String(n).padStart(2, "0")

/** The visitor's own day and time: "2026-12-30T14:20". */
function realNow(): string {
  const d = new Date()
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`
}

/** The tests and the test pages always see the same day, so their figures can be checked. The live build leaves this out. */
function testDay(): string | null {
  const { search = "", pathname = "" } = globalThis.location ?? {}
  const params = new URLSearchParams(search)
  if (import.meta.env.MODE !== "test" && !params.has("situation") && !pathname.startsWith("/dev/")) return null
  return `${params.get("today") ?? "2027-03-18"}T14:20`
}

const fixed = import.meta.env.DEV || import.meta.env.MODE === "test" ? testDay() : null
const opened = fixed ?? realNow()

export type Scenario = "month-start" | "over-budget" | "bank-offline" | "empty"

let running: Scenario | undefined

/** Called once, before the first screen, when the address names a scenario. */
export const runScenario = (scenario: Scenario | undefined) => {
  running = scenario
}

let testNow: string | undefined

/** For the test pages only, before the first screen: another date, such as the last day of the month (EC-03). */
export const setTestDate = (date: string | undefined) => {
  testNow = date
}

/** The only place the date comes from. `month-start` is the only scenario with its own: the 1st of this month. */
export function now(scenario = running): string {
  return scenario === "month-start" ? `${opened.slice(0, 7)}-01${opened.slice(10)}` : (testNow ?? opened)
}

export const today = (scenario?: Scenario) => now(scenario).slice(0, 10)

/** The page stayed open past midnight. */
export const isAnotherDay = () => !fixed && realNow().slice(0, 10) !== opened.slice(0, 10)

/** The time at this moment, "14:20", for something that is paid now. Null past midnight, because the page still shows the day before. */
export const clock = (): string | null => (isAnotherDay() ? null : (fixed ? now() : realNow()).slice(11, 16))

/** Later today, so it can't have been paid yet. */
export const isStillToCome = (date: string, time: string) => {
  const current = clock()
  return current !== null && date === today() && time > current
}

/** "Demo rate: €1 = $1.10" */
export const DEMO_RATE = 11_000
