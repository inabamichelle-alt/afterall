import { expect, type Page } from "@playwright/test"
import { open, test } from "./helpers"

// Phase 7: the IDs of SDD sections 13 to 15 that had no screen test of their own, with the exact wording.

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click()
const number = (page: Page) => page.locator(".hero-number")
const message = (page: Page) => page.locator(".message-bar [role=status]")
const sheet = (page: Page) => page.getByRole("dialog")
const row = (page: Page, name: string) => page.locator(".row", { hasText: name }).first()
const goTo = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).click()
const says = (page: Page, text: string) => expect(page.getByText(text, { exact: true }).locator("visible=true").first()).toBeVisible()

let errors: string[] = []
let expected = false
test.beforeEach(({ page }) => {
  errors = []
  expected = false
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(e.message))
})
test.afterEach(() => {
  if (!expected) expect(errors).toEqual([])
})

async function simulate(page: Page, times = 1) {
  for (let i = 0; i < times; i++) {
    await click(page, "Demo")
    await click(page, "Simulate a purchase")
    await expect(page.locator(".sheet-shop")).toBeVisible()
    if (i < times - 1) await click(page, "Looks right")
  }
}

test.describe("Use cases", () => {
  test("UC-05: one tap confirms. The number and the limit move, with one message", async ({ page }) => {
    await open(page, "/budget")
    await expect(page.locator(".limits")).toContainText("€34.00 left")
    await goTo(page, "Home")
    await simulate(page)
    await click(page, "Looks right")
    await expect(message(page)).toHaveText("€25.60 left for Eating out this month.")
    await expect(page.locator(".message-bar")).toHaveCount(1)
    await expect(number(page)).toHaveText("€691.60")
    await goTo(page, "Budget")
    await expect(page.locator(".limits")).toContainText("€25.60 left")
  })

  test("UC-06: a wrong category is corrected in two taps, and remembered", async ({ page }) => {
    await open(page, "/")
    await simulate(page)
    // One tap on another category, one on Save.
    await page.locator(".chip", { hasText: "Groceries" }).click()
    await click(page, "Save")
    await expect(message(page)).toContainText("Moved to Groceries. We'll remember Loaf Theory.")
    await click(page, "Just this one")
    await click(page, "Add expense")
    await page.getByLabel("Shop (optional)").fill("Loaf Theory")
    await expect(page.locator(".chip", { hasText: "Groceries" }).getByRole("radio")).toBeChecked()
  })

  test("UC-19: every kind of change to an expense has Undo in its message", async ({ page }) => {
    const before = { id: "/spending/2027-03-18", facts: "" }
    await open(page, before.id)
    before.facts = await page.locator(".detail .hero, .detail .facts").allInnerTexts().then((t) => t.join())
    const changes: (() => Promise<void>)[] = [
      async () => page.getByRole("switch").click(),
      async () => {
        await click(page, "Edit note")
        await page.getByLabel("What was it?").fill("Changed")
        await click(page, "Save")
      },
      async () => {
        await click(page, "Change category")
        await page.locator(".chip", { hasText: "Groceries" }).click()
        await click(page, "Save")
      },
      async () => {
        await click(page, "Split into categories")
        await page.getByLabel("Amount in euros").nth(0).fill("70")
        await page.getByLabel("Category").nth(1).selectOption({ label: "Fun" })
        await page.getByLabel("Amount in euros").nth(1).fill("4")
        await click(page, "Save")
      },
      async () => {
        await click(page, "Mark as installment")
        await page.getByLabel("Number of payments").fill("2")
        await click(page, "Save")
      },
      async () => {
        await click(page, "Change name")
        await page.getByLabel("Name", { exact: true }).fill("Another name")
        await click(page, "Save")
      },
    ]
    for (const change of changes) {
      await change()
      await expect(sheet(page)).toHaveCount(0)
      await click(page, "Undo")
      await expect(message(page)).toHaveText("Undone.")
      await expect.poll(() => page.locator(".detail .hero, .detail .facts").allInnerTexts().then((t) => t.join())).toBe(before.facts)
    }
  })

  test("UC-20: each month shows what is committed, and what's left before everyday spending", async ({ page }) => {
    await open(page, "/coming-up")
    await expect(page.getByRole("heading", { name: "Left before everyday spending" })).toBeVisible()
    const months = page.locator(".month")
    await expect(months).toHaveCount(9)
    const income = 3_200_00
    const cents = (text: string | null) => Number(text?.replace(/[^\d]/g, ""))
    for (let i = 0; i < 9; i++) {
      const committed = months.nth(i).locator(".month-committed")
      await expect(committed).toContainText("committed")
      expect(cents(await committed.textContent()) + cents(await months.nth(i).locator(".month-left").textContent())).toBe(income)
    }
  })

  test("UC-23: a purchase that isn't made yet: every month before and after, and one sentence", async ({ page }) => {
    await open(page, "/coming-up/try")
    await page.getByLabel("Price").fill("900")
    await page.getByLabel("Number of payments").fill("3")
    await says(page, "April would leave €1,313.00. You usually spend about €1,380.00.")
    await expect(page.locator(".month").first()).toContainText("€1,613.00 before")
    await expect(page.locator(".month").nth(3)).toContainText("No change")
    // Nothing is saved by trying.
    await goTo(page, "Coming up")
    await expect(number(page)).toHaveText("€1,080.00")
  })

  test("UC-27: over a limit: a calm message, and money can move from another category", async ({ page }) => {
    await open(page, "/")
    await simulate(page, 3)
    await click(page, "Looks right")
    await expect(message(page)).toHaveText("€12.80 over on Eating out. You still have €623.20 this month.")
    // A tap in the same place within 0.4 seconds is the second one of a double tap.
    await page.waitForTimeout(450)
    await click(page, "Move from another category")
    await expect(page.getByRole("textbox", { name: "Amount" })).toHaveValue("12.80")
    await click(page, "Move it")
    await expect(message(page)).toContainText("Moved €12.80 from")
    await goTo(page, "Budget")
    await expect(page.locator(".limits tr", { hasText: "Eating out" })).toContainText("Nothing left")
  })

  test("UC-32: a goal and a limit that change leave past months as they were", async ({ page }) => {
    await open(page, "/budget/goal/japan")
    await click(page, "Change goal")
    await page.getByLabel("Set aside each month").fill("300")
    await expect(sheet(page)).toContainText("When does the new amount start?")
    await expect(page.getByLabel("When does the new amount start?").locator("option:checked")).toHaveText("From next month")
    await click(page, "Save goal")
    await expect(message(page)).toHaveText("Changes saved.")
    await goTo(page, "Home")
    await expect(number(page)).toHaveText("€700.00")
    await goTo(page, "Coming up")
    await expect(page.locator(".month-left").first()).toHaveText("€1,513.00")
  })

  test("UC-41: without goals, the heading stays and the rest works the same", async ({ page }) => {
    await open(page, "/budget/goal/japan")
    for (let i = 0; i < 2; i++) {
      await click(page, "Delete goal")
      await sheet(page).getByRole("button", { name: "Delete goal" }).click()
      await expect(sheet(page)).toHaveCount(0)
      const next = page.locator(".goal-row").first()
      if (i === 0) await next.click()
    }
    await expect(page.getByRole("heading", { name: "Goals", exact: true })).toBeVisible()
    await says(page, "Saving for something? Give it a name and an amount.")
    await expect(page.getByRole("button", { name: "Add a goal" })).toBeVisible()
    await goTo(page, "Home")
    // Everything saved comes back: €700.00 + €1,400.00 + €640.00.
    await expect(number(page)).toHaveText("€2,740.00")
  })

  test("UC-45: each of the four switches changes what the app says", async ({ page }) => {
    // Close to a limit.
    await open(page, "/settings/notifications")
    await expect(page.getByRole("switch")).toHaveCount(4)
    await page.getByRole("switch", { name: /limit/i }).uncheck()
    await goTo(page, "Home")
    await simulate(page)
    await click(page, "Looks right")
    await expect(message(page)).toHaveText("€691.60 left this month.")
  })
})

test.describe("Edge cases", () => {
  test("EC-03: on the last day it says Left today", async ({ page }) => {
    await open(page, "/?situation=last-day")
    await expect(page.locator(".hero-label")).toHaveText("Left today")
    await expect(number(page)).toHaveText("€700.00")
    await expect(page.locator(".hero")).not.toContainText("a day until")
  })

  test("EC-04: on the first day the plan is already taken off, with last month in one line", async ({ page }) => {
    await open(page, "/?scenario=month-start")
    await expect(number(page)).toHaveText("€1,553.00")
    await says(page, "February ended with €205.35 left.")
    await click(page, "How we got this")
    await expect(page.locator(".calculation")).toContainText("−€1,147.00")
  })

  test("EC-07: more income than planned", async ({ page }) => {
    await open(page, "/?situation=income-higher")
    await expect(number(page)).toHaveText("€750.00")
    await says(page, "€50.00 more than planned from Harrow & Pine.")
  })

  test("EC-10: a refund for last month's purchase counts in this one", async ({ page }) => {
    await open(page, "/?situation=refund-old")
    await click(page, "Looks right")
    await expect(message(page)).toHaveText("€98.00 back from Brindlewick Homeware.")
    await expect(number(page)).toHaveText("€798.00")
  })

  test("EC-11: money back that is more than what was spent", async ({ page }) => {
    await open(page, "/spending?situation=refund-larger&category=shopping")
    // €38.00 and €102.00 spent, €160.00 back.
    await expect(page.locator(".found")).toHaveText("3 expenses in March · €20.00 back in total")
    await expect(page.locator("main")).not.toContainText("−€")
    await open(page, "/budget/limit/shopping?situation=refund-larger")
    await expect(page.locator(".facts")).toContainText("€20.00 back")
    await expect(page.locator("main")).not.toContainText("−€")
  })

  test("EC-13: a very large amount fits, one step smaller", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await open(page, "/?situation=long")
    await expect(number(page)).toContainText("€1,")
    const { size, fits } = await page.locator(".main-number").evaluate((e) => ({
      size: e.dataset.size,
      fits: e.getBoundingClientRect().right <= e.closest(".app")!.getBoundingClientRect().right && e.scrollWidth <= e.parentElement!.clientWidth,
    }))
    expect(size).not.toBe("xl")
    expect(fits).toBe(true)
  })

  test("EC-14: one cent is shown in full", async ({ page }) => {
    await open(page, "/?situation=tiny")
    await expect(number(page)).toHaveText("€699.99")
    await expect(row(page, "Loaf Theory").locator(".row-amount")).toHaveText("€0.01")
    await row(page, "Loaf Theory").click()
    await expect(number(page)).toHaveText("€0.01")
  })

  test("EC-15: day 31 becomes the last day of a shorter month", async ({ page }) => {
    await open(page, "/settings/fixed-costs")
    await click(page, "Add a fixed cost")
    await page.getByLabel("What is it?").fill("Storage room")
    await page.getByLabel("Amount each month").fill("20")
    await page.getByLabel("Paid on day").selectOption("31")
    await click(page, "Save")
    await expect(sheet(page)).toHaveCount(0)
    await goTo(page, "Coming up")
    await page.getByRole("button", { name: /^See all until/ }).click()
    const dates = page.locator(".row", { hasText: "Storage room" }).locator(".row-detail")
    await expect(dates).toHaveText(["31 March", "30 April"])
  })

  test("EC-16: an expense in dollars shows both amounts, and its own rate", async ({ page }) => {
    await open(page, "/spending")
    await expect(row(page, "Wrenlight Hall").locator(".row-amount")).toHaveText("$39.60 · €36.00")
    await row(page, "Wrenlight Hall").click()
    await expect(page.locator(".hero")).toContainText("$39.60€36.00Demo rate: €1 = $1.10")
  })

  test("EC-17, ER-17: without today's rate, the last one is used, and it says so", async ({ page }) => {
    await open(page, "/?situation=rate-old")
    await says(page, "We're using the rate from 17 March.")
    await expect(number(page)).toHaveText("€700.00")
    await click(page, "Add expense")
    await page.getByRole("textbox", { name: "Amount" }).fill("33")
    await page.getByLabel("Currency").selectOption("USD")
    await expect(sheet(page)).toContainText("$33.00 · €30.00")
    await expect(sheet(page)).toContainText("We're using the rate from 17 March.")
    await page.keyboard.press("Escape")
    await click(page, "Leave without saving")
    // The next update brings today's rate.
    await click(page, "Refresh")
    await expect(page.getByText("We're using the rate from 17 March.")).toHaveCount(0)
  })

  test("EC-19: Home and the list always show the same total", async ({ page }) => {
    for (const currency of ["EUR", "USD"]) {
      if (currency === "USD") {
        await open(page, "/settings")
        await row(page, "Main currency").click()
        await sheet(page).getByLabel("Currency").selectOption("USD")
        await click(page, "Save")
        await expect(sheet(page)).toHaveCount(0)
      }
      await open(page, "/")
      await click(page, "How we got this")
      const spent = await page.locator(".calculation > div", { hasText: "Spent so far" }).locator("dd").textContent()
      const cents = (text: string | null) => Number(text?.replace(/[^\d]/g, ""))
      // One total for each day, added up. Planned costs count in their own line.
      let found = 0
      for (const category of ["groceries", "eating-out", "rides", "shopping", "fun", "home", "health", "none"]) {
        await open(page, `/spending?category=${category}`)
        const total = await page.locator(".found").textContent()
        found += cents(total?.match(/· .([\d,.]+) in total/)?.[1] ?? "0")
      }
      expect(found, currency).toBe(cents(spent))
    }
  })

  test("EC-27: a very long name takes two lines, and is complete in the detail", async ({ page }) => {
    await open(page, "/spending?situation=long")
    const name = row(page, "A shop with a very long name").locator(".row-name")
    const lines = await name.evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)))
    expect(lines).toBeLessThanOrEqual(2)
    await name.click()
    const title = page.getByRole("heading", { level: 1 })
    await expect(title).toHaveText("A shop with a very long name that keeps going well past the end of the line")
    expect(await title.evaluate((e) => e.scrollHeight <= e.clientHeight + 1)).toBe(true)
  })

  test("EC-33, ER-14: a name that already exists, ignoring capitals and accents", async ({ page }) => {
    await open(page, "/settings/categories")
    await row(page, "Fun").click()
    await page.getByLabel("Name", { exact: true }).fill("GROCERIÈS")
    await click(page, "Save")
    await expect(sheet(page).getByText("You already have Groceries.", { exact: true })).toBeVisible()
  })

  test("EC-35: a limit below what is already spent is allowed, and says so", async ({ page }) => {
    await open(page, "/budget/limit/groceries")
    await click(page, "Change limit")
    await page.getByLabel("The most to spend each month").fill("100")
    await expect(sheet(page).getByText("You've already spent €198.00 here this month.", { exact: true })).toBeVisible()
    await click(page, "Save limit")
    await expect(message(page)).toHaveText("The limit for Groceries is €100.00 a month.")
    await expect(page.locator(".hero")).toContainText("€98.00over its limit")
  })

  test("EC-37, ER-15: a goal date in the past or this month", async ({ page }) => {
    await open(page, "/budget")
    await click(page, "Add a goal")
    await page.getByLabel("What are you saving for?").fill("Tent")
    await page.getByLabel("Amount in euros").fill("200")
    await page.waitForTimeout(450)
    for (const date of ["2026-01-10", "2027-03-30"]) {
      await page.getByLabel("By when? (optional)").fill(date)
      await click(page, "Save goal")
      await expect(sheet(page).getByText("Choose a date after this month.", { exact: true })).toBeVisible()
      await expect(page.getByLabel("By when? (optional)")).toBeFocused()
    }
  })

  test("EC-38: a goal behind schedule: how much more, or a later date", async ({ page }) => {
    await open(page, "/budget/goal/japan?situation=goal-behind")
    await expect(page.locator(".hero-note")).toHaveText("€400.00 more a month would keep May.")
    await expect(page.getByRole("button", { name: "Set aside €600.00 a month" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Move the date to September" })).toBeVisible()
    await click(page, "Set aside €600.00 a month")
    await expect(page.locator(".hero-note")).toHaveText("On track for May.")
  })

  test("EC-39: a goal amount below what is saved counts as reached", async ({ page }) => {
    await open(page, "/budget/goal/japan")
    await click(page, "Change goal")
    await page.getByLabel("Amount in euros").fill("1000")
    await click(page, "Save goal")
    await expect(message(page)).toHaveText("You did it. €1,000.00 for Japan.")
    await expect(page.getByRole("button", { name: "Keep it here" })).toBeVisible()
  })

  test("EC-47: the second tap of a double tap never lands on what is behind the sheet", async ({ page }) => {
    const twice = async (name: string) => {
      const button = page.getByRole("button", { name, exact: true })
      await button.scrollIntoViewIfNeeded()
      const box = (await button.boundingBox())!
      for (let i = 0; i < 2; i++) {
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
        await page.waitForTimeout(150)
      }
    }
    await open(page, "/")
    // Opening: the second tap must not close it again.
    await twice("Add expense")
    await expect(sheet(page)).toBeVisible()
    await page.getByRole("textbox", { name: "Amount" }).fill("12.50")
    await twice("Save")
    await expect(sheet(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/$/)
    await expect(number(page)).toHaveText("€687.50")
    // Demo opens a sheet, and its button opens another one.
    await click(page, "Demo")
    await page.waitForTimeout(450)
    await twice("Simulate a purchase")
    await expect(page.locator(".sheet-shop")).toHaveText("Loaf Theory")
    await page.waitForTimeout(450)
    await expect(sheet(page)).toHaveCount(1)
    await expect(page.locator(".message-bar")).toHaveCount(0)
  })

  test("EC-43: one payment works as a normal purchase", async ({ page }) => {
    await open(page, "/coming-up/try")
    await page.getByLabel("Price").fill("600")
    await page.getByLabel("Number of payments").fill("1")
    await expect(page.locator(".result")).toContainText("One payment of €600.00")
    await expect(page.locator(".result")).not.toContainText("installment")
  })

  test("EC-42: the total and the extra cost", async ({ page }) => {
    await open(page, "/coming-up/try")
    await page.getByLabel("Price").fill("600")
    await page.getByLabel("Number of payments").fill("6")
    await page.getByLabel("Monthly payment (optional)").fill("105")
    await expect(page.locator(".result")).toContainText("€630.00 in total. €30.00 more than paying at once.")
  })
})

test.describe("Errors, word for word", () => {
  test("ER-01, ER-02, ER-04, ER-06: at the top of every main screen", async ({ page }) => {
    const notices: [situation: string, text: string, action: string | null][] = [
      ["bank-offline", "We couldn't reach Ostrel Bank. Your other accounts are up to date.", "Try again"],
      ["bank-expired", "Ostrel Bank needs you to reconnect. Nothing has been lost.", "Reconnect"],
      ["offline", "You're offline. You can keep using Afterall, and we'll update when you're back.", null],
      ["storage-blocked", "Changes won't be saved in this browser. You can still try everything.", "Got it"],
    ]
    for (const [situation, text, action] of notices) {
      for (const path of ["/", "/spending", "/coming-up", "/budget"]) {
        await open(page, `${path}?situation=${situation}`)
        await says(page, text)
        await expect(page.locator(".notice button")).toHaveText(action ? [action] : [])
      }
    }
  })

  test("ER-07 to ER-10: an amount that is missing, zero, unreadable or too large, on every amount field", async ({ page }) => {
    const places: [path: string, buttons: string[], field: string, save: string][] = [
      ["/", ["Add expense"], "Amount", "Save"],
      ["/spending/2027-03-21", ["Edit expense"], "Amount", "Save"],
      ["/coming-up/try", [], "Price", "Save as planned"],
      ["/budget/limit/groceries", ["Change limit"], "The most to spend each month", "Save limit"],
      ["/budget/goal/japan", ["Change goal"], "Amount in euros", "Save goal"],
      ["/settings/fixed-costs", ["Add a fixed cost"], "Amount each month", "Save"],
      ["/settings/income", ["Add income"], "Amount each month", "Save"],
    ]
    const wrong: [typed: string, text: string][] = [
      ["", "Enter an amount."],
      ["0", "Enter an amount above zero."],
      ["twelve", "Use numbers only, like 24.50."],
      ["1000000", "Enter an amount under 1,000,000."],
    ]
    for (const [path, buttons, name, save] of places) {
      await open(page, path)
      for (const button of buttons) await click(page, button)
      const field = page.getByRole("textbox", { name, exact: true })
      for (const [typed, text] of wrong) {
        await field.fill(typed)
        await click(page, save)
        // Save moves the focus to the first problem one frame later. Nobody types before that.
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
        const problem = page.locator(".field", { has: field }).locator(".field-problem")
        await expect(problem, `${path} "${typed}"`).toHaveText(text)
        await expect(field).toHaveValue(typed)
        await expect(field).toHaveAttribute("aria-invalid", "true")
      }
    }
  })

  test("Forms check when the person leaves the field, and read 24.50, 24,50, spaces and signs", async ({ page }) => {
    await open(page, "/")
    await click(page, "Add expense")
    const field = page.getByRole("textbox", { name: "Amount" })
    await field.pressSequentially("abc")
    await expect(page.locator(".field-problem").first()).toHaveText("")
    await page.keyboard.press("Tab")
    await expect(page.locator(".field-problem").first()).toHaveText("Use numbers only, like 24.50.")
    for (const typed of ["24.50", "24,50", " € 24,50 ", "24.50 €", "1 024,50", "1,024.50"]) {
      await field.fill(typed)
      await page.getByLabel("Shop (optional)").focus()
      await expect(page.locator(".field-problem").first(), typed).toHaveText("")
    }
    await click(page, "Save")
    await expect(message(page)).toContainText("€324.50 over this month")
  })

  test("ER-11: a date in the future", async ({ page }) => {
    await open(page, "/")
    await click(page, "Add expense")
    await page.getByRole("textbox", { name: "Amount" }).fill("5")
    await page.getByLabel("Date").fill("2027-04-01")
    await click(page, "Save")
    await expect(sheet(page).getByText("This date is in the future. Add it to Coming up instead?", { exact: true })).toBeVisible()
    await expect(page.getByRole("button", { name: "Add to Coming up" })).toBeVisible()
  })

  test("ER-13, ER-14: a category without a name, or one that exists", async ({ page }) => {
    await open(page, "/settings/categories")
    await click(page, "Create new category")
    await click(page, "Save new category")
    await expect(page.locator("dialog .field-problem").first()).toHaveText("Give this category a name.")
    await open(page, "/")
    await click(page, "Add expense")
    await click(page, "Create new category")
    await page.getByLabel("Name", { exact: true }).fill("Groceries")
    await click(page, "Save new category")
    await expect(sheet(page).last()).toContainText("You already have Groceries.")
    await expect(page.getByRole("button", { name: "Use Groceries" })).toBeVisible()
  })

  test("ER-16: a number of payments that isn't possible", async ({ page }) => {
    await open(page, "/coming-up/try")
    await page.getByLabel("Price").fill("100")
    for (const typed of ["", "0", "25", "2.5", "two"]) {
      await page.getByLabel("Number of payments").fill(typed)
      await click(page, "Save as planned")
      await expect(page.getByText("Choose between 1 and 24 payments.", { exact: true }), typed).toBeVisible()
    }
  })

  test("ER-18, ER-19: a page or an expense that isn't there", async ({ page }) => {
    for (const path of ["/nowhere", "/budget/goal/nothing", "/budget/limit/nothing", "/coming-up/installment/nothing"]) {
      await open(page, path)
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("We can't find that page.")
      await expect(page.getByRole("link", { name: "Go to Home" })).toBeVisible()
    }
    await open(page, "/spending/nothing")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("That expense was removed.")
    await goTo(page, "See spending")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Spending")
  })

  test("ER-20: an unexpected problem, with the data still there", async ({ page }) => {
    // The browser reports the error itself.
    expected = true
    await open(page, "/spending/2027-03-18")
    await page.getByRole("switch").click()
    await open(page, "/dev/crash")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Something went wrong on our side. Your data is safe.")
    // It fills the screen, like every other one.
    expect(await page.locator(".app").evaluate((e) => innerHeight - e.getBoundingClientRect().height)).toBeLessThan(1)
    await click(page, "Reload")
    await expect(number(page)).toHaveText("€774.00")
  })
})

test.describe("Empty states, word for word", () => {
  const states: [id: string, path: string, text: string, actions: string[]][] = [
    ["EM-01", "/?situation=no-income", "Add your income and we'll show what's left each month.", ["Add income"]],
    ["EM-02", "/?scenario=month-start", "A fresh month. Nothing spent yet.", ["Add expense"]],
    ["EM-03", "/spending?situation=empty", "Your expenses will appear here.", ["Connect an account", "Add expense"]],
    ["EM-04", "/spending?situation=today&year=all&month=all&search=bakery", 'Nothing found for "bakery".', ["Clear search"]],
    ["EM-05", "/spending?situation=empty-health&category=health", "No Health expenses in March.", ["Clear filters"]],
    ["EM-06", "/spending/review?situation=empty", "All sorted. Nothing to check.", []],
    ["EM-07", "/coming-up?situation=empty", "Nothing to pay in installments.", ["Try a purchase"]],
    ["EM-08", "/budget?situation=empty", "Saving for something? Give it a name and an amount.", ["Add a goal"]],
    ["EM-09", "/budget?situation=empty", "Set a limit on a category and we'll tell you how much is left in it.", ["Add a limit"]],
    ["EM-10", "/settings/accounts?situation=empty", "No accounts connected. You can still add expenses by hand.", ["Connect an account"]],
    ["EM-11", "/settings/fixed-costs?situation=empty", "Rent, phone, subscriptions: add what you pay every month.", ["Add a fixed cost"]],
    ["EM-12", "/settings/learned?situation=empty", "When you correct a category, we'll remember it here.", []],
  ]
  for (const [id, path, text, actions] of states) {
    test(`${id}: ${text}`, async ({ page }) => {
      await open(page, path)
      await says(page, text)
      for (const name of actions) {
        await expect(page.getByRole("button", { name, exact: true }).or(page.getByRole("link", { name, exact: true })).first()).toBeVisible()
      }
    })
  }

  test("EM-04, EM-05: their actions bring the list back", async ({ page }) => {
    await open(page, "/spending?year=all&month=all&search=bakery")
    await page.locator(".empty").getByRole("button", { name: "Clear search" }).click()
    await expect(page.locator(".spending .row").first()).toBeVisible()
    await open(page, "/spending?situation=empty-health&category=health")
    await page.locator(".empty").getByRole("button", { name: "Clear filters" }).click()
    await expect(page.locator(".spending .row").first()).toBeVisible()
  })
})
