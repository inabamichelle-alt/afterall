import { StrictMode, useState } from "react"
import { createBrowserRouter, createMemoryRouter, RouterProvider, type RouteObject } from "react-router"
import { embedded } from "./config/address"
import { MyAccount } from "./screens/Account"
import { Accounts } from "./screens/Accounts"
import { Budget } from "./screens/Budget"
import { ComingUp } from "./screens/ComingUp"
import { ExpenseDetail } from "./screens/ExpenseDetail"
import { GoalDetail } from "./screens/GoalDetail"
import { Assistant, Faq, Help } from "./screens/Help"
import { Home } from "./screens/Home"
import { InstallmentDetail } from "./screens/InstallmentDetail"
import { LimitDetail } from "./screens/LimitDetail"
import { NotFound, Unexpected } from "./screens/NotFound"
import { FixedCosts, IncomePage } from "./screens/Plans"
import { Review } from "./screens/Review"
import { Categories, Learned, NotificationSettings, Settings } from "./screens/Settings"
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
      { path: "/budget", element: <Budget /> },
      { path: "/budget/goal/:id", element: <GoalDetail /> },
      { path: "/budget/limit/:categoryId", element: <LimitDetail /> },
      { path: "/account", element: <MyAccount /> },
      { path: "/settings", element: <Settings /> },
      { path: "/settings/accounts", element: <Accounts /> },
      { path: "/settings/income", element: <IncomePage /> },
      { path: "/settings/fixed-costs", element: <FixedCosts /> },
      { path: "/settings/categories", element: <Categories /> },
      { path: "/settings/learned", element: <Learned /> },
      { path: "/settings/notifications", element: <NotificationSettings /> },
      { path: "/help", element: <Help /> },
      { path: "/help/questions", element: <Faq /> },
      { path: "/help/assistant", element: <Assistant /> },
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
