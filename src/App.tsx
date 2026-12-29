import { StrictMode, useState } from "react"
import { createBrowserRouter, RouterProvider, type RouteObject } from "react-router"
import { ComingUp } from "./screens/ComingUp"
import { ExpenseDetail } from "./screens/ExpenseDetail"
import { Home } from "./screens/Home"
import { NotFound, Unexpected } from "./screens/NotFound"
import { Shell } from "./screens/Shell"
import { Spending } from "./screens/Spending"
import { StoreProvider, type Situation } from "./state/store"

const screens = (extra: RouteObject[]): RouteObject[] => [
  {
    element: <Shell />,
    errorElement: <Unexpected />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/spending", element: <Spending /> },
      { path: "/spending/:id", element: <ExpenseDetail /> },
      { path: "/coming-up", element: <ComingUp /> },
      ...extra,
      { path: "*", element: <NotFound /> },
    ],
  },
]

export function App({ extra = [], situation }: { extra?: RouteObject[]; situation?: Situation | undefined }) {
  const [router] = useState(() => createBrowserRouter(screens(extra)))
  return (
    <StrictMode>
      <StoreProvider situation={situation}>
        <RouterProvider router={router} />
      </StoreProvider>
    </StrictMode>
  )
}
