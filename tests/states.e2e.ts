import { expect, test, type Page } from "@playwright/test"
import { axe, open, problems } from "./helpers"

// Every screen in every state: axe, 393px, 320px, and 320px with 200% text (EC-51), then on its side (EC-52).

const situations = [
  "today", "loading", "empty", "no-income", "bank-offline", "bank-expired", "offline", "storage-blocked", "over", "zero",
  "income-expected", "income-late", "plans-too-high", "refund", "long",
]
const screens = [
  { name: "home", path: "/" },
  { name: "spending", path: "/spending" },
  { name: "expense", path: "/spending/2027-03-21" },
  { name: "coming up", path: "/coming-up" },
  { name: "to check", path: "/spending/review" },
  { name: "try a purchase", path: "/coming-up/try" },
  { name: "installment", path: "/coming-up/installment/sofa" },
]

/** The main number steps down a size just after the text grows. What is still wrong a moment later is a real problem. */
async function lasting(page: Page) {
  if (!(await problems(page)).length) return []
  await page.waitForTimeout(300)
  return problems(page)
}

async function checkEverySize(page: Page, about: string) {
  await page.setViewportSize({ width: 393, height: 852 })
  expect.soft(await axe(page), `axe ${about}`).toEqual([])
  expect.soft(await lasting(page), `393 ${about}`).toEqual([])
  await page.setViewportSize({ width: 320, height: 640 })
  await page.waitForTimeout(100)
  expect.soft(await lasting(page), `320 ${about}`).toEqual([])
  await page.addStyleTag({ content: "html { font-size: 200% }" })
  await page.waitForTimeout(100)
  expect.soft(await lasting(page), `320 at 200% ${about}`).toEqual([])
}

for (const { name, path } of screens) {
  for (const situation of situations) {
    test(`${name}: ${situation}`, async ({ page }) => {
      await open(page, `${path}?situation=${situation}`)
      await checkEverySize(page, `${name} ${situation}`)
    })
  }
}

const others: [name: string, path: string, buttons: string[]][] = [
  ["calculation open", "/?situation=today", ["How we got this"]],
  ["amounts hidden", "/?situation=today", ["Hide amounts"]],
  ["search with no result", "/spending?situation=today&search=bakery", []],
  ["filters on", "/spending?situation=long&category=eating-out&check=1", []],
  ["all months in one category", "/spending?situation=long&year=all&month=all&category=groceries", []],
  ["nothing in this month", "/spending?situation=today&month=01&search=tarn", []],
  ["one month in every year", "/spending?situation=long&year=all&month=03&category=groceries", []],
  ["a month without expenses", "/spending?situation=today&month=11", []],
  ["another year", "/spending?situation=today&year=2018&month=all", []],
  ["an expense from another year", "/spending/2018-06-h3?situation=today", []],
  ["not found", "/nowhere", []],
  ["removed expense", "/spending/nothing", []],
  ["fixed cost", "/spending/2027-03-rent?situation=today", []],
  ["refund", "/spending/refund?situation=refund", []],
  ["category sheet", "/spending/2027-03-24?situation=long", ["Check category", "All categories"]],
  ["note sheet", "/spending/2027-03-21?situation=long", ["Edit note"]],
  ["split sheet with problems", "/spending/2027-03-21?situation=long", ["Split into categories", "Add a part", "Save"]],
  ["edit sheet", "/spending/2027-03-21?situation=long", ["Edit expense"]],
  ["message with undo", "/spending/2027-03-21?situation=long", ["Delete expense"]],
  ["components", "/dev/components", []],
  ["new expense", "/dev/components", ["Open New expense"]],
  ["confirm dialog", "/dev/components", ["Open a confirm dialog"]],
  ["new expense while loading", "/dev/components", ["While loading"]],
  ["duplicate", "/?situation=duplicate", []],
  ["added by hand before", "/?situation=added-by-hand", []],
  ["withdrawal", "/?situation=withdrawal", []],
  ["unreadable name", "/?situation=unreadable", []],
  ["change name over a sheet", "/?situation=unreadable", ["Change name"]],
  ["long name arrives", "/?situation=long-arrives", ["All categories"]],
  ["nothing chosen", "/?situation=unreadable", ["Save"]],
  ["8 at once", "/?situation=eight", []],
  ["a fixed cost changes", "/?situation=cost-changed", []],
  ["add an expense", "/?situation=long", ["Add expense"]],
  ["add an expense with problems", "/?situation=long", ["Add expense", "Save"]],
  ["create a category", "/spending/2027-03-24?situation=long", ["Check category", "Create new category"]],
  ["create a category without a name", "/spending/2027-03-24?situation=long", ["Check category", "Create new category", "Save new category"]],
  ["demo sheet", "/", ["Demo"]],
  ["demo sheet in a scenario", "/?scenario=over-budget", ["Demo"]],
  ["reset the demo", "/", ["Demo", "Reset the demo"]],
  ["start of month", "/?scenario=month-start", []],
  ["in a frame", "/?embed=1", []],
  ["planned purchases", "/coming-up?situation=planned", []],
  ["a late payment", "/coming-up?situation=payment-late", []],
  ["a late installment", "/coming-up/installment/sofa?situation=payment-late", []],
  ["a planned installment", "/coming-up/installment/plan-1?situation=planned", []],
  ["an installment in dollars", "/coming-up/installment/coat?situation=today", []],
  ["an installment with an extra cost", "/coming-up/installment/installment-2027-03-18?situation=in-payments", []],
  ["pay off early", "/coming-up/installment/sofa?situation=long", ["Pay off early"]],
  ["paid off", "/coming-up/installment/laptop?situation=today", ["Pay off early", "Mark as paid off"]],
  ["mark as installment, with problems", "/spending/2027-03-24?situation=long", ["Mark as installment", "Save"]],
  ["a refund on an installment", "/coming-up?situation=installment-refund", []],
  ["a refund taken off", "/spending?situation=installment-refund", ["Take it off"]],
  ["the last payment", "/coming-up?situation=last-payment", []],
  ["try a purchase, with problems", "/coming-up/try?situation=long", ["Save as planned"]],
]
for (const [name, path, buttons] of others) {
  test(`also: ${name}`, async ({ page }) => {
    await open(page, path)
    for (const button of buttons) await page.getByRole("button", { name: button, exact: true }).click()
    await checkEverySize(page, name)
  })
}

const tried: [name: string, situation: string, price: string, payments: string][] = [
  ["fits", "today", "600", "6"],
  ["short, with 24 payments", "today", "24000", "24"],
  ["very large", "long", "999999.99", "7"],
]
for (const [name, situation, price, payments] of tried) {
  test(`tried: ${name}`, async ({ page }) => {
    await open(page, `/coming-up/try?situation=${situation}`)
    await page.getByLabel("Price").fill(price)
    await page.getByLabel("Number of payments").fill(payments)
    await page.locator(".month-left").first().waitFor()
    await checkEverySize(page, name)
  })
}

test("paying in installments", async ({ page }) => {
  await open(page, "/spending/review?situation=today")
  await page.waitForTimeout(450)
  await page.getByRole("button", { name: "Leave it for later" }).click()
  await page.waitForTimeout(450)
  await page.getByRole("button", { name: "Paying in installments?" }).click()
  await page.getByLabel("Number of payments").fill("3")
  await checkEverySize(page, "paying in installments")
})

test("a date in the future", async ({ page }) => {
  await open(page, "/?situation=today")
  await page.getByRole("button", { name: "Add expense" }).click()
  await page.getByLabel("Amount", { exact: true }).fill("50")
  await page.getByLabel("Date").fill("2027-04-02")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await page.getByRole("button", { name: "Add to Coming up" }).waitFor()
  await checkEverySize(page, "a date in the future")
})

test("EC-52: on its side, the bottom bar and Save can still be reached", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await open(page, "/spending/2027-03-21?situation=today")
  await expect(page.getByRole("link", { name: "Home" })).toBeInViewport()
  await page.getByRole("button", { name: "Edit expense" }).click()
  await page.getByRole("button", { name: "Save" }).scrollIntoViewIfNeeded()
  await expect(page.getByRole("button", { name: "Save" })).toBeInViewport({ ratio: 1 })
  expect(await problems(page)).toEqual([])
})
