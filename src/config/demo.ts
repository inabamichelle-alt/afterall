// The demo never reads the real date, so it looks the same on any day.
const DEMO_NOW = "2027-03-18T14:20"
const MONTH_START_NOW = "2027-03-01T14:20"

export type Scenario = "month-start" | "over-budget" | "bank-offline" | "first-use" | "empty"

let running: Scenario | undefined

/** Called once, before the first screen, when the address names a scenario. */
export const runScenario = (scenario: Scenario | undefined) => {
  running = scenario
}

/** The only place the date comes from. `month-start` is the only scenario with its own. */
export function now(scenario = running): string {
  return scenario === "month-start" ? MONTH_START_NOW : DEMO_NOW
}

export const today = (scenario?: Scenario) => now(scenario).slice(0, 10)

/** "Demo rate: €1 = $1.10" */
export const DEMO_RATE = 11_000
