import { expect } from "@playwright/test"
import { axe, open, test } from "./helpers"

// The demo follows the real day (SDD section 10). `?today=` only exists in the test build.

const home = (day: string) => `/?today=${day}`

for (const [name, day, left] of [
  ["the first day of a month", "2027-01-01", "€700.00"],
  ["a day after every payment", "2026-12-30", "€700.00"],
  ["the last day of a short month", "2027-02-28", "€700.00"],
] as const) {
  test(`every screen works on ${name}`, async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    await open(page, home(day))
    await expect(page.locator("main")).toContainText(left)
    await axe(page)
    for (const path of ["/spending", "/coming-up", "/budget", "/spending/review", "/settings", "/budget/goal/japan", "/budget/limit/rides", "/coming-up/try", "/coming-up/installment/coat"]) {
      await open(page, `${path}?today=${day}`)
      await expect(page.locator("main")).not.toContainText(/NaN|undefined|18 March/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    expect(errors).toEqual([])
  })
}

test("changes stay on another day of the same month, and a new month starts again", async ({ page }) => {
  await open(page, "/budget/goal/japan?today=2026-12-18")
  await page.getByRole("button", { name: "Delete goal" }).click()
  await page.locator("dialog").getByRole("button", { name: "Delete goal" }).click()
  await expect(page.locator(".calculation .total")).toContainText("€2,100.00")
  // The coat was paid on the 25th. It was already counted, so what's left is the same.
  await open(page, "/budget?today=2026-12-30")
  await expect(page.locator(".calculation .total")).toContainText("€2,100.00")
  await expect(page.getByText("Trip to Japan")).toHaveCount(0)
  await open(page, "/budget?today=2027-01-02")
  await expect(page.getByText("It's a new month, so the demo starts again.")).toBeVisible()
  await expect(page.locator(".calculation .total")).toContainText("€700.00")
  await expect(page.getByRole("link", { name: /Trip to Japan/ })).toBeVisible()
})
