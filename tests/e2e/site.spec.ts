import AxeBuilder from "./axe"
import { expect, test, type Page } from "@playwright/test"

const skins = ["Base", "Blueprint", "Studio", "Phosphor", "Ink"]
const themes = ["Light", "Dark"]

async function choose(page: Page, group: string, option: string) {
  await page
    .getByRole("radiogroup", { name: group })
    .getByRole("radio", { name: option })
    .click()
}

for (const skin of skins) {
  for (const theme of themes) {
    test(`${skin} skin in ${theme.toLowerCase()} theme passes axe, contrast included`, { tag: "@engine" }, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto("/")
      await choose(page, "Skin", skin)
      await choose(page, "Theme", theme)
      const results = await new AxeBuilder({ page })
        .include(".stage-surface")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual(
        [],
      )
    })
  }
}

test("the whole page passes axe", { tag: "@engine" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
})

// UI SDK styles every <code> as inline code; inside <pre> its padding once pushed the first
// line of every code block (the site's and the chat kit's) 4px right of the rest.
for (const path of ["/agents", "/docs/kits/chat"]) {
  test(`code blocks on ${path} start every line at the same edge`, { tag: "@engine" }, async ({ page }) => {
    await page.goto(path)
    await expect(page.locator("pre").first()).toBeVisible()
    const offsets = await page.locator("pre").evaluateAll((blocks) =>
      blocks
        .filter((pre) => (pre as HTMLElement).offsetParent)
        .map((pre) => {
          const cs = getComputedStyle(pre)
          const edge = pre.getBoundingClientRect().left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft) - pre.scrollLeft
          const text = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT).nextNode()
          if (!text) return 0
          const range = document.createRange()
          range.setStart(text, 0)
          range.setEnd(text, 1)
          return Math.round(range.getBoundingClientRect().left - edge)
        }),
    )
    expect(offsets.length).toBeGreaterThan(0)
    expect(offsets.filter((x) => x !== 0)).toEqual([])
  })
}

// A copy button with a fuller aria-label once matched UI SDK's icon-only button rule and was
// squeezed to a square, its label spilling out. Every copy button shows its whole label.
for (const path of ["/", "/docs/components/select", "/docs/kits/chat"]) {
  test(`copy buttons on ${path} show their whole label`, { tag: "@engine" }, async ({ page }) => {
    await page.goto(path)
    await expect(page.locator(".copy-button").first()).toBeVisible()
    const squeezed = await page
      .locator(".copy-button")
      .evaluateAll((buttons) => buttons.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.getAttribute("aria-label")))
    expect(squeezed).toEqual([])
  })
}

test("switching skins keeps every value and the focused control", async ({ page }) => {
  await page.goto("/")
  const volume = page.getByRole("slider", { name: "Volume" })
  await volume.focus()
  await page.keyboard.press("End")
  await expect(volume).toHaveValue("100")

  const nightMode = page.getByRole("switch", { name: "Night mode" })
  await nightMode.focus()
  await page.keyboard.press("Space")
  await expect(nightMode).toHaveAttribute("aria-checked", "true")

  await choose(page, "Skin", "Blueprint")
  await expect(page.locator(".stage-surface")).toHaveAttribute("data-skin", "blueprint")
  await expect(volume).toHaveValue("100")
  await expect(nightMode).toHaveAttribute("aria-checked", "true")
})

test("the specimen is reachable and operable with the keyboard alone", async ({
  page,
  browserName,
}) => {
  await page.goto("/")
  await page.getByRole("textbox", { name: "Device name" }).focus()
  // Safari's Tab skips buttons unless "Press Tab to highlight each item" is on; Option+Tab
  // reaches every control, as keyboard users there know.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab")
  await expect(page.getByRole("combobox", { name: "Output" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("listbox", { name: "Output" })).toBeVisible()
  await page.keyboard.press("End")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("combobox", { name: "Output" })).toHaveText(/Line out/)
  await expect(page.getByRole("combobox", { name: "Output" })).toBeFocused()

  await page.getByRole("button", { name: "Forget device" }).focus()
  await page.keyboard.press("Enter")
  await expect(
    page.getByRole("alertdialog", { name: "Forget Living room?" }),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("alertdialog")).toBeHidden()
  await expect(page.getByRole("button", { name: "Forget device" })).toBeFocused()
})

test("checked state survives Windows high contrast (forced colors)", { tag: "@engine" }, async ({ page, browserName }) => {
  // Forced colors is a Windows mode (Chrome, Edge, Firefox); Safari has none, and WebKit only
  // matches the media query under emulation without recoloring anything.
  test.skip(browserName === "webkit", "Safari has no forced-colors mode")
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await page.goto("/")
  for (const skin of skins) {
    await choose(page, "Skin", skin)
    const nightMode = page.getByRole("switch", { name: "Night mode" })
    await nightMode.click()
    const style = await nightMode.evaluate((el) => {
      const cs = getComputedStyle(el)
      return {
        border: cs.borderTopStyle,
        width: cs.borderTopWidth,
        bg: cs.backgroundColor,
      }
    })
    expect(style.border, `${skin}: switch has no border`).not.toBe("none")
    expect(style.width, `${skin}: switch border is zero`).not.toBe("0px")
    expect(style.bg, `${skin}: checked switch has no fill`).not.toBe("rgba(0, 0, 0, 0)")
    await nightMode.click()
  }
})

test("the switch thumb travels the other way in right-to-left", { tag: "@engine" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const thumbX = async () => {
    const box = await page
      .getByRole("switch", { name: "Night mode" })
      .locator('[data-slot="switch-thumb"]')
      .boundingBox()
    return box!.x
  }
  const nightMode = page.getByRole("switch", { name: "Night mode" })

  const ltrOff = await thumbX()
  await nightMode.click()
  expect(await thumbX()).toBeGreaterThan(ltrOff)
  await nightMode.click()

  await page.locator(".stage-surface").evaluate((el) => el.setAttribute("dir", "rtl"))
  const rtlOff = await thumbX()
  await nightMode.click()
  expect(await thumbX()).toBeLessThan(rtlOff)
})

// The layout audit (2026-11-19) found the agent's requests under the Studio rack drawn as plain
// text. (The rack's own layout is checked in studio-tests.ts.)
test("the Studio kit's agent requests look pressable", { tag: "@engine" }, async ({ page }) => {
  await page.goto("/docs/kits/studio")
  const request = page.getByRole("button", { name: "Start the beat" })
  const edge = await request.evaluate((el) => getComputedStyle(el).borderTopColor)
  expect(edge).not.toBe("rgba(0, 0, 0, 0)")
})

// The skins audit (2026-11-20): Studio's LED ladder squeezed green to red into the lit part,
// so a meter at 40% already showed red. The ladder spans the whole track.
test("Studio's meter lights the ladder's colours where they sit on the whole scale", { tag: "@engine" }, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("uiset-site-skin", "studio"))
  await page.goto("/docs/components/meter")
  const track = page.locator('.example [data-slot="meter-track"]').first()
  const width = (await track.evaluate((el) => el.clientWidth))
  const ladder = await track.locator('[data-slot="meter-indicator"]').evaluate((el) => getComputedStyle(el).backgroundSize.split(",")[1]!.trim())
  expect(Math.abs(parseFloat(ladder) - width)).toBeLessThanOrEqual(1)
})

// The owner found the theme cards' forms under their tag and against the edges (2026-11-20), and
// a check in other skins found the page's skin leaking into them: on a Blueprint page the Ink
// card had Blueprint's uppercase labels and the Base card took the blue around it.
test("theme cards show each skin on its own, fitted below the tag, on a page in another skin", { tag: "@engine" }, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("uiset-site-skin", "blueprint"))
  await page.goto("/themes")
  const card = (skin: string) => page.locator(`.lib-card-skin[data-skin="${skin}"]`)
  await expect(card("ink").locator("form")).toBeVisible()
  const style = (skin: string) =>
    card(skin).evaluate((el) => ({
      ground: getComputedStyle(el).backgroundColor,
      label: getComputedStyle(el.querySelector('[data-slot="field-label"]')!).textTransform,
    }))
  const [base, blueprint, ink] = [await style("base"), await style("blueprint"), await style("ink")]
  expect(blueprint.label).toBe("uppercase")
  expect(ink.label).toBe("none")
  expect(base.label).toBe("none")
  expect(base.ground).not.toBe(blueprint.ground)
  for (const skin of ["base", "blueprint", "studio", "phosphor", "ink"]) {
    const stage = page.locator(".lib-card-stage").filter({ has: card(skin) })
    const [box, form, tag] = [await stage.boundingBox(), await card(skin).locator("form").boundingBox(), await stage.locator(".lib-card-tag").boundingBox()]
    expect(form!.y, skin).toBeGreaterThanOrEqual(tag!.y + tag!.height)
    expect(form!.x, skin).toBeGreaterThan(box!.x + 8)
    expect(form!.x + form!.width, skin).toBeLessThan(box!.x + box!.width - 8)
    expect(form!.y + form!.height, skin).toBeLessThanOrEqual(box!.y + box!.height)
  }
})

// Links to a section of the same page land on it and stay (a Back-button handler once sent
// every in-page jump back to the top).
test("links to sections of the same page land on them and stay", { tag: "@engine" }, async ({ page }) => {
  await page.goto("/docs/installation")
  const section = page.locator("#with-tailwind-css")
  await expect(page.locator("main h1").first()).toBeVisible()
  await page.getByRole("link", { name: "With Tailwind CSS", exact: true }).first().click()
  await expect(page).toHaveURL(/#with-tailwind-css$/)
  await expect(section).toBeInViewport()
  await page.waitForTimeout(400)
  await expect(section).toBeInViewport()
})

// The search palette fills its dialog, and its results start right under the field (the
// palette once kept its standalone width, and the empty message's padding left a gap). It
// stays where it opened as the results shrink: centered, it jumped with every key.
test("search fills its dialog, finds a page and goes to it", { tag: "@engine" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await page.getByRole("button", { name: "Search docs" }).click()
  const dialog = page.getByRole("dialog", { name: "Search the docs" })
  const field = dialog.getByRole("combobox", { name: "Search components, kits, templates and guides" })
  await expect(field).toBeFocused()
  const first = dialog.getByRole("option").first()
  await expect(first).toBeVisible()
  const [box, palette, input, option] = await Promise.all([
    dialog.boundingBox(),
    dialog.locator('[data-slot="command"]').boundingBox(),
    field.boundingBox(),
    first.boundingBox(),
  ])
  // Within the dialog's border.
  expect(palette!.width).toBeGreaterThanOrEqual(box!.width - 4)
  expect(input!.width).toBeGreaterThanOrEqual(box!.width - 4)
  expect(option!.y - (input!.y + input!.height)).toBeLessThan(12)
  await field.fill("data grid")
  await expect(dialog.getByRole("option").first()).toContainText("Data grid")
  await field.fill("zzzz")
  await expect(dialog.getByRole("status")).toContainText("Nothing matches")
  expect(Math.abs((await dialog.boundingBox())!.y - box!.y)).toBeLessThan(1)
  await field.fill("select")
  await expect(dialog.getByRole("option", { name: /^Select/ }).first()).toBeVisible()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/docs\/components\/select$/)
  await expect(dialog).toBeHidden()
})

// After moving to another page its heading takes focus, so a screen reader announces it. A
// first load focuses nothing: React's development double effects once focused the heading,
// drawing a focus ring on every page as it opened.
test("the heading takes focus after moving to another page, not on first load", async ({ page }) => {
  // The page's own heading: the first in main (a kit demo may hold another).
  const heading = page.locator("main h1").first()
  await page.goto("/kits")
  await expect(heading).toBeVisible()
  await page.waitForTimeout(300)
  await expect(heading).not.toBeFocused()
  await page.getByRole("navigation", { name: "Library", exact: true }).getByRole("link", { name: /^Templates/ }).click()
  await expect(page).toHaveURL(/\/templates$/)
  await expect(heading).toHaveText(/templates/i)
  await expect(heading).toBeFocused()
})

test.describe("Studio", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/docs/kits/studio")
    await expect(page.locator(".studio-stage")).toBeVisible()
  })

  test("its page opens on the rack", { tag: "@engine" }, async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Studio" })).toBeInViewport()
    await expect(page.locator(".studio-stage")).toBeVisible()
  })
})

test.describe("Agent Console", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/agents#agents")
  })

  const console_ = (page: Page) =>
    page.getByRole("region", { name: "Agent", exact: true })
  const ask = async (page: Page, text: string) => {
    const box = console_(page).getByRole("textbox", { name: "Message" })
    await box.fill(text)
    await box.press("Enter")
  }

  test("passes axe, contrast included", { tag: "@engine" }, async ({ page, browserName }) => {
    test.fixme(browserName === "firefox", "Playwright's Firefox crashes (signal 11) while automation inspects this page; normal use doesn't (HISTORY.md decision log, 2026-11-15)")
    await ask(page, "Turn on the weekly digest")
    await expect(page.getByRole("switch", { name: "Weekly digest" })).toHaveAttribute(
      "aria-checked",
      "true",
    )
    const results = await new AxeBuilder({ page })
      .include("#agents")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual(
      [],
    )
  })

  test("the prompt brings back earlier messages with ArrowUp", async ({ page }) => {
    await ask(page, "Turn on the weekly digest")
    await expect(console_(page).getByText(/Done: one change/)).toBeVisible()
    const box = console_(page).getByRole("textbox", { name: "Message" })
    await box.focus()
    await box.press("ArrowUp")
    await expect(box).toHaveValue("Turn on the weekly digest")
  })

})

test.describe("Chat kit", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/docs/kits/chat")
  })

  const chat = (page: Page) => page.locator(".item-frame")
  const box = (page: Page) => chat(page).getByRole("textbox", { name: "Message" })

  // The skins audit (2026-11-20): suggestion chips were pills in Phosphor, where every corner is square.
  test("suggestion chips are round in Base and square in Phosphor", { tag: "@engine" }, async ({ page }) => {
    const chip = () => chat(page).locator('.chat-suggestions [data-slot="toolbar-button"]').first()
    await chat(page).getByRole("button", { name: "New chat" }).click()
    expect(parseFloat(await chip().evaluate((el) => getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThan(8)
    await page.evaluate(() => localStorage.setItem("uiset-site-skin", "phosphor"))
    await page.reload()
    await chat(page).getByRole("button", { name: "New chat" }).click()
    await expect(chip()).toHaveCSS("border-top-left-radius", "0px")
  })

  // A wheel at the end of a thread whose content ends between two pixels settled a pixel up and
  // let go of following, and nothing re-armed it, so the next answer arrived out of view
  // (2026-11-20; the same failure as shadcn-ui/ui#12766). Forced here: a short thread whose
  // content ends .6 past a whole pixel (the browser rounds the end up, then a wheel settles below).
  test("the thread keeps following after a wheel or End at its end", { tag: "@engine" }, async ({ page }) => {
    await page.addStyleTag({ content: ".chat-thread-frame { max-height: 220px }" })
    const log = page.locator(".chat-thread-log").first()
    const height = await log.evaluate((el) => el.getBoundingClientRect().height)
    await page.addStyleTag({ content: `.chat-thread-log { padding-block-end: ${(1.6 - (height % 1)) % 1}px }` })
    const view = chat(page).locator(".chat-thread-scroller")
    await view.scrollIntoViewIfNeeded()
    await view.evaluate((el) => el.scrollTo({ top: el.scrollHeight }))
    await expect(view).toHaveAttribute("data-sticking", "")
    const area = (await view.boundingBox())!
    await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2)
    await page.mouse.wheel(0, 300)
    await view.focus()
    await page.keyboard.press("End")
    await page.waitForTimeout(600)
    await expect(view).toHaveAttribute("data-sticking", "")
    await box(page).fill("Tell me more")
    await box(page).press("Enter")
    await expect(chat(page).locator(".chat-message[data-from=assistant]:not([data-streaming])")).toHaveCount(3, { timeout: 15000 })
    expect(await view.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThanOrEqual(2)
  })

  for (const scheme of ["light", "dark"] as const) {
    test(`passes axe in ${scheme} mode, code colors included`, { tag: "@engine" }, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" })
      await chat(page)
        .locator(".chat-thread-scroller")
        .evaluate((el) => (el.scrollTop = 0))
      await expect(chat(page).locator(".chat-code-line").first()).toBeVisible()
      const results = await new AxeBuilder({ page })
        .include(".item-frame")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual(
        [],
      )
    })
  }

  test("a slash command is chosen with the keyboard, then Enter sends", async ({
    page,
  }) => {
    await box(page).click()
    await page.keyboard.type("/ex")
    await expect(page.getByRole("option", { name: /explain/ })).toBeVisible()
    await page.keyboard.press("Enter")
    await expect(box(page)).toHaveValue("/explain ")
    await page.keyboard.type("the hook")
    await page.keyboard.press("Enter")
    await expect(
      chat(page).locator(".chat-message[data-from=user]").last(),
    ).toContainText("/explain the hook")
  })

  test("a file attaches, shows as a chip, and can be removed", async ({ page }) => {
    await chat(page)
      .locator('input[type="file"]')
      .setInputFiles({
        name: "notes.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("hi"),
      })
    await expect(chat(page).getByText("notes.txt")).toBeVisible()
    await chat(page).getByRole("button", { name: "Remove notes.txt" }).click()
    await expect(chat(page).getByText("notes.txt")).toHaveCount(0)
  })

})

// 2026-11-23: switching the package manager crashed the home page, whose library cards each
// have a copy button that follows it. Every manager, and back, with the cards on the page.
test("every package manager on the home page keeps the page and its cards", async ({ page }) => {
  const failed: string[] = []
  page.on("pageerror", (error) => failed.push(error.message))
  await page.goto("/")
  const managers = page.getByRole("radiogroup", { name: /^Package manager/ }).first()
  await managers.scrollIntoViewIfNeeded()
  for (const pm of ["npm", "yarn", "bun", "pnpm", "npm"]) {
    await managers.getByRole("radio", { name: pm, exact: true }).click()
    await expect(managers.getByRole("radio", { name: pm, exact: true })).toBeChecked()
    await expect(page.locator(".lib-card").first()).toBeVisible()
  }
  expect(failed).toEqual([])
})
