import AxeBuilder from "../axe"
import { expect, test, type Locator, type Page } from "@playwright/test"

// axe on a Solid kit page in each of the six looks: Base in light and dark, the dark-only skins
// in dark and Ink in light (the others look the same in both themes, as on the components page).
// The kit's pages took only behavior tests until 2026-11-29; React's kit pages had axe all along.

const looks = [
  ["base", "light"],
  ["base", "dark"],
  ["blueprint", "dark"],
  ["studio", "dark"],
  ["phosphor", "dark"],
  ["ink", "light"],
] as const

/**
 * Adds a test per look: open `path` in it, wait for `ready`, and expect no axe violations on the page.
 * `firefoxCrash` marks the scans `fixme` in Firefox, where axe crashes Playwright's page on some.
 */
function axeInEveryLook(kit: string, path: string, ready: (page: Page) => Locator, firefoxCrash = false) {
  for (const [skin, theme] of looks) {
    test(`the Solid ${kit} page passes axe in ${skin}, ${theme}`, { tag: "@engine" }, async ({ page, browserName }) => {
      test.fixme(firefoxCrash && browserName === "firefox", "Playwright's Firefox crashes (\"Page crashed\") while axe scans this page, in Docker, on every try; Chrome and WebKit pass this scan, and Firefox passes this page's other tests (HISTORY.md decision log, 2026-11-29)")
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
      await page.goto(`${path}?skin=${skin}&theme=${theme}`)
      await expect(ready(page)).toBeVisible({ timeout: 20_000 })
      await expect(page.locator(`[data-uiset][data-skin="${skin}"]`).first()).toBeAttached()
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([])
    })
  }
}

export { axeInEveryLook, looks }
