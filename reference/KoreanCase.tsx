// Project page V3: Korean language learning app. Paste this whole file into a new Framer code file named KoreanCase.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { addPropertyControls, ControlType, Link, RenderTarget } from "framer"

const SCREENS = ["Home", "Grammar", "Practice", "Reading"] as const
type Screen = (typeof SCREENS)[number]
type Images = Record<Screen | "film", string>
interface Props {
    pictures?: Partial<Record<keyof Images, { src?: string; alt?: string }>>
    /** Address of the file with the working app */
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

/** The width the app is drawn at, before it is made larger or smaller to fit its phone */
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
.ko-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px clamp(28px,5cqw,80px)}
.sv .ko-hint{font-family:var(--bold);font-weight:var(--bold-w)}
.ko-live{position:relative;width:var(--pw,320px)}
.ko-phone{padding:calc(var(--pw,320px)*.025);border-radius:calc(var(--pw,320px)*.145);background:var(--k);box-shadow:0 0 0 1.5px #fff}
.ko-glass{position:relative;aspect-ratio:393/846;border-radius:calc(var(--pw,320px)*.12);overflow:hidden;background:#faf9f6}
.ko-real{position:absolute;left:0;top:0;width:393px;height:846px;transform-origin:0 0}
.ko-real iframe{display:block;width:100%;height:100%;border:0;color-scheme:light}
.sv .ko-start{display:none;position:absolute;inset:0;align-items:end;justify-content:center;padding:0 0 28px;border:0;background:none;text-decoration:none}
.ko-start.always{display:flex}
.ko-start span{display:grid;place-items:center;min-height:48px;padding:0 24px;border:1.5px solid #fff;border-radius:99px;background:var(--k);color:#fff;font-family:var(--bold);font-weight:var(--bold-w)}
.ko-film{width:var(--pw,320px)}
.ko-reel{position:relative;aspect-ratio:722/1512;border-radius:calc(var(--pw,320px)*.145);overflow:hidden;background:#fff;box-shadow:0 0 0 1.5px #fff}
.sv .ko-reel :is(img,video){display:block;width:100%;height:100%;object-fit:cover}
.ko-film figcaption{margin-top:14px;text-align:center}
.sv .ko-top{padding-top:92px;padding-bottom:0}
.ko-intro{margin-top:clamp(18px,2.2cqw,30px)}
.sv .ko-stage{padding-top:clamp(28px,3.4cqw,48px);padding-bottom:clamp(28px,3.4cqw,48px);background:linear-gradient(var(--a) 62%,var(--w) 0)}
.ko-row{--pw:min(100%,400px);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(16px,2.4cqw,40px);justify-items:center}
.ko-row>.ko-live{container-type:inline-size;width:100%;max-width:400px}
.ko-row .ko-phone{--pw:100cqw}
.ko-dots{display:none}
.sv .ko-over{padding-top:clamp(24px,3cqw,44px)}
.ko-over .ko-two{margin-top:16px}
.ko-over .ko-two>div{display:grid;gap:14px;align-content:start}
.ko-end{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;justify-items:start;gap:40px clamp(28px,5cqw,80px);--pw:clamp(260px,26cqw,380px)}
.ko-end .ko-film{justify-self:center}
.sv h1.xl{text-wrap:balance}
@container pg (max-width:1100px){
.sv-in{--xl:48px}
}
@container pg (max-width:1000px){
.ko-row{display:flex;justify-content:flex-start;gap:20px;margin-inline:calc(var(--pad)*-1);padding:4px max(var(--pad),calc(50% - 160px));overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.ko-row::-webkit-scrollbar{display:none}
.ko-row>.ko-live{flex:none;width:320px;scroll-snap-align:center}
.sv .ko-start{display:flex}
.ko-dots{display:flex;justify-content:center;gap:4px;margin-top:14px}
.sv .ko-dots button{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;background:none}
.ko-dots button::before{content:"";width:12px;height:12px;border:1.5px solid var(--k);border-radius:50%;transition:transform .3s,background .3s}
.ko-dots button.past::before{background:var(--k)}
.sv .ko-dots button[aria-current]::before{background:var(--a);border-color:var(--a);transform:scale(1.4)}
}
@container pg (max-width:809px){
.sv-in{--xl:44px;--h1:30px;--h2:20px;--h2l:1.4;--h3:15px;--p:12px;--pl:1.5;--s:10px;--pad:16px;--r:14px;--v:56px}
.sv-wide{display:none}
.sv-small{display:inline}
.sv section{scroll-margin-top:78px}
.sv :is(.ko-top){padding-top:112px}
.ko-two,.ko-end{grid-template-columns:minmax(0,1fr)}
.sv .sv-link{padding:12px 0}
.sv .sv-play.round{width:64px;height:64px}
.sv .ko-start{display:flex}
.sv .ko-stage{background:linear-gradient(var(--a) 55%,var(--w) 0)}
.ko-row{padding-inline:calc(50% - 39cqw)}
.ko-row>.ko-live{width:min(78cqw,320px)}
.ko-end{--pw:min(78cqw,320px);gap:24px}
}
@media (hover:none){
.sv .ko-start{display:flex}
}
.sv .ko-glass img{position:absolute;inset:0;height:100%;object-fit:cover}
.sv .ko-start:disabled{cursor:progress}
@media (prefers-reduced-motion:reduce){
.sv *,.sv *::before,.sv *::after{animation:none!important;transition-duration:.01s!important}
}
`

// ---------- The texts of the page ----------

const T = {
    label: "FIGMA MAKE · AI DESIGN",
    title: "Korean language learning app",
    intro: "Fully functional prototype of an educational app where English speakers learn beginning Korean. Done with only 1 prompt on Figma Make.",
}
const LINK = ["Link to the prototype on Figma ↗", "https://www.figma.com/make/2SoV4FQYtEyjp67ByVGF4X/Korean-Learning-App?fullscreen=1&t=9Dwc9UcagXhvQfhy-1&code-node-id=0-6"] as const
const O = {
    idea: "This is a little side-project to play around the idea of creating a fully functional prototype of an app with just one prompt using Figma Make on Figma's free plan. The app is targeted at English speakers who are beginners in Korean language.",
    hangul: "I didn't add the feature to teach hangul (the Korean alphabet) on purpose because I wanted to see what Figma Make would deliver me if I didn't mention it. That said, Figma Make didn't deliver a lesson on hangul, which is a major step in learning Korean language (I, myself, am a Korean language student and enthusiast). Learning hangul is always the first step.",
    next: "Therefore, if I were to continue working on this app, I would need a second prompt to add another feature teaching hangul. I could as well create an SDD and upload it to Figma Make, which would save a lot of time and credits.",
    goal: "But since the goal was just to play around the idea and test the deliverables of one-single prompt, I think the result is pretty cool.",
    enjoy: "Enjoy!!!!",
}
/** After "Hover over" on a computer, "Tap" on a phone */
const CAP = "the video to see the controls"
const FILM = "https://framerusercontent.com/assets/XT9t8s0jtMDS2029XpYTQtk5C84.mp4"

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
        <a className="sv-back">← AI Playground</a>
    </Link>
)
const ProtoLink = () => (
    <a className="sv-link" href={LINK[1]} target="_blank" rel="noopener">
        {LINK[0].replace(" ↗", "\u00a0↗")}
    </a>
)
/** "Click" or "Hover over" on a computer, "Tap" on a phone */
const Verb = ({ wide }: { wide: string }) => (
    <>
        <span className="sv-wide">{wide}</span>
        <span className="sv-small">Tap</span>
    </>
)

// The app made in Figma Make comes from the file chosen in the panel. It is loaded once and shared by the four phones.
const loads: Record<string, Promise<string>> = {}
const load = (file: string) =>
    (loads[file] ??= fetch(file)
        .then((answer) => answer.json())
        .then((content) => {
            if (!content.html) throw new Error("not the app file")
            return content.html as string
        }))

/** One phone with the real app, open on one of its four screens. Its picture shows until the app is there. */
function Live({ start, still, app }: { start: Screen; still: string; app: string }) {
    const [page, setPage] = useState("")
    const [state, setState] = useState<"still" | "opening" | "ready" | "failed">("still")
    const [width, setWidth] = useState(0)
    const glass = useRef<HTMLDivElement>(null)
    const button = useRef<HTMLButtonElement>(null)
    const open = () => {
        setState("opening")
        load(app).then(
            (html) => setPage(html.replace('<div id="root">', `<script>window.START="${start}"</script><div id="root">`)),
            () => setState("failed")
        )
    }
    useEffect(() => {
        const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
        watch.observe(glass.current!)
        return () => watch.disconnect()
    }, [])
    // On a phone the page must keep scrolling under the finger, so the app waits for a tap on the button.
    // On a computer there is no button, and the app opens by itself.
    useEffect(() => {
        if (state !== "still" || !width || RenderTarget.current() === RenderTarget.canvas) return
        if (getComputedStyle(button.current!).display === "none") open()
    }, [state, width])
    return (
        <div className="ko-live">
            <div className="ko-phone" role="group" aria-label={`The app, ${start} screen`}>
                <div className="ko-glass" ref={glass}>
                    {page && (
                        <div className="ko-real" style={{ transform: `scale(${width / APP_WIDTH || 1})` }}>
                            <iframe title={`${T.title}, ${start}`} srcDoc={page} sandbox="allow-scripts allow-forms" onLoad={() => setTimeout(() => setState("ready"), 150)} />
                        </div>
                    )}
                    {state !== "ready" && <img src={still} alt={`The ${start} screen of the app`} />}
                </div>
            </div>
            {(state === "still" || state === "opening") && (
                <button ref={button} type="button" className="ko-start" disabled={state === "opening"} onClick={open}>
                    <span>{state === "opening" ? "Opening…" : "Try the app"}</span>
                </button>
            )}
            {state === "failed" && (
                <a className="ko-start always" href={LINK[1]} target="_blank" rel="noopener">
                    <span>Open the app ↗</span>
                </a>
            )}
        </div>
    )
}

/** The video starts when asked, with its own controls. It already shows a phone, so it gets no second outline. */
function Film({ poster }: { poster: string }) {
    const [state, setState] = useState<"poster" | "playing" | "blocked">("poster")
    return (
        <figure className="ko-film">
            <div className="ko-reel">
                {state === "playing" ? (
                    <video ref={(v) => v?.focus({ preventScroll: true })} src={FILM} controls autoPlay muted playsInline onError={() => setState("blocked")} />
                ) : (
                    <>
                        <img src={poster} alt="A still from the video: a word game in the app" />
                        {state === "blocked" ? (
                            <a className="sv-play" href={FILM} target="_blank" rel="noopener">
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
            <figcaption>
                <Verb wide="Hover over" /> {CAP}
            </figcaption>
        </figure>
    )
}

// ---------- The sections ----------

function Page({ im, app, playground }: { im: Images; app: string; playground: string }) {
    const row = useRef<HTMLDivElement>(null)
    const [at, setAt] = useState(0)
    const show = (i: number) => {
        const r = row.current!
        const card = r.children[i] as HTMLElement
        r.scrollTo({ left: card.offsetLeft - (r.clientWidth - card.offsetWidth) / 2, behavior: still() ? "auto" : "smooth" })
    }
    /** On small screens: which phone is in the middle of the row */
    const follow = () => {
        const r = row.current!
        const middle = r.scrollLeft + r.clientWidth / 2
        const gaps = (Array.from(r.children) as HTMLElement[]).map((c) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - middle))
        setAt(gaps.indexOf(Math.min(...gaps)))
    }
    return (
        <>
            <section className="ac ko-top">
                <Back href={playground} />
                <p className="label">{T.label}</p>
                <Title text={T.title} />
                <div className="ko-two ko-intro">
                    <p className="lead">{T.intro}</p>
                    <div>
                        <p className="ko-hint">
                            <Verb wide="Click" /> anything on the screen: this is the real app.
                        </p>
                        <ProtoLink />
                    </div>
                </div>
            </section>
            <section className="ko-stage">
                <div className="ko-row" ref={row} onScroll={follow}>
                    {SCREENS.map((s) => (
                        <Live key={s} start={s} still={im[s]} app={app} />
                    ))}
                </div>
                <div className="ko-dots" role="group" aria-label="Choose a screen">
                    {SCREENS.map((s, i) => (
                        <button key={s} type="button" aria-label={s} aria-current={i === at || undefined} className={i < at ? "past" : ""} onClick={() => show(i)} />
                    ))}
                </div>
            </section>
            <section className="ko-over">
                <h2 className="h2">Overview</h2>
                <div className="ko-two">
                    <div>
                        <p className="lead">{O.idea}</p>
                    </div>
                    <div>
                        <p>{O.hangul}</p>
                        <p>{O.next}</p>
                        <p>{O.goal}</p>
                    </div>
                </div>
            </section>
            <section className="dk ko-end">
                <p className="xl">{O.enjoy}</p>
                <Film poster={im.film} />
            </section>
        </>
    )
}

const Nexts = ({ work, playground }: { work: string; playground: string }) => (
    <section>
        <h2 className="h2">See my other projects</h2>
        <div className="sv-nexts">
            {[
                ["Other works", work],
                ["AI Playground", playground],
            ].map(([name, href]) => (
                <Link key={name} href={href} openInNewTab={false}>
                    <a className="sv-next">
                        <span className="h3">{name}</span>
                        <span className="sv-go" aria-hidden="true">
                            <svg viewBox="0 0 18 18" width="22" height="22">
                                <path d="M2 9h13M9.5 3L15.5 9l-6 6" stroke="currentColor" strokeWidth="2" fill="none" />
                            </svg>
                        </span>
                    </a>
                </Link>
            ))}
        </div>
    </section>
)

// ---------- The component and its settings ----------

const PICTURES = { Home: "1 Home", Grammar: "2 Grammar", Practice: "3 Practice", Reading: "4 Reading", film: "5 Video cover" }

/** Shows a grey sheet with the name of the picture until it is added in the panel */
const missing = (name: string) =>
    `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="#ddd"/><text x="500" y="510" text-anchor="middle" font-family="sans-serif" font-size="64">${name}</text></svg>`)}`

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1200
 */
export default function KoreanCase(props: Props) {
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
    const work = goTo(workLink, homeLink)
    const playground = goTo(playgroundLink, homeLink)
    return (
        <div style={{ width: "100%", ...vars, ...style }}>
            <style dangerouslySetInnerHTML={{ __html: css }} />
            <div className="sv">
                <div className="sv-in">
                    <Page im={im} app={app || ""} playground={playground} />
                    <Nexts work={work} playground={playground} />
                </div>
            </div>
        </div>
    )
}

KoreanCase.displayName = "Korean Case"

const fontControl = (title: string) => ({
    type: ControlType.Font as const,
    title,
    controls: "basic" as const,
    displayFontSize: false,
    displayTextAlignment: false,
})
const pictureControl = (title: string) => ({ type: ControlType.ResponsiveImage as const, title })

addPropertyControls(KoreanCase, {
    resultFont: fontControl("Result font"),
    bodyFont: fontControl("Body font"),
    boldFont: fontControl("Bold font"),
    pictures: {
        type: ControlType.Object,
        title: "Pictures",
        controls: {
            Home: pictureControl(PICTURES.Home),
            Grammar: pictureControl(PICTURES.Grammar),
            Practice: pictureControl(PICTURES.Practice),
            Reading: pictureControl(PICTURES.Reading),
            film: pictureControl(PICTURES.film),
        },
    },
    app: { type: ControlType.File, title: "App file", allowedFileTypes: ["json"] },
    homeLink: { type: ControlType.String, title: "Home page", defaultValue: "/" },
    workLink: { type: ControlType.String, title: "Other works", defaultValue: "/#work" },
    playgroundLink: { type: ControlType.String, title: "Playground", defaultValue: "/#playground" },
    black: { type: ControlType.Color, title: "Black", defaultValue: "#0a0a0a" },
    white: { type: ControlType.Color, title: "White", defaultValue: "#ffffff" },
    accent: { type: ControlType.Color, title: "Accent", defaultValue: "#7160a4" },
})
