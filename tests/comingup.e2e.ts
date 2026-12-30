import { expect, type Page } from "@playwright/test"
import { open, test } from "./helpers"

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click()
const number = (page: Page) => page.locator(".hero-number")
const message = (page: Page) => page.locator(".message-bar")
const sheet = (page: Page) => page.getByRole("dialog")
const months = (page: Page) => page.locator(".month-left")
const row = (page: Page, name: string) => page.locator(".row", { hasText: name }).first()

let errors: string[] = []
test.beforeEach(({ page }) => {
  errors = []
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(e.message))
})
test.afterEach(() => expect(errors).toEqual([]))

async function tryIt(page: Page, price: string, payments: string) {
  await page.getByLabel("Price").fill(price)
  await page.getByLabel("Number of payments").fill(payments)
}

test.describe("Try a purchase", () => {
  test("the three checks of SDD section 10", async ({ page }) => {
    await open(page, "/coming-up")
    await page.getByRole("link", { name: "Try a purchase" }).click()
    await expect(page.getByRole("heading", { name: "Try a purchase" })).toBeFocused()
    const result = page.locator(".result")

    await tryIt(page, "600", "6")
    await expect(result).toContainText("Every month stays above what you usually spend.")
    await expect(months(page)).toHaveText([
      "€1,513.00", "€1,513.00", "€1,513.00", "€1,613.00", "€1,613.00", "€1,613.00", "€1,913.00", "€1,953.00", "€2,053.00",
    ])
    await expect(page.locator(".month").first()).toContainText("€1,613.00 before")
    await expect(page.locator(".month").nth(6)).toContainText("No change")

    await tryIt(page, "900", "3")
    await expect(result).toContainText("April would leave €1,313.00. You usually spend about €1,380.00.")

    await tryIt(page, "1800", "4")
    await expect(result).toContainText("April would leave €1,163.00, about €217.00 less than you usually spend.")
    for (const verdict of [/you can afford/i, /can't afford/i]) await expect(page.locator("main")).not.toContainText(verdict)
  })

  test("UC-24: saved as planned, undone, saved again and removed", async ({ page }) => {
    await open(page, "/coming-up/try")
    await page.getByLabel("What is it?").fill("Bike")
    await tryIt(page, "600", "6")
    await click(page, "Save as planned")
    await expect(page.getByRole("heading", { name: "Coming up" })).toBeVisible()
    await expect(message(page)).toContainText("Bike is planned. You'll find it in Coming up.")
    await expect(row(page, "Bike")).toContainText("6 payments from April")
    await expect(number(page), "still to pay doesn't count a plan").toHaveText("€1,080.00")
    await expect(months(page).first()).toHaveText("€1,513.00")
    await click(page, "Undo")
    await expect(months(page).first()).toHaveText("€1,613.00")

    await page.goto("/coming-up/try")
    await tryIt(page, "600", "6")
    await click(page, "Save as planned")
    await row(page, "Planned purchase").click()
    await expect(page.locator(".hero")).toContainText("Planned. 6 payments from April")
    await click(page, "Remove from Coming up")
    await expect(message(page)).toContainText("Planned purchase is no longer planned.")
    await expect(months(page).first()).toHaveText("€1,613.00")
    await page.getByRole("link", { name: "Home" }).click()
    await expect(number(page)).toHaveText("€700.00")
  })

  test("problems show beside their field, and nothing typed is lost", async ({ page }) => {
    await open(page, "/coming-up/try")
    await click(page, "Save as planned")
    await expect(page.getByText("Enter an amount.")).toBeVisible()
    await expect(page.getByText("Choose between 1 and 24 payments.")).toBeVisible()
    await expect(page.getByLabel("Price")).toBeFocused()
    await tryIt(page, "600", "25")
    await page.getByLabel("Monthly payment").focus()
    await expect(page.getByLabel("Number of payments")).toHaveValue("25")
    await expect(page.getByText("Choose between 1 and 24 payments.")).toBeVisible()
    await expect(months(page)).toHaveCount(0)
    await page.getByLabel("Number of payments").fill("6")
    await page.getByLabel("Monthly payment").fill("90")
    await page.getByLabel("Price").focus()
    await expect(page.getByText("This adds up to less than the price.")).toBeVisible()
  })

  test("EC-12, 42 and 43: uneven, extra cost, one payment and dollars", async ({ page }) => {
    await open(page, "/coming-up/try")
    const result = page.locator(".result")
    await tryIt(page, "100", "3")
    await expect(result).toContainText("3 payments of €33.33, the last one €33.34")
    await tryIt(page, "600", "6")
    await page.getByLabel("Monthly payment").fill("105,00")
    await expect(result).toContainText("€630.00 in total. €30.00 more than paying at once.")
    await expect(months(page).first()).toHaveText("€1,508.00")
    await tryIt(page, "200", "1")
    await expect(page.getByLabel("Monthly payment")).toHaveCount(0)
    await expect(result).toContainText("One payment of €200.00")
    await expect(months(page).first()).toHaveText("€1,413.00")
    await page.getByLabel("Currency").selectOption("USD")
    await tryIt(page, "660", "6")
    await page.getByLabel("Monthly payment").fill("")
    await expect(result).toContainText("$660.00 · €600.00")
    await page.getByLabel("First payment").selectOption("2027-10")
    await expect(months(page).nth(5)).toHaveText("€1,713.00")
    await expect(months(page).nth(6)).toHaveText("€1,813.00")
  })

  test("without income or history there is no sentence", async ({ page }) => {
    await open(page, "/coming-up/try?situation=empty")
    await tryIt(page, "600", "6")
    await expect(page.locator(".result")).toHaveText("6 payments of €100.00")
    await expect(page.getByText("Add your income and we'll show what's left each month.")).toBeVisible()
  })

  test("saving fails: it says so, and keeps what was typed", async ({ page }) => {
    await open(page, "/coming-up/try?situation=saving-fails")
    await tryIt(page, "600", "6")
    await click(page, "Save as planned")
    await expect(page.getByText("That didn't save. Your changes are still here.")).toBeVisible()
    await expect(page.getByLabel("Price")).toHaveValue("600")
    await click(page, "Try again")
    await expect(row(page, "Planned purchase")).toBeVisible()
  })
})

test.describe("Installments", () => {
  test("UC-21: the detail shows where it stands", async ({ page }) => {
    await open(page, "/coming-up")
    await row(page, "Sofa").click()
    await expect(number(page)).toHaveText("€300.00")
    await expect(page.locator(".hero")).toContainText("Payment 4 of 6 is next. Ends June")
    await expect(page.locator(".facts")).toContainText("€600.00")
    await expect(page.locator("ol .row")).toHaveCount(6)
    await page.getByRole("button", { name: "Back" }).click()
    await expect(page.getByRole("link", { name: /Sofa/ })).toBeFocused()
  })

  test("UC-25: paid off early, and undone from its detail after a reload", async ({ page }) => {
    await open(page, "/coming-up/installment/sofa")
    await click(page, "Pay off early")
    await expect(sheet(page).locator("dd")).toHaveText(["€300.00", "€700.00", "€400.00"])
    await expect(sheet(page)).toContainText("€100.00 a month is free from April.")
    await click(page, "Mark as paid off")
    await expect(message(page)).toContainText("Sofa is paid off. €400.00 left this month.")
    await expect(number(page)).toHaveText("€0.00")
    await expect(page.getByRole("button", { name: "Pay off early" })).toHaveCount(0)
    await page.getByRole("link", { name: "Coming up" }).click()
    await expect(number(page)).toHaveText("€780.00")
    await expect(months(page).first()).toHaveText("€1,713.00")

    await page.goto("/coming-up/installment/sofa")
    await click(page, "Undo last change")
    await expect(number(page)).toHaveText("€300.00")
    await page.getByRole("link", { name: "Home" }).click()
    await expect(number(page)).toHaveText("€700.00")
  })

  test("paying off the laptop shows the month going over, before and after", async ({ page }) => {
    await open(page, "/coming-up/installment/laptop")
    await click(page, "Pay off early")
    await expect(sheet(page).locator(".total")).toHaveText("Over after paying it off€20.00")
    await click(page, "Mark as paid off")
    await expect(message(page)).toContainText("€20.00 over this month.")
    await click(page, "See what changed")
    await expect(page.locator(".calculation")).toContainText("€970.00")
  })

  test("EC-54: an installment that doesn't exist", async ({ page }) => {
    await open(page, "/coming-up/installment/nothing")
    await expect(page.getByRole("heading", { name: "We can't find that page." })).toBeVisible()
  })

  test("EC-41: a late payment says so, and arrives", async ({ page }) => {
    await open(page, "/coming-up?situation=payment-late")
    await expect(page.locator(".notice")).toHaveText("The sofa payment hasn't gone through yet.")
    await open(page, "/?situation=payment-late")
    await expect(number(page)).toHaveText("€700.00")
    await open(page, "/coming-up?situation=late-arrives")
    await expect(page.locator(".notice")).toHaveCount(0)
    await expect(row(page, "Sofa")).toContainText("4 of 6")
  })

  test("the last payment", async ({ page }) => {
    await open(page, "/coming-up?situation=last-payment")
    await expect(message(page)).toContainText("That was the last payment for your winter coat. €60.00 a month is free again.")
    await expect(number(page)).toHaveText("€1,020.00")
  })
})

test.describe("From an expense", () => {
  test("UC-22: Halden Cycles in 3 payments, from the sheet", async ({ page }) => {
    await open(page, "/")
    for (let i = 0; i < 5; i++) {
      await click(page, "Demo")
      await click(page, "Simulate a purchase")
      await expect(page.locator(".sheet-shop")).toBeVisible()
      // Only a purchase of €100.00 or more offers it.
      await expect(page.getByRole("button", { name: "Paying in installments?" })).toHaveCount(i === 4 ? 1 : 0)
      if (i < 4) await click(page, "Looks right")
    }
    await click(page, "Paying in installments?")
    await expect(page.getByLabel("Number of payments")).toBeFocused()
    await click(page, "Keep it as one payment")
    await expect(page.getByRole("button", { name: "Paying in installments?" })).toBeFocused()
    await click(page, "Paying in installments?")
    await page.getByLabel("Number of payments").fill("3")
    await expect(sheet(page)).toContainText("3 payments of €43.00")
    await click(page, "Save")
    await expect(message(page)).toContainText("Halden Cycles is in 3 payments. €556.20 left this month.")
    await expect(number(page)).toHaveText("€556.20")
    await page.getByRole("link", { name: "Coming up" }).click()
    await expect(row(page, "Halden Cycles")).toContainText("Payment 2 of 3 is next. Ends May")
    await expect(months(page).first()).toHaveText("€1,570.00")
  })

  test("while checking several, the next one follows", async ({ page }) => {
    await open(page, "/spending/review")
    await page.waitForTimeout(450)
    await click(page, "Leave it for later")
    await page.waitForTimeout(450)
    await click(page, "Paying in installments?")
    await page.getByLabel("Number of payments").fill("3")
    await click(page, "Save")
    await expect(message(page)).toContainText("Tarn & Tassel is in 3 payments. €768.00 left this month.")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/3 of 3/)
  })

  test("removing a plan never shows the not found page", async ({ page }) => {
    await open(page, "/coming-up/installment/plan-1?situation=planned")
    await page.evaluate(() => {
      const seen = window as unknown as { lost: boolean }
      seen.lost = false
      new MutationObserver(() => {
        if (document.body.textContent?.includes("We can't find that page.")) seen.lost = true
      }).observe(document.body, { childList: true, subtree: true })
    })
    await click(page, "Remove from Coming up")
    await expect(page.getByRole("heading", { name: "Coming up" })).toBeVisible()
    expect(await page.evaluate(() => (window as unknown as { lost: boolean }).lost)).toBe(false)
  })

  test("Mark as installment, then back to one payment", async ({ page }) => {
    await open(page, "/spending/2027-03-18")
    await click(page, "Mark as installment")
    await page.getByLabel("Number of payments").fill("4")
    await page.getByLabel("Monthly payment").fill("20")
    await expect(sheet(page)).toContainText("€80.00 in total. €6.00 more than paying at once.")
    await click(page, "Save")
    await expect(message(page)).toContainText("Brindlewick Homeware is in 4 payments. €754.00 left this month.")
    await expect(number(page)).toHaveText("€20.00")
    await page.getByRole("link", { name: "See installment" }).click()
    await expect(page.locator(".facts")).toContainText("€6.00 more than paying at once")
    await click(page, "Back to one payment")
    await expect(message(page)).toContainText("Brindlewick Homeware is one payment again. €700.00 left this month.")
    await expect(row(page, "Brindlewick")).toHaveCount(0)
  })

  test("not for older expenses, and leaving asks first", async ({ page }) => {
    await open(page, "/spending/2027-02-7")
    await expect(page.getByRole("button", { name: "Mark as installment" })).toHaveCount(0)
    await open(page, "/spending/2027-03-18")
    await click(page, "Mark as installment")
    await page.getByLabel("Number of payments").fill("4")
    await page.keyboard.press("Escape")
    await expect(page.getByRole("heading", { name: "Leave without saving?" })).toBeVisible()
    await click(page, "Leave without saving")
    await expect(sheet(page)).toHaveCount(0)
  })

  test("EC-40: a refund is taken off the payments, after asking", async ({ page }) => {
    await open(page, "/coming-up?situation=installment-refund")
    await expect(sheet(page)).toContainText("Take this off your Tarn & Tassel payments?")
    await expect(sheet(page)).toContainText("€68.00 is still to pay. The last payments go first.")
    await click(page, "Take it off")
    await expect(message(page)).toContainText("€68.00 less to pay on Tarn & Tassel. €34.00 counts as money back.")
    await expect(row(page, "Tarn & Tassel")).toHaveCount(0)
    await click(page, "Undo")
    await expect(row(page, "Tarn & Tassel")).toContainText("Payment 2 of 3 is next.")
  })

  test("EC-40: or it counts as money back", async ({ page }) => {
    await open(page, "/coming-up?situation=installment-refund")
    await click(page, "Count as money back")
    await click(page, "Looks right")
    await expect(message(page)).toContainText("€102.00 back from Tarn & Tassel.")
    await expect(row(page, "Tarn & Tassel")).toBeVisible()
  })

  test("ER-11: a future date goes to Coming up", async ({ page }) => {
    await open(page, "/")
    await click(page, "Add expense")
    await page.getByLabel("Amount", { exact: true }).fill("50")
    await page.getByLabel("Shop (optional)").fill("Concert tickets")
    await page.getByLabel("Date").fill("2027-03-25")
    await click(page, "Save")
    await expect(sheet(page)).toContainText("This date is in the future. Add it to Coming up instead?")
    await click(page, "Add to Coming up")
    await expect(message(page)).toContainText("Added to Coming up. €650.00 left this month.")
    await expect(number(page)).toHaveText("€650.00")
    await page.getByRole("link", { name: "Coming up" }).click()
    await expect(row(page, "Concert tickets")).toContainText("One payment on 25 March")
    await row(page, "Concert tickets").click()
    await click(page, "Remove from Coming up")
    await page.getByRole("link", { name: "Home" }).click()
    await expect(number(page)).toHaveText("€700.00")
  })
})
