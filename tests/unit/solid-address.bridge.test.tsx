import { render, screen, waitFor, within } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test } from "vitest"
import { AddressDemo } from "@/solid/demo/kits/address-demo"
import { Toaster } from "@/solid/src/toast"
import { UISet } from "@/solid/src/uiset"
import { createSolidBridge, settle } from "./solid-bridge"

// The Address kit's demo in Solid (solid/demo/kits/address-demo.tsx, its kit page), with the web
// page's assertions (tests/unit/web-address.bridge.test.ts): the country's fields, Save's check,
// and an agent's fill.

const bridge = createSolidBridge()
const group = () => screen.getByRole("group", { name: "Delivery address" })
const save = () => userEvent.click(screen.getByRole("button", { name: "Save address" }))

beforeEach(async () => {
  render(() => (
    <UISet>
      <AddressDemo />
      <Toaster />
    </UISet>
  ))
  await settle()
})

test("Save shows what's missing with focus on the first; a postal code's shape is checked as focus leaves", async () => {
  await save()
  await settle()
  expect(document.activeElement).toBe(within(group()).getByRole("textbox", { name: "Full name" }))
  expect(within(group()).getByText("ZIP code is required.")).toBeTruthy()
  const zip = within(group()).getByRole("textbox", { name: "ZIP code" }) as HTMLInputElement
  await userEvent.type(zip, "941")
  // Focus stays where the person types: it used to jump to the next problem after one key.
  expect(document.activeElement).toBe(zip)
  expect(zip.value).toBe("941")
  // Typing drops the field's problem from the save.
  expect(within(group()).queryByText("ZIP code is required.")).toBeNull()
  expect(within(group()).getByText("City is required.")).toBeTruthy()
  await userEvent.tab()
  await settle()
  expect(within(group()).getByText("ZIP code should look like 95014.")).toBeTruthy()
  await userEvent.type(zip, "10")
  expect(within(group()).queryByText("ZIP code should look like 95014.")).toBeNull()
})

test("an agent fills it in one step, the country first; Save then saves; what's wrong comes back", async () => {
  await save()
  await settle()
  expect(bridge.find("City")).toBeUndefined()
  const filled = await bridge.run("Delivery address", "fill", { country: "Canada", name: "Ada Lovelace", address: "100 King St W", city: "Toronto", province: "Ontario", "postal code": "m5x 1a9" })
  expect(filled.ok, filled.error?.message).toBe(true)
  await settle()
  // An agent's fill drops the save's problems.
  expect(within(group()).queryByText("City is required.")).toBeNull()
  expect((within(group()).getByRole("textbox", { name: "Postal code" }) as HTMLInputElement).value).toBe("M5X 1A9")
  expect((within(group()).getByRole("combobox", { name: "Province" }) as HTMLInputElement).value).toBe("Ontario")
  const wrong = await bridge.run("Delivery address", "fill", { province: "Texas" })
  expect(wrong.error?.message).toBe('Province "Texas" isn\'t one in Canada.')
  await save()
  await waitFor(() => expect(screen.getByText("Address saved, in Canada.")).toBeTruthy())
})

test("autofill fills every field at once: none of them is lost", async () => {
  // Autofill sets the fields one after another in the same moment, before the page redraws.
  const fields = { "Full name": "Ada Lovelace", Address: "1 Main St", City: "San Francisco", "ZIP code": "94110" }
  for (const [label, text] of Object.entries(fields)) {
    const input = within(group()).getByRole("textbox", { name: label }) as HTMLInputElement
    input.value = text
    input.dispatchEvent(new InputEvent("input", { bubbles: true }))
  }
  await settle()
  for (const [label, text] of Object.entries(fields)) expect((within(group()).getByRole("textbox", { name: label }) as HTMLInputElement).value).toBe(text)
  await userEvent.type(within(group()).getByRole("combobox", { name: "State" }), "California")
  await save()
  await waitFor(() => expect(screen.getByText("Address saved, in United States.")).toBeTruthy())
})

test("a new country drops the problems Save found, which were the old country's", async () => {
  await userEvent.type(within(group()).getByRole("textbox", { name: "ZIP code" }), "941")
  await save()
  await settle()
  expect(within(group()).getByText("State is required.")).toBeTruthy()
  const country = within(group()).getByRole("combobox", { name: "Country or region" })
  await userEvent.clear(country)
  await userEvent.type(country, "Japan")
  await settle()
  expect(group().querySelectorAll("[data-slot='field-error']")).toHaveLength(0)
  await save()
  await settle()
  expect(within(group()).getByText("Prefecture is required.")).toBeTruthy()
})
