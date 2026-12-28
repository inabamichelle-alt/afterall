import { BrowserRouter, Navigate, Route, Routes } from "react-router"
import { Versions } from "./screens/Versions"

// Phase 2: only the three looks. The real screens and the "not found" page start in Phase 3.
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/versions" element={<Versions />} />
        <Route path="*" element={<Navigate to="/versions" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
