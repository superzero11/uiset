// Checks the two apps scripts/install-test-solid.sh built from the packed @uiset/solid, in Chrome.
//   node scripts/install-test-solid-check.mjs <start-mode app URL> <esbuild page URL>
import AxeBuilder from "@axe-core/playwright"
import { chromium } from "@playwright/test"

const [ssrUrl, plainUrl] = process.argv.slice(2)
const failures = []
const check = async (name, run) => {
  try {
    await run()
    console.log(`   ok    ${name}`)
  } catch (error) {
    failures.push(name)
    console.log(`   FAIL  ${name}\n         ${String(error.message ?? error).split("\n").slice(0, 4).join("\n         ")}`)
  }
}
const expect = (ok, message) => {
  if (!ok) throw new Error(message)
}
const listen = (page) => {
  const said = []
  page.on("console", (m) => (m.type() === "warning" || m.type() === "error") && said.push(`${m.type()}: ${m.text().slice(0, 300)}`))
  page.on("pageerror", (e) => said.push(`pageerror: ${e.message}`))
  return said
}
const styled = (page) => page.evaluate(() => getComputedStyle(document.querySelector("[data-uiset]")).getPropertyValue("--ui-background").trim())

const browser = await chromium.launch({ channel: "chrome" })

console.log("== start-mode app, rendered on the server")
{
  const html = await (await fetch(ssrUrl)).text()
  await check("the server's HTML has the root, the select, the data grid and the checkout", () => {
    for (const piece of ["data-uiset", 'data-slot="select-trigger"', 'aria-label="Sprint tasks"', "Ship the invoice export", "Checkout"])
      expect(html.includes(piece), `missing from the server's HTML: ${piece}`)
  })
  // axe wants a page from a context of its own.
  const page = await (await browser.newContext()).newPage()
  const said = listen(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(ssrUrl)
  await page.waitForTimeout(1500)
  await check("it hydrates with nothing on the console", () => expect(said.length === 0, said.join("\n")))
  await check("UISet's styles came with the package (the source imports them)", async () => expect((await styled(page)) !== "", "--ui-background is empty"))
  await check("the switch turns on", async () => {
    const control = page.getByRole("switch", { name: "Email me a summary" })
    await control.click()
    expect((await control.getAttribute("aria-checked")) === "true", "aria-checked isn't true")
  })
  await check("the select chooses Europe", async () => {
    await page.getByRole("combobox", { name: "Region", exact: true }).click()
    await page.getByRole("option", { name: "Europe" }).click()
    await page.waitForTimeout(200)
    expect((await page.getByRole("combobox", { name: "Region", exact: true }).textContent()).includes("Europe"), "the trigger doesn't say Europe")
  })
  await check("the button counts a press", async () => {
    await page.getByRole("button", { name: "Save" }).first().click()
    await page.getByText("Saved 1 times").waitFor({ timeout: 2000 })
  })
  await check("the data grid moves down a row with ArrowDown", async () => {
    await page.getByRole("gridcell", { name: "Ship the invoice export" }).click()
    await page.keyboard.press("ArrowDown")
    const focused = await page.evaluate(() => document.activeElement?.textContent?.trim())
    expect(focused === "Fix the login redirect", `focus is on "${focused}"`)
  })
  await check("the checkout adds one more of its first line", async () => {
    const more = page.getByRole("button", { name: /^One more / }).first()
    const quantity = page.getByLabel(/^Quantity of /).first()
    const before = Number(await quantity.inputValue())
    await more.click()
    await page.waitForTimeout(200)
    expect(Number(await quantity.inputValue()) === before + 1, `the quantity stayed ${before}`)
  })
  await check("axe finds nothing on the page", async () => {
    await page.waitForFunction(() => document.getAnimations().every((a) => !(a instanceof CSSTransition) || a.playState !== "running"))
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
    expect(results.violations.length === 0, results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`).join("\n"))
  })
  await check("nothing on the console after the presses", () => expect(said.length === 0, said.join("\n")))
  await page.close()
}

console.log("== esbuild page, the compiled build")
{
  const page = await browser.newPage()
  const said = listen(page)
  await page.goto(plainUrl)
  await page.waitForTimeout(1000)
  await check("it renders with nothing on the console", async () => {
    expect(said.length === 0, said.join("\n"))
    await page.getByRole("button", { name: "Save" }).waitFor({ timeout: 2000 })
  })
  await check("uiset.css styles it", async () => expect((await styled(page)) !== "", "--ui-background is empty"))
  await check("the switch turns on", async () => {
    const control = page.getByRole("switch", { name: "Email me a summary" })
    await control.click()
    expect((await control.getAttribute("aria-checked")) === "true", "aria-checked isn't true")
  })
  await page.close()
}

await browser.close()
if (failures.length) {
  console.log(`${failures.length} check${failures.length === 1 ? "" : "s"} failed.`)
  process.exit(1)
}
console.log("All checks passed.")
