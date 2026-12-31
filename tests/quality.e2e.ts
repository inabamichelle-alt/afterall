import { expect, type Page } from "@playwright/test"
import { axe, open, press, problems, test } from "./helpers"

// Phase 7: SDD section 16 (accessibility) and section 20 (design), on every screen.

const screens = [
  "/", "/spending", "/spending/2027-03-24", "/spending/2027-03-21", "/spending/review", "/coming-up", "/coming-up/try", "/coming-up/installment/sofa",
  "/budget", "/budget/goal/japan", "/budget/limit/eating-out", "/account", "/settings", "/settings/accounts", "/settings/income",
  "/settings/fixed-costs", "/settings/categories", "/settings/learned", "/settings/notifications", "/help", "/help/questions", "/help/assistant", "/nowhere",
]
const sheets: [path: string, buttons: string[]][] = [
  ["/", ["Add expense"]],
  ["/", ["Demo"]],
  ["/", ["Demo", "Simulate a purchase"]],
  ["/spending/2027-03-18", ["Change category"]],
  ["/spending/2027-03-18", ["Split into categories"]],
  ["/spending/2027-03-21", ["Edit expense"]],
  ["/spending/2027-03-18", ["Mark as installment"]],
  ["/coming-up/installment/sofa", ["Pay off early"]],
  ["/budget", ["Add a goal"]],
  ["/budget", ["Add a limit"]],
  ["/budget/goal/japan", ["Delete goal"]],
  ["/budget/limit/eating-out?situation=over-limit", ["Move from another category"]],
  ["/settings", ["Main currency"]],
  ["/settings", ["Reset the demo"]],
  ["/settings/accounts", ["Connect an account"]],
  ["/settings/accounts", ["Ostrel Bank"]],
  ["/settings/fixed-costs", ["Electricity"]],
  ["/settings/categories", ["Groceries"]],
  ["/account", ["Edit personal info"]],
  ["/account?situation=today", ["Log out"]],
]
const everything: [path: string, buttons: string[]][] = [...screens.map((path): [string, string[]] => [path, []]), ...sheets]

const errorsOf = (page: Page) => {
  const errors: string[] = []
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(e.message))
  return errors
}

/** From an empty page: an address that is already open keeps its open sheet, like a reload does. */
const fresh = async (page: Page, path: string) => {
  await page.goto("about:blank")
  await open(page, path)
}

for (const [path, buttons] of everything) {
  const name = [path, ...buttons].join(" > ")

  test(`design: ${name}`, async ({ page }) => {
    const errors = errorsOf(page)
    await open(page, path)
    for (const button of buttons) await press(page, button)
    // Colors are read once nothing moves, and nothing is under the pointer.
    await page.mouse.move(0, 0)
    await page.waitForTimeout(450)
    const seen = await page.evaluate(() => {
      const probe = document.createElement("span")
      document.body.append(probe)
      const allowed = new Set(["rgba(0, 0, 0, 0)"])
      for (const token of [
        "--bg", "--surface", "--pale", "--ink", "--muted", "--border", "--primary", "--on-primary", "--accent",
        "--close", "--close-bg", "--over", "--over-bg", "--error", "--error-bg",
      ]) {
        probe.style.color = `var(${token})`
        allowed.add(getComputedStyle(probe).color)
      }
      probe.remove()
      const sizes = new Set<string>()
      const fonts = new Set<string>()
      const weights = new Set<string>()
      const colors = new Set<string>()
      const small = new Set<string>()
      const root = document.querySelector("dialog[open]") ? [...document.querySelectorAll("dialog[open]")].at(-1)! : document.querySelector(".stage")!
      for (const e of root.querySelectorAll<HTMLElement>("*")) {
        const s = getComputedStyle(e)
        if (e.closest("option, .spoken, svg") || s.visibility === "hidden" || !e.getClientRects().length) continue
        const words = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) || e.matches("input, select")
        if (words) {
          sizes.add(s.fontSize)
          fonts.add(s.fontFamily)
          weights.add(s.fontWeight)
          if (parseFloat(s.fontSize) < 16) small.add(e.textContent!.slice(0, 30))
          if (!allowed.has(s.color)) colors.add(`text ${s.color} on ${e.className}`)
        }
        if (!allowed.has(s.backgroundColor)) colors.add(`background ${s.backgroundColor} on ${e.className}`)
        for (const side of ["Top", "Left"] as const) {
          if (s[`border${side}Style`] !== "none" && parseFloat(s[`border${side}Width`]) && !allowed.has(s[`border${side}Color`])) colors.add(`border ${s[`border${side}Color`]} on ${e.className}`)
        }
      }
      return {
        sizes: [...sizes].filter((size) => !["16px", "20px", "28px", "48px"].includes(size)),
        fonts: [...fonts].length, weights: [...weights].filter((w) => !["400", "600"].includes(w)), colors: [...colors], small: [...small],
        // A sheet has its own main button.
        filled: [...root.querySelectorAll<HTMLElement>(".button-main")].filter((b) => b.getClientRects().length && (root.matches("dialog") || !b.closest("dialog"))).map((b) => b.textContent),
      }
    })
    expect.soft(seen.sizes, "font sizes").toEqual([])
    expect.soft(seen.fonts, "font families").toBeLessThanOrEqual(2)
    expect.soft(seen.weights, "font weights").toEqual([])
    expect.soft(seen.colors, "colors outside the tokens").toEqual([])
    expect.soft(seen.small, "smaller than 16px").toEqual([])
    expect.soft(seen.filled.length, `filled buttons: ${seen.filled}`).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })

  test(`structure: ${name}`, async ({ page }) => {
    await open(page, path)
    for (const button of buttons) await press(page, button)
    const wrong = await page.evaluate(() => {
      const found: string[] = []
      const dialog = [...document.querySelectorAll("dialog[open]")].at(-1)
      if (!dialog) {
        if (document.querySelectorAll("h1").length !== 1) found.push("not one h1")
        if (document.querySelectorAll("main").length !== 1) found.push("not one main")
        // Only the welcome page, after "Log out", has no bottom bar.
        if (!!document.querySelector("nav") === !!document.querySelector(".welcome")) found.push("no nav, or one on the welcome page")
        if (!document.title.includes("Afterall")) found.push(`title: ${document.title}`)
        let last = 0
        for (const h of document.querySelectorAll("main h1, main h2, main h3, main h4")) {
          const level = Number(h.tagName[1])
          if (level > last + 1) found.push(`h${last} then ${h.tagName}: ${h.textContent}`)
          last = level
        }
      } else if (!dialog.getAttribute("aria-labelledby") || !document.getElementById(dialog.getAttribute("aria-labelledby")!)?.textContent) found.push("dialog without a name")
      const root = dialog ?? document
      for (const e of root.querySelectorAll("input, select, textarea")) {
        const label = (e as HTMLInputElement).labels?.[0]
        if (!label || !label.textContent!.trim() || label.closest(".spoken")) found.push(`no visible label: ${e.outerHTML.slice(0, 80)}`)
      }
      if (root.querySelector('input[type="password"], input[autocomplete^="cc-"], input[name*="card" i]')) found.push("asks for real credentials")
      for (const e of root.querySelectorAll("a")) if (!e.getAttribute("href")) found.push(`link to nowhere: ${e.textContent}`)
      if (/lorem|todo|tbd|undefined|NaN|\[object/i.test((root === document ? document.body : (root as HTMLElement)).innerText)) found.push("placeholder text")
      const view = document.querySelector<HTMLMetaElement>("meta[name=viewport]")!.content
      if (/user-scalable|maximum-scale/.test(view)) found.push("zoom is blocked")
      return found
    })
    expect(wrong).toEqual([])
  })

  test(`focus: ${name}`, async ({ page, browserName }) => {
    await open(page, path)
    for (const button of buttons) await press(page, button)
    await page.waitForTimeout(300)
    // In Safari on a Mac, Tab reaches links only with a setting or with Option.
    const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"
    const wrong = new Set<string>()
    let last = ""
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press(tab)
      // Safari scrolls to it a frame later.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
      const seen = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement | null
        if (!e || e === document.body) return null
        const name = `${e.tagName} ${e.getAttribute("aria-label") ?? e.textContent?.slice(0, 40)}`
        const shown = [e, e.closest<HTMLElement>(".chip, .option, label, .row, tr"), e.nextElementSibling as HTMLElement | null].some((box) => {
          if (!box) return false
          const s = getComputedStyle(box)
          return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 3
        })
        const r = (e.matches(".chip input, .option input") ? e.parentElement! : e).getBoundingClientRect()
        const points = [0.1, 0.5, 0.9].map((part) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height * part))
        const top = e.closest(".chip, .option, label") ?? e
        const covered = points.every((p) => !p || !(top.contains(p) || p.contains(e)))
        return { name, problem: !shown ? "no outline" : covered ? "covered" : null }
      })
      if (seen?.problem) wrong.add(`${seen.problem}: ${seen.name}`)
      last = seen?.name ?? last
    }
    expect([...wrong]).toEqual([])
  })
}

test("a tap on a row opens that row, also in an older Safari", async ({ page }) => {
  for (const path of screens) {
    await open(page, `${path}?situation=today`)
    // Older versions of iOS ignore the position of anything that is drawn as a part of a table.
    const wrong = await page.evaluate(() => {
      for (const e of document.querySelectorAll<HTMLElement>(".app *")) {
        if (getComputedStyle(e).display.startsWith("table")) e.style.setProperty("position", "static", "important")
      }
      const box = document.querySelector(".scroller")!.getBoundingClientRect()
      return [...document.querySelectorAll<HTMLElement>(".scroller :is(a, button)")].flatMap((control) => {
        control.scrollIntoView({ block: "center" })
        const r = control.getBoundingClientRect()
        const [x, y] = [r.left + r.width / 2, r.top + r.height / 2]
        if (!r.width || y < box.top || y > box.bottom) return []
        const found = document.elementFromPoint(x, y)?.closest("a, button")
        return found === control ? [] : [`${control.textContent} -> ${found?.textContent}`]
      })
    })
    expect(wrong, path).toEqual([])
  }
})

test("focus is never behind a message", async ({ page, browserName }) => {
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"
  for (const [path, button] of [["/budget/limit/shopping", "Delete limit"], ["/settings/learned", "Remove Loaf Theory"]] as const) {
    await open(page, path)
    await press(page, button)
    await page.locator(".message-bar").waitFor()
    // Held by the pointer, so it stays.
    await page.locator(".message-bar").hover()
    const covered = new Set<string>()
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press(tab)
      const name = await page.evaluate(() => {
        const e = document.activeElement
        const bar = document.querySelector(".message-bar")
        if (!e || !bar || !e.closest(".scroller")) return null
        const [r, m] = [e.getBoundingClientRect(), bar.getBoundingClientRect()]
        return r.bottom > m.top + 1 ? e.textContent : null
      })
      if (name) covered.add(name)
    }
    expect([...covered], path).toEqual([])
  }
})

for (const width of [320, 393, 430, 768, 1440]) {
  test(`width ${width}: every screen fits`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height: width > 700 ? 1000 : 852 })
    for (const [path, buttons] of everything) {
      // On a computer the Demo panel is beside the app, so there is no Demo button.
      if (width >= 1152 && buttons[0] === "Demo") continue
      await fresh(page, path)
      for (const button of buttons) await press(page, button)
      let found = await problems(page)
      if (found.length) {
        await page.waitForTimeout(300)
        found = await problems(page)
      }
      expect.soft(found, `${path} ${buttons}`).toEqual([])
    }
  })
}

test.describe("Settings of the device", () => {
  test("reduced motion: nothing moves", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await open(page, "/spending/2027-03-18")
    await press(page, "Change category")
    const moving = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("*")].filter((e) => {
        const s = getComputedStyle(e)
        const longest = (value: string) => Math.max(...value.split(",").map((t) => parseFloat(t) * (t.includes("ms") ? 1 : 1000)))
        return longest(s.transitionDuration) > 10 || (s.animationName !== "none" && longest(s.animationDuration) > 10)
      }).map((e) => e.className),
    )
    expect(moving).toEqual([])
  })

  test("on a touch screen, nothing stays highlighted after a tap", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 393, height: 852 }, ...(baseURL ? { baseURL } : {}) })
    const page = await context.newPage()
    await open(page, "/")
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false)
    const button = page.getByRole("button", { name: "How we got this" })
    const color = () => button.evaluate((e) => getComputedStyle(e).backgroundColor)
    const before = await color()
    await button.tap()
    await page.waitForTimeout(400)
    expect(await color()).toBe(before)
    await context.close()
  })

  test("increased contrast: secondary text and borders get darker", async ({ page }) => {
    await page.emulateMedia({ contrast: "more" })
    await open(page, "/")
    const [muted, ink] = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement)
      return [s.getPropertyValue("--muted"), s.getPropertyValue("--ink")]
    })
    expect(muted).toBe(ink)
    expect(await axe(page)).toEqual([])
  })
})

test.describe("What a screen reader reads", () => {
  test("a new message is announced politely, and problems beside their field", async ({ page }) => {
    await open(page, "/spending/2027-03-18")
    const status = page.locator(".dock [role=status]")
    await expect(status).toBeAttached()
    await expect(status).toBeEmpty()
    await page.getByRole("switch").click()
    await expect(status).toHaveText("Left out of your budget. €774.00 left this month.")
    await expect(page.locator("[aria-live=assertive]")).toHaveCount(0)
  })

  test("hidden amounts are read as amount hidden", async ({ page }) => {
    await open(page, "/")
    await press(page, "Hide amounts")
    await expect(page.locator(".hero-number")).toMatchAriaSnapshot(`- paragraph: amount hidden`)
  })

  test("the bars have their words beside them, and are not read twice", async ({ page }) => {
    for (const path of ["/", "/coming-up", "/budget", "/budget/goal/japan", "/budget/limit/eating-out"]) {
      await open(page, path)
      const bare = await page.locator(".bar, .line").evaluateAll((all) => all.filter((b) => b.closest("[aria-hidden=true]") === null && !b.getAttribute("aria-label")).length)
      expect(bare, path).toBe(0)
    }
  })
})

test("the main path, with the keyboard only", async ({ page, browserName }) => {
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"
  await open(page, "/")
  /** Tabs until the control with this name has the focus. */
  const reach = async (name: RegExp) => {
    for (let i = 0; i < 60; i++) {
      const now = await page.evaluate(() => {
        const e = document.activeElement as HTMLInputElement | null
        return e ? (e.getAttribute("aria-label") ?? e.labels?.[0]?.textContent ?? e.textContent ?? "") : ""
      })
      if (name.test(now.trim())) return
      await page.keyboard.press(tab)
    }
    throw new Error(`Tab never reached ${name}`)
  }
  // Add an expense.
  await reach(/^Add expense$/)
  await page.keyboard.press("Enter")
  await reach(/^Amount$/)
  await page.keyboard.type("12.50")
  await reach(/^Shop/)
  await page.keyboard.type("Loaf Theory")
  await reach(/^Save$/)
  await page.keyboard.press("Enter")
  await expect(page.locator(".message-bar")).toContainText("Added.")
  await expect(page.locator(".hero-number")).toHaveText("€687.50")
  // Check one that is waiting.
  await reach(/^3 expenses to check$/)
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("To check 1 of 3")
  await page.waitForTimeout(450)
  await reach(/^(Looks right|Leave it for later)$/)
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("To check 2 of 3")
  // Look at what is coming, and try a purchase.
  await reach(/^Coming up$/)
  await page.keyboard.press("Enter")
  await reach(/^Try a purchase$/)
  await page.keyboard.press("Enter")
  await reach(/^Price$/)
  await page.keyboard.type("600")
  await reach(/^Number of payments$/)
  await page.keyboard.type("6")
  await expect(page.getByText("Every month stays above what you usually spend.")).toBeVisible()
  await reach(/^Save as planned$/)
  await page.keyboard.press("Enter")
  await expect(page.locator(".message-bar")).toContainText("Planned purchase is planned.")
})

for (const path of screens) {
  test(`no dead controls: ${path}`, async ({ page }) => {
    test.setTimeout(60_000)
    const dead: string[] = []
    const controls = page.locator(".app button:visible:enabled, .app a:visible")
    await open(page, `${path}?situation=today`)
    const count = Math.min(await controls.count(), 25)
    for (let i = 0; i < count; i++) {
      if (i > 0) await fresh(page, `${path}?situation=today`)
      const control = controls.nth(i)
      const name = (await control.getAttribute("aria-label")) ?? (await control.textContent())
      // The tab of the screen that is open goes to its top.
      if ((await control.getAttribute("aria-current")) || (await control.getAttribute("href")) === path) continue
      const state = () =>
        page.evaluate(
          () =>
            location.href + document.title + document.body.innerText + document.body.querySelectorAll("*").length +
            [...document.querySelectorAll("[aria-expanded]")].map((e) => e.getAttribute("aria-expanded")).join(),
        )
      const before = await state()
      // Taps in the first moment after an expense opens are ignored (Phase 6).
      if (path === "/spending/review") await page.waitForTimeout(450)
      await control.click()
      const changed = await expect.poll(state, { timeout: 1500 }).not.toBe(before).then(() => true, () => false)
      if (!changed) dead.push(`${path}: ${name}`)
    }
    expect(dead).toEqual([])
  })
}
