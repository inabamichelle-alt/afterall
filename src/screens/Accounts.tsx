import { Plus } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import { Button, EmptyState } from "../components/controls"
import { submit } from "../components/forms"
import { accountUpdated, ErrorNotice } from "../components/notices"
import { MenuRow, SubPage } from "../components/pages"
import { Sheet, useSheet } from "../components/sheets"
import { messages } from "../content/messages"
import { banksToConnect, connectedBanks, disconnect, removable } from "../logic/accounts"
import type { Account } from "../logic/types"
import { useApp } from "../state/store"
import { AddSheet } from "./ExpenseSheets"
import { useTitle } from "./Shell"

export function Accounts() {
  const { data } = useApp()
  useTitle("Accounts")
  const { sheet, about, open, close } = useSheet<"connect" | "disconnect" | "add">()
  const accounts = connectedBanks(data)
  const chosen = data.accounts.find((a) => a.id === about)
  const add = (
    <Button className="add-button" onClick={() => open("connect")}>
      <Plus className="icon" aria-hidden="true" />
      Connect an account
    </Button>
  )
  return (
    <SubPage title="Accounts" back="/settings">
      {accounts.length ? (
        <div>
          <ul>
            {accounts.map((account) => (
              <MenuRow
                key={account.id}
                name={`${account.name}, ending ${account.ending}`}
                detail={`${account.currency === "EUR" ? "Euro" : "US dollar"} · ${accountUpdated(account)}`}
                onClick={() => open("disconnect", { about: account.id })}
              />
            ))}
          </ul>
          {banksToConnect(data).length ? add : <p className="empty-line">{messages.allConnected}</p>}
        </div>
      ) : (
        <EmptyState text={messages.noAccounts}>
          {add}
          <Button look="text" onClick={() => open("add")}>
            Add expense
          </Button>
        </EmptyState>
      )}
      <p className="empty-line">{messages.readOnly}</p>
      {sheet === "connect" && <ConnectSheet onClose={close} onAddByHand={() => open("add", { instead: true })} />}
      {sheet === "disconnect" && chosen && <DisconnectSheet account={chosen} onClose={close} />}
      {sheet === "add" && <AddSheet onClose={close} />}
    </SubPage>
  )
}

/** The simulated bank connection. It has no field for a username, a password or a card. */
function ConnectSheet({ onClose, onAddByHand }: { onClose: () => void; onAddByHand: () => void }) {
  const app = useApp()
  const group = useId()
  const [banks] = useState(() => banksToConnect(app.data))
  const [chosen, setChosen] = useState("")
  const [state, setState] = useState<"ready" | "connecting" | "failed" | "notSaved" | "none">("ready")
  const open = useRef(true)
  useEffect(() => {
    open.current = true
    return () => void (open.current = false)
  }, [])
  const bank = banks.find((b) => b.id === chosen)
  const busy = state === "connecting"

  const connect = async () => {
    if (!bank) return setState("none")
    if (busy) return
    setState("connecting")
    const result = app.online ? await app.connect(bank.id, bank.name) : "failed"
    if (!open.current) return
    if (result === "connected") onClose()
    else setState(result)
  }
  const problem =
    state === "none" && !bank
      ? messages.chooseBank
      : state === "failed" && bank
        ? app.online
          ? messages.connectFailed(bank.name)
          : messages.offline
        : state === "notSaved"
          ? messages.notSaved
          : null

  return (
    <Sheet title="Connect an account" onClose={onClose}>
      <form onSubmit={submit(() => void connect())} noValidate>
        <div className="sheet-line">
          <p>{messages.demoOnly}</p>
          <p>{messages.noSignIn}</p>
        </div>
        <fieldset disabled={busy}>
          <legend className="field-legend">Choose a bank</legend>
          <div className="options">
            {banks.map((b) => (
              <label className="option" key={b.id}>
                <input
                  type="radio"
                  name={group}
                  checked={chosen === b.id}
                  onChange={() => {
                    setChosen(b.id)
                    setState("ready")
                  }}
                />
                <span>
                  <span className="row-name">{b.name}</span>
                  <span className="row-detail">{b.currency === "EUR" ? "Euro" : "US dollar"}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="sheet-line">
          <p>{messages.readOnly}</p>
          <p>{messages.couldSee}</p>
        </div>
        <div className="sheet-end">
          <div role="alert">
            {problem && (
              <ErrorNotice>
                <p>{problem}</p>
              </ErrorNotice>
            )}
          </div>
          <Button look="main" type="submit" busy={busy}>
            {busy ? messages.connecting : problem && state !== "none" ? "Try again" : "Connect (demo)"}
          </Button>
          {state === "failed" && (
            <Button look="text" onClick={onAddByHand}>
              Add by hand
            </Button>
          )}
        </div>
      </form>
    </Sheet>
  )
}

/** UC-35: disconnecting asks whether to keep past expenses. */
function DisconnectSheet({ account, onClose }: { account: Account; onClose: () => void }) {
  const app = useApp()
  const [count] = useState(() => app.data.expenses.filter((e) => removable(e, account.id)).length)
  const go = (keep: boolean) => {
    onClose()
    app.setData((now) => disconnect(now, account.id, keep), keep ? messages.disconnectedNow(account.name) : messages.disconnected(account.name))
  }
  return (
    <Sheet title={messages.disconnect(account.name)} onClose={onClose}>
      <div className="sheet-line">
        {count > 0 && <p>{messages.keepOrRemove(count)}</p>}
        <p>{messages.planStays}</p>
      </div>
      <div className="sheet-end sheet-gap">
        <Button look="main" onClick={onClose}>
          Stay connected
        </Button>
        {count > 0 ? (
          <>
            <Button onClick={() => go(true)}>Disconnect, keep expenses</Button>
            <Button onClick={() => go(false)}>Disconnect, remove expenses</Button>
          </>
        ) : (
          <Button onClick={() => go(true)}>Disconnect</Button>
        )}
      </div>
    </Sheet>
  )
}
