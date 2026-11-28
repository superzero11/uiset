import AxeBuilder from "./axe"
import { expect, test, type Page } from "@playwright/test"

// The Payments kit's browser tests, one body for React's kit page (payments.spec.ts) and Solid's
// Payments page (solid/payments.spec.ts): axe in every skin and theme with problems showing, the
// two columns at a phone's width, and a press on Pay that a field's problem doesn't swallow.
// Behavior is in tests/unit/payments.test.tsx and solid-payments*.test.tsx.

type Target = {
  /** Opens the page with the Payments demo; `search` is a query like "?skin=ink&theme=light". */
  open: (page: Page, search?: string) => Promise<void>
}

function paymentsTests(target: Target) {
  const open = async (page: Page, search?: string) => {
    await target.open(page, search)
    const summary = page.getByRole("region", { name: "Order summary" })
    await expect(summary).toBeVisible({ timeout: 20_000 })
    return summary
  }

  for (const skin of ["base", "blueprint", "studio", "phosphor", "ink"]) {
    for (const theme of ["light", "dark"] as const) {
      test(`the Payments kit passes axe in ${skin}, ${theme}`, { tag: "@engine" }, async ({ page, browserName }) => {
        test.fixme(browserName === "firefox", "Playwright's Firefox crashes (\"Page crashed\") while axe scans this page, in Docker, on every try; Chrome and WebKit pass this scan, and Firefox passes the parts' gallery scans and this page's other tests (HISTORY.md decision log, 2026-11-28)")
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
        const summary = await open(page, `?skin=${skin}&theme=${theme}`)
        // A refused code and a short card number, showing their problems.
        await summary.getByRole("textbox", { name: "Discount code" }).fill("SPRING")
        await summary.getByRole("button", { name: "Apply" }).click()
        await expect(summary.getByText(/isn't one we know/)).toBeVisible()
        await page.getByRole("textbox", { name: "Card number" }).fill("4242")
        await page.getByRole("textbox", { name: "Card number" }).blur()
        await expect(page.getByText("Not a whole card number yet.")).toBeVisible()
        const results = await new AxeBuilder({ page }).include(".payments-demo").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([])
      })
    }
  }

  test("at a phone's width the order sits under the payment, and nothing runs past the page", { tag: "@engine" }, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    const summary = await open(page)
    const pay = page.getByRole("button", { name: /^Pay / })
    expect((await summary.boundingBox())!.y).toBeGreaterThan((await pay.boundingBox())!.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })

  test("a press on Pay from a short card number checks the payment: the field's own problem waits for the press to end", { tag: "@engine" }, async ({ page }) => {
    await open(page)
    await page.getByRole("textbox", { name: "Card number" }).fill("4242")
    // Shown as focus left, the problem pushed Pay down mid-press and the click never came.
    await page.getByRole("button", { name: /^Pay / }).click()
    await expect(page.getByText("Expiry is required.")).toBeVisible()
    await expect(page.getByText("Not a whole card number yet.")).toBeVisible()
  })
}

export { paymentsTests }
