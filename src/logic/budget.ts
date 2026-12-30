import { messages } from "../content/messages"
import { addMonths, dateIn, dayAndMonth, daysBetween, daysRemaining, isActiveIn, monthName, monthOf } from "./dates"
import { goalAmountIn } from "./goals"
import { hasStarted, leftToPay, schedule } from "./installments"
import { centsIn, convert, divideDown, divideRounded, format, sum } from "./money"
import type { AppData, Cap, Currency, Expense, Money } from "./types"

const INCOME_LATE_AFTER_DAYS = 3
const CAP_CLOSE_PERCENT = 80
const USUAL_SPENDING_MONTHS = 3

// ---------- Single expenses ----------

/** The month an expense belongs to. */
export const expenseMonth = (expense: Expense) => expense.forMonth ?? monthOf(expense.date)

/** In the main currency, at the rate of its own day. Always positive. */
export const expenseCents = (expense: Expense, main: Currency) => centsIn(expense.paid, main, expense.rate)

/** Expenses waiting to be checked count under the suggested category. */
export const categoryOf = (expense: Expense) => expense.categoryId ?? expense.suggestion?.categoryId ?? null

export type Part = { categoryId: string | null; cents: number }

/** What an expense adds to everyday spending, by category. Refunds are negative. */
export function everydayParts(expense: Expense, main: Currency): Part[] {
  const counts = expense.kind === "everyday" || expense.kind === "refund" || expense.kind === "withdrawal"
  if (!counts || !expense.inBudget) return []

  const total = expenseCents(expense, main)
  const sign = expense.kind === "refund" ? -1 : 1
  if (!expense.splits?.length) return [{ categoryId: categoryOf(expense), cents: sign * total }]

  const parts = expense.splits.map((split) => ({
    categoryId: split.categoryId as string | null,
    cents: centsIn({ cents: split.cents, currency: expense.paid.currency }, main, expense.rate),
  }))
  const others = sum(parts.slice(0, -1).map((part) => part.cents))
  return parts.map((part, i) => ({
    ...part,
    cents: sign * (i === parts.length - 1 ? total - others : part.cents),
  }))
}

export const everydayCents = (expense: Expense, main: Currency) =>
  sum(everydayParts(expense, main).map((part) => part.cents))

const everydayIn = (data: AppData, month: string) =>
  sum(data.expenses.filter((e) => expenseMonth(e) === month).map((e) => everydayCents(e, data.mainCurrency)))

/** Everyday spending by category. `null` is "Not sorted yet". */
export function spentByCategory(data: AppData, month: string): Map<string | null, number> {
  const spent = new Map<string | null, number>()
  for (const expense of data.expenses) {
    if (expenseMonth(expense) !== month) continue
    for (const part of everydayParts(expense, data.mainCurrency)) {
      spent.set(part.categoryId, (spent.get(part.categoryId) ?? 0) + part.cents)
    }
  }
  return spent
}

/** "€92.00", or "€20.00 back" when more came back than was spent. */
export function spentText(cents: number, currency: Currency): string {
  return cents < 0 ? messages.moneyBack(format(-cents, currency)) : format(cents, currency)
}

// ---------- Fixed costs and installments ----------

export type Commitment = {
  id: string
  name: string
  kind: "fixed" | "installment"
  date: string
  planned: Money
  /** Main currency. The real amount once it has arrived. */
  cents: number
  paid: boolean
  /** "Payment 4 of 12" */
  payment?: { number: number; of: number; last: boolean }
}

/** Everything already committed in a month. A planned cost and its bank record never count twice. */
export function commitments(data: AppData, month: string): Commitment[] {
  const arrived = (id: string, kind: Expense["kind"], except?: string) =>
    data.expenses.filter((e) => e.linkedTo === id && e.kind === kind && e.id !== except && expenseMonth(e) === month)
  const amount = (records: Expense[], planned: Money) =>
    records.length
      ? sum(records.map((e) => expenseCents(e, data.mainCurrency)))
      : centsIn(planned, data.mainCurrency, data.rate)

  const fixed = data.fixedCosts
    .filter((cost) => isActiveIn(cost, month))
    .map((cost): Commitment => {
      const records = arrived(cost.id, "fixed")
      return {
        id: cost.id,
        name: cost.name,
        kind: "fixed",
        date: dateIn(month, cost.day),
        planned: cost.amount,
        cents: amount(records, cost.amount),
        paid: records.length > 0,
      }
    })

  // A planned purchase has no payments before its first month, so it never counts too early.
  const installments = data.installments
    .flatMap((installment) => {
      const payments = schedule(installment)
      const { id, name, paidOff } = installment
      const final = data.expenses.find((e) => e.id === paidOff?.expenseId && expenseMonth(e) === month)
      const early: Commitment[] = final
        ? [{ id, name, kind: "installment", date: final.date, planned: final.paid, cents: expenseCents(final, data.mainCurrency), paid: true }]
        : []
      return payments
        .filter((payment) => monthOf(payment.date) === month)
        .map((payment): Commitment => ({
          id: installment.id,
          name: installment.name,
          kind: "installment",
          date: payment.date,
          planned: payment.amount,
          cents: amount(arrived(installment.id, "installment", paidOff?.expenseId), payment.amount),
          paid: payment.paid,
          payment: { number: payment.number, of: payment.of, last: payment.of > 1 && !paidOff && payment === payments.at(-1) },
        }))
        .concat(early)
    })

  return [...fixed, ...installments].sort((a, b) => a.date.localeCompare(b.date))
}

/** Unpaid fixed costs and installments this month, earliest first. */
export const unpaidCommitments = (data: AppData, month: string) =>
  commitments(data, month).filter((commitment) => !commitment.paid)

const commitmentTotal = (list: Commitment[], kind: Commitment["kind"]) =>
  sum(list.filter((c) => c.kind === kind).map((c) => c.cents))

// ---------- Income ----------

export type ExpectedIncome = { id: string; name: string; cents: number; date: string; late: boolean }

function incomeIn(data: AppData, month: string, today: string) {
  const main = data.mainCurrency
  const records = data.expenses.filter((e) => e.kind === "income" && e.inBudget && expenseMonth(e) === month)
  const plans = data.incomes.filter((income) => isActiveIn(income, month))
  const expected: ExpectedIncome[] = []
  const higher: { name: string; cents: number }[] = []
  // Without a connected bank, nothing says that income arrived. Its day is enough.
  const hasBank = data.accounts.some((a) => a.type === "current" && a.status !== "disconnected")

  for (const plan of plans) {
    const arrived = records.filter((e) => e.linkedTo === plan.id)
    const planned = centsIn(plan.amount, main, data.rate)
    if (arrived.length) {
      const first = arrived[0]
      const plannedThen = first ? centsIn(plan.amount, main, first.rate) : planned
      const more = sum(arrived.map((e) => expenseCents(e, main))) - plannedThen
      if (more > 0) higher.push({ name: plan.name, cents: more })
    } else if (!plan.leftOut?.includes(month)) {
      const date = dateIn(month, plan.day)
      const late = hasBank && daysBetween(date, today) >= INCOME_LATE_AFTER_DAYS
      expected.push({ id: plan.id, name: plan.name, cents: planned, date, late })
    }
  }

  const arrivedTotal = sum(records.map((e) => expenseCents(e, main)))
  return {
    total: arrivedTotal + sum(expected.map((income) => income.cents)),
    expected: expected.filter((income) => hasBank || income.date > today),
    higher,
    exists: plans.length > 0 || records.length > 0,
  }
}

/** Planned monthly income, used for coming months. */
export const usualIncome = (data: AppData, month: string) =>
  sum(data.incomes.filter((i) => isActiveIn(i, month)).map((i) => centsIn(i.amount, data.mainCurrency, data.rate)))

// ---------- The month ----------

export type MonthSummary = {
  month: string
  income: number
  expectedIncome: ExpectedIncome[]
  higherIncome: { name: string; cents: number }[]
  fixed: number
  installments: number
  goals: number
  /** Saved in earlier months for a goal that was deleted in this one. */
  freed: number
  everyday: number
  left: number
  /** Days left, including today. 0 once the month is over. */
  daysLeft: number
  /** Null when nothing is left, or when no daily amount makes sense. */
  perDay: number | null
  state: "left" | "zero" | "over" | "noIncome"
  /** Fixed costs, installments and goals are higher than income. */
  plansTooHigh: boolean
  /** Everything paid this month, minus refunds, without goals and transfers. */
  spent: number
}

export function monthSummary(data: AppData, today: string, month = monthOf(today)): MonthSummary {
  const main = data.mainCurrency
  const income = incomeIn(data, month, today)
  const committed = commitments(data, month)
  const fixed = commitmentTotal(committed, "fixed")
  const installments = commitmentTotal(committed, "installment")
  const goals = sum(data.goalDeposits.filter((d) => d.month === month).map((d) => centsIn(d.amount, main, data.rate)))
  const everyday = everydayIn(data, month)
  const plans = fixed + installments + goals
  const freed = sum((data.goalReleases ?? []).filter((r) => r.month === month).map((r) => centsIn(r.amount, main, data.rate)))
  const left = income.total + freed - plans - everyday
  const daysLeft = month === monthOf(today) ? daysRemaining(today) : 0

  return {
    month,
    income: income.total,
    expectedIncome: income.expected,
    higherIncome: income.higher,
    fixed,
    installments,
    goals,
    freed,
    everyday,
    left,
    daysLeft,
    perDay: income.exists && left > 0 && daysLeft > 0 ? divideDown(left, daysLeft) : null,
    state: !income.exists ? "noIncome" : left < 0 ? "over" : left === 0 ? "zero" : "left",
    plansTooHigh: income.exists && plans > income.total,
    spent: everyday + sum(committed.filter((c) => c.paid).map((c) => c.cents)),
  }
}

/** The main number on Home and the words beside it. */
export function headline(summary: MonthSummary, currency: Currency): { amount: string; label: string } {
  if (summary.state === "noIncome") {
    return { amount: spentText(summary.spent, currency), label: messages.spentLabel }
  }
  if (summary.state === "over") return { amount: format(-summary.left, currency), label: messages.overLabel }
  const lastDay = summary.daysLeft === 1 && summary.state === "left"
  return { amount: format(summary.left, currency), label: lastDay ? messages.leftTodayLabel : messages.leftLabel }
}

/** "About €50.00 a day until 31 March". Hidden on the last day, when it would repeat the main number. */
export function perDayText(summary: MonthSummary, currency: Currency): string | null {
  if (summary.perDay === null || summary.daysLeft < 2) return null
  return messages.perDay(format(summary.perDay, currency), dayAndMonth(dateIn(summary.month, 31)))
}

/** One line about the month before, for the first days of a new one. Null when it had no income. */
export function lastMonthText(data: AppData, today: string): string | null {
  const month = addMonths(monthOf(today), -1)
  const summary = monthSummary(data, today, month)
  if (summary.state === "noIncome") return null
  const amount = format(Math.abs(summary.left), data.mainCurrency)
  return summary.left < 0
    ? messages.lastMonthOver(monthName(month), amount)
    : messages.lastMonthLeft(monthName(month), amount)
}

/** Average everyday spending of up to 3 past full months. Null with no history. */
export function usualSpending(data: AppData, today: string): number | null {
  const months = Array.from({ length: USUAL_SPENDING_MONTHS }, (_, i) => addMonths(monthOf(today), -1 - i)).filter(
    (month) => data.expenses.some((e) => expenseMonth(e) === month && everydayParts(e, data.mainCurrency).length > 0),
  )
  if (!months.length) return null
  return divideRounded(Math.max(0, sum(months.map((month) => everydayIn(data, month)))), months.length)
}

/** Income minus everything committed, before everyday spending, for one coming month. */
export function comingMonth(data: AppData, month: string, today: string) {
  const main = data.mainCurrency
  const committed = commitments(data, month)
  const income = usualIncome(data, month)
  const fixed = commitmentTotal(committed, "fixed")
  const installments = commitmentTotal(committed, "installment")
  const goals = sum(
    data.goals.map((goal) =>
      centsIn({ cents: goalAmountIn(goal, month, today), currency: goal.monthly.currency }, main, data.rate),
    ),
  )
  return { month, income, fixed, installments, goals, before: income - fixed - installments - goals }
}

export const comingMonths = (data: AppData, today: string, count = 9) =>
  Array.from({ length: count }, (_, i) => comingMonth(data, addMonths(monthOf(today), i + 1), today))

/** The month's everyday money, before anything is spent. */
export const availableIn = (summary: MonthSummary) => summary.income + summary.freed - summary.fixed - summary.installments - summary.goals

/** How much of the month's everyday money is left, 0 to 100. The water line, circle and marigold bar all use it. */
export function levelLeft(summary: MonthSummary): number | null {
  if (summary.state === "noIncome") return null
  const available = availableIn(summary)
  if (summary.left <= 0 || available <= 0) return 0
  return Math.min(100, divideDown(summary.left * 100, available))
}

/** What is left to pay on every active installment, in the main currency. */
export const stillToPay = (data: AppData, today: string) =>
  sum(
    data.installments
      .filter((installment) => hasStarted(installment, today))
      .map((installment) => {
        const open = leftToPay(installment)
        return centsIn(open, data.mainCurrency, data.rate)
      }),
  )

/** A fixed cost whose day has passed isn't next, whether or not a bank said it was paid. */
const isNext = (today: string) => (c: Commitment) => c.kind === "installment" || c.date >= today

/** Unpaid fixed costs and installments until the end of next month, earliest first. */
export const nextPayments = (data: AppData, today: string) => [
  ...unpaidCommitments(data, monthOf(today)).filter(isNext(today)),
  ...unpaidCommitments(data, addMonths(monthOf(today), 1)),
]

const SOON_DAYS = 3

/** Payments from today until 3 days from now. */
export const paymentsSoon = (data: AppData, today: string) =>
  nextPayments(data, today).filter((c) => c.date >= today && daysBetween(today, c.date) <= SOON_DAYS)

/** "Electricity, €62.00, is due on 22 March." Null when there is nothing, or when the person turned it off. */
export function soonText(data: AppData, today: string): string | null {
  const soon = data.notifications.payments ? paymentsSoon(data, today) : []
  const [first] = soon
  if (!first) return null
  const total = format(sum(soon.map((c) => c.cents)), data.mainCurrency)
  if (soon.length > 1) return messages.paymentsSoon(soon.length, total)
  return first.date === today ? messages.paymentToday(first.name, total) : messages.paymentSoon(first.name, total, dayAndMonth(first.date))
}

// ---------- Caps ----------

export type CapStatus = {
  categoryId: string
  cap: number
  spent: number
  /** Negative when over. */
  left: number
  state: "fine" | "close" | "over"
}

const capMoved = (data: AppData, categoryId: string, month: string) =>
  sum(
    data.capMoves
      .filter((move) => move.month === month)
      .map((move) => {
        const cents = centsIn(move.amount, data.mainCurrency, data.rate)
        return move.to === categoryId ? cents : move.from === categoryId ? -cents : 0
      }),
  )

export function capStatus(data: AppData, categoryId: string, month: string): CapStatus | null {
  const cap = data.caps.find((c) => c.categoryId === categoryId && isActiveIn(c, month))
  if (!cap) return null
  // Lowered after it gave some away: never below zero.
  const amount = Math.max(0, centsIn(cap.amount, data.mainCurrency, data.rate) + capMoved(data, categoryId, month))
  const spent = Math.max(0, spentByCategory(data, month).get(categoryId) ?? 0)
  const state = spent > amount ? "over" : spent * 100 >= amount * CAP_CLOSE_PERCENT ? "close" : "fine"
  return { categoryId, cap: amount, spent, left: amount - spent, state }
}

/** Sets a cap from this month on. Past months keep theirs. */
export function setCap(data: AppData, categoryId: string, amount: Money, month: string): AppData {
  const kept = data.caps.flatMap((cap): Cap[] => {
    if (cap.categoryId !== categoryId || !isActiveIn(cap, month)) return [cap]
    return cap.from < month ? [{ ...cap, until: addMonths(month, -1) }] : []
  })
  return { ...data, caps: [...kept, { categoryId, amount, from: month }] }
}

/** Ends a cap this month. Past months keep theirs, and what moved to or from it this month goes back. */
export function removeCap(data: AppData, categoryId: string, month: string): AppData {
  return {
    ...data,
    caps: data.caps.flatMap((cap): Cap[] => {
      if (cap.categoryId !== categoryId || !isActiveIn(cap, month)) return [cap]
      return cap.from < month ? [{ ...cap, until: addMonths(month, -1) }] : []
    }),
    capMoves: data.capMoves.filter((move) => move.month !== month || (move.from !== categoryId && move.to !== categoryId)),
  }
}

/** This month's caps, in the order of the categories. */
export const capsIn = (data: AppData, month: string): CapStatus[] => data.categories.flatMap((c) => capStatus(data, c.id, month) ?? [])

/** What was moved here from other caps this month. Below zero when it gave more than it got. */
export const movedInto = (data: AppData, categoryId: string, month: string) => capMoved(data, categoryId, month)

/** Average spending in one category over the last 3 full months: a guide for its cap. Null with no history. */
export function usualIn(data: AppData, categoryId: string, today: string): number | null {
  const months = Array.from({ length: USUAL_SPENDING_MONTHS }, (_, i) => addMonths(monthOf(today), -1 - i)).filter((month) =>
    data.expenses.some((e) => expenseMonth(e) === month && everydayParts(e, data.mainCurrency).length > 0),
  )
  if (!months.length) return null
  return divideRounded(sum(months.map((month) => Math.max(0, spentByCategory(data, month).get(categoryId) ?? 0))), months.length)
}

/** "You've already spent €92.00 here this month." A cap this low is allowed. */
export function capWarning(data: AppData, categoryId: string, amount: Money, month: string): string | null {
  const spent = spentByCategory(data, month).get(categoryId) ?? 0
  return spent > centsIn(amount, data.mainCurrency, data.rate)
    ? messages.capBelowSpent(format(spent, data.mainCurrency))
    : null
}

/** Other caps with something left to give. Empty means: offer to raise the cap or leave it. */
export function capsWithRoom(data: AppData, categoryId: string, month: string): CapStatus[] {
  return data.caps
    .filter((cap) => cap.categoryId !== categoryId && isActiveIn(cap, month))
    .flatMap((cap) => capStatus(data, cap.categoryId, month) ?? [])
    .filter((status) => status.left > 0)
}

/** Moves part of one cap to another, for this month only. Null when there isn't enough room. */
export function moveCap(data: AppData, from: string, to: string, cents: number, month: string): AppData | null {
  const source = capStatus(data, from, month)
  if (!source || !capStatus(data, to, month) || from === to || cents <= 0 || cents > source.left) return null
  const move = { month, from, to, amount: { cents, currency: data.mainCurrency } }
  return { ...data, capMoves: [...data.capMoves, move] }
}

// ---------- One message per expense ----------

export type AfterExpense = { text: string; action?: "seeWhatChanged" | "moveFromAnother"; categoryId?: string }

/** One message only: the first that applies (SDD section 8). The expense is already in `data`. */
export function messageAfter(data: AppData, expense: Expense, today: string): AfterExpense {
  const main = data.mainCurrency
  const money = (cents: number) => format(cents, main)
  const month = expenseMonth(expense)

  if (expense.kind === "transfer") return { text: messages.ownTransfer }
  if (month < monthOf(today)) return { text: messages.addedToMonth(monthName(month)) }
  if (expense.kind === "refund") {
    const original = format(expense.paid.cents, expense.paid.currency)
    return { text: messages.refund(original, expense.merchantAlias ?? expense.merchant) }
  }

  const summary = monthSummary(data, today)
  const hasIncome = summary.state !== "noIncome"
  if (summary.state === "over") {
    const over = -summary.left
    const helper = data.goals.find((goal) =>
      data.goalDeposits.some(
        (d) => d.goalId === goal.id && d.month === month && centsIn(d.amount, main, data.rate) >= over,
      ),
    )
    return {
      text: helper ? messages.monthOverGoal(money(over), helper.short ?? helper.name) : messages.monthOver(money(over)),
      action: "seeWhatChanged",
    }
  }

  const order = { over: 0, close: 1, fine: 2 }
  const cap = everydayParts(expense, main)
    .flatMap((part) => (data.notifications.limits && part.categoryId ? (capStatus(data, part.categoryId, month) ?? []) : []))
    .sort((a, b) => order[a.state] - order[b.state])[0]
  if (cap) {
    const name = data.categories.find((c) => c.id === cap.categoryId)?.name ?? ""
    if (cap.state === "over") {
      const over = money(-cap.left)
      const text = hasIncome ? messages.capOver(over, name, money(summary.left)) : messages.capOverNoIncome(over, name)
      return { text, action: "moveFromAnother", categoryId: cap.categoryId }
    }
    if (cap.left === 0) {
      return {
        text: hasIncome ? messages.capNothingLeft(name, money(summary.left)) : messages.capNothingLeftNoIncome(name),
      }
    }
    return { text: messages.capLeft(money(cap.left), name) }
  }
  return { text: hasIncome ? messages.leftThisMonth(money(summary.left)) : messages.spentThisMonth(money(summary.spent)) }
}

// ---------- Main currency ----------

export type CurrencyPreview = { name: string; before: Money; after: Money }

/** Caps and goals convert at today's rate. Expenses keep their own amount and rate. */
export function changeMainCurrency(data: AppData, to: Currency): { data: AppData; preview: CurrencyPreview[] } {
  const turn = (money: Money) => convert(money, to, data.rate)
  const isCurrent = (cap: Cap) => cap.until === undefined
  const preview = [
    ...data.caps.filter(isCurrent).map((cap) => ({
      name: data.categories.find((c) => c.id === cap.categoryId)?.name ?? "",
      before: cap.amount,
      after: turn(cap.amount),
    })),
    ...data.goals.map((goal) => ({ name: goal.name, before: goal.target, after: turn(goal.target) })),
  ]
  return {
    preview,
    data: {
      ...data,
      mainCurrency: to,
      caps: data.caps.map((cap) => ({ ...cap, amount: turn(cap.amount) })),
      capMoves: data.capMoves.map((move) => ({ ...move, amount: turn(move.amount) })),
      goals: data.goals.map((g) => ({ ...g, target: turn(g.target), saved: turn(g.saved), monthly: turn(g.monthly) })),
      goalDeposits: data.goalDeposits.map((deposit) => ({ ...deposit, amount: turn(deposit.amount) })),
      ...(data.goalReleases ? { goalReleases: data.goalReleases.map((release) => ({ ...release, amount: turn(release.amount) })) } : {}),
    },
  }
}
