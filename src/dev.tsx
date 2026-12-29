import type { RouteObject } from "react-router"
import { isSituation, situations } from "./data/situations"
import { Components } from "./screens/dev/Components"
import { Situations } from "./screens/dev/Situations"

// Test pages. main.tsx only loads this file outside the live build.

export const devRoutes: RouteObject[] = [
  { path: "/dev/components", element: <Components /> },
  { path: "/dev/situations", element: <Situations /> },
]

export function devSituation() {
  const name = new URLSearchParams(window.location.search).get("situation")
  return isSituation(name) ? situations[name].make() : undefined
}
