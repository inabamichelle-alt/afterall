import { expect, test, type Page } from "@playwright/test"
import { open } from "./helpers"

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click()
const number = (page: Page) => page.locator(".hero-number")
const message = (page: Page) => page.locator(".message-bar")
const row = (page: Page, name: string) => page.locator(".row", { hasText: name }).first()
const goHome = (page: Page) => page.getByRole("link", { name: "Home", exact: true }).click()

const KITCHEN = "/spending/2027-03-18"
const BY_HAND = "/spending/2027-03-21"

let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on("console", (m) => m.type() === "error" && !m.text().includes("ERR_INTERNET_DISCONNECTED") && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(e.message))
})
test.afterEach(() => expect(errors).toEqual([]))

test.describe("Home", () => {
  test("UC-01: the number, its label and the daily amount need no scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await open(page, "/")
    await expect(number(page)).toHaveText("€700.00")
    for (const text of ["left this month", "About €50.00 a day until 31 March", "€853.00 spent of €1,553.00"]) {
      await expect(page.getByText(text, { exact: true })).toBeInViewport({ ratio: 1 })
    }
    await expect(page.locator(".next")).toHaveText("Next: Electricity, €62.00 on 22 March.")
  })

  test("UC-02: the lines add up exactly", async ({ page }) => {
    await open(page, "/")
    await click(page, "How we got this")
    await expect(page.locator(".calculation dt")).toHaveText(["Income", "Fixed costs", "Installments", "Goals", "Spent so far", "Left"])
    const amounts = await page.locator(".calculation dd").allTextContents()
    expect(amounts).toEqual(["€3,200.00", "−€1,147.00", "−€250.00", "−€250.00", "−€853.00", "€700.00"])
    const cents = amounts.map((a) => Number(a.replace("−", "-").replace(/[^\d-]/g, "")))
    expect(cents.slice(0, -1).reduce((a, b) => a + b)).toBe(cents.at(-1))
  })

  test("UC-03: hides every amount on every screen, also after a reload", async ({ page }) => {
    await open(page, "/")
    await click(page, "Hide amounts")
    await page.reload()
    await click(page, "How we got this")
    for (const path of ["/", "/spending", "/spending?category=shopping", KITCHEN, "/spending/2027-03-16", "/coming-up"]) {
      await open(page, path)
      const text = await page.locator(".app").textContent()
      expect(text?.replace("€1 = $1.10", ""), path).not.toMatch(/[€$]\d/)
      expect(text).toContain("amount hidden")
    }
    await open(page, KITCHEN)
    await click(page, "Split into categories")
    expect(await page.getByRole("dialog").textContent()).not.toMatch(/[€$]\d/)
  })

  test("UC-04: refresh updates the time, or says why it couldn't", async ({ page, context }) => {
    await open(page, "/")
    await expect(page.getByText("Updated 4 minutes ago")).toBeVisible()
    await click(page, "Refresh")
    await expect(page.getByRole("button", { name: "Updating" })).toBeVisible()
    await expect(page.getByText("Updated just now")).toBeVisible()
    await context.setOffline(true)
    await click(page, "Refresh")
    await expect(message(page)).toContainText("You're offline.")
  })

  test("the filter To check still lists all three", async ({ page }) => {
    await open(page, "/spending?year=all&month=all&check=1")
    await expect(page.locator(".spending .row")).toHaveCount(3)
    await expect(page.getByText("3 expenses in all years · €160.00 in total")).toBeVisible()
    await expect(page.getByLabel("Month")).toHaveValue("")
  })

  test("EC-01, EC-02, EC-08: nothing left, over, and no income", async ({ page }) => {
    await open(page, "/?situation=zero")
    await expect(number(page)).toHaveText("€0.00")
    await expect(page.getByText("a day until")).toHaveCount(0)
    await open(page, "/?situation=over")
    await expect(page.locator(".hero")).toContainText("€40.00over this month")
    await click(page, "See what changed")
    await expect(page.locator(".total")).toHaveText("Over€40.00")
    await open(page, "/?situation=no-income")
    await expect(page.locator(".hero")).toContainText("Spent this month")
    await expect(page.getByText("Add your income and we'll show what's left each month.")).toBeVisible()
  })

  test("EC-05, EC-06, EC-09: expected and late income, and plans that are too high", async ({ page }) => {
    await open(page, "/?situation=income-expected")
    await expect(page.getByText("Includes €800.00 still expected from Harrow & Pine")).toBeVisible()
    await open(page, "/?situation=income-late")
    await expect(page.getByText("€800.00 hasn't arrived yet. Leave it out for now?")).toBeVisible()
    await click(page, "Leave it out")
    await expect(page.locator(".hero")).toContainText("€100.00over this month")
    await click(page, "Undo")
    await expect(number(page)).toHaveText("€700.00")
    await open(page, "/?situation=plans-too-high")
    await expect(page.getByText("Your plans add up to more than your income this month")).toBeVisible()
  })

  test("EC-31, EC-32: a bank that can't be reached, or needs to reconnect", async ({ page }) => {
    await open(page, "/?situation=bank-offline")
    await expect(page.getByText("We couldn't reach Ostrel Bank. Your other accounts are up to date.")).toBeVisible()
    await expect(page.getByText("Ostrel Bank was last updated yesterday at 18:05.")).toBeVisible()
    await click(page, "Try again")
    await expect(page.locator(".notice")).toHaveCount(0)
    await open(page, "/?situation=bank-expired")
    await expect(page.getByText("Ostrel Bank needs you to reconnect. Nothing has been lost.")).toBeVisible()
    await click(page, "Reconnect")
    await expect(page.locator(".notice")).toHaveCount(0)
  })

  test("loading never shows €0.00, and offers a way out after 8 seconds", async ({ page }) => {
    await page.clock.install()
    await open(page, "/?situation=loading")
    await expect(page.locator(".hero")).not.toContainText("€")
    await page.clock.fastForward(8_100)
    await expect(page.getByText("This is taking longer than usual")).toBeVisible()
    await click(page, "Keep waiting")
    await expect(page.getByText("This is taking longer than usual")).toHaveCount(0)
    await page.clock.fastForward(8_100)
    await click(page, "Use saved data")
    await expect(number(page)).toHaveText("€700.00")
  })
})

const YEARS = Array.from({ length: 10 }, (_, i) => String(2027 - i))

test.describe("Spending", () => {
  test("UC-13: search, clear, and keep it after opening an expense", async ({ page }) => {
    await open(page, "/spending?year=all&month=all")
    await page.getByLabel("Search", { exact: true }).fill("24,00")
    await expect(row(page, "Velloway Cinema")).toBeVisible()
    await page.getByLabel("Search", { exact: true }).fill("two novels")
    await expect(page.locator(".spending .row")).toHaveCount(1)
    await row(page, "Paper Lantern Books").click()
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Paper Lantern Books")
    await click(page, "Back")
    await expect(page.getByLabel("Search", { exact: true })).toHaveValue("two novels")
    await expect(row(page, "Paper Lantern Books")).toBeFocused()
    await page.getByLabel("Search", { exact: true }).fill("bakery")
    await expect(page.getByText('Nothing found for "bakery".')).toBeVisible()
    await page.locator(".empty").getByRole("button", { name: "Clear search" }).click()
    await expect(page.locator(".spending .row").first()).toBeVisible()
  })

  test("opens on this month, and any month can be chosen", async ({ page }) => {
    await open(page, "/spending")
    const month = page.getByLabel("Month")
    await expect(month.locator("option")).toHaveCount(13)
    await expect(page.getByLabel("Year").locator("option")).toHaveText(["All years", ...YEARS])
    await expect(month).toHaveValue("03")
    await expect(page.locator(".group h2")).toHaveText(["March"])
    await page.getByLabel("Category").selectOption({ label: "Shopping" })
    await expect(page.getByText("2 expenses in March · €140.00 in total")).toBeVisible()
    await month.selectOption({ label: "February" })
    await expect(page.getByText("1 expense in February · €31.50 in total")).toBeVisible()
    await month.selectOption({ label: "All months" })
    await expect(page.getByText("3 expenses in 2027 · €171.50 in total")).toBeVisible()
    await page.getByLabel("Year").selectOption("2026")
    await expect(page.getByText("8 expenses in 2026 · €552.30 in total")).toBeVisible()
    // Still there after opening an expense.
    await page.locator(".spending .row").last().click()
    await click(page, "Back")
    await expect(month).toHaveValue("")
    await expect(page.getByLabel("Year")).toHaveValue("2026")
    await expect(page.getByLabel("Category")).toHaveValue("shopping")
    await page.locator(".filters").getByRole("button", { name: "Clear filters" }).click()
    await expect(month).toHaveValue("03")
    await expect(page.locator(".group h2")).toHaveText(["March"])
  })

  test("the year and the month change on their own", async ({ page }) => {
    await open(page, "/spending")
    const month = page.getByLabel("Month")
    const year = page.getByLabel("Year")
    // Side by side, in one line.
    const [a, b] = [await month.boundingBox(), await year.boundingBox()]
    expect(a?.y).toBe(b?.y)
    await expect(year.locator("option")).toHaveCount(11)
    await year.selectOption("2018")
    await expect(month).toHaveValue("03")
    await expect(page.getByText("10 expenses in March 2018 · €336.03 in total")).toBeVisible()
    await month.selectOption({ label: "June" })
    await expect(page.locator(".group h2")).toHaveText(["June 2018"])
    await expect(page.locator(".found")).toContainText("in June 2018")
    // An opened expense says which year it was.
    await page.locator(".spending .row").first().click()
    await expect(page.locator("main")).toContainText(/\d+ June 2018/)
    await click(page, "Back")
    await expect(month).toHaveValue("06")
    await month.selectOption({ label: "All months" })
    await expect(year).toHaveValue("2018")
    // Changing one never changes the other, in any combination.
    for (const y of ["", "2027", "2018"]) {
      for (const m of ["11", "", "03"]) {
        await month.selectOption(m)
        await year.selectOption(y)
        await expect(month).toHaveValue(m)
        await month.selectOption("06")
        await expect(year).toHaveValue(y)
      }
    }
    await month.selectOption("03")
    await year.selectOption({ label: "All years" })
    await expect(page.locator(".group h2")).toHaveText(YEARS.map((y) => (y === "2027" ? "March" : `March ${y}`)))
    await expect(page.locator(".found")).toContainText("115 expenses in March, all years · €5,368.43 in total")
    await page.reload()
    await expect(month).toHaveValue("03")
    await expect(year).toHaveValue("")
    await month.selectOption({ label: "All months" })
    // Every month since January 2018.
    await expect(page.locator(".group h2")).toHaveCount(9 * 12 + 3)
    await month.selectOption({ label: "November" })
    await year.selectOption("2027")
    await expect(page.getByText("No expenses in November.")).toBeVisible()
  })

  test("a search with no result in this month offers all months", async ({ page }) => {
    await open(page, "/spending?month=01")
    await page.getByLabel("Search", { exact: true }).fill("tarn")
    await expect(page.getByText('Nothing found for "tarn" in January.')).toBeVisible()
    await click(page, "Search all dates")
    await expect(page.getByLabel("Search", { exact: true })).toHaveValue("tarn")
    await expect(page.getByLabel("Year").locator("option:checked")).toHaveText("All years")
    await expect(page.getByLabel("Month").locator("option:checked")).toHaveText("All months")
    await expect(row(page, "Tarn & Tassel")).toBeVisible()
    await open(page, "/spending?year=1999&month=13")
    await expect(page.getByLabel("Month")).toHaveValue("03")
    await expect(page.getByLabel("Year")).toHaveValue("2027")
  })

  test("a split shows and counts its part in the chosen category", async ({ page }) => {
    await open(page, KITCHEN)
    await click(page, "Split into categories")
    const sheet = page.getByRole("dialog")
    await sheet.getByLabel("Amount in euros").nth(0).fill("50")
    await sheet.getByLabel("Category").nth(1).selectOption({ label: "Fun" })
    await sheet.getByLabel("Amount in euros").nth(1).fill("24")
    await click(page, "Save")
    await expect(sheet).toHaveCount(0)
    await open(page, "/spending?category=fun")
    // Fun in March is €58.00, and now €24.00 more.
    await expect(page.locator(".found")).toHaveText("3 expenses in March · €82.00 in total")
    await expect(row(page, "Kitchen shelf")).toContainText("Part of €74.00")
    await expect(row(page, "Kitchen shelf").locator(".row-amount")).toHaveText("€24.00")
  })

  test("UC-14: filters are visible, and clear in one tap", async ({ page }) => {
    await open(page, "/spending?year=all&month=all")
    await page.getByLabel("Category").selectOption({ label: "Health" })
    await page.getByLabel("Account").selectOption({ label: "Cash" })
    await expect(page.getByText("No expenses match these filters.")).toBeVisible()
    await page.locator(".filters").getByRole("button", { name: "Clear filters" }).click()
    await expect(page.getByLabel("Category")).toHaveValue("")
    await page.getByLabel("To check (3)").check()
    await expect(page.locator(".spending .row")).toHaveCount(3)
  })

  test("the list goes back to where it was", async ({ page }) => {
    await open(page, "/spending?year=all&month=all")
    const link = page.locator(".row", { hasText: "Dr. Imani Cole" }).nth(1)
    await link.scrollIntoViewIfNeeded()
    const before = await page.locator(".scroller").evaluate((e) => e.scrollTop)
    expect(before).toBeGreaterThan(500)
    await link.click()
    await expect(page.locator(".detail")).toBeVisible()
    expect(await page.locator(".scroller").evaluate((e) => e.scrollTop)).toBe(0)
    await page.goBack()
    await expect(page.locator(".spending")).toBeVisible()
    expect(await page.locator(".scroller").evaluate((e) => e.scrollTop)).toBe(before)
  })
})

test.describe("Expense detail", () => {
  test("UC-15: a split needs 2 to 5 parts that equal the total", async ({ page }) => {
    await open(page, KITCHEN)
    await click(page, "Split into categories")
    const sheet = page.getByRole("dialog")
    await expect(sheet.getByText("€74.00 still to assign.")).toBeVisible()
    await sheet.getByLabel("Amount in euros").nth(0).fill("50")
    await sheet.getByLabel("Category").nth(1).selectOption({ label: "Fun" })
    await sheet.getByLabel("Amount in euros").nth(1).fill("30")
    await expect(sheet.getByText("€6.00 too much.")).toBeVisible()
    await click(page, "Save")
    await expect(sheet).toBeVisible()
    await expect(sheet.locator(".rest")).toBeFocused()
    await sheet.getByLabel("Amount in euros").nth(1).fill("18,00")
    await expect(sheet.getByText("€6.00 still to assign.")).toBeVisible()
    for (let i = 0; i < 3; i++) await click(page, "Add a part")
    await expect(page.getByRole("button", { name: "Add a part" })).toHaveCount(0)
    for (let i = 0; i < 2; i++) await sheet.getByRole("button", { name: /^Remove part/ }).last().click()
    await sheet.getByLabel("Category").nth(2).selectOption({ label: "Fun" })
    await expect(sheet.getByText("Choose a different category for each part.")).toBeVisible()
    await sheet.getByLabel("Category").nth(2).selectOption({ label: "Health" })
    await sheet.getByLabel("Amount in euros").nth(2).fill("6")
    await expect(sheet.getByText("It all adds up.")).toBeVisible()
    await click(page, "Save")
    await expect(message(page)).toContainText("Split into 3 categories.")
    await expect(page.locator(".facts")).toContainText("Home€50.00Fun€18.00Health€6.00")
    await page.reload()
    await expect(page.locator(".facts")).toContainText("Fun€18.00")
    await click(page, "Edit split")
    await click(page, "Remove the split")
    await expect(message(page)).toContainText("No longer split. All of it is in Home.")
  })

  test("UC-16: every field of an expense added by hand can change, and totals follow", async ({ page }) => {
    await open(page, BY_HAND)
    await click(page, "Edit expense")
    const sheet = page.getByRole("dialog")
    await sheet.getByLabel("Amount").fill("")
    await click(page, "Save")
    await expect(sheet.getByText("Enter an amount.")).toBeVisible()
    await expect(sheet.getByLabel("Amount")).toBeFocused()
    await sheet.getByLabel("Amount").fill("49,10")
    await sheet.getByLabel("Currency").selectOption("USD")
    await sheet.getByLabel("Date").fill("2027-03-19")
    await click(page, "Save")
    await expect(sheet.getByText("Choose today or an earlier date.")).toBeVisible()
    await sheet.getByLabel("Date").fill("2027-03-15")
    await sheet.getByLabel("Shop (optional)").fill("Corner Kettle")
    await sheet.getByLabel("Account").selectOption({ label: "Quillmere" })
    await sheet.getByLabel("Category").selectOption({ label: "Fun" })
    await sheet.getByLabel("What was it? (optional)").fill("Cake for the team")
    await click(page, "Save")
    await expect(message(page)).toContainText("Changes saved.")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Corner Kettle")
    await expect(page.locator(".hero")).toContainText("$49.10€44.64")
    for (const text of ["Monday 15 March", "Quillmere, ending 7725", "Fun", "Cake for the team"]) {
      await expect(page.locator(".facts")).toContainText(text)
    }
    await goHome(page)
    // 700.00 + 34.55 - 44.64
    await expect(number(page)).toHaveText("€689.91")
  })

  test("UC-17: left out of the budget, it stays in the list", async ({ page }) => {
    await open(page, KITCHEN)
    await page.getByRole("switch", { name: "Count in my budget" }).click()
    await expect(message(page)).toContainText("Left out of your budget. €774.00 left this month.")
    await page.getByRole("link", { name: "Spending" }).click()
    await expect(row(page, "Kitchen shelf")).toContainText("Not in your budget")
    await goHome(page)
    await expect(number(page)).toHaveText("€774.00")
  })

  test("UC-18, UC-19: deleting can be undone from its message only", async ({ page }) => {
    await open(page, BY_HAND)
    await click(page, "Delete expense")
    await expect(message(page)).toContainText("Deleted.")
    await page.goto(BY_HAND)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("That expense was removed.")
    await page.evaluate(() => localStorage.clear())
    await open(page, BY_HAND)
    await click(page, "Delete expense")
    await click(page, "Undo")
    await expect(message(page)).toContainText("Undone.")
    await open(page, BY_HAND)
    await expect(number(page)).toHaveText("€34.55")
    await open(page, KITCHEN)
    await expect(page.getByRole("button", { name: "Delete expense" })).toHaveCount(0)
  })

  test("UC-19: the latest change can be undone later, from the detail", async ({ page }) => {
    await open(page, KITCHEN)
    await click(page, "Change category")
    await click(page, "All categories")
    await page.getByRole("dialog").getByLabel("Fun").check()
    await click(page, "Save")
    await expect(message(page)).toContainText("Moved to Fun. We'll remember Brindlewick Homeware.")
    await page.reload()
    await expect(page.locator(".facts")).toContainText("Fun")
    await click(page, "Undo last change")
    await expect(page.locator(".facts")).toContainText("Home")
    await expect(page.getByRole("button", { name: "Undo last change" })).toHaveCount(0)
  })

  test("a suggested category is confirmed with Looks right", async ({ page }) => {
    await open(page, "/spending/2027-03-24")
    await click(page, "Check category")
    await click(page, "Looks right")
    await expect(message(page)).toContainText("€34.00 left for Eating out this month.")
    await goHome(page)
    await expect(page.getByRole("link", { name: "2 expenses to check" })).toBeVisible()
    await open(page, "/spending/2027-03-20")
    await click(page, "Choose a category")
    await expect(page.getByRole("dialog")).toContainText("We're not sure about this one. Where does it go?")
    await click(page, "Save")
    await expect(page.getByRole("dialog")).toContainText("Choose a category.")
  })

  test("fixed costs and bank expenses offer only what they can do", async ({ page }) => {
    await open(page, "/spending/2027-03-rent")
    for (const name of ["Change category", "Split into categories", "Edit expense", "Delete expense"]) {
      await expect(page.getByRole("button", { name })).toHaveCount(0)
    }
    await expect(page.getByRole("switch")).toHaveCount(0)
    await click(page, "Add a note")
    await page.getByLabel("What was it?").fill("Includes heating")
    await click(page, "Save")
    await expect(message(page)).toContainText("Note saved.")
  })
})

test("every bar shows what's used on the left, and what's left on the right", async ({ page }) => {
  for (const path of ["/", "/coming-up"]) {
    await open(page, path)
    // Measured once the bar has stopped moving.
    await page.waitForTimeout(500)
    const bars = await page.locator(".bar").evaluateAll((all) =>
      all.map((bar) => {
        const whole = bar.getBoundingClientRect()
        const left = bar.querySelector(".bar-left")!.getBoundingClientRect()
        return { before: left.left - whole.left, after: whole.right - left.right }
      }),
    )
    expect(bars.length).toBe(path === "/" ? 1 : 9)
    for (const { before, after } of bars) {
      expect(before).toBeGreaterThan(50)
      expect(Math.abs(after)).toBeLessThan(1)
    }
  }
  await expect(page.locator(".key")).toHaveText("Committed Left")
})

test.describe("App and device", () => {
  test("EC-44: says when there is no internet, keeps working, and updates when it is back", async ({ page, context }) => {
    await open(page, "/")
    await context.setOffline(true)
    await expect(page.getByText("You're offline. You can keep using Afterall, and we'll update when you're back.")).toBeVisible()
    await page.getByRole("link", { name: "Spending" }).click()
    await expect(page.locator(".spending .row").first()).toBeVisible()
    await goHome(page)
    await context.setOffline(false)
    await expect(page.getByText("Updated just now")).toBeVisible()
  })

  test("EC-45: works with storage blocked, and says so once", async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("no", "SecurityError") } }),
    )
    await open(page, KITCHEN)
    await expect(page.getByText("Changes won't be saved in this browser. You can still try everything.")).toBeVisible()
    await click(page, "Got it")
    await page.getByRole("switch").click()
    await goHome(page)
    await expect(number(page)).toHaveText("€774.00")
    await expect(page.locator(".notice")).toHaveCount(0)
  })

  test("EC-46: damaged data starts again", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("afterall:v1", '{"version":1,"data":{"expenses":[{}]}}'))
    await open(page, "/")
    await expect(number(page)).toHaveText("€700.00")
  })

  test("EC-47: a double tap on Save saves once", async ({ page }) => {
    await open(page, KITCHEN)
    await click(page, "Edit note")
    await page.getByLabel("What was it?").fill("Shelf")
    await page.getByRole("button", { name: "Save", exact: true }).dblclick()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.locator(".facts")).toContainText("Shelf")
    // Closing twice goes back once.
    await click(page, "Edit note")
    await page.getByRole("button", { name: "Close", exact: true }).dblclick()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Brindlewick Homeware")
  })

  test("EC-48, EC-49: Back closes the sheet, and asks only if something was typed", async ({ page }) => {
    await open(page, "/spending")
    await row(page, "Kitchen shelf").click()
    await click(page, "Edit note")
    await page.goBack()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page).toHaveURL(new RegExp(`${KITCHEN}$`))
    for (const leave of [() => page.goBack(), () => page.keyboard.press("Escape"), () => click(page, "Close")]) {
      await click(page, "Edit note")
      await page.getByLabel("What was it?").fill("Something else")
      await leave()
      await expect(page.getByRole("alertdialog", { name: "Leave without saving?" })).toBeVisible()
      await click(page, "Keep editing")
      await expect(page.getByRole("alertdialog")).toHaveCount(0)
      await expect(page.getByLabel("What was it?")).toHaveValue("Something else")
      await leave()
      await page.getByRole("button", { name: "Leave without saving" }).dblclick()
      await expect(page.locator("dialog")).toHaveCount(0)
      await expect(page).toHaveURL(new RegExp(`${KITCHEN}$`))
    }
    await expect(page.locator(".facts")).toContainText("Kitchen shelf")
  })

  test("EC-50: another tab updates", async ({ page, context }) => {
    await open(page, "/")
    const other = await context.newPage()
    await open(other, KITCHEN)
    await other.getByRole("switch").click()
    await expect(number(page)).toHaveText("€774.00")
  })

  test("EC-54: an unknown address has a way home", async ({ page }) => {
    await open(page, "/nowhere")
    await expect(page.getByRole("heading", { name: "We can't find that page." })).toBeVisible()
    await page.getByRole("link", { name: "Go to Home" }).click()
    await expect(number(page)).toHaveText("€700.00")
  })

  test("ER-05: a save that fails keeps what was typed", async ({ page }) => {
    await open(page, `${KITCHEN}?situation=saving-fails`)
    await click(page, "Edit note")
    await page.getByLabel("What was it?").fill("Shelf")
    await click(page, "Save")
    await expect(page.getByRole("dialog")).toContainText("That didn't save. Your changes are still here.")
    await expect(page.getByLabel("What was it?")).toHaveValue("Shelf")
    await click(page, "Try again")
    await expect(message(page)).toContainText("Note saved.")
    await open(page, `${KITCHEN}?situation=saving-fails`)
    await page.getByRole("switch").click()
    await expect(message(page)).toContainText("That didn't save.")
    await expect(page.getByRole("switch")).toBeChecked()
    await click(page, "Try again")
    await expect(page.getByRole("switch")).not.toBeChecked()
  })

  test("the message stays 10 seconds, and waits while it has the focus", async ({ page }) => {
    await page.clock.install()
    await open(page, KITCHEN)
    await page.getByRole("switch").click()
    await page.mouse.move(0, 0)
    await page.clock.fastForward(9_000)
    await expect(message(page)).toBeVisible()
    await page.getByRole("button", { name: "Undo", exact: true }).focus()
    await page.clock.fastForward(30_000)
    await expect(message(page)).toBeVisible()
    await page.getByRole("switch").focus()
    await page.clock.fastForward(10_100)
    await expect(message(page)).toHaveCount(0)
  })

  test("by keyboard: a sheet holds the focus and gives it back", async ({ page }) => {
    await open(page, KITCHEN)
    const button = page.getByRole("button", { name: "Change category" })
    await button.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("heading", { name: "Change category" })).toBeFocused()
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab")
      // The browser's own address bar is part of the round: then nothing in the page has the focus.
      expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog"))).toBe(true)
    }
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(button).toBeFocused()
  })

  test("no buttons for later phases", async ({ page }) => {
    for (const path of ["/", "/spending", KITCHEN, "/coming-up", "/?situation=empty", "/coming-up?situation=empty"]) {
      await open(page, path)
      for (const name of ["Settings", "Budget", "First use", "Move from another category", "Paying in installments?", "Try a purchase", "Add income", "Add a fixed cost", "Mark as installment"]) {
        await expect(page.getByRole("button", { name })).toHaveCount(0)
        await expect(page.getByRole("link", { name })).toHaveCount(0)
      }
    }
  })

  test("Coming up matches SDD section 10", async ({ page }) => {
    await open(page, "/coming-up")
    await expect(number(page)).toHaveText("€1,080.00")
    await expect(page.locator(".month-left")).toHaveText([
      "€1,613.00", "€1,613.00", "€1,613.00", "€1,713.00", "€1,713.00", "€1,713.00", "€1,913.00", "€1,953.00", "€2,053.00",
    ])
  })
})
