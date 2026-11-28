import { expect, test, type Locator, type Page } from "@playwright/test"
import { addressTests } from "../address-tests"

// The Address kit on Solid's page (solid/address.html), with React's browser tests
// (address-tests.ts): axe in every look with the country list open, the rows at a phone's and a
// desktop's width, and Save's press. Its behavior runs through the bridge in Vitest
// (tests/unit/solid-address*.test.tsx).

addressTests({ open: (page, search = "") => page.goto(`/address.html${search}`).then(() => undefined) })

function watch(page: Page) {
  const said: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") said.push(`${message.type()}: ${message.text()}`)
  })
  page.on("pageerror", (error) => said.push(`pageerror: ${error.message}`))
  return said
}

test("the Address page, rendered on the server, hydrates with no errors or warnings, and works", async ({ page }) => {
  const problems = watch(page)
  const response = await page.goto("/ssr/address")
  const html = await response!.text()
  expect(html).toContain('aria-label="Delivery address"')
  expect(html).toContain("ZIP code")
  const address = page.getByRole("group", { name: "Delivery address" })
  const country = address.getByRole("combobox", { name: "Country or region" })
  await country.fill("Canada")
  await expect(address.getByRole("textbox", { name: "Postal code" })).toBeVisible()
  await page.waitForTimeout(300)
  expect(problems).toEqual([])
})

test("choosing a country from the list, saving and an agent's fill say nothing on the console", async ({ page }) => {
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/address.html")
  const address = page.getByRole("group", { name: "Delivery address" })
  await address.getByRole("button", { name: "Show the list: Country or region" }).click()
  await page.getByRole("option", { name: "Japan" }).click()
  // Japan writes the postal code first, and its prefecture is typed.
  await expect(address.getByRole("textbox", { name: "Prefecture" })).toBeVisible()
  await page.getByRole("button", { name: "Save address" }).click()
  await expect(address.getByText("Full name is required.")).toBeVisible()
  const filled = await page.evaluate(() =>
    (window as unknown as { agent: { act(plan: unknown): Promise<{ ok: boolean }> } }).agent.act({
      steps: [{ ref: "Delivery address", action: "fill", args: [{ country: "United Kingdom", name: "Ada Lovelace", address: "12 Hill St", "town or city": "London", "postal code": "ec1y 8sy" }] }],
    }),
  )
  expect(filled.ok).toBe(true)
  await expect(address.getByRole("textbox", { name: "Postal code" })).toHaveValue("EC1Y 8SY")
  await page.getByRole("button", { name: "Save address" }).click()
  await expect(page.getByText("Address saved, in United Kingdom.").first()).toBeVisible()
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

test("every control on the Solid Address page can be used with no error or warning", async ({ page }) => {
  test.setTimeout(120_000)
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/address.html")
  const demo = page.locator(".address-demo")
  await expect(demo.getByRole("group", { name: "Delivery address" })).toBeVisible()
  let pressed = 0
  // Fields take text; a list button opens its list and Escape closes it; Save is pressed.
  for (const role of ["textbox", "combobox", "button"] as const) {
    const controls = demo.getByRole(role)
    const total = await controls.count()
    for (let i = 0; i < total; i++) {
      const control = controls.nth(i)
      if (!(await pressable(control))) continue
      const name = await nameOf(control)
      await control.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {})
      if (role === "textbox") await control.fill("1")
      else if (role === "combobox") {
        await control.click()
        await page.keyboard.press("Escape")
      } else {
        await control.click({ timeout: 3000 })
        if (await page.getByRole("listbox").count()) await page.keyboard.press("Escape")
      }
      await expect(page.getByRole("listbox")).toHaveCount(0)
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
  // 18 on 2026-11-28: a sweep that finds far fewer has stopped finding the controls.
  expect(pressed).toBeGreaterThanOrEqual(15)
})
