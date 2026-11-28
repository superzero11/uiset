import { expect, test, type Locator, type Page } from "@playwright/test"
import { appShellTests } from "../app-shell-tests"

// The App shell kit on Solid's page (solid/app-shell.html), with React's browser tests
// (app-shell-tests.ts). Its behavior runs in Vitest (tests/unit/solid-app-shell.test.tsx).

appShellTests({ open: (page, search = "") => page.goto(`/app-shell.html${search}`).then(() => undefined) })

function watch(page: Page) {
  const said: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") said.push(`${message.type()}: ${message.text()}`)
  })
  page.on("pageerror", (error) => said.push(`pageerror: ${error.message}`))
  return said
}

test("the App shell page, rendered on the server, hydrates with no errors or warnings, and works", async ({ page }) => {
  const problems = watch(page)
  const response = await page.goto("/ssr/app-shell")
  const html = await response!.text()
  expect(html).toContain('aria-label="Demo navigation"')
  expect(html).toContain("Overview")
  const toggle = page.locator(".shell-demo").getByRole("button", { name: "Collapse sidebar" })
  await toggle.click()
  await expect(page.locator(".shell-demo").getByRole("button", { name: "Expand sidebar" })).toBeVisible()
  await page.waitForTimeout(300)
  expect(problems).toEqual([])
})

test("collapsing, Mod+B and the drawer say nothing on the console", async ({ page }) => {
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/app-shell.html")
  const shell = page.locator(".shell-demo")
  await shell.getByRole("button", { name: "Collapse sidebar" }).click()
  await page.keyboard.press("ControlOrMeta+b")
  await expect(shell.getByRole("button", { name: "Collapse sidebar" })).toBeVisible()
  await page.setViewportSize({ width: 375, height: 800 })
  await shell.getByRole("button", { name: "Open navigation" }).click()
  await page.getByRole("dialog", { name: "Acme Cloud" }).getByRole("button", { name: "Close navigation" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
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

test("every control on the Solid App shell page can be pressed with no error or warning", async ({ page }) => {
  test.setTimeout(120_000)
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/app-shell.html")
  const demo = page.locator(".shell-demo")
  await expect(demo.getByRole("link", { name: "Overview" })).toBeVisible()
  let pressed = 0
  for (const role of ["link", "searchbox", "button"] as const) {
    const controls = demo.getByRole(role)
    const total = await controls.count()
    for (let i = 0; i < total; i++) {
      const control = controls.nth(i)
      if (!(await pressable(control))) continue
      const name = await nameOf(control)
      await control.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {})
      if (role === "searchbox") await control.fill("atlas")
      else await control.click({ timeout: 3000 })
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
  // 17 on 2026-11-28: a sweep that finds far fewer has stopped finding the controls.
  expect(pressed).toBeGreaterThanOrEqual(14)
})
