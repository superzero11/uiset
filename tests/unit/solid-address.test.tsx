import { render, screen, within } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import { createSignal } from "solid-js"
import { expect, test } from "vitest"
import { AddressFields, checkAddress, emptyAddress, type AddressFieldName, type AddressValue } from "@/solid/src/address"
import { createSolidBridge, settle } from "./solid-bridge"

// The Address kit's part in Solid (solid/src/address.tsx), with React's assertions
// (tests/unit/address.test.tsx). The countries' formats, checks and fill are the shared
// address/address.ts, tested there.

function Shipping(props: { errors?: Partial<Record<AddressFieldName, string>>; name?: string }) {
  const [value, setValue] = createSignal<AddressValue>(emptyAddress("US"))
  return (
    <>
      <AddressFields label="Delivery address" value={value()} onValueChange={setValue} errors={props.errors} name={props.name} />
      <output data-testid="value">{JSON.stringify(value())}</output>
    </>
  )
}
const valueOf = () => JSON.parse(screen.getByTestId("value").textContent!) as AddressValue
const fieldsOf = (group: HTMLElement) => [...group.querySelectorAll("[data-address-field]")].map((field) => field.getAttribute("data-address-field"))

test("a person fills it; typing a country's whole name, as autofill does, changes the fields to that country's", async () => {
  render(() => <Shipping />)
  const address = screen.getByRole("group", { name: "Delivery address" })
  expect(fieldsOf(address)).toEqual(["country", "name", "line1", "line2", "city", "region", "postalCode"])
  expect(within(address).getByRole("textbox", { name: "ZIP code" }).getAttribute("autocomplete")).toBe("shipping postal-code")
  expect(within(address).getByRole("textbox", { name: "ZIP code" }).getAttribute("inputmode")).toBe("numeric")
  const country = within(address).getByRole("combobox", { name: "Country or region" })
  await userEvent.clear(country)
  await userEvent.type(country, "Canada")
  await settle()
  expect(valueOf().country).toBe("CA")
  expect(within(address).getByRole("textbox", { name: "Postal code" }).getAttribute("inputmode")).toBeNull()
  const province = within(address).getByRole("combobox", { name: "Province" })
  await userEvent.type(province, "Quebec")
  await settle()
  expect(valueOf().region).toBe("QC")
  await userEvent.type(within(address).getByRole("textbox", { name: "Full name" }), "Ada Lovelace")
  await userEvent.type(within(address).getByRole("textbox", { name: "Apartment, suite, etc. (optional)" }), "Unit 4")
  const postal = within(address).getByRole("textbox", { name: "Postal code" })
  await userEvent.type(postal, "h3z")
  await userEvent.tab()
  await settle()
  expect(within(address).getByText("Postal code should look like H3Z 2Y7.")).toBeTruthy()
  await userEvent.type(postal, "  2y7")
  await userEvent.tab()
  await settle()
  expect(valueOf()).toMatchObject({ name: "Ada Lovelace", line2: "Unit 4", postalCode: "H3Z 2Y7" })
  expect(within(address).queryByText("Postal code should look like H3Z 2Y7.")).toBeNull()
}, 20_000)

test("a country's fields come in its order, and the country's combobox stays the same one", async () => {
  render(() => <Shipping />)
  const address = screen.getByRole("group", { name: "Delivery address" })
  const country = within(address).getByRole("combobox", { name: "Country or region" })
  await userEvent.clear(country)
  await userEvent.type(country, "Japan")
  await settle()
  expect(fieldsOf(address)).toEqual(["country", "name", "postalCode", "region", "line1", "line2"])
  expect(within(address).getByRole("combobox", { name: "Country or region" })).toBe(country)
  await userEvent.clear(country)
  await userEvent.type(country, "Germany")
  await settle()
  expect(fieldsOf(address)).toEqual(["country", "name", "line1", "line2", "postalCode", "city"])
  // Germany has no region list: its region field is gone.
  expect(within(address).queryByRole("combobox", { name: /State|Prefecture|Region/ })).toBeNull()
})

test("problems from a submit show under their fields, and focus goes to the first", async () => {
  render(() => <Shipping errors={checkAddress(emptyAddress("US"))} />)
  await settle()
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Full name" }))
  expect(screen.getByText("ZIP code is required.")).toBeTruthy()
})

test("a region from another country's list goes when the country changes; a ZIP code outside its state says so", async () => {
  render(() => <Shipping />)
  const address = screen.getByRole("group", { name: "Delivery address" })
  await userEvent.type(within(address).getByRole("combobox", { name: "State" }), "California")
  await settle()
  expect(valueOf().region).toBe("CA")
  await userEvent.type(within(address).getByRole("textbox", { name: "ZIP code" }), "10001")
  await userEvent.tab()
  await settle()
  expect(within(address).getByText("ZIP code 10001 is outside California.")).toBeTruthy()
  // Choosing another state clears that problem.
  await userEvent.clear(within(address).getByRole("combobox", { name: "State" }))
  await userEvent.type(within(address).getByRole("combobox", { name: "State" }), "New York")
  await settle()
  expect(valueOf().region).toBe("NY")
  expect(within(address).queryByText("ZIP code 10001 is outside California.")).toBeNull()
  const country = within(address).getByRole("combobox", { name: "Country or region" })
  await userEvent.clear(country)
  await userEvent.type(country, "Canada")
  await settle()
  expect(valueOf()).toMatchObject({ country: "CA", region: "" })
})

test("named, each field submits as name.field", async () => {
  render(() => <Shipping name="shipping" />)
  expect(screen.getByRole("textbox", { name: "City" }).getAttribute("name")).toBe("shipping.city")
})

test("an agent sees one component per address and fills it in one step; what's wrong shows and comes back", async () => {
  render(() => <Shipping />)
  const bridge = createSolidBridge()
  await settle()
  expect(bridge.find("City")).toBeUndefined()
  expect(bridge.entry("Delivery address").items?.map((item) => item.label)).toContain("ZIP code")
  const filled = await bridge.run("Delivery address", "fill", { country: "United Kingdom", name: "Ada Lovelace", address: "12 Hill St", "town or city": "London", postcode: "ec1y 8sy" })
  expect(filled.ok).toBe(false)
  expect(filled.error?.message).toContain('No field "postcode"')
  // The fields an agent sees follow the country.
  expect(bridge.entry("Delivery address").items?.map((item) => item.label)).toContain("Postal code")
  const done = await bridge.run("Delivery address", "fill", { "Postal code": "ec1y 8sy" })
  expect(done.ok, done.error?.message).toBe(true)
  expect(valueOf()).toMatchObject({ country: "GB", name: "Ada Lovelace", line1: "12 Hill St", city: "London", postalCode: "EC1Y 8SY" })
  const wrong = await bridge.run("Delivery address", "fill", { "Postal code": "12345" })
  expect(wrong.error?.message).toBe("Postal code should look like EC1Y 8SY.")
  await settle()
  // Under its field (UI SDK's live region says it too).
  expect(screen.getByText("Postal code should look like EC1Y 8SY.", { selector: "[data-slot='field-error']" })).toBeTruthy()
})

test("the country shows its flag, and each list's button is named for its field", async () => {
  render(() => <Shipping />)
  const address = screen.getByRole("group", { name: "Delivery address" })
  const flag = () => address.querySelector("[data-address-field='country'] .address-choice > .address-flag")?.textContent
  expect(flag()).toBe("🇺🇸")
  expect(within(address).getByRole("button", { name: "Show the list: Country or region" })).toBeTruthy()
  expect(within(address).getByRole("button", { name: "Show the list: State" })).toBeTruthy()
  const country = within(address).getByRole("combobox", { name: "Country or region" })
  await userEvent.clear(country)
  await userEvent.type(country, "Canada")
  await settle()
  expect(flag()).toBe("🇨🇦")
  expect(within(address).getByRole("button", { name: "Show the list: Province" })).toBeTruthy()
})

test("emptying the country keeps it: an address always has one", async () => {
  render(() => <Shipping />)
  const country = screen.getByRole("combobox", { name: "Country or region" }) as HTMLInputElement
  await userEvent.clear(country)
  await userEvent.tab()
  await settle()
  expect(valueOf().country).toBe("US")
  expect(country.value).toBe("United States")
})

test("uncontrolled, it starts from its default value and keeps what's typed", async () => {
  render(() => <AddressFields label="Billing address" section="billing" defaultValue={{ country: "GB", city: "London" }} />)
  const address = screen.getByRole("group", { name: "Billing address" })
  expect((within(address).getByRole("textbox", { name: "Town or city" }) as HTMLInputElement).value).toBe("London")
  expect(within(address).getByRole("textbox", { name: "Postal code" }).getAttribute("autocomplete")).toBe("billing postal-code")
  await userEvent.type(within(address).getByRole("textbox", { name: "Full name" }), "Ada")
  expect((within(address).getByRole("textbox", { name: "Full name" }) as HTMLInputElement).value).toBe("Ada")
})
