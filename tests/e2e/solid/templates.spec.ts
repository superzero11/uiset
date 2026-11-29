import { expect, test, type Locator, type Page } from "@playwright/test"
import { templatesTests } from "../templates-tests"

// The templates on Solid's pages (solid/<id>.html, one per template), with React's browser tests
// (templates-tests.ts) for those ported so far, and for each: hydration, a quiet console, and
// every control pressed.

/** The templates in Solid so far, in the order they were ported. */
const ported = ["checkout", "invoice", "pricing", "auth", "settings", "dashboard", "admin", "inbox", "chat-app", "project-board", "calendar-app"]

templatesTests({ goto: (page, template, search) => page.goto(`/${template}.html${search}`) }, ported)

function watch(page: Page) {
  const said: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") said.push(`${message.type()}: ${message.text()}`)
  })
  page.on("pageerror", (error) => said.push(`pageerror: ${error.message}`))
  return said
}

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

/** What a template's page shows once it's drawn, on the server and after. */
// `controls`: how many the sweep presses at least, a little under the count on 2026-11-29: a
// sweep that finds far fewer has stopped finding them.
const mark: Record<string, { html: string; ready: (page: Page) => Locator; controls: number }> = {
  checkout: { html: 'aria-label="Checkout"', ready: (page) => page.getByRole("button", { name: /^Pay / }), controls: 28 },
  invoice: { html: 'class="invoice-title"', ready: (page) => page.getByRole("button", { name: /^Print invoice/ }), controls: 5 },
  pricing: { html: 'aria-label="Billing period"', ready: (page) => page.getByRole("radio", { name: "Monthly" }), controls: 8 },
  auth: { html: 'aria-label="Sign in"', ready: (page) => page.getByRole("button", { name: "Sign in" }), controls: 6 },
  settings: { html: 'aria-label="Settings sections"', ready: (page) => page.getByRole("tab", { name: "Profile" }), controls: 10 },
  dashboard: { html: 'aria-label="Key figures"', ready: (page) => page.getByRole("radio", { name: /30/ }), controls: 8 },
  admin: { html: 'aria-label="Admin sections"', ready: (page) => page.getByRole("button", { name: "New customer" }), controls: 8 },
  inbox: { html: 'aria-label="Mail folders"', ready: (page) => page.getByRole("listbox", { name: "Inbox messages" }), controls: 10 },
  "chat-app": { html: 'aria-label="Conversation"', ready: (page) => page.getByRole("textbox", { name: "Message" }), controls: 6 },
  "project-board": { html: 'aria-label="Sprint progress"', ready: (page) => page.getByRole("group", { name: "Issue board" }), controls: 10 },
  "calendar-app": { html: 'aria-label="Calendar navigation"', ready: (page) => page.getByRole("group", { name: "My calendar" }), controls: 10 },
}

for (const template of ported) {
  test(`${template}: rendered on the server, it hydrates with no errors or warnings`, async ({ page }) => {
    const problems = watch(page)
    const response = await page.goto(`/ssr/${template}`)
    expect(await response!.text()).toContain(mark[template]!.html)
    await expect(mark[template]!.ready(page)).toBeVisible()
    await page.waitForTimeout(300)
    expect(problems).toEqual([])
  })

  test(`${template}: every control can be used with no error or warning`, async ({ page }) => {
    test.setTimeout(180_000)
    const problems = watch(page)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(`/${template}.html`)
    await expect(mark[template]!.ready(page)).toBeVisible()
    const frame = page.locator(".template-frame")
    let pressed = 0
    // Fields take text, a list opens and Escape closes it, everything else is pressed; a
    // dialog or list a press opens is closed before the next.
    for (const role of ["textbox", "combobox", "checkbox", "radio", "tab", "switch", "button", "link"] as const) {
      const controls = frame.getByRole(role)
      // Counted each time round: a press can change the screen (auth's links move between forms).
      for (let i = 0; i < (await controls.count()); i++) {
        const control = controls.nth(i)
        if (!(await pressable(control))) continue
        const name = await nameOf(control)
        await control.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {})
        if (role === "textbox") await control.fill("1").catch(() => {})
        else if (role === "combobox") {
          await control.click({ timeout: 3000 })
          await page.keyboard.press("Escape")
        } else if (role === "radio") await control.locator("xpath=ancestor::*[contains(@class, 'uiset-radio-card')][1]").or(control).first().click({ timeout: 3000 })
        else await control.click({ timeout: 3000 })
        if (await page.getByRole("dialog").or(page.getByRole("alertdialog")).or(page.getByRole("listbox")).or(page.getByRole("menu")).count()) await page.keyboard.press("Escape")
        await page.waitForTimeout(100)
        pressed++
        expect(problems, `${template}: after ${role} "${name}"`).toEqual([])
      }
    }
    await page.waitForTimeout(300)
    expect(problems).toEqual([])
    expect(pressed, "controls found").toBeGreaterThanOrEqual(mark[template]!.controls)
  })
}
