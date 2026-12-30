import type { Scenario } from "./demo"

// What the address asks for when the app opens. Read once.

/** The scenarios that have a screen. "first-use" joins in Phase 6. */
export const scenarioNames = {
  "month-start": "Start of month",
  "over-budget": "Over budget",
  "bank-offline": "Bank offline",
  empty: "Nothing yet",
} satisfies Partial<Record<Scenario, string>>

export type OpenScenario = keyof typeof scenarioNames

const params = new URLSearchParams(globalThis.location?.search ?? "")
const asked = params.get("scenario")

export const askedScenario: OpenScenario | null = asked && Object.hasOwn(scenarioNames, asked) ? (asked as OpenScenario) : null

/** In a frame on another page: the app fills it, and the browser's history stays untouched. */
export const embedded = params.get("embed") === "1"

/** Opens the demo from the start of a scenario, or the visitor's own demo with null. */
export function openScenario(name: OpenScenario | null) {
  const next = new URLSearchParams({ ...(embedded ? { embed: "1" } : {}), ...(name ? { scenario: name } : {}) }).toString()
  const url = next ? `/?${next}` : "/"
  if (embedded) window.location.replace(url)
  else window.location.assign(url)
}
