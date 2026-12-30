import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"

export const open = async (page: Page, path: string) => {
  await page.goto(path)
  await page.locator(".screen").first().waitFor()
  await page.evaluate(() => document.fonts.ready)
}

/** A button by its name, or a row that opens a sheet by the start of its words. */
export const press = (page: Page, name: string) =>
  page
    .getByRole("button", { name, exact: true })
    .or(page.locator(".row-button").filter({ hasText: name }))
    .last()
    .click()

export const axe = async (page: Page) => {
  // Colors are measured once the sheet has stopped moving.
  await page.waitForTimeout(350)
  const { violations, incomplete } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  // Text in the color of its own background is only "unsure" for axe.
  const invisible = incomplete
    .filter((v) => v.id === "color-contrast")
    .flatMap((v) => v.nodes.filter((n) => n.any.some((check) => check.data?.contrastRatio === 1)))
    .map((n) => `text can't be seen: ${n.target}`)
  return [...violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`), ...invisible]
}

/** Words that stick out or are cut off, sideways scrolling, small tap targets, and tabs that don't fit. */
export const problems = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = []
    const app = document.querySelector(".app")!.getBoundingClientRect()
    const open = document.querySelector("dialog[open]")
    const root = open ?? document.querySelector(".stage")!
    for (const area of [document.documentElement, ...document.querySelectorAll<HTMLElement>(".scroller, dialog[open], .bottom-bar")]) {
      if (area.scrollWidth > area.clientWidth + 1) found.push(`${area.className || area.tagName} scrolls sideways`)
    }
    for (const element of root.querySelectorAll<HTMLElement>("h1, h2, h3, p, legend, dt, dd, button, input, select, label, li span, a")) {
      if (element.closest(".spoken, [aria-hidden=true]") || element.matches(".chip input, .option input")) continue
      const r = element.getBoundingClientRect()
      if (!r.width) continue
      const name = `${element.tagName}.${element.className} ${element.textContent?.slice(0, 40)}`
      if (r.left < app.left - 1 || r.right > app.right + 1) found.push(`outside: ${name}`)
      if (element.matches("button, input, select, .chip, .option, a") && (r.height < 47.5 || r.width < 47.5)) {
        found.push(`small target: ${name} ${Math.round(r.width)}x${Math.round(r.height)}`)
      }
      const cut = element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).overflowX !== "visible"
      if (cut && !element.matches("input, select")) found.push(`cut off: ${name}`)
    }
    for (const label of document.querySelectorAll<HTMLElement>(".tab-label")) {
      if (label.getBoundingClientRect().width > label.closest(".tab")!.getBoundingClientRect().width + 1) found.push(`tab: ${label.textContent}`)
    }
    return found
  })
