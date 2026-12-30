import { Bell, Eye, Plus, X } from "lucide-react"
import { useState, type ReactNode } from "react"
import { AmountsHidden, MainNumber, Say } from "../../components/amounts"
import { BottomBar } from "../../components/BottomBar"
import { Calculation } from "../../components/calculation"
import { CategoryChip } from "../../components/categories"
import { Button, EmptyState, IconButton, LoadingRows, Placeholder } from "../../components/controls"
import { AmountField, SearchField, SelectField, Switch, TextField } from "../../components/fields"
import { ProgressLine, TwoPartBar } from "../../components/levels"
import { ErrorNotice, InfoNotice, MessageBar } from "../../components/notices"
import { MenuRow } from "../../components/pages"
import { ExpenseRow, MonthKey, MonthRow } from "../../components/rows"
import { ConfirmDialog, Sheet, useSheet } from "../../components/sheets"
import { today } from "../../config/demo"
import { messages } from "../../content/messages"
import { knownShops } from "../../data/knownShops"
import { purchases } from "../../data/purchases"
import { sampleData } from "../../data/sample"
import { arrive } from "../../logic/bank"
import { monthSummary } from "../../logic/budget"
import type { Expense } from "../../logic/types"
import { AccountLink } from "../Account"
import { ArrivalSheet } from "../Sorting"
import { useTitle } from "../Shell"

const data = sampleData()
const find = (id: string) => data.expenses.find((e) => e.id === id) as Expense
const arriving = arrive(data, purchases[1] as Expense, knownShops).expense
const none = () => undefined
const states = ["", "is-hover", "is-focus", "is-active"] as const
const stateNames = { "": "Default", "is-hover": "Hover", "is-focus": "Focus", "is-active": "Pressed" }

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="group dev-part">
    <h2>{title}</h2>
    {children}
  </section>
)

/** Every component in every state it can have (SDD section 11). Left out of the live build. */
export function Components() {
  useTitle("Components")
  const { sheet, open, close } = useSheet<"sheet" | "confirm" | "new" | "new-loading">()
  const [on, setOn] = useState(true)
  const [search, setSearch] = useState("Loaf Theory")
  const [chosen, setChosen] = useState("groceries")
  const [select, setSelect] = useState("")

  return (
    <main className="screen">
      <header className="top">
        <h1 tabIndex={-1}>Components</h1>
      </header>
      <div className="below">
        <Part title="Buttons">
          {(["main", "secondary", "text"] as const).map((look) => (
            <div className="actions" key={look}>
              {states.map((state) => (
                <Button key={state} look={look} className={state}>
                  {stateNames[state]}
                </Button>
              ))}
              <Button look={look} disabled>
                Disabled
              </Button>
              <Button look={look} busy>
                Loading
              </Button>
            </div>
          ))}
          <div className="actions">
            <Button look="main">
              <Plus className="icon" aria-hidden="true" />
              With an icon
            </Button>
          </div>
        </Part>

        <Part title="Icon buttons">
          <div className="actions">
            {states.map((state) => (
              <IconButton key={state} icon={Eye} label={`Hide amounts, ${stateNames[state]}`} className={state} />
            ))}
            <IconButton icon={X} label="Close, disabled" disabled />
          </div>
        </Part>

        <Part title="Amounts">
          <p className="hero-number">
            <MainNumber cents={700_00} currency="EUR" />
          </p>
          <p className="hero-number">
            <MainNumber cents={1_234_567_89} currency="EUR" />
          </p>
          <AmountsHidden value={true}>
            <p className="hero-number">
              <MainNumber cents={700_00} currency="EUR" />
            </p>
            <p>
              <Say>About €50.00 a day until 31 March</Say>
            </p>
          </AmountsHidden>
        </Part>

        <Part title="Two-part bar">
          {[100, 45, 5, 0].map((left) => (
            <div key={left}>
              <p>{left}% left</p>
              <TwoPartBar left={left} />
            </div>
          ))}
        </Part>

        <Part title="Progress line">
          <p>€122.00 left for Groceries</p>
          <ProgressLine done={62} />
          <p>€34.00 left for Eating out. Close</p>
          <ProgressLine done={86} look="close" />
          <p>€12.00 over on Rides</p>
          <ProgressLine done={100} look="over" />
        </Part>

        <Part title="Month row">
          <MonthKey />
          <ol>
            <MonthRow name="April" left="€1,613.00" note="€1,587.00 committed" share={50} />
            <MonthRow name="June" left="€1,613.00" note="€1,587.00 committed" share={50} ending={["Sofa"]} />
            <MonthRow name="July" left="−€120.00" note="€3,320.00 committed" share={0} />
          </ol>
        </Part>

        <Part title="Expense row">
          <ul>
            <ExpenseRow expense={find("2027-03-1")} data={data} />
            <ExpenseRow expense={find("2027-03-24")} data={data} />
            <ExpenseRow expense={find("2027-03-8")} data={data} />
            <ExpenseRow expense={{ ...find("2027-03-23"), kind: "refund", checked: true, categoryId: "shopping" }} data={data} />
            <ExpenseRow expense={{ ...find("2027-03-18"), inBudget: false }} data={data} />
          </ul>
        </Part>

        <Part title="Category chips">
          <div className="chips">
            {data.categories.slice(0, 3).map((category) => (
              <CategoryChip
                key={category.id}
                category={category}
                group="dev-chips"
                checked={chosen === category.id}
                onChoose={() => setChosen(category.id)}
              />
            ))}
            <CategoryChip category={data.categories[4]!} group="dev-chips" checked={false} disabled onChoose={none} />
          </div>
        </Part>

        <Part title="Fields">
          <TextField label="Text field" defaultValue="Lunch with Sam" />
          <TextField label="With a problem" defaultValue="" problem={messages.dateMissing} />
          <TextField label="Disabled" defaultValue="Can't be changed" disabled />
          <AmountField label="Amount" defaultValue="24.50" />
          <AmountField label="Amount with a problem" defaultValue="24 and a half" problem={messages.amountNotReadable} />
          <SelectField
            label="Select"
            value={select}
            onChange={(event) => setSelect(event.target.value)}
            options={[{ value: "", label: "All categories" }, ...data.categories.map((c) => ({ value: c.id, label: c.name }))]}
          />
          <SelectField label="Select with a problem" problem={messages.chooseCategory} options={[{ value: "", label: "Choose one" }]} />
          <SearchField label="Search" value={search} onSearch={setSearch} placeholder="Shop, note, category or amount" />
        </Part>

        <Part title="Switch">
          <Switch label="Count in my budget" hint={messages.countHelp} checked={on} onChange={setOn} />
          <Switch label="Off and disabled" checked={false} disabled onChange={none} />
        </Part>

        <Part title="Notices">
          <ErrorNotice action={<Button>Try again</Button>}>
            <p>{messages.bankOffline("Ostrel Bank")}</p>
          </ErrorNotice>
          <InfoNotice>
            <p>{messages.offline}</p>
          </InfoNotice>
        </Part>

        <Part title="Message bar">
          <div className="dev-message">
            <MessageBar
              message={{ text: messages.moved("Gifts", "Paper Lantern Books"), undo: true }}
              onHold={none}
              onClose={none}
              onUndo={none}
              onSeeWhatChanged={none}
              onMove={none}
              onChoose={none}
            />
          </div>
          <div className="dev-message">
            <MessageBar
              message={{ text: messages.notSaved, retry: none }}
              onHold={none}
              onClose={none}
              onUndo={none}
              onSeeWhatChanged={none}
              onMove={none}
              onChoose={none}
            />
          </div>
        </Part>

        <Part title="Message bar with a question">
          <div className="dev-message">
            <MessageBar
              message={{
                text: `${messages.moved("Gifts", "Paper Lantern Books")} ${messages.changeEarlier(2, "Paper Lantern Books")}`,
                undo: true,
                choices: [{ label: "Change them" }, { label: "Just this one" }],
              }}
              onHold={none}
              onClose={none}
              onUndo={none}
              onSeeWhatChanged={none}
              onMove={none}
              onChoose={none}
            />
          </div>
        </Part>

        <Part title="Empty state">
          <EmptyState text={messages.nothingFound("bakery")}>
            <Button>Clear search</Button>
          </EmptyState>
        </Part>

        <Part title="Loading">
          <Placeholder size="number" />
          <LoadingRows count={2} />
        </Part>

        <Part title="Sheets and dialogs">
          <div className="actions">
            <Button onClick={() => open("sheet")}>Open a sheet</Button>
            <Button onClick={() => open("confirm")}>Open a confirm dialog</Button>
          </div>
        </Part>

        <Part title="New expense">
          <div className="actions">
            <Button look="main" onClick={() => open("new")}>
              Open New expense
            </Button>
            <Button onClick={() => open("new-loading")}>While loading</Button>
          </div>
        </Part>

        <Part title="Budget, account and Help">
          <Calculation summary={monthSummary(data, today())} currency={data.mainCurrency} />
          <ul>
            <MenuRow icon={Bell} name="A row that opens a page" detail="With one line about it" to="/settings/notifications" />
            <MenuRow name="A row without an icon" to="/settings" />
          </ul>
          <AccountLink />
        </Part>

        <Part title="Bottom bar">
          <div className="dev-bar">
            <BottomBar />
          </div>
        </Part>
      </div>

      {sheet === "sheet" && (
        <Sheet title="A sheet" onClose={close}>
          <p>It holds the focus, closes with Escape and gives the focus back.</p>
        </Sheet>
      )}
      {sheet === "confirm" && (
        <ConfirmDialog
          title={messages.leaveForm}
          action="Leave without saving"
          keep="Keep editing"
          onAction={close}
          onKeep={close}
        />
      )}
      {(sheet === "new" || sheet === "new-loading") && (
        <ArrivalSheet expense={arriving} loading={sheet === "new-loading"} onClose={close} />
      )}
    </main>
  )
}
