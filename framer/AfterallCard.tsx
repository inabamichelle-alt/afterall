// The playable part of the Afterall card on the homepage. It isn't a file of its own in Framer: it goes inside SelectedWorks.tsx,
// before "// ---------- The section ----------", and uses the pieces that are already there (useState, OnPlay, useScreenFocus).
//
// The other changes in SelectedWorks.tsx:
// 1. ALL: add "afterall" at the end.
// 2. CARDS: add
//      afterall: {
//          label: "Self-directed, built with Claude, Claude Code and Vercel",
//          title: "Afterall budgeting app",
//          result: "2 currencies,",
//          resultLine: "one number: what's left this month",
//          detail: "A fully functional prototype. Simulate a purchase and watch what's left.",
//          link: "/playground-fintech-afterall",
//          accent: "#1D5480",
//      },
// 3. toys: add afterall: { text: white, toy: <WhatsLeft onPlay={play("afterall")} /> },
// 4. The style line: APP_FONTS + css + AFTERALL_CSS
// 5. Panel: "Afterall" at the end of optionTitles, afterall: cardControl("Afterall", CARDS.afterall), and the note "Eight projects, all playable".

// ---------- Afterall: simulate a purchase and watch what's left ----------

const AFTERALL_CSS = `
@font-face{font-family:"PG Instrument";font-weight:400 700;font-display:swap;src:url(https://framerusercontent.com/assets/N80Nnb8rwJlXxX4VjyrNJN1wTNA.woff2) format("woff2")}
.pg-aft{--b:#1d5480;--y:#ffc83d;--m:#4a5d70;background:#e1ecf4;color:#12263a;font:400 13px/1.4 "PG Instrument","Instrument Sans",system-ui,sans-serif}
.pg-aft-in{flex:1;min-height:0;display:flex;flex-direction:column;padding:44px 18px 0;animation:pg-in .45s cubic-bezier(.2,1.4,.4,1)}
.pg-aft.new{background:#fff}
.pg-aft p{margin:0}
.pg-aft-n{display:block;font-weight:700;font-size:38px;line-height:1.05;letter-spacing:-.02em;font-variant-numeric:tabular-nums;animation:pg-pop .5s cubic-bezier(.2,2.2,.4,1)}
.pg-aft-bar{display:flex;gap:0;height:14px;margin:14px 0 6px;border-radius:4px;overflow:hidden;background:var(--b)}
.pg-aft-bar i{background:var(--y);transition:width .7s cubic-bezier(.3,1,.4,1)}
.pg-aft .sm{color:var(--m);font-size:12px}
.sw .pg-aft .go{align-self:flex-start;min-height:44px;margin:14px 0 0;padding:0 18px;border:0;border-radius:8px;background:var(--b);color:#fff;font:600 14px/1.2 "PG Instrument","Instrument Sans",system-ui,sans-serif;transition:transform .35s cubic-bezier(.2,2.2,.4,1)}
.sw .pg-aft .go:hover{transform:scale(1.04)}
.sw .pg-aft .go:active{transform:scale(.96)}
.sw .pg-aft button:focus-visible{outline:3px solid #12263a;outline-offset:2px}
.pg-aft-msg{min-height:36px;margin-top:12px!important;font-weight:600;line-height:18px}
.pg-aft ul{margin:8px 0 0;padding:0;list-style:none}
.pg-aft li{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid #b9c9d6}
.pg-aft li b{display:block;font-weight:600}
.pg-aft.new .pg-aft-in{align-items:center;text-align:center}
.pg-aft.new strong{margin-top:12px;font-weight:600;font-size:15px}
.pg-aft.new .pg-aft-n{font-size:30px;animation:none}
.pg-aft-cats{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;margin-top:8px}
.sw .pg-aft-cats button{min-height:44px;margin:0;padding:0 8px;border:1px solid #6b8093;border-radius:99px;background:#fff;color:inherit;font:600 13px/1.2 "PG Instrument","Instrument Sans",system-ui,sans-serif}
.sw .pg-aft-cats button:hover{background:#f3f7fa}
.sw .pg-aft-cats button[aria-pressed=true]{border:2px solid #12263a;background:#e1ecf4}
.sw .pg-aft.new .go{align-self:center;padding:0 32px}
`

/** Whole cents, like in the app */
const BUDGET = 155300
const LEFT = 70000
const CATEGORIES = ["Eating out", "Groceries", "Rides", "Fun"]
/** What is left in the two categories that have a limit here */
const LIMITS: Record<string, number> = { "Eating out": 3400, Groceries: 12200 }
const BUYS = [
    { shop: "Loaf Theory", cents: 840, paid: "€8.40", category: "Eating out" },
    {
        shop: "Marlow Market",
        cents: 3000,
        paid: "$33.00 · €30.00",
        category: "Groceries",
    },
    { shop: "Fig & Ferry", cents: 3840, paid: "€38.40", category: "Eating out" },
]
const EARLIER = [
    { shop: "Zippa Ride", paid: "€19.00", category: "Rides" },
    { shop: "Marlow Market", paid: "€34.55", category: "Groceries" },
]
const euros = (cents: number) =>
    `€${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`
const total = (cents: number[]) => cents.reduce((sum, c) => sum + c, 0)

function WhatsLeft({ onPlay }: { onPlay: OnPlay }) {
    const [screen, setScreen] = useState<"home" | "new">("home")
    /** The category chosen for each purchase so far */
    const [done, setDone] = useState<string[]>([])
    const [choice, setChoice] = useState(BUYS[0].category)
    const ref = useScreenFocus(screen)

    const left = LEFT - total(BUYS.slice(0, done.length).map((b) => b.cents))
    const next = BUYS[done.length]
    // The two latest expenses, newest first
    const list = [
        ...done.map((category, i) => ({ ...BUYS[i], category })).reverse(),
        ...EARLIER,
    ].slice(0, 2)
    const latest = list[0]

    let message = "See what's left after each purchase."
    if (done.length) {
        const limit = LIMITS[latest.category]
        const room =
            limit -
            total(
                BUYS.filter((_, i) => done[i] === latest.category).map(
                    (b) => b.cents
                )
            )
        message =
            limit === undefined
                ? `${euros(left)} left this month.`
                : room < 0
                  ? `${euros(-room)} over on ${latest.category}. You still have ${euros(left)} this month.`
                  : `${euros(room)} left for ${latest.category} this month.`
    }

    const press = () => {
        if (!next) return setDone([])
        setChoice(next.category)
        setScreen("new")
    }
    const save = () => {
        setDone([...done, choice])
        setScreen("home")
        onPlay()
    }

    return (
        <div className="pg-frame">
            <div className="pg-toy pg-match">
                <div className="pg-phone">
                    <div>
                        <div
                            className={`pg-screen pg-aft${screen === "new" ? " new" : ""}`}
                            ref={ref}
                        >
                            <i className="pg-island" />
                            {screen === "home" ? (
                                <div className="pg-aft-in" key="home">
                                    <b className="pg-aft-n" key={left}>
                                        {euros(left)}
                                    </b>
                                    <p>left this month</p>
                                    <div
                                        className="pg-aft-bar"
                                        aria-hidden="true"
                                    >
                                        <i
                                            style={{
                                                width: `${((BUDGET - left) / BUDGET) * 100}%`,
                                            }}
                                        />
                                    </div>
                                    <p className="sm">
                                        {euros(BUDGET - left)} spent of €1,553.00
                                    </p>
                                    <button
                                        type="button"
                                        className="go"
                                        data-first=""
                                        onClick={press}
                                    >
                                        {next
                                            ? "Simulate a purchase"
                                            : "Start again"}
                                    </button>
                                    <p className="pg-aft-msg" role="status">
                                        {message}
                                    </p>
                                    <ul aria-label="Latest spending">
                                        {list.map((e) => (
                                            <li key={e.shop + e.paid}>
                                                <span>
                                                    <b>{e.shop}</b>
                                                    <span className="sm">
                                                        {e.category}
                                                    </span>
                                                </span>
                                                <span>{e.paid}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : (
                                <div className="pg-aft-in" key="new">
                                    <p>New expense</p>
                                    <strong>{next.shop}</strong>
                                    <b className="pg-aft-n">
                                        {next.paid.split(" · ")[0]}
                                    </b>
                                    <p className="sm">
                                        {next.paid.includes("·")
                                            ? `${euros(next.cents)} in euros`
                                            : `You usually put ${next.shop} here.`}
                                    </p>
                                    <div
                                        className="pg-aft-cats"
                                        role="group"
                                        aria-label="Category"
                                    >
                                        {CATEGORIES.map((name) => (
                                            <button
                                                key={name}
                                                type="button"
                                                aria-pressed={name === choice}
                                                onClick={() => setChoice(name)}
                                            >
                                                {name}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        className="go"
                                        data-first=""
                                        onClick={save}
                                    >
                                        {choice === next.category
                                            ? "Looks right"
                                            : "Save"}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
