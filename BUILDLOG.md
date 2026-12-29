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

**Numbers (from tests or the time report only):** 144 calculation and storage tests, and 108 screen tests pass. The screen tests cover 4 screens in 15 states and 16 other views, with axe, at 393px, at 320px, and at 320px with 200% text. The live code is 126 KB compressed (the limit is 200 KB). Not tested yet: VoiceOver, a real phone, Safari, greyscale, and the app inside a frame (EC-53).

**Screenshots:** `screenshots/phase-3/`. `home.png`, `spending.png`, `expense.png` and `coming-up.png` are the main ones, `-full` shows the whole page.
