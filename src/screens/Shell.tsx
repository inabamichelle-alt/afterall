import { useEffect, useLayoutEffect, useRef } from "react"
import { Outlet, useLocation, useNavigationType } from "react-router"
import { AmountsHidden } from "../components/amounts"
import { BottomBar } from "../components/BottomBar"
import { AppMessage } from "../components/notices"
import { embedded } from "../config/address"
import { brand } from "../config/brand"
import { useSheet } from "../components/sheets"
import { useApp } from "../state/store"
import { DemoBar, DemoPanel, DemoSheet, useFirstEvent, useWide } from "./Demo"
import { LimitSheet, MoveSheet } from "./LimitSheets"
import { ArrivalSheet } from "./Sorting"
import { Welcome } from "./Welcome"

/** Where each page in the history was scrolled to. */
const places = new Map<string, number>()

/** Every screen: its content, then messages and the bottom bar. */
export function Shell() {
  const app = useApp()
  const { pathname, key } = useLocation()
  const wentBack = useNavigationType() === "POP"
  const scroller = useRef<HTMLDivElement>(null)
  const before = useRef({ pathname, key })
  const wide = useWide()
  const { sheet, about, open, close } = useSheet<"arrival" | "demo" | "move" | "raise">()
  const arriving = sheet === "arrival" ? app.data.expenses.find((e) => e.id === about) : undefined
  useFirstEvent(app.firstEvent)

  // The number on Home moves once the sheet of a new expense has closed.
  const { sheetClosed } = app
  const wasOpen = useRef(false)
  useEffect(() => {
    const isOpen = sheet === "arrival"
    if (wasOpen.current && !isOpen) sheetClosed()
    wasOpen.current = isOpen
  }, [sheet, sheetClosed])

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

  // Logging out and continuing change the whole screen, so the focus goes to the new title.
  const stage = useRef<HTMLDivElement>(null)
  const { loggedOut } = app
  const wasLoggedOut = useRef(loggedOut)
  useLayoutEffect(() => {
    if (wasLoggedOut.current === loggedOut) return
    wasLoggedOut.current = loggedOut
    stage.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true })
  }, [loggedOut])

  if (loggedOut) {
    return (
      <div className="stage" data-embedded={embedded || undefined} ref={stage}>
        <div className="app">
          <div className="scroller">
            <Welcome />
          </div>
        </div>
      </div>
    )
  }

  return (
    <AmountsHidden value={app.hidden}>
      <div className="stage" data-embedded={embedded || undefined} ref={stage}>
        {!wide && <DemoBar />}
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
        {wide && <DemoPanel />}
        {sheet === "demo" && <DemoSheet onClose={close} />}
        {sheet === "move" && about && (
          <MoveSheet categoryId={about} onClose={close} onRaise={() => open("raise", { about, instead: true })} />
        )}
        {sheet === "raise" && about && <LimitSheet categoryId={about} onClose={close} />}
        {arriving && <ArrivalSheet key={arriving.id} expense={arriving} onClose={close} loading={app.loading} />}
      </div>
    </AmountsHidden>
  )
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title === brand.name ? title : `${title} · ${brand.name}`
  }, [title])
}
