import { expect, test, type Locator, type Page } from "@playwright/test"
import { paymentsTests } from "../payments-tests"

// The Payments kit on Solid's page (solid/payments.html), with React's browser tests
// (payments-tests.ts): axe in every look, the phone width and Pay's press. Its behavior runs
// through the bridge in Vitest (tests/unit/solid-payments*.test.tsx).

paymentsTests({ open: (page, search = "") => page.goto(`/payments.html${search}`).then(() => undefined) })

function watch(page: Page) {
  const said: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") said.push(`${message.type()}: ${message.text()}`)
  })
  page.on("pageerror", (error) => said.push(`pageerror: ${error.message}`))
  return said
}

test("the Payments page, rendered on the server, hydrates with no errors or warnings, and works", async ({ page }) => {
  const problems = watch(page)
  const response = await page.goto("/ssr/payments")
  const html = await response!.text()
  expect(html).toContain("Order summary")
  expect(html).toContain("Pay $131.27")
  const summary = page.getByRole("region", { name: "Order summary" })
  await summary.getByRole("button", { name: /^One more / }).first().click()
  await expect(page.getByRole("button", { name: "Pay $151.25" })).toBeVisible()
  await page.waitForTimeout(300)
  expect(problems).toEqual([])
})

test("paying, a discount code and a bank account say nothing on the console", async ({ page }) => {
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/payments.html")
  const summary = page.getByRole("region", { name: "Order summary" })
  await summary.getByRole("textbox", { name: "Discount code" }).fill("welcome10")
  await summary.getByRole("textbox", { name: "Discount code" }).press("Enter")
  await expect(summary.getByText("Discount (WELCOME10)")).toBeVisible()
  await page.getByRole("textbox", { name: "Card number" }).fill("4242424242424242")
  await page.getByRole("textbox", { name: "Expiry" }).fill("1230")
  await page.getByRole("textbox", { name: "Security code" }).fill("123")
  await page.getByRole("textbox", { name: "Name on the card" }).fill("Ada Lovelace")
  await page.getByRole("button", { name: "Pay $120.47" }).click()
  // Once in the toast, once in its live region.
  await expect(page.getByText("Paid. A receipt is on its way.").first()).toBeVisible()
  // A radio card's label covers the card: a press anywhere on it chooses it.
  await page.locator(".uiset-radio-card", { hasText: "Bank account" }).click()
  await expect(page.getByRole("radio", { name: /Bank account/ })).toBeChecked()
  await expect(page.getByRole("textbox", { name: "IBAN" })).toBeVisible()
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

test("every control on the Solid Payments page can be pressed with no error or warning", async ({ page }) => {
  test.setTimeout(120_000)
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/payments.html")
  const demo = page.locator(".payments-demo")
  await expect(demo.getByRole("region", { name: "Order summary" })).toBeVisible()
  let pressed = 0
  // Fields take text, then the radios, steppers and buttons are pressed; a discount code goes in
  // first, so Apply can be pressed.
  await demo.getByRole("textbox", { name: "Discount code" }).fill("SPRING")
  for (const role of ["textbox", "radio", "button"] as const) {
    const controls = demo.getByRole(role)
    const total = await controls.count()
    for (let i = 0; i < total; i++) {
      const control = controls.nth(i)
      if (!(await pressable(control))) continue
      const name = await nameOf(control)
      await control.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {})
      if (role === "textbox") await control.fill(name === "Discount code" ? "SPRING" : "1")
      // A radio card's label covers the card, so the card takes the press.
      else if (role === "radio") await control.locator("xpath=ancestor::*[contains(@class, 'uiset-radio-card')][1]").click({ timeout: 3000 })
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
  // 23 on 2026-11-28: a sweep that finds far fewer has stopped finding the controls.
  expect(pressed).toBeGreaterThanOrEqual(18)
})
