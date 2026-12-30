import "@fontsource/instrument-sans/latin-400.css"
import "@fontsource/instrument-sans/latin-600.css"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { askedScenario } from "./config/address"
import { runScenario } from "./config/demo"
import { startScenario } from "./data/scenarios"
import "./design/tokens.css"
import "./design/base.css"

const root = createRoot(document.getElementById("root")!)

if (askedScenario) runScenario(askedScenario)
const scenario = askedScenario ? startScenario(askedScenario) : undefined

if (import.meta.env.DEV || import.meta.env.MODE === "test") {
  // The live build drops this branch, and the test pages with it.
  void import("./dev").then(({ devRoutes, devSituation }) => {
    root.render(<App extra={devRoutes} situation={devSituation() ?? scenario} />)
  })
} else {
  root.render(<App situation={scenario} />)
}
