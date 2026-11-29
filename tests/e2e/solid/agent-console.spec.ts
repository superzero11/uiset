import AxeBuilder from "../axe"
import { expect, test, type Locator, type Page } from "@playwright/test"

// The Agent Console kit on Solid's page (solid/agent-console.html). Its behavior runs through the
// bridge in Vitest (tests/unit/solid-agent-console.bridge.test.tsx), as React's does; these are
// what needs a real page: the approval card above the agent's modal (the top layer), axe in
// every skin and theme, hydration, a quiet console and every control pressed.

const console_ = (page: Page) => page.getByRole("region", { name: "Agent" })
// A message sent while the agent still writes is refused, as in React's: ask once it's idle.
const ask = async (page: Page, text: string) => {
  await expect(console_(page)).toHaveAttribute("data-status", "idle", { timeout: 15_000 })
  await console_(page).getByRole("textbox", { name: "Message" }).fill(text)
  await console_(page).getByRole("textbox", { name: "Message" }).press("Enter")
}

function watch(page: Page) {
  const said: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") said.push(`${message.type()}: ${message.text()}`)
  })
  page.on("pageerror", (error) => said.push(`pageerror: ${error.message}`))
  return said
}

test("the Agent Console page, rendered on the server, hydrates with no errors or warnings, and works", async ({ page }) => {
  const problems = watch(page)
  const response = await page.goto("/ssr/agent-console")
  const html = await response!.text()
  expect(html).toContain('aria-label="Agent views"')
  expect(html).toContain('id="project-settings"')
  await ask(page, "Rename it to Atlas")
  await expect(page.getByRole("textbox", { name: "Project name" })).toHaveValue("Atlas")
  await page.waitForTimeout(300)
  expect(problems).toEqual([])
})

test("the approval card answers above the agent's open dialog", { tag: "@engine" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/agent-console.html")
  await ask(page, "Delete the project")
  const dialog = page.getByRole("alertdialog", { name: "Delete Apollo?" })
  await expect(dialog).toBeVisible()
  const card = page.getByRole("group", { name: "Agent requests" })
  await expect(card.getByText(/Deletes the Apollo project/)).toBeVisible()
  // The card is in the top layer, above the dialog's backdrop: the press reaches it.
  const allow = card.getByRole("button", { name: "Allow", exact: true })
  const box = (await allow.boundingBox())!
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest("button")?.textContent, [box.x + box.width / 2, box.y + box.height / 2])
  expect(hit).toBe("Allow")
  await allow.click()
  await expect(page.getByText(/The project was deleted\./)).toBeVisible()
  await expect(card.getByRole("button", { name: "Allow", exact: true })).toHaveCount(0)
})

test("asking, approving, refusing and undoing say nothing on the console", async ({ page }) => {
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/agent-console.html")
  await console_(page).getByRole("button", { name: "Make it public and move it to Europe" }).click()
  await expect(console_(page)).toContainText("Done: 2 changes.", { timeout: 10_000 })
  await ask(page, "Delete the project")
  await page.getByRole("group", { name: "Agent requests" }).getByRole("button", { name: /^Don.t allow$/ }).click()
  await expect(console_(page).locator('.agent-step[data-status="refused"]')).toHaveCount(1)
  await console_(page).getByRole("tab", { name: "Activity" }).click()
  await console_(page).getByRole("button", { name: "Undo agent changes" }).click()
  await expect(console_(page).getByText("No changes to undo")).toBeVisible()
  await console_(page).getByRole("tab", { name: "What it sees" }).click()
  await expect(console_(page).getByRole("region", { name: "Snapshot" }).getByRole("rowheader", { name: "Project name" })).toBeVisible()
  await page.waitForTimeout(300)
  expect(problems).toEqual([])
})

for (const skin of ["base", "blueprint", "studio", "phosphor", "ink"]) {
  for (const theme of ["light", "dark"] as const) {
    test(`the Agent Console passes axe in ${skin}, ${theme}, with a request waiting`, { tag: "@engine" }, async ({ page, browserName }) => {
      test.fixme(browserName === "firefox", "Playwright's Firefox crashes (\"Page crashed\") while axe scans this page, in Docker, on every try; Chrome and WebKit pass this scan, and Firefox passes this page's other tests (HISTORY.md decision log, 2026-11-29)")
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
      await page.goto(`/agent-console.html?skin=${skin}&theme=${theme}`)
      await console_(page).getByRole("button", { name: "Turn on the weekly digest" }).click()
      await expect(console_(page)).toContainText("Done: one change.", { timeout: 10_000 })
      const results = await new AxeBuilder({ page }).include(".console-stage").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([])
    })
  }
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

test("every control on the Solid Agent Console page can be pressed with no error or warning", async ({ page }) => {
  test.setTimeout(150_000)
  const problems = watch(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/agent-console.html")
  const stage = page.locator(".console-stage")
  let pressed = 0
  // Tabs, the settings' switches, selects and buttons, the console's buttons. A press that opens
  // a dialog, a list or a request is answered or closed before the next.
  for (const role of ["tab", "switch", "combobox", "button"] as const) {
    const controls = stage.getByRole(role)
    const total = await controls.count()
    for (let i = 0; i < total; i++) {
      const control = controls.nth(i)
      if (!(await pressable(control))) continue
      const name = await nameOf(control)
      // A suggestion sends a request; the agent's Delete waits on a card the person refuses.
      await control.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {})
      await control.click({ timeout: 3000 })
      const card = page.getByRole("group", { name: "Agent requests" }).getByRole("button", { name: /^Don.t allow$/ })
      if (await card.isVisible().catch(() => false)) await card.click()
      if (await page.getByRole("alertdialog").or(page.getByRole("listbox")).count()) await page.keyboard.press("Escape")
      await expect(page.getByRole("alertdialog").or(page.getByRole("listbox"))).toHaveCount(0)
      // Let a request the press started finish before the next.
      await expect(console_(page)).toHaveAttribute("data-status", "idle", { timeout: 15_000 })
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
  expect(pressed).toBeGreaterThanOrEqual(15)
})
