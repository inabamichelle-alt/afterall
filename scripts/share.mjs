// Makes public/share.png (1200 × 630, shown with a shared link) and public/apple-touch-icon.png (iPhone home screen).
// Run: npx vite build --mode test --outDir dist-test && node scripts/share.mjs
import { readFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import { preview } from "vite"

const server = await preview({ build: { outDir: "dist-test" }, preview: { port: 4181, strictPort: true } })
const browser = await chromium.launch({ channel: "chrome" })
const address = "http://localhost:4181"

// The real Home screen, with the figures of the SDD, without the Demo bar.
const phone = await browser.newPage({ viewport: { width: 393, height: 600 }, deviceScaleFactor: 3 })
await phone.goto(`${address}/?situation=today`)
await phone.getByText("€700.00").first().waitFor()
await phone.evaluate(() => document.fonts.ready)
await phone.waitForTimeout(600)
const home = (await phone.screenshot({ clip: { x: 0, y: 48, width: 393, height: 470 } })).toString("base64")

const tokens = readFileSync("src/design/tokens.css", "utf8")
const icon = readFileSync("public/icon.svg", "utf8")
const font = (weight) => readFileSync(`node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-${weight}-normal.woff2`).toString("base64")
const face = (weight) => `@font-face { font-family: "Instrument Sans"; font-weight: ${weight}; src: url(data:font/woff2;base64,${font(weight)}) format("woff2"); }`

const share = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await share.setContent(`<style>${tokens} ${face(400)} ${face(600)}
  * { box-sizing: border-box; margin: 0 }
  body { width: 1200px; height: 630px; overflow: hidden; position: relative; background: var(--primary); color: var(--on-primary); font-family: var(--font) }
  .words { position: absolute; left: 72px; top: 0; height: 100%; width: 500px; display: flex; flex-direction: column; justify-content: center }
  .words svg { width: 104px; height: 104px; border-radius: 26px; border: 3px solid var(--on-primary); margin-bottom: 32px }
  h1 { font-size: 112px; font-weight: 600; line-height: 1; letter-spacing: -0.02em }
  p { font-size: 44px; line-height: 1.25; margin-top: 20px }
  .phone { position: absolute; left: 620px; top: 64px; width: 508px; height: 640px; border-radius: 48px; overflow: hidden; border: 12px solid var(--ink); background: var(--bg) }
  .phone img { display: block; width: 100%; padding-top: 12px }
</style>
<div class="words">${icon}<h1>Afterall</h1><p>What's left, after all.</p></div>
<div class="phone"><img src="data:image/png;base64,${home}"></div>`)
await share.evaluate(() => document.fonts.ready)
await share.waitForTimeout(200)
await share.screenshot({ path: "public/share.png" })

// The iPhone rounds the corners itself, so this one is a full square.
const square = await browser.newPage({ viewport: { width: 180, height: 180 } })
await square.setContent(`<style>* { margin: 0 } svg { display: block; width: 180px; height: 180px }</style>${icon.replace(' rx="8"', "")}`)
await square.screenshot({ path: "public/apple-touch-icon.png" })

await browser.close()
await server.close()
