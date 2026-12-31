# Notes for the project page

The texts of the page are in `framer/AfterallCase.tsx`, under "The texts of the page". This file says where each fact comes from, and what only you can add.

## Please check these sentences

They are written as if you said them, so they must be true for you.

| Where | Sentence | Why check it |
|---|---|---|
| Step 1 | "Every time I spent money, I opened a spreadsheet." | From the SDD |
| Step 1 | "So I ended up logging every purchase by hand." | From the SDD |
| Step 3 | "I didn't want to choose a look from a description." | Claude's guess at your reason. Change it if it isn't yours |
| Step 3 | "I chose the layout and font of C, because it is the easiest to read." | Shortened from your own words in BUILDLOG.md |
| A choice to explain | "I left sign-up and login out on purpose. A visitor should understand the app in 10 seconds, not fill in a form." | From the goals in the SDD |
| Key Learnings | "I will always test on a real device." | Claude's conclusion. Is it yours? |
| Key Learnings | "The next steps would be a dark theme and a real connection to a bank" | Claude's suggestion |

## Questions only you can answer

These are the interview answers. One or two sentences each are enough.

1. Why did you keep the blue of A and not the yellow of C as the main color?
2. Why did you want the New expense screen of B?
3. Which moment made you trust the result, or stop trusting it?
4. What would you do differently in the next SDD?

## Where the facts come from

| Fact on the page | Source |
|---|---|
| Total time and days | `TIMEREPORT.md` |
| Claude Opus 5.6 | The signature on every commit |
| 54 edge cases before any code | The first version of `SDD.md` in Git |
| "The bars communicate the idea way faster..." | Your words, `BUILDLOG.md`, Phase 2 |
| The bar that wasn't clear | `BUILDLOG.md`, Phase 3 |
| One edge case counted as done and wasn't (EC-17) | `BUILDLOG.md`, Phase 7 |
| The drawing over the main number | `BUILDLOG.md`, Phase 2. It was the water in version A |
| Tapping a goal opened a limit, on an older phone | `BUILDLOG.md`, Phase 7 |

## Said openly on the page

Everything is invented, the bank connections are simulated, and the category suggestions are simple rules, not a real AI model.

## Pictures and video

- `pictures/`: 14 pictures, numbered as in the Framer panel.
- `afterall-video.mp4`: 21.7 seconds, vertical, no sound.
- `linkedin-three-versions.png`: the three versions side by side.

To make them again after a change in the app:

```bash
npx vite build --mode test --outDir dist-test && (node scripts/launch.mjs pictures & node scripts/launch.mjs video & wait)
```
