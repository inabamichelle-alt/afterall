// Project page V3: Afterall. Paste this whole file into a new Framer code file named AfterallCase.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { addPropertyControls, ControlType, Link, RenderTarget } from "framer"

type Images = Record<
    "home" | "expense" | "plan" | "coming" | "budget" | "empty" | "offline" | "large" | "a" | "b" | "c" | "before" | "after" | "poster",
    string
>
interface P {
    im: Images
}
interface Props {
    pictures?: Partial<Record<keyof Images, { src?: string; alt?: string }>>
    /** Address of the working app */
    app?: string
    homeLink: string
    workLink: string
    playgroundLink: string
    black: string
    white: string
    accent: string
    resultFont: CSSProperties
    bodyFont: CSSProperties
    boldFont: CSSProperties
    style?: CSSProperties
}

const APP = "https://afterall-app.vercel.app"
/** The size the app is drawn at, before it is made larger or smaller to fit its phone */
const APP_WIDTH = 393

const css = `
.sv{--xl:80px;--h1:48px;--h2:32px;--h2l:1.2;--h3:20px;--p:14px;--pl:1.7;--s:11px;--r:18px;--gap:20px;--pad:clamp(20px,2.4cqw,34px);--v:clamp(64px,8cqw,120px);--spring:cubic-bezier(.2,1.8,.4,1);container:pg/inline-size;background:var(--w);color:var(--k);font:var(--body-w) 14px/1.7 var(--body)}
.sv *{box-sizing:border-box;min-width:0}
.sv-in{font-size:var(--p);line-height:var(--pl)}
.sv :is(h1,h2,h3,p,ul,ol,dl,dd,figure){margin:0;padding:0;list-style:none;font-weight:inherit;font-size:inherit}
.sv a{color:inherit}
.sv button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;text-align:left}
.sv :focus-visible{outline:2px solid currentColor;outline-offset:3px}
.sv img{display:block;width:100%;height:auto}
.sv .xl{font:var(--result-w) var(--xl)/1.05 var(--result);letter-spacing:-.02em;font-stretch:108%}
.sv .h2{font:var(--bold-w) var(--h2)/var(--h2l) var(--bold);letter-spacing:-.01em;text-wrap:balance}
.sv .h3{font:var(--bold-w) var(--h3)/1.3 var(--bold);letter-spacing:-.01em;text-wrap:balance}
.sv .lead{font:var(--body-w) var(--h3)/1.4 var(--body);text-wrap:pretty}
.sv .label{display:block;font:var(--bold-w) var(--s)/1.3 var(--bold)}
.sv b{font-family:var(--bold);font-weight:var(--bold-w)}
.sv section{--bg:var(--w);--ink:var(--k);padding:var(--v) var(--pad);background:var(--bg);color:var(--ink);scroll-margin-top:50px}
.sv .dk{--bg:var(--k);--ink:var(--w)}
.sv .ac{--bg:var(--a);--ink:var(--w)}
.sv h1.xl{user-select:none;-webkit-user-select:none}
.sv-w{display:inline-block;white-space:nowrap}
.sv-c{display:inline-block;will-change:transform}
.sv-back{display:inline-block;padding:11px 0;margin-bottom:14px;font-family:var(--bold);font-weight:var(--bold-w);text-decoration:none}
.sv-back:hover{text-decoration:underline;text-underline-offset:4px}
.sv-nexts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:var(--gap);margin-top:clamp(24px,3cqw,44px)}
.sv a.sv-next{position:relative;overflow:hidden;isolation:isolate;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:clamp(20px,3cqw,36px);border:1.5px solid var(--k);border-radius:20px;text-decoration:none;transition:color .35s}
.sv-next::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--k);clip-path:circle(0 at 92% 50%);transition:clip-path .7s cubic-bezier(.65,0,.15,1)}
.sv a.sv-next:is(:hover,:focus-visible){color:var(--w)}
.sv-next:is(:hover,:focus-visible)::before{clip-path:circle(150% at 92% 50%)}
.sv-go{flex:none;width:clamp(48px,5cqw,72px);aspect-ratio:1;border-radius:50%;background:var(--k);color:var(--w);display:grid;place-items:center;transition:background .35s,color .35s}
.sv-next:is(:hover,:focus-visible) .sv-go{background:var(--w);color:var(--k)}
.sv h1.xl{margin:12px 0 0}
.sv-small{display:none}
.sv .sv-link{display:inline-block;padding:9px 0;font-family:var(--bold);font-weight:var(--bold-w);line-height:1.4;text-decoration:none}
.sv .sv-link:hover{text-decoration:underline;text-underline-offset:4px}
.sv .sv-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;min-height:52px;padding:0 28px;border:1.5px solid #fff;border-radius:99px;background:var(--k);color:#fff;font-family:var(--bold);font-weight:var(--bold-w);text-decoration:none;white-space:nowrap;transition:transform .45s var(--spring)}
.sv .sv-play.round{width:80px;height:80px;padding:0}
.sv .sv-play:hover{transform:translate(-50%,-50%) scale(1.07)}
.sv .label{text-transform:uppercase}
.sv-gap{margin-top:14px!important}
.sv-cap{margin-top:12px!important}
.sv-cols3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px clamp(28px,4cqw,64px);margin-top:clamp(24px,3cqw,44px)!important}
.sv section.flat{padding-top:0}
.sv .sv-links{font-family:var(--bold);font-weight:var(--bold-w)}
.sv-links a{display:inline-block;padding:9px 0;line-height:1.4;text-decoration:none}
.sv-links a:hover{text-decoration:underline;text-underline-offset:4px}
.ph{background:#0a0a0a;border-radius:15% / 7%;padding:2.6%;width:100%;max-width:290px}
.sv .ph img{aspect-ratio:393/846;object-fit:cover;object-position:top;border-radius:12.4% / 5.8%}
.dk .ph{box-shadow:0 0 0 1.5px #fff}
.sv-dots{display:flex;margin:4px 0 0 -16px}
.sv .sv-dots button{width:44px;height:44px;padding:0;border:0;background:none;display:grid;place-items:center}
.sv-dots button::before{content:"";width:12px;height:12px;border-radius:50%;border:1.5px solid var(--ink);transition:background .25s,transform .45s var(--spring)}
.sv-dots button:hover::before{transform:scale(1.25)}
.sv-dots button[aria-pressed=true]::before{background:var(--ink)}
.af-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px clamp(28px,5cqw,80px)}
.af-two>div>p+p{margin-top:12px}
.sv .af-top{padding-top:92px;padding-bottom:clamp(32px,3.6cqw,52px)}
.af-top .af-two{grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);margin-top:clamp(18px,2.2cqw,30px)}
.sv .af-stage{--pw:clamp(290px,30cqw,380px);display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:40px clamp(28px,6cqw,110px);padding-top:clamp(28px,3.4cqw,48px);padding-bottom:clamp(28px,3.4cqw,48px);background:linear-gradient(90deg,var(--k) calc(100% - var(--pad) - var(--pw)/2),var(--a) 0)}
.af-try{display:grid;margin-top:clamp(20px,2.4cqw,36px)!important;border-bottom:1.5px solid #fff}
.af-try li{display:flex;align-items:baseline;gap:18px;padding:clamp(14px,1.6cqw,24px) 0;border-top:1.5px solid #fff}
.af-try li>.h3{flex:none;width:.8em}
.sv .af-try p{margin-top:4px}
.sv .af-note{margin-top:20px}
.af-live{position:relative;width:var(--pw)}
.af-phone{padding:calc(var(--pw)*.025);border-radius:calc(var(--pw)*.145);background:#0a0a0a;box-shadow:0 0 0 1.5px #fff}
.af-glass{position:relative;aspect-ratio:393/846;border-radius:calc(var(--pw)*.12);overflow:hidden;background:#e1ecf4}
.af-real{position:absolute;left:0;top:0;width:393px;height:846px;transform-origin:0 0}
.af-real iframe{display:block;width:100%;height:100%;border:0;color-scheme:light}
.sv .af-glass>img{position:absolute;inset:0;height:100%;object-fit:cover}
.sv .af-start{display:none;position:absolute;inset:0;align-items:end;justify-content:center;padding:0 0 28px;border:0;background:none;text-decoration:none}
.sv .af-start:disabled{cursor:progress}
.sv .af-start.always{display:flex}
.af-start span{display:grid;place-items:center;min-height:48px;padding:0 24px;border:1.5px solid #fff;border-radius:99px;background:var(--k);color:#fff;font-family:var(--bold);font-weight:var(--bold-w)}
.af-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:36px clamp(20px,2.4cqw,36px);margin-top:clamp(28px,3.6cqw,52px)!important}
.sv .af-tiles .h3{margin:18px 0 8px;text-wrap:wrap}
.af-pic{height:clamp(200px,19cqw,300px);border-radius:var(--r);border:1.5px solid var(--k);overflow:hidden;display:grid;place-items:center;background:#e1ecf4;color:#12263a}
.af-pic.blue{background:var(--a);color:#fff}
.af-pic.phone{align-items:start;padding-top:28px}
.af-pic .ph{width:56%;padding:5px;border-radius:26px}
.sv .af-pic .ph img{border-radius:21px}
.sv .af-big{font:var(--bold-w) var(--xl)/1 var(--bold);letter-spacing:-.02em}
.af-sizes{display:flex;align-items:baseline;gap:.35em;font:var(--bold-w) 16px/1 var(--bold)}
.af-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px clamp(20px,5cqw,80px);margin-top:clamp(24px,3cqw,44px)!important}
.sv .af-under{margin-top:clamp(24px,3cqw,44px)}
.af-row li{display:grid;align-content:start;justify-items:center;text-align:center}
.sv .af-row .h3{margin-top:18px}
.af-map{margin:clamp(24px,3cqw,44px) calc(var(--pad)*-1) 0!important}
.af-map li{padding:clamp(14px,1.4cqw,20px) var(--pad);border-top:1.5px solid var(--k);display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px}
.af-map li:last-child{border-bottom:1.5px solid var(--k)}
.af-map .you{background:var(--a);color:#fff}
.af-fix{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);align-items:center;gap:32px clamp(28px,5cqw,80px)}
.af-fix>div>p+p{margin-top:12px}
.af-bars{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px clamp(16px,2cqw,28px)}
.af-crop{border:1.5px solid #fff;border-radius:var(--r);overflow:hidden}
.sv .af-crop img{aspect-ratio:786/540;object-fit:cover;object-position:top}
.af-end{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:48px clamp(28px,5cqw,80px)}
.af-end>div{display:grid;align-content:start;justify-items:start}
.sv .af-gal,.sv .af-film{width:min(300px,100%);margin-top:clamp(18px,2cqw,28px)}
.af-gal .sv-cap{min-height:3.4em}
.af-reel{position:relative;aspect-ratio:9/16;border-radius:var(--r);overflow:hidden;background:var(--a);box-shadow:0 0 0 1.5px var(--ink)}
.sv .af-reel :is(img,video){display:block;width:100%;height:100%;object-fit:cover}
.sv .af-choice .xl{margin:14px 0 clamp(20px,2.4cqw,36px);font-size:var(--h1);line-height:1.15;text-wrap:balance}
.sv .af-last{padding-top:clamp(24px,2.8cqw,40px);padding-bottom:clamp(24px,2.8cqw,40px)}
@container pg (max-width:1100px){
.sv-in{--xl:48px}
.af-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container pg (max-width:809px){
.sv-in{--xl:44px;--h1:30px;--h2:20px;--h2l:1.4;--h3:15px;--p:12px;--pl:1.5;--s:10px;--pad:16px;--r:14px;--v:56px}
.sv-wide{display:none}
.sv-small{display:inline}
.sv section{scroll-margin-top:78px}
.sv .af-top{padding-top:112px}
.sv .af-two,.sv-cols3,.sv .af-stage,.af-fix,.af-end{grid-template-columns:minmax(0,1fr)}
.sv-links a{padding:12px 0}
.sv .sv-play.round{width:64px;height:64px}
.sv .af-stage{--pw:min(78cqw,320px);justify-items:center;background:linear-gradient(var(--k) 55%,var(--a) 0)}
.af-stage>div:first-child{width:100%}
.sv .af-start{display:flex}
.af-tiles{gap:28px 16px}
.sv .af-tiles .h3{margin:12px 0 6px}
.af-pic{height:150px}
.af-pic .ph{width:76%}
.af-end>div{justify-items:center}
.af-end .h2{justify-self:start}
.sv .af-gal,.sv .af-film{width:240px}
.af-gal .sv-cap{min-height:0}
}
@container pg (max-width:560px){
.sv .af-row{display:flex;gap:16px;margin-inline:calc(var(--pad)*-1)!important;padding:2px calc(50% - 110px) 4px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.af-row::-webkit-scrollbar{display:none}
.af-row li{flex:none;width:220px;scroll-snap-align:center}
}
@media (hover:none){
.sv .af-start{display:flex}
}
@media (prefers-reduced-motion:reduce){
.sv *,.sv *::before,.sv *::after{animation:none!important;transition-duration:.01s!important}
}
`

// ---------- The texts of the page ----------

const T = {
    label: "Claude · Claude Code · Vercel",
    title: "Afterall: a budgeting app for two currencies",
    intro: "A fully functional prototype of a mobile app that answers one question: what can I still spend this month? From the idea to the live app, done with an AI workflow.",
    tools: "Claude and Claude Code with Claude Opus 5.6, deployed on Vercel.",
    /** From the project's time log (TIMEREPORT.md). Never rounded up */
    time: "6 h 37 min in 4 days, my reviews included (from a time log, partly estimated).",
}
const HEADS = {
    live: "Try it: this is the real app",
    idea: "Step 1: The idea",
    sdd: "Step 2: The SDD: rules and edge cases first",
    versions: "Step 3: Three versions, one choice",
    build: "Step 4: Building it in phases",
    fix: "One real problem, solved",
    video: "Video Demo",
    result: "Step 5: The final result",
    choice: "A choice to explain",
    learn: "Key Learnings",
}
const LINK = "Link to the Afterall app ↗"
const TRY = [
    ["Simulate a purchase", "Open Demo at the top of the app and watch what's left change."],
    ["Correct a category", "Choose another one before you save. The app remembers it."],
    ["Try a purchase in 6 payments", "In Coming up, see what each month would look like before you buy."],
]
const DATA = "Everything in the demo is invented: names, banks, shops and amounts."
const IDEA = {
    lead: "Every time I spent money, I opened a spreadsheet.",
    bank: "Banks sort expenses into their own categories, and often get them wrong. So I ended up logging every purchase by hand. It gets harder with two countries, two currencies, and purchases paid over several months.",
    question: "Most budgeting apps then show what was spent. The question I actually have is: what's left?",
    answer: "Afterall shows one calm number: what is left this month after fixed costs, installments, savings and spending. New expenses arrive with a suggested category, and one tap fixes a wrong one.",
}
const SDD = {
    start: "As on Salvia, I started with an SDD (Spec-Driven Design document), created with Claude. This time it listed the use cases and the edge cases before any code was written.",
    what: "It was the single source of truth: the calculations, the sample data, the exact wording of every message, and what each screen shows when it is loading, empty, wrong or full of long content.",
    sizes: "Four font sizes, and never a fifth.",
    sizesWhy: "With so few sizes, the most important number is always the largest thing on the screen.",
    calm: "It has to feel calm.",
    calmWhy: "One main number per screen, plain words and no blame. The app says where you stand. It never says what you should have done.",
    ages: "For people from 20 to 70.",
    agesWhy: "Every screen works with text at 200%, with a keyboard, and with tap areas of at least 48px. Color never carries the meaning alone.",
    edges: "Edge cases, written first.",
    edgesWhy: "Refunds, holds, duplicates, two currencies, late income, installments that end: each one had an ID, so each one could be checked at the end.",
}
const VERSIONS = {
    lead: "I didn't want to choose a look from a description. Claude Code built the three main screens in three versions, with the same words and the same numbers.",
    quote: "“The bars communicate the idea way faster because you can see how much you spent and how much you have left.”",
    mix: "I chose the layout and font of C, because it is the easiest to read. Then I mixed: the blue of A, and the New expense screen of B. Only that mix was built in full.",
}
const LOOKS = [
    ["a", "A: Still water"],
    ["b", "B: First light"],
    ["c", "C: Open page"],
] as const
const PHASES = [
    ["setup, rules and the reviewed SDD"],
    ["calculations and sample data, with tests, before any screen"],
    ["three versions of Home, New expense and Coming up, and my choice", true],
    ["Home and Spending, and a bar I asked to change", true],
    ["New expense, categories that are remembered, and the demo controls"],
    ["Coming up, installments and Try a purchase"],
    ["Budget, My account, Settings and Help"],
    ["quality check: every use case and edge case by its ID, and my own phone", true],
    ["going live on Vercel"],
] as [string, boolean?][]
const BUILD = {
    loop: "In each phase, Claude Code first showed me its plan. I approved it, it built that phase, and I tested the result before the next one. The blue rows are where my choices and my testing changed the app the most.",
}
const FIX = {
    lead: "All the tests passed, but the bar on Home wasn't clear without reading the text.",
    why: "I noticed it when I tried the app. We read from left to right, so what is already spent belongs on the left, and what's left belongs on the right.",
    how: "Now yellow is spent and blue is what's left, on Home and on Coming up. No automatic check would have found this.",
    before: "Before my test",
    after: "After my test",
}
/** "Hover over" on a computer, "Tap" on a phone */
const VIDEO_NOTE = "the video to see the controls"
const VIDEO = "https://framerusercontent.com/assets/X8bk5KT0FYtlgScnaqwtlKb5BmI.mp4"
const SCREENS = [
    ["home", "Home: one number, what's left this month"],
    ["expense", "New expense: a suggested category, and one tap to correct it"],
    ["plan", "Try a purchase: each month before and after"],
    ["coming", "Coming up: installments and the months ahead"],
    ["budget", "Budget: from income to what's left, goals and limits"],
    ["empty", "Nothing yet: what a new person sees"],
    ["offline", "A bank can't be reached: what happened and what to do"],
    ["large", "Home with text at 200%"],
] as const
const CHOICE = {
    label: "No sign-up",
    lead: "The demo opens straight away. No account, no password, and nothing you type leaves your browser.",
    open: "I left sign-up and login out on purpose. A visitor should understand the app in 10 seconds, not fill in a form.",
    honest: "It is a prototype, so some parts are simulated: the bank connections, and the category suggestions, which follow simple rules and are not a real AI model. The assistant in Help works the same way.",
}
const LEARN = [
    "On Salvia, I found missing use cases during QA. This time the SDD listed 54 edge cases before any code. Checking them one by one at the end still found one that was counted as done and wasn't.",
    "The AI's tests can pass while the screen is wrong. In one version, a drawing covered the main number and every automatic check was green. Looking at the screens found it.",
    "One bug showed only on a real, older phone: tapping a goal opened a limit. No test browser had it. I will always test on a real device.",
    "If I continued, the next steps would be a dark theme and a real connection to a bank, which needs a backend.",
]

const still = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches

// ---------- The page ----------

/** A headline whose letters move away from the cursor, as on the rest of the site */
function Title({ text }: { text: string }) {
    const ref = useRef<HTMLHeadingElement>(null)
    useEffect(() => {
        const head = ref.current!
        const ls = Array.from(head.querySelectorAll<HTMLElement>(".sv-c")).map((el) => ({ el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }))
        let mx = -999, my = -999, frame = 0
        const tick = () => {
            frame = 0
            const box = head.getBoundingClientRect()
            if (box.bottom < 0) return
            const reach = Math.max(64, parseFloat(getComputedStyle(head).fontSize) * 1.9)
            let energy = 0
            for (const l of ls) {
                const dx = box.left + l.el.offsetLeft - head.offsetLeft + l.el.offsetWidth / 2 - mx
                const dy = box.top + l.el.offsetTop - head.offsetTop + l.el.offsetHeight / 2 - my
                const d = Math.hypot(dx, dy) || 1
                if (d < reach) {
                    const f = (1 - d / reach) * 6
                    l.vx += (dx / d) * f
                    l.vy += (dy / d) * f
                    l.vr += (dx / d) * f * 0.35
                }
                l.vx = (l.vx - l.x * 0.09) * 0.82
                l.vy = (l.vy - l.y * 0.09) * 0.82
                l.vr = (l.vr - l.r * 0.09) * 0.82
                l.x += l.vx
                l.y += l.vy
                l.r += l.vr
                energy += Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.vr)
                l.el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) rotate(${l.r.toFixed(1)}deg)`
            }
            if (energy > 0.05) wake()
        }
        const wake = () => {
            if (!frame && !still()) frame = requestAnimationFrame(tick)
        }
        const move = (e: PointerEvent) => {
            if (e.pointerType === "touch") return
            mx = e.clientX
            my = e.clientY
            wake()
        }
        window.addEventListener("pointermove", move)
        return () => {
            window.removeEventListener("pointermove", move)
            cancelAnimationFrame(frame)
        }
    }, [])
    return (
        <h1 ref={ref} className="xl" aria-label={text}>
            {text.split(" ").map((w, i, all) => (
                <span key={i} aria-hidden="true">
                    <span className="sv-w">
                        {[...w].map((c, j) => (
                            <span key={j} className="sv-c">
                                {c}
                            </span>
                        ))}
                    </span>
                    {i < all.length - 1 && " "}
                </span>
            ))}
        </h1>
    )
}

// ---------- Shared pieces ----------

/** A link to a part of the homepage ("/#work") follows the "Home page" setting */
const goTo = (link: string, homeLink: string) => (/^\/?#/.test(link) ? (homeLink || "/").split("#")[0] + link.slice(link.indexOf("#")) : link)

const Back = ({ href }: { href: string }) => (
    <Link href={href} openInNewTab={false}>
        <a className="sv-back">← All projects</a>
    </Link>
)
const Links = ({ app }: { app: string }) => (
    <ul className="sv-links">
        <li>
            <a href={app} target="_blank" rel="noopener">
                {LINK.replace(" ↗", "\u00a0↗")}
            </a>
        </li>
    </ul>
)
/** "Click" or "Hover over" on a computer, "Tap" on a phone */
const Verb = ({ wide }: { wide: string }) => (
    <>
        <span className="sv-wide">{wide}</span>
        <span className="sv-small">Tap</span>
    </>
)
const Phone = ({ src, alt }: { src: string; alt: string }) => (
    <div className="ph">
        <img src={src} alt={alt} loading="lazy" />
    </div>
)

/** The real app in a phone. Its picture shows until the app is there, and stays with a link if it can't be reached. */
function Live({ app, picture }: { app: string; picture: string }) {
    const [state, setState] = useState<"still" | "opening" | "ready" | "failed">("still")
    const [width, setWidth] = useState(0)
    const [near, setNear] = useState(false)
    const glass = useRef<HTMLDivElement>(null)
    const button = useRef<HTMLButtonElement>(null)
    useEffect(() => {
        const size = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
        const place = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px" })
        size.observe(glass.current!)
        place.observe(glass.current!)
        return () => {
            size.disconnect()
            place.disconnect()
        }
    }, [])
    // On a phone the page must keep scrolling under the finger, so the app waits for a tap on the button.
    // On a computer there is no button, and the app opens by itself.
    useEffect(() => {
        if (state !== "still" || !width || !near || RenderTarget.current() === RenderTarget.canvas) return
        if (getComputedStyle(button.current!).display === "none") setState("opening")
    }, [state, width, near])
    // A frame doesn't say when its page can't be reached, so the address is asked too
    useEffect(() => {
        if (state !== "opening") return
        let open = true
        const fail = () => open && setState("failed")
        const timer = setTimeout(fail, 8000)
        fetch(app).then((answer) => answer.ok || fail(), fail)
        return () => {
            open = false
            clearTimeout(timer)
        }
    }, [state, app])
    return (
        <div className="af-live">
            <div className="af-phone" role="group" aria-label="The Afterall app">
                <div className="af-glass" ref={glass}>
                    {(state === "opening" || state === "ready") && (
                        <div className="af-real" style={{ transform: `scale(${width / APP_WIDTH || 1})` }}>
                            <iframe
                                title="Afterall, the working app"
                                src={`${app}/?embed=1`}
                                loading="lazy"
                                onLoad={() => setTimeout(() => setState((s) => (s === "opening" ? "ready" : s)), 300)}
                            />
                        </div>
                    )}
                    {state !== "ready" && <img src={picture} alt="The Home screen of Afterall: €700.00 left this month" />}
                </div>
            </div>
            {(state === "still" || state === "opening") && (
                <button ref={button} type="button" className="af-start" disabled={state === "opening"} onClick={() => setState("opening")}>
                    <span>{state === "opening" ? "Opening…" : "Try the app"}</span>
                </button>
            )}
            {state === "failed" && (
                <a className="af-start always" href={app} target="_blank" rel="noopener">
                    <span>Open the app ↗</span>
                </a>
            )}
        </div>
    )
}

/** The video starts when asked, with its own controls */
function Film({ poster }: { poster: string }) {
    const [state, setState] = useState<"poster" | "playing" | "blocked">("poster")
    return (
        <figure className="af-film">
            <div className="af-reel">
                {state === "playing" ? (
                    <video ref={(v) => v?.focus({ preventScroll: true })} src={VIDEO} controls autoPlay muted playsInline onError={() => setState("blocked")} />
                ) : (
                    <>
                        <img src={poster} alt="A still from the video: the Home screen of Afterall" loading="lazy" />
                        {state === "blocked" ? (
                            <a className="sv-play" href={VIDEO} target="_blank" rel="noopener">
                                Open the video ↗
                            </a>
                        ) : (
                            <button type="button" className="sv-play round" aria-label="Play the video" onClick={() => setState("playing")}>
                                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                                    <path d="M7 4l13 8-13 8z" fill="currentColor" />
                                </svg>
                            </button>
                        )}
                    </>
                )}
            </div>
            <figcaption className="sv-cap">
                <Verb wide="Hover over" /> {VIDEO_NOTE}
            </figcaption>
        </figure>
    )
}

function Gallery({ im }: P) {
    const [at, setAt] = useState(0)
    const [k, caption] = SCREENS[at]
    // The other pictures are fetched in advance, so a dot never shows an empty frame
    const all = SCREENS.map(([key]) => im[key]).join("\n")
    useEffect(() => all.split("\n").forEach((src) => (new Image().src = src)), [all])
    return (
        <div className="af-gal">
            <Phone src={im[k]} alt={caption} />
            <p className="sv-cap" aria-live="polite">
                {caption}
            </p>
            <div className="sv-dots" role="group" aria-label="Choose a screen">
                {SCREENS.map(([key, name], i) => (
                    <button key={key} type="button" aria-label={name} aria-pressed={i === at} onClick={() => setAt(i)} />
                ))}
            </div>
        </div>
    )
}

// ---------- The sections ----------

function Page({ im, app, playground }: P & { app: string; playground: string }) {
    return (
        <>
            <section className="ac af-top">
                <Back href={playground} />
                <p className="label">{T.label}</p>
                <Title text={T.title} />
                <div className="af-two">
                    <p className="lead">{T.intro}</p>
                    <div>
                        <p>{T.tools}</p>
                        <p>{T.time}</p>
                        <Links app={app} />
                    </div>
                </div>
            </section>
            <section className="dk af-stage">
                <div>
                    <h2 className="h2">{HEADS.live}</h2>
                    <ol className="af-try">
                        {TRY.map(([name, how], i) => (
                            <li key={name}>
                                <span className="h3" aria-hidden="true">
                                    {i + 1}
                                </span>
                                <div>
                                    <h3 className="h3">{name}</h3>
                                    <p>{how}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <p className="af-note">{DATA}</p>
                </div>
                <Live app={app} picture={im.home} />
            </section>
            <section>
                <h2 className="h2">{HEADS.idea}</h2>
                <p className="lead sv-gap">{IDEA.lead}</p>
                <div className="sv-cols3">
                    <p>{IDEA.bank}</p>
                    <p>{IDEA.question}</p>
                    <p>{IDEA.answer}</p>
                </div>
            </section>
            <section className="flat">
                <h2 className="h2">{HEADS.sdd}</h2>
                <div className="af-two sv-gap">
                    <p className="lead">{SDD.start}</p>
                    <p>{SDD.what}</p>
                </div>
                <ul className="af-tiles">
                    <li>
                        <div className="af-pic" aria-hidden="true">
                            <p className="af-sizes">
                                {[1, 1.25, 1.75, 3].map((size) => (
                                    <span key={size} style={{ fontSize: `${size}em` }}>
                                        Aa
                                    </span>
                                ))}
                            </p>
                        </div>
                        <h3 className="h3">{SDD.sizes}</h3>
                        <p>{SDD.sizesWhy}</p>
                    </li>
                    <li>
                        <div className="af-pic phone">
                            <Phone src={im.home} alt={SCREENS[0][1]} />
                        </div>
                        <h3 className="h3">{SDD.calm}</h3>
                        <p>{SDD.calmWhy}</p>
                    </li>
                    <li>
                        <div className="af-pic phone">
                            <Phone src={im.large} alt={SCREENS[7][1]} />
                        </div>
                        <h3 className="h3">{SDD.ages}</h3>
                        <p>{SDD.agesWhy}</p>
                    </li>
                    <li>
                        <div className="af-pic blue" aria-hidden="true">
                            <p className="af-big">54</p>
                        </div>
                        <h3 className="h3">{SDD.edges}</h3>
                        <p>{SDD.edgesWhy}</p>
                    </li>
                </ul>
            </section>
            <section className="ac">
                <h2 className="h2">{HEADS.versions}</h2>
                <p className="lead sv-gap">{VERSIONS.lead}</p>
                <ul className="af-row" tabIndex={0} aria-label="The three versions">
                    {LOOKS.map(([key, name]) => (
                        <li key={key}>
                            <Phone src={im[key]} alt={`The Home screen in version ${name}`} />
                            <p className="h3">{name}</p>
                        </li>
                    ))}
                </ul>
                <div className="af-two af-under">
                    <p className="lead">{VERSIONS.quote}</p>
                    <p>{VERSIONS.mix}</p>
                </div>
            </section>
            <section>
                <h2 className="h2">{HEADS.build}</h2>
                <p className="lead sv-gap">{BUILD.loop}</p>
                <ol className="af-map">
                    {PHASES.map(([text, you], i) => (
                        <li key={text} className={you ? "you" : undefined}>
                            <span className="h3">Phase {i}:</span> <span>{text}</span>
                        </li>
                    ))}
                </ol>
            </section>
            <section className="dk af-fix">
                <div>
                    <h2 className="h2">{HEADS.fix}</h2>
                    <p className="lead sv-gap">{FIX.lead}</p>
                    <p>{FIX.why}</p>
                    <p>{FIX.how}</p>
                </div>
                <div className="af-bars">
                    {(["before", "after"] as const).map((key) => (
                        <figure key={key}>
                            <div className="af-crop">
                                <img
                                    src={im[key]}
                                    alt={key === "before" ? "Home, with yellow on the left for what's left and blue on the right for what's spent" : "Home, with yellow on the left for what's spent and blue on the right for what's left"}
                                    loading="lazy"
                                />
                            </div>
                            <figcaption className="sv-cap">{FIX[key]}</figcaption>
                        </figure>
                    ))}
                </div>
            </section>
            <section className="af-end">
                <div>
                    <h2 className="h2">{HEADS.result}</h2>
                    <Gallery im={im} />
                </div>
                <div>
                    <h2 className="h2">{HEADS.video}</h2>
                    <Film poster={im.poster} />
                </div>
            </section>
            <section className="ac af-choice">
                <h2 className="h2">{HEADS.choice}</h2>
                <p className="xl">{CHOICE.lead}</p>
                <div className="af-two">
                    <p>{CHOICE.open}</p>
                    <p>{CHOICE.honest}</p>
                </div>
            </section>
            <section>
                <h2 className="h2">{HEADS.learn}</h2>
                <div className="sv-cols3">
                    {LEARN.slice(0, 3).map((t) => (
                        <p key={t}>{t}</p>
                    ))}
                </div>
                <p className="af-note">{LEARN[3]}</p>
            </section>
            <section className="dk af-last" aria-label="Link to Afterall">
                <Links app={app} />
            </section>
        </>
    )
}

const Nexts = ({ work }: { work: string }) => (
    <section>
        <h2 className="h2">See my other projects</h2>
        <div className="sv-nexts">
            <Link href={work} openInNewTab={false}>
                <a className="sv-next">
                    <span className="h3">All projects</span>
                    <span className="sv-go" aria-hidden="true">
                        <svg viewBox="0 0 18 18" width="22" height="22">
                            <path d="M2 9h13M9.5 3L15.5 9l-6 6" stroke="currentColor" strokeWidth="2" fill="none" />
                        </svg>
                    </span>
                </a>
            </Link>
        </div>
    </section>
)

// ---------- The component and its settings ----------

const PICTURES: Record<keyof Images, string> = {
    home: "1 Home",
    expense: "2 New expense",
    plan: "3 Try a purchase",
    coming: "4 Coming up",
    budget: "5 Budget",
    empty: "6 Nothing yet",
    offline: "7 Bank offline",
    large: "8 Large text",
    a: "9 Version A",
    b: "10 Version B",
    c: "11 Version C",
    before: "12 Bar before",
    after: "13 Bar after",
    poster: "14 Video cover",
}

/** Shows a grey sheet with the name of the picture until it is added in the panel */
const missing = (name: string) =>
    `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="#ddd"/><text x="500" y="510" text-anchor="middle" font-family="sans-serif" font-size="64">${name}</text></svg>`)}`

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1200
 */
export default function AfterallCase(props: Props) {
    const { pictures, app, homeLink, workLink, playgroundLink, black, white, accent, resultFont, bodyFont, boldFont, style } = props
    const picture = (key: keyof Images) => pictures?.[key]?.src || missing(PICTURES[key])
    const im = Object.fromEntries(Object.keys(PICTURES).map((k) => [k, picture(k as keyof Images)])) as Images
    const type = (name: string, font: CSSProperties, family: string, weight: number) => ({
        [`--${name}`]: font?.fontFamily ?? family,
        [`--${name}-w`]: font?.fontWeight ?? weight,
    })
    const vars = {
        "--k": black,
        "--w": white,
        "--a": accent,
        ...type("result", resultFont, '"Anybody", sans-serif', 800),
        ...type("body", bodyFont, '"Albert Sans", sans-serif', 400),
        ...type("bold", boldFont, '"Albert Sans", sans-serif', 600),
    } as CSSProperties
    // The address works with or without a slash at the end
    const address = (app || APP).trim().replace(/\/+$/, "")
    return (
        <div style={{ width: "100%", ...vars, ...style }}>
            <style dangerouslySetInnerHTML={{ __html: css }} />
            <div className="sv">
                <div className="sv-in">
                    <Page im={im} app={address} playground={goTo(playgroundLink, homeLink)} />
                    <Nexts work={goTo(workLink, homeLink)} />
                </div>
            </div>
        </div>
    )
}

AfterallCase.displayName = "Afterall Case"

const fontControl = (title: string) => ({
    type: ControlType.Font as const,
    title,
    controls: "basic" as const,
    displayFontSize: false,
    displayTextAlignment: false,
})
const pictureControl = (title: string) => ({ type: ControlType.ResponsiveImage as const, title })

addPropertyControls(AfterallCase, {
    resultFont: fontControl("Result font"),
    bodyFont: fontControl("Body font"),
    boldFont: fontControl("Bold font"),
    pictures: {
        type: ControlType.Object,
        title: "Pictures",
        controls: Object.fromEntries(Object.entries(PICTURES).map(([key, title]) => [key, pictureControl(title)])),
    },
    app: { type: ControlType.String, title: "App address", defaultValue: APP },
    homeLink: { type: ControlType.String, title: "Home page", defaultValue: "/" },
    workLink: { type: ControlType.String, title: "Other works", defaultValue: "/#projects" },
    playgroundLink: { type: ControlType.String, title: "Playground", defaultValue: "/#projects" },
    black: { type: ControlType.Color, title: "Black", defaultValue: "#0a0a0a" },
    white: { type: ControlType.Color, title: "White", defaultValue: "#ffffff" },
    accent: { type: ControlType.Color, title: "Accent", defaultValue: "#1D5480" },
})
