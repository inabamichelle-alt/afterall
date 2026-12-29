import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react"
import { now } from "../config/demo"
import { messages } from "../content/messages"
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
}

/** A start of its own, for the test pages. It saves nothing and never touches what is saved. */
export type Situation = { data: AppData; loading?: boolean; failNextSave?: boolean; offline?: boolean; blocked?: boolean }

type State = {
  saved: Saved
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
  | { type: "saved"; saved: Saved; message?: Message | null }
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
      const { saved, message } = action
      return message === undefined ? { ...state, saved } : { ...state, saved, message, messageHeld: false }
    }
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
  const keep = useCallback((next: Saved, message?: Message | null): boolean => {
    if (failNext.current) {
      failNext.current = false
      return false
    }
    if (canSave.current && !save(next)) return false
    current.current = next
    dispatch({ type: "saved", saved: next, ...(message === undefined ? {} : { message }) })
    return true
  }, [])

  const say = useCallback((message: Message) => dispatch({ type: "message", message }), [])

  /** Saves a change to an expense, with one message and Undo. */
  const change = useCallback(
    ({ id, label, apply, say: words, onlyFromMessage }: Change): boolean => {
      const { data } = current.current
      const next = apply(data)
      const undo: Undo = { id, label, before: { expenses: data.expenses, learned: data.learned } }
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
      undoing.current = { id: "", label: text, before: { incomes: before.incomes } }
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
    if (!message || messageHeld) return
    const timer = setTimeout(() => dispatch({ type: "message", message: null }), MESSAGE_MS)
    return () => clearTimeout(timer)
  }, [message, messageHeld])

  return useMemo(
    () => ({
      data: state.saved.data,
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
      toggleHidden,
      refresh,
      closeMessage: () => dispatch({ type: "message", message: null }),
      holdMessage: (held: boolean) => dispatch({ type: "hold", held }),
      keepWaiting: () => dispatch({ type: "slow", slow: false }),
      useSavedData: () => dispatch({ type: "loaded" }),
      storageRead: () => dispatch({ type: "storageRead" }),
    }),
    [state, change, changeOrSay, undo, setData, toggleHidden, refresh],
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
