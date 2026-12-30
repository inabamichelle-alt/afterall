import { expect, type Page } from "@playwright/test"
import { axe, open, problems, test } from "./helpers"

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click()
const number = (page: Page) => page.locator(".hero-number")
const message = (page: Page) => page.locator(".message-bar")
const sheet = (page: Page) => page.getByRole("dialog")
const chip = (page: Page, name: string) => page.locator(".chip", { hasText: name })

let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(e.message))
})
test.afterEach(() => expect(errors).toEqual([]))

async function simulate(page: Page) {
  await click(page, "Demo")
  await click(page, "Simulate a purchase")
  await expect(page.locator(".sheet-shop")).toBeVisible()
}

test("the 8 simulated purchases match SDD section 10", async ({ page }) => {
  await open(page, "/")

  await simulate(page)
  await expect(sheet(page)).toContainText("Loaf Theory")
  await expect(sheet(page)).toContainText("You usually put Loaf Theory here.")
  // The number waits for the sheet to close.
  await expect(number(page)).toHaveText("€700.00")
  await click(page, "Looks right")
  await expect(message(page)).toContainText("€25.60 left for Eating out this month.")
  await expect(number(page)).toHaveText("€691.60")

  await simulate(page)
  await expect(page.locator(".sheet-facts")).toContainText("$33.00€30.00")
  await click(page, "Looks right")
  await expect(message(page)).toContainText("€92.00 left for Groceries this month.")
  await expect(number(page)).toHaveText("€661.60")

  await simulate(page)
  await click(page, "Looks right")
  await expect(message(page)).toContainText("€12.80 over on Eating out. You still have €623.20 this month.")
  await expect(page.getByRole("button", { name: "Move from another category" })).toBeVisible()
  await expect(number(page)).toHaveText("€623.20")

  await simulate(page)
  await expect(chip(page, "Shopping").getByRole("radio")).toBeChecked()
  await click(page, "Create new category")
  await page.getByLabel("Name", { exact: true }).fill("Gifts")
  await click(page, "Save new category")
  await expect(chip(page, "Gifts").getByRole("radio")).toBeChecked()
  await expect(chip(page, "Gifts").locator(".lucide-gift")).toBeVisible()
  await click(page, "Save")
  await expect(message(page)).toContainText(
    "Moved to Gifts. We'll remember Paper Lantern Books. Also change the 2 earlier expenses from Paper Lantern Books?",
  )
  await click(page, "Just this one")
  await expect(message(page)).toHaveCount(0)
  await expect(number(page)).toHaveText("€599.20")

  await simulate(page)
  await expect(sheet(page)).toContainText("Our best guess. Most people file Halden Cycles under Shopping.")
  await click(page, "Looks right")
  await expect(message(page)).toContainText("€69.00 over on Shopping. You still have €470.20 this month.")
  await expect(number(page)).toHaveText("€470.20")

  await simulate(page)
  await expect(page.getByRole("heading", { name: "Money back" })).toBeVisible()
  await expect(page.locator(".sheet-amount")).toHaveText("+€102.00")
  await click(page, "Looks right")
  await expect(message(page)).toContainText("€102.00 back from Tarn & Tassel.")
  await expect(number(page)).toHaveText("€572.20")

  await simulate(page)
  await expect(sheet(page)).toContainText("Is this the same as your earlier €38.40?")
  await click(page, "Leave it for later")
  await expect(number(page)).toHaveText("€533.80")

  await simulate(page)
  await expect(sheet(page)).toContainText("We're not sure about this one. Where does it go?")
  await click(page, "Close")
  await expect(number(page)).toHaveText("€523.80")

  // Number 7 still asks when it is opened later.
  await page.getByRole("link", { name: "See all" }).click()
  await page.locator(".row", { hasText: "Fig & Ferry" }).filter({ hasText: "To check" }).click()
  await click(page, "Check expense")
  await click(page, "Remove this one")
  await expect(message(page)).toContainText("Removed. We kept the earlier one.")
  await page.getByRole("link", { name: "Home", exact: true }).click()
  await expect(number(page)).toHaveText("€562.20")

  await click(page, "Demo")
  await click(page, "Start again")
  await click(page, "Reset demo")
  await expect(number(page)).toHaveText("€700.00")
  await expect(page.locator("dialog")).toHaveCount(0)
  await click(page, "Demo")
  await expect(sheet(page)).toContainText("Next: purchase 1 of 8.")
})

test("Change them: past months follow, and the shop is remembered", async ({ page }) => {
  await page.clock.install()
  await open(page, "/")
  for (let i = 0; i < 3; i++) {
    await simulate(page)
    await click(page, "Looks right")
  }
  await simulate(page)
  await click(page, "All categories")
  await chip(page, "Fun").click()
  await click(page, "Save")
  // The question stays until it is answered.
  await page.clock.fastForward(30_000)
  await click(page, "Change them")
  await expect(message(page)).toContainText("Changed. The 2 earlier expenses are in Fun too.")
  await open(page, "/spending?year=all&month=all&search=paper+lantern")
  await expect(page.locator(".row-detail", { hasText: "Fun" }).or(page.locator(".row-detail", { hasText: "Two novels" }))).toHaveCount(3)
  await open(page, "/")
  await click(page, "Add expense")
  await page.getByLabel("Shop (optional)").fill("paper lantern books")
  await expect(chip(page, "Fun").getByRole("radio")).toBeChecked()
  await expect(sheet(page)).toContainText("Our best guess")
})

test("a new expense is still there after a reload, and an older Undo doesn't take it away", async ({ page }) => {
  await open(page, "/spending/2027-03-18")
  await page.getByRole("switch").click()
  await simulate(page)
  await page.reload()
  await expect(page.locator(".sheet-shop")).toHaveText("Loaf Theory")
  await click(page, "Close")
  await click(page, "Undo last change")
  await expect(page.getByRole("switch")).toBeChecked()
  await page.getByRole("link", { name: "Home", exact: true }).click()
  await expect(number(page)).toHaveText("€691.60")
  await expect(page.getByRole("link", { name: "4 expenses to check" })).toBeVisible()
})

test("UC-07, UC-08: a note with a new expense can be found, and leaving asks first", async ({ page }) => {
  await open(page, "/")
  await simulate(page)
  await page.getByLabel("What was it? (optional)").fill("Croissants for Ada")
  await click(page, "Leave it for later")
  await expect(page.getByRole("alertdialog", { name: "Leave without saving?" })).toBeVisible()
  await click(page, "Keep editing")
  await page.getByRole("button", { name: "Looks right" }).dblclick()
  await expect(page.locator("dialog")).toHaveCount(0)
  await open(page, "/spending?search=croissants")
  await expect(page.locator(".spending .row")).toHaveCount(1)
})

test.describe("Add expense", () => {
  test("UC-09: only the amount is required", async ({ page }) => {
    await open(page, "/")
    await click(page, "Add expense")
    await expect(page.getByLabel("Date")).toHaveValue("2027-03-18")
    await expect(page.getByLabel("How did you pay?")).toHaveValue("cash")
    await expect(page.getByLabel("Currency")).toHaveValue("EUR")
    await click(page, "Save")
    await expect(sheet(page)).toContainText("Enter an amount.")
    await expect(page.getByRole("textbox", { name: "Amount" })).toBeFocused()
    await page.getByRole("textbox", { name: "Amount" }).fill("12,50")
    await page.getByRole("button", { name: "Save", exact: true }).dblclick()
    await expect(message(page)).toContainText("Added. €687.50 left this month.")
    await expect(number(page)).toHaveText("€687.50")
    await expect(page.getByRole("link", { name: "4 expenses to check" })).toBeVisible()
    await click(page, "Undo")
    await expect(number(page)).toHaveText("€700.00")
  })

  test("UC-10: both amounts and the rate, before saving", async ({ page }) => {
    await open(page, "/spending")
    await click(page, "Add expense")
    await page.getByRole("textbox", { name: "Amount" }).fill("33")
    await page.getByLabel("Currency").selectOption("USD")
    await expect(sheet(page)).toContainText("$33.00 · €30.00")
    await expect(sheet(page)).toContainText("Demo rate: €1 = $1.10")
    await page.getByLabel("Shop (optional)").fill("Corner market")
    await expect(sheet(page)).toContainText("Our best guess. The name mentions a market.")
    await click(page, "Save")
    await expect(message(page)).toContainText("Added. €92.00 left for Groceries this month.")
  })

  test("last month, the future, and leaving", async ({ page }) => {
    await open(page, "/")
    await click(page, "Add expense")
    await page.getByRole("textbox", { name: "Amount" }).fill("9")
    await page.getByLabel("Date").fill("2027-03-19")
    await click(page, "Save")
    await expect(sheet(page)).toContainText("This date is in the future. Add it to Coming up instead?")
    await page.keyboard.press("Escape")
    await click(page, "Keep editing")
    await page.getByLabel("Date").fill("2027-02-20")
    await click(page, "Save")
    await expect(message(page)).toContainText("Added to February")
    await expect(number(page)).toHaveText("€700.00")
  })

  test("UC-06: without a shop, nothing is remembered", async ({ page }) => {
    await open(page, "/")
    await click(page, "Add expense")
    await page.getByRole("textbox", { name: "Amount" }).fill("9")
    await chip(page, "Groceries").click()
    await click(page, "Save")
    await expect(message(page)).toContainText("Added.")
    const learned = await page.evaluate(() => JSON.parse(localStorage.getItem("afterall:v1")!).data.learned.map((r: { merchant: string }) => r.merchant))
    expect(learned).not.toContain("Added by hand")
  })
})

test.describe("Checking several", () => {
  test("UC-11: one at a time, with a way to stop and return", async ({ page }) => {
    await open(page, "/")
    await page.getByRole("link", { name: "3 expenses to check" }).click()
    const title = page.getByRole("heading", { level: 1 })
    await expect(title).toHaveText("To check 1 of 3")
    await page.waitForTimeout(450)
    // The second tap of a double tap must not check the next one too.
    await page.getByRole("button", { name: "Looks right" }).or(page.getByRole("button", { name: "Save", exact: true })).dblclick()
    await expect(title).toHaveText("To check 2 of 3")
    await click(page, "Back")
    await page.getByRole("link", { name: "2 expenses to check" }).click()
    await expect(title).toHaveText("To check 1 of 2")
    await page.waitForTimeout(450)
    await page.getByLabel("What was it? (optional)").fill("Something")
    await click(page, "Leave it for later")
    await click(page, "Leave without saving")
    await expect(title).toHaveText("To check 2 of 2")
    await expect(title).toBeFocused()
    await page.waitForTimeout(450)
    await click(page, "Leave it for later")
    await expect(page.getByText("That's all for now. 2 expenses to check.")).toBeVisible()
    await page.getByRole("link", { name: "Go to Home" }).click()
    await expect(page.getByRole("link", { name: "2 expenses to check" })).toBeVisible()
  })

  test("UC-11: back and forth between them, without answering first", async ({ page }) => {
    await open(page, "/spending/review?situation=today")
    const title = page.getByRole("heading", { level: 1 })
    const go = async (name: string) => {
      // Taps in the first moment after an expense opens are ignored.
      await page.waitForTimeout(450)
      await click(page, name)
    }
    const shops: string[] = []
    const seen = async (place: string, buttons: string[]) => {
      await expect(title).toHaveText(`To check ${place}`)
      await expect(page.locator(".moves button")).toHaveText(buttons)
      shops.push((await page.locator(".sheet-shop").textContent()) ?? "")
    }
    await seen("1 of 3", ["Next"])
    await go("Next")
    await expect(title).toBeFocused()
    await seen("2 of 3", ["Previous", "Next"])
    await go("Next")
    await seen("3 of 3", ["Previous"])
    await go("Previous")
    await seen("2 of 3", ["Previous", "Next"])
    expect(new Set(shops).size).toBe(3)
    expect(shops[3]).toBe(shops[1])
    // Something typed is never lost without asking (EC-49).
    await page.getByLabel("What was it? (optional)").fill("Something")
    await go("Previous")
    await click(page, "Keep editing")
    await expect(page.getByLabel("What was it? (optional)")).toHaveValue("Something")
    await click(page, "Previous")
    await click(page, "Leave without saving")
    await seen("1 of 3", ["Next"])
    // One that was checked is passed over.
    await go("Next")
    await page.waitForTimeout(450)
    await page.locator(".chip").first().click()
    await page.getByRole("button", { name: "Looks right" }).or(page.getByRole("button", { name: "Save", exact: true })).click()
    await seen("3 of 3", ["Previous"])
    await go("Previous")
    await seen("1 of 3", ["Next"])
    await go("Next")
    await seen("3 of 3", ["Previous"])
  })

  test("EM-06, and ER-05 while checking", async ({ page }) => {
    await open(page, "/spending/review?situation=empty")
    await expect(page.getByText("All sorted. Nothing to check.")).toBeVisible()
    await open(page, "/spending/review?situation=arrival-fails")
    await page.waitForTimeout(450)
    await click(page, "Looks right")
    await expect(page.getByText("That didn't save. Your changes are still here.")).toBeVisible()
    await click(page, "Try again")
    await expect(page.getByRole("heading", { level: 1 })).toContainText("2 of 4")
  })
})

test.describe("UC-12: a new category", () => {
  test("in Check category: empty, taken, cancelled, saved", async ({ page }) => {
    await open(page, "/spending/2027-03-24")
    await click(page, "Check category")
    await click(page, "Create new category")
    await click(page, "Save new category")
    await expect(page.getByText("Give this category a name.")).toBeVisible()
    await page.getByLabel("Name", { exact: true }).fill("  groceriés")
    await click(page, "Save new category")
    await expect(page.getByText("You already have Groceries.")).toBeVisible()
    await click(page, "Use Groceries")
    await expect(chip(page, "Groceries").getByRole("radio")).toBeChecked()
    await click(page, "Create new category")
    await page.getByLabel("Name", { exact: true }).fill("Dog food")
    await click(page, "Cancel")
    await expect(page.locator("dialog")).toHaveCount(1)
    await click(page, "Create new category")
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Dog food")
    await page.getByLabel("Name", { exact: true }).press("Enter")
    await expect(chip(page, "Dog food").locator(".lucide-paw-print")).toBeVisible()
    await click(page, "Save")
    await expect(page.locator(".facts")).toContainText("Dog food")
    // Undo puts the expense back. The category stays.
    await click(page, "Undo")
    await open(page, "/spending")
    await expect(page.getByLabel("Category").locator("option", { hasText: "Dog food" })).toHaveCount(1)
  })

  test("in Split, for that part", async ({ page }) => {
    await open(page, "/spending/2027-03-18")
    await click(page, "Split into categories")
    await click(page, "Create new category for part 2")
    await page.getByLabel("Name", { exact: true }).fill("Garden")
    await click(page, "Save new category")
    await expect(page.getByLabel("Category").nth(1).locator("option:checked")).toHaveText("Garden")
    await page.getByLabel("Amount in euros").nth(0).fill("50")
    await page.getByLabel("Amount in euros").nth(1).fill("24")
    await click(page, "Save")
    await expect(message(page)).toContainText("Split into 2 categories.")
  })
})

test.describe("Expenses from the bank", () => {
  const says = async (page: Page, situation: string, text: string, left: string) => {
    await open(page, `/?situation=${situation}`)
    await expect(message(page)).toContainText(text)
    await expect(number(page)).toHaveText(left)
  }

  test("EC-20, EC-21, EC-24: changed, released, and between own accounts", async ({ page }) => {
    await says(page, "hold-settles", "Fig & Ferry changed from €38.40 to €42.00", "€658.00")
    await says(page, "hold-released", "A €38.40 hold from Fig & Ferry was released", "€700.00")
    await says(page, "transfer", "Between your accounts", "€700.00")
  })

  test("EC-22: a duplicate can stay, and is then sorted", async ({ page }) => {
    await open(page, "/?situation=duplicate")
    await click(page, "Keep both")
    await click(page, "Looks right")
    await expect(message(page)).toContainText("over on Eating out")
    await expect(number(page)).toHaveText("€623.20")
  })

  test("EC-23: joined with the one added by hand", async ({ page }) => {
    await open(page, "/?situation=added-by-hand")
    await expect(sheet(page)).toContainText("You added €38.40 by hand on 16 March. Is it the same expense?")
    await click(page, "Join them")
    await expect(message(page)).toContainText("Joined. Your note and category are still here.")
    await expect(number(page)).toHaveText("€661.60")
    await expect(page.locator(".row", { hasText: "Fig & Ferry" }).first()).toContainText("With Sam")
  })

  test("EC-25: a withdrawal counts until it is answered", async ({ page }) => {
    await open(page, "/?situation=withdrawal")
    await click(page, "Leave it for later")
    await expect(number(page)).toHaveText("€640.00")
    await page.getByRole("link", { name: "4 expenses to check" }).click()
    await page.waitForTimeout(450)
    await click(page, "Still in my wallet")
    await expect(message(page)).toContainText("Between your accounts")
    await page.getByRole("link", { name: "Home", exact: true }).click()
    await expect(number(page)).toHaveText("€700.00")
    await open(page, "/?situation=withdrawal")
    await click(page, "Spent")
    await chip(page, "Groceries").click()
    await click(page, "Save")
    await expect(message(page)).toContainText("Moved to Groceries.")
    await expect(number(page)).toHaveText("€640.00")
  })

  test("EC-26: a name can be changed for good", async ({ page }) => {
    await open(page, "/spending/2027-03-20")
    await click(page, "Change name")
    await page.getByLabel("Name", { exact: true }).fill("Klar Studio")
    await click(page, "Save")
    await expect(message(page)).toContainText("We'll call it Klar Studio from now on.")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Klar Studio")
    await open(page, "/?situation=unreadable")
    await click(page, "Change name")
    await page.getByLabel("Name", { exact: true }).fill("Bakery on the corner")
    await page.getByLabel("Name", { exact: true }).press("Enter")
    await expect(page.locator(".sheet-shop")).toHaveText("Bakery on the corner")
    await expect(sheet(page)).toBeVisible()
  })

  test("EC-28: 8 at once is one message", async ({ page }) => {
    await open(page, "/?situation=eight")
    await expect(message(page)).toHaveCount(1)
    await expect(message(page)).toContainText("8 new expenses to check")
    await click(page, "Check them")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("To check 1 of 11")
  })

  test("EC-29: from last month", async ({ page }) => {
    await open(page, "/?situation=last-month")
    await click(page, "Looks right")
    await expect(message(page)).toContainText("Added to February")
    await expect(number(page)).toHaveText("€700.00")
  })

  test("EC-30: a fixed cost changes", async ({ page }) => {
    await open(page, "/?situation=cost-changed")
    await expect(message(page)).toContainText("Electricity was €71.00 instead of €62.00. Use this from now on?")
    await expect(number(page)).toHaveText("€691.00")
    await click(page, "Use it from now on")
    await expect(message(page)).toContainText("Electricity is €71.00 a month from now on.")
    await page.getByRole("link", { name: "Coming up" }).click()
    await expect(page.locator(".month-left").first()).toHaveText("€1,604.00")
  })
})

test.describe("Demo controls", () => {
  test("scenarios save nothing, and lead back", async ({ page }) => {
    await open(page, "/")
    await simulate(page)
    await click(page, "Looks right")
    await click(page, "Demo")
    await click(page, "Start of month")
    await expect(number(page)).toHaveText("€1,553.00")
    await expect(page.getByText("Includes €800.00 still expected from Harrow & Pine")).toBeVisible()
    await click(page, "Demo")
    await expect(sheet(page)).toContainText("Nothing you do here is saved.")
    await expect(page.getByRole("button", { name: "Simulate a purchase" })).toHaveCount(0)
    await click(page, "Back to the demo")
    await expect(number(page)).toHaveText("€691.60")
    for (const [name, text] of [["over-budget", "€40.00over this month"], ["bank-offline", "€700.00"], ["empty", "Spent this month"]]) {
      await open(page, `/?scenario=${name}`)
      await expect(page.locator(".hero")).toContainText(text!)
    }
  })

  test("on a computer: beside the app, by keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await open(page, "/")
    await expect(page.locator(".demo-bar")).toHaveCount(0)
    const app = (await page.locator(".app").boundingBox())!
    expect(app.width).toBe(430)
    expect(Math.abs(app.x + 215 - 640)).toBeLessThan(1)
    expect(await axe(page)).toEqual([])
    const button = page.getByRole("button", { name: "Simulate a purchase" })
    await button.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("heading", { name: "New expense", exact: true })).toBeFocused()
    const box = (await sheet(page).boundingBox())!
    expect(Math.abs(box.x - app.x)).toBeLessThan(1)
    await page.keyboard.press("Escape")
    await expect(button).toBeFocused()
    await expect(number(page)).toHaveText("€691.60")
  })

  test("in a frame: it fills it, and Back belongs to the page around it", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await open(page, "/?embed=1")
    expect((await page.locator(".app").boundingBox())!.width).toBe(1280)
    const before = await page.evaluate(() => history.length)
    await simulate(page)
    await page.getByRole("button", { name: "Close", exact: true }).dblclick()
    await expect(page.locator("dialog")).toHaveCount(0)
    await page.getByRole("link", { name: "Spending" }).click()
    await click(page, "Add expense")
    await page.getByRole("textbox", { name: "Amount" }).fill("5")
    await click(page, "Close")
    await click(page, "Keep editing")
    // A quick second tap on Close counts as the same one.
    await page.waitForTimeout(350)
    await click(page, "Close")
    await click(page, "Leave without saving")
    await expect(page.locator("dialog")).toHaveCount(0)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Spending")
    await click(page, "Demo")
    await click(page, "Over budget")
    await expect(page.locator(".hero")).toContainText("€40.00over this month")
    expect(await page.evaluate(() => history.length)).toBe(before)
    expect(await problems(page)).toEqual([])
  })

  test("EC-53: inside another page, it never moves that page", async ({ page }) => {
    await page.setContent(`<div style="height:1500px">Above</div>
      <iframe title="Afterall" src="http://localhost:4180/?embed=1" style="width:390px;height:700px"></iframe><div style="height:1500px">Below</div>`)
    const frame = page.frameLocator("iframe")
    await expect(frame.locator(".hero-number")).toHaveText("€700.00")
    expect(await page.evaluate(() => scrollY)).toBe(0)
    const steps = await page.evaluate(() => history.length)
    await page.evaluate(() => scrollTo(0, 1400))
    for (const name of ["Demo", "Simulate a purchase", "Looks right"]) await frame.getByRole("button", { name, exact: true }).click()
    await frame.getByRole("link", { name: "Spending" }).click()
    await expect(frame.getByRole("heading", { level: 1 })).toHaveText("Spending")
    expect(await page.evaluate(() => [scrollY, history.length])).toEqual([1400, steps])
  })
})
