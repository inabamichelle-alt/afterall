import { CircleHelp, LogOut, Pencil, Settings as SettingsIcon, UserRound } from "lucide-react"
import { useRef, useState } from "react"
import { Link, useNavigate } from "react-router"
import { Button } from "../components/controls"
import { TextField } from "../components/fields"
import { focusFirstProblem, SheetEnd, submit, usePlanForm } from "../components/forms"
import { MenuRow, SubPage } from "../components/pages"
import { Sheet, useSheet } from "../components/sheets"
import { messages } from "../content/messages"
import { initialsOf } from "../logic/names"
import { useApp } from "../state/store"
import { useTitle } from "./Shell"

/** The circle at the top right of Home. Without a name it shows a person. */
export function AccountLink() {
  const initials = initialsOf(useApp().data.profile.name)
  return (
    <Link className="account-link" to="/account" aria-label={initials ? `My account, ${initials}` : "My account"}>
      {initials ? <span aria-hidden="true">{initials}</span> : <UserRound className="icon" aria-hidden="true" />}
    </Link>
  )
}

export function MyAccount() {
  const { data, logOut } = useApp()
  const navigate = useNavigate()
  const { name, email } = data.profile
  useTitle("My account")
  const leave = () => {
    logOut()
    // Whoever continues starts on Home.
    void navigate("/", { replace: true })
  }
  const { sheet, open, close } = useSheet<"profile">()
  return (
    <SubPage title="My account" back="/">
      <section className="group" aria-labelledby="personal">
        <h2 id="personal">Personal info</h2>
        <dl className="facts">
          <div>
            <dt>Name</dt>
            <dd>{name || messages.noName}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{email || messages.noEmail}</dd>
          </div>
        </dl>
        <Button className="add-button" onClick={() => open("profile")}>
          <Pencil className="icon" aria-hidden="true" />
          Edit personal info
        </Button>
      </section>
      <ul>
        <MenuRow icon={SettingsIcon} name="Settings" detail="Money, categories and notifications" to="/settings" />
        <MenuRow icon={CircleHelp} name="Help" detail="FAQ or AI Agent help" to="/help" />
      </ul>
      <div className="actions">
        <Button look="text" onClick={leave}>
          <LogOut className="icon" aria-hidden="true" />
          Log out
        </Button>
      </div>
      {sheet === "profile" && <ProfileSheet onClose={close} />}
    </SubPage>
  )
}

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)

/** Only a name and an email, both optional. Never a password or an ID number. */
function ProfileSheet({ onClose }: { onClose: () => void }) {
  const { data } = useApp()
  const [start] = useState(data.profile)
  const [name, setName] = useState(start.name)
  const [email, setEmail] = useState(start.email)
  const [checked, setChecked] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const changed = name.trim() !== start.name || email.trim() !== start.email
  const { save, leave, failed, question } = usePlanForm(onClose, changed)
  const problem = email.trim() && !isEmail(email.trim()) ? messages.emailProblem : null
  const done = () => {
    setChecked(true)
    if (problem) return requestAnimationFrame(() => focusFirstProblem(form.current))
    if (!changed) return leave()
    save((now) => ({ ...now, profile: { name: name.trim(), email: email.trim() } }), () => messages.profileSaved)
  }
  return (
    <Sheet title="Edit personal info" onClose={onClose}>
      <form ref={form} onSubmit={submit(done)} noValidate>
        <p className="sheet-line">{messages.profileWhere}</p>
        <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} />
        <TextField
          label="Email"
          type="email"
          value={email}
          problem={checked ? problem : null}
          onBlur={() => email && setChecked(true)}
          onChange={(event) => setEmail(event.target.value)}
        />
        <SheetEnd failed={failed} label="Save" />
      </form>
      {question}
    </Sheet>
  )
}
