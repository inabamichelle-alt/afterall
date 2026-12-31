# Build log

One entry per phase. Claude Code writes the facts. Michelle adds her own reasons.

## Phase 0: Setup and plan (28 December 2026)

**What was built:** The project (React, TypeScript strict, Vite), `CLAUDE.md`, this file, and the time log script. No screens.

**Decision and why:**
- Fonts are not installed yet. They arrive in Phase 2, when the three versions need them.
- An entry left open can be closed with `stop --at`, which always marks it estimated. The SDD asks for the end time in that case but gave no command for it.
- Breaks are written in the note, because the CSV has no column for them and the minutes would otherwise not match start and stop.
- Minutes are rounded down, never up.

- The SDD review raised 30 points. Michelle accepted all 30 recommendations. They are written into the SDD where they apply (version 1.1), and the main ones are listed in its section 24.

**Alternatives that were dropped:**
- A public repository: the time log would stay in its history.
- Keeping the project in iCloud Drive: it can damage the Git history.

**What the AI got wrong, and how it was fixed:** The time script couldn't exist before the SDD was read, so the timer started 2 minutes late. The gap was measured by the computer's clock and added as its own line.

**What Michelle changed:** Nothing in the recommendations. (Michelle: add your own reasons here.)

**Numbers (from tests or the time report only):** Every total in SDD section 10 and every contrast ratio in section 12 was recalculated. All of them match.

**Screenshots:** none, there are no screens yet.


## Phase 1: Numbers and data (28 December 2026)

**What was built:** The calculations, category suggestions, sample data, the 8 simulated purchases and the messages they need, with tests. No screens.

**Decision and why:**
- The project moved from iCloud Drive to `~/Developer/afterall`, because iCloud can damage the Git history.
- Every bank, shop, client and doctor name was searched once. Six matched or sat too close to a real business and were replaced: Quillmere, Velloway Cinema, Pellandine Pharmacy, Tarn & Tassel, Brindlewick Homeware and Wrenlight Hall. This is one web search per name, not a trademark check.
- The missing data types and ten open rules were agreed in the Phase 1 plan and written into the SDD (version 1.2).
- A payment that arrives late or early keeps the month it was due (`forMonth`), so it never counts twice.
- A fixed cost is matched by name, up to 10 days before or after its day.
- "Your Japan goal could cover it" appears only when a goal's amount for this month is at least as large as the amount over.
- Goals can have a short name for sentences: "Japan" for "Trip to Japan".
- Eight messages were missing. Seven were added to SDD section 15, and one to section 9.

**Alternatives that were dropped:**
- One number for money moved between caps: it can't say which month it belongs to.

**What the AI got wrong, and how it was fixed:** The test for changing the main currency expected $770.00, by converting the total. The SDD says to convert and round each amount first, then add. Two amounts are exactly half a cent, so the right answer is $769.99. The code was right and the test was corrected, after a separate calculation.

**What Michelle changed:** Nothing in the plan. (Michelle: add your own reasons here.)

**Numbers (from tests or the time report only):** 84 tests pass. They cover every figure in SDD section 10 and 36 of the 38 edge cases marked T. EC-45 and EC-46 are about browser storage and come with it in Phase 3. The result is €700.00 left and €50.00 a day.

**Screenshots:** none, there are no screens yet.


## Phase 2: Three versions (28 December 2026)

**What was built:** Home, New expense and Coming up in versions A, B and C at `/versions`, working, with the real calculations. They sit side by side on a computer and swipe on a phone. A switch shows six states: as today, loading, nothing yet, something fails, over budget and long content.

**Decision and why:**
- One set of screens, three style files. The words and data can't drift apart, and a test compares them in every state.
- An expense saved in one version changes all three.
- Buttons for later phases stay visible, so the layouts can be judged whole. They say "This part comes later. It isn't in the preview." Approved in the Phase 2 plan.
- Add expense opens a filled-in sample purchase. Typing one by hand comes in Phase 4.
- The three other categories offered are the ones used most often.
- On Coming up, the main button sits under the main number, not at the end, so it is seen without scrolling.
- The month pictures show different figures: A's falling line is what is already committed, C's bars are what is left. Both amounts are written in all three versions.
- The accent-colored dots, sun and bars are decoration. The same information is always in words.

**Alternatives that were dropped:**
- Hiding the later buttons: Coming up would lose its main button and the bottom bar would have two items.

**What the AI got wrong, and how it was fixed:**
- In version A, the water covered the main number and the sun covered Settings when a lot was left. The automatic checks passed. It was found by looking at the screens. The words now sit above the water, and a new check looks for anything covering them.
- At 320px with 200% text, B's circle, C's bottom bar and C's sheet were too wide. Fixed.
- Messages with Undo would have overlapped the bottom bar at very large text. They now sit on top of it, however tall it gets.

**What Michelle changed:** Nothing in the layouts. She chose version C, Open page. Her reasons, in her words: "It's cleaner, easier to read and scan fast with the eyes. The bars show clearly how much has been spent and how much is still left to be used (on the home page); same with the other pages: the bars communicate the idea much clearer; the numbers are easy to read, regarding accessibility. The colors are plain and it feels clean and easy."

She added: "The bars communicate the idea way faster because you can see how much you spent and how much you have left. The fonts are better because they are easier to read, and the colors are simple and clean; I thought it was better in terms of accessibility because of the fonts and the color palettes; in terms of usability, I thought it was better with the bars (homepage, for example)."

**Numbers (from tests or the time report only):** 90 calculation tests and 29 screen runs pass. The screen runs cover every version, screen and state with axe, at 393px, at 320px, and at 320px with 200% text. Not tested yet: VoiceOver, a real phone, greyscale.

**Screenshots:** `screenshots/phase-2/`: the nine phone screens (`a-home.png` to `c-coming-up.png`), Home and Coming up in full (`-full`), and the three versions side by side (`compare-`).


## Phase 3: Home and Spending (29 December 2026)

**What was built:** The chosen look, the full component set, Home, Spending and Expense detail with all their states, saved data and Undo. Coming up is there for reading. `/versions`, the three style files and two of the three font families are gone.

**Decision and why:**
- Michelle mixed the versions: layout and font of C, colors of A, and the centered New expense of B.
- The bars have two parts, yellow for what's left and dark blue for what's spent or committed. Yellow alone reaches 1.29 against the light blue page, and orange 1.69. Yellow next to dark blue reaches 5.16, and orange 3.94.
- The page is `#E1ECF4`, the stronger of version A's two blues. The bottom bar is always white, with a thin line above it.
- The tag `three-versions` stays on the Phase 2 commit, where all three versions still work.
- Buttons for later phases are hidden: Add expense, Settings, Plan, Try a purchase and Mark as installment. The bottom bar has three tabs for now.
- New expense is restyled on `/dev/components`, and joins the app in Phase 4.
- "3 expenses to check" opens Spending with that filter on, until Phase 4 adds checking one at a time.
- Spending lists fixed costs and installments too, so the days of March add up to what Home counts. Transfers and expenses left out of the budget stay in the list but not in the totals.
- An open sheet is a step in the browser's history, so the Back button closes the sheet.
- `/dev/components` and `/dev/situations` show every component and state. Neither is in the live build.

**Alternatives that were dropped:**
- Yellow bars on a pale track: the end of the bar was too hard to see on blue.
- Hiding Coming up until Phase 5: it already works for reading.

**What the AI got wrong, and how it was fixed:**
- A double tap on Save or Close went back two pages. Now it goes back once.
- Search and filters waited for the address to change, so a tap on a filter was undone for a moment. The fields now answer at once.
- The buttons of "Leave without saving?" could stop working when the question came twice in a row. Found in the development version, after the tests had passed.
- In the first screenshots, notices were squeezed beside their button, long notes were aligned to the right, and one sheet said "Category" twice. Found by looking, not by the tests.

**What Michelle changed:** The mix of the three versions, the white bottom bar, and the yellow for the current tab. In her words: "it's important that the bars show a very clear picture of the situation".

**Numbers (from tests or the time report only):** 155 calculation and storage tests, and 119 screen tests pass (including those added after Michelle's testing). The screen tests cover 4 screens in 15 states and 22 other views, with axe, at 393px, at 320px, and at 320px with 200% text. The live code is 128 KB compressed (the limit is 200 KB). Not tested yet: VoiceOver, a real phone, Safari, greyscale, and the app inside a frame (EC-53).

**Screenshots:** `screenshots/phase-3/`. `home.png`, `spending.png`, `expense.png` and `coming-up.png` are the main ones, `-full` shows the whole page.

**Feedback from Michelle's testing (29 December 2026, passed on from a side chat):**
- The Home bar, in her words: "the bar isn't clear without reading the text; the amount left over should be on the right side of the bar, since in Western countries we tend to read things from left to right; so the left side of the bar would be what has already been spent and the right side would be what's left".
- What it means: swap the two parts. Dark blue (spent) goes on the left, and yellow (left) on the right. Built the same day.
- The month bars on Coming up are swapped too, and their key reads "Committed · Left". Michelle's choice.
- Then the colors, in her words: "Let's change the colors: yellow for what has already been spent and blue for what's left". Built the same day, on Home and Coming up. The sides stay. Asked again if the bar is clear without the text: "Yes, it's clear".
- Passed in her test: she finds what's left in under 2 seconds, and amounts stay hidden after a reload.
- Notes, in her words: "Once the user taps a note, the note field should show what the user wrote, with the option to open the note, or edit the note. Once the note is open, the user should have the option to edit, save or close the note". Built the same day as a white field that opened to read, with "Edit" and "Close". Michelle then asked to "put it back to the way it was before the change", so it was taken out again.
- Check category, in her words: "the user needs to have an option: "create new category" and a button "looks right"; if the user clicked on "create new category", the user should have a text field to type the name of the new category, a button "save new category" and a "cancel" button, with the option to close the modal with the "x" icon on the top right corner. If the user created a new category, it should appear inside a chip like the others and the app should choose an icon to put along with the name of the category". Not built yet. In the SDD this is UC-12, planned for Phase 4, which also says the new category is selected straight away. The messages for an empty name and a name that already exists are there too (ER-13 and ER-14).
- "Create new category" will also appear in New expense and in Split. Her answer, passed on from the side chat: "Yes, it should appear in both because the user might have to split into a category that is not listed there". For Phase 4.
- Account area, in her words: "Where's the account? I don't see the option My Account anywhere. It should be part of the bottom nav bar so the user can access their own information at any time". Not built yet. The closest thing in the SDD is Settings, planned for Phase 6 and opened from the top right of Home.
- Decided for Phase 6: the tab sits only in the bottom bar, so Home gets no settings button. Her answer, passed on from the side chat: "It should be Account or Settings, because that is what users are used to. Placed only in the bottom nav. If after Plan is implemented in Phase 6 the space is too crowded, we can brainstorm and iterate." She then chose "Settings". "Account" already means a bank account or Cash in the filters.
- Also passed: edit an expense added by hand, delete it and undo ("It worked"). The first instruction said "Account" and meant the filter on Spending, which wasn't clear.
- For Phase 6, passed on from the side chat: "Plan" becomes "Budget" and "Caps" becomes "Limits". In her words: "under Limits, in Groceries, for example, we should have the limit (the cap) of spending, meaning the most the person can spend on that category per month, and what's left (or what's over) as another column to the right of the limits column".
- Also for Phase 6: a summary of the month at the top of the Budget screen, from income to what's left. Michelle was shown it with the figures for March and said "Yes". It says "Goals" and "Spent so far", and "How we got this" on Home now uses the same two labels instead of "Set aside for goals" and "Everyday spending so far". In her words: "Use this in both cases".
- Spending, in her words, passed on from the side chat: "I think we should have the total spent in that category next to the number of expenses. For instance, I chose Shopping, and it shows me 3 expenses written: it should be something more like "3 expenses; Total = $140.00". Also, we should have a filter for year and month too. The way it is now, it shows expenses in that category from other months too. What if the user only wants to know about that specific month, and not all months? We need to fix the filters". Not built yet.
- Built the same day, after she chose to: it opens on this month. "2 expenses in March · €140.00 in total" appears with any search or filter. The 3 Shopping expenses she saw were 2 from March (€140.00) and 1 from February (€31.50). Found on the way: the day totals added a whole split expense, also when only one of its categories was chosen. Now they add only that part.
- Month and year were first one list. Then two, in her words: "if we put only one list "March 2026" and I want to see expenses from June 2018, I will have to scroll forever and that is very frustrating for the user. You can use a filter that takes only one line and that you change the year and the month in that one line". Built as two ordinary lists side by side, instead of the two scrolling columns she described: they work with a keyboard and a screen reader. The demo data had only 2027, so Michelle chose to add some older ones: 10 invented expenses from 2025 and 2026. Home, the averages and the suggestions stay the same. The first try broke demo purchase 4, which counts earlier expenses at Paper Lantern Books. A test caught it, and that expense moved to another shop. Data saved in the browser before this gets the 10 expenses too, and keeps its changes.
- "All months" means the chosen year, not all time. In her words: "if the user wants to know how much they spent in shopping in all months of 2025, we can add an option to the month scroll "all months". This way the user would only select the year 2025 and select the option "all months"". So "All years" left the year list again, and the result line names the period: "3 expenses in 2027 · €171.50 in total".
- Confirmed by her ("Yes, keep it"): a search follows the chosen period, and offers to search everything when only another period has a match. "3 expenses to check" on Home opens every year, so an older one isn't missed.
- Then "All years" came back as a choice, in her words: "I don't see an option in the filter for "search all years"; there should be one in the year filter". The button is now called "Search all dates", also her choice. The button and "expenses to check" set both lists to "All".
- Year and month stay independent. The first version changed the month when "All years" was chosen. In her words: "NO, it should allow the user to choose the month even if the user chooses all years". Now March with "All years" shows March of every year, and all 12 months are always in the list.
- The demo now has expenses for every month since January 2018, 1,008 in all. In her words: "Yes, invent expenses for each month of the year from 2018 up to 2027". Nothing is added after the demo's today, 18 March 2027. Home, "usual spending", the suggestions and the order of the categories stay the same, and tests check that.
  - An opened expense showed no year, such as "Saturday 9 June". Older ones now say "Saturday 9 June 2018".
  - Measured in Chrome slowed down 4 times: about 0.2 seconds to show all 1,116 rows, and under 0.1 seconds for each letter typed in Search. The saved data is about 290 KB. Not measured on a real phone.
  - Data saved in the browser before this gets the new expenses, and keeps its changes and its Undo.


## Phase 4: New expense (30 December 2026)

**What was built:** Expenses that arrive, adding by hand, checking several one at a time, corrections that are remembered, "Create new category", and the Demo controls with the 8 purchases, four scenarios, reset and `?embed=1`.

**Decision and why:**
- Michelle approved the plan with "Paying in installments?" left for Phase 5, together with "Mark as installment".
- "Move from another category" and the "First use" jump stay hidden until Phase 6, when their screens exist.
- The number on Home keeps its old value while the sheet of a new expense is open, and moves when it closes (SDD section 8).
- An expense that arrives is also added to the older Undo. Otherwise, undoing an earlier change would have taken the new expense away.
- The app chooses the icon of a new category from words in its name, with a tag when nothing matches. No AI calls.
- A new category stays when the expense it was made for is undone.
- "Create new category" and "Change name" open as a small sheet over the one that is open. What was typed underneath stays.
- An expense by hand without a shop is never remembered. Before this, "Added by hand" would have been learned as if it were a shop.
- In a frame, the app keeps its own history, so the Back button belongs to the page around it.
- From 1,152px wide, the Demo panel sits beside the app. Below that, it is a slim dark bar above the app.

**What the AI got wrong, and how it was fixed:**
- While checking several, the message about the last expense covered "Leave it for later" of the next one. On that page the message now has its own space. Found by a test.
- The "Jump to" buttons wrapped inside themselves, "Add expense" fell below its heading, and "Simulate a purchase" broke over two lines on a computer. Found by looking, not by the tests.

**Feedback from Michelle's testing (30 December 2026):**
- Categories, in her words: "where does the user go if they want to delete or edit a category?" The SDD had it only in Settings. Decided for Phase 6: an "Edit categories" link next to "Create new category" opens the same screen, and the icon can be changed there. Not built yet.
- Approved the same day.

**Numbers (from tests or the time report only):** 165 calculation and storage tests, and 177 screen tests pass. The 8 purchases give every figure and message of section 10 on screen, and €562.20 without number 7. The live code is 139 KB compressed (the limit is 200 KB). Not tested yet: VoiceOver, a real phone, Safari and greyscale.

**Screenshots:** `screenshots/phase-4/`. `new-expense.png`, `gifts-question.png`, `review.png`, `demo.png` and `computer.png` are the main ones.

## Phase 5: Coming up (30 December 2026)

**What was built:** Coming up with tappable installments and planned purchases, the installment detail with "Pay off early", Try a purchase with "Save as planned", "Paying in installments?" while sorting, "Mark as installment" on an expense, bank payments matched to their installment, refunds on installments, and future expenses added to Coming up. All of it has Undo.

**Decision and why:**
- Michelle approved four additions to the SDD with the plan: an optional name in Try a purchase, a planned purchase becomes active when the month of its first payment starts, a future expense becomes a single payment in Coming up, and "Pay off early" only records what was paid to the shop.
- "Back to one payment" was added, although the SDD doesn't name it. Without it, a purchase marked as an installment by mistake could only be corrected with Undo.
- Try a purchase doesn't ask "Leave without saving?". Trying is the point, and nothing is lost.
- "Add to Coming up" is offered for a new expense only. Editing keeps "Choose today or an earlier date."
- Only an expense from this month can become an installment. An older one would look late at once.
- A bank payment with the same name, currency and amount is matched without asking. A refund on an installment is asked about, and counts as money back until it is answered.

**What the AI got wrong, and how it was fixed:**
- Removing a planned purchase could briefly show "We can't find that page." before Coming up opened. The page now stays until the next one is there.
- Try a purchase still said "Enter a price and the number of payments" when both were typed and only the monthly payment was wrong.
- A paid off installment said "€0.00 still to pay" and "Nothing left to pay." under it, and a planned one said "Paid so far €0.00". Both repeated lines are gone. Found by looking.
- In "Mark as installment", the first field touched the line above it. Found by looking.
- One screen test failed once, for sideways scrolling at 320px with double text size, and did not fail again in 176 repeated runs. The likely cause is the main number, which gets smaller just after the text grows. The test now looks again after 0.3 seconds and fails only if the problem is still there.

**Feedback from Michelle:** Approved the same day, without changes.

**Numbers (from tests or the time report only):** 197 calculation and storage tests, and 245 screen tests pass. The three checks of section 10 match on screen: €1,513.00 fits, €1,313.00 is close, €1,163.00 is €217.00 short. The live code is 145 KB compressed (the limit is 200 KB). Not tested yet: VoiceOver, a real phone, Safari and greyscale.

**Screenshots:** `screenshots/phase-5/`. `coming-up-planned.png`, `installment.png`, `pay-off-early.png`, `try-bike-fits.png` and `try-course-short.png` are the main ones.

---

## Phase 6: Budget, My account, Settings and Help (30 December 2026)

**What was built:** Budget with the month's sums, goals and limits. My account behind the circle with initials on Home. Settings with main currency, accounts, income, fixed costs, categories, what Afterall has learned and notifications. Help with an FAQ of 65 questions and a simulated assistant. The simulated bank connection, "How did you pay?" for expenses added by hand, "Move from another category", and a button in every empty state that needs one. Every change has Undo, except the switches and the reset.

**Feedback from Michelle, before building:**
- Settings is not a tab. It opens from My account, the circle with initials next to the eye on Home.
- Goals and limits are added in sheets. Goals are optional, their name is free text, and saving can start in any month.
- A reached goal can stay, be marked as spent, or move to another goal.
- When a bank can't be connected, the message tells people to contact their bank, and there is always a way on.
- No onboarding in the first version. UC-33, UC-34 and the "First use" jump are gone.
- Help has two ways in: the FAQ and "AI Agent help".

**Feedback from Michelle, after trying it:**
- The FAQ row in My account was removed. Help already leads to it.
- The assistant refused "How can I optimize my budget so I have more money left for investments?", because it stopped at the word "investments". The question is about the budget. It now gives options with amounts: how much less in each category, smaller fixed costs, installments that end, and the total. It still doesn't say what to invest in.
- More common questions were added, from what people ask about budgeting online: where to cut, how much to save, emergencies, the 50/30/20 rule, impulse buying, yearly costs, debt, and bills that can't be paid.
- Approved the same day, after these two changes.

**Decision and why:**
- The assistant is simulated. It compares words with the FAQ and reads a few answers from the person's own numbers. There is no cost, no secret key, and nothing leaves the browser. The screen says so.
- It never says whether to buy something. It points to Try a purchase. It gives no advice about investing, loans or taxes.
- A fixed cost or income that was already paid this month can only change from next month, so the past stays true.
- Disconnecting a bank asks whether to keep its everyday expenses. Income, fixed costs and installments stay either way, or the month would no longer add up.
- After changing the main currency, €700.00 becomes $769.99 and not $770.00. Each expense converts and rounds on its own, as section 10 says.

**What the AI got wrong, and how it was fixed:**
- While checking several expenses, the second tap of a double tap opened "Edit categories" on the next expense. Every tap in the first 0.4 seconds is now ignored there. An earlier test found it.
- Two forms on top of each other both tried to guard the Back button, and only one can. The form underneath now asks.
- After a category was deleted in a sheet over another one, the keyboard focus went to the page behind both sheets. It now goes to the sheet that is still open.
- The assistant answered "my bank won't connect" with how to connect a bank. It ignored "won't". Such words now count.
- The first FAQ named buttons that don't exist, such as "Leave out of budget". Every answer was compared with the real buttons.
- About 60 questions were asked the way people write them. Several got the wrong answer, such as "how do I delete a goal", which explained how to disconnect a bank. The most important ones are tests now.
- After a long answer, the chat jumped to its end, so the start was out of sight. It now stops at the question.
- A new style turned the person's own question in the chat white on white. The accessibility check only calls that "unsure", so it passed. Found by looking. Every screen is now checked for it.
- In "Add a goal", the month was cut off and two fields sat at different heights. Found by looking.

**Numbers (from tests or the time report only):** 264 calculation and storage tests, and 453 screen tests pass. The live code is 176 KB compressed (the limit is 200 KB). Not tested yet: VoiceOver, a real phone, Safari and greyscale.

**Screenshots:** `screenshots/phase-6/`. `budget-full.png`, `goal-reached.png`, `limit-move.png`, `settings-full.png`, `faq.png`, `assistant.png` and `assistant-more-left.png` are the main ones.

## Phase 7: Quality check (30 December 2026)

**What was checked:** every use case, edge case, error and empty state by its ID, in the running app, in Chrome and in the engine of Safari. Also accessibility, five screen widths, the four font sizes, the approved colors, dead buttons and console errors.

**Result:** 132 of 132 IDs pass (UC-48 was added on 31 December). 122 passed the first time. 10 failed and were fixed: 9 were found by the checks, and 1 by Michelle on their phone (UC-30).

**Use cases (46)**

| ID | What | Result | What was fixed |
|---|---|---|---|
| UC-01 | See what's left this month | Pass | |
| UC-02 | Understand the number | Pass | |
| UC-03 | Hide amounts in public | Pass | |
| UC-04 | Refresh | Pass | |
| UC-05 | Confirm a suggested category | Pass | |
| UC-06 | Correct a wrong category | Pass | |
| UC-07 | Sort an expense with no suggestion | Pass | |
| UC-08 | Add a note | Pass | |
| UC-09 | Add an expense by hand, also without a connected bank | Failed, passes now | In Safari, the second tap of a double tap on Save opened the screen behind the sheet. See EC-47 |
| UC-10 | Add an expense in the other currency | Pass | |
| UC-11 | Check several expenses in a row | Pass | Changed after Michelle's test: "Previous" and "Next" |
| UC-12 | Create a category while sorting, in Check category, New expense or Split | Pass | |
| UC-13 | Find an expense | Pass | |
| UC-14 | Filter by month, year, category, account or "To check" | Pass | |
| UC-15 | Split one expense into categories | Pass | |
| UC-16 | Edit an expense added by hand | Pass | |
| UC-17 | Leave an expense out of the budget | Pass | |
| UC-18 | Delete an expense added by hand | Pass | |
| UC-19 | Undo | Pass | |
| UC-20 | See what is already committed | Pass | |
| UC-21 | See when an installment ends | Pass | |
| UC-22 | Turn an expense into an installment | Pass | |
| UC-23 | Try a purchase before buying | Pass | |
| UC-24 | Save or drop a tried purchase | Pass | |
| UC-25 | Pay off an installment early | Pass | |
| UC-26 | Set a limit | Pass | |
| UC-27 | Go over a limit | Pass | |
| UC-28 | Move money between limits | Pass | |
| UC-29 | Create a goal | Pass | |
| UC-30 | Follow a goal | Failed, passes now | On Michelle's iPhone, a tap on Trip to Japan opened Rides. See below |
| UC-31 | Reach a goal | Pass | |
| UC-32 | Change or delete a goal or limit | Pass | Changed after Michelle's test: everything saved comes back |
| UC-35 | Connect or disconnect an account | Pass | |
| UC-36 | Edit, add or remove a fixed cost | Pass | |
| UC-37 | Manage categories | Failed, passes now | In Safari, after deleting a category while sorting an expense, the focus was on no title. The "Categories" title now has it |
| UC-38 | Change the main currency | Pass | |
| UC-39 | See, correct and remove what the app has learned | Pass | Changed after Michelle's test: "Edit" |
| UC-40 | Reset the demo | Pass | |
| UC-41 | Use the app without goals | Pass | |
| UC-42 | Open My account | Pass | |
| UC-43 | Find an answer in the FAQ | Pass | |
| UC-44 | Ask the assistant | Pass | |
| UC-45 | Choose notifications | Pass | |
| UC-46 | Change personal info | Pass | |
| UC-48 | Log out, and come back | Failed, passes now | Added after the approval. A very long name ran out of the button |
| UC-47 | Ask how to have more money left | Pass | |

**Edge cases (54)**

| ID | What | Result | What was fixed |
|---|---|---|---|
| EC-01 | Left is exactly €0.00 | Pass | |
| EC-02 | Left is below zero | Pass | |
| EC-03 | Last day of the month | Pass | |
| EC-04 | First day of the month | Pass | |
| EC-05 | Expected income hasn't arrived | Pass | |
| EC-06 | Expected income is late (3 days or more) | Pass | |
| EC-07 | More income than planned | Pass | |
| EC-08 | No income entered | Pass | |
| EC-09 | Plans are higher than income | Pass | |
| EC-10 | Refund, whole or partial | Pass | |
| EC-11 | Refund larger than spending in a category | Failed, passes now | The limit page said "Spent €0.00". It now says "€20.00 back" |
| EC-12 | Uneven split into payments | Pass | |
| EC-13 | Very large amount (€1,234,567.89) | Pass | |
| EC-14 | Very small amount (€0.01) | Pass | |
| EC-15 | February, 30-day months, leap years | Failed, passes now | The dates were right. The message at the bottom covered the button that shows later months, and the page could not scroll past it. Now it can, on every screen |
| EC-16 | Expense in the other currency | Pass | |
| EC-17 | Rate not available | Failed, passes now | Was never built. The message is now on the main screens and in Add expense, and goes away with the next update |
| EC-18 | Main currency changes mid-month | Pass | |
| EC-19 | Rounding differences | Pass | |
| EC-20 | Pending payment settles at a different amount | Pass | |
| EC-21 | Pending payment disappears | Pass | |
| EC-22 | Possible duplicate: same shop, amount and day | Pass | |
| EC-23 | Added by hand, then arrives from the bank | Pass | |
| EC-24 | Transfer between own accounts | Pass | |
| EC-25 | Cash withdrawal | Pass | |
| EC-26 | Unreadable shop name (PYMT 4471 KLR) | Pass | |
| EC-27 | Very long shop or category name | Pass | |
| EC-28 | 8 expenses arrive at once | Pass | |
| EC-29 | Expense dated last month arrives now | Pass | |
| EC-30 | Fixed cost arrives with a new amount | Pass | |
| EC-31 | Bank offline for one account | Pass | |
| EC-32 | Bank connection expired | Pass | |
| EC-33 | Category name already exists, ignoring capitals and accents | Pass | |
| EC-34 | Deleting a category with expenses or a limit | Pass | |
| EC-35 | Limit set below what's already spent | Pass | |
| EC-36 | Moving money when no other limit has room | Pass | |
| EC-37 | Goal date in the past, or this month | Pass | |
| EC-38 | Goal behind schedule | Pass | |
| EC-39 | Goal amount lowered below what's saved | Pass | |
| EC-40 | Refund on something paid in installments | Pass | |
| EC-41 | Payment fails or is late | Pass | |
| EC-42 | Payment with extra cost | Pass | |
| EC-43 | 1 payment in Try a purchase | Pass | |
| EC-44 | No internet | Pass | |
| EC-45 | Browser storage blocked (private window, embedded page) | Pass | |
| EC-46 | Saved data is damaged or from an older version | Pass | |
| EC-47 | Double tap on Save | Failed, passes now | It saved once, but the second tap could press what was behind the sheet. A second tap in the same place within 0.4 seconds after a sheet opens or closes is now ignored |
| EC-48 | Back button with a sheet open | Pass | |
| EC-49 | Leaving a form with changes | Pass | |
| EC-50 | Two tabs open | Pass | |
| EC-51 | Text at 200%, screen 320px wide | Pass | |
| EC-52 | Landscape phone | Pass | |
| EC-53 | Embedded in Framer | Pass | |
| EC-54 | Unknown address or deleted expense | Pass | |

**Errors (20)**

| ID | What | Result | What was fixed |
|---|---|---|---|
| ER-01 | Bank can't be reached | Pass | |
| ER-02 | Connection expired | Pass | |
| ER-03 | Connecting an account failed | Pass | |
| ER-04 | Offline | Pass | |
| ER-05 | Saving failed | Pass | |
| ER-06 | Storage blocked | Pass | |
| ER-07 | Amount missing | Pass | |
| ER-08 | Amount is zero | Pass | |
| ER-09 | Amount not readable | Pass | |
| ER-10 | Amount too large | Pass | |
| ER-11 | Date in the future | Pass | |
| ER-12 | Split doesn't add up | Pass | |
| ER-13 | Category name empty | Pass | |
| ER-14 | Category already exists | Pass | |
| ER-15 | Goal date too early | Pass | |
| ER-16 | Number of payments not valid | Pass | |
| ER-17 | Exchange rate not available | Failed, passes now | See EC-17 |
| ER-18 | Page not found | Pass | |
| ER-19 | Expense no longer exists | Pass | |
| ER-20 | Unexpected problem | Failed, passes now | The page filled only the top of the screen, and Reload lost the frame setting needed for Framer. Both fixed |

**Empty states (12)**

| ID | What | Result | What was fixed |
|---|---|---|---|
| EM-01 | Home, no income | Pass | |
| EM-02 | Home, no expenses yet this month | Pass | |
| EM-03 | Spending, nothing at all | Pass | |
| EM-04 | Search, no result | Pass | |
| EM-05 | Filter, no result | Pass | |
| EM-06 | Nothing to check | Pass | |
| EM-07 | No installments | Pass | |
| EM-08 | No goals | Pass | |
| EM-09 | No limits | Pass | |
| EM-10 | No accounts | Pass | |
| EM-11 | No fixed costs | Pass | |
| EM-12 | Nothing learned yet | Pass | |

**After Michelle tried it on their phone:**
- A goal opened a limit. In the limits table, the invisible tap area of the last row covered the whole page, because older versions of iOS ignore a setting on table rows. The table is now built in a way that every version understands, and a new test copies the old behavior.
- Deleting a goal gives back everything saved in it, not only this month's amount: €700.00 becomes €2,100.00 for Trip to Japan. The calculation has a line for it. The message uses Michelle's words. Undo puts it all back.
- "Previous" and "Next" move between the expenses to check without answering first.
- What Afterall has learned has "Edit". The new category counts for every new expense from that shop, and it asks once about the earlier ones.
- The demo runs on the real day. The amounts are the same on every day, and the dates move with it.
- Approved the same day, after these changes.

**Added on 31 December 2026, after the approval:**
- Michelle noticed that there was no "Log out" and no sign-in page. The SDD leaves sign-up and login out on purpose, and Michelle keeps it that way. The project page will say that it was a choice.
- "Log out" is now in My account. It leads to a welcome page with one button, "Continue as Alex (demo)". There is no password and nothing to fill in. A first visit still opens the app itself, and every change is kept.
- Two new questions in the FAQ: "Do I need to create an account?" and "How do I log out?"

**Found outside the IDs, and fixed:**
- Escape did nothing in Safari once Tab had left the sheet.
- A date field had no clear focus outline while its day, month or calendar button had the focus.
- In Safari on a computer, an empty "By when?" showed today's real date in pale letters, as if it were filled in. It is now empty.
- On a phone, a tapped button could stay highlighted, because the mouse colors also applied to touch.

**Accessibility:**
- No axe problems on any screen or state, in both browsers.
- The main path works with the keyboard only, the outline is always visible, and nothing covers what has the focus.
- Nothing is cut off at 320px or at 200% text. Tap areas are at least 48px.
- Reduced motion and increased contrast work. In greyscale, five main screens still make sense, because words always go with the color.

**Decision and why:**
- Sections 14 and 15 of the SDD had two wordings for the old exchange rate. Section 15 wins (rule 11), and section 14 now says the same.
- The real day changes the dates, not the amounts (Michelle's choice). So the SDD, the 8 purchases and the project page stay right. On the 1st of a month, all 24 expenses are on that day.
- Coming back later in the same month keeps every change. In a new month the demo starts again and says so, because its examples belong to one month.
- The tests stay on 18 March 2027, so their figures can be checked. A separate test opens the demo on every day until February 2029.
- An amount that someone typed as "already saved" when adding a goal also comes back when the goal is deleted. The app can't tell it apart, and Undo is there.
- The rate message has no "Try again", as section 15 says. The next normal update removes it.

**What the AI got wrong, and how it was fixed:**
- EC-17 was counted as done in an earlier phase, but nothing on screen used it. Checking by ID found it.
- The first fix for Escape lost the key when it was pressed a few milliseconds after a sheet opened. One test failed about 1 time in 8. Repeating it with a log showed why. It then passed 100 times out of 100.
- The new protection against double taps made 15 older tests fail, because they tapped faster than a person. The tests now wait like a person. The tests of the double tap itself don't.
- The bug with the goal didn't show in any test browser, nor in the iPhone simulator, because they are all new versions. A real, older phone found it.
- Several first failures were mistakes in the new tests, not in the app. Each one was looked at before anything was changed.

**Numbers (from tests or the time report only):** 278 calculation and storage tests pass. 678 screen tests pass in Chrome, and the same 678 in Safari's engine. The live code is 179 KB compressed (the limit is 200 KB). The test pages are not in it.

**Not tested yet:** the goal fix on Michelle's own iPhone, VoiceOver, Chrome on Android, a private window on a phone, and the Framer page.

**Screenshots:** `screenshots/phase-7/`, every screen again. New ones: `welcome.png`, `goal-deleted.png`, `learned-edit.png`, `learned-edited.png`, `home-another-day.png`, `rate-old.png`, `limit-money-back.png`, `last-day.png`, `income-higher.png`, `not-found.png` and `unexpected.png`.

## Phase 8: Go live on Vercel (31 December 2026)

**Live address:** https://afterall-app.vercel.app

**What was built:** `vercel.json`, a title and description, an iPhone icon, and a sharing image with the real Home screen (`scripts/share.mjs` makes it again). The project is private on GitHub, and every push to main updates the site.

**Feedback from Michelle, while publishing:**
- After adding a purchase, Michelle noticed that Spending didn't show when it was made. Sometimes the hour is what helps someone remember a purchase. Purchases now have a time.
- Approved the same day.

**Decision and why:**
- The time shows in Spending and in the detail, not on Home. Home doesn't show the day, so a time alone could be confusing.
- When someone chooses another day, the time becomes empty. Afterall doesn't guess it.
- Fixed costs, installment payments and income have no time. It wouldn't help anyone remember them.
- Section 21 said five scenario links. There are four, as in section 7.
- Commits now use GitHub's private address. Before, GitHub didn't link them to Michelle's account, and Vercel's free plan can refuse a private project for that.

**What the AI got wrong, and how it was fixed:**
- One click on Save could miss. Leaving a field with a problem showed its message, which pushed the button away before the click ended. A new test for the time found it. It was already there for the date.
- One older test typed faster than the app moves the focus, so its text sometimes went to another field. It now waits like a person.
- The accessibility tests left out one group of rules. On the live site, all the rules were used, and they found one problem on Home: the circle shows "AM", but its spoken label was only "My account". Someone who controls the phone by voice and says "AM" couldn't open it. The label is now "My account, AM", and the tests include that group of rules.

**Checked on the public address, in Chrome and Safari's engine:**

| Check (SDD section 21) | Result |
|---|---|
| Opens without signing in | Pass |
| Reloading `/coming-up` and `/spending` | Pass |
| `?embed=1` and the four `?scenario=` links | Pass |
| Inside a frame on another site | Pass, in a test page. The page around it doesn't move, and its Back button isn't affected |
| `/dev/...` and `/versions` are left out | Pass |
| Lighthouse, phone | Performance 100, accessibility 100, best practices 100, SEO 100. SEO was 91 until `robots.txt` was added |
| The sharing image in LinkedIn | Not tested yet |

**Numbers (from tests or the time report only):** 282 calculation and storage tests, and 682 screen tests in each browser pass. The live code is 180 KB compressed (the limit is 200 KB).

**Not tested yet:** the live site on Michelle's phone, the LinkedIn preview, and the real Framer page (Phase 9).

**Screenshots:** `screenshots/phase-8/`: `spending-time.png`, `expense-time.png` and `add-expense-time.png`.

## Phase 9: Framer component and launch material (31 December 2026)

**What was built:** the project page (`framer/AfterallCase.tsx`), the playable part of the homepage card (`framer/AfterallCard.tsx`), 14 pictures, a vertical video, an image with the three versions, and notes for the page and the LinkedIn post. The pictures, the video and a small font file are uploaded to the Framer project, but nothing uses them there yet.

**Feedback from Michelle:** Approved the same day. The page and the card still have to be added in Framer.

**Decision and why:**
- Michelle approved four changes to the SDD with the plan, because the portfolio changed after it was written: one "All projects" button, blue `#1D5480` with white text, a card in the Projects section, and "Eight projects, all playable".
- The page asks the app's address if it answers. A frame alone doesn't say when its page can't be reached.
- The card has three of the app's eight purchases, with the same amounts and messages as section 10. The third one goes over a limit, so a visitor sees how the app says it.
- On the card, "Result" has a comma: "2 currencies, one number: what's left this month". The two parts are shown as one sentence.

**What the AI got wrong, and how it was fixed:**
- The plan was to add everything on a separate branch in Framer. Branches aren't included in the project's Framer plan, and Claude didn't check that before suggesting it.
- Because of that, the new code file was created on `main` for a few minutes. Nothing used it and nothing was published. It was removed, and `main` was checked: same files, same pages, same card note.
- At 200% text, the initials "AM" on Home came out of their circle. Found by looking at the new pictures. The circle now grows with the text.
- In the first video, a question about earlier expenses stayed on screen until the end. The video now answers it.
- Two first failures were mistakes in the tests of the page, not in the page.

**What Michelle changed:** She asked if this work could conflict with her portfolio redesign, which is another project. It could: the homepage file `SelectedWorks.tsx` was changing in Framer at the same moment. She decided that the redesign project adds the page and the card. `framer/HANDOFF.md` has the steps, the settings and the addresses of the pictures.

**Checked, in a test page outside Framer:**

| Check | Result |
|---|---|
| 1440, 1200, 1000, 809 and 390px | Pass. Nothing wider than the screen, no errors |
| The app plays inside the page | Pass, in Chrome and Safari's engine |
| On a touch screen, the app waits for "Try the app" | Pass, in both |
| App not reachable, or slower than 8 seconds: "Open the app ↗" | Pass, in both |
| Keyboard focus goes into the app and out again | Pass, in Chrome |
| Accessibility rules, page and card | Pass, in Chrome |
| The card, with the real homepage's styles, at 1440, 1000, 700 and 390px | Pass |

**Numbers (from tests or the time report only):** 282 calculation and storage tests pass, and 682 screen tests in each browser. The live code is 180 KB compressed (the limit is 200 KB).

**Not tested yet:** the page and the card inside Framer, the published page, and the LinkedIn preview.

**Screenshots:** `screenshots/phase-9/`: `page-1440.png`, `page-390.png` and `card.png`. The pictures for the page are in `launch/pictures/`.
