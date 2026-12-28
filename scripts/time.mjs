#!/usr/bin/env node
// Time log for Afterall. See SDD section 19.
//
//   node scripts/time.mjs start --phase 2 --kind build
//   node scripts/time.mjs stop --breaks 15 --note "Three versions built"
//   node scripts/time.mjs stop --at "2026-12-28 19:30" --note "..."   (forgot to stop: always marked estimated)
//   node scripts/time.mjs add --date 2026-12-28 --minutes 45 --phase 0 --kind idea --estimated --note "Brainstorm"
//   node scripts/time.mjs report
//
// Minutes are always rounded down, never up. Entries are never deleted:
// a correction is a new line, with negative minutes if needed, and a note.

import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

const ROOT = process.env.TIMELOG_DIR ?? join(dirname(fileURLToPath(import.meta.url)), "..")
const LOG = join(ROOT, "TIMELOG.csv")
const REPORT = join(ROOT, "TIMEREPORT.md")

const COLUMNS = ["date", "start", "stop", "minutes", "phase", "kind", "estimated", "note"]
const PHASES = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "outside"]
const KINDS = ["idea", "spec", "build", "review", "fix", "deploy", "page"]

const fail = (message) => {
  console.error(message)
  process.exit(1)
}

// ---------- CSV ----------

const escapeCell = (value) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)

function parseLine(line) {
  const cells = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        cell += '"'
        i++
      } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ",") {
      cells.push(cell)
      cell = ""
    } else cell += char
  }
  return [...cells, cell]
}

function readLog() {
  if (!existsSync(LOG)) return []
  const [header, ...lines] = readFileSync(LOG, "utf8").split(/\r?\n/).filter(Boolean)
  if (header !== COLUMNS.join(",")) fail("TIMELOG.csv has an unexpected header. Fix it before logging more time.")
  return lines.map((line) => {
    const cells = parseLine(line)
    return Object.fromEntries(COLUMNS.map((name, i) => [name, cells[i] ?? ""]))
  })
}

function writeLog(entries) {
  const rows = entries.map((entry) => COLUMNS.map((name) => escapeCell(String(entry[name]))).join(","))
  writeFileSync(LOG, [COLUMNS.join(","), ...rows].join("\n") + "\n")
}

// ---------- Dates ----------

const two = (n) => String(n).padStart(2, "0")
const dateOf = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
const timeOf = (d) => `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`

function parseMoment(date, time) {
  const moment = new Date(`${date}T${time.length === 5 ? `${time}:00` : time}`)
  if (Number.isNaN(moment.getTime()) || dateOf(moment) !== date) fail(`Not a valid date and time: ${date} ${time}`)
  return moment
}

// ---------- Options ----------

function readWhole(value, name) {
  if (!/^-?\d+$/.test(value ?? "")) fail(`--${name} must be a whole number of minutes.`)
  return Number(value)
}

function readNote(value) {
  const note = (value ?? "").replace(/\s+/g, " ").trim()
  if (!note) fail('Add a note: --note "What came out of it"')
  return note
}

function readPhaseAndKind(options) {
  if (!PHASES.includes(options.phase)) fail(`--phase must be one of: ${PHASES.join(", ")}`)
  if (!KINDS.includes(options.kind)) fail(`--kind must be one of: ${KINDS.join(", ")}`)
  return { phase: options.phase, kind: options.kind }
}

// ---------- Commands ----------

function start(options) {
  const entries = readLog()
  const open = entries.find((entry) => !entry.stop && !entry.minutes)
  if (open) {
    fail(
      `An entry is still open: phase ${open.phase}, ${open.kind}, started ${open.date} ${open.start}.\n` +
        `Ask when it ended, then run: node scripts/time.mjs stop --at "YYYY-MM-DD HH:MM" --note "..."`,
    )
  }
  const now = new Date()
  const { phase, kind } = readPhaseAndKind(options)
  writeLog([
    ...entries,
    { date: dateOf(now), start: timeOf(now), stop: "", minutes: "", phase, kind, estimated: "", note: "" },
  ])
  console.log(`Started phase ${phase}, ${kind}, at ${dateOf(now)} ${timeOf(now)}.`)
}

function stop(options) {
  const entries = readLog()
  const open = entries.find((entry) => !entry.stop && !entry.minutes)
  if (!open) fail("Nothing is running. Use start first, or add for work that wasn't timed.")

  const note = readNote(options.note)
  const breaks = readWhole(options.breaks ?? "0", "breaks")
  if (breaks < 0) fail("--breaks can't be negative.")

  let end = new Date()
  if (options.at) {
    const [date, time] = options.at.split(" ")
    end = parseMoment(date, time ?? "")
    if (end > new Date()) fail("--at can't be in the future.")
  }

  const elapsed = Math.floor((end - parseMoment(open.date, open.start)) / 60000)
  if (elapsed < 0) fail("The stop time is before the start time.")
  if (breaks > elapsed) fail(`Breaks (${breaks} min) are longer than the entry (${elapsed} min).`)
  if (!options.at && elapsed > 12 * 60) {
    fail(`This entry has been open for ${hours(elapsed)}. Ask when it ended, then use stop --at "YYYY-MM-DD HH:MM".`)
  }

  open.stop = timeOf(end)
  open.minutes = String(elapsed - breaks)
  if (options.at) open.estimated = "yes"
  open.note = breaks ? `${note} (${breaks} min of breaks taken off)` : note
  writeLog(entries)
  console.log(`Stopped at ${open.stop}. ${open.minutes} min logged for phase ${open.phase}, ${open.kind}.`)
}

function add(options) {
  const { phase, kind } = readPhaseAndKind(options)
  const note = readNote(options.note)
  const minutes = readWhole(options.minutes, "minutes")
  parseMoment(options.date ?? "", "12:00")
  const entry = {
    date: options.date,
    start: "",
    stop: "",
    minutes: String(minutes),
    phase,
    kind,
    estimated: options.estimated ? "yes" : "",
    note,
  }
  writeLog([...readLog(), entry])
  console.log(`Added ${minutes} min on ${options.date} for phase ${phase}, ${kind}.`)
}

// ---------- Report ----------

function hours(minutes) {
  const size = Math.abs(minutes)
  return `${minutes < 0 ? "−" : ""}${Math.floor(size / 60)} h ${two(size % 60)} min`
}

function table(title, entries, total, groups, label) {
  const rows = groups
    .map((group) => [label(group.name), entries.filter(group.test).reduce((sum, e) => sum + Number(e.minutes), 0)])
    .filter(([, minutes]) => minutes !== 0)
    .map(([name, minutes]) => `| ${name} | ${hours(minutes)} | ${total ? Math.round((minutes / total) * 100) : 0}% |`)
  return [`## ${title}`, "", "| | Time | Share |", "|---|---|---|", ...rows, ""]
}

function report() {
  const all = readLog()
  const done = all.filter((entry) => entry.minutes !== "")
  const open = all.length - done.length
  if (!done.length) fail("Nothing to report yet.")

  const total = done.reduce((sum, entry) => sum + Number(entry.minutes), 0)
  const days = [...new Set(done.map((entry) => entry.date))].sort()
  const same = (name) => name

  const text = [
    "# Afterall: time report",
    "",
    `- Total time: **${hours(total)}**`,
    `- Days with work: **${days.length}**`,
    `- First date: ${days[0]}`,
    `- Last date: ${days.at(-1)}`,
    ...(open ? ["- One entry is still running and isn't counted."] : []),
    "",
    ...table("By phase", done, total, PHASES.map((name) => ({ name, test: (e) => e.phase === name })), (name) =>
      name === "outside" ? "Outside the phases" : `Phase ${name}`,
    ),
    ...table("By kind", done, total, KINDS.map((name) => ({ name, test: (e) => e.kind === name })), same),
    ...table(
      "Timed or estimated",
      done,
      total,
      [
        { name: "Timed", test: (e) => e.estimated !== "yes" },
        { name: "Estimated", test: (e) => e.estimated === "yes" },
      ],
      same,
    ),
  ].join("\n")

  writeFileSync(REPORT, text)
  console.log(text)
}

// ---------- Run ----------

const commands = { start, stop, add, report }
const [name, ...rest] = process.argv.slice(2)
if (!Object.hasOwn(commands, name ?? "")) fail("Use one of: start, stop, add, report.")

let options
try {
  // "--minutes -10" needs joining, or parseArgs reads -10 as an option.
  const args = rest.flatMap((arg, i) =>
    rest[i - 1] === "--minutes" ? [] : arg === "--minutes" ? [`--minutes=${rest[i + 1] ?? ""}`] : [arg],
  )
  options = parseArgs({
    args,
    options: {
      phase: { type: "string" },
      kind: { type: "string" },
      breaks: { type: "string" },
      note: { type: "string" },
      at: { type: "string" },
      date: { type: "string" },
      minutes: { type: "string" },
      estimated: { type: "boolean" },
    },
  }).values
} catch (error) {
  fail(error.message)
}
commands[name](options)
