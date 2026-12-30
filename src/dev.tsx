import type { RouteObject } from "react-router"
import { setTestDate } from "./config/demo"
import { isSituation, situations } from "./data/situations"
import { Components } from "./screens/dev/Components"
import { Situations } from "./screens/dev/Situations"
import type { Situation } from "./state/store"

// Test pages. main.tsx only loads this file outside the live build.

/** ER-20: a screen that breaks. */
function Crash(): never {
  throw new Error("A test of ER-20")
}

export const devRoutes: RouteObject[] = [
  { path: "/dev/components", element: <Components /> },
  { path: "/dev/situations", element: <Situations /> },
  { path: "/dev/crash", element: <Crash /> },
]

export function devSituation() {
  const name = new URLSearchParams(window.location.search).get("situation")
  const situation: Situation | undefined = isSituation(name) ? situations[name].make() : undefined
  if (situation?.now) setTestDate(situation.now)
  return situation
}
