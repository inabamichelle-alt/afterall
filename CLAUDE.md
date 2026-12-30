# Afterall: rules for Claude Code

`SDD.md` is the single source of truth. If the code and the SDD disagree, the SDD wins, until Michelle changes it.

## Rules (SDD section 2)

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

## Commands

```bash
npm run dev      # run the app
npm run build    # check types and build into dist
npm test         # calculation tests
node scripts/time.mjs start --phase 2 --kind build
node scripts/time.mjs stop --breaks 15 --note "What came out of it"
node scripts/time.mjs report
```

Stop the clock whenever the work waits for Michelle, and start it again when it continues. Don't ask her for her testing time or breaks: when she asks if she can turn off the computer, the session is over, and her time is added from the times of the messages (SDD section 19, rule 8).

If an entry was left open, ask Michelle when it ended, then use `stop --at "YYYY-MM-DD HH:MM"`. It is marked estimated.
