import { messages } from "../content/messages"
import { questions, type Question } from "../content/questions"
import { liveAnswers, makeRoom, MORE_LEFT, spendLess, spentIn, type Advice } from "./advice"
import { capStatus, monthSummary, nextPayments, perDayText, spentByCategory, spentText } from "./budget"
import { addMonths, dayAndMonth, monthName, monthOf } from "./dates"
import { goalLine } from "./goals"
import { format } from "./money"
import type { AppData } from "./types"

// The simulated assistant in Help, and the search in the FAQ. No AI is called: it compares words.

/** Its words, sometimes with a list, a link, and questions to go on with. */
export type Reply = Advice

export type ChatTurn = { from: "you"; text: string } | ({ from: "assistant" } & Reply)

/** Words that say nothing about the subject. */
const EMPTY = new Set(
  ("a about am an and any are as at be been being but by can could did do does doing for from get give go got had has have " +
    "hello hey hi how i if im in into is it its ive just know like me more my need of on or our please really show so some " +
    "tell than that the their them then there these they this to too use using want was way we were what whats when where which " +
    "who why will with would you your dont app afterall thing things").split(" "),
)

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/['’]/g, "")
    // "It won't connect" says the most with its "won't".
    .replace(/\b(cant|cannot|wont|doesnt|didnt|isnt)\b/g, "failed")

/** "categories" and "category", "saving" and "saved" become the same word. */
function stem(word: string): string {
  if (word.length < 4) return word
  const short = word
    .replace(/ies$/, "y")
    .replace(/(ss|x|ch|sh)es$/, "$1")
    .replace(/([^su])s$/, "$1")
    .replace(/(ing|ed)$/, (end, _match, at: number) => (at >= 3 ? "" : end))
  return short.length > 3 ? short.replace(/([^aeiouls])\1$/, "$1").replace(/e$/, "") : short
}

export const wordsOf = (text: string): string[] => [
  ...new Set((plain(text).match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => !EMPTY.has(word)).map(stem)),
]

type Known = { question: Question; strong: Set<string>; weak: Set<string> }
const known: Known[] = questions.map((question) => ({
  question,
  strong: new Set(wordsOf(`${question.question} ${question.words}`)),
  weak: new Set(wordsOf(question.answer)),
}))

const all = [...new Set(known.flatMap(({ strong, weak }) => [...strong, ...weak]))]

/** A word used in few questions says more than one used in many. */
const weight = (word: string) => Math.log(1 + known.length / Math.max(1, known.filter(({ strong }) => strong.has(word)).length))

/** One letter wrong, missing or extra. */
function isNear(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let start = 0
  while (start < Math.min(a.length, b.length) && a[start] === b[start]) start++
  const [restA, restB] = [a.slice(start), b.slice(start)]
  return restA.slice(1) === restB.slice(1) || restA.slice(1) === restB || restA === restB.slice(1)
}

const NEAR_FROM = 5
const corrected = (word: string) =>
  word.length < NEAR_FROM || all.includes(word) ? word : (all.find((other) => other.length >= NEAR_FROM && isNear(word, other)) ?? word)

/** The best questions first, with the share of what was asked that each one covers. */
function ranked(text: string) {
  const asked = wordsOf(text).map(corrected)
  const total = asked.reduce((sum, word) => sum + weight(word), 0)
  if (!total) return []
  return known
    .map(({ question, strong, weak }) => {
      const score = asked.reduce((sum, word) => sum + (strong.has(word) ? weight(word) : weak.has(word) ? weight(word) / 3 : 0), 0)
      return { question, share: score / total }
    })
    .filter(({ share }) => share > 0)
    .sort((a, b) => b.share - a.share)
}

const SURE = 0.5
const CLOSEST = 3

/** The search field in the FAQ: every word has to be there, also while it is still being typed. */
export function searchQuestions(text: string): Question[] {
  const asked = (plain(text).match(/[\p{L}\p{N}]+/gu) ?? []) as string[]
  return questions.filter((q) => {
    const inside = plain(`${q.question} ${q.answer} ${q.words}`)
    return asked.every((word) => inside.includes(word) || inside.includes(stem(word)))
  })
}

// ---------- From their own numbers ----------

const has = (text: string, pattern: RegExp) => pattern.test(text)

function fromNumbers(text: string, data: AppData, today: string): Reply | null {
  const asked = plain(text)
  const main = data.mainCurrency
  const month = monthOf(today)
  const mentions = (name: string) => {
    const words = wordsOf(name)
    const said = wordsOf(text)
    return words.length > 0 && words.every((word) => said.includes(word))
  }
  const category = data.categories.find((c) => mentions(c.name))
  const wantsLess = has(asked, LESS) || has(asked, /\b(how much|what) should i spend\b/)
  if (category && wantsLess && !has(asked, /\blimits?\b/)) return spendLess(data, category, today)

  const isHow = has(asked, /\b(how do|how can|how does|how is .* (calculated|worked)|why|what happens|what does|can i (create|change|delete|set|add|move))\b/)
  if (isHow) return null

  if (has(asked, /\b(how much|left|spent|spend|spending|remaining|over|limit)\b/)) {
    if (category) {
      const cap = capStatus(data, category.id, month)
      const spent = spentText(spentByCategory(data, month).get(category.id) ?? 0, main)
      const limit = cap && (cap.left < 0 ? messages.over(format(-cap.left, main)) : messages.left(format(cap.left, main)))
      return {
        text: limit ? messages.assistantCategory(category.name, spent, limit) : messages.assistantCategory(category.name, spent, null),
        link: { to: `/spending?category=${category.id}`, label: "See its expenses" },
      }
    }
  }

  // "How is my Japan goal going?": the short name is enough.
  const goal = data.goals.find((g) => mentions(g.name) || (g.short && wordsOf(g.short).some((word) => wordsOf(text).includes(word))))
  if (goal) return { text: messages.assistantGoal(goal.name, goalLine(goal, today)), link: { to: `/budget/goal/${goal.id}`, label: "Open goal" } }

  if (has(asked, /\b(next (payment|bill)|whats? (is )?(due|coming up|next)|upcoming|bills? (due|next|coming))\b/)) {
    const [next] = nextPayments(data, today)
    const link = { to: "/coming-up", label: "Open Coming up" }
    return next
      ? { text: messages.assistantNext(next.name, format(next.cents, main), dayAndMonth(next.date)), link }
      : { text: messages.assistantNoNext, link }
  }

  // "What did I spend in February?": the latest one that is over.
  if (has(asked, /\b(spend|spent|spending)\b/)) {
    const past = Array.from({ length: 12 }, (_, i) => addMonths(month, -1 - i)).find((m) => has(asked, new RegExp(`\\b${plain(monthName(m))}\\b`)))
    const spent = past && past.slice(5) !== month.slice(5) ? spentIn(data, today, past) : null
    if (spent) return spent
  }

  if (has(asked, /\b(how much|what)\b.*\b(left|remaining|spend|available)\b|\bam i over\b/)) {
    const summary = monthSummary(data, today)
    const link = { to: "/budget", label: "Open Budget" }
    if (summary.state === "noIncome") return { text: messages.assistantNoIncome, link: { to: "/settings/income", label: "Open Income" } }
    return summary.state === "over"
      ? { text: messages.assistantOver(format(-summary.left, main)), link }
      : { text: messages.assistantLeft(format(summary.left, main), perDayText(summary, main)), link }
  }
  return null
}

/** The answer of the FAQ, with their own amounts when there are any. */
function fromFaq({ id, answer: text, link }: Question, data: AppData, today: string): Reply {
  return liveAnswers[id]?.(data, today) ?? { text, ...(link ? { link } : {}) }
}

/** Spending less, in any words. */
const LESS = /\b(spend(ing)? less|less on|cut(ting)?( back| down)?|reduc(e|ing)|lower|decrease|trim|optimi[sz](e|ing)|sav(e|ing) (money )?on|cheaper)\b/
/** Wanting more left over, whatever it is for. */
const MORE =
  /\b(optimi[sz](e|ing)|free up|make room|more (money|cash)|(have|keep) more (left|over|at the end)|(save|invest) more|spend(ing)? too much|(in|for) each category|spend(ing)? less|cut(ting)? (back|down)|(cut|reduc(e|ing)|lower|trim) (\w+ )?(costs?|spending|expenses?|budget)|(costs?|expenses?|what|where) (can|should|could|do) i (cut|reduce|save))\b/
const INVEST = /\b(invest(ing|ments?)?|stocks?|shares|etfs?|crypto|bitcoin)\b/
/** "How much can I invest?" is about the budget. "What should I invest in?" isn't. */
const HOW_MUCH_TO_INVEST = /\bhow much\b.*\b(can|could|should|do) i\b.*\binvest|\b(money|enough|left|something|budget)\b.*\b(for|to) (invest|stocks?|shares|crypto|bitcoin)/
const TO_INVEST_IN = /\b(what|which|where)\b.*\b(should|can|could|do|to)\b.*\binvest|\binvest in\b|\b(which|what|best|good) (stocks?|shares|etfs?|crypto|investments?)\b/
/** What it can't advise on. Putting money aside for it is a goal. */
const NOT_OURS = /\b(mortgage|tax(es)?|borrow|(take|get) (out )?a loan)\b/

/** What the assistant says. It gives options for the budget, never says whether to buy something, and gives no investment advice. */
export function answer(text: string, data: AppData, today: string): Reply {
  const asked = plain(text)
  // One of the questions it offered itself, or one copied from the FAQ.
  const same = questions.find((q) => plain(q.question) === asked)
  if (same) return fromFaq(same, data, today)

  const invest = has(asked, INVEST)
  if ((invest && has(asked, TO_INVEST_IN)) || (has(asked, NOT_OURS) && !has(asked, /\b(aside|sav(e|ing)|bill|failed|behind)\b/))) {
    return { text: messages.assistantNoInvesting, ask: [MORE_LEFT] }
  }
  const moreLeft = questions.find((q) => q.question === MORE_LEFT)
  if (invest) {
    const room = (has(asked, MORE) || has(asked, HOW_MUCH_TO_INVEST)) && moreLeft
    if (!room) return { text: messages.assistantNoInvesting, ask: [MORE_LEFT] }
    return makeRoom(data, today, true) ?? { ...fromFaq(room, data, today), text: `${messages.roomForInvesting} ${room.answer}` }
  }
  if (!has(asked, /\bhow much should i\b/) && has(asked, /\b(should i (buy|get|spend)|can i afford|could i afford|worth (it|buying))\b/)) {
    return { text: messages.assistantNoAdvice, link: { to: "/coming-up/try", label: "Try a purchase" } }
  }
  const mine = fromNumbers(text, data, today)
  if (mine) return mine

  const found = ranked(text)
  const [best] = found
  // Fixed costs have their own answer.
  if (moreLeft && has(asked, MORE) && !has(asked, /\b(fixed|bills?|subscriptions?|income|limits?)\b/)) return fromFaq(moreLeft, data, today)
  if (best && best.share >= SURE) return fromFaq(best.question, data, today)
  if (!wordsOf(text).length || !best) {
    if (has(asked, /\b(thanks|thank you|thx|merci|great)\b/)) return { text: messages.assistantThanks }
    if (has(asked, /^\W*(hi|hello|hey|good (morning|afternoon|evening))\b/)) return { text: messages.assistantHello }
  }
  return found.length
    ? { text: messages.assistantUnknown, ask: found.slice(0, CLOSEST).map(({ question }) => question.question) }
    : { text: messages.assistantNothing, link: { to: "/help/questions", label: "Open FAQ" } }
}
