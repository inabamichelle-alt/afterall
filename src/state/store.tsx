import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react"
import { now, today, type Scenario } from "../config/demo"
import { messages } from "../content/messages"
import { knownShops } from "../data/knownShops"
import { receive as fromBank, updateFixedCost, type Arrival, type BankEvent } from "../logic/bank"
import { messageAfter } from "../logic/budget"
import { createCategory } from "../logic/categories"
import { finishedText } from "../logic/installments"
import { format } from "../logic/money"
import type { AppData } from "../logic/types"
import { load, readAgain, save, startingPoint, type Saved, type Undo } from "./storage"

const REFRESH_MS = 900
const SLOW_MS = 8_000
const MESSAGE_MS = 10_000

export type Message = {
  text: string
  /** Puts things back as they were. */
  undo?: boolean
  seeWhatChanged?: boolean
  /** Runs the change again after ER-05. */
  retry?: () => void
  /** A question. It stays until it is answered or closed. Without an action, the answer only closes it. */
  choices?: { label: string; onChoose?: () => void; to?: string }[]
}

/** A start of its own, for the test pages. It saves nothing and never touches what is saved. */
export type Situation = {
  data: AppData
  scenario?: Scenario
  loading?: boolean
  failNextSave?: boolean
  offline?: boolean
  blocked?: boolean
  /** What the bank sends once the app is open. */
  event?: BankEvent
}

type State = {
  saved: Saved
  /** What Home still shows while the sheet of a new expense is open. */
  shown: AppData | null
  message: Message | null
  messageHeld: boolean
  loading: boolean
  slow: boolean
  refreshing: boolean
  online: boolean
  /** ER-06, until the person has read it. */
  storageNotice: boolean
}

type Action =
  | { type: "saved"; saved: Saved; message?: Message | null; shown?: AppData }
  | { type: "sheetClosed" }
  | { type: "message"; message: Message | null }
  | { type: "hold"; held: boolean }
  | { type: "refreshing"; refreshing: boolean }
  | { type: "slow"; slow: boolean }
  | { type: "loaded" }
  | { type: "online"; online: boolean }
  | { type: "storageRead" }

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case "saved": {
      const { saved, message, shown = state.shown } = action
      return { ...state, saved, shown, ...(message === undefined ? {} : { message, messageHeld: false }) }
    }
    case "sheetClosed":
      return { ...state, shown: null }
    case "message":
      return { ...state, message: action.message, messageHeld: false }
    case "hold":
      return { ...state, messageHeld: action.held }
    case "refreshing":
      return { ...state, refreshing: action.refreshing }
    case "slow":
      return { ...state, slow: action.slow }
    case "loaded":
      return { ...state, loading: false, slow: false }
    case "online":
      return { ...state, online: action.online }
    case "storageRead":
      return { ...state, storageNotice: false }
  }
}

type Change = {
  id: string
  label: string
  /** Gets the data as it is now, so two quick changes never lose one. */
  apply: (data: AppData) => AppData
  /** The message once it is saved. */
  say: (data: AppData) => Omit<Message, "undo">
  /** A deletion can only be undone from its message. */
  onlyFromMessage?: boolean
}

function useStore(situation?: Situation) {
  const separate = situation !== undefined
  const [state, dispatch] = useReducer(reduce, null, (): State => {
    const { saved, blocked } = situation
      ? { saved: startingPoint(situation.data), blocked: situation.blocked ?? false }
      : load()
    return {
      saved,
      shown: null,
      message: null,
      messageHeld: false,
      loading: situation?.loading ?? false,
      slow: false,
      refreshing: false,
      online: situation?.offline ? false : navigator.onLine,
      storageNotice: blocked,
    }
  })

  const current = useRef(state.saved)
  const canSave = useRef(!separate && !state.storageNotice)
  const failNext = useRef(situation?.failNextSave ?? false)
  /** What Undo in the message bar puts back. */
  const undoing = useRef<Undo | null>(null)

  /** False when the browser refused: nothing has changed, and what was typed is still there. */
  const keep = useCallback((next: Saved, message?: Message | null, shown?: AppData): boolean => {
    if (failNext.current) {
      failNext.current = false
      return false
    }
    if (canSave.current && !save(next)) return false
    current.current = next
    dispatch({ type: "saved", saved: next, ...(message === undefined ? {} : { message }), ...(shown ? { shown } : {}) })
    return true
  }, [])

  const say = useCallback((message: Message) => dispatch({ type: "message", message }), [])

  /** Saves a change to an expense, with one message and Undo. */
  const change = useCallback(
    ({ id, label, apply, say: words, onlyFromMessage }: Change): boolean => {
      const { data } = current.current
      const next = apply(data)
      const undo: Undo = { id, label, before: { expenses: data.expenses, learned: data.learned, installments: data.installments } }
      const saved: Saved = { ...current.current, data: next, lastChange: onlyFromMessage ? null : undo }
      if (!keep(saved, { ...words(next), undo: true })) return false
      undoing.current = undo
      return true
    },
    [keep],
  )

  /** The same, for a button outside a form: ER-05 goes in the message bar. */
  const changeOrSay = useCallback(
    function attempt(wanted: Change, done?: () => void) {
      if (change(wanted)) done?.()
      else say({ text: messages.notSaved, retry: () => attempt(wanted, done) })
    },
    [change, say],
  )

  const undo = useCallback(
    function attempt(from: "message" | "detail") {
      const last = from === "message" ? undoing.current : current.current.lastChange
      if (!last) return
      const next = { ...current.current, data: { ...current.current.data, ...last.before } }
      if (last.id) next.lastChange = null
      if (keep(next, { text: messages.undone })) undoing.current = null
      else say({ text: messages.notSaved, retry: () => attempt(from) })
    },
    [keep, say],
  )

  const toggleHidden = useCallback(() => {
    const next = { ...current.current, hidden: !current.current.hidden }
    // Hiding always works, even when it can't be remembered.
    if (!keep(next)) dispatch({ type: "saved", saved: (current.current = next) })
  }, [keep])

  /** For changes to the plan rather than to an expense. */
  const setData = useCallback(
    function attempt(apply: (data: AppData) => AppData, text: string) {
      const before = current.current.data
      if (!keep({ ...current.current, data: apply(before) }, { text, undo: true })) {
        return say({ text: messages.notSaved, retry: () => attempt(apply, text) })
      }
      undoing.current = { id: "", label: text, before: { incomes: before.incomes, fixedCosts: before.fixedCosts } }
    },
    [keep, say],
  )

  /** Saved straight away, so it can be selected. Null when the browser refused. */
  const addCategory = useCallback(
    (name: string): string | null => {
      const { data, id } = createCategory(current.current.data, name)
      return keep({ ...current.current, data }) ? id : null
    },
    [keep],
  )

  // ---------- The bank ----------

  /** Takes in what the bank sends. Returns the expense to open in a sheet, if there is one. */
  const receive = useCallback(
    (event: BankEvent): string | null => {
      const { data, lastChange, simulated } = current.current
      const result = fromBank(data, event, knownShops)
      // An Undo from before this must not take the new expense away.
      const updated = (undo: Undo | null): Undo | null => {
        if (!undo?.before.expenses) return undo
        const { expenses, installments } = fromBank({ ...data, ...undo.before }, event, knownShops).data
        return { ...undo, before: { ...undo.before, expenses, ...(undo.before.installments ? { installments } : {}) } }
      }
      const toCheck = result.arrivals.filter(({ expense }) => !expense.checked)
      const [first] = result.arrivals
      const one = result.arrivals.length === 1 && first ? first : null
      const sheet = one && toCheck.length === 1 ? one.expense.id : null
      const saved: Saved = {
        ...current.current,
        data: result.data,
        lastChange: updated(lastChange),
        simulated: event.type === "arrives" && event.simulated ? simulated + 1 : simulated,
      }
      const message = result.message
        ? { text: result.message }
        : toCheck.length > 1
          ? { text: messages.newToCheck(toCheck.length), choices: [{ label: "Check them", to: "/spending/review" }] }
          : one && !sheet
            ? messageFor(one, result.data)
            : null
      if (!keep(saved, message, sheet ? data : undefined)) {
        say({ text: messages.notSaved })
        return null
      }
      undoing.current = updated(undoing.current)
      return sheet
    },
    [keep, say],
  )

  /** What to say about an expense that needs no checking: a transfer or a planned cost. */
  const messageFor = ({ expense, question }: Arrival, data: AppData): Message | null => {
    if (question?.type === "fixedCostChanged") {
      const { cost, text } = question
      const amount = format(expense.paid.cents, expense.paid.currency)
      const update = () =>
        setData((latest) => updateFixedCost(latest, cost.id, expense), messages.fixedCostUpdated(cost.name, amount))
      return { text, choices: [{ label: "Use it from now on", onChoose: update }, { label: "Just this month" }] }
    }
    const plan = expense.kind === "installment" ? data.installments.find((i) => i.id === expense.linkedTo) : undefined
    if (plan?.state === "done" && !plan.paidOff) return { text: finishedText(plan, data) }
    return expense.kind === "transfer" ? { text: messageAfter(data, expense, today()).text } : null
  }

  const sheetClosed = useCallback(() => dispatch({ type: "sheetClosed" }), [])

  /** Back to the starting data (UC-40). Hidden amounts stay hidden. */
  const reset = useCallback(
    function attempt() {
      if (keep({ ...startingPoint(), hidden: current.current.hidden }, null)) undoing.current = null
      else say({ text: messages.notSaved, retry: attempt })
    },
    [keep, say],
  )

  // ---------- Refresh ----------

  const { refreshing, online } = state
  const refresh = useCallback(() => {
    if (!online) say({ text: messages.offline })
    else dispatch({ type: "refreshing", refreshing: true })
  }, [online, say])

  useEffect(() => {
    if (!refreshing) return
    const timer = setTimeout(() => {
      dispatch({ type: "refreshing", refreshing: false })
      const { data } = current.current
      const accounts = data.accounts.map((a) => ({ ...a, status: "connected" as const, updatedAt: now() }))
      if (!keep({ ...current.current, data: { ...data, accounts } })) {
        say({ text: messages.notSaved, retry: () => dispatch({ type: "refreshing", refreshing: true }) })
      }
    }, REFRESH_MS)
    return () => clearTimeout(timer)
  }, [refreshing, keep, say])

  // ---------- Internet, and other tabs ----------

  useEffect(() => {
    if (separate) return
    const off = () => dispatch({ type: "online", online: false })
    const on = () => {
      dispatch({ type: "online", online: true })
      dispatch({ type: "refreshing", refreshing: true })
    }
    const lookAgain = () => {
      if (document.visibilityState !== "visible" || !canSave.current) return
      const saved = readAgain()
      if (!saved || JSON.stringify(saved) === JSON.stringify(current.current)) return
      current.current = saved
      // An Undo from before the other tab's change would take that change back too.
      undoing.current = null
      dispatch({ type: "saved", saved, message: null })
    }
    window.addEventListener("offline", off)
    window.addEventListener("online", on)
    window.addEventListener("storage", lookAgain)
    window.addEventListener("focus", lookAgain)
    document.addEventListener("visibilitychange", lookAgain)
    return () => {
      window.removeEventListener("offline", off)
      window.removeEventListener("online", on)
      window.removeEventListener("storage", lookAgain)
      window.removeEventListener("focus", lookAgain)
      document.removeEventListener("visibilitychange", lookAgain)
    }
  }, [separate])

  // ---------- Time ----------

  const waiting = state.loading && !state.slow
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => dispatch({ type: "slow", slow: true }), SLOW_MS)
    return () => clearTimeout(timer)
  }, [waiting])

  const { message, messageHeld } = state
  useEffect(() => {
    if (!message || messageHeld || message.choices) return
    const timer = setTimeout(() => dispatch({ type: "message", message: null }), MESSAGE_MS)
    return () => clearTimeout(timer)
  }, [message, messageHeld])

  return useMemo(
    () => ({
      data: state.saved.data,
      shown: state.shown ?? state.saved.data,
      simulated: state.saved.simulated,
      scenario: situation?.scenario ?? null,
      separate,
      firstEvent: situation?.event,
      hidden: state.saved.hidden,
      lastChange: state.saved.lastChange,
      message: state.message,
      loading: state.loading,
      slow: state.slow,
      refreshing: state.refreshing,
      online: state.online,
      storageNotice: state.storageNotice,
      change,
      changeOrSay,
      undo,
      setData,
      addCategory,
      receive,
      reset,
      sheetClosed,
      toggleHidden,
      refresh,
      closeMessage: () => dispatch({ type: "message", message: null }),
      holdMessage: (held: boolean) => dispatch({ type: "hold", held }),
      keepWaiting: () => dispatch({ type: "slow", slow: false }),
      useSavedData: () => dispatch({ type: "loaded" }),
      storageRead: () => dispatch({ type: "storageRead" }),
    }),
    [state, situation, separate, change, changeOrSay, undo, setData, addCategory, receive, reset, toggleHidden, refresh],
  )
}

export type AppStore = ReturnType<typeof useStore>

const Context = createContext<AppStore | null>(null)

export function StoreProvider({ situation, children }: { situation?: Situation | undefined; children: ReactNode }) {
  return <Context value={useStore(situation)}>{children}</Context>
}

export function useApp(): AppStore {
  const store = useContext(Context)
  if (!store) throw new Error("useApp needs a StoreProvider around it")
  return store
}
