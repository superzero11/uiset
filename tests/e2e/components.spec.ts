import AxeBuilder from "./axe"
import { expect, test } from "@playwright/test"
import { groups } from "@/src/site/examples/meta"
import { openGallery } from "./gallery"

const skins = ["base", "blueprint", "studio", "phosphor", "ink"]
const themes = ["light", "dark"]

for (const skin of skins) {
  for (const theme of themes) {
    test(`every component passes axe in ${skin}, ${theme}`, { tag: "@engine" }, async ({ page }) => {
      // Every live example, a group at a time: each group is a page of its own, so no browser
      // holds them all (the whole gallery grew WebKit to 5 GB). WebKit and Firefox take longer.
      test.slow()
      await page.emulateMedia({
        reducedMotion: "reduce",
        colorScheme: theme as "light" | "dark",
      })
      const report: string[] = []
      for (const [group] of groups) {
        await openGallery(page, `/gallery?skin=${skin}&theme=${theme}&group=${encodeURIComponent(group)}`)
        await expect(page.locator(".components-surface")).toHaveAttribute("data-skin", skin, { timeout: 20_000 })
        await expect(page.locator(".gallery-group")).toHaveText([group])
        const results = await new AxeBuilder({ page })
          .include(".components-surface")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
        report.push(
          ...results.violations.map(
            (v) =>
              `${group}: ${v.id} (${v.nodes.length}): ${v.nodes
                .slice(0, 4)
                .map((n) => n.target.join(" "))
                .join(" | ")}`,
          ),
        )
      }
      expect(report).toEqual([])
    })
  }
}

// shadcn-ui/ui#12860: long text ran out of dialogs, fields, labels and alerts. A word longer
// than its line, like a URL, wraps inside its box in every skin's frame.
test("a long unbroken word wraps inside a dialog's title, an alert and a checkbox's label", { tag: "@engine" }, async ({ page }) => {
  const word = "https://deployments.example.com/projects/marketing-site/previews/feature-branch-1234567890"
  // Measures the text, not the element: a block title's box stays inside its dialog while its
  // words run out of it.
  const pastEdge = (inner: string, outer: string) =>
    page.evaluate(
      ([i, o]) => {
        const text = document.createRange()
        text.selectNodeContents(document.querySelector(i!)!)
        return text.getBoundingClientRect().right - document.querySelector(o!)!.getBoundingClientRect().right
      },
      [inner, outer],
    )

  await page.goto("/docs/components/dialog")
  await page.locator(".example [data-slot=dialog-trigger]").first().click()
  await expect(page.locator("[data-slot=dialog-content]")).toBeVisible()
  await page.locator("[data-slot=dialog-title]").evaluate((el, w) => (el.textContent = `Rename ${w}`), word)
  expect(await pastEdge("[data-slot=dialog-title]", "[data-slot=dialog-content]")).toBeLessThan(0)

  await page.goto("/docs/components/alert")
  const title = page.locator(".alert .alert-title").first()
  await title.evaluate((el, w) => (el.lastChild!.textContent = `Couldn't reach ${w}`), word)
  expect(await pastEdge(".alert .alert-title", ".alert")).toBeLessThan(0)

  await page.goto("/docs/components/checkbox")
  const label = page.locator(".example label").first()
  await label.evaluate((el, w) => ([...el.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent!.trim())!.textContent = ` Email me at ${w}`), word)
  expect(await pastEdge(".example label", ".example")).toBeLessThanOrEqual(0)
})
