import { StrictMode, useState } from "react"
import { createBrowserRouter, createMemoryRouter, RouterProvider, type RouteObject } from "react-router"
import { embedded } from "./config/address"
import { ComingUp } from "./screens/ComingUp"
import { ExpenseDetail } from "./screens/ExpenseDetail"
import { Home } from "./screens/Home"
import { InstallmentDetail } from "./screens/InstallmentDetail"
import { NotFound, Unexpected } from "./screens/NotFound"
import { Review } from "./screens/Review"
import { Shell } from "./screens/Shell"
import { Spending } from "./screens/Spending"
import { TryPurchase } from "./screens/TryPurchase"
import { StoreProvider, type Situation } from "./state/store"

const screens = (extra: RouteObject[]): RouteObject[] => [
  {
    element: <Shell />,
    errorElement: <Unexpected />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/spending", element: <Spending /> },
      { path: "/spending/review", element: <Review /> },
      { path: "/spending/:id", element: <ExpenseDetail /> },
      { path: "/coming-up", element: <ComingUp /> },
      { path: "/coming-up/try", element: <TryPurchase /> },
      { path: "/coming-up/installment/:id", element: <InstallmentDetail /> },
      ...extra,
      { path: "*", element: <NotFound /> },
    ],
  },
]

export function App({ extra = [], situation }: { extra?: RouteObject[]; situation?: Situation | undefined }) {
  const [router] = useState(() => {
    if (!embedded) return createBrowserRouter(screens(extra))
    // In a frame, Back belongs to the page around it.
    const { pathname, search } = window.location
    return createMemoryRouter(screens(extra), { initialEntries: [pathname + search] })
  })
  return (
    <StrictMode>
      <StoreProvider situation={situation}>
        <RouterProvider router={router} />
      </StoreProvider>
    </StrictMode>
  )
}
