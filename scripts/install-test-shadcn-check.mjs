// Checks the page scripts/install-test-shadcn.sh built, shadcn/ui's components beside UISet's,
// in Chrome.   node scripts/install-test-shadcn-check.mjs <page URL> <screenshot path>
import AxeBuilder from "@axe-core/playwright"
import { chromium } from "@playwright/test"

const [url, screenshot] = process.argv.slice(2)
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

const browser = await chromium.launch({ channel: "chrome" })
// axe wants a page from a context of its own.
const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage()
const said = []
page.on("console", (m) => (m.type() === "warning" || m.type() === "error") && said.push(`${m.type()}: ${m.text().slice(0, 300)}`))
page.on("pageerror", (e) => said.push(`pageerror: ${e.message}`))
await page.emulateMedia({ reducedMotion: "reduce" })
await page.goto(url, { waitUntil: "networkidle" })
const shadcn = page.locator("section[aria-label='shadcn/ui']")
const uiset = page.locator("section[aria-label=UISet]")

await check("it loads with nothing on the console", async () => {
  await uiset.getByRole("button", { name: "Publish" }).waitFor({ timeout: 3000 })
  expect(said.length === 0, said.join("\n"))
})
await check("UISet's layer sits between Tailwind's base and components", async () => {
  const order = await page.evaluate(() => document.getElementById("uiset-layer-order")?.textContent ?? "")
  expect(/\bbase, uiset, components\b/.test(order), `the layer order is "${order.trim()}"`)
})
await check("UISet's base skin takes shadcn/ui's theme: the same color and radius", async () => {
  const look = (button) => button.evaluate((el) => `${getComputedStyle(el).backgroundColor} ${getComputedStyle(el).borderRadius}`)
  const [theirs, ours] = [await look(shadcn.getByRole("button", { name: "Save" })), await look(uiset.getByRole("button", { name: "Publish" }))]
  expect(theirs === ours, `shadcn/ui's button is ${theirs}, UISet's is ${ours}`)
})
await check("shadcn/ui's outline button, outside the root, keeps its own text color", async () => {
  const [text, fill] = await shadcn
    .getByRole("button", { name: "Open shadcn/ui's dialog" })
    .evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor])
  const body = await page.evaluate(() => getComputedStyle(document.body).color)
  expect(text === body && text !== fill, `its text is ${text} on ${fill}; the page's text is ${body}`)
})
await check("the app's own link, outside the root, keeps the page's look (UI SDK's styles stay in UISet's roots)", async () => {
  const line = await shadcn.getByRole("link", { name: "Docs" }).evaluate((el) => getComputedStyle(el).textDecorationLine)
  expect(line === "none", `it's ${line}: UI SDK's web.css reached outside the root`)
})
await check("shadcn/ui's outline and ghost buttons inside the root aren't painted solid", async () => {
  // Where shadcn/ui's classes leave something unset, UI SDK's defaults may fill it (a ghost's
  // background): the docs say so. UISet's solid fill and its light text must not reach them.
  const look = (button) => button.evaluate((el) => ({ text: getComputedStyle(el).color, fill: getComputedStyle(el).backgroundColor }))
  const inside = page.getByRole("group", { name: "shadcn/ui inside UISet" })
  const outline = await look(inside.getByRole("button", { name: "Export" }))
  const ghost = await look(inside.getByRole("button", { name: "More" }))
  const theirs = await look(shadcn.getByRole("button", { name: "Open shadcn/ui's dialog" }))
  const solid = await look(uiset.getByRole("button", { name: "Publish" }))
  expect(outline.text === theirs.text && outline.fill === theirs.fill, `outline inside is ${outline.text} on ${outline.fill}; outside it's ${theirs.text} on ${theirs.fill}`)
  expect(ghost.text === theirs.text && ghost.fill !== solid.fill, `ghost inside is ${ghost.text} on ${ghost.fill}; UISet's solid is ${solid.text} on ${solid.fill}`)
})
await check("shadcn/ui's dialog opens and closes", async () => {
  await shadcn.getByRole("button", { name: "Open shadcn/ui's dialog" }).click()
  await page.getByRole("dialog", { name: "From shadcn/ui" }).waitFor({ timeout: 2000 })
  await page.keyboard.press("Escape")
  await page.getByRole("dialog", { name: "From shadcn/ui" }).waitFor({ state: "hidden", timeout: 2000 })
})
await check("UISet's dialog opens and closes", async () => {
  await uiset.getByRole("button", { name: "Open UISet's dialog" }).click()
  await page.getByRole("dialog", { name: "From UISet" }).waitFor({ timeout: 2000 })
  await page.keyboard.press("Escape")
  await page.getByRole("dialog", { name: "From UISet" }).waitFor({ state: "hidden", timeout: 2000 })
})
await check("UISet's stepper moves to Plan", async () => {
  const plan = uiset.getByRole("button", { name: "Plan" })
  await plan.click()
  expect((await plan.getAttribute("aria-current")) === "step", `Plan's aria-current is ${await plan.getAttribute("aria-current")}`)
})
await check("UISet's data grid moves down a row with ArrowDown", async () => {
  await uiset.getByRole("gridcell", { name: "Ada" }).click()
  await page.keyboard.press("ArrowDown")
  const focused = await page.evaluate(() => document.activeElement?.textContent?.trim())
  expect(focused === "Lin", `focus is on "${focused}"`)
})
await check("axe finds nothing in UISet's part of the page", async () => {
  await page.waitForFunction(() => document.getAnimations().every((a) => !(a instanceof CSSTransition) || a.playState !== "running"))
  const results = await new AxeBuilder({ page }).include("[data-uiset]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
  expect(results.violations.length === 0, results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`).join("\n"))
})
await check("nothing on the console after the presses", () => expect(said.length === 0, said.join("\n")))
await page.screenshot({ path: screenshot, fullPage: true })
console.log(`   ${screenshot}`)

await browser.close()
if (failures.length) {
  console.log(`${failures.length} check${failures.length === 1 ? "" : "s"} failed.`)
  process.exit(1)
}
console.log("All checks passed.")
