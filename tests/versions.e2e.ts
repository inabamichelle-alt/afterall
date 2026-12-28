import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

const versions = ["a", "b", "c"]
const screens = ["home", "new-expense", "coming-up"]
const states = ["today", "loading", "empty", "error", "over-budget", "long"]

const open = async (page: Page, query: string) => {
  await page.goto(`/versions?${query}`)
  await page.evaluate(() => document.fonts.ready)
}

/** Visible or spoken words that stick out of the phone, are cut off, or make it scroll sideways. */
const problems = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = []
    for (const phone of document.querySelectorAll<HTMLElement>(".phone")) {
      const box = phone.getBoundingClientRect()
      for (const area of phone.querySelectorAll<HTMLElement>(".scroller, .sheet, .bottom-bar")) {
        if (area.scrollWidth > area.clientWidth + 1) found.push(`${area.className} scrolls sideways`)
      }
      for (const element of phone.querySelectorAll<HTMLElement>("h1, h2, p, legend, dt, dd, button, input, label, li span")) {
        if (element.closest(".spoken, [aria-hidden=true]") || element.matches(".chip input")) continue
        const r = element.getBoundingClientRect()
        if (r.width && (r.left < box.left - 1 || r.right > box.right + 1)) found.push(`outside: ${element.className} ${element.textContent}`)
        if (element.matches("button, input, .chip") && r.width && (r.height < 47.5 || r.width < 47.5)) {
          found.push(`small target: ${element.textContent} ${r.width}x${r.height}`)
        }
      }
      // Nothing may be painted over the main number, its words, or the buttons at the top.
      if (!phone.querySelector(".sheet")) {
        for (const element of phone.querySelectorAll<HTMLElement>(".hero p, .top button")) {
          const r = element.getBoundingClientRect()
          if (r.bottom > phone.querySelector(".bottom-bar")!.getBoundingClientRect().top) continue
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
          if (!element.contains(top)) found.push(`covered: ${element.className} ${element.textContent}`)
        }
      }
      const tabs = [...phone.querySelectorAll<HTMLElement>(".tab")]
      for (const tab of tabs) {
        const label = tab.querySelector<HTMLElement>(".tab-label")!
        if (label.getBoundingClientRect().width > tab.getBoundingClientRect().width + 1) found.push(`tab: ${label.textContent}`)
      }
    }
    return found
  })

for (const version of versions) {
  for (const screen of screens) {
    test(`${version} ${screen}: axe, 320px and 200% text in every state`, async ({ page }) => {
      test.setTimeout(120_000)
      for (const state of states) {
        await page.setViewportSize({ width: 393, height: 852 })
        await open(page, `only=${version}&screen=${screen}&state=${state}`)
        await page.waitForTimeout(500)
        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
        expect.soft(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`), `axe ${state}`).toEqual([])
        expect.soft(await problems(page), `393 ${state}`).toEqual([])
        await page.setViewportSize({ width: 320, height: 640 })
        await page.waitForTimeout(100)
        expect.soft(await problems(page), `320 ${state}`).toEqual([])
        await page.addStyleTag({ content: "html { font-size: 200% }" })
        await page.waitForTimeout(100)
        expect.soft(await problems(page), `320 at 200% ${state}`).toEqual([])
      }
    })
  }
}

test("the three versions show the same words", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  for (const state of states) {
    for (const screen of screens) {
      await open(page, `screen=${screen}&state=${state}`)
      const words = await page.evaluate(() =>
        [...document.querySelectorAll(".phone")].map((phone) => {
          const copy = phone.cloneNode(true) as HTMLElement
          copy.querySelectorAll("[aria-hidden=true]").forEach((e) => e.remove())
          return copy.textContent
        }),
      )
      expect(words[1], `${state} ${screen}`).toBe(words[0])
      expect(words[2], `${state} ${screen}`).toBe(words[0])
    }
  }
})

test("numbers match SDD section 10", async ({ page }) => {
  await open(page, "only=a")
  const phone = page.locator(".phone")
  await expect(phone).toContainText("€700.00left this month")
  await expect(phone).toContainText("About €50.00 a day until 31 March")
  await expect(phone).toContainText("Next: Electricity, €62.00 on 22 March.")
  await page.getByRole("button", { name: "How we got this" }).click()
  for (const text of ["€3,200.00", "−€1,147.00", "−€250.00", "−€853.00"]) await expect(phone).toContainText(text)
  await page.getByRole("button", { name: "Coming up" }).click()
  await expect(phone).toContainText("€1,080.00still to pay on installments")
  await expect(page.locator(".month-left")).toHaveText([
    "€1,613.00", "€1,613.00", "€1,613.00", "€1,713.00", "€1,713.00", "€1,713.00", "€1,913.00", "€1,953.00", "€2,053.00",
  ])
})

test("the first three purchases, saved in different versions, reach €623.20", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await open(page, "")
  const messages = [
    "Added. €92.00 left for Groceries this month.",
    "Added. €25.60 left for Eating out this month.",
    "Added. €12.80 over on Eating out. You still have €623.20 this month.",
  ]
  for (const [i, text] of messages.entries()) {
    const panel = page.locator(`[data-version="${versions[i]}"].version`)
    await panel.getByRole("button", { name: "Add expense" }).click()
    await panel.getByRole("button", { name: "Looks right" }).click()
    await expect(page.locator(".message-bar p")).toHaveText([text, text, text])
  }
  await expect(page.locator(".home .main-number")).toHaveText(["€623.20", "€623.20", "€623.20"])
  await page.getByRole("button", { name: "Undo" }).first().click()
  await expect(page.locator(".home .main-number").first()).toHaveText("€661.60")
})

test("works with the keyboard, and gives the focus back", async ({ page }) => {
  await open(page, "only=b")
  const add = page.getByRole("button", { name: "Add expense" })
  await add.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { name: "New expense" })).toBeFocused()
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab")
    expect(await page.evaluate(() => !!document.activeElement?.closest(".sheet"))).toBe(true)
  }
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(add).toBeFocused()
})

test("asks for a category, and keeps what was typed when saving fails", async ({ page }) => {
  await open(page, "only=c")
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "to check" }).click()
    await page.getByRole("button", { name: "Looks right" }).click()
  }
  await page.getByRole("button", { name: "1 expense to check" }).click()
  await expect(page.getByRole("dialog")).toContainText("We're not sure about this one. Where does it go?")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByRole("alert")).toHaveText("Choose a category.")

  await open(page, "only=c&state=error&screen=new-expense")
  await page.getByLabel("What was it?").fill("Fruit")
  await page.getByRole("button", { name: "Looks right" }).click()
  await expect(page.getByRole("alert")).toHaveText("That didn't save. Your changes are still here.")
  await expect(page.getByLabel("What was it?")).toHaveValue("Fruit")
  await page.getByRole("button", { name: "Try again" }).last().click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
})

test("hidden amounts are hidden everywhere, and read as hidden", async ({ page }) => {
  await open(page, "only=a")
  await page.getByRole("button", { name: "Hide amounts" }).click()
  await page.getByRole("button", { name: "How we got this" }).click()
  expect(await page.locator(".phone").textContent()).not.toMatch(/[€$]\d/)
  await expect(page.locator(".hero-number")).toContainText("amount hidden")
  await page.getByRole("button", { name: "Coming up" }).click()
  expect(await page.locator(".phone").textContent()).not.toMatch(/[€$]\d/)
})

test("the preview page: buttons on a phone, side by side on a computer", async ({ page }) => {
  await open(page, "")
  await page.getByRole("button", { name: "C: Open page" }).click()
  await expect(page.locator('.version[data-version="c"]')).toBeInViewport({ ratio: 0.95 })
  await expect(page.getByRole("button", { name: "C: Open page" })).toHaveAttribute("aria-pressed", "true")
  await page.setViewportSize({ width: 1440, height: 1000 })
  for (const v of versions) await expect(page.locator(`.version[data-version="${v}"]`)).toBeInViewport({ ratio: 0.95 })
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  expect(axe.violations.map((v) => v.id)).toEqual([])
})

test("every later button says so, and the console stays clean", async ({ page }) => {
  const errors: string[] = []
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(e.message))
  await open(page, "only=a")
  for (const name of ["Settings", "Spending", "Plan", "See all"]) {
    await page.getByRole("button", { name, exact: true }).click()
    await expect(page.locator(".message-bar")).toContainText("This part comes later. It isn't in the preview.")
    await page.getByRole("button", { name: "Close message" }).click()
  }
  expect(errors).toEqual([])

  // Very large text makes the bar taller. The message stays above it.
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addStyleTag({ content: "html { font-size: 200% }" })
  await page.getByRole("button", { name: "Plan", exact: true }).click()
  const message = await page.locator(".message-bar").boundingBox()
  const bar = await page.locator(".bottom-bar").boundingBox()
  expect(message!.y + message!.height).toBeLessThan(bar!.y)
})
