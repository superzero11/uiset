import AxeBuilder from "./axe"
import { expect, test, type Page } from "@playwright/test"

// The Studio kit's browser tests, one body for React's kit page (studio.spec.ts) and Solid's
// Studio page (solid/studio.spec.ts). The knob and the patch bay are shared primitives
// (studio/knob.ts, studio/patch-bay.ts), the rest is UI SDK's Slider, Meter and ToggleGroup, and
// both pages show the same rack, so the same tests must pass on both. Moved from site.spec.ts.

type Target = {
  /** Opens the page with the rack; `search` is a query like "?skin=ink&theme=light". */
  open: (page: Page, search?: string) => Promise<void>
}

function studioTests(target: Target) {
  // The layout audit (2026-11-19) found the Signal meter with no visible name, lying apart from
  // the Output module like a stray scrollbar.
  test("the Studio rack's meter stands named beside its fader", { tag: "@engine" }, async ({ page }) => {
    await target.open(page)
    const output = page.locator(".rack-module").filter({ has: page.getByRole("heading", { name: "Output" }) })
    const meter = output.getByRole("meter", { name: "Signal" })
    const bar = (await meter.locator('[data-slot="meter-track"]').boundingBox())!
    const name = (await output.getByText("Signal", { exact: true }).boundingBox())!
    const module = (await output.boundingBox())!
    expect(bar.height).toBeGreaterThan(bar.width * 4)
    expect(bar.y + bar.height).toBeLessThanOrEqual(name.y)
    expect(Math.abs(bar.x + bar.width / 2 - (name.x + name.width / 2))).toBeLessThan(6)
    expect(bar.x + bar.width).toBeLessThanOrEqual(module.x + module.width)
  })

  for (const skin of ["base", "blueprint", "studio", "phosphor", "ink"]) {
    for (const theme of ["light", "dark"] as const) {
      test(`the Studio rack passes axe in ${skin}, ${theme}`, { tag: "@engine" }, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
        await target.open(page, `?skin=${skin}&theme=${theme}`)
        // The rack wears the skin asked for: React's stage is its own root, Solid's is inside one.
        await expect.poll(() => page.locator(".studio-stage").evaluate((el) => el.closest("[data-skin]")?.getAttribute("data-skin"))).toBe(skin)
        const results = await new AxeBuilder({ page })
          .include(".studio-stage")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
      })
    }
  }

  test.describe("Studio", () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await target.open(page)
      await expect(page.locator(".studio-stage")).toBeVisible()
    })

    test("the rack passes axe, contrast included", { tag: "@engine" }, async ({ page }) => {
      const results = await new AxeBuilder({ page })
        .include(".studio-stage")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual(
        [],
      )
    })

    // The skins audit (2026-11-20): in Base the Signal meter's and Master fader's tracks were a
    // muted trough at 1.1:1, so the meter's empty part and the fader's travel didn't show; then a
    // check in every skin found Blueprint's meter at 1.3:1 and Studio's slots at 1.7:1. A track
    // shows by its fill, its border or a solid edge drawn as a shadow, whichever is strongest.
    for (const [skin, theme] of [["base", "light"], ["base", "dark"], ["blueprint", "dark"], ["studio", "dark"], ["phosphor", "dark"], ["ink", "light"]] as const) {
      test(`in ${skin} ${theme}, the meter's and fader's tracks hold 3:1 against the rack`, { tag: "@engine" }, async ({ page }) => {
        await target.open(page, `?skin=${skin}&theme=${theme}`)
        await expect(page.getByRole("meter", { name: "Signal" })).toBeVisible()
        const ratios = await page.evaluate(() => {
          const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
          const rgba = (color: string) => {
            ctx.clearRect(0, 0, 1, 1)
            ctx.fillStyle = color
            ctx.fillRect(0, 0, 1, 1)
            return [...ctx.getImageData(0, 0, 1, 1).data]
          }
          const luminance = (c: number[]) => {
            const [r, g, b] = c.slice(0, 3).map((v) => {
              const s = v / 255
              return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
            })
            return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
          }
          const ratio = (x: string, y: string) => {
            const [a, b] = [luminance(rgba(x)), luminance(rgba(y))]
            return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
          }
          const behind = (el: Element) => {
            for (let e = el.parentElement; e; e = e.parentElement) {
              const bg = getComputedStyle(e).backgroundColor
              if (rgba(bg)[3]! > 0) return bg
            }
            return "white"
          }
          const tracks = document.querySelectorAll('.level-meter [data-slot="meter-track"], .fader-field [data-slot="slider-track"]')
          return [...tracks].map((track) => {
            const style = getComputedStyle(track)
            const bg = behind(track)
            const edges = style.boxShadow === "none" ? [] : style.boxShadow.split(/,(?![^(]*\))/).map((s) => /^\s*(\S+\(.*?\)|#\w+|\w+)/.exec(s)?.[1] ?? "transparent")
            const solid = [style.backgroundColor, ...edges].filter((c) => rgba(c)[3] === 255)
            if (parseFloat(style.borderTopWidth) > 0) solid.push(style.borderTopColor)
            return Math.max(0, ...solid.map((c) => ratio(c, bg)))
          })
        })
        expect(ratios.length).toBeGreaterThanOrEqual(2)
        for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(3)
      })
    }

    test("a knob steps with arrows, Page keys, Home and End", async ({ page }) => {
      const cutoff = page.getByRole("slider", { name: "Cutoff" })
      await cutoff.focus()
      await page.keyboard.press("Home")
      await expect(cutoff).toHaveAttribute("aria-valuetext", "80 Hz")
      await page.keyboard.press("ArrowUp")
      await expect(cutoff).toHaveAttribute("aria-valuenow", "81")
      await page.keyboard.press("End")
      await expect(cutoff).toHaveAttribute("aria-valuetext", "8.0 kHz")
    })

    test("dragging a knob up turns it up", { tag: "@engine" }, async ({ page }) => {
      const depth = page.getByRole("slider", { name: "Depth" })
      await depth.scrollIntoViewIfNeeded()
      const before = Number(await depth.getAttribute("aria-valuenow"))
      const box = (await depth.boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2, box.y - 40, { steps: 8 })
      await expect
        .poll(async () => Number(await depth.getAttribute("aria-valuenow")))
        .toBeGreaterThan(before)
      await expect(depth).toHaveAttribute("data-dragging", "")
      await page.mouse.up()
      await expect(depth).not.toHaveAttribute("data-dragging", "")
    })

    test("a cable patches with the keyboard alone", async ({ page }) => {
      await page.getByRole("button", { name: "Envelope out" }).focus()
      await page.keyboard.press("Enter")
      await page.keyboard.press("ArrowLeft")
      await page.keyboard.press("Enter")
      await expect(page.getByRole("button", { name: "Filter mod in" })).toHaveAttribute(
        "aria-description",
        "Patched to Envelope out",
      )
      await expect(page.locator(".patch-bay-cable:not([data-draft])")).toHaveCount(1)
    })

    test("a cable patches by dragging from an out jack to an in jack", { tag: "@engine" }, async ({ page }) => {
      await page.locator(".rack-modules").scrollIntoViewIfNeeded()
      const from = (await page.getByRole("button", { name: "LFO out" }).boundingBox())!
      const to = (await page.getByRole("button", { name: "Amp mod in" }).boundingBox())!
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
      await page.mouse.down()
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 })
      await expect(page.getByRole("button", { name: "Amp mod in" })).toHaveAttribute(
        "data-connect",
        "target",
      )
      await page.mouse.up()
      await expect(page.getByRole("button", { name: "Amp mod in" })).toHaveAttribute(
        "aria-description",
        "Patched to LFO out",
      )
    })

    // Cables are drawn in the patch bay's own pixels. Inside something that scales it (a zoomed
    // canvas, a CSS transform), screen distances are no longer those pixels: a cable measured
    // from them missed its jacks, and a dragged one trailed away from the pointer.
    test("cables meet their jacks, and the pointer, inside a scaled container", { tag: "@engine" }, async ({ page }) => {
      await page.addStyleTag({ content: ".studio-stage { transform: scale(0.7); transform-origin: 0 0; }" })
      // A new width makes the patch bay measure its jacks again, now that it is scaled.
      await page.setViewportSize({ width: 1100, height: 900 })
      await page.locator(".rack-modules").scrollIntoViewIfNeeded()
      await page.getByRole("button", { name: "Envelope out" }).focus()
      await page.keyboard.press("Enter")
      await page.keyboard.press("ArrowLeft")
      await page.keyboard.press("Enter")
      await expect(page.locator(".patch-bay-cable:not([data-draft])")).toHaveCount(1)

      /** Where a cable's two ends are on screen. */
      const ends = (selector: string) =>
        page.evaluate((sel) => {
          const path = document.querySelector<SVGPathElement>(`${sel} path`)!
          const bay = path.closest<HTMLElement>(".patch-bay")!
          const box = bay.getBoundingClientRect()
          const scale = box.width / bay.offsetWidth
          return [path.getPointAtLength(0), path.getPointAtLength(path.getTotalLength())].map((p) => ({ x: box.left + p.x * scale, y: box.top + p.y * scale }))
        }, selector)
      const centre = async (name: string) => {
        const box = (await page.getByRole("button", { name }).boundingBox())!
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      }
      const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

      const jacks = [await centre("Envelope out"), await centre("Filter mod in")]
      for (const end of await ends(".patch-bay-cable:not([data-draft])")) expect(Math.min(...jacks.map((jack) => far(end, jack)))).toBeLessThan(2)

      // A cable being dragged: its loose end is under the pointer.
      const from = await centre("LFO out")
      const pointer = { x: from.x - 140, y: from.y + 60 }
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      await page.mouse.move(pointer.x, pointer.y, { steps: 8 })
      await expect(page.locator(".patch-bay-cable[data-draft]")).toHaveCount(1)
      const loose = await ends(".patch-bay-cable[data-draft]")
      expect(Math.min(...loose.map((end) => far(end, pointer)))).toBeLessThan(3)
      await page.mouse.up()
    })

    // The cables are drawn from the jacks' measured centers: when the rack reflows (a narrower
    // window wraps its modules), the patch bay measures again, or a cable would hang where its
    // jacks used to be.
    test("a cable follows its jacks when the rack reflows", { tag: "@engine" }, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.getByRole("button", { name: "Envelope out" }).focus()
      await page.keyboard.press("Enter")
      await page.keyboard.press("ArrowLeft")
      await page.keyboard.press("Enter")
      await expect(page.locator(".patch-bay-cable:not([data-draft])")).toHaveCount(1)
      const before = await page.getByRole("button", { name: "Filter mod in" }).boundingBox()
      await page.setViewportSize({ width: 560, height: 900 })
      await expect.poll(async () => (await page.getByRole("button", { name: "Filter mod in" }).boundingBox())!.y).not.toBe(before!.y)
      const ends = () =>
        page.locator(".patch-bay-cable:not([data-draft]) circle").evaluateAll((circles) =>
          circles.map((c) => {
            const box = c.getBoundingClientRect()
            return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
          }),
        )
      const centre = async (name: string) => {
        const box = (await page.getByRole("button", { name }).boundingBox())!
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      }
      const jacks = [await centre("Envelope out"), await centre("Filter mod in")]
      await expect
        .poll(async () => Math.max(...(await ends()).map((end) => Math.min(...jacks.map((jack) => Math.hypot(end.x - jack.x, end.y - jack.y))))))
        .toBeLessThan(2)
    })

    test("the sequencer is one tab stop with arrow keys between steps", async ({
      page,
    }) => {
      const first = page.getByRole("button", { name: "Step 1", exact: true })
      await first.focus()
      await page.keyboard.press("ArrowRight")
      const second = page.getByRole("button", { name: "Step 2", exact: true })
      await expect(second).toBeFocused()
      await expect(second).toHaveAttribute("aria-pressed", "false")
      await page.keyboard.press("Space")
      await expect(second).toHaveAttribute("aria-pressed", "true")
    })

  })
}

export { studioTests }
