import { render, screen, within } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import { createSignal } from "solid-js"
import { expect, test, vi } from "vitest"
import {
  checkPayment,
  emptyPayment,
  OrderSummary,
  PayButton,
  PaymentFields,
  paymentMethodWords,
  type OrderDiscount,
  type OrderLine,
  type PaymentFieldName,
  type PaymentValue,
} from "@/solid/src/payments"
import { createSolidBridge, settle } from "./solid-bridge"

// The Payments kit's parts in Solid (solid/src/payments.tsx), with React's assertions
// (tests/unit/payments.test.tsx). The sums are the shared payments/order.ts, tested there.

const lines: OrderLine[] = [
  { id: "mug", name: "Stoneware mug", detail: "Sand, 350 ml", quantity: 2, price: 18.5 },
  { id: "kettle", name: "Pour-over kettle", detail: "Matte black", quantity: 1, price: 64.99 },
]

function Summary() {
  const [items, setItems] = createSignal(lines)
  const [discount, setDiscount] = createSignal<OrderDiscount | null>(null)
  return (
    <OrderSummary
      lines={items()}
      discount={discount()}
      shipping={4.5}
      onQuantityChange={(id, quantity) => setItems((all) => all.map((line) => (line.id === id ? { ...line, quantity } : line)))}
      onApplyCode={(code) => (code.toUpperCase() === "WELCOME" ? (setDiscount({ code: "WELCOME", amount: 10 }), { code: "WELCOME", amount: 10 }) : "That code isn't one we know.")}
      onRemoveCode={() => setDiscount(null)}
    />
  )
}

test("the summary lists each line, takes a discount code or says why not, and adds it all up", async () => {
  render(() => <Summary />)
  const summary = screen.getByRole("region", { name: "Order summary" })
  expect(within(summary).getByRole("heading", { level: 2, name: "Order summary" })).toBeTruthy()
  expect(within(summary).getAllByRole("listitem").map((item) => item.textContent)).toEqual([expect.stringContaining("Stoneware mug"), expect.stringContaining("Pour-over kettle")])
  expect(within(summary).getByText("$37.00")).toBeTruthy()
  const total = () => summary.querySelector(".order-totals-total dd")!.textContent
  expect(total()).toBe("$106.49")
  expect(within(summary).getByText("Calculated at the next step")).toBeTruthy()
  expect((within(summary).getByRole("button", { name: "Apply" }) as HTMLButtonElement).disabled).toBe(true)
  await userEvent.type(within(summary).getByRole("textbox", { name: "Discount code" }), "SPRING{Enter}")
  expect(await within(summary).findByText("That code isn't one we know.")).toBeTruthy()
  await userEvent.clear(within(summary).getByRole("textbox", { name: "Discount code" }))
  // Typing again clears the refusal.
  expect(within(summary).queryByText("That code isn't one we know.")).toBeNull()
  await userEvent.type(within(summary).getByRole("textbox", { name: "Discount code" }), "welcome")
  await userEvent.click(within(summary).getByRole("button", { name: "Apply" }))
  expect(await within(summary).findByText("Discount (WELCOME)")).toBeTruthy()
  // The applied code shows where the field was, with its remove button.
  expect(summary.querySelector(".order-code-applied")?.textContent).toBe("WELCOME")
  expect(total()).toBe("$96.49")
  await userEvent.click(within(summary).getByRole("button", { name: "Remove the code WELCOME" }))
  await settle()
  expect(total()).toBe("$106.49")
  await userEvent.click(within(summary).getAllByRole("button", { name: /^One more / })[0]!)
  await settle()
  expect(total()).toBe("$124.99")
  expect((within(summary).getByLabelText("Quantity of Stoneware mug") as HTMLInputElement).value).toBe("3")
})

test("without steppers a line says its quantity, and a summary without a heading is named", async () => {
  render(() => <OrderSummary lines={lines} heading={false} tax={2} />)
  const summary = screen.getByRole("region", { name: "Order summary" })
  expect(within(summary).queryByRole("heading")).toBeNull()
  expect(within(summary).queryByLabelText(/Quantity of/)).toBeNull()
  expect(within(summary).getAllByText("Qty 1")).toHaveLength(1)
  expect(within(summary).queryByRole("textbox", { name: "Discount code" })).toBeNull()
  expect(within(summary).getByText("$2.00")).toBeTruthy()
})

function Pay(props: { errors?: Partial<Record<PaymentFieldName, string>> }) {
  const [value, setValue] = createSignal<PaymentValue>(emptyPayment())
  return (
    <>
      <PaymentFields value={value()} onValueChange={setValue} errors={props.errors} />
      <output data-testid="value">{JSON.stringify(value())}</output>
    </>
  )
}
const valueOf = () => JSON.parse(screen.getByTestId("value").textContent!) as PaymentValue

test("a card's fields fill the payment; the code follows the card's brand", async () => {
  render(() => <Pay />)
  await userEvent.type(screen.getByRole("textbox", { name: "Card number" }), "378282246310005")
  await userEvent.type(screen.getByRole("textbox", { name: "Expiry" }), "1230")
  await userEvent.type(screen.getByRole("textbox", { name: "Security code" }), "1234")
  await userEvent.type(screen.getByRole("textbox", { name: "Name on the card" }), "Ada Lovelace")
  await settle()
  const value = valueOf()
  expect(value.card).toEqual({ number: "378282246310005", expiry: "12/30", code: "1234", name: "Ada Lovelace" })
  expect(checkPayment(value)).toEqual({})
  expect(checkPayment({ ...value, card: { ...value.card, code: "123" } })).toEqual({ "card.code": "The security code is 4 digits." })
  expect(paymentMethodWords(value)).toBe("the card ending 0005")
})

test("the security code's own check follows the card's brand, as it's left", async () => {
  render(() => <Pay />)
  const code = () => screen.getByRole("textbox", { name: "Security code" })
  await userEvent.type(screen.getByRole("textbox", { name: "Card number" }), "378282246310005")
  await userEvent.type(code(), "1234")
  await userEvent.tab()
  expect(screen.queryByText(/The security code is/)).toBeNull()
  await userEvent.clear(screen.getByRole("textbox", { name: "Card number" }))
  await userEvent.type(screen.getByRole("textbox", { name: "Card number" }), "4242424242424242")
  await userEvent.click(code())
  await userEvent.tab()
  expect(await screen.findByText("The security code is 3 digits.")).toBeTruthy()
})

test("checking a payment says what's missing, and focus goes to the first problem", async () => {
  const problems = checkPayment(emptyPayment())
  expect(problems).toEqual({
    "card.number": "Card number is required.",
    "card.expiry": "Expiry is required.",
    "card.code": "Security code is required.",
    "card.name": "Name on the card is required.",
  })
  render(() => <Pay errors={problems} />)
  await settle()
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Card number" }))
  expect(screen.getByText("Card number is required.")).toBeTruthy()
  expect(screen.getByText("Name on the card is required.")).toBeTruthy()
})

test("a bank account asks for the holder and an IBAN, with the mandate's words", async () => {
  render(() => <Pay />)
  await userEvent.click(screen.getByRole("radio", { name: /Bank account/ }))
  await settle()
  expect(screen.getByText(/you let us debit this account/)).toBeTruthy()
  expect(screen.queryByRole("textbox", { name: "Card number" })).toBeNull()
  await userEvent.type(screen.getByRole("textbox", { name: "IBAN" }), "DE89370400440532013000")
  await settle()
  const value = valueOf()
  expect(value.method).toBe("bank")
  expect(checkPayment(value)).toEqual({ "bank.name": "Account holder is required." })
  expect(paymentMethodWords(value)).toBe("the account ending 3000")
})

test("a method with its own panel shows it instead of the card's fields", async () => {
  render(() => <PaymentFields defaultValue={emptyPayment("wallet")} methods={[{ id: "card", label: "Card" }, { id: "wallet", label: "Wallet", panel: <p>Pay with your wallet.</p> }]} />)
  expect(screen.getByText("Pay with your wallet.")).toBeTruthy()
  expect(screen.queryByRole("textbox", { name: "Card number" })).toBeNull()
})

test("Pay says the amount, is busy while it pays, and an agent's press waits for a person", async () => {
  const onPay = vi.fn(() => new Promise<void>((resolve) => setTimeout(resolve, 30)))
  render(() => <PayButton amount={106.49} method="the card ending 4242" onPay={onPay} />)
  const pay = screen.getByRole("button", { name: "Pay $106.49" })
  expect(pay.getAttribute("data-agent-confirm")).toBe("Pays $106.49 with the card ending 4242")
  const bridge = createSolidBridge()
  await settle()
  expect((await bridge.pressUnattended("Pay $106.49")).ok).toBe(false)
  expect(onPay).not.toHaveBeenCalled()
  await userEvent.click(pay)
  expect(screen.getByRole("button", { name: "Paying…" })).toBeTruthy()
  await settle(60)
  expect(onPay).toHaveBeenCalledTimes(1)
  expect(screen.getByRole("button", { name: "Pay $106.49" })).toBeTruthy()
})
