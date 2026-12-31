# Afterall: Spec-Driven Design document (SDD)

**What's left, after all.**

| | |
|---|---|
| Product | Afterall, a mobile budgeting app for people whose money lives in two currencies |
| Type | Fintech concept, fully functional front-end prototype, all data invented |
| Owner | Michelle Inaba, AI Product Designer |
| Built with | Claude (this SDD), Claude Code (build), Vercel (hosting), Framer (portfolio page) |
| SDD version | 1.5, 30 December 2026 (Phase 4 wording in section 15) |
| Status | Phase 4 approved, ready for Phase 5 |

This file is the single source of truth. If the code and this file disagree, this file wins, until Michelle changes it.

---

## Contents

1. How to use this file
2. Rules for Claude Code
3. The product
4. The people it is for
5. Scope
6. Design principles and tone of voice
7. Structure and screens
8. How the numbers work
9. Simulated AI: category suggestions
10. Sample data
11. Design system
12. The three versions
13. Use cases
14. Edge cases
15. Messages: spending, errors, empty states, loading, success
16. Accessibility
17. Technical setup
18. Build phases and prompts
19. Time log
20. Quality check and definition of done
21. Putting it live on Vercel
22. Framer code component
23. Project page and LinkedIn material
24. Decisions already made

---

## 1. How to use this file

**For Michelle**

1. Create an empty folder called `afterall`, outside iCloud Drive, for example in `~/Developer`. iCloud can damage the Git history. Put this file in it as `SDD.md`.
2. Inside it, create a folder called `reference`. In Framer, open `SalviaCase.tsx` and `KoreanCase.tsx`, copy each file's code, and save both there under the same names. Claude Code needs them in Phase 9 to match your portfolio.
3. Open the folder in Claude Code and paste the Phase 0 prompt (section 18).
4. Run one phase per session. Start a fresh session for each phase: the code and this file carry everything over, and shorter sessions use fewer tokens.
5. At the end of each phase, test the result yourself before you say "approved".

**Models:** use the strongest model for Phases 0 to 3, where the look and logic are set. A lighter model is enough for small fixes.

**Changing the app name:** the name lives in one file, `src/config/brand.ts`. Change it there and it changes everywhere.

---

## 2. Rules for Claude Code

In Phase 0, copy these rules into `CLAUDE.md`.

1. Read the SDD sections named in the phase prompt before writing code. Do not reread the whole file each time.
2. At the start of each phase, show a short plan and wait for approval.
3. Build only the current phase. Stop when its checks pass.
4. Use design tokens only. No hard-coded colors, sizes, fonts or spacing in components.
5. Four font sizes and at most two font families. Never add a fifth size.
6. No dead buttons. Every control works, or it is not on the screen.
7. Every screen ships with its loading, empty, error and long-content states.
8. All money is stored as whole cents. Never use decimal arithmetic for money.
9. Never ask for, or show a field for, a real password, card number, bank login or ID number.
10. All names, banks, shops and amounts are invented. Never add real ones.
11. Use the exact wording in section 15. If a message is missing, propose one in the same tone and add it to the list.
12. If something is unclear or two rules conflict, ask. Do not guess silently.
13. Log time as described in section 19: `start` before the first task and `stop` at the end of each session. Never invent or round up a time.
14. At the end of each phase, update `BUILDLOG.md` with decisions, problems, fixes and screenshots.
15. Commit at the end of each approved phase, with the phase number in the message.

---

## 3. The product

### The problem

Banks sort expenses into their own categories, and often get them wrong. People who care about their budget end up logging every purchase by hand in a spreadsheet. It gets harder when money sits in two countries and two currencies, and when some purchases are paid over several months.

Most budgeting apps then answer the wrong question. They show what was spent. The question people actually have is: **what can I still spend?**

### The idea

Afterall shows one calm number: what is left this month after fixed costs, installments, savings and spending. New expenses arrive with a suggested category, and one tap fixes a wrong one.

### What makes it different

1. **What's left, not what's gone.** The home screen answers one question.
2. **Two currencies, one total.** Euros and dollars together, each expense also shown as it was paid.
3. **Installments you can see ahead.** Before buying in 6 payments, you see what each coming month would look like.
4. **A message at the right moment.** When money is spent, one short sentence says where you stand.

### Goals of this project

- Show fintech product thinking and AI-assisted design to recruiters and design hiring managers.
- Let a visitor understand the app in 10 seconds and complete one action in 30.
- Be playable by anyone, on a phone or a computer, with no sign-up.

---

## 4. The people it is for

Adults aged 20 to 70 who earn, spend or save in both euros and dollars.

| Person | Situation | What they need from the app |
|---|---|---|
| **Noa, 27**, junior designer, first job abroad | Paid in euros, still has a US account. Pays for a laptop in installments. Uses the phone one-handed on the tram. | Speed. A quick answer to "can I afford this?" |
| **Daniel, 44**, freelance translator, two children | Clients pay in dollars, bills are in euros. Income arrives on different dates. | One total he can trust. Clear handling of money that hasn't arrived. |
| **Ruth, 68**, retired teacher | US pension, lives in Europe. Uses large text on her phone. Worries about pressing the wrong thing. | Large, clear text, plain words, and a way to undo anything. |

**Main person for design decisions:** Daniel. **Check every screen with:** Ruth's settings (text at 200%).

The demo account belongs to an invented person, **Alex Moreau**.

---

## 5. Scope

### In the first version

- Home, with what's left this month
- Spending list, search and filters, expense detail
- New expense: arriving from a bank (simulated) and added by hand
- Category suggestions that learn from corrections (simulated AI)
- Coming up: installments, fixed costs and the "Try a purchase" planner
- Budget: goals and spending limits
- Categories: create, rename, delete
- Simulated bank connection
- My account: personal info, settings, common questions, help and "Log out"
- Demo controls that trigger every important situation

### Not in the first version

- Real bank connections, real accounts, sign-up or login. This is a choice: the demo opens straight away, and nobody has to give an email or invent a password to try it. "Log out" and the welcome page are part of the demo, and nothing is typed there
- Onboarding or first-use steps
- Real AI calls. The assistant in Help is simulated: it finds its answers in the app's own list
- Payments or transfers
- Investments, loans, credit scores or financial advice
- Shared budgets
- Dark theme
- Languages other than English
- Currencies other than euro and US dollar
- Push notifications outside the app

---

## 6. Design principles and tone of voice

### Principles

1. **One question per screen.** One main number, one main action.
2. **Empty space is a feature.** If a screen feels full, remove something. Do not shrink it.
3. **Calm when things go wrong.** No alarms, no blame, always a next step.
4. **Say it in words.** Every status is written out. Color only supports it.
5. **Nothing is final.** Every action can be undone.
6. **Trust through clarity.** Always show where a number comes from and when it was last updated.

### Limits that keep it light

- At most one filled button per screen.
- At most five separate groups of content on a screen before scrolling.
- No pie charts, gauges, gradients, heavy shadows, stock photos, badges with counts, or confetti.
- No full-width red areas.
- Previews of a longer list, such as latest spending on Home, show 5 items, then "See all". Full lists and the 9 months in Coming up show everything.
- At least 24px between groups and 16px at the screen edges.

### Tone of voice

Short, warm, factual. Like a friend who is good with money and never judges.

| Do | Don't |
|---|---|
| "€12.80 over on Eating out." | "Warning! You exceeded your budget!" |
| "You still have €623.20 this month." | "Be careful with your spending." |
| "We couldn't reach Ostrel Bank." | "Error 503" |
| "Move it from another category?" | "You should spend less." |

- Say "you" and "we". No jargon: "installments", not "deferred payments"; "fixed costs", not "recurring liabilities".
- No exclamation marks in money messages. No emojis.
- Never tell people whether to buy something. Show what would happen and let them decide.

### Motion

- 150 to 250 ms, ease-out, for screens and sheets. 400 ms at most when the main number changes.
- The main number moves to its new value without bouncing.
- With "reduce motion" on, everything changes instantly.

---

## 7. Structure and screens

### Navigation

A bottom bar with four items, each with an icon and a visible label:

| Tab | Purpose | Route |
|---|---|---|
| **Home** | What's left this month | `/` |
| **Spending** | All expenses | `/spending` |
| **Coming up** | Installments and fixed costs | `/coming-up` |
| **Budget** | A summary of the month, goals and limits | `/budget` |

The **Add expense** button sits on Home and Spending. Budget joins the bar in Phase 6, with its screen.

**My account** opens from a circle with the person's initials, at the top right of Home, next to the eye icon. Its spoken label is "My account, AM": it includes the initials, so that someone who controls the phone by voice can say what they see. Without a name yet, the circle shows a person icon, and the label is "My account". Settings are inside My account.

### All routes

| Route | Screen |
|---|---|
| `/` | Home |
| `/spending` | Spending list |
| `/spending/:id` | Expense detail |
| `/spending/review` | Expenses to check, one at a time |
| `/coming-up` | Coming up |
| `/coming-up/try` | Try a purchase |
| `/coming-up/installment/:id` | Installment detail |
| `/budget` | Goals and limits |
| `/budget/goal/:id` | Goal detail. The form is a sheet |
| `/budget/limit/:categoryId` | Limit detail. The form is a sheet |
| `/account` | My account |
| no address of its own | The welcome page, after "Log out". It shows at every address until the person continues |
| `/help` | Help: FAQ or AI Agent help |
| `/help/questions` | Common questions (FAQ) |
| `/help/assistant` | AI Agent help |
| `/settings` | Settings, opened from My account |
| `/settings/accounts` | Bank accounts |
| `/settings/categories` | Categories |
| `/settings/fixed-costs` | Fixed costs |
| `/settings/income` | Income |
| `/settings/learned` | What Afterall has learned |
| `/settings/notifications` | Notifications |
| `/versions` | The three looks side by side (Phase 2 only, removed in Phase 3) |
| any other | Not found |

### Screen details

**Home**

1. Top: month name, "hide amounts" button (eye icon with label for screen readers), and the circle with the person's initials that opens My account.
2. Main number: **€700.00**, with the line "left this month" and "About €50.00 a day until 31 March".
3. "How we got this": opens the calculation, line by line (section 8).
4. "3 expenses to check", shown only when there are some.
5. Latest spending: 5 items, then "See all".
6. One line about what's next: "Next: Electricity, €62.00 on 22 March." It shows the earliest unpaid fixed cost or installment. For a final installment, add "Last payment."
7. "Updated 4 minutes ago" at the bottom, with a refresh button.

**New expense (sheet)**

Appears when an expense arrives, or when the person taps Add expense.

- Shop, amount in the currency paid, converted amount if different, date and time, account.
- By hand, the time is optional. It starts as now. When the day changes, it becomes empty, unless the person chose it: Afterall never guesses a time.
- Suggested category, already selected, with the reason: "You usually put Loaf Theory here."
- Up to 3 other likely categories, then "All categories".
- Optional note: "What was it?"
- One main button: **Looks right**. After a category change it reads **Save**.
- By hand, also how it was paid: Card, Cash or Bank transfer. This works without any connected bank.
- After saving, one short message about where they stand (section 15).

**Spending**

- Search, and filters for month, year, category, account and "To check". Month and year are two lists side by side in one line, and each changes on its own. Every combination works, and changing one list never changes the other: "All months" with 2027 is the whole year, March with "All years" is March of every year, and both on "All" show everything. "Expenses to check" on Home and "Search all dates" open the list that way. It opens on this month.
- With a search or filter on: how many expenses, and their total. A split counts and shows only its part in the chosen category. Refunds lower the total. Transfers and expenses left out of the budget add nothing.
- Grouped by day, with a day total. Each row: shop, time, note or category, amount. Within a day, the latest comes first, and what has no time comes last.
- The time helps to remember what a purchase was. It shows here and in the detail, not on Home, where the day isn't shown. Fixed costs, installment payments and income have no time.
- Money coming back is shown with a plus sign and the word "Refund".

**Expense detail**

- Everything about the expense, with the day and time ("Thursday 18 March at 14:20"), and: change category, edit note, split, mark as installment, leave out of budget, delete (only for expenses added by hand).

**Coming up**

- Total still to pay on installments, and the month when each one ends.
- A simple list of the next 9 months, each with its committed amount and "left before everyday spending".
- Next payments, in date order.
- Main button: **Try a purchase**.

**Try a purchase**

- Inputs: price, currency, number of payments (1 to 24), and the first payment month, from next month on. Optional: what it is, and the real monthly payment when the shop charges extra.
- The result updates as they type: each month before and after.
- One sentence in words, never a verdict (section 8).
- "Save as planned" adds it to Coming up as planned, and it can be removed at any time.

**Budget**

From top to bottom:

- Summary of the month: income, minus fixed costs, installments, goals and what's spent so far, then what's left. In March: €3,200.00 - €1,147.00 - €250.00 - €250.00 - €853.00 = €700.00. It uses the same function as "How we got this" on Home, so both always show the same total. Both use the same labels: "Income", "Fixed costs", "Installments", "Goals", "Spent so far" and "Left". If the screen feels too long, shorten this first.
- Goals: name, saved, still to go, date and whether it is on track.
- Limits: a table with three columns: the category, its limit (the most to spend in it each month), and to the right of that what's left or what's over. Such as "Groceries, €320.00, €122.00 left". With large text or on a small screen, the columns stack.
- Two add buttons, both secondary: "Add a goal" and "Add a limit". Each opens a sheet where everything is entered. Tapping a goal or limit opens it, to change or delete it.
- Goal sheet: name (free text, such as "Trip to Japan"), amount, saved so far, optional date, monthly amount, and the month saving starts.
- "Start saving" is two lists in one line, month and year, like in Spending. It opens on this month, and any later month can be chosen. A goal that starts later takes nothing from the months before.
- Limit sheet: category, with "Create new category", and the amount, with usual spending as a guide.
- **Goals are optional.** Without any, the heading "Goals" stays, with one line and the button "Add a goal".
- **A goal that is reached** says so, in one message and beside the goal. Opening it gives three choices: "Keep it here", "I spent it" (the goal goes, and its amount with it) and "Move it to another goal".

**My account**

- Personal info: name and email, both optional and saved only in this browser. Then links to Settings and Help. The FAQ is inside Help, so it has no link of its own here.
- "Log out", below the links. It leads to the welcome page, and asks nothing first, because nothing is lost.

**Welcome page**

- Only after "Log out". A first visit always opens the app itself.
- The logo, the name, the tagline, one line about the demo, and one button: "Continue as Alex (demo)", with the first name from My account. There is no field and no password.
- It stays after a reload, with Back and at every address, until the person continues. Then Home opens, with every change still there. The conversation with the assistant is gone.
- The bottom bar and the Demo controls aren't on this page. Scenario links still open directly.

**Help**

- Two choices: "FAQ" and "AI Agent help".
- FAQ: a search field, then one line for each question, with an icon. Tapping it opens the answer below, and tapping again closes it. The list is in `src/content/questions.ts`.
- AI Agent help: a chat that answers questions in the person's own words, from the same list and, for a few questions, from their own numbers. It is simulated, and says so on the screen. When it finds nothing it says so, and offers the closest questions. It never says whether to buy something or gives investment advice.

**Settings**

- Main currency, accounts, categories, income, fixed costs, what Afterall has learned, notifications, hide amounts, text about the demo, reset the demo.
- Notifications are messages inside the app, with a switch for each: new expenses to check, close to or over a limit, goal reached, and payments in the next 3 days.
- Fixed costs, income and the monthly amount of a goal change "From this month" or "From next month". What was already paid or arrived this month can only change from next month.
- Disconnecting an account asks whether to keep its past expenses. Without them, only everyday expenses, refunds and withdrawals from that bank go. Income, fixed costs, installments and anything added by hand stay.
- Categories: create, rename, choose another icon, or delete. The same screen opens from "Edit categories", next to "Create new category" in Check category, New expense and Split. In Split the link appears once, not under every part. Coming back, the expense is as it was left, with nothing typed lost.

### Connecting a bank

**The simulated bank connection** shows a list of invented banks, explains what the app could see ("Read only. Afterall can never move your money."), and has a **Connect (demo)** button. It has no username, password or card field, and says "This is a demo. No real bank is involved."

### Demo controls

The live demo opens with Alex's data. A small **Demo** button, clearly separate from the app, opens a panel:

- **Simulate a purchase** (runs the 8 purchases in section 10, in order)
- Jump to: start of month, over budget, bank offline, nothing yet
- Reset the demo

The same situations open from a link: `?scenario=month-start`, `over-budget`, `bank-offline`, `empty`. Use these for testing, screenshots and the Framer page. A scenario link runs separately: it saves nothing and never changes the visitor's saved demo.

`month-start` is the only scenario with another date: the 1st of this month, with €1,553.00 left and the €800.00 from Harrow & Pine still expected.

Edge cases that the Demo panel can't trigger, such as a released hold or late income, have buttons on `/dev/situations`, a test page left out of the live build.

On a computer, the app sits in a centered 430px column on a plain background, with the Demo panel beside it. Do not draw a phone around it: the Framer page does that.

With `?embed=1`, the app fills the frame, hides the desktop background, and keeps the Demo button small. It also adds nothing to the browser history, so the Back button of the page around it keeps working.

---

## 8. How the numbers work

Put all of this in plain functions with tests, separate from the screens.

### Left this month

```
left = income
     - fixed costs for the whole month
     - installments due this month
     - amounts set aside for goals this month
     - everyday spending so far (minus refunds)
     + money saved in earlier months for a goal deleted this month
```

- **Income** is what arrived plus what is still expected this month. If some hasn't arrived, say so under the number.
- **Fixed costs and installments** count from the 1st, paid or not. This stops the number from looking high early in the month.
- **Everyday spending** is every expense that is not a fixed cost, installment or goal.
- **Expenses waiting to be checked count immediately**, under the suggested category. The number on Home moves to its new value when the sheet closes.
- **Each month starts fresh.** Money left over, or a month that went over, is not carried into the next one.
- **Transfers between the person's own accounts never count.**
- When a fixed cost arrives from the bank, match it to the planned one. Never count both.

### Per day

`left ÷ days remaining, including today`, rounded down to the cent. Hide it when left is zero or less.

### Two currencies

- The main currency is euro by default, and can be changed to dollar.
- Each expense keeps its original amount, its currency, and the rate used on its day. Old expenses never change when the rate changes.
- The demo uses one fixed rate, labelled **"Demo rate: €1 = $1.10"**.
- Store the rate as a whole number, 11000 for $1.10, so no decimal arithmetic is needed.
- Convert each expense, round to the cent (half a cent rounds up), then add up. Never add up first and convert later.
- Always show the original first when it differs: "$22.00 · €20.00".
- Format with the browser's own `Intl.NumberFormat` in `en-IE` for euros and `en-US` for dollars. Use a real minus sign (−).

### Installments

- Split the price evenly in cents. The **last payment** takes the difference: €100.00 in 3 is €33.33, €33.33, €33.34.
- If the shop charges extra, the person enters the real monthly payment, and the app shows the total and the extra cost.
- A payment due on the 29th, 30th or 31st moves to the last day of shorter months.
- "Payment 4 of 12" always shows both numbers.
- When an expense becomes an installment, the first payment counts this month. Installments never count toward category limits.
- A planned purchase counts in the coming months, but not in "left this month" until it becomes active. It becomes active when the month of its first payment starts.
- An expense with a future date can be added to Coming up as a single payment. If it is due this month, it counts now, like a fixed cost. It keeps no category or note.
- Paying off early is a record of something the person did with the shop. The whole amount counts this month. When the bank sends the same amount within 3 days, it is the same payment.
- An expense can become an installment only in the month it belongs to. An older one would look late at once.
- A payment or fixed cost that arrives late or early still belongs to the month it was due, so it is never counted twice.
- A purchase of €100.00 or more is a large purchase, and the sheet offers "Paying in installments?". The offer is part of the sheet, not the message after saving.

### Try a purchase

For each coming month:

```
before = usual income - fixed costs - installments - goals
after  = before - new payment
```

Compare `after` with the person's usual everyday spending (demo: €1,380.00 a month):

| Situation | Rule | Sentence |
|---|---|---|
| Fits | after ≥ usual | "Every month stays above what you usually spend." |
| Close | after ≥ 90% of usual | "April would leave €1,313.00. You usually spend about €1,380.00." |
| Short | after < 90% of usual | "April would leave €1,163.00, about €217.00 less than you usually spend." |

**Usual everyday spending** is the average of up to 3 past full months with expenses (the demo has all 3). With no history, show the months without a comparison sentence.

Name the tightest month. If several are equal, name the first one. Never write "you can afford it" or "you can't afford it".

### Limits

- **Fine:** under 80% used. **Close:** 80% to 100%. **Over:** above 100%.
- Exactly 100% is "Close", with the words "Nothing left".
- "Move from another category" changes limits for this month only, and shows both new values before saving.

### Goals

- On track: `still to go ÷ months left ≤ monthly amount`.
- Goals without a date show an estimated month instead.
- Money set aside for a goal is not spending, and appears on its own line.
- Deleting a goal gives back everything saved in it, this month. This month's amount leaves the "Goals" line, and the rest gets its own line, "From a deleted goal", so the sum always adds up. Past months stay as they were.

### One message per expense

After each expense, show one message only. Take the first that applies:

1. The whole month is over
2. This category is over its limit
3. This category is close to its limit
4. This category has a limit: what's left in it
5. No limit: what's left this month

A goal is mentioned only when the month goes over in a way that affects it, or when the person opens Budget.

---

## 9. Simulated AI: category suggestions

The app behaves like a product with AI, using simple rules in the browser. The project page says this openly. There are no AI calls, keys or costs.

### Order of the rules

1. **Learned from you:** this shop was corrected or confirmed before. Reason: "You usually put Loaf Theory here."
2. **Known shop:** the shop is in the demo's list. Reason: "Most people file Pellandine Pharmacy under Health." Use only in the demo and label it as sample data in the code.
3. **Words in the name:** "cinema", "pharmacy", "market". Reason: "The name mentions a cinema."
4. **No idea:** no suggestion. Text: "We're not sure about this one. Where does it go?"

### How sure it is

| Level | When | What the person sees |
|---|---|---|
| Sure | Same choice 2 times or more | Category selected, short reason |
| Likely | Known shop, words in the name, or 1 earlier choice | Category selected, "Our best guess", then the reason if there is one: "Our best guess. The name mentions a cinema." |
| Not sure | No match | Nothing selected |

Never show a percentage.

### Learning

- One correction changes this expense and future ones from the same shop. The reason reads "Our best guess" until the same choice has been made twice, then "You usually put Loaf Theory here."
- After a correction, ask once: "Also change the 2 earlier expenses from Paper Lantern Books?" with **Change them** and **Just this one**. With only one: "Also change the earlier expense from Paper Lantern Books?" The question sits in the same message bar as "Moved to Gifts", and replaces the message about where they stand. **Change them** also updates past months.
- If someone keeps switching categories for the same shop, use the latest choice and drop to "Likely".
- Settings has a "What Afterall has learned" list, where each rule can be edited or removed.
- **Edit** gives a shop another category, and it counts from now on: every new expense from that shop goes there, also the ones that wait to be checked. Then it asks once about the earlier ones, with **Change them** and **Only new ones**. A rule that was edited here stays until it is edited or removed here: moving one expense changes only that expense.

---

## 10. Sample data

Everything here is invented. Each bank and shop name was searched once in Phase 1, on 28 December 2026. Six matched or sat too close to a real business and were replaced. That is one web search per name, not a trademark check. Search any new name before adding it.

**Demo clock:** the demo runs on the visitor's own day and time, read once when the page opens. Read the date from one function, `now()`. All dates are built around that day, and **the amounts are the same on every day**:

- "This month" is the month of today. The plans start two months earlier, and the earlier years end three months before today.
- The 24 everyday expenses are spread from the 1st to today, in the same order. On the 1st, they are all on that day.
- Income, fixed costs and installment payments have arrived when their day has passed. Before that they are still expected or not yet paid. "Left this month" counts them either way, so it stays €700.00.
- What does change with the day: the amount a day, the days left, what is next to pay, and what is still to pay on installments.
- Later in the same month, every change someone made stays, and what was due in between has arrived. In another month the demo starts again, with one message.
- The `month-start` scenario is always the 1st of this month (section 7).
- Every everyday expense has an invented time that fits the shop, such as lunch at 13:15. One from today that would be later than now shows no time. The 8 purchases arrive at the moment someone taps.
- The tests and test pages always run on **Thursday 18 March 2027, 14:20**. Every figure and date below is for that day. The live build leaves the test day out.

**Accounts**

| Account | Currency | Type |
|---|---|---|
| Ostrel Bank, ending 0418 | Euro | Current account |
| Quillmere, ending 7725 | US dollar | Current account |
| Halvenor, ending 3360 | Euro | Not connected yet, can be chosen in "Connect an account" |
| Corvessa, ending 5902 | US dollar | Not connected yet, can be chosen in "Connect an account" |
| Cash | Euro | By hand |

**Income in March: €3,200.00**

| Income | Paid | In euros | Date |
|---|---|---|---|
| Salary, Studio Belmar | €2,400.00 | €2,400.00 | 1 March |
| Freelance, Harrow & Pine | $880.00 | €800.00 | 5 March |

**Fixed costs: €1,147.00**

| Cost | Paid | In euros | Day |
|---|---|---|---|
| Rent | €950.00 | €950.00 | 1 |
| Phone and internet | €35.00 | €35.00 | 4 |
| Health insurance | €48.00 | €48.00 | 6 |
| Transit pass | €40.00 | €40.00 | 2 |
| Music subscription | $11.00 | €10.00 | 11 |
| Cloud storage | $2.20 | €2.00 | 15 |
| Electricity | €62.00 | €62.00 | 22, not yet paid |

**Installments in March: €250.00**

| Purchase | Total | Each | Payment | Day | Ends |
|---|---|---|---|---|---|
| Laptop | €1,080.00 | €90.00 | 4 of 12 | 5 | November 2027 |
| Sofa | €600.00 | €100.00 | 3 of 6 | 12 | June 2027 |
| Winter coat | $264.00 | $66.00 · €60.00 | 4 of 4 | 25, not yet paid | March 2027 |

Still to pay after today: **€1,080.00** (laptop €720.00, sofa €300.00, coat €60.00).

**Goals: €250.00 set aside in March**

| Goal | Target | Saved | Each month | Date | Status |
|---|---|---|---|---|---|
| Trip to Japan | €2,600.00 | €1,400.00 | €200.00 | 30 September 2027 | On track, €1,200.00 to go |
| Rainy day | €1,000.00 | €640.00 | €50.00 | No date | About November 2027, €360.00 to go |

March amounts are already included in "Saved".

**Everyday spending to 18 March: €853.00, 24 expenses**

| Category | Limit | Spent | Status | Expenses |
|---|---|---|---|---|
| Groceries | €320.00 | €198.00 | €122.00 left | Marlow Market 54.20, 61.35, 47.90, 34.55 |
| Eating out | €240.00 | €206.00 | Close, €34.00 left | Loaf Theory 7.50, 8.00, 18.00 · Fig & Ferry 42.00, 56.00 · Noodle Parade 28.50, 26.00 · Corner Kettle $22.00 (€20.00) |
| Rides | €80.00 | €92.00 | €12.00 over | Zippa Ride 18.40, 23.60, 31.00, 19.00 |
| Shopping | €200.00 | €140.00 | €60.00 left | Paper Lantern Books 38.00 · Tarn & Tassel 102.00 |
| Fun | none | €58.00 | | Velloway Cinema 22.00 · Wrenlight Hall $39.60 (€36.00) |
| Home | none | €74.00 | | Brindlewick Homeware 74.00 |
| Health | none | €45.00 | | Pellandine Pharmacy 17.00 · Dr. Imani Cole 28.00 |
| Not sorted yet | none | €40.00 | | PYMT 4471 KLR 40.00 |

Spread the dates from the 1st to today. Give about a third of them a short note, such as "Lunch with Sam". The notes fit any season, because the months move.

**To check (3):** Loaf Theory €18.00 (suggests Eating out), Tarn & Tassel €102.00 (suggests Shopping), PYMT 4471 KLR €40.00 (no suggestion).

**Also create** February and January 2027 with everyday spending close to €1,380.00 each, for search, filters and "usual spending". The two months differ, and their average is exactly €1,380.00. February includes one expense from Paper Lantern Books.

**And everyday expenses for every month from January 2018 to three months ago** (December 2026 on the test day): 1,008 in all on that day, 8 to 21 a month, for the month and year filters. They are the same on every load, and all are already checked. Rules:

- The last of these months is exactly €1,380.00, because "usual spending" is the average of the last three full months. So it stays exactly €1,380.00.
- They are everyday expenses only, without rent, other fixed costs, installments or income. Afterall's plans start two months ago.
- They are not part of what Afterall has learned, and don't change the order of the categories.
- None is from Loaf Theory, Paper Lantern Books, Halden Cycles or PYMT 4471 KLR. The expenses to check and the simulated purchases depend on the history of those.
- Shopping is from Ottermere Goods, an invented shop. The name was searched once on 29 December 2026, with no match.

**The result on Home**

```
3,200.00 - 1,147.00 - 250.00 - 250.00 - 853.00 = 700.00
700.00 ÷ 14 days = 50.00 a day
```

### Simulated purchases, in order

These are also test cases. The figures assume no other changes.

| # | Purchase | Suggests | Left after | Message or behavior |
|---|---|---|---|---|
| 1 | Loaf Theory €8.40 | Eating out | €691.60 | "€25.60 left for Eating out this month." |
| 2 | Marlow Market $33.00 (€30.00) | Groceries | €661.60 | "€92.00 left for Groceries this month." |
| 3 | Fig & Ferry €38.40 | Eating out | €623.20 | "€12.80 over on Eating out. You still have €623.20 this month." |
| 4 | Paper Lantern Books €24.00 | Shopping | €599.20 | Shows learning: change it to a new category, "Gifts" |
| 5 | Halden Cycles €129.00 | Shopping, best guess | €470.20 | Large purchase: offers "Paying in installments?" in the sheet. If kept as one payment: "€69.00 over on Shopping. You still have €470.20 this month." (€69.00 assumes purchase 4 moved to Gifts with **Just this one**) |
| 6 | Refund, Tarn & Tassel €102.00 | Shopping | €572.20 | "€102.00 back from Tarn & Tassel." |
| 7 | Fig & Ferry €38.40 again | Eating out | €533.80 | "Is this the same as your earlier €38.40?" |
| 8 | TRX 90182 $11.00 (€10.00) | None | €523.80 | "We're not sure about this one. Where does it go?" |

If number 7 is removed as a duplicate, the final figure is **€562.20**. After number 8, the button reads "Start again" and resets the demo.

### Checks for Try a purchase

With usual income and today's plans, "left before everyday spending" is:

| | Apr–Jun | Jul–Sep | Oct | Nov | Dec |
|---|---|---|---|---|---|
| Installments | €190.00 | €90.00 | €90.00 | €90.00 | €0.00 |
| Goals | €250.00 | €250.00 | €50.00 | €10.00 | €0.00 |
| **Left before everyday spending** | **€1,613.00** | **€1,713.00** | **€1,913.00** | **€1,953.00** | **€2,053.00** |

| Try, starting in April | Tightest month | Result |
|---|---|---|
| Bike, €600.00 in 6 | April, €1,513.00 | Fits |
| Phone, €900.00 in 3 | April, €1,313.00 | Close |
| Course, €1,800.00 in 4 | April, €1,163.00 | Short by €217.00 |

---

## 11. Design system

### Font sizes: four, no more

| Token | Size | Line height | Use |
|---|---|---|---|
| `--text-s` | 1rem (16px) | 1.5 | Body, labels, notes, navigation |
| `--text-m` | 1.25rem (20px) | 1.4 | Row amounts, card titles, buttons |
| `--text-l` | 1.75rem (28px) | 1.25 | Screen titles, secondary numbers |
| `--text-xl` | 3rem (48px) | 1.1 | The main number, once per screen |

- 16px is the smallest size anywhere, including charts and the bottom bar.
- Create hierarchy with weight, color and space, not new sizes.
- Weights: 400 and 600. Version B may also use 500.
- If the main number doesn't fit its width, step down to `--text-l`, then `--text-m`. Never cut it off.
- When the labels of the bottom bar don't fit side by side, the bar becomes two rows.
- Numbers use equal-width digits (`font-variant-numeric: tabular-nums`).

### Spacing, shape and depth

| | Values |
|---|---|
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64px |
| Corners | set by each version |
| Shadows | none, except one soft shadow under sheets |
| Tap targets | at least 48 × 48px, with 8px between them |
| Row height | at least 64px |

### Color rules

- Every pair in section 12 was calculated against WCAG 2.2. Do not use pairs that aren't listed without checking them.
- **The accent color is never used for text or for meaning.** It is decoration or a fill behind dark text.
- Going over a budget is not an error. It uses the "over" color, never the error red.
- Red is only for things that failed, always with an icon and words.
- Do not use Nubank's purple, Wise's bright green or BNP Paribas's green, and avoid green and purple as main colors altogether.

### Components

Button (main, secondary, text), icon button, bottom bar, sheet, expense row, category chip, amount display, progress line, month row, text field, amount field, select, search field, message bar with Undo, inline notice, empty state, loading placeholder, confirm dialog, switch.

Each needs these states where they apply: default, hover, focus, pressed, disabled, loading, error. Show them all on a `/dev/components` page that is left out of the live build.

### Icons

One outline set, `lucide-react`, 24px, 1.75px lines. Icons never stand alone, except hide amounts, close and back, which have spoken labels.

---

## 12. The three versions

The water line (A), circle (B) and marigold bar (C) all use the same scale: left ÷ (income − fixed costs − installments − goals), between 0 and 100%. In the demo that is 45%.

All three show **the same content, words and data**. Only palette, fonts and layout change, so the comparison is fair.

In Phase 2, build three screens for each version: **Home**, **New expense** and **Coming up**. Show them at `/versions`, side by side on a computer and swipeable on a phone, at real size and working.

### Version A: Still water

**Feeling:** early morning by a lake. Cool, quiet, secure.

**Font:** Atkinson Hyperlegible Next for everything. It was designed for readers with low vision, which suits a 20 to 70 audience.

**Layout:** the main number floats in a large open area. A single water line behind it sits higher or lower depending on how much is left. Content below sits in soft white cards with 20px corners. Coming up is a gently falling line of months.

| Token | Color | Use |
|---|---|---|
| `--bg` | `#F3F7FA` | Background |
| `--surface` | `#FFFFFF` | Cards |
| `--soft` | `#E1ECF4` | Water, selected areas |
| `--ink` | `#12263A` | Main text |
| `--muted` | `#4A5D70` | Secondary text |
| `--border` | `#6B8093` | Field and control borders |
| `--primary` | `#1D5480` | Buttons, links (white text on it) |
| `--accent` | `#F2A65A` | Small warm touch, like a sunrise |
| `--close` / `--close-bg` | `#7A4300` / `#FDF0DF` | Close to a limit |
| `--over` / `--over-bg` | `#8F3A1C` / `#FBE9E2` | Over a limit |
| `--error` / `--error-bg` | `#B3261E` / `#FDECEA` | Something failed |

### Version B: First light

**Feeling:** warm light through a window. Human, optimistic, established.

**Fonts:** Source Serif 4 for titles and numbers, Source Sans 3 for everything else.

**Layout:** centered. A large, soft circle holds the main number and grows or shrinks slightly with what's left. Content below has no cards, only space and thin lines. Buttons are fully rounded. Coming up is a vertical timeline, with a dot for each month.

| Token | Color | Use |
|---|---|---|
| `--bg` | `#FFF6F1` | Background |
| `--surface` | `#FFFFFF` | Sheets, fields |
| `--soft` | `#FBE3D8` | The circle, selected areas |
| `--ink` | `#2A2522` | Main text |
| `--muted` | `#635750` | Secondary text |
| `--border` | `#8A786E` | Field and control borders |
| `--primary` | `#0F4C5C` | Buttons, links (white text on it) |
| `--accent` | `#F08A6B` | Small coral touch |
| `--close` / `--close-bg` | `#754600` / `#FFF0D6` | Close to a limit |
| `--over` / `--over-bg` | `#8C3A22` / `#FBE3D8` | Over a limit |
| `--error` / `--error-bg` | `#B3261E` / `#FDECEA` | Something failed |

### Version C: Open page

**Feeling:** a clean notebook in daylight. Clear, confident, modern.

**Font:** Instrument Sans for everything.

**Layout:** left-aligned, like a well-set page. White background, no cards. The main number sits at the top left with one wide marigold bar under it, whose length shows what's left. Rows are separated by space only. Corners are 8px. Coming up is a list of horizontal bars, one per month, with the amount written at the end.

| Token | Color | Use |
|---|---|---|
| `--bg` | `#FFFFFF` | Background |
| `--surface` | `#FFFFFF` | Sheets |
| `--soft` | `#F4F4F0` | Selected areas, fields |
| `--ink` | `#1B1D22` | Main text |
| `--muted` | `#565A63` | Secondary text |
| `--border` | `#7A7E87` | Field and control borders |
| `--primary` | `#1B1D22` | Buttons (white text on it); links are underlined |
| `--accent` | `#FFC83D` | The marigold bar, fills behind dark text |
| `--close` / `--close-bg` | `#6B4A00` / `#FFF4D1` | Close to a limit |
| `--over` / `--over-bg` | `#8F3A1C` / `#FBE9E2` | Over a limit |
| `--error` / `--error-bg` | `#B3261E` / `#FDECEA` | Something failed |

### Contrast, as calculated

The minimum is 4.5:1 for text and 3:1 for control borders.

| Pair | A | B | C |
|---|---|---|---|
| Main text on background | 14.29 | 14.22 | 16.86 |
| Secondary text on background | 6.31 | 6.55 | 6.91 |
| Secondary text on soft areas | 5.66 | 5.68 | 6.27 |
| White on main button | 7.98 | 9.51 | 16.86 |
| Control border on background | 3.80 | 3.95 | 4.07 |
| Main text on accent | 7.61 | 6.17 | 10.90 |
| "Close" text on its background | 7.11 | 7.10 | 7.34 |
| "Over" text on its background | 6.40 | 6.23 | 6.40 |
| Error text on its background | 5.72 | 5.72 | 5.72 |

The accents reach only 1.88 (A), 2.30 (B) and 1.55 (C) against the background. That is why the water line, circle and marigold bar must always have the amount written next to them.

### How to choose

Michelle opens `/versions` on her own phone and checks each version against five questions:

1. Do I feel calmer after looking at it?
2. Do I find what's left in under 2 seconds?
3. Does it look trustworthy enough for money?
4. Does it still work with text at 200%?
5. Does it stand apart from Salvia, Cashline and the Korean app?

She can also mix them, for example "layout of C, colors of A". Write the choice and the reason in `BUILDLOG.md`, because it is a good story for the project page.

After the choice: take screenshots of all three, tag the commit `three-versions`, then remove the other two and `/versions` from the app.

### The chosen look

Michelle mixed the three versions on 29 December 2026. **This look is the only one in the app.** Versions A, B and C above stay as a record.

- **Layout and font:** version C, with Instrument Sans for everything. Left-aligned, no cards.
- **Colors:** version A. The page is its light blue.
- **Bars:** two parts, always, read from left to right. Yellow on the left is what's spent or committed, and dark blue on the right is what's left. Yellow alone reaches only 1.29 on the light blue page. Next to dark blue it reaches 5.16, so the two parts are easy to tell apart, also in greyscale.
- **Bottom bar:** always white, with a thin line above it. The current tab has the same yellow as the bars.
- **New expense and other sheets:** the centered layout and rounded categories of version B. The main button keeps the shape it has everywhere else.
- **Coming up:** version C, with one two-part bar for each month.

| Token | Color | Use |
|---|---|---|
| `--bg` | `#E1ECF4` | Page, selected areas in sheets |
| `--surface` | `#FFFFFF` | Bottom bar, sheets, fields |
| `--pale` | `#F3F7FA` | Hover on the page, background around the app on a computer |
| `--ink` | `#12263A` | Main text |
| `--muted` | `#4A5D70` | Secondary text |
| `--border` | `#6B8093` | Field and control borders |
| `--primary` | `#1D5480` | Buttons, links (underlined), what's left in the bars |
| `--accent` | `#FFC83D` | Spent or committed in the bars, current tab |
| `--close` / `--close-bg` | `#7A4300` / `#FDF0DF` | Close to a limit |
| `--over` / `--over-bg` | `#8F3A1C` / `#FBE9E2` | Over a limit |
| `--error` / `--error-bg` | `#B3261E` / `#FDECEA` | Something failed |

Corners are 8px, 32px at the top of sheets, and fully rounded for categories.

| Pair | Contrast |
|---|---|
| Main text on page | 12.83 |
| Secondary text on page / on white | 5.66 / 6.79 |
| Links on page / on white | 6.65 / 7.98 |
| White on main button | 7.98 |
| Control border on page / on white | 3.41 / 4.09 |
| Main text on yellow | 9.96 |
| Yellow next to dark blue | 5.16 |
| Dark blue on page | 6.65 |
| "Over" text on page | 6.27 |
| "Close", "over" and error text on their backgrounds | 7.11 / 6.40 / 5.72 |

---

## 13. Use cases

Each one is done when it works from start to finish, by touch, keyboard and screen reader.

| ID | The person wants to | Done when |
|---|---|---|
| **Home** | | |
| UC-01 | See what's left this month | The number, "left this month" and the daily amount are visible without scrolling |
| UC-02 | Understand the number | "How we got this" lists each line, and the lines add up exactly |
| UC-03 | Hide amounts in public | One tap hides every amount on every screen, and it stays hidden after a reload |
| UC-04 | Refresh | The time updates, or a clear message explains why it couldn't |
| **New expense** | | |
| UC-05 | Confirm a suggested category | One tap. The number and limit update, and one message appears |
| UC-06 | Correct a wrong category | Two taps at most. The app remembers the shop |
| UC-07 | Sort an expense with no suggestion | They choose a category, or leave it for later |
| UC-08 | Add a note | Saved, visible in the list and searchable |
| UC-09 | Add an expense by hand, also without a connected bank | Only the amount is required. They can choose how it was paid: Card, Cash or Bank transfer. Defaults: today, now, main currency, cash |
| UC-10 | Add an expense in the other currency | Both amounts and the rate are shown before saving |
| UC-11 | Check several expenses in a row | One at a time, with "2 of 3", "Previous" and "Next" to move between them without answering first, and a way to stop and return |
| UC-12 | Create a category while sorting, in Check category, New expense or Split | Name it, and it is selected straight away, as a chip with an icon the app chooses. In Split, it is selected for that part |
| **Manage expenses** | | |
| UC-13 | Find an expense | Search by shop, note, category or amount |
| UC-14 | Filter by month, year, category, account or "To check" | Active filters are visible and can be cleared in one tap. The total of what was found is shown |
| UC-15 | Split one expense into categories | Up to 5 parts. It can't be saved until the parts equal the total |
| UC-16 | Edit an expense added by hand | All fields can be changed, also the time, and all totals update |
| UC-17 | Leave an expense out of the budget | It stays in the list, marked "Not in your budget" |
| UC-18 | Delete an expense added by hand | It goes, with Undo |
| UC-19 | Undo | Every change to an expense can be undone from the message. The latest one can also be undone later from its detail, except a deletion |
| **Coming up** | | |
| UC-20 | See what is already committed | Each month shows its amount and what's left before everyday spending |
| UC-21 | See when an installment ends | Each one shows its end month and "4 of 12" |
| UC-22 | Turn an expense into an installment | They choose the number of payments, and future months update |
| UC-23 | Try a purchase before buying | Before and after for each month, plus one sentence |
| UC-24 | Save or drop a tried purchase | Saved as "Planned". It can be removed |
| UC-25 | Pay off an installment early | Future months free up, and the paid amount counts this month |
| **Budget** | | |
| UC-26 | Set a limit | "Add a limit" opens a sheet. Choose a category, or create one, and an amount. The app shows usual spending as a guide |
| UC-27 | Go over a limit | A calm message, and an offer to move money from another category |
| UC-28 | Move money between limits | Both new values are shown before saving. This month only |
| UC-29 | Create a goal | "Add a goal" opens a sheet. The name is their own words. Amount, optional date, monthly amount suggested, and the month saving starts: this month or any later one |
| UC-30 | Follow a goal | "€1,200.00 to go. On track for September." |
| UC-31 | Reach a goal | A quiet, positive message. Opening the goal gives three choices: keep it here, spent (the goal goes), or move it to another goal |
| UC-32 | Change or delete a goal or limit | Past months stay as they were. Deleting asks first. A deleted goal gives back everything saved in it |
| UC-41 | Use the app without goals | The heading "Goals" stays, with "Add a goal". Everything else works the same |
| **Set up** | | |
| UC-35 | Connect or disconnect an account | Disconnecting asks whether to keep past expenses |
| UC-36 | Edit, add or remove a fixed cost | Choose "from this month" or "from next month" |
| UC-37 | Manage categories | Create a new one. Rename keeps history. Another icon can be chosen. Delete asks where its expenses should go. Opens from Settings, and from "Edit categories" while sorting an expense |
| UC-38 | Change the main currency | Every total changes. Original amounts don't |
| UC-39 | See, correct and remove what the app has learned | Each rule can be edited or removed |
| UC-40 | Reset the demo | Back to the starting data, after one confirmation |
| **My account** | | |
| UC-42 | Open My account | The circle with their initials on Home opens it. Personal info, Settings and Help are there |
| UC-43 | Find an answer in the FAQ | Search, or open and close each question, also by keyboard and screen reader |
| UC-44 | Ask the assistant | It answers in plain words, or says it doesn't know and offers the closest questions |
| UC-47 | Ask how to have more money left | The assistant gives options with real amounts from the last 3 months: how much less in each category, smaller fixed costs, installments that end, and the total. Also when the money is for investing. It never says what to invest in |
| UC-45 | Choose notifications | Each of the four switches changes what the app says |
| UC-46 | Change personal info | The initials on Home change too |
| UC-48 | Log out, and come back | "Log out" leads to the welcome page. One tap goes back in, without a password, and every change is still there |

---

## 14. Edge cases

Claude Code builds and tests each of these. Write a test for every one marked **T**.

### Money and calculations

| ID | Situation | What happens |
|---|---|---|
| EC-01 **T** | Left is exactly €0.00 | "€0.00 left this month." No daily amount |
| EC-02 **T** | Left is below zero | "€40.00 over this month", in the "over" style, with "See what changed" |
| EC-03 **T** | Last day of the month | "Left today", days remaining = 1 |
| EC-04 **T** | First day of the month | Full plan already subtracted. Short summary of last month |
| EC-05 **T** | Expected income hasn't arrived | "Includes €800.00 still expected from Harrow & Pine" |
| EC-06 **T** | Expected income is late (3 days or more) | "€800.00 hasn't arrived yet. Leave it out for now?" |
| EC-07 **T** | More income than planned | Added, with a neutral message |
| EC-08 **T** | No income entered | Show "Spent this month" instead, and invite them to add income. It counts everything paid, minus refunds, without goals and transfers |
| EC-09 **T** | Plans are higher than income | "Your plans add up to more than your income this month", with the list |
| EC-10 **T** | Refund, whole or partial | Reduces that category. If it came last month, it counts in the month it arrives |
| EC-11 **T** | Refund larger than spending in a category | Show "€20.00 back" instead of a negative amount |
| EC-12 **T** | Uneven split into payments | Last payment takes the difference |
| EC-13 | Very large amount (€1,234,567.89) | Fits: smaller text step, never cut off |
| EC-14 **T** | Very small amount (€0.01) | Shown in full, never as €0.00 |
| EC-15 **T** | February, 30-day months, leap years | Payment dates move to the last day |

### Currency

| ID | Situation | What happens |
|---|---|---|
| EC-16 **T** | Expense in the other currency | Both amounts shown. The rate of the day is stored |
| EC-17 | Rate not available | Use the last one: "We're using the rate from 17 March." |
| EC-18 **T** | Main currency changes mid-month | Limits and goals convert, with a preview before saving |
| EC-19 **T** | Rounding differences | Home and lists always show the same total |

### Expenses from the bank

| ID | Situation | What happens |
|---|---|---|
| EC-20 **T** | Pending payment settles at a different amount | Update it: "Fig & Ferry changed from €38.40 to €42.00" |
| EC-21 **T** | Pending payment disappears | Remove it: "A €38.40 hold from Fig & Ferry was released" |
| EC-22 **T** | Possible duplicate: same shop, amount and day | Ask. Count both until they decide |
| EC-23 **T** | Added by hand, then arrives from the bank | Offer to join them when the amount is the same and the dates are within 3 days, even if the names differ. Not for expenses paid in cash. The note and category stay. Both count until they decide |
| EC-24 **T** | Transfer between own accounts | Not counted. Shown as "Between your accounts" |
| EC-25 **T** | Cash withdrawal | Ask: "Spent or still in your wallet?" It counts as spent until they answer |
| EC-26 | Unreadable shop name (PYMT 4471 KLR) | Show it as it is, and let them rename it for good |
| EC-27 | Very long shop or category name | Wraps to two lines, then an ellipsis. Full name in the detail |
| EC-28 | 8 expenses arrive at once | One summary: "8 new expenses to check", never 8 messages |
| EC-29 **T** | Expense dated last month arrives now | Goes to last month. "Added to February" |
| EC-30 **T** | Fixed cost arrives with a new amount | Match it, then: "Electricity was €71.00 instead of €62.00. Use this from now on?" |
| EC-31 | Bank offline for one account | Show the rest, and when that account was last updated |
| EC-32 | Bank connection expired | "Ostrel Bank needs you to reconnect." Old data stays |

### Categories, limits and goals

| ID | Situation | What happens |
|---|---|---|
| EC-33 **T** | Category name already exists, ignoring capitals and accents | "You already have Groceries." |
| EC-34 **T** | Deleting a category with expenses or a limit | Choose where they go. The limit is removed |
| EC-35 **T** | Limit set below what's already spent | Allowed: "You've already spent €92.00 here this month." |
| EC-36 **T** | Moving money when no other limit has room | Offer to raise the limit or leave it |
| EC-37 **T** | Goal date in the past, or this month | Ask for a later date |
| EC-38 **T** | Goal behind schedule | "€40.00 more a month would keep September." Also offer a later date |
| EC-39 **T** | Goal amount lowered below what's saved | Counts as reached |

### Installments

| ID | Situation | What happens |
|---|---|---|
| EC-40 **T** | Refund on something paid in installments | Reduce or cancel future payments, after asking. The last payments go first. Anything beyond what is left to pay counts as a normal refund |
| EC-41 **T** | Payment fails or is late | "The sofa payment hasn't gone through yet." It still counts as committed |
| EC-42 **T** | Payment with extra cost | Show the total and the extra: "€30.00 more than paying at once" |
| EC-43 **T** | 1 payment in Try a purchase | Works as a normal purchase |

### App and device

| ID | Situation | What happens |
|---|---|---|
| EC-44 | No internet | The app keeps working with saved data, and says so. This covers an app that is already open, not opening it without internet |
| EC-45 **T** | Browser storage blocked (private window, embedded page) | Works until the page closes: "Changes won't be saved in this browser" |
| EC-46 **T** | Saved data is damaged or from an older version | Reset quietly to the starting data. Never a blank screen |
| EC-47 | Double tap on Save | Saved once |
| EC-48 | Back button with a sheet open | Closes the sheet, not the screen |
| EC-49 | Leaving a form with changes | "Leave without saving?" Only if something was typed |
| EC-50 | Two tabs open | The other tab updates when it is opened again |
| EC-51 | Text at 200%, screen 320px wide | Nothing is cut off, and there is no sideways scrolling |
| EC-52 | Landscape phone | Usable, with the bottom bar still reachable |
| EC-53 | Embedded in Framer | No automatic focus or scrolling that moves the page around it |
| EC-54 | Unknown address or deleted expense | Not found screen, with a way home |

---

## 15. Messages

Keep these in one file, `src/content/messages.ts`. Amounts and names are filled in.

### After an expense

| Situation | Message |
|---|---|
| Limit, plenty left | "€92.00 left for Groceries this month." |
| Limit, close | "€25.60 left for Eating out this month." |
| Limit, nothing left | "Nothing left for Eating out this month. You still have €623.20 overall." |
| Limit, over | "€12.80 over on Eating out. You still have €623.20 this month." Button: "Move from another category" |
| No limit | "€599.20 left this month." |
| Month over | "€40.00 over this month. Here's what changed." |
| Month over, affects a goal | "€40.00 over this month. Your Japan goal could cover it, or you can leave it as it is." |
| Refund | "€102.00 back from Tarn & Tassel." |
| No income added, no limit | "€58.00 spent this month." |
| No income added, limit over | "€12.80 over on Eating out." |
| No income added, limit with nothing left | "Nothing left for Eating out this month." |
| More income than planned | "€50.00 more than planned from Harrow & Pine." |
| Start of month, last month had money left | "February ended with €205.35 left." |
| Start of month, last month went over | "February ended €40.00 over." |
| Goal behind, no months left | "Choose a later date to keep going." |

### Error messages

Every error says what happened, what still works, and what to do next.

| ID | Situation | Message | Action |
|---|---|---|---|
| ER-01 | Bank can't be reached | "We couldn't reach Ostrel Bank. Your other accounts are up to date." | Try again |
| ER-02 | Connection expired | "Ostrel Bank needs you to reconnect. Nothing has been lost." | Reconnect |
| ER-03 | Connecting an account failed | "We couldn't connect Quillmere. Your bank may need to allow it first. Open your Quillmere app, or call the number on your card. Until then, you can add expenses by hand." | Try again · Add by hand |
| ER-04 | Offline | "You're offline. You can keep using Afterall, and we'll update when you're back." | None |
| ER-05 | Saving failed | "That didn't save. Your changes are still here." | Try again |
| ER-06 | Storage blocked | "Changes won't be saved in this browser. You can still try everything." | Got it |
| ER-07 | Amount missing | "Enter an amount." | Next to the field |
| ER-08 | Amount is zero | "Enter an amount above zero." | Next to the field |
| ER-09 | Amount not readable | "Use numbers only, like 24.50." | Next to the field |
| ER-10 | Amount too large | "Enter an amount under 1,000,000." | Next to the field |
| ER-11 | Date in the future | "This date is in the future. Add it to Coming up instead?" | Add to Coming up |
| ER-12 | Split doesn't add up | "€6.00 still to assign." or "€6.00 too much." | Next to the total |
| ER-13 | Category name empty | "Give this category a name." | Next to the field |
| ER-14 | Category already exists | "You already have Groceries." | Use Groceries |
| ER-15 | Goal date too early | "Choose a date after this month." | Next to the field |
| ER-16 | Number of payments not valid | "Choose between 1 and 24 payments." | Next to the field |
| ER-17 | Exchange rate not available | "We're using the rate from 17 March." | None |
| ER-18 | Page not found | "We can't find that page." | Go to Home |
| ER-19 | Expense no longer exists | "That expense was removed." | See spending |
| ER-20 | Unexpected problem | "Something went wrong on our side. Your data is safe." | Reload |

Rules for form errors:

- Check when the person leaves the field, not on every key.
- Accept both 24.50 and 24,50. Remove spaces and currency signs.
- Never clear what they typed.
- On save, move focus to the first field with a problem.

### Empty states

One line about why it's empty, one action. No large illustrations.

| ID | Where | Message | Action |
|---|---|---|---|
| EM-01 | Home, no income | "Add your income and we'll show what's left each month." | Add income |
| EM-02 | Home, no expenses yet this month | "A fresh month. Nothing spent yet." | Add expense |
| EM-03 | Spending, nothing at all | "Your expenses will appear here." | Connect an account · Add expense |
| EM-04 | Search, no result | "Nothing found for "bakery"." | Clear search |
| EM-05 | Filter, no result | "No Health expenses in March." | Clear filters |
| EM-06 | Nothing to check | "All sorted. Nothing to check." | None |
| EM-07 | No installments | "Nothing to pay in installments." | Try a purchase |
| EM-08 | No goals | "Saving for something? Give it a name and an amount." | Add a goal |
| EM-09 | No limits | "Set a limit on a category and we'll tell you how much is left in it." | Add a limit |
| EM-10 | No accounts | "No accounts connected. You can still add expenses by hand." | Connect an account |
| EM-11 | No fixed costs | "Rent, phone, subscriptions: add what you pay every month." | Add a fixed cost |
| EM-12 | Nothing learned yet | "When you correct a category, we'll remember it here." | None |

### Loading

- Only refresh and connecting a bank have a short simulated wait. Everything else loads from the browser at once.
- Under 300 ms: show nothing. Over 300 ms: grey shapes in the layout of the content, no spinner.
- The main number never shows €0.00 while loading. Show a placeholder.
- Over 8 seconds: "This is taking longer than usual", with **Keep waiting** and **Use saved data**.

### Success and undo

| Situation | Message |
|---|---|
| Category changed | "Moved to Gifts. We'll remember Paper Lantern Books." · Undo |
| Expense added | "Added." followed by the message about where they stand · Undo |
| Expense deleted | "Deleted." · Undo |
| Goal reached | "You did it. €2,600.00 for Japan." |
| Installment finished | "That was the last payment for your winter coat. €60.00 a month is free again." |

Undo stays on screen for at least 10 seconds, and pauses while it is touched or focused. The latest change to an expense can also be undone from its detail. A deletion can be undone only from the message.

### Confirmations

Ask only before: disconnecting an account, deleting a category with expenses, deleting a goal and resetting the demo. Buttons name the action ("Delete goal", "Keep it"), never "Yes" and "No".

### Added in Phase 2

| Where | Wording |
|---|---|
| A button for a later phase, on `/versions` only | "This part comes later. It isn't in the preview." |
| After Undo | "Undone." |
| Saving without a category | "Choose a category." |
| Bank offline, under ER-01 | "Ostrel Bank was last updated yesterday at 18:05." |
| Refresh | "Updating", then "Updated just now" |
| Expense waiting, in a list | "To check" |
| Coming up, under the main number | "still to pay on installments" |
| Coming up, each installment | "Payment 5 of 12 is next. Ends November" |
| Coming up, each month | "€1,587.00 committed" and "Last payment: Sofa" |
| Coming up, below the 5 next payments | "See all until the end of April" · "Show fewer" |

### Added in Phase 3

| Where | Wording |
|---|---|
| Home, under the bar | "€853.00 spent of €1,553.00" |
| "How we got this" on Home, and the summary in Budget | "Income", "Fixed costs", "Installments", "Goals", "Spent so far", then "Left" or "Over" |
| Home, late income | "Harrow & Pine:" before the EC-06 message. Button: "Leave it out", then "Harrow & Pine is left out for this month." · Undo |
| Coming up, key to the bars | "Committed" · "Left" |
| Spending, results | "2 expenses in March · €140.00 in total", "3 expenses in 2027 · €171.50 in total", "11 expenses in March, all years · €417.09 in total" |
| Spending, month and year | "All months", "January" and so on · "All years", "2027" and so on |
| Spending, a month or year without expenses | "No expenses in March 2018." |
| Spending, part of a split in the chosen category | "Part of €74.00" |
| Spending, nothing in this month but something in others | "Nothing found for "tarn" in January." Button: "Search all dates", or "See all dates" without a search |
| Spending, days | "Today", "Yesterday", then "Tuesday 16 March" |
| Spending, second line of a row | "Refund", "Fixed cost", "Installment", "Cash withdrawal", "Not in your budget", "Split: Home, Fun" |
| EM-05, when the list covers several months | "No Health expenses from January 2018 to March." |
| Several filters, no result | "No expenses match these filters." Action: Clear filters |
| Expense detail | "Added by hand" · "Pending. The amount may still change." |
| Expense detail, from the bank | "This came from your bank, so its amount and date can't be changed." |
| Expense detail, fixed cost or installment | "This is already part of your plan for the month." |
| Expense detail, category button | "Check category" (suggested), "Choose a category" (none), "Change category" |
| Switch on the detail | "Count in my budget", with "Turn this off to leave it out of your budget." |
| Left out, or counted again | "Left out of your budget." or "Back in your budget.", followed by the message about where they stand · Undo |
| Note | "Note saved." or "Note removed." · Undo |
| Split | "Split into 3 categories." or "No longer split. All of it is in Home." · Undo |
| Split, parts equal the total | "It all adds up." |
| Split, same category twice | "Choose a different category for each part." |
| Edited expense | "Changes saved.", followed by the message about where they stand · Undo |
| Date missing | "Choose a date." |
| Date in the future, when editing an expense | "Choose today or an earlier date." (A new expense uses ER-11) |
| Leaving a form with changes | "Leave without saving?" Buttons: "Keep editing" · "Leave without saving" |

### Added in Phase 4

| Where | Wording |
|---|---|
| New expense and To check, without sorting | "Leave it for later" |
| Refund, sheet title | "Money back" |
| Cash withdrawal, sheet title and buttons | "Cash withdrawal" · "Still in my wallet" · "Spent" |
| Possible duplicate | "Remove this one" · "Keep both", then "Removed. We kept the earlier one." · Undo |
| Added by hand before | "You added €38.40 by hand on 16 March. Is it the same expense?" Buttons: "Join them" · "Keep both", then "Joined. Your note and category are still here." · Undo. It names only what there is |
| Expense detail, when one of these questions is open | "Check expense" |
| Earlier expenses changed | "Changed. The 2 earlier expenses are in Gifts too." · Undo |
| Sorted without a shop name | "Moved to Gifts." There is nothing to remember |
| 8 at once | "8 new expenses to check" Button: "Check them" |
| Fixed cost with a new amount | "Use it from now on" · "Just this month", then "Electricity is €71.00 a month from now on." · Undo |
| Change a shop's name | "Change name", with "Your bank calls it TRX 90182.", then "We'll call it Klar Studio from now on." or "Back to TRX 90182." · Undo |
| Create new category | "Create new category", "Name", "Save new category" · "Cancel" |
| Checking several | "To check 2 of 3", with "Previous" and "Next". At the end: "All sorted. Nothing to check." or "That's all for now. 1 expense to check." Button: "Go to Home" |
| Demo | "This is a demo. No real bank is involved." · "Next: purchase 3 of 8." · "That was the last purchase." · "Start again" |
| Demo, in a scenario | "Nothing you do here is saved." Button: "Back to the demo" |
| Reset | "Reset the demo?" Buttons: "Keep it" · "Reset demo" |

### Added in Phase 5

| Where | Wording |
|---|---|
| Try a purchase, fields | "What is it? (optional)" · "Price" · "Currency" · "Number of payments" · "First payment" · "Monthly payment (optional)", with "Only if the shop charges extra." |
| Try a purchase, before typing | "Enter a price and the number of payments, and see each month before and after." |
| The payments, in words | "6 payments of €100.00" · "3 payments of €33.33, the last one €33.34" · "One payment of €200.00" |
| Extra cost | "€630.00 in total. €30.00 more than paying at once." |
| Monthly payment too low | "This adds up to less than the price." |
| Try a purchase, each month | "€1,613.00 before" or "No change" |
| Saved as planned | "Bike is planned. You'll find it in Coming up." · Undo. Without a name: "Planned purchase" |
| Coming up, planned purchases | "Planned", then "6 payments from April" or "One payment in April" |
| A plan that is removed | Button: "Remove from Coming up", then "Bike is no longer planned." · Undo |
| Installment detail | "still to pay" · "Total" · "Extra" · "Money back" · "Paid so far" · "Ends" or "Ended" · "Payments", each with "Paid" or "Late" |
| Pay off early | "Pay the shop first, then mark it here. Afterall can never move your money." |
| Pay off early, the effect | "To pay now" · "Left in March now" · "Left after paying it off" or "Over after paying it off" · "€100.00 a month is free from April." Button: "Mark as paid off" |
| Paid off | "Sofa is paid off.", followed by the message about where they stand · Undo. In the list of payments: "Paid off" |
| Large purchase, in the sheet | "Paying in installments?", with "The first payment counts this month." and the way back "Keep it as one payment" |
| Expense detail | "Mark as installment", or "See installment" when it is one |
| Now in installments | "Halden Cycles is in 3 payments.", followed by the message about where they stand · Undo |
| Back to one expense, while only the first payment is made | "Back to one payment", then "Halden Cycles is one payment again.", followed by the message about where they stand · Undo |
| Refund on an installment | "Take this off your Tarn & Tassel payments?", with "€68.00 is still to pay. The last payments go first." Buttons: "Take it off" · "Count as money back" |
| Refund taken off | "€68.00 less to pay on Tarn & Tassel.", and "€34.00 counts as money back." when there is a rest · Undo. In a list: "Taken off your payments" |
| ER-11, once added | "Added to Coming up.", followed by "€650.00 left this month." when it is due this month · Undo. In the list: "One payment on 25 March" |
| The only payment of a plan arrives | "Concert tickets is paid." |

### Added in Phase 6

| Where | Wording |
|---|---|
| Add or change a goal, fields | "What are you saving for?" · "Amount in euros" or "Amount in dollars" · "Saved (optional)" · "By when? (optional)" · "Start saving", with "Month" and "Year" · "Set aside each month" |
| Goal, the suggested amount | "€100.00 a month would reach it by August." Button: "Use this amount" |
| Goal, before saving | "€100.00 counts in March. That leaves €600.00." · "Nothing changes until June." · "That puts March €50.00 over." |
| Goal, problems | "Give this goal a name." · "Choose a date after saving starts." |
| Goal, a new monthly amount | "When does the new amount start?" with "From next month" and "From this month" |
| Goal, in the list and on its page | "€1,200.00 to go. On track for September." · "€360.00 to go. About November." · "Saving starts in June." |
| Goal behind schedule, buttons | "Set aside €600.00 a month" · "Move the date to September" |
| Goal reached | "You did it. €2,600.00 for Japan.", in the list "Reached. Choose what to do with it." Buttons: "Keep it here" · "I spent it" · "Move it to another goal" |
| Goal reached, after choosing | "€2,600.00 stays in Japan." · "Trip to Japan is done. Enjoy it." · "€2,600.00 moved to Rainy day." · Undo |
| Delete a goal | "Delete Trip to Japan?" with "The €1,400.00 you saved goes back to what's left this month: €2,100.00." and "Past months stay as they were." Buttons: "Keep it" · "Delete goal" |
| Goal saved | "A new bike is one of your goals now." · "Changes saved." · "Your goal Trip to Japan has been deleted and the money saved will go to your total amount available." · Undo. With nothing saved: "Your goal Trip to Japan has been deleted." |
| Limit, guide | "You usually spend about €96.00 a month here." or "Nothing spent here in the last 3 months." |
| Limit saved | "The limit for Fun is €90.00 a month." · "Fun has no limit now." · Undo |
| Limit, in the table | "€122.00 left" · "€12.00 over" · "Nothing left" |
| Move from another category | "This changes the limits for this month only." · "Shopping has €60.00 to give." · "Moved €20.00 from Shopping to Eating out." · Undo |
| No limit has room (EC-36) | "No other limit has money left this month. You can raise this limit, or leave it as it is." Buttons: "Raise the limit" · "Leave it" |
| Payments in the next 3 days, on Home | "Electricity, €62.00, is due on 22 March." · "Electricity, €62.00, is due today." · "2 payments in the next 3 days, €122.00 in total." |
| Fixed cost or income, fields | "What is it?" or "Who pays you?" · "Amount each month" · "Currency" · "Paid on day" or "Arrives on day" · "From when?" |
| Fixed cost or income, already paid | "Rent is already paid this month, so this starts in April." · "Studio Belmar already arrived this month, so this starts in April." |
| Fixed cost or income, saved | "Gym is part of your plan now." · "Electricity stops counting from March." · Undo |
| Fixed cost or income, in the list | "€62.00 · Day 22 of each month" · "From April. Now €62.00" · "Until the end of March" |
| Add an expense by hand | "How did you pay?" with "Cash", "Card" and "Bank transfer". The account can be "Another account" |
| Connect an account | "This is a demo. No real bank is involved." · "There is nothing to sign in to, and nothing to type." · "Read only. Afterall can never move your money." · "Afterall would see the account's name, its expenses and its income." Button: "Connect (demo)" |
| Account connected | "Halvenor is connected. New expenses will appear here." |
| Disconnect an account | "Disconnect Ostrel Bank?" with "Keep the 859 everyday expenses that came from it?" and "Income, fixed costs, installments and anything you added by hand stay either way." Buttons: "Stay connected" · "Disconnect, keep expenses" · "Disconnect, remove expenses" |
| Account disconnected | "Ostrel Bank is disconnected." and, when they are kept, "Its past expenses are still here." · Undo |
| Demo controls, when the bank is disconnected | "Connect Ostrel Bank again to simulate its next purchase." |
| Delete a category | "Delete Groceries?" with "255 expenses need another category. Its limit goes too." · "Groceries is deleted. Its expenses are in Home." · Undo |
| Main currency | "Every total changes. What you paid stays in the currency you paid it in." · "€320.00 becomes $352.00" · "Your main currency is the US dollar." · Undo |
| What Afterall has learned | "Eating out · Chosen 8 times", or "Groceries · Chosen by you" after Edit. Buttons: "Edit" · "Remove", then "We've forgotten Loaf Theory." · Undo |
| Edit a learned shop | "Edit Loaf Theory", then "Loaf Theory goes in Groceries from now on. Also change the 8 earlier expenses from Loaf Theory?" Buttons: "Change them" · "Only new ones" · Undo |
| The demo is opened in another month | "It's a new month, so the demo starts again." |
| Notifications | "These are messages inside the app. Nothing is sent to your phone or email." |
| Welcome page, after "Log out" | "This is a demo with invented data. There's no sign-up and no password." Button: "Continue as Alex (demo)", or "Continue (demo)" without a name. Below it: "Your changes are still in this browser." |
| The shared link, and search results | Title: "Afterall: what's left, after all." Description: "See what you can still spend this month, after fixed costs, installments, savings and spending. A demo with invented data." |
| About this demo | "Afterall is a demo with invented data. The people, banks, shops and amounts aren't real, and nothing you type leaves this browser." |
| Personal info | "Saved only in this browser. Both are optional." · "Use an address like alex@example.com." · "No name yet" · "No email yet" · "Your info is saved." |
| FAQ, no result | "No question with these words. Try another word, or ask the assistant." |
| AI Agent help | "This is a simulated assistant. It finds its answers in our list of questions and in your own numbers. Nothing you write leaves this browser." |
| The assistant doesn't know | "I don't have an answer for that. These are the closest questions I know." |
| The assistant is asked for advice | "That's your choice to make. I can't say if something is worth buying, but Try a purchase shows what each month would have left." · "I can't say what to invest in, or advise on loans and taxes. I can show you how to have more money left for it." |
| The assistant shows how to have more left | "Here is how to make room for it. What to invest in is your choice, and I can't advise on that." (only when the money is for investing) · "In a usual month you have about €233.00 left." · "Here is where you could spend less, from your last 3 months. Choose what suits you." |
| The assistant, for each category | "Eating out: from about €296.00 to €240.00 a month, your own limit. €56.00 less." · "Shopping: from about €90.00 to €75.00 a month. €15.00 less." · "All of these together: €191.00 more left each month, or €2,292.00 in a year. One or two is a good start." |
| The assistant, other ways | "Smaller fixed costs: Cloud storage (€2.00) and Music subscription (€10.00). Stop what you don't use, or ask for a cheaper plan." · "Winter coat: the last payment is in March. After that you have €60.00 more a month." · "Set the money aside first: add a goal called Investments. Then it counts before you start spending." |
| The assistant, about their own numbers | "In February you spent €1,347.65 on everyday things. A usual month is about €1,380.00." · "A common guide is 20% of your income. For you, that's €640.00 a month." · "Rent takes about 30% of yours." |

**How the assistant chooses the amounts** (in `src/logic/advice.ts`): the average of the last 3 full months, rounded down to whole euros or dollars. When the person's own limit is lower, it aims for the limit. Otherwise it takes 20% off eating out, shopping, fun and rides, and 10% off groceries, home and any new category. It never suggests spending less on health. The other wording of the assistant is in `src/content/messages.ts`.

The questions and answers of the FAQ are in `src/content/questions.ts`.

### Added in Phase 8

| Where | Wording |
|---|---|
| Day and time of a purchase | In Spending: "14:20 · Lunch with Sam". In the detail: "Thursday 18 March at 14:20" |
| New expense and Edit expense, field | "Time (optional)" |
| A time later today | "Choose a time that has already passed." |
| A time that is only half typed | "Finish the time, or leave it empty." |

---

## 16. Accessibility

Target: **WCAG 2.2, level AA**, plus these stricter rules for a 20 to 70 audience.

- Text is 16px or larger, sized in `rem`, and follows the browser's own text size. On iPhone that is Safari's text size control, because Safari doesn't apply the system text size to websites.
- Works at 200% text and at 320px width, without sideways scrolling.
- Tap targets are at least 48 × 48px (WCAG asks for 24).
- Nothing depends on color, swiping, long-pressing, dragging or shaking alone. Each has a visible button.
- Focus is always visible: a 3px outline with a 2px gap, never hidden behind the bottom bar.
- Sheets and dialogs hold focus, close with Escape, and return focus to where it was.
- The page order for headings, landmarks and focus matches what is seen.
- Amounts are read naturally: "12 euros and 80 cents over on Eating out".
- With amounts hidden, screen readers say "amount hidden".
- New messages are announced politely, and never interrupt.
- Charts and visual levels have the same information in text beside them.
- Form fields have visible labels. Placeholders are only examples.
- Zoom is never blocked.
- Plain English: short sentences, everyday words, no idioms in instructions.
- Reduced motion and increased contrast settings are respected.

**Test with:** keyboard only, VoiceOver on iPhone, 200% text, 320px width, automated axe checks, and greyscale.

---

## 17. Technical setup

| Part | Choice |
|---|---|
| App | React, TypeScript (strict), Vite |
| Routes | React Router |
| Styles | Plain CSS with custom properties, one file of tokens |
| Data | React context and reducer, saved in the browser's local storage |
| Fonts | Installed through `@fontsource` and served from the project, latin subset only |
| Icons | `lucide-react` |
| Tests | Vitest for calculations, Playwright with axe for screens |
| Hosting | Vercel, static site, no server and no secrets |

Use the current stable versions, and pin them in the lock file. Do not add other libraries without asking.

```
afterall/
  SDD.md  CLAUDE.md  BUILDLOG.md  TIMELOG.csv  README.md
  reference/        SalviaCase.tsx, KoreanCase.tsx
  scripts/          time.mjs
  framer/           AfterallCase.tsx (Phase 9)
  screenshots/
  src/
    config/         brand.ts, demo.ts
    content/        messages.ts, questions.ts (the FAQ)
    logic/          types, dates, names, money, budget, installments, goals, tryPurchase, suggestions, bank, categories, plans, accounts, assistant, advice, and their tests
    data/           sample data, simulated purchases and the banks to connect
    state/          store, storage, undo
    design/         tokens.css, base.css
    components/
    screens/
```

**Storage**

- One key, `afterall:v1`, with a version number.
- Wrap every read and write in `try/catch`. If storage is blocked, keep the data in memory and show ER-06 once.
- Browsers often block or separate storage inside embedded pages, so test the app inside a frame.

**Main data types**

```ts
type Currency = "EUR" | "USD"
type Money = { cents: number; currency: Currency }

type Expense = {
  id: string
  merchant: string
  merchantAlias?: string
  paid: Money
  rate: number            // dollars for 1 euro on that day × 10,000, whole number: 11000 is $1.10
  date: string            // 2027-03-18
  time?: string           // 14:20, only for purchases and only when it is known
  accountId: string
  source: "bank" | "manual"
  method?: "card" | "cash" | "transfer"   // how it was paid, only when added by hand
  status: "pending" | "settled"
  kind: "everyday" | "fixed" | "installment" | "refund" | "transfer" | "income" | "withdrawal"
  categoryId: string | null
  suggestion?: { categoryId: string; level: "sure" | "likely"; reason: string }
  checked: boolean
  inBudget: boolean
  note?: string
  splits?: { categoryId: string; cents: number }[]   // in the currency paid; the last part takes the rounding
  linkedTo?: string       // installment, fixed cost, income or refunded expense
  forMonth?: string       // 2027-03: the month a late or early payment was due
}

type Installment = {
  id: string; name: string; total: Money; payments: number
  firstDate: string; paid: number; state: "active" | "planned" | "done"
  each?: Money            // the real monthly payment, when the shop charges extra
  refunded?: Money        // taken off the last payments first
}

type FixedCost = { id: string; name: string; merchant?: string; amount: Money; day: number; from: string; until?: string }   // months, 2027-03
type Goal = { id: string; name: string; target: Money; saved: Money; monthly: Money; date?: string; short?: string; from?: string; kept?: boolean }   // kept: reached, and the money stays; short: "Japan"; from: 2027-06, the month saving starts
type GoalDeposit = { goalId: string; month: string; amount: Money }   // already included in saved
type Cap = { categoryId: string; amount: Money; from: string; until?: string }   // a limit; months, so past limits are kept
type CapMove = { month: string; from: string; to: string; amount: Money }
type Category = { id: string; name: string; icon: string }
type LearnedRule = { merchant: string; categoryId: string; times: number; byHand?: boolean }   // byHand: edited in Settings
type GoalRelease = { month: string; amount: Money }   // saved earlier for a goal deleted in this month
type Income = { id: string; name: string; amount: Money; day: number; from: string; until?: string; leftOut?: string[] }
type Account = {
  id: string; name: string; ending?: string; currency: Currency; type: "current" | "cash"
  status: "connected" | "offline" | "expired" | "disconnected"; updatedAt: string
}
type Profile = { name: string; email: string }
type Notifications = { toCheck: boolean; limits: boolean; goals: boolean; payments: boolean }
type Undo = { id: string; label: string; before: Partial<AppData> }   // AppData holds all of the above
```

Income that arrives is an expense of kind `income`, linked to the planned income. `Undo` is built in Phase 3.

**Speed:** first load under 200 KB of compressed code, main number visible in under 2 seconds on a normal 4G phone, no layout jumps.

---

## 18. Build phases and prompts

Paste one prompt per session. Test the result, then write "approved" or list what to change.

### Phase 0: Setup and plan

> Read SDD.md fully, once. Create the project (section 17), CLAUDE.md with the rules from section 2, BUILDLOG.md, and the time log from section 19. Start the time log before anything else. Then list anything in the SDD that is unclear, contradictory or risky, and wait for my answers. Don't build screens yet.

**Approve when:** the project runs, the time log works, and the open questions are answered.

### Phase 1: Numbers and data

> Phase 1. Read SDD sections 8, 9, 10 and 14. Build the calculations, category suggestions and sample data, with tests and no screens. Every figure in section 10 must come out exactly. Cover every edge case marked T that is about calculations. Check every invented name first. In the plan, propose the missing data types from section 17. Show me the plan first.

**Approve when:** tests pass, and the result is €700.00 left and €50.00 a day.

### Phase 2: Three versions

> Phase 2. Read SDD sections 6, 7, 11, 12 and 16. Build Home, New expense and Coming up in all three versions at /versions, using the real calculations and identical content. Follow each version's layout, not just its colors. Take phone screenshots of all nine screens. Then stop and wait for my choice.

**Approve when:** Michelle has chosen a version and the reason is in `BUILDLOG.md`.

### Phase 3: Home and Spending

> Phase 3. My choice is version [A, B or C], with these changes: [your notes]. Save the screenshots, tag the commit "three-versions" and remove the other versions. Read SDD sections 7, 11, 13 (UC-01 to 04, 13 to 19), 14 (EC-01 to 14, 19, 31, 32, 44 to 54), 15 and 16. Build the full component set, Home, Spending and Expense detail, with all their states. Keep buttons for later phases hidden until they work.

### Phase 4: New expense

> Phase 4. Read SDD sections 7, 9, 10, 13 (UC-05 to 12), 14 (EC-20 to 30) and 15. Build arriving expenses, adding by hand, checking several, corrections that are remembered, and the Demo controls with the 8 simulated purchases.

**Approve when:** the 8 purchases give the figures and messages in section 10.

### Phase 5: Coming up

> Phase 5. Read SDD sections 7, 8, 10, 13 (UC-20 to 25), 14 (EC-12, 15, 40 to 43) and 15. Build Coming up, installment detail and Try a purchase. The three checks in section 10 must match.

### Phase 6: Budget, My account, settings and help

> Phase 6. Read SDD sections 7, 13 (UC-26 to 46), 14 (EC-33 to 39) and 15. Build goals, limits, My account, settings, categories, fixed costs, Help, the simulated bank connection and every empty state.

### Phase 7: Quality check

> Phase 7. Read SDD sections 13 to 16 and 20. Go through every use case, edge case, error and empty state by ID, in the running app. Make a table in BUILDLOG.md with ID, pass or fail, and what you fixed. Run the accessibility tests. Fix everything that fails, then show me the table and what I should test myself on my phone.

### Phase 8: Go live on Vercel

> Phase 8. Read SDD section 21. Prepare the live build and guide me through Vercel step by step. I will do the sign-in myself. After it's live, check the public address using the list in section 21.

### Phase 9: Framer component and launch material

> Phase 9. Read SDD sections 22 and 23, and both files in /reference. Build framer/AfterallCase.tsx in the same structure and style. Then collect the launch material: screenshots, the time report, and draft notes for my project page and LinkedIn post. The live address is [paste it].

---

## 19. Time log

Michelle may use these figures in interviews, so they must be real, traceable and easy to explain.

### How it works

`TIMELOG.csv` in the project folder, written by a small script:

```
node scripts/time.mjs start --phase 2 --kind build
node scripts/time.mjs stop --breaks 15 --note "Three versions built"
node scripts/time.mjs add --date 2026-12-28 --minutes 45 --phase 0 --kind idea --estimated --note "Brainstorm"
node scripts/time.mjs report
```

| Column | Meaning |
|---|---|
| `date`, `start`, `stop` | From the computer's clock, never typed from memory |
| `minutes` | Stop minus start, minus breaks |
| `phase` | 0 to 9, or `outside` |
| `kind` | `idea`, `spec`, `build`, `review`, `fix`, `deploy`, `page` |
| `estimated` | `yes` if it wasn't timed live |
| `note` | What came out of it, in a few words |

### Rules for Claude Code

1. Run `start` before the first task of a session, and `stop` before the last message.
2. Don't ask Michelle for her time or her breaks. They come from the times of the messages (rule 8).
3. When the work changes from building to Michelle's testing or to fixing, stop one entry and start the next. This shows how the time was split.
4. If a session wasn't timed, ask Michelle and mark the entry `estimated`. Commit times can help her remember, but don't use them as working time.
5. If `start` runs while another entry is open, ask when the earlier one ended.
6. Never invent, round up or delete an entry. Corrections are new lines with a note.
7. Commit the file with each phase.
8. Stop the clock whenever the work waits for Michelle, and start it again when it continues. The time between, when she tests, reads and decides, comes from the times of the messages:
   - A session starts with her first message. It ends when she asks if she can turn off the computer.
   - Then add what isn't logged yet with `add`, marked `estimated`, as `review` or the kind that fits. Never count the same minutes twice.
   - A pause of more than 10 minutes between an answer and her next message is left out, because she may be working on another project. If she says she was testing, it counts.

### The report

`report` prints, and saves in `TIMEREPORT.md`:

- Total time, and the number of days with work on the project
- Time by phase
- Time by kind: for example, how much went to the spec, building, and fixing
- Timed and estimated time, separately
- The first and last date

### Work done outside Claude Code

Michelle adds this with `add`: the brainstorm and SDD in Claude chat, choosing a version, testing on the phone, writing the page, and working in Framer.

**First entry, for Michelle to confirm in Phase 0:** idea, research and SDD in Claude chat on 28 December 2026. The chat was already under way at 17:08 Lisbon time. The exact start and end need to be filled in, and the entry marked `estimated`.

### Using it in an interview

These numbers answer "How long did it take?" honestly:

- "X hours in total over Y days, from idea to live."
- "Z% went into the spec, before any code."
- "Fixing took N hours. On Salvia, missing use cases cost me a lot of time in QA, so this time I specified them first."

Say "hours of work", not "hours of AI". The time covers Michelle's decisions and testing too. Compare it with Salvia only if Salvia's time was also measured.

---

## 20. Quality check and definition of done

The project is done when all of these are true.

**Product**
- [ ] All 46 use cases pass (UC-33 and UC-34, first use, were removed)
- [ ] All 54 edge cases pass, and those marked T have tests
- [ ] All 20 errors and 12 empty states can be seen, with the exact wording
- [ ] Every number on every screen matches the calculations
- [ ] No dead buttons, placeholder text or console errors

**Design**
- [ ] Exactly 4 font sizes and at most 2 font families in the final CSS
- [ ] Only colors from the chosen version
- [ ] At most one filled button per screen
- [ ] Checked at 320, 393, 430, 768 and 1440px

**Accessibility**
- [ ] No axe problems on any screen
- [ ] The main path works with keyboard only and with VoiceOver
- [ ] Works at 200% text

**Trust**
- [ ] No real banks, shops, people or amounts
- [ ] No field that asks for real credentials
- [ ] "Demo with invented data" is visible in the app

**Devices, tested by Michelle**
- [ ] Safari on iPhone or iPad, Chrome on Android if available, Chrome and Safari on a computer
- [ ] Private window
- [ ] Inside the Framer page

**Project**
- [ ] Time log complete and report generated
- [ ] `BUILDLOG.md` complete

---

## 21. Putting it live on Vercel

### Prepare

- `npm run build` creates the site in `dist`, with no errors.
- `vercel.json` sends every address to the app, so links like `/coming-up` work after a reload:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

- Add a title, description, icon and a 1200 × 630 sharing image that reads well when small.
- `robots.txt` lets search engines read the site.
- Leave out `/dev/components`, `/dev/situations` and `/versions`.
- Do not send `X-Frame-Options` or a `frame-ancestors` rule. Either one could stop the app from showing inside Framer. This is safe here because the demo has no accounts and no real data.
- No environment variables or secrets are needed.

### Go live

1. Put the project on GitHub as a **private** repository, because it includes the time log and `reference/`. Vercel can still publish the site.
2. In Vercel, Michelle signs in, chooses **Add New → Project** and imports the repository.
3. Framework: Vite. Build command: `npm run build`. Output folder: `dist`.
4. Deploy, then choose a short project name, such as `afterall-app`, if it's free.
5. After that, each push to the main branch updates the live site. Other branches create previews.

**Use the main production address in Framer, not a preview address.** With Vercel's Standard Protection, previews and generated deployment addresses ask visitors to sign in, while the production domain stays public. Details: https://vercel.com/docs/deployment-protection

### Check after going live

- [ ] Opens in a private window without signing in
- [ ] Reloading `/coming-up` and `/spending` works
- [ ] `?embed=1` and all four `?scenario=` links work
- [ ] Works inside a frame on another site
- [ ] The sharing image appears when the link is pasted into LinkedIn
- [ ] Lighthouse: 95 or more for accessibility, 90 or more for performance

**If a release breaks something:** in Vercel, open the last working deployment and promote it back to production.

---

## 22. Framer code component

One file, `framer/AfterallCase.tsx`, pasted whole into a new Framer code file named **AfterallCase**. It is the project page. The app itself stays on Vercel and is shown inside it.

### Follow the existing pages

`reference/SalviaCase.tsx` and `reference/KoreanCase.tsx` are the models. Match their structure, class names, spacing, buttons and behavior. Reuse their code where it fits.

- First line: `// Project page V3: Afterall. Paste this whole file into a new Framer code file named AfterallCase.`
- Only `react` and `framer` imports. All CSS inside one `css` string. No other files.
- Root class `.sv`, inner `.sv-in`, container queries on `pg`.
- The Framer notes above the component: width `any-prefer-fixed`, height `auto`, intrinsic width 1200.
- Same settings in the panel: result, body and bold fonts, pictures, home, works and playground links, black, white, accent. Add one: **App address**, with the Vercel address as its default.
- Default fonts: Anybody 800 for results, Albert Sans 400 and 600 for the rest.
- Missing pictures show the grey sheet with their name.
- Ends with "See my other projects" and one button, "All projects", as the live Salvia and Korean pages do now. The link at the top says "← All projects". The default links are `/#projects`.

### Sizes on the page

The page uses the portfolio's own six sizes. The four-size limit applies to the app only.

| | Computer | Up to 1100px | Up to 809px |
|---|---|---|---|
| `--xl` | 80px | 48px | 44px |
| `--h1` | 48px | 48px | 30px |
| `--h2` | 32px | 32px | 20px |
| `--h3` | 20px | 20px | 15px |
| `--p` | 14px | 14px | 12px |
| `--s` | 11px | 11px | 10px |

### Accent color on the portfolio

| Version chosen | Accent | Text on it |
|---|---|---|
| A: Still water | `#1D5480` | White |
| B: First light | `#0F4C5C` | White |
| C: Open page | `#FFC83D` | Black. The existing `.ac` sections use white text, so change it for this page |

**Chosen for the mix: blue `#1D5480` with white text**, the color of the buttons in the app. The table above stays as a record.

The other cards use `#2d6957` (Salvia), `#7c8cf6` (Cashline) and `#7160a4` (Korean app). C stands out most from them.

### The live app on the page

- Draw a phone as on the Korean page: 393 × 846, scaled to the space it has.
- Load `[app address]/?embed=1` in an `<iframe>` with a clear title and `loading="lazy"`.
- On the Framer canvas, show a picture instead of the app, using `RenderTarget`.
- On a computer, the app opens by itself. On a touch screen, show the picture with a **Try the app** button, so scrolling the page never gets stuck in the app.
- If it doesn't load in 8 seconds, show the picture with **Open the app ↗**.
- Beside the phone, three short suggestions: "Simulate a purchase", "Correct a category", "Try a purchase in 6 payments".

### Check in Framer

- [ ] No errors when pasted
- [ ] Looks right at 1440, 1200, 1000, 809 and 390px
- [ ] Matches the Salvia page side by side
- [ ] The app works in preview and on the published page
- [ ] Keyboard focus can enter and leave the app

### Homepage card

Prepare the text and a small playable moment for the Projects section of the homepage, in the format of `SelectedWorks.tsx`: label, title, result, result line, detail, link, accent. The portfolio redesign project ("AI Redesign portfolio V3") adds the page and the card in Framer, from `framer/HANDOFF.md`, and Michelle checks and publishes. The line "Seven projects, all playable" becomes "Eight projects, all playable".

| Field | Draft |
|---|---|
| Label | Self-directed, built with Claude, Claude Code and Vercel |
| Title | Afterall budgeting app |
| Result | 2 currencies |
| Result line | one number: what's left this month |
| Detail | A fully functional prototype. Simulate a purchase and watch what's left. |
| Link | `/playground-fintech-afterall` |

---

## 23. Project page and LinkedIn material

### Project page

Playground pages are lighter than the case studies: short paragraphs, a clear order of steps, the working product, and an honest takeaway. Follow Salvia's structure.

| Section | What goes there |
|---|---|
| Top | Label "CLAUDE · CLAUDE CODE · VERCEL", title, one-sentence intro, total time and model used, link to the app |
| Live app | The phone, with three things to try |
| Step 1: The idea | The bank sorting expenses badly, logging them by hand, and the question "what's left?" |
| Step 2: The SDD | The main rules: 4 font sizes, calm feeling, ages 20 to 70, use cases and edge cases written first |
| Step 3: Three versions | The three looks side by side, which one won, and why |
| Step 4: Building it in phases | The phases in one line each, and one real problem that was solved |
| Step 5: The final result | Screenshots with captions, and a short video |
| A choice to explain | No sign-up: "The demo opens straight away. No account, no password, and nothing you type leaves your browser." |
| Takeaways | What the edge-case list changed compared with Salvia, what the AI got wrong, what comes next |

**Be open about:** invented data, simulated bank connections, and category suggestions that use simple rules, not a real AI model.

**Never publish:** Michelle's own amounts, banks, shops or spreadsheet.

### What to log during the build

`BUILDLOG.md` gets one entry per phase:

```
## Phase 2: Three versions (date)
What was built:
Decision and why:
Alternatives that were dropped:
What the AI got wrong, and how it was fixed:
What Michelle changed:
Numbers (from tests or the time report only):
Screenshots:
```

Claude Code writes the facts. Michelle adds her own reasons, because those are the interview answers.

### Pictures and video to save

- All nine screens from Phase 2
- Final Home, New expense, Try a purchase, Coming up, Budget, one empty state and one error
- One before and after of a real fix
- Home at 200% text
- A 20 to 30 second vertical video: purchase arrives, category fixed in one tap, number changes, Try a purchase

### LinkedIn post

The goal is to bring people to the project page. Claude Code prepares notes, and Michelle writes the final post in her own voice.

- **First line, three directions:** the personal problem ("Every time I spent money, I opened a spreadsheet"), the question ("What if your budget app only told you what's left?"), or the process ("I listed 54 edge cases before writing any code").
- **Middle:** one decision, one mistake and one number from the time report.
- **End:** an invitation to try one specific thing: "Simulate a purchase and tell me if the message feels calm."
- **With it:** the short video, or the three versions as images, asking which one people would choose.
- **Link:** the portfolio project page, not the Vercel address.

---

## 24. Decisions already made

| Decision | Reason |
|---|---|
| Name: Afterall | English, easy to say, and "what's left, after all" explains the product. A quick search found no finance app with this name. That isn't a trademark check |
| Euros and dollars | More international |
| English only | Matches the portfolio |
| Goals and limits are included | Part of the original idea |
| AI is simulated | No cost, no secret key, always works in a demo |
| Three versions before the full build | The look is chosen on real screens, and only one gets built in full |
| Purchases show the time they were made | Sometimes the hour is what helps someone remember a purchase. Michelle's decision after testing in Phase 8 |
| The demo runs on the real day, with the same amounts every day | It feels like today to whoever opens it, and the figures here, the 8 purchases and the project page stay right. Michelle's decision after testing Phase 7. It replaces the fixed date, which stays for the tests |
| The project page follows the live portfolio: the card in the Projects section, "Eight projects, all playable", one "All projects" button, and blue `#1D5480` | The portfolio changed after this file was written. Michelle's decision before building Phase 9 |
| The portfolio redesign project adds the page and the card in Framer, not this one | Branches aren't in the Framer plan, and the redesign is changing the same homepage file. Two projects editing it could erase each other's work. Michelle's decision |
| No dark theme yet | It would double the color checks. Good for a second version |
| Real time log | Honest figures for the page and interviews |
| No Notion | Michelle's choice for this project |
| Private repository | The time log, build log and `reference/` stay with the project |
| Next payment on Home is the earliest unpaid one | Electricity on 22 March comes before the coat on 25 March |
| Expenses count on arrival | Home and the calculations never disagree |
| No carry-over between months | One clear number, easy to explain |
| `month-start` is the 1st of this month | The only scenario with its own date |
| Large purchase: €100.00 or more | Purchase 5 in the demo triggers the offer |
| Installments don't count toward limits | They are already committed money |
| Third step down for very large numbers, and a two-row bottom bar | €1,234,567.89 and the tab labels don't fit 320px at 200% text |
| Offline covers an app that is already open | Opening without internet needs extra setup |
| Six invented names replaced | They matched or sat too close to real businesses |
| Cash withdrawals count as spent until answered | The number on Home is never too high |
| Installment refunds come off the last payments | The next payments stay the same |
| Planned purchases wait until they are active | Trying something out never changes this month |
| A mix of the three versions: layout and font of C, colors of A, New expense of B | C is the easiest to read, and its bars show quickly what is spent and what is left. Michelle prefers the blue of A and the centered New expense of B |
| Notes stay plain text on the expense, with the "Edit note" button | A field that opened to read first was built on 29 December. Michelle asked for the first version back |
| "Create new category" appears in Check category, New expense and Split | The category someone needs may not be in the list yet. Michelle's decision, for Phase 4 |
| In every bar, spent is on the left and what's left is on the right | People here read from left to right. Michelle's change after testing Phase 3 |
| In every bar, yellow is spent and dark blue is what's left | Michelle's change after testing Phase 3 |
| Yellow and dark blue bars | Yellow alone is too faint on light blue. Together they reach 5.16 |
| The bottom bar is always white | Very easy to find on the blue page. Michelle's choice |
| My account is a circle with the person's initials, at the top right of Home. Settings are inside it | People know the circle from other apps, and expect their information and settings there. Michelle's decision before Phase 6. It replaces the fifth tab "Settings" |
| Goals are optional | Some people don't save for anything. Michelle's decision before Phase 6 |
| Saving for a goal can start in a later month | Someone may only be able to start in three months. Michelle's decision before Phase 6 |
| A reached goal can stay, be spent or move to another goal | The money is the person's to decide about. Michelle's decision before Phase 6 |
| No onboarding in the first version | People land on the app itself. Michelle's decision before Phase 6. UC-33, UC-34 and the "First use" jump are gone |
| Help offers FAQ or an AI assistant | People ask in different ways. The assistant is simulated, like the suggestions: no cost, no secret key, and nothing leaves the browser |
| Notifications are four switches for messages inside the app | Phone notifications are outside the first version |
| Deleting a goal gives back everything saved in it, this month | The money is available again. Michelle's decision after testing Phase 7. It replaces "only this month's amount". Past months stay as they were |
| "Previous" and "Next" while checking expenses | Nobody should have to answer the first one to see the second. Michelle's change after testing Phase 7 |
| What Afterall has learned can be edited | People must be able to correct its mistakes. Michelle's change after testing Phase 7 |
| No sign-up or login, on purpose | A visitor sees the app at once, and nobody types a real password into a demo. Michelle's decision on 31 December 2026. The project page says that it was a choice |
| "Log out" in My account, and a welcome page without a password | People expect to find it there. A first visit still opens the app itself. Michelle's decision on 31 December 2026 |
| In a new month the demo starts again | Its examples belong to one month. Changes stay within the month |
| Two more invented banks: Halvenor and Corvessa | Searched once on 30 December 2026, no match. "Tellwick" was dropped: too close to a real bank |
| When a bank can't be connected, the message says to contact the bank | There is always a next step, also when it is outside the app. Michelle's decision before Phase 6 |
| The tab is called "Budget", with "Limits" for each category | Michelle's decision after testing Phase 3. In the code the type is still called `Cap`, which nobody sees |
| Budget starts with a summary of the month | The whole budget in one place, above its goals and limits. Michelle's decision, for Phase 6 |
| Limits shows the limit, and what's left or over beside it | The two numbers someone needs to decide. Michelle's decision, for Phase 6 |
| Month and year never change each other | Any combination can be chosen, such as March of every year. Michelle's decision |
| Month and year are two lists in one line | One long list of months means scrolling through years. Michelle's decision |
| Spending opens on this month, with a total | It matches the month on Home, and answers "how much on Shopping this month?" Michelle's change after testing Phase 3 |
| "Paying in installments?" joins the sheet in Phase 5 | With "Mark as installment" and the installment screens. Michelle's decision before Phase 4 |
| "Edit categories" sits next to "Create new category", and opens the Categories screen of Settings | Someone sorting an expense won't look in Settings. Michelle's question after testing Phase 4. For Phase 6 |
| The icon the app chose for a category can be changed | The simple rules can choose a wrong one. For Phase 6 |
| "Start again" asks first, like every reset | It takes away everything someone tried |
| The 8 purchases run only in the main demo | Their figures start from €700.00 |
| The question about earlier expenses stays until it is answered or closed | 10 seconds is short for a decision |
| An expense added by hand without a category waits under "To check" | Only the amount is required, and it can still be sorted later |
| Michelle's own time in a session comes from the times of the messages, marked estimated | She moves between projects and doesn't time herself. Her decision after Phase 4 |
| Three tabs until Phase 6 | Budget has no screen yet, and a tab that leads nowhere breaks rule 6 |
