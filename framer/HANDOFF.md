# Handoff: add Afterall to the portfolio in Framer

For the project "AI Redesign portfolio V3". Written on 31 December 2026, from the Afterall project.

**Goal:** a new project page at `/playground-fintech-afterall`, and a playable Afterall card in the Projects section of the homepage.

**Files that come with this one**
- `AfterallCase.tsx`: the whole project page, one code component.
- `AfterallCard.tsx`: the playable part of the card. It is not a file of its own in Framer. It goes inside `SelectedWorks.tsx`.

**Framer project:** MICHELLE's Portfolio, id `V8M81vKRGxGfsdjfK4Fh`

## Read this first

- **Read the newest `SelectedWorks.tsx` from Framer before changing it.** It was being edited on the day this was written. Don't paste an older copy over it.
- **Work on `main`.** Branches aren't included in this Framer plan.
- **Don't publish.** Michelle checks and publishes. Publishing in Framer sends the whole site live, with anything else that isn't finished.
- **Add the page before the card,** so the card's link works.
- Nothing from Afterall is in Framer's pages or code yet. Only the pictures, the video and the font are uploaded.
- If the redesign changed the style of the project pages or of the cards, follow the redesign. The texts, the numbers and the behavior below should stay.

## Step 1: The project page

1. Create the code file `AfterallCase.tsx` with the whole content of the attached file.
2. Create a page with the path `/playground-fintech-afterall`. The easiest way is to copy the Korean page (`/playground-korean-app`, id `UFl9k15YH`) and replace its "Korean Case" with "Afterall Case". The navigation and the footer stay, and "Projects" stays as the current link.
3. Give the page its own title and description. A copied page keeps the Korean ones.
   - Title: `Afterall: a budgeting app for two currencies`
   - Description: `A fully functional prototype that answers one question: what can I still spend this month? Designed and built with Claude and Claude Code.`
4. Set the component to width 100% and height auto, with these settings:

| Setting | Value |
|---|---|
| Result font | Anybody 800 |
| Body font | Albert Sans 400 |
| Bold font | Albert Sans 600 |
| App address | `https://afterall-app.vercel.app` (the default) |
| Home page | `/` |
| Other works, Playground | `/#projects` |
| Black, White | The site's own color styles, as on the Korean page |
| Accent | `#1D5480` |

5. Set the 14 pictures. The first column is the name in the code, the second is the name in the panel.

| Key | Panel | Address |
|---|---|---|
| `home` | 1 Home | https://framerusercontent.com/images/3Cql9991dPYyMgUfLBysBo3zQ8.png |
| `expense` | 2 New expense | https://framerusercontent.com/images/L66nYpUrveOeulhVdQDoaAPcG4.png |
| `plan` | 3 Try a purchase | https://framerusercontent.com/images/zfGhNlSL4xbCMw32mWih3CboTZ8.png |
| `coming` | 4 Coming up | https://framerusercontent.com/images/pXOeoMifMTsuElqRFm240CojfEM.png |
| `budget` | 5 Budget | https://framerusercontent.com/images/l8hjJqAygua57Gd7d8nmvAQrqUg.png |
| `empty` | 6 Nothing yet | https://framerusercontent.com/images/PNGXeowXi56MrKGffr6R1qCMDI.png |
| `offline` | 7 Bank offline | https://framerusercontent.com/images/IqNSzJHC5M3xF912mQ9ZXuDDEhE.png |
| `large` | 8 Large text | https://framerusercontent.com/images/YxPT7AKfH42CyKsdAK4h7m0KHHI.png |
| `a` | 9 Version A | https://framerusercontent.com/images/issTYaNaZmQenXkDuoTTYCnzjpA.png |
| `b` | 10 Version B | https://framerusercontent.com/images/h2zEZo0HAUADUIYGkD1VAKZo.png |
| `c` | 11 Version C | https://framerusercontent.com/images/VsURTceWPgUXOqMQdNV9ygSTsw.png |
| `before` | 12 Bar before | https://framerusercontent.com/images/F5ze57MKafYQdoa7lQfNGZoR8Y.png |
| `after` | 13 Bar after | https://framerusercontent.com/images/svD3MeprQgCfHTqUpEmAYAV1y50.png |
| `poster` | 14 Video cover | https://framerusercontent.com/images/C8e7iXT7vCKDXVYRGiGEboNLmw.png |

The video's address is already in the code (`VIDEO`).

## Step 2: The card

All in `SelectedWorks.tsx`. The words in quotes were each found in the file on 31 December 2026.

1. Paste everything in `AfterallCard.tsx` from "// ---------- Afterall: simulate a purchase" down, just before "// ---------- The section ----------".
2. `ALL`: add `"afterall"` after `"korean"`.
3. `CARDS`: add the `afterall` card. Its text is at the top of `AfterallCard.tsx`.
4. `toys`: add `afterall: { text: white, toy: <WhatsLeft onPlay={play("afterall")} /> },` after `korean`.
5. The style line: `APP_FONTS + css` becomes `APP_FONTS + css + AFTERALL_CSS`.
6. The panel: add `"Afterall"` after `"Korean app"` in `optionTitles`, and `afterall: cardControl("Afterall", CARDS.afterall),` after the Korean one.
7. The note: "Seven projects, all playable" becomes "Eight projects, all playable". Change it in the code and in the panel of the homepage, because the panel's text wins.
8. The order: add Afterall at the end of the list in the homepage's panel. On tablets it then shares a row with the Korean app. With eight projects, Salvia no longer has a full row on computers.

The card uses things that are already in the file: `useState`, `OnPlay`, `useScreenFocus`, the styles `pg-frame`, `pg-toy`, `pg-match`, `pg-phone`, `pg-screen`, `pg-island`, and the animations `pg-in` and `pg-pop`. If the redesign removed or renamed one of them, the card needs the new name.

## Step 3: Check before Michelle publishes

- [ ] No errors in Framer for either file
- [ ] The page looks right at 1440, 1200, 1000, 809 and 390px, next to the Salvia page
- [ ] In Preview on a computer, the app opens by itself and can be used. In the Framer editor it shows a picture. That is on purpose
- [ ] On a phone, a picture shows with "Try the app", and the page still scrolls
- [ ] The keyboard can go into the app and out again
- [ ] The video plays
- [ ] The card: three purchases bring €700.00 to €691.60, €661.60 and €623.20, then "Start again"
- [ ] The card's arrow opens the page, and "All projects" goes back to the Projects section
- [ ] The other seven cards still work

## Texts Michelle still has to confirm

Some sentences on the page are written in Michelle's voice, but were suggested by Claude:
- "I didn't want to choose a look from a description."
- "I will always test on a real device."
- "The next steps would be a dark theme and a real connection to a bank, which needs a backend."

They are in `AfterallCase.tsx`, under "The texts of the page".

## Don't change

- All names, banks, shops and amounts are invented. Never replace them with real ones.
- The total time (6 h 37 min) comes from Afterall's time log. Change it only with a new figure from there.
