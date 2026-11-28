import { render, screen, within } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import type { JSX } from "@solidjs/web"
import { beforeAll, expect, test } from "vitest"
import { PricingTemplate } from "@/solid/src/templates/pricing"
import { Toaster } from "@/solid/src/toast"
import { UISet } from "@/solid/src/uiset"
import { createSolidBridge, settle } from "./solid-bridge"

// The page templates in Solid as their pages show them (solid/demo/templates.tsx), driven through
// the agent bridge by the names people see, with React's assertions
// (tests/unit/templates.bridge.test.tsx), template by template as each is ported.

const bridge = createSolidBridge()

// jsdom has no media queries: every template lays out wide, as at 1440.
beforeAll(() => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
})

async function open(template: () => JSX.Element) {
  render(() => (
    <UISet>
      {template()}
      <Toaster />
    </UISet>
  ))
  await settle()
}

test("pricing: the billing switch changes every price", async () => {
  await open(() => <PricingTemplate />)
  expect(screen.getByText("Every plan includes unlimited viewers and our full API.")).toBeTruthy()
  const pro = () => document.querySelectorAll(".pricing-plan")[1]?.querySelector(".pricing-amount")?.textContent
  expect(pro()).toBe("$41")
  expect(document.querySelectorAll(".pricing-plan")[1]?.querySelector(".pricing-per")?.textContent).toBe("per seat a month, billed yearly")
  await bridge.run("Billing period", "setValue", "monthly")
  await settle()
  expect(pro()).toBe("$49")
  expect(document.querySelectorAll(".pricing-plan")[1]?.querySelector(".pricing-per")?.textContent).toBe("per seat a month")
  expect(screen.getByRole("link", { name: "Start a 14-day trial: Pro" })).toBeTruthy()
})

test("pricing: the plans say what's free, what's custom and which is recommended; yearly says the saving", async () => {
  await open(() => <PricingTemplate />)
  const plans = screen.getByRole("list", { name: "Plans" })
  const cards = [...plans.querySelectorAll(":scope > li")]
  expect(cards[0]!.querySelector(".pricing-per")!.textContent).toBe("forever")
  expect(cards.at(-1)!.querySelector(".pricing-amount")!.textContent).toBe("Custom")
  expect(plans.querySelectorAll("[data-recommended]")).toHaveLength(1)
  expect(within(plans.querySelector<HTMLElement>("[data-recommended]")!).getByText("Most popular")).toBeTruthy()
  expect(screen.getByRole("radio", { name: /Yearly/ }).textContent).toMatch(/save \d+%/)
  expect(within(cards[1] as HTMLElement).getByRole("list", { name: "Pro includes" }).children.length).toBeGreaterThan(2)
})

test("pricing: the comparison says included and not in words; a question opens by its words", async () => {
  await open(() => <PricingTemplate />)
  // The section and its scrolling table are both named by the heading, as in React.
  const compare = screen.getAllByRole("region", { name: "Compare plans" })[0]!
  const cells = [...compare.querySelectorAll("tbody td")].map((cell) => cell.textContent)
  expect(cells).toContain("Included")
  expect(cells).toContain("–Not included")
  const faq = screen.getByRole("heading", { level: 2, name: "Questions" }).parentElement!
  const first = within(faq).getAllByRole("button")[0]!
  expect(first.getAttribute("aria-expanded")).toBe("false")
  await userEvent.click(first)
  expect(first.getAttribute("aria-expanded")).toBe("true")
  const result = await bridge.run("Pricing questions", "setValue", [first.textContent])
  expect(result.ok, result.error?.message).toBe(true)
})
