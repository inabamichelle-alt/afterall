import { test } from "@playwright/test"

// The nine screens of Phase 2, at the size of a phone and twice as sharp.
test.use({ deviceScaleFactor: 2 })

for (const version of ["a", "b", "c"]) {
  for (const screen of ["home", "new-expense", "coming-up"]) {
    test(`${version} ${screen}`, async ({ page }) => {
      const save = (name: string) => page.screenshot({ path: `screenshots/phase-2/${version}-${screen}${name}.png`, animations: "disabled" })
      await page.goto(`/versions?only=${version}&screen=${screen}`)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(400)
      await save("")
      if (screen === "new-expense") return
      // The same screen in full, for judging the whole page.
      const height = await page.evaluate(() => {
        const scroller = document.querySelector(".scroller")!
        return Math.ceil(scroller.scrollHeight + window.innerHeight - scroller.clientHeight)
      })
      await page.setViewportSize({ width: 393, height })
      await page.waitForTimeout(200)
      await save("-full")
    })
  }
}

for (const screen of ["home", "new-expense", "coming-up"]) {
  test(`compare ${screen}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 980 })
    await page.goto(`/versions?screen=${screen}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(400)
    await page.screenshot({ path: `screenshots/phase-2/compare-${screen}.png`, animations: "disabled" })
  })
}
