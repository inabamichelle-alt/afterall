import { createContext, Fragment, useContext, useEffect, useLayoutEffect, useRef, useState } from "react"
import { messages } from "../content/messages"
import { format } from "../logic/money"
import type { Currency } from "../logic/types"

/** True while amounts are hidden. */
export const AmountsHidden = createContext(false)

const AMOUNT = /(−?[€$][\d,]+\.\d{2})/

/** For messages read aloud. */
export const withoutAmounts = (text: string) => text.split(AMOUNT).map((part, i) => (i % 2 ? messages.amountHidden : part)).join("")

/** Text that may contain amounts. Hidden ones show dots, and are read as "amount hidden". */
export function Say({ children }: { children: string }) {
  const hidden = useContext(AmountsHidden)
  if (!hidden) return <>{children}</>
  return (
    <>
      {children.split(AMOUNT).map((part, i) =>
        i % 2 ? (
          <Fragment key={i}>
            <span aria-hidden="true">••••</span>
            <span className="spoken">{messages.amountHidden}</span>
          </Fragment>
        ) : (
          part
        ),
      )}
    </>
  )
}

const MOVE_MS = 400

/** Moves to a new value without bouncing. Instant with reduced motion. */
function useMoving(cents: number): number {
  const [shown, setShown] = useState(cents)
  const current = useRef(cents)
  useEffect(() => {
    const from = current.current
    if (from === cents) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = cents
      setShown(cents)
      return
    }
    const begin = performance.now()
    let frame = requestAnimationFrame(function step(time) {
      const passed = Math.min(1, Math.max(0, (time - begin) / MOVE_MS))
      // Only the picture moves in fractions. The value itself is always whole cents.
      current.current = passed === 1 ? cents : from + Math.round((cents - from) * (1 - (1 - passed) ** 3))
      setShown(current.current)
      if (passed < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [cents])
  return shown
}

const SIZES = ["xl", "l", "m"] as const

/** The main number. Steps down to a smaller size when it doesn't fit, and is never cut off. */
export function MainNumber({ cents, currency, text }: { cents: number; currency: Currency; text?: string }) {
  const moving = useMoving(cents)
  const box = useRef<HTMLSpanElement>(null)
  const content = text ?? format(moving, currency)
  const length = content.length

  useLayoutEffect(() => {
    const element = box.current
    const parent = element?.parentElement
    if (!element || !parent) return
    const fit = () => {
      for (const size of SIZES) {
        element.dataset.size = size
        if (element.scrollWidth <= parent.clientWidth) break
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(parent)
    document.fonts.addEventListener("loadingdone", fit)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener("loadingdone", fit)
    }
  }, [length])

  return (
    <span ref={box} className="main-number" data-size="xl">
      <Say>{content}</Say>
    </span>
  )
}
