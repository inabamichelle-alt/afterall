import "@fontsource/atkinson-hyperlegible-next/latin-400.css"
import "@fontsource/atkinson-hyperlegible-next/latin-600.css"
import "@fontsource/instrument-sans/latin-400.css"
import "@fontsource/instrument-sans/latin-600.css"
import "@fontsource/source-sans-3/latin-400.css"
import "@fontsource/source-sans-3/latin-600.css"
import "@fontsource/source-serif-4/latin-400.css"
import "@fontsource/source-serif-4/latin-600.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { brand } from "./config/brand"
import "./design/tokens.css"
import "./design/base.css"
import "./design/versions.css"
import "./design/version-a.css"
import "./design/version-b.css"
import "./design/version-c.css"

document.title = brand.name

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
