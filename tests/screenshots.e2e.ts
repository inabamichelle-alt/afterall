import { test, type Page } from "@playwright/test"

// The screens of Phase 3, at the size of a phone and twice as sharp. Run with SHOTS=1.
test.skip(!process.env.SHOTS, "only when asked")
test.use({ deviceScaleFactor: 2 })

const folder = process.env.SHOTS_DIR ?? "screenshots/phase-3"

async function shoot(page: Page, name: string, full = false) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${folder}/${name}.png`, animations: "disabled" })
  if (!full) return
  const height = await page.evaluate(() => {
    const box = document.querySelector(".scroller")!
    return Math.ceil(box.scrollHeight + window.innerHeight - box.clientHeight)
  })
  await page.setViewportSize({ width: 393, height })
  await page.waitForTimeout(200)
  await page.screenshot({ path: `${folder}/${name}-full.png`, animations: "disabled" })
}

const screens: [name: string, path: string, buttons?: string[], full?: boolean][] = [
  ["home", "/?situation=today", [], true],
  ["home-calculation", "/?situation=today", ["How we got this"]],
  ["home-hidden", "/?situation=today", ["Hide amounts"]],
  ["home-over-budget", "/?situation=over"],
  ["home-bank-offline", "/?situation=bank-offline"],
  ["home-empty", "/?situation=empty"],
  ["home-loading", "/?situation=loading"],
  ["home-long", "/?situation=long"],
  ["home-income-late", "/?situation=income-late"],
  ["spending", "/spending?situation=today"],
  ["spending-to-check", "/spending?situation=today&year=all&month=all&check=1"],
  ["spending-category", "/spending?situation=today&category=shopping"],
  ["spending-other-month", "/spending?situation=today&month=01&search=tarn"],
  ["spending-every-march", "/spending?situation=today&year=all&category=fun"],
  ["spending-other-year", "/spending?situation=today&year=2026&month=all"],
  ["spending-nothing-found", "/spending?situation=today&search=bakery"],
  ["expense", "/spending/2027-03-24?situation=today", [], true],
  ["expense-by-hand", "/spending/2027-03-21?situation=today", [], true],
  ["expense-two-currencies", "/spending/2027-03-16?situation=today"],
  ["expense-long", "/spending/2027-03-21?situation=long", [], true],
  ["coming-up", "/coming-up?situation=today", [], true],
  ["sheet-category", "/spending/2027-03-24?situation=today", ["Check category"]],
  ["sheet-split", "/spending/2027-03-18?situation=today", ["Split into categories"]],
  ["sheet-edit", "/spending/2027-03-21?situation=today", ["Edit expense"]],
  ["message-deleted", "/spending/2027-03-21?situation=today", ["Delete expense"]],
  ["new-expense", "/dev/components", ["Open New expense"]],
]

for (const [name, path, buttons = [], full] of screens) {
  test(name, async ({ page }) => {
    await page.goto(path)
    for (const button of buttons) await page.getByRole("button", { name: button, exact: true }).click()
    await shoot(page, name, full)
  })
}
