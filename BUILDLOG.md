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
