import { expect, test, type Page } from "@playwright/test"

// Openings and closings per skin (design/motion-plan.md): each skin sets the timing and where
// an opening starts from; reduced motion keeps the fades and moves nothing.

const popover = { path: "/docs/components/popover", trigger: ".example [data-slot=popover-trigger]", part: "[data-slot=popover-content]" }
const accordion = { path: "/docs/components/accordion", trigger: ".example [data-slot=accordion-trigger]", part: "[data-slot=accordion-panel]" }

/** Opens the part and returns what moved or faded: property → duration in ms. A property
 *  going between two values that look the same (scale 1 to none) moves nothing. */
async function opening(page: Page, skin: string, target: typeof popover) {
  await page.addInitScript((s) => localStorage.setItem("uiset-site-skin", s), skin)
  await page.goto(target.path)
  await page.locator(target.trigger).first().scrollIntoViewIfNeeded()
  return page.evaluate(async ({ trigger, part }) => {
    ;(document.querySelector(trigger) as HTMLElement).click()
    const seen: Record<string, number> = {}
    for (let frame = 0; frame < 12; frame++) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      for (const animation of document.getAnimations()) {
        const target = (animation.effect as KeyframeEffect | null)?.target
        if (!(animation instanceof CSSTransition) || !target?.matches(part)) continue
        const values = (animation.effect as KeyframeEffect).getKeyframes().flatMap((frame) =>
          Object.entries(frame).filter(([key]) => !["offset", "computedOffset", "easing", "composite"].includes(key)).map(([, value]) => String(value)),
        )
        if (values.every((value) => ["none", "1", "0px", "0px 0px", "0px 0px 0px", "inset(0px)"].includes(value))) continue
        seen[animation.transitionProperty] = Number(animation.effect!.getTiming().duration)
      }
    }
    return seen
  }, target)
}

// Base fades and grows, Blueprint and Phosphor are drawn (a clip, no fade), Studio drops in.
const skins: Record<string, Record<string, number>> = {
  base: { opacity: 150, scale: 150 },
  blueprint: { "clip-path": 200 },
  studio: { opacity: 120, translate: 120 },
  phosphor: { "clip-path": 100 },
}

for (const [skin, ran] of Object.entries(skins)) {
  test(`${skin} opens a popover its own way`, async ({ page }) => {
    expect(await opening(page, skin, popover)).toEqual(ran)
  })

  test(`${skin} fades a popover under reduced motion and moves nothing`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    expect(await opening(page, skin, popover)).toEqual({ opacity: 120 })
  })
}

// A disabled toolbar button that came on faded in under reduced motion, and axe read it
// mid-fade (2026-11-20): only what appears and disappears fades.
test("under reduced motion, a control changes at once while a popup fades", { tag: "@engine" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(popover.path)
  const trigger = page.locator(popover.trigger).first()
  const durations = await trigger.evaluate((el) => getComputedStyle(el).transitionDuration.split(", "))
  expect(new Set(durations)).toEqual(new Set(["0s"]))
  expect(await opening(page, "base", popover)).toEqual({ opacity: 120 })
})

test("Ink opens a popover at once, with or without reduced motion", async ({ page }) => {
  expect(await opening(page, "ink", popover)).toEqual({})
  await page.emulateMedia({ reducedMotion: "reduce" })
  expect(await opening(page, "ink", popover)).toEqual({})
  await expect(page.locator(popover.part)).toBeVisible()
})

test("a panel grows from its measured height, and snaps open under reduced motion", async ({ page }) => {
  expect(await opening(page, "base", accordion)).toMatchObject({ height: 200 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  expect(await opening(page, "base", accordion)).toEqual({})
  await expect(page.locator(accordion.part).first()).toBeVisible()
})

test('motion="reduce" on a root fades and moves nothing, with the system setting off', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      new MutationObserver(() => {
        for (const root of document.querySelectorAll("[data-uiset]")) root.setAttribute("data-motion", "reduce")
      }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-uiset"] })
    })
  })
  expect(await opening(page, "blueprint", popover)).toEqual({ opacity: 120 })
})

test("Phosphor's slow fade never catches a click", { tag: "@engine" }, async ({ page }) => {
  await opening(page, "phosphor", popover)
  await page.keyboard.press("Escape")
  const leaving = page.locator(`${popover.part}[data-ending-style]`)
  await expect(leaving).toHaveCSS("pointer-events", "none")
})

test("Blueprint's drawn popup keeps its offset shadow once it's open", { tag: "@engine" }, async ({ page }) => {
  await opening(page, "blueprint", popover)
  const popup = page.locator(popover.part)
  await expect(popup).not.toHaveAttribute("data-starting-style")
  expect(await popup.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("6px 6px 0px")
  // Once drawn, the clip reaches past the shadow's 6px.
  await expect.poll(() => popup.evaluate((el) => getComputedStyle(el).clipPath)).toBe("inset(-8px)")
})

// Until UI SDK beta.20 a modal dialog still leaving took a press outside it for one outside an
// open dialog and swallowed the click (2026-11-20: the inbox's Sent link, right after sending;
// UI SDK #928), so UISet's dialogs left at once. Now they animate out, and the click lands.
for (const skin of ["base", "phosphor"]) {
  test(`in ${skin}, a dialog animates out and a click on the page lands meanwhile`, { tag: "@engine" }, async ({ page }) => {
    await page.addInitScript((s) => localStorage.setItem("uiset-site-skin", s), skin)
    await page.goto("/docs/components/dialog")
    await page.locator(".example [data-slot=dialog-trigger]").first().click()
    const content = page.locator("[data-slot=dialog-content]")
    await expect(content).toBeVisible()
    await expect(content).not.toHaveAttribute("data-starting-style")
    await page.evaluate(() => document.addEventListener("click", () => ((window as unknown as { landed: boolean }).landed = true)))
    await page.keyboard.press("Escape")
    // Still leaving, with an exit that takes time.
    expect(await content.evaluate((el) => el.hasAttribute("data-ending-style") && parseFloat(getComputedStyle(el).transitionDuration) > 0)).toBe(true)
    await page.locator("h1").first().click()
    expect(await page.evaluate(() => (window as unknown as { landed?: boolean }).landed)).toBe(true)
  })
}


// UI SDK measures an indicator, then sets data-visible (beta.18); until then its position is
// unset, so on a page rendered on the server it would sit in its list's corner.
test("a segmented control's indicator shows only once UI SDK has placed it", { tag: "@engine" }, async ({ page }) => {
  await page.goto("/docs/components/segmented-control")
  const indicator = page.locator(".example [data-slot=segmented-control-indicator]").first()
  await expect(indicator).toHaveAttribute("data-visible", "")
  await expect(indicator).toHaveCSS("visibility", "visible")
  await indicator.evaluate((el) => el.removeAttribute("data-visible"))
  await expect(indicator).toHaveCSS("visibility", "hidden")
})

/* ------------------------------------------------------------------ on and off, refusals */

/** A checkbox's declared timing in its current state: duration, delay. */
const timing = (page: Page) =>
  page.locator(".example [data-slot=checkbox]").first().evaluate((el) => {
    const style = getComputedStyle(el)
    return [style.transitionDuration.split(", ")[0], style.transitionDelay.split(", ")[0]]
  })

// Base eases, Studio's lamp warms fast and cools slowly, Phosphor's inverse video and Ink
// change at once. Blueprint's box fills at once so its check is seen being drawn (below).
const toggles: Record<string, { on: string; off: string }> = {
  base: { on: "0.15s", off: "0.15s" },
  blueprint: { on: "0s", off: "0s" },
  studio: { on: "0.06s", off: "0.3s" },
  phosphor: { on: "0s", off: "0s" },
  ink: { on: "0s", off: "0s" },
}

for (const [skin, { on, off }] of Object.entries(toggles)) {
  test(`${skin} turns a checkbox on in ${on} and off in ${off}, with no wait`, async ({ page }) => {
    await page.addInitScript((s) => localStorage.setItem("uiset-site-skin", s), skin)
    await page.goto("/docs/components/checkbox")
    const box = page.locator(".example [data-slot=checkbox]").first()
    if ((await box.getAttribute("data-checked")) !== null) await box.click()
    await expect(box).not.toHaveAttribute("data-checked")
    // UI SDK delays every button's transitions 300ms; a checkbox once waited that long.
    expect(await timing(page)).toEqual([off, "0s"])
    await box.click()
    await expect(box).toHaveAttribute("data-checked")
    expect(await timing(page)).toEqual([on, "0s"])
  })
}

test("under reduced motion, a checkbox turns on at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/docs/components/checkbox")
  const box = page.locator(".example [data-slot=checkbox]").first()
  await box.click()
  expect((await timing(page))[0]).toBe("0s")
})

// The owner saw Blueprint's check fade like Base's (2026-11-20): its box's fill faded in with
// it and hid the stroke. The box now fills at once and the check is drawn on it.
test("Blueprint inks a check in from the start of the line, on a box already filled", { tag: "@engine" }, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("uiset-site-skin", "blueprint"))
  await page.goto("/docs/components/checkbox")
  const box = page.locator(".example [data-slot=checkbox]").first()
  if ((await box.getAttribute("data-checked")) !== null) await box.click()
  await expect(box).not.toHaveAttribute("data-checked")
  // Until the check has been taken back, ticking again reverses from where it is.
  await expect(box.locator("[data-slot=checkbox-indicator]")).toHaveCount(0)
  const check = { path: "/docs/components/checkbox", trigger: ".example [data-slot=checkbox]", part: "[data-slot=checkbox-indicator]" }
  const ran = await page.evaluate(async ({ trigger, part }) => {
    ;(document.querySelector(trigger) as HTMLElement).click()
    const seen: Record<string, string> = {}
    for (let frame = 0; frame < 8; frame++) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      for (const a of document.getAnimations()) {
        const effect = a.effect as KeyframeEffect | null
        if (a instanceof CSSTransition && effect?.target?.matches(part)) seen[a.transitionProperty] ??= String(effect.getKeyframes()[0]?.clipPath ?? "")
      }
    }
    return seen
  }, check)
  expect(ran["clip-path"]).toContain("100%")
})

test("an alert dialog nudges at a press outside it, each skin its own way", { tag: "@engine" }, async ({ page }) => {
  await page.goto("/docs/components/alert-dialog")
  await page.locator(".example [data-slot=alert-dialog-trigger]").first().click()
  const dialog = page.locator("[data-slot=alert-dialog-content]")
  await expect(dialog).toBeVisible()
  await page.mouse.click(10, 700)
  await expect(dialog).toBeVisible()
  const names = await dialog.evaluate((el) => el.getAnimations().map((a) => (a as CSSAnimation).animationName))
  expect(names).toContain("uiset-nudge")
  // Each press nudges again.
  await expect(dialog).not.toHaveAttribute("data-refused")
  await page.mouse.click(10, 700)
  await expect(dialog).toHaveAttribute("data-refused", "")
})

test("under reduced motion, a refused press doesn't move the dialog", { tag: "@engine" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/docs/components/alert-dialog")
  await page.locator(".example [data-slot=alert-dialog-trigger]").first().click()
  const dialog = page.locator("[data-slot=alert-dialog-content]")
  await expect(dialog).toBeVisible()
  await page.mouse.click(10, 700)
  expect(await dialog.evaluate((el) => getComputedStyle(el).animationDuration)).toBe("0s")
})

test("an error fades in, and appears at once in Phosphor", { tag: "@engine" }, async ({ page }) => {
  for (const [skin, ms] of [["base", 150], ["phosphor", 0]] as const) {
    await page.addInitScript((s) => localStorage.setItem("uiset-site-skin", s), skin)
    await page.goto("/templates/inbox")
    await page.locator(".template-frame").getByRole("button", { name: "Compose" }).click()
    const form = page.getByRole("form", { name: "New message" })
    await expect(form).toBeVisible()
    const faded = await page.evaluate(async () => {
      ;[...document.querySelectorAll("button")].find((b) => b.textContent === "Send")!.click()
      const seen: number[] = []
      for (let frame = 0; frame < 8; frame++) {
        await new Promise((resolve) => requestAnimationFrame(resolve))
        for (const a of document.getAnimations())
          if (a instanceof CSSTransition && (a.effect as KeyframeEffect).target?.matches('[data-slot="field-error"]')) seen.push(Number(a.effect!.getTiming().duration))
      }
      return seen[0] ?? 0
    })
    await expect(form.getByText("Add someone to send to.")).toBeVisible()
    expect(faded).toBe(ms)
  }
})

/* ------------------------------------------------------------------ moves */

/** After `act`, the slides items run: aria-label → duration in ms. */
async function slides(page: Page, selector: string, act: () => Promise<void>) {
  await page.evaluate(() => ((window as unknown as { slid: Record<string, number> }).slid = {}))
  await page.evaluate((selector) => {
    const slid = (window as unknown as { slid: Record<string, number> }).slid
    const look = () => {
      for (const a of document.getAnimations()) {
        const target = (a.effect as KeyframeEffect | null)?.target
        if (a instanceof CSSTransition || a instanceof CSSAnimation || !target?.matches(selector)) continue
        slid[target.getAttribute("aria-label") ?? "?"] = Number(a.effect!.getTiming().duration)
      }
      requestAnimationFrame(look)
    }
    look()
  }, selector)
  await act()
  await page.waitForTimeout(150)
  return page.evaluate(() => (window as unknown as { slid: Record<string, number> }).slid)
}

const moveTimes: Record<string, number | undefined> = { base: 200, blueprint: 220, studio: 140, phosphor: 120, ink: undefined }

for (const [skin, ms] of Object.entries(moveTimes)) {
  test(`${skin} slides items to their new places${ms ? ` in ${ms}ms` : ": Ink jumps"}`, { tag: "@engine" }, async ({ page }) => {
    await page.addInitScript((s) => localStorage.setItem("uiset-site-skin", s), skin)
    await page.goto("/docs/kits/lists")
    const list = page.getByRole("listbox", { name: "Rank what to build first" })
    await list.scrollIntoViewIfNeeded()
    await list.getByRole("option", { name: "Faster search" }).focus()
    await page.keyboard.press("Space")
    const slid = await slides(page, ".sortable-list-item", () => page.keyboard.press("ArrowDown"))
    if (ms === undefined) expect(slid).toEqual({})
    else expect(slid).toMatchObject({ "Faster search": ms, "Offline mode": ms })
  })
}

test("under reduced motion, items jump to their new places", { tag: "@engine" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/docs/kits/lists")
  const list = page.getByRole("listbox", { name: "Rank what to build first" })
  await list.scrollIntoViewIfNeeded()
  await list.getByRole("option", { name: "Faster search" }).focus()
  await page.keyboard.press("Space")
  expect(await slides(page, ".sortable-list-item", () => page.keyboard.press("ArrowDown"))).toEqual({})
})

test("a card carried to another column slides there", { tag: "@engine" }, async ({ page }) => {
  await page.goto("/docs/kits/board")
  const card = page.getByRole("option", { name: "Audit the cookie banner" })
  await card.scrollIntoViewIfNeeded()
  await card.focus()
  await page.keyboard.press("Space")
  const slid = await slides(page, ".board-card", () => page.keyboard.press("ArrowLeft"))
  expect(slid["Audit the cookie banner"]).toBe(200)
})

test("a switch's thumb moves on the skin's move timing", { tag: "@engine" }, async ({ page }) => {
  for (const [skin, s] of [["base", "0.2s"], ["studio", "0.14s"]] as const) {
    await page.addInitScript((k) => localStorage.setItem("uiset-site-skin", k), skin)
    await page.goto("/docs/components/switch")
    const thumb = page.locator(".example [data-slot=switch-thumb]").first()
    expect(await thumb.evaluate((el) => getComputedStyle(el).transitionDuration.split(", ")[0])).toBe(s)
  }
})
