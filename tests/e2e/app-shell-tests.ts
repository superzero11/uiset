import AxeBuilder from "./axe"
import { expect, test, type Page } from "@playwright/test"

// The app shell's browser tests, one body for React's kit page (app-shell.spec.ts) and Solid's
// App shell page (solid/app-shell.spec.ts): axe in every skin and theme, collapsed and
// expanded, the tooltips that show only while collapsed, the choice kept across a reload, and
// the drawer at a phone's width. Behavior is in tests/unit/shell.test.tsx and
// solid-app-shell.test.tsx.

type Target = {
  /** Opens the page with the App shell demo; `search` is a query like "?skin=ink&theme=light". */
  open: (page: Page, search?: string) => Promise<void>
}

function appShellTests(target: Target) {
  const open = async (page: Page, search?: string) => {
    await target.open(page, search)
    const shell = page.locator(".shell-demo")
    await expect(shell.getByRole("link", { name: "Overview" })).toBeVisible({ timeout: 20_000 })
    return shell
  }
  const toggle = (page: Page) => page.locator(".shell-demo").getByRole("button", { name: /^(Collapse|Expand) sidebar$/ })

  for (const skin of ["base", "blueprint", "studio", "phosphor", "ink"]) {
    for (const theme of ["light", "dark"] as const) {
      test(`the app shell passes axe in ${skin}, ${theme}, expanded and collapsed`, { tag: "@engine" }, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
        await open(page, `?skin=${skin}&theme=${theme}`)
        const scan = async () => {
          const results = await new AxeBuilder({ page }).include(".shell-demo").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
          return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)
        }
        expect(await scan()).toEqual([])
        await toggle(page).click()
        await expect(toggle(page)).toHaveAccessibleName("Expand sidebar")
        expect(await scan()).toEqual([])
      })
    }
  }

  test("collapsed, the sidebar keeps its icons and a link's tooltip names it; expanded, no tooltip", { tag: "@engine" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    const shell = await open(page)
    const projects = shell.getByRole("link", { name: "Projects" })
    const label = projects.locator(".sidebar-label")
    await projects.hover()
    await page.waitForTimeout(800)
    await expect(page.locator(".sidebar-tooltip:visible")).toHaveCount(0)
    const wide = (await shell.locator(".app-sidebar").boundingBox())!.width
    await toggle(page).click()
    // The label stays for screen readers, clipped to a pixel.
    await expect.poll(async () => (await label.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1)
    expect((await shell.locator(".app-sidebar").boundingBox())!.width).toBeLessThan(wide / 2)
    await expect(projects.locator(".sidebar-icon")).toBeVisible()
    await page.mouse.move(0, 0)
    await projects.hover()
    await expect(page.locator(".sidebar-tooltip:visible")).toHaveText("Projects")
  })

  test("the sidebar stays as it was left across a reload", { tag: "@engine" }, async ({ page }) => {
    await open(page)
    await toggle(page).click()
    await expect(toggle(page)).toHaveAccessibleName("Expand sidebar")
    await page.reload()
    await open(page)
    await expect(toggle(page)).toHaveAccessibleName("Expand sidebar")
    await toggle(page).click()
    await expect(toggle(page)).toHaveAccessibleName("Collapse sidebar")
  })

  test("at a phone's width the navigation is in a drawer from the header, and nothing runs past the page", { tag: "@engine" }, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await target.open(page)
    const shell = page.locator(".shell-demo")
    const menu = shell.getByRole("button", { name: "Open navigation" })
    await expect(menu).toBeVisible({ timeout: 20_000 })
    await expect(shell.locator(".app-sidebar")).toHaveCount(0)
    await menu.click()
    const drawer = page.getByRole("dialog", { name: "Acme Cloud" })
    await expect(drawer.getByRole("link", { name: "Overview" })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
    await expect(menu).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

export { appShellTests }
