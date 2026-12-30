import { expect, type Page } from "@playwright/test"
import { open, test } from "./helpers"

// Phase 6: Budget, My account, Settings and Help (UC-26 to 46), ER-03 and every empty state.

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click()
const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true })
const number = (page: Page) => page.locator(".hero-number")
const message = (page: Page) => page.locator(".message-bar")
const sheet = (page: Page) => page.getByRole("dialog")
const title = (page: Page) => page.getByRole("heading", { level: 1 })
const line = (page: Page, name: string) => page.locator(".calculation > div").filter({ has: page.getByText(name, { exact: true }) })
const row = (page: Page, name: string) => page.locator(".row").filter({ hasText: name })

let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(e.message))
})
test.afterEach(() => expect(errors).toEqual([]))

test.describe("Budget", () => {
  test("shows the same numbers as Home", async ({ page }) => {
    await open(page, "/")
    await click(page, "How we got this")
    const home = await page.locator(".calculation").innerText()
    await link(page, "Budget").click()
    await expect(title(page)).toHaveText("Budget")
    expect(await page.locator(".calculation").innerText()).toBe(home)
    await expect(line(page, "Left")).toContainText("€700.00")
  })

  test("UC-26: add, change and delete a limit", async ({ page }) => {
    await open(page, "/budget")
    await click(page, "Add a limit")
    await click(page, "Save limit")
    await expect(sheet(page)).toContainText("Choose a category")
    // Only categories without a limit.
    await expect(sheet(page).getByLabel("Category").locator("option", { hasText: "Groceries" })).toHaveCount(0)
    await sheet(page).getByLabel("Category").selectOption({ label: "Fun" })
    await expect(sheet(page)).toContainText("You usually spend about")
    await page.getByLabel("The most to spend each month").fill("90")
    await click(page, "Save limit")
    await expect(message(page)).toContainText("The limit for Fun is €90.00 a month.")
    await page.locator(".limit-link", { hasText: "Fun" }).click()
    await expect(title(page)).toHaveText("Fun")
    await click(page, "Change limit")
    await page.getByLabel("The most to spend each month").fill("120")
    await click(page, "Save limit")
    await expect(page.locator(".facts")).toContainText("€120.00")
    await click(page, "Delete limit")
    await expect(title(page)).toHaveText("Budget")
    await expect(message(page)).toContainText("Fun has no limit now.")
    await expect(page.locator(".limit-link", { hasText: "Fun" })).toHaveCount(0)
    await click(page, "Undo")
    await expect(page.locator(".limit-link", { hasText: "Fun" })).toBeVisible()
  })

  test("a limit for a new category", async ({ page }) => {
    await open(page, "/budget")
    await click(page, "Add a limit")
    await click(page, "Create new category")
    await page.getByLabel("Name", { exact: true }).fill("Gifts")
    await click(page, "Save new category")
    await expect(sheet(page).getByLabel("Category").locator("option:checked")).toHaveText("Gifts")
    await page.getByLabel("The most to spend each month").fill("50")
    await click(page, "Save limit")
    await expect(page.locator(".limits")).toContainText("Gifts")
  })

  test("UC-28: moves from another category, for this month", async ({ page }) => {
    await open(page, "/budget/limit/eating-out?situation=over-limit")
    await click(page, "Move from another category")
    await expect(sheet(page).getByLabel("The new limits")).toBeVisible()
    await page.getByRole("textbox", { name: "Amount" }).fill("9999")
    await click(page, "Move it")
    await expect(sheet(page)).toContainText("to give.")
    await page.getByRole("textbox", { name: "Amount" }).fill("20")
    await expect(sheet(page).getByLabel("The new limits")).toContainText("€260.00")
    await click(page, "Move it")
    await expect(message(page)).toContainText("Moved €20.00 from")
    await expect(page.locator(".facts")).toContainText("+€20.00 this month")
    await click(page, "Undo")
    await expect(page.locator(".facts")).not.toContainText("+€20.00")
  })

  test("UC-28: no other limit has room, so it can be raised", async ({ page }) => {
    await open(page, "/budget/limit/eating-out?situation=no-room")
    await click(page, "Move from another category")
    await expect(sheet(page)).toContainText("No other limit has money left this month.")
    await click(page, "Raise the limit")
    await expect(page.getByLabel("The most to spend each month")).toHaveValue("240.00")
  })
})

test.describe("Goals", () => {
  test("UC-29: a new goal, from this month or a later one", async ({ page }) => {
    await open(page, "/budget")
    await click(page, "Add a goal")
    await click(page, "Save goal")
    await expect(sheet(page)).toContainText("Give this goal a name.")
    await expect(page.getByLabel("What are you saving for?")).toBeFocused()
    await page.getByLabel("What are you saving for?").fill("A new bike")
    await page.getByLabel("Amount in euros").fill("600")
    await page.getByLabel("By when? (optional)").fill("2027-08-31")
    await expect(sheet(page).getByLabel("Month", { exact: true }).locator("option:checked")).toHaveText("March")
    await expect(sheet(page)).toContainText("€100.00 a month would reach it by August.")
    await click(page, "Use this amount")
    await expect(sheet(page)).toContainText("€100.00 counts in March. That leaves €600.00.")
    await sheet(page).getByLabel("Month", { exact: true }).selectOption({ label: "June" })
    await expect(sheet(page)).toContainText("€200.00 a month would reach it by August.")
    await click(page, "Use this amount")
    await click(page, "Save goal")
    await expect(message(page)).toContainText("A new bike is one of your goals now.")
    await expect(row(page, "A new bike")).toContainText("Saving starts in June.")
    await expect(line(page, "Left")).toContainText("€700.00")
  })

  test("UC-30: behind schedule, with two ways to go on", async ({ page }) => {
    await open(page, "/budget/goal/japan?situation=goal-behind")
    await page.getByRole("button", { name: /^Move the date to/ }).click()
    await expect(message(page)).toContainText("Changes saved.")
    await expect(page.locator(".hero")).toContainText("On track for")
    await expect(page.getByRole("button", { name: /^Move the date to/ })).toHaveCount(0)
  })

  test("UC-31: reached, then moved to another goal", async ({ page }) => {
    await open(page, "/budget/goal/japan?situation=goal-reached")
    await expect(page.locator(".hero")).toContainText("You did it. €2,600.00 for Japan.")
    await click(page, "Keep it here")
    await expect(message(page)).toContainText("€2,600.00 stays in Japan.")
    await click(page, "Move it to another goal")
    await click(page, "Move it")
    await expect(title(page)).toHaveText("Budget")
    await expect(page.getByRole("link", { name: /Trip to Japan/ })).toHaveCount(0)
    // It had €600.00 to reach, so it is reached too.
    await expect(message(page)).toContainText("You did it. €600.00 for A new bike.")
  })

  test("UC-31: says so when it is reached by hand, unless that is off", async ({ page }) => {
    for (const on of [true, false]) {
      await open(page, "/settings/notifications")
      if (!on) await page.getByLabel("Goal reached").uncheck()
      await page.goto("/budget/goal/japan")
      await click(page, "Change goal")
      await page.getByLabel("Saved (optional)").fill("2600")
      await click(page, "Save goal")
      await expect(message(page)).toContainText(on ? "You did it. €2,600.00 for Japan." : "Changes saved.")
      await click(page, "Undo")
    }
  })

  test("UC-31: spent", async ({ page }) => {
    await open(page, "/budget/goal/japan?situation=goal-reached")
    await click(page, "I spent it")
    await expect(message(page)).toContainText("Trip to Japan is done.")
    await click(page, "Undo")
    await expect(page.getByRole("link", { name: /Trip to Japan/ })).toBeVisible()
  })

  test("UC-32 and EC-33: deleting gives back everything saved", async ({ page }) => {
    await open(page, "/budget/goal/japan")
    await click(page, "Delete goal")
    await expect(sheet(page)).toContainText("The €1,400.00 you saved goes back to what's left this month: €2,100.00.")
    await click(page, "Keep it")
    await expect(sheet(page)).toHaveCount(0)
    await click(page, "Delete goal")
    await sheet(page).getByRole("button", { name: "Delete goal" }).click()
    await expect(message(page)).toContainText("Your goal Trip to Japan has been deleted and the money saved will go to your total amount available.")
    await expect(line(page, "From a deleted goal")).toContainText("€1,200.00")
    await expect(line(page, "Left")).toContainText("€2,100.00")
    await click(page, "Undo")
    await expect(line(page, "Left")).toContainText("€700.00")
  })
})

test.describe("Settings", () => {
  test("UC-35: connect a bank, then disconnect and remove its expenses", async ({ page }) => {
    await open(page, "/settings/accounts")
    await click(page, "Connect an account")
    await expect(sheet(page)).toContainText("Read only. Afterall can never move your money.")
    await expect(sheet(page).locator("input:not([type=radio])")).toHaveCount(0)
    await click(page, "Connect (demo)")
    await expect(sheet(page)).toContainText("Choose a bank.")
    await page.getByRole("radio", { name: /Halvenor/ }).check()
    await click(page, "Connect (demo)")
    await expect(message(page)).toContainText("Halvenor is connected.")
    await expect(row(page, "Halvenor, ending 3360")).toContainText("Updated today at 14:20")
    await row(page, "Ostrel Bank").click()
    await expect(sheet(page)).toContainText("everyday expenses that came from it?")
    await click(page, "Disconnect, remove expenses")
    await expect(message(page)).toContainText("Ostrel Bank is disconnected.")
    await expect(row(page, "Ostrel Bank")).toHaveCount(0)
    await click(page, "Undo")
    await expect(row(page, "Ostrel Bank")).toBeVisible()
  })

  test("UC-35: disconnecting can keep every expense", async ({ page }) => {
    await open(page, "/settings/accounts")
    await row(page, "Ostrel Bank").click()
    await click(page, "Disconnect, keep expenses")
    await expect(message(page)).toContainText("Its past expenses are still here.")
    await link(page, "Home").click()
    await expect(number(page)).toHaveText("€700.00")
    await click(page, "Demo")
    await expect(sheet(page)).toContainText("Connect Ostrel Bank again to simulate its next purchase.")
    await sheet(page).getByRole("link", { name: "Open Accounts" }).click()
    await expect(title(page)).toHaveText("Accounts")
  })

  test("ER-03: a bank can't be connected, and there is always a way on", async ({ page }) => {
    await open(page, "/settings/accounts?situation=connect-fails")
    await click(page, "Connect an account")
    await page.getByRole("radio", { name: /Corvessa/ }).check()
    await click(page, "Connect (demo)")
    await expect(sheet(page).getByRole("alert")).toContainText(
      "We couldn't connect Corvessa. Your bank may need to allow it first. Open your Corvessa app, or call the number on your card. Until then, you can add expenses by hand.",
    )
    await click(page, "Add by hand")
    await expect(sheet(page).getByRole("heading", { name: "New expense" })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(sheet(page)).toHaveCount(0)
    // The next try works.
    await click(page, "Connect an account")
    await page.getByRole("radio", { name: /Corvessa/ }).check()
    await click(page, "Connect (demo)")
    await expect(message(page)).toContainText("Corvessa is connected.")
  })

  test("UC-36: a fixed cost changes from this month or the next", async ({ page }) => {
    await open(page, "/settings/fixed-costs")
    await row(page, "Rent").click()
    await expect(sheet(page)).toContainText("is already paid this month, so this starts in April.")
    await page.keyboard.press("Escape")
    await row(page, "Electricity").click()
    await page.getByLabel("Amount each month").fill("72")
    await click(page, "Save")
    await expect(message(page)).toContainText("Changes saved.")
    await link(page, "Budget").click()
    await expect(line(page, "Left")).toContainText("€690.00")
    await page.goBack()
    await row(page, "Electricity").click()
    await click(page, "Remove fixed cost")
    await click(page, "Stop counting it")
    await expect(message(page)).toContainText("Electricity stops counting from March.")
    await expect(row(page, "Electricity")).toHaveCount(0)
  })

  test("UC-37 and EC-34: create, change and delete a category", async ({ page }) => {
    await open(page, "/settings/categories")
    await click(page, "Create new category")
    await page.getByLabel("Name", { exact: true }).fill("groceries")
    await click(page, "Save new category")
    await expect(sheet(page)).toContainText("Groceries")
    await page.getByLabel("Name", { exact: true }).fill("Plants")
    await page.getByRole("radio", { name: "sprout" }).check()
    await click(page, "Save new category")
    await expect(row(page, "Plants").locator(".lucide-sprout")).toBeVisible()
    await row(page, "Groceries").click()
    await click(page, "Delete category")
    await expect(sheet(page)).toContainText("need another category. Its limit goes too.")
    await click(page, "Delete category")
    await expect(sheet(page)).toContainText("Choose a category")
    await page.getByLabel("Move them to").selectOption({ label: "Plants" })
    await click(page, "Delete category")
    await expect(message(page)).toContainText("Groceries is deleted. Its expenses are in Plants.")
    await click(page, "Undo")
    await expect(row(page, "Groceries")).toBeVisible()
  })

  test("categories change while sorting an expense, and nothing typed is lost", async ({ page }) => {
    await open(page, "/")
    await click(page, "Add expense")
    await page.getByRole("textbox", { name: "Amount" }).fill("12")
    await page.getByLabel("Shop (optional)").fill("Tiny Records")
    await page.locator(".chip", { hasText: "Groceries" }).click()
    await click(page, "Edit categories")
    await sheet(page).last().getByRole("button", { name: "Groceries" }).click()
    await sheet(page).last().getByRole("button", { name: "Delete category" }).click()
    await page.getByLabel("Move them to").selectOption({ label: "Home" })
    await sheet(page).last().getByRole("button", { name: "Delete category" }).click()
    await expect(sheet(page)).toHaveCount(2)
    await expect(page.getByRole("heading", { name: "Categories" })).toBeFocused()
    // Back would take the expense away, so it asks.
    await page.goBack()
    await click(page, "Keep editing")
    await expect(sheet(page)).toHaveCount(2)
    await sheet(page).last().getByRole("button", { name: "Close" }).click()
    await expect(sheet(page)).toHaveCount(1)
    await expect(page.getByRole("textbox", { name: "Amount" })).toHaveValue("12")
    await expect(page.getByLabel("Shop (optional)")).toHaveValue("Tiny Records")
    await expect(page.getByRole("radio", { name: "Home", exact: true })).toBeChecked()
  })

  test("UC-38 and EC-18: the main currency, with a preview", async ({ page }) => {
    await open(page, "/settings")
    await row(page, "Main currency").click()
    await sheet(page).getByLabel("Currency").selectOption("USD")
    await expect(sheet(page).getByLabel("Limits and goals after the change")).toContainText("€320.00 becomes $352.00")
    await click(page, "Save")
    await expect(message(page)).toContainText("Your main currency is the US dollar.")
    await link(page, "Home").click()
    // Each expense converts and rounds on its own, then they are added up (SDD section 10).
    await expect(number(page)).toHaveText("$769.99")
    await click(page, "Undo")
    await expect(number(page)).toHaveText("€700.00")
  })

  test("UC-39: what was learned can be removed", async ({ page }) => {
    await open(page, "/settings/learned")
    const count = await page.locator(".row").count()
    await click(page, "Remove Loaf Theory")
    await expect(message(page)).toContainText("We've forgotten Loaf Theory.")
    await expect(page.locator(".row")).toHaveCount(count - 1)
    await click(page, "Undo")
    await expect(page.locator(".row")).toHaveCount(count)
  })

  test("UC-39: a wrong category is corrected, for new expenses and for earlier ones", async ({ page }) => {
    await open(page, "/settings/learned")
    await click(page, "Edit Loaf Theory")
    await expect(sheet(page).getByRole("heading", { name: "Edit Loaf Theory" })).toBeVisible()
    await expect(sheet(page).getByRole("radio", { name: "Eating out", exact: true })).toBeChecked()
    await sheet(page).locator(".chip", { hasText: "Groceries" }).click()
    await click(page, "Save")
    await expect(message(page)).toContainText("Loaf Theory goes in Groceries from now on. Also change the")
    await expect(row(page, "Loaf Theory")).toContainText("Groceries · Chosen by you")
    await click(page, "Only new ones")
    // The one that waits to be checked follows, and so does the next one from the bank.
    await open(page, "/spending/2027-03-24")
    await expect(page.locator(".facts")).toContainText("Groceries")
    await open(page, "/")
    await click(page, "Demo")
    await click(page, "Simulate a purchase")
    await expect(sheet(page)).toContainText("You usually put Loaf Theory here.")
    await expect(sheet(page).getByRole("radio", { name: "Groceries", exact: true })).toBeChecked()
    // One expense that goes elsewhere doesn't change what was corrected here.
    await sheet(page).locator(".chip", { hasText: "Rides" }).click()
    await click(page, "Save")
    await expect(message(page)).toHaveText(/Moved to Rides\.(?! We'll)/)
    await open(page, "/settings/learned")
    await expect(row(page, "Loaf Theory")).toContainText("Groceries · Chosen by you")
    // Again, and now with the earlier ones.
    await click(page, "Edit Loaf Theory")
    await sheet(page).locator(".chip", { hasText: "Eating out" }).click()
    await click(page, "Save")
    await expect(row(page, "Loaf Theory")).toContainText("Eating out · Chosen by you")
    await click(page, "Change them")
    await expect(message(page)).toContainText(/Changed\. The .* in Eating out too\./)
  })

  test("UC-40: reset asks first", async ({ page }) => {
    await open(page, "/settings")
    await page.getByLabel("Hide amounts").check()
    await page.getByLabel("Hide amounts").uncheck()
    await click(page, "Reset the demo")
    await click(page, "Keep it")
    await expect(title(page)).toHaveText("Settings")
    await click(page, "Reset the demo")
    await click(page, "Reset demo")
    await expect(number(page)).toHaveText("€700.00")
  })

  test("UC-45: without that message, a new expense waits under To check", async ({ page }) => {
    await open(page, "/settings/notifications")
    await page.getByLabel("New expenses to check").uncheck()
    await link(page, "Home").click()
    await click(page, "Demo")
    await click(page, "Simulate a purchase")
    await expect(sheet(page)).toHaveCount(0)
    await expect(page.getByRole("link", { name: "4 expenses to check" })).toBeVisible()
    await expect(message(page)).toHaveCount(0)
    await page.reload()
    await page.goto("/settings/notifications")
    await expect(page.getByLabel("New expenses to check")).not.toBeChecked()
  })
})

test.describe("My account and Help", () => {
  test("UC-42: personal info, saved in this browser", async ({ page }) => {
    await open(page, "/")
    await expect(link(page, "My account")).toHaveText("AM")
    await link(page, "My account").click()
    // The FAQ is inside Help only.
    await expect(page.locator(".screen .row-link .row-name")).toHaveText(["Settings", "Help"])
    await click(page, "Edit personal info")
    await page.getByLabel("Email").fill("sam")
    await click(page, "Save")
    await expect(sheet(page)).toContainText("Use an address like alex@example.com.")
    await page.getByLabel("Email").fill("sam@example.com")
    await page.getByLabel("Name").fill("Sam Lee")
    await click(page, "Save")
    await expect(page.locator(".facts")).toContainText("sam@example.com")
    await page.goto("/")
    await expect(link(page, "My account")).toHaveText("SL")
  })

  test("UC-43: the FAQ, by keyboard and with search", async ({ page }) => {
    await open(page, "/help")
    await page.getByRole("link", { name: /^FAQ/ }).click()
    const question = page.getByRole("button", { name: "What does pending mean?" })
    await question.focus()
    await page.keyboard.press("Enter")
    await expect(question).toHaveAttribute("aria-expanded", "true")
    await expect(page.getByText("The shop has asked for the money")).toBeVisible()
    await page.keyboard.press("Enter")
    await expect(page.getByText("The shop has asked for the money")).toBeHidden()
    await page.getByRole("textbox", { name: "Search" }).fill("refund")
    await expect(page.locator(".found")).toContainText("found")
    await expect(question).toHaveCount(0)
    await page.getByRole("textbox", { name: "Search" }).fill("zzz")
    await expect(page.getByText("No question with these words.")).toBeVisible()
    await page.locator(".empty").getByRole("button", { name: "Clear search" }).click()
    await expect(question).toBeVisible()
  })

  test("UC-44: the assistant answers, and says when it doesn't know", async ({ page }) => {
    await open(page, "/help")
    await page.getByRole("link", { name: /^AI Agent help/ }).click()
    const log = page.getByRole("log")
    await expect(page.getByText("This is a simulated assistant.")).toBeVisible()
    await click(page, "Ask")
    await expect(page.getByText("Write a question first.")).toBeVisible()
    await page.getByLabel("Your question").fill("how much do I have left?")
    await page.keyboard.press("Enter")
    await expect(log).toContainText("Looking for an answer")
    await expect(log).toContainText("You have €700.00 left this month.")
    await page.getByLabel("Your question").fill("how do i set the bank of my pasta sauce")
    await click(page, "Ask")
    await expect(log).toContainText("I don't have an answer for that.")
    await log.locator(".choices button").first().click()
    await expect(log.locator(".turn")).toHaveCount(7)
    // It is still there after looking at something else.
    await page.goBack()
    await page.goForward()
    await expect(log.locator(".turn")).toHaveCount(7)
  })

  test("UC-47: the assistant shows how to have more money left, from the start of its answer", async ({ page }) => {
    await open(page, "/help/assistant?situation=today")
    const question = "How can I optimize my budget so I have more money left for investments?"
    await page.getByLabel("Your question").fill(question)
    await click(page, "Ask")
    const answer = page.locator(".turn").last()
    await expect(answer).toContainText("What to invest in is your choice")
    await expect(answer).toContainText("Eating out: from about €296.00 to €240.00 a month, your own limit. €56.00 less.")
    await expect(page.locator(".turn-you").last()).toBeInViewport({ ratio: 1 })
    // Text in the color of its own background: axe only calls that "unsure".
    for (const words of [page.locator(".turn-you > p").last(), answer.locator(".turn-words")]) {
      const [text, behind] = await words.evaluate((box) => [getComputedStyle(box).color, getComputedStyle(box).backgroundColor])
      expect(text).not.toBe(behind)
    }
    await expect(answer.getByText("Here is how to make room for it.")).toBeInViewport()
    // One of the questions to go on with.
    await click(page, "How can I spend less on Eating out?")
    await expect(page.locator(".turn").last()).toContainText("€672.00 in a year")
    await page.getByRole("link", { name: "Open its limit" }).last().click()
    await expect(page.getByRole("heading", { level: 1, name: "Eating out" })).toBeVisible()
  })

  test("hidden amounts stay hidden in the assistant", async ({ page }) => {
    await open(page, "/")
    await click(page, "Hide amounts")
    await link(page, "My account").click()
    await page.getByRole("link", { name: /^Help/ }).click()
    await page.getByRole("link", { name: /^AI Agent help/ }).click()
    await click(page, "How much do I have left?")
    await expect(page.getByRole("log")).toContainText("You have ••••")
    await expect(page.getByRole("log")).not.toContainText("700")
  })
})

test.describe("Without a bank, a goal or anything else (UC-41, UC-46)", () => {
  test("every empty state has a way on", async ({ page }) => {
    const empties: [path: string, text: string, action: string][] = [
      ["/", "Add your income", "Add income"],
      ["/spending", "", "Add expense"],
      ["/budget", "Saving for something? Give it a name and an amount.", "Add a goal"],
      ["/budget", "Set a limit on a category and we'll tell you how much is left in it.", "Add a limit"],
      ["/coming-up", "", "Add a fixed cost"],
      ["/settings/accounts", "No accounts connected. You can still add expenses by hand.", "Connect an account"],
      ["/settings/income", "", "Add income"],
      ["/settings/fixed-costs", "", "Add a fixed cost"],
    ]
    for (const [path, text, action] of empties) {
      await open(page, `${path}?situation=empty`)
      if (text) await expect(page.locator(".below")).toContainText(text)
      await page.getByRole("button", { name: action, exact: true }).first().click()
      await expect(sheet(page)).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(sheet(page)).toHaveCount(0)
    }
    await open(page, "/settings/learned?situation=empty")
    await expect(page.getByText("When you correct a category, we'll remember it here.")).toBeVisible()
    await open(page, "/?situation=empty")
    await expect(link(page, "My account")).toHaveText("")
    await expect(page.getByRole("button", { name: "Refresh" })).toHaveCount(0)
  })

  test("income, then an expense paid by card, without a bank", async ({ page }) => {
    await open(page, "/?situation=empty")
    await click(page, "Add income")
    await page.getByLabel("Who pays you?").fill("Studio Belmar")
    await page.getByLabel("Amount each month").fill("1000")
    await click(page, "Save")
    await expect(number(page)).toHaveText("€1,000.00")
    await click(page, "Add expense")
    await page.getByRole("textbox", { name: "Amount" }).fill("40")
    await page.getByLabel("How did you pay?").selectOption({ label: "Card" })
    await expect(sheet(page).getByLabel("Account")).toHaveCount(0)
    await click(page, "Save")
    await expect(number(page)).toHaveText("€960.00")
    await page.locator(".row-link").first().click()
    await expect(page.locator(".facts")).toContainText("Card")
  })
})
