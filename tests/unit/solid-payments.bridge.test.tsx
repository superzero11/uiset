import { render, screen, waitFor, within } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test } from "vitest"
import { PaymentsDemo } from "@/solid/demo/kits/payments-demo"
import { Toaster } from "@/solid/src/toast"
import { UISet } from "@/solid/src/uiset"
import { createSolidBridge, settle } from "./solid-bridge"

// The Payments kit's demo in Solid (solid/demo/kits/payments-demo.tsx, its kit page), with the
// web page's assertions (tests/unit/web-payments.bridge.test.ts): the order's sums and code, the
// payment's fields and check, and Pay waiting for a person.

const bridge = createSolidBridge()
const summary = () => screen.getByRole("region", { name: "Order summary" })
const total = () => summary().querySelector(".order-totals-total dd")!.textContent
/** What an agent finds by this name on the page now (earlier tests' parts stay listed as off the page). */
const onPage = (label: string) => bridge.agent.snapshot().find((e) => !e.offPage && e.label === label)

beforeEach(async () => {
  render(() => (
    <UISet>
      <PaymentsDemo />
      <Toaster />
    </UISet>
  ))
  await settle()
})

async function fillCard(number = "4242424242424242", code = "123") {
  await userEvent.type(screen.getByRole("textbox", { name: "Card number" }), number)
  await userEvent.type(screen.getByRole("textbox", { name: "Expiry" }), "1230")
  await userEvent.type(screen.getByRole("textbox", { name: "Security code" }), code)
  await userEvent.type(screen.getByRole("textbox", { name: "Name on the card" }), "Ada Lovelace")
  await settle()
}

test("the order lists its lines and adds them up; a stepper changes a line, the sums and Pay", async () => {
  expect(within(summary()).getAllByRole("listitem")).toHaveLength(3)
  expect(total()).toBe("$131.27")
  expect(screen.getByRole("button", { name: "Pay $131.27" })).toBeTruthy()
  await userEvent.click(within(summary()).getAllByRole("button", { name: /^One more / })[0]!)
  await settle()
  expect(total()).toBe("$151.25")
  expect(screen.getByRole("button", { name: "Pay $151.25" })).toBeTruthy()
})

test("a discount code is refused with the reason, or applied and taken off, and Pay follows", async () => {
  const code = () => within(summary()).getByRole("textbox", { name: "Discount code" })
  await userEvent.type(code(), "SPRING{Enter}")
  await settle()
  expect(within(summary()).getByText("That code isn't one we know. Try WELCOME10.")).toBeTruthy()
  await userEvent.clear(code())
  await userEvent.type(code(), "welcome10")
  await userEvent.click(within(summary()).getByRole("button", { name: "Apply" }))
  await settle()
  expect(within(summary()).getByText("Discount (WELCOME10)")).toBeTruthy()
  expect(total()).toBe("$120.47")
  expect(screen.getByRole("button", { name: "Pay $120.47" })).toBeTruthy()
  await userEvent.click(within(summary()).getByRole("button", { name: "Remove the code WELCOME10" }))
  await settle()
  expect(total()).toBe("$131.27")
})

test("Pay with nothing filled shows what's missing, focus on the first; filling clears it", async () => {
  await userEvent.click(screen.getByRole("button", { name: "Pay $131.27" }))
  await settle()
  expect(screen.getByText("Card number is required.")).toBeTruthy()
  expect(screen.getByText("Name on the card is required.")).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Card number" }))
  // Pay again with the same problems: focus goes back to the first, as React's does.
  await userEvent.click(screen.getByRole("button", { name: "Pay $131.27" }))
  await settle()
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Card number" }))
  await fillCard()
  // The field's error is gone. UI SDK's announcer keeps the last thing it said (beta.20).
  expect(screen.queryByText("Name on the card is required.", { selector: "[data-slot='field-error']" })).toBeNull()
  expect(screen.getByRole("button", { name: "Pay $131.27" }).getAttribute("data-agent-confirm")).toBe("Pays $131.27 with the card ending 4242")
})

test("an American Express code takes four digits", async () => {
  await userEvent.type(screen.getByRole("textbox", { name: "Card number" }), "378282246310005")
  await userEvent.type(screen.getByRole("textbox", { name: "Security code" }), "12345")
  await settle()
  expect((screen.getByRole("textbox", { name: "Security code" }) as HTMLInputElement).value).toBe("1234")
})

test("a bank account asks for the holder and an IBAN, with the mandate", async () => {
  await userEvent.click(screen.getByRole("radio", { name: /Bank account/ }))
  await settle()
  expect(screen.getByText(/you let us debit this account/)).toBeTruthy()
  await userEvent.type(screen.getByRole("textbox", { name: "IBAN" }), "DE89370400440532013000")
  await userEvent.click(screen.getByRole("button", { name: /^Pay / }))
  await settle()
  expect(screen.getByText("Account holder is required.")).toBeTruthy()
  expect(screen.getByRole("button", { name: /^Pay / }).getAttribute("data-agent-confirm")).toBe("Pays $131.27 with the account ending 3000")
})

test("an agent fills the card by name, but its press on Pay waits for a person; a person's press pays", async () => {
  for (const [label, value] of [
    ["Card number", "4242 4242 4242 4242"],
    ["Expiry", "12/30"],
    ["Security code", "123"],
    ["Name on the card", "Ada Lovelace"],
  ]) expect((await bridge.run(label!, "setValue", value)).ok, label).toBe(true)
  await settle()
  // What a person types on a card stays out of the agent's snapshot; the field has it.
  expect(onPage("Name on the card")?.value).toBe("[redacted]")
  expect((screen.getByRole("textbox", { name: "Name on the card" }) as HTMLInputElement).value).toBe("Ada Lovelace")
  expect((screen.getByRole("textbox", { name: "Card number" }) as HTMLInputElement).value).toBe("4242 4242 4242 4242")
  expect((await bridge.pressUnattended("Pay $131.27")).ok).toBe(false)
  expect(screen.queryByText("Paid. A receipt is on its way.")).toBeNull()
  await userEvent.click(screen.getByRole("button", { name: "Pay $131.27" }))
  expect(screen.getByRole("button", { name: "Paying…" })).toBeTruthy()
  await waitFor(() => expect(screen.getByText("Paid. A receipt is on its way.")).toBeTruthy(), { timeout: 2000 })
  expect(screen.getByRole("button", { name: "Pay $131.27" })).toBeTruthy()
})
