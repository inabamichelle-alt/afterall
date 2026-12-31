import { Button } from "../components/controls"
import { brand } from "../config/brand"
import { messages } from "../content/messages"
import { firstNameOf } from "../logic/names"
import { useApp } from "../state/store"
import { useTitle } from "./Shell"

/** What "Log out" leads to (UC-48). Nobody signs up or signs in: one tap goes back in. */
export function Welcome() {
  const { data, logIn } = useApp()
  useTitle(brand.name)
  return (
    <main className="screen welcome">
      <img className="logo" src="/icon.svg" alt="" />
      <div>
        <h1 tabIndex={-1}>{brand.name}</h1>
        <p className="tagline">{brand.tagline}</p>
      </div>
      <p>{messages.welcome}</p>
      <Button look="main" onClick={logIn}>
        {messages.continueAs(firstNameOf(data.profile.name))}
      </Button>
      <p className="welcome-note">{messages.changesKept}</p>
    </main>
  )
}
