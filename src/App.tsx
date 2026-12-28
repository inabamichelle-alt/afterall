import { brand } from "./config/brand"

// Phase 0: only proves that the project runs. Screens start in Phase 2.
export function App() {
  return (
    <main>
      <h1>{brand.name}</h1>
      <p>{brand.tagline}</p>
    </main>
  )
}
