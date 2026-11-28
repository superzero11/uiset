import { expect, test, type Locator, type Page } from "@playwright/test"
import { studioTests } from "../studio-tests"

// The Studio kit on Solid's page (solid/studio.html), with React's browser tests
// (studio-tests.ts): the same knobs, cables, sequencer, meter, axe and track contrast.

studioTests({ open: (page, search = "") => page.goto(`/studio.html${search}`).then(() => undefined) })

function watch(page: Page) {
  const said: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") said.push(`${message.type()}: ${message.text()}`)
  })
  page.on("pageerror", (error) => said.push(`pageerror: ${error.message}`))
  return said
}

test("the Studio page, rendered on the server, hydrates with no errors or warnings, and works", async ({ page }) => {
  const problems = watch(page)
  const response = await page.goto("/ssr/studio")
  const html = await response!.text()
  expect(html).toContain('aria-label="Patch bay"')
  expect(html).toContain('role="slider"')
  const cutoff = page.getByRole("slider", { name: "Cutoff" })
  await cutoff.focus()
  await page.keyboard.press("End")
  await expect(cutoff).toHaveAttribute("aria-valuetext", "8.0 kHz")
  await page.waitForTimeout(300)
  expect(problems).toEqual([])
})

test("playing, turning, patching and stepping say nothing on the console", async ({ page }) => {
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/studio.html")
  await page.getByRole("switch", { name: "Play" }).click()
  await expect(page.getByRole("switch", { name: "Play" })).toHaveAttribute("aria-checked", "true")
  // While it plays, the sequencer marks the playing step.
  await expect(page.locator('.step-sequencer [data-current]')).toHaveCount(1)
  await page.getByRole("slider", { name: "Resonance" }).focus()
  await page.keyboard.press("PageUp")
  await page.getByRole("button", { name: "LFO out" }).focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Enter")
  await expect(page.locator(".patch-bay-cable:not([data-draft])")).toHaveCount(1)
  await page.getByRole("button", { name: "Step 2", exact: true }).click()
  await page.getByRole("switch", { name: "Play" }).click()
  await expect(page.locator('.step-sequencer [data-current]')).toHaveCount(0)
  await page.waitForTimeout(300)
  expect(problems).toEqual([])
})

async function pressable(control: Locator) {
  return control
    .evaluate(
      (el) => {
        const box = el.getBoundingClientRect()
        const hidden = el.closest("[inert], [aria-hidden='true'], [hidden]")
        const disabled = el.matches(":disabled, [aria-disabled='true'], [data-disabled]")
        return !hidden && !disabled && box.width > 0 && box.height > 0
      },
      undefined,
      { timeout: 1000 },
    )
    .catch(() => false)
}

const nameOf = async (control: Locator) => ((await control.getAttribute("aria-label")) ?? (await control.textContent()) ?? "").trim().slice(0, 40)

test("every control on the Solid Studio page can be used with no error or warning", async ({ page }) => {
  test.setTimeout(120_000)
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/studio.html")
  const rack = page.locator(".rack")
  let pressed = 0
  // Knobs and the fader turn by keys; buttons (waves, steps), the switch and radios are pressed;
  // a jack starts a cable with Enter, and Escape drops it.
  for (const [role, act] of [
    ["slider", async (c: Locator) => (await c.focus(), await page.keyboard.press("ArrowUp"), await page.keyboard.press("ArrowDown"))],
    ["radio", (c: Locator) => c.click()],
    ["switch", async (c: Locator) => (await c.click(), await c.click())],
    ["button", async (c: Locator) => {
      if ((await c.getAttribute("data-port")) === null) return c.click()
      await c.focus()
      await page.keyboard.press("Enter")
      await page.keyboard.press("Escape")
    }],
  ] as const) {
    const controls = rack.getByRole(role)
    const total = await controls.count()
    for (let i = 0; i < total; i++) {
      const control = controls.nth(i)
      if (!(await pressable(control))) continue
      const name = await nameOf(control)
      await control.scrollIntoViewIfNeeded({ timeout: 2000 })
      await act(control)
      pressed++
      expect(problems, `after ${role} "${name}"`).toEqual([])
    }
  }
  for (const look of ["Blueprint", "Studio", "Phosphor", "Ink", "Base", "Dark", "Light", "System"]) {
    await page.getByRole("radio", { name: look, exact: true }).click()
    pressed++
  }
  await page.waitForTimeout(300)
  expect(problems).toEqual([])
  // 42 on 2026-11-28: a sweep that finds far fewer has stopped finding the controls.
  expect(pressed).toBeGreaterThanOrEqual(30)
})
