import { ChevronDown, CircleHelp, MessageCircleQuestionMark, SendHorizontal, Sparkles } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import { Say } from "../components/amounts"
import { Button, ButtonLink, EmptyState } from "../components/controls"
import { SearchField, TextField } from "../components/fields"
import { submit } from "../components/forms"
import { MenuRow, SubPage } from "../components/pages"
import { today } from "../config/demo"
import { messages } from "../content/messages"
import { questionGroups, questions, type Question } from "../content/questions"
import { answer, searchQuestions, type ChatTurn } from "../logic/assistant"
import { useApp } from "../state/store"
import { useTitle } from "./Shell"

export function Help() {
  useTitle("Help")
  return (
    <SubPage title="Help" back="/account">
      <ul>
        <MenuRow icon={MessageCircleQuestionMark} name="FAQ" detail={messages.faqHow} to="/help/questions" />
        <MenuRow icon={Sparkles} name="AI Agent help" detail={messages.assistantHow} to="/help/assistant" />
      </ul>
    </SubPage>
  )
}

// ---------- FAQ (UC-43) ----------

export function Faq() {
  useTitle("FAQ")
  const [search, setSearch] = useState("")
  const searching = search.trim() !== ""
  const found = searching ? searchQuestions(search) : questions
  const groups = questionGroups
    .map((group) => ({ ...group, questions: group.questions.filter((q) => found.includes(q)) }))
    .filter((group) => group.questions.length > 0)
  return (
    <SubPage title="FAQ" back="/help">
      <div className="filters">
        <SearchField label="Search" placeholder="Such as refund or goal" value={search} onSearch={setSearch} />
        <p role="status" className={searching && found.length ? "found" : "spoken"}>
          {searching && messages.questionsFound(found.length)}
        </p>
      </div>
      {groups.map((group) => (
        <section className="group" key={group.name} aria-label={group.name}>
          <h2>{group.name}</h2>
          <ul>
            {group.questions.map((question) => (
              <OneQuestion key={question.id} question={question} />
            ))}
          </ul>
        </section>
      ))}
      {!found.length && (
        <EmptyState text={messages.noQuestions}>
          <Button onClick={() => setSearch("")}>Clear search</Button>
        </EmptyState>
      )}
      <section className="group" aria-label="More help">
        <h2>Didn't find it?</h2>
        <ButtonLink to="/help/assistant">Ask in your own words</ButtonLink>
      </section>
    </SubPage>
  )
}

function OneQuestion({ question: { question, answer, link } }: { question: Question }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <li className="question">
      <h3>
        <button type="button" className="row row-link row-button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span className="row-words">{question}</span>
          <ChevronDown className="icon turns" aria-hidden="true" />
        </button>
      </h3>
      <div className="question-answer" id={id} hidden={!open}>
        <p>{answer}</p>
        {link && (
          <ButtonLink look="text" to={link.to}>
            {link.label}
          </ButtonLink>
        )}
      </div>
    </li>
  )
}

// ---------- AI Agent help (UC-44), simulated ----------

const WAIT_MS = 600
const starters = ["How much do I have left?", "Why is it different from my bank balance?", "How can I have more money left each month?"]

export function Assistant() {
  const { data, chat, setChat } = useApp()
  useTitle("AI Agent help")
  const [typed, setTyped] = useState("")
  const [missing, setMissing] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const end = useRef<HTMLDivElement>(null)
  // The answer still arrives when the person leaves before it does.
  const arrive = useRef<(() => void) | null>(null)
  useEffect(() => () => arrive.current?.(), [])

  // Only the app scrolls: scrollIntoView would also move the page around a frame (EC-53).
  const scrollToEnd = () =>
    requestAnimationFrame(() => {
      const box = end.current?.closest(".scroller")
      if (box) box.scrollTop = box.scrollHeight
    })

  // A long answer is read from its start, with the question above it.
  const scrollToAnswer = () =>
    requestAnimationFrame(() => {
      const box = end.current?.closest(".scroller")
      const before = [...(box?.querySelectorAll(".turn-you") ?? [])].at(-1)?.previousElementSibling
      if (box && before) box.scrollTop += before.getBoundingClientRect().bottom - box.getBoundingClientRect().top
    })

  const ask = (question: string) => {
    const text = question.trim()
    if (waiting) return
    if (!text) {
      setMissing(true)
      return field.current?.focus()
    }
    const asked = [...chat, { from: "you" as const, text }]
    setChat(asked)
    setTyped("")
    setMissing(false)
    setWaiting(true)
    field.current?.focus({ preventScroll: true })
    scrollToEnd()
    arrive.current = () => {
      arrive.current = null
      setChat([...asked, { from: "assistant", ...answer(text, data, today()) }])
      setWaiting(false)
    }
    window.setTimeout(() => {
      arrive.current?.()
      scrollToAnswer()
    }, WAIT_MS)
  }

  return (
    <SubPage title="AI Agent help" back="/help">
      <p className="quiet-line">
        <CircleHelp className="icon" aria-hidden="true" />
        {messages.assistantIs}
      </p>
      <div className="chat" role="log" aria-label="Conversation" aria-busy={waiting}>
        <Turn from="assistant" text={messages.assistantHello} />
        {chat.map((turn, i) => (
          <Turn key={i} {...turn} onAsk={i === chat.length - 1 && !waiting ? ask : undefined} />
        ))}
        {waiting && <p className="chat-waiting">{messages.assistantLooking}</p>}
      </div>
      {!chat.length && (
        <ul className="choices" aria-label="Questions to start with">
          {starters.map((question) => (
            <li key={question}>
              <Button onClick={() => ask(question)}>{question}</Button>
            </li>
          ))}
        </ul>
      )}
      <form className="page-form" onSubmit={submit(() => ask(typed))} noValidate>
        <TextField
          ref={field}
          label="Your question"
          maxLength={300}
          enterKeyHint="send"
          value={typed}
          problem={missing && !typed.trim() ? messages.questionMissing : null}
          onChange={(event) => setTyped(event.target.value)}
        />
        <div className="sheet-end">
          <Button look="main" type="submit" aria-disabled={waiting}>
            <SendHorizontal className="icon" aria-hidden="true" />
            Ask
          </Button>
        </div>
      </form>
      <div ref={end} />
    </SubPage>
  )
}

function Turn({ onAsk, ...turn }: ChatTurn & { onAsk?: ((question: string) => void) | undefined }) {
  if (turn.from === "you") {
    return (
      <div className="turn turn-you">
        <p>
          <span className="spoken">You: </span>
          {turn.text}
        </p>
      </div>
    )
  }
  return (
    <div className="turn">
      <div className="turn-words">
        <p>
          <span className="spoken">Assistant: </span>
          <Say>{turn.text}</Say>
        </p>
        {turn.points && (
          <ul className="points">
            {turn.points.map((point) => (
              <li key={point}>
                <Say>{point}</Say>
              </li>
            ))}
          </ul>
        )}
      </div>
      {turn.link && (
        <ButtonLink look="text" to={turn.link.to}>
          {turn.link.label}
        </ButtonLink>
      )}
      {turn.ask && onAsk && (
        <ul className="choices" aria-label="Questions to go on with">
          {turn.ask.map((question) => (
            <li key={question}>
              <Button onClick={() => onAsk(question)}>{question}</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
