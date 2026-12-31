// Makes the pictures and the video for the project page and LinkedIn, in launch/.
// Run: npx vite build --mode test --outDir dist-test && (node scripts/launch.mjs pictures & node scripts/launch.mjs video & wait)
// The two parts don't need each other, so they can run at the same time.
import { execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import { preview } from "vite"

const OUT = "launch/pictures"
mkdirSync(OUT, { recursive: true })
const part = process.argv[2]
if (part !== "pictures" && part !== "video") throw new Error('Say which part to make: "pictures" or "video"')
const port = part === "pictures" ? 4181 : 4182
const server = await preview({ build: { outDir: "dist-test" }, preview: { port, strictPort: true } })
const browser = await chromium.launch({ channel: "chrome" })
const address = `http://localhost:${port}`
const PHONE = { width: 393, height: 846 }

const ready = async (page) => {
  await page.locator(".screen").first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(700)
}
const button = (page, name) => page.getByRole("button", { name, exact: true })

// ---------- The pictures ----------

async function shot(name, path, { before, viewport = PHONE, clip } = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 })
  await page.goto(address + path)
  await ready(page)
  await before?.(page)
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/${name}.png`, animations: "disabled", clip })
  await page.close()
}

const bike = async (page, slow) => {
  const type = async (label, text) => {
    await page.getByLabel(label).first().click()
    await page.keyboard.type(text, { delay: slow ? 110 : 0 })
  }
  await type("What is it?", "Bike")
  await type("Price", "600")
  await type("Number of payments", "6")
}

if (part === "pictures") {
  const shots = []
  shots.push(["1-home", "/?embed=1&situation=today"])
  shots.push(["2-new-expense", "/?embed=1&situation=today", {
    before: async (page) => {
      await button(page, "Demo").click()
      await button(page, "Simulate a purchase").click()
    },
  }])
  shots.push(["3-try-a-purchase", "/coming-up/try?embed=1&situation=today", {
    before: async (page) => {
      await bike(page)
      await page.locator(".result").evaluate((e) => e.scrollIntoView({ block: "start" }))
    },
  }])
  shots.push(["4-coming-up", "/coming-up?embed=1&situation=today"])
  shots.push(["5-budget", "/budget?embed=1&situation=today"])
  shots.push(["6-nothing-yet", "/?embed=1&situation=empty"])
  shots.push(["7-bank-offline", "/?embed=1&situation=bank-offline"])
  shots.push(["8-large-text", "/?embed=1&situation=today", { before: (page) => page.addStyleTag({ content: "html { font-size: 200% }" }) }])
  for (const [n, letter] of [[9, "a"], [10, "b"], [11, "c"]]) copyFileSync(`screenshots/phase-2/${letter}-home.png`, `${OUT}/${n}-version-${letter}.png`)
  // Home on 29 December, before Michelle's test of the bar, from the project's history. The Demo bar is left out of "after", as it wasn't there yet.
  writeFileSync(`${OUT}/12-bar-before.png`, execFileSync("git", ["show", "59fdc13:screenshots/phase-3/home.png"], { maxBuffer: 1e8 }))
  shots.push(["13-bar-after", "/?situation=today", { viewport: { width: 393, height: 900 }, clip: { x: 0, y: 48, width: 393, height: 852 } }])
  // Four at a time
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let next = shots.shift(); next; next = shots.shift()) await shot(...next)
  }))

  // ---------- The three versions in one picture, for LinkedIn ----------

  const card = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1.5 })
  const picture = (name) => `data:image/png;base64,${readFileSync(`${OUT}/${name}.png`).toString("base64")}`
  await card.setContent(`<style>
  * { box-sizing: border-box; margin: 0 }
  body { width: 1200px; height: 1200px; background: #1D5480; color: #fff; display: grid; grid-template-columns: repeat(3, 1fr); gap: 36px; padding: 0 48px; align-content: center; font: 600 40px system-ui; text-align: center }
  div { border: 9px solid #0a0a0a; border-radius: 54px; overflow: hidden; margin-top: 24px; background: #0a0a0a }
  img { display: block; width: 100%; border-radius: 44px }
</style>${["a", "b", "c"].map((l, i) => `<p>${"ABC"[i]}<div>`.replace("<p>", "<section><p>").replace("<div>", "</p><div>") + `<img src="${picture(`${9 + i}-version-${l}`)}"></div></section>`).join("")}`)
  await card.waitForTimeout(400)
  await card.screenshot({ path: "launch/linkedin-three-versions.png" })
}

if (part === "video") {
  // ---------- The video: a purchase arrives, one tap corrects it, the number changes, then Try a purchase ----------

  const page = await browser.newPage({ viewport: PHONE, deviceScaleFactor: 2 })
  await page.goto(`${address}/?embed=1&situation=today`)
  await ready(page)

  const frames = []
  const taps = []
  const cdp = await page.context().newCDPSession(page)
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ at: metadata.timestamp * 1000, data })
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {})
  })
  const wait = (ms) => page.waitForTimeout(ms)
  /** A tap that can be seen: the finger rests for a moment, then taps. */
  const tap = async (target) => {
    const box = await target.boundingBox()
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
    taps.push({ at: Date.now(), x, y })
    await wait(350)
    await page.mouse.click(x, y)
}
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: 786, maxHeight: 1692 })
const start = Date.now()
await wait(1800)
await tap(button(page, "Demo"))
await wait(1100)
await tap(button(page, "Simulate a purchase"))
await wait(2300)
await tap(page.locator(".chip", { hasText: "Groceries" }))
await wait(1100)
await tap(button(page, "Save"))
await wait(3000)
await tap(button(page, "Just this one"))
await wait(1200)
await tap(page.locator(".bottom-bar").getByText("Coming up", { exact: true }))
await wait(1500)
await tap(page.getByRole("link", { name: "Try a purchase" }))
await wait(900)
await bike(page, true)
await wait(900)
await page.locator(".result").evaluate((e) => e.scrollIntoView({ block: "start", behavior: "smooth" }))
await wait(3800)
const length = Date.now() - start
await cdp.send("Page.stopScreencast")
await page.close()

// The frames are put on a 1080 × 1920 page at their own time, and Chrome writes the MP4.
const editor = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
await editor.goto(address)
await editor.setContent("<canvas width=1080 height=1920></canvas>")
await editor.evaluate(() => (window.frames_ = []))
for (let i = 0; i < frames.length; i += 20) {
  await editor.evaluate(async (part) => {
    for (const f of part) {
      const blob = await (await fetch(`data:image/jpeg;base64,${f.data}`)).blob()
      window.frames_.push({ at: f.at, picture: await createImageBitmap(blob) })
    }
  }, frames.slice(i, i + 20))
}
const video = await editor.evaluate(
  async ({ start, length, taps }) => {
    const canvas = document.querySelector("canvas")
    const g = canvas.getContext("2d")
    const [w, h] = [836, 1800]
    const [x, y] = [(1080 - w) / 2, (1920 - h) / 2]
    const list = window.frames_
    const draw = (now) => {
      g.fillStyle = "#1D5480"
      g.fillRect(0, 0, 1080, 1920)
      g.fillStyle = "#0a0a0a"
      g.beginPath()
      g.roundRect(x - 20, y - 20, w + 40, h + 40, 116)
      g.fill()
      g.save()
      g.beginPath()
      g.roundRect(x, y, w, h, 96)
      g.clip()
      let frame = list[0]
      for (const f of list) if (f.at <= now) frame = f
      g.drawImage(frame.picture, x, y, w, h)
      for (const t of taps) {
        const age = now - t.at
        if (age < 0 || age > 700) continue
        const seen = age < 120 ? age / 120 : age > 450 ? (700 - age) / 250 : 1
        const size = age < 350 ? 46 : 46 - Math.min(1, (age - 350) / 80) * 10
        g.globalAlpha = seen * 0.45
        g.fillStyle = "#12263A"
        g.beginPath()
        g.arc(x + (t.x * w) / 393, y + (t.y * h) / 846, size, 0, 7)
        g.fill()
        g.globalAlpha = 1
      }
      g.restore()
    }
    const type = "video/mp4;codecs=avc1.640028"
    if (!MediaRecorder.isTypeSupported(type)) throw new Error("This Chrome can't write MP4")
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 8e6 })
    const parts = []
    recorder.ondataavailable = (e) => parts.push(e.data)
    draw(start)
    recorder.start()
    const began = performance.now()
    await new Promise((done) => {
      const next = () => {
        const passed = performance.now() - began
        draw(start + passed)
        passed < length ? requestAnimationFrame(next) : done()
      }
      next()
    })
    await new Promise((done) => ((recorder.onstop = done), recorder.stop()))
    draw(start + 900)
    const cover = canvas.toDataURL("image/png").split(",")[1]
    const read = (blob) => new Promise((done) => {
      const r = new FileReader()
      r.onload = () => done(r.result.split(",")[1])
      r.readAsDataURL(blob)
    })
    return { mp4: await read(new Blob(parts, { type: "video/mp4" })), cover }
  },
  { start, length, taps },
)
writeFileSync("launch/afterall-video.mp4", Buffer.from(video.mp4, "base64"))
writeFileSync(`${OUT}/14-video-cover.png`, Buffer.from(video.cover, "base64"))
console.log(`Video: ${(length / 1000).toFixed(1)} seconds, ${frames.length} frames`)
await editor.close()
}

await browser.close()
await server.close()
process.exit()
