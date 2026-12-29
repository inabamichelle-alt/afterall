import { useEffect, useLayoutEffect, useRef } from "react"
import { Outlet, useLocation, useNavigationType } from "react-router"
import { AmountsHidden } from "../components/amounts"
import { BottomBar } from "../components/BottomBar"
import { AppMessage } from "../components/notices"
import { brand } from "../config/brand"
import { useApp } from "../state/store"

/** Where each page in the history was scrolled to. */
const places = new Map<string, number>()

/** Every screen: its content, then messages and the bottom bar. */
export function Shell() {
  const app = useApp()
  const { pathname, key } = useLocation()
  const wentBack = useNavigationType() === "POP"
  const scroller = useRef<HTMLDivElement>(null)
  const before = useRef({ pathname, key })

  useLayoutEffect(() => {
    const box = scroller.current
    const from = before.current
    before.current = { pathname, key }
    if (!box) return
    if (from.pathname === pathname) {
      // The same page with a sheet or another filter: it stays where it is.
      if (from.key !== key) places.set(key, box.scrollTop)
      return
    }
    box.scrollTop = wentBack ? (places.get(key) ?? 0) : 0
    // The focus goes back to the row that was opened, or to the title of the new screen.
    const row = wentBack ? box.querySelector<HTMLElement>(`a[href="${CSS.escape(from.pathname)}"]`) : null
    const target = row ?? box.querySelector<HTMLElement>("h1")
    target?.focus({ preventScroll: true })
  }, [pathname, key, wentBack])

  return (
    <AmountsHidden value={app.hidden}>
      <div className="app">
        <div
          className="scroller"
          ref={scroller}
          onScroll={(event) => places.set(before.current.key, event.currentTarget.scrollTop)}
        >
          <Outlet />
        </div>
        <div className="dock">
          <AppMessage />
          <BottomBar />
        </div>
      </div>
    </AmountsHidden>
  )
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title === brand.name ? title : `${title} · ${brand.name}`
  }, [title])
}
