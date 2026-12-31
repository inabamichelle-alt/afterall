import { type Page } from "@playwright/test"

import { press, test } from "./helpers"

// The screens at the size of a phone and twice as sharp. Run with SHOTS=1.
test.skip(!process.env.SHOTS, "only when asked")
test.use({ deviceScaleFactor: 2 })

const folder = process.env.SHOTS_DIR ?? "screenshots/phase-7"

async function shoot(page: Page, name: string, full = false) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  await page.locator(".chat-waiting").waitFor({ state: "detached" })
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
  ["coming-up-planned", "/coming-up?situation=planned", [], true],
  ["coming-up-late", "/coming-up?situation=payment-late"],
  ["coming-up-empty", "/coming-up?situation=empty"],
  ["coming-up-last-payment", "/coming-up?situation=last-payment"],
  ["installment", "/coming-up/installment/sofa?situation=today", [], true],
  ["installment-dollars", "/coming-up/installment/coat?situation=today"],
  ["installment-planned", "/coming-up/installment/plan-1?situation=planned", [], true],
  ["installment-extra-cost", "/coming-up/installment/installment-2027-03-18?situation=in-payments", [], true],
  ["installment-long", "/coming-up/installment/sofa?situation=long"],
  ["pay-off-early", "/coming-up/installment/sofa?situation=today", ["Pay off early"]],
  ["pay-off-over", "/coming-up/installment/laptop?situation=today", ["Pay off early"]],
  ["paid-off", "/coming-up/installment/sofa?situation=today", ["Pay off early", "Mark as paid off"], true],
  ["installment-refund", "/coming-up?situation=installment-refund"],
  ["mark-as-installment", "/spending/2027-03-18?situation=today", ["Mark as installment"]],
  ["budget", "/budget?situation=today", [], true],
  ["budget-empty", "/budget?situation=empty"],
  ["budget-over", "/budget?situation=over-limit", [], true],
  ["budget-long", "/budget?situation=long", [], true],
  ["goal", "/budget/goal/japan?situation=today", [], true],
  ["goal-behind", "/budget/goal/japan?situation=goal-behind", [], true],
  ["goal-reached", "/budget/goal/japan?situation=goal-reached", [], true],
  ["goal-new", "/budget?situation=today", ["Add a goal"]],
  ["goal-delete", "/budget/goal/japan?situation=today", ["Delete goal"]],
  ["limit", "/budget/limit/groceries?situation=today"],
  ["limit-over", "/budget/limit/eating-out?situation=over-limit"],
  ["limit-move", "/budget/limit/eating-out?situation=over-limit", ["Move from another category"]],
  ["limit-new", "/budget?situation=today", ["Add a limit"]],
  ["my-account", "/account?situation=today"],
  ["my-account-edit", "/account?situation=today", ["Edit personal info"]],
  ["settings", "/settings", [], true],
  ["main-currency", "/settings?situation=today", ["Main currency"]],
  ["accounts", "/settings/accounts?situation=today"],
  ["accounts-empty", "/settings/accounts?situation=no-bank"],
  ["connect", "/settings/accounts?situation=today", ["Connect an account"]],
  ["disconnect", "/settings/accounts?situation=today", ["Ostrel Bank"]],
  ["fixed-costs", "/settings/fixed-costs?situation=today"],
  ["fixed-cost-change", "/settings/fixed-costs?situation=today", ["Electricity"]],
  ["income", "/settings/income?situation=today"],
  ["categories", "/settings/categories?situation=today", [], true],
  ["category-edit", "/settings/categories?situation=today", ["Groceries"]],
  ["category-delete", "/settings/categories?situation=today", ["Groceries", "Delete category"]],
  ["learned", "/settings/learned?situation=today"],
  ["notifications", "/settings/notifications?situation=today"],
  ["help", "/help?situation=today"],
  ["faq", "/help/questions?situation=today", ["Why do I have to connect my bank again?"]],
  ["assistant", "/help/assistant?situation=today", ["How much do I have left?"]],
  ["assistant-more-left", "/help/assistant?situation=today", ["How can I have more money left each month?"]],
  ["expense-new", "/?situation=today", ["Add expense"]],
  ["home-without-bank", "/?situation=no-bank", [], true],
  ["try-empty", "/coming-up/try?situation=today"],
  ["try-problems", "/coming-up/try?situation=today", ["Save as planned"]],
  ["sheet-category", "/spending/2027-03-24?situation=today", ["Check category"]],
  ["sheet-split", "/spending/2027-03-18?situation=today", ["Split into categories"]],
  ["sheet-edit", "/spending/2027-03-21?situation=today", ["Edit expense"]],
  ["message-deleted", "/spending/2027-03-21?situation=today", ["Delete expense"]],
  ["new-expense", "/", ["Demo", "Simulate a purchase"]],
  ["new-expense-two-currencies", "/dev/components", ["Open New expense"]],
  ["new-expense-duplicate", "/?situation=duplicate"],
  ["new-expense-by-hand-before", "/?situation=added-by-hand"],
  ["new-expense-withdrawal", "/?situation=withdrawal"],
  ["new-expense-unreadable", "/?situation=unreadable"],
  ["new-expense-long", "/?situation=long-arrives"],
  ["create-category", "/spending/2027-03-24?situation=today", ["Check category", "Create new category"]],
  ["change-name", "/?situation=unreadable", ["Change name"]],
  ["add-expense", "/?situation=today", ["Add expense"]],
  ["review", "/spending/review?situation=today"],
  ["eight-at-once", "/?situation=eight"],
  ["fixed-cost-changed", "/?situation=cost-changed"],
  ["demo", "/", ["Demo"]],
  ["demo-scenario", "/?scenario=over-budget", ["Demo"]],
  ["demo-reset", "/", ["Demo", "Reset the demo"]],
  ["month-start", "/?scenario=month-start"],
  ["rate-old", "/?situation=rate-old"],
  ["limit-money-back", "/budget/limit/shopping?situation=refund-larger"],
  ["last-day", "/?situation=last-day"],
  ["income-higher", "/?situation=income-higher"],
  ["not-found", "/nowhere"],
  ["unexpected", "/dev/crash"],
]

for (const [name, path, buttons = [], full] of screens) {
  test(name, async ({ page }) => {
    await page.goto(path)
    for (const button of buttons) await press(page, button)
    await shoot(page, name, full)
  })
}

test("purchase 4, moved to Gifts", async ({ page }) => {
  await page.goto("/")
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click()
  for (let i = 0; i < 4; i++) {
    await click("Demo")
    await click("Simulate a purchase")
    if (i < 3) await click("Looks right")
  }
  await click("Create new category")
  await page.getByLabel("Name", { exact: true }).fill("Gifts")
  await click("Save new category")
  await shoot(page, "gifts-chosen")
  await click("Save")
  await page.waitForTimeout(600)
  await shoot(page, "gifts-question")
})

for (const [name, what, price, payments] of [
  ["try-bike-fits", "Bike", "600", "6"],
  ["try-phone-close", "Phone", "900", "3"],
  ["try-course-short", "Course", "1800", "4"],
] as const) {
  test(name, async ({ page }) => {
    await page.goto("/coming-up/try?situation=today")
    await page.getByLabel("What is it?").fill(what)
    await page.getByLabel("Price").fill(price)
    await page.getByLabel("Number of payments").fill(payments)
    await shoot(page, name, true)
  })
}

test("paying in installments", async ({ page }) => {
  await page.goto("/spending/review?situation=today")
  await page.waitForTimeout(450)
  await page.getByRole("button", { name: "Leave it for later" }).click()
  await page.waitForTimeout(450)
  await page.getByRole("button", { name: "Paying in installments?" }).click()
  await page.getByLabel("Number of payments").fill("3")
  await shoot(page, "paying-in-installments")
})

test("a date in the future", async ({ page }) => {
  await page.goto("/?situation=today")
  await page.getByRole("button", { name: "Add expense" }).click()
  await page.getByLabel("Amount", { exact: true }).fill("50")
  await page.getByLabel("Date").fill("2027-03-25")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await shoot(page, "date-in-the-future")
})

test("checking several, with a message", async ({ page }) => {
  await page.goto("/spending/review?situation=today")
  await page.waitForTimeout(450)
  await page.getByRole("button", { name: "Looks right" }).click()
  await shoot(page, "review-message")
})

test("a goal is deleted", async ({ page }) => {
  await page.goto("/budget/goal/japan?situation=today")
  await page.getByRole("button", { name: "Delete goal" }).click()
  await page.waitForTimeout(450)
  await page.locator("dialog").getByRole("button", { name: "Delete goal" }).click()
  await page.waitForTimeout(600)
  await shoot(page, "goal-deleted")
})

test("a learned shop is edited", async ({ page }) => {
  await page.goto("/settings/learned?situation=today")
  await page.getByRole("button", { name: "Edit Loaf Theory" }).click()
  await shoot(page, "learned-edit")
  await page.waitForTimeout(450)
  await page.locator("dialog .chip", { hasText: "Groceries" }).click()
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await page.waitForTimeout(600)
  await shoot(page, "learned-edited")
})

test("welcome, after Log out", async ({ page }) => {
  await page.goto("/account?situation=today")
  await page.getByRole("button", { name: "Log out" }).click()
  await shoot(page, "welcome")
})

test("another day", async ({ page }) => {
  await page.goto("/?today=2026-12-30")
  await shoot(page, "home-another-day")
})

test("on a computer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("/")
  await shoot(page, "computer")
  await page.getByRole("button", { name: "Simulate a purchase" }).click()
  await shoot(page, "computer-new-expense")
})
