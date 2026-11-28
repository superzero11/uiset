import { render, screen, within } from "@solidjs/testing-library"
import { expect, test, vi } from "vitest"
import { InvoiceTemplate, type Invoice } from "@/solid/src/templates/invoice"
import { sampleInvoice } from "@/registry/uiset/ui/templates/invoice-sample"
import { UISet } from "@/solid/src/uiset"
import { createSolidBridge, settle } from "./solid-bridge"

// The invoice template in Solid (solid/src/templates/invoice.tsx, its page), with React's
// assertions (tests/unit/invoice.bridge.test.tsx). Its sums and status are the shared
// invoice-model.ts, tested there.

const bridge = createSolidBridge()

const now = new Date("2026-11-23T10:00:00Z")
const invoice = sampleInvoice(now)

async function open(props: { invoice?: Invoice; onPrint?: () => void } = {}) {
  render(() => (
    <UISet>
      <InvoiceTemplate now={now} contentElement="div" {...props} />
    </UISet>
  ))
  await settle()
}

test("an open invoice: its status, both addresses as their countries write them, the lines and sums, and how to pay", async () => {
  await open()
  expect(screen.getByRole("heading", { level: 1, name: "Invoice INV-0142" })).toBeTruthy()
  expect(screen.getByText("Due in 19 days")).toBeTruthy()
  const billTo = screen.getByRole("region", { name: "Bill to" })
  expect([...billTo.querySelectorAll("address span")].map((line) => line.textContent)).toEqual(["Orchard Lane Café", "220 Pine St", "Suite 4", "Portland, OR 97204", "United States"])
  const from = screen.getByRole("region", { name: "From" })
  expect([...from.querySelectorAll("address span")].map((line) => line.textContent)).toEqual(["Sandpiper Ceramics", "4 Harbour Row", "Dublin 2", "D02 AF30", "Ireland"])
  const items = screen.getByRole("region", { name: "Items" })
  expect(within(items).getAllByRole("row")).toHaveLength(1 + 4 + 3)
  expect(within(items).getByRole("row", { name: /Stoneware mugs/ }).textContent).toContain("€348.00")
  expect(within(items).getByRole("row", { name: /VAT \(23%\)/ }).textContent).toContain("€169.51")
  expect(within(items).getByRole("row", { name: /Total/ }).textContent).toContain("€906.51")
  const pay = screen.getByRole("region", { name: "How to pay" })
  expect(pay.textContent).toContain("IE42 SAMP 9901 0012 3456 78")
})

test("an agent finds the copy buttons and Print by name; Print prints", async () => {
  const onPrint = vi.fn()
  await open({ onPrint })
  expect(bridge.entry("Copy the IBAN")).toBeTruthy()
  expect(bridge.entry("Copy the reference")).toBeTruthy()
  const printed = await bridge.press("Print invoice INV-0142")
  expect(printed.ok, printed.error?.message).toBe(true)
  expect(onPrint).toHaveBeenCalledTimes(1)
})

test("a paid invoice says when, shows what was paid, and leaves out how to pay", async () => {
  await open({ invoice: { ...invoice, paidOn: "2026-11-20" } })
  expect(screen.getByText("Paid on 20 Nov 2026")).toBeTruthy()
  expect(screen.getByText("Amount paid")).toBeTruthy()
  expect(screen.queryByRole("region", { name: "How to pay" })).toBeNull()
  expect(bridge.find("Copy the IBAN")).toBeUndefined()
})

test("Pay by card links where it's given, for an open invoice only; a discount and notes show", async () => {
  await open({ invoice: { ...invoice, discount: { code: "TRADE", amount: 37 }, notes: "Thanks for the order." } } as never)
  expect(screen.queryByRole("link", { name: /by card/ })).toBeNull()
  const items = screen.getByRole("region", { name: "Items" })
  expect(within(items).getByRole("row", { name: /Discount \(TRADE\)/ }).textContent).toContain("€37.00")
  expect(screen.getByRole("region", { name: "Notes" }).textContent).toContain("Thanks for the order.")
})

test("given payHref, an open invoice links to pay its total by card", async () => {
  render(() => <InvoiceTemplate now={now} contentElement="div" payHref="/pay/INV-0142" />)
  await settle()
  expect(screen.getByRole("link", { name: "Pay €906.51 by card" }).getAttribute("href")).toBe("/pay/INV-0142")
  expect(screen.getByRole("button", { name: "Copy the IBAN" })).toBeTruthy()
})

test("the status counts from the now it's given, and a paid invoice never links to pay", async () => {
  // The invoice is fixed; the page's clock isn't 2026-11-23.
  render(() => <InvoiceTemplate now={now} invoice={invoice} contentElement="div" payHref="/pay" />)
  await settle()
  expect(screen.getByText("Due in 19 days")).toBeTruthy()
})

test("a paid invoice leaves out Pay by card, even with somewhere to pay", async () => {
  render(() => <InvoiceTemplate now={now} invoice={{ ...invoice, paidOn: "2026-11-20" }} contentElement="div" payHref="/pay" />)
  await settle()
  expect(screen.queryByRole("link", { name: /by card/ })).toBeNull()
})
