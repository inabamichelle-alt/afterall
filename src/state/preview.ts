import { useCallback, useEffect, useMemo, useReducer } from "react"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { knownShops } from "../data/knownShops"
import { previewData, previewPurchase, type PreviewStateName } from "../data/previewStates"
import { arrive } from "../logic/bank"
import { categoryOf, messageAfter, type AfterExpense } from "../logic/budget"
import { chooseCategory } from "../logic/suggestions"
import type { AppData, Expense } from "../logic/types"

// The state behind /versions, shared by the three versions so they always match.
// Phase 2 only: the real store, with saving and full undo, comes in Phase 3.

export type VersionId = "a" | "b" | "c"
export type ScreenName = "home" | "coming-up"

const REFRESH_MS = 900
const SLOW_MS = 8_000
const MESSAGE_MS = 10_000

export type Draft = {
  expense: Expense
  isNew: boolean
  categoryId: string | null
  note: string
  problem: "category" | "saving" | null
  /** The version it was opened from: only that one moves the focus. */
  from: VersionId | null
}

type State = {
  name: PreviewStateName
  data: AppData
  screen: ScreenName
  hidden: boolean
  calculationOpen: boolean
  draft: Draft | null
  message: { text: string; action?: AfterExpense["action"]; undo?: AppData } | null
  messageHeld: boolean
  refreshing: boolean
  refreshed: boolean
  slow: boolean
  failNextSave: boolean
  added: number
}

type Action =
  | { type: "start"; name: PreviewStateName }
  | { type: "go"; screen: ScreenName }
  | { type: "toggleHidden" }
  | { type: "toggleCalculation" }
  | { type: "openNew"; from: VersionId | null }
  | { type: "openCheck"; from: VersionId | null }
  | { type: "choose"; categoryId: string }
  | { type: "note"; note: string }
  | { type: "save" }
  | { type: "closeSheet" }
  | { type: "later" }
  | { type: "seeWhatChanged" }
  | { type: "undo" }
  | { type: "closeMessage" }
  | { type: "holdMessage"; held: boolean }
  | { type: "refresh" }
  | { type: "refreshDone" }
  | { type: "slow"; slow: boolean }

const start = (name: PreviewStateName, from?: State): State => ({
  name,
  data: previewData(name),
  screen: from?.screen ?? "home",
  hidden: from?.hidden ?? false,
  calculationOpen: false,
  draft: null,
  message: null,
  messageHeld: false,
  refreshing: false,
  refreshed: false,
  slow: false,
  failNextSave: name === "error",
  added: 0,
})

export const waitingToCheck = (data: AppData) =>
  data.expenses.filter((e) => !e.checked).sort((a, b) => b.date.localeCompare(a.date))

const draftOf = (expense: Expense, isNew: boolean, from: VersionId | null): Draft => ({
  expense,
  isNew,
  categoryId: categoryOf(expense),
  note: expense.note ?? "",
  problem: null,
  from,
})

function save(state: State): State {
  const { draft, data } = state
  if (!draft) return state
  if (!draft.categoryId) return { ...state, draft: { ...draft, problem: "category" } }
  if (state.failNextSave) return { ...state, failNextSave: false, draft: { ...draft, problem: "saving" } }

  const note = draft.note.trim()
  const { note: _before, ...rest } = draft.expense
  const expense: Expense = note ? { ...rest, note } : rest
  const expenses = draft.isNew
    ? [...data.expenses, expense]
    : data.expenses.map((e) => (e.id === expense.id ? expense : e))
  const saved = chooseCategory({ ...data, expenses }, expense.id, draft.categoryId)
  const after = messageAfter(saved, { ...expense, categoryId: draft.categoryId }, today())

  return {
    ...state,
    data: saved,
    draft: null,
    added: state.added + (draft.isNew ? 1 : 0),
    messageHeld: false,
    message: { ...after, text: draft.isNew ? `${messages.added} ${after.text}` : after.text, undo: data },
  }
}

function reduce(state: State, action: Action): State {
  const { draft } = state
  switch (action.type) {
    case "start":
      return start(action.name, state)
    case "go":
      return { ...state, screen: action.screen, draft: null }
    case "toggleHidden":
      return { ...state, hidden: !state.hidden }
    case "toggleCalculation":
      return { ...state, calculationOpen: !state.calculationOpen }
    case "openNew": {
      const { expense } = arrive(state.data, previewPurchase(state.name, state.added), knownShops)
      return { ...state, message: null, draft: draftOf(expense, true, action.from) }
    }
    case "openCheck": {
      const next = waitingToCheck(state.data)[0]
      return next ? { ...state, message: null, draft: draftOf(next, false, action.from) } : state
    }
    case "choose":
      return draft ? { ...state, draft: { ...draft, categoryId: action.categoryId, problem: null } } : state
    case "note":
      return draft ? { ...state, draft: { ...draft, note: action.note } } : state
    case "save":
      return save(state)
    case "closeSheet":
      return { ...state, draft: null }
    case "later":
      return { ...state, messageHeld: false, message: { text: messages.later } }
    case "seeWhatChanged":
      return { ...state, screen: "home", calculationOpen: true, message: null }
    case "undo":
      return state.message?.undo
        ? { ...state, data: state.message.undo, messageHeld: false, message: { text: messages.undone } }
        : state
    case "closeMessage":
      return { ...state, message: null, messageHeld: false }
    case "holdMessage":
      return { ...state, messageHeld: action.held }
    case "refresh":
      return { ...state, refreshing: true }
    case "refreshDone":
      return {
        ...state,
        // Trying again reaches the bank.
        name: state.name === "error" ? "today" : state.name,
        refreshing: false,
        refreshed: true,
        data: {
          ...state.data,
          accounts: state.data.accounts.map((account) => ({ ...account, status: "connected" })),
        },
      }
    case "slow":
      return { ...state, slow: action.slow }
  }
}

export function usePreview(name: PreviewStateName, screen: ScreenName, sheetOpen: boolean) {
  const [state, dispatch] = useReducer(reduce, null, () => {
    const first = { ...start(name), screen }
    return sheetOpen ? reduce(first, { type: "openNew", from: null }) : first
  })

  useEffect(() => {
    if (!state.refreshing) return
    const timer = setTimeout(() => dispatch({ type: "refreshDone" }), REFRESH_MS)
    return () => clearTimeout(timer)
  }, [state.refreshing])

  useEffect(() => {
    if (state.name !== "loading" || state.slow) return
    const timer = setTimeout(() => dispatch({ type: "slow", slow: true }), SLOW_MS)
    return () => clearTimeout(timer)
  }, [state.name, state.slow])

  useEffect(() => {
    if (!state.message || state.messageHeld) return
    const timer = setTimeout(() => dispatch({ type: "closeMessage" }), MESSAGE_MS)
    return () => clearTimeout(timer)
  }, [state.message, state.messageHeld])

  const later = useCallback(() => dispatch({ type: "later" }), [])
  return useMemo(() => ({ state, dispatch, later, loading: state.name === "loading" }), [state, later])
}

export type Preview = ReturnType<typeof usePreview>
