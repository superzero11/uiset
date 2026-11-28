import { Dynamic, type JSX } from "@solidjs/web"
import { createEffect, createSignal, For, Show } from "solid-js"
import { sampleApplyCode, sampleDelivery, sampleLines, samplePlaceOrder, sampleTax, type DeliveryOption } from "../../../registry/uiset/ui/templates/checkout-sample"
import { AddressFields, checkAddress, countryName, emptyAddress, startCountry, type AddressFieldName, type AddressFieldsDetails, type AddressValue } from "../address"
import { Alert } from "../alert"
import { Checkbox } from "../checkbox"
import { Field, FieldDescription, FieldError, FieldLabel, Input } from "../field"
import { checkPayment, emptyPayment, OrderSummary, orderTotals, PayButton, PaymentFields, paymentMethodWords, type OrderDiscount, type OrderLine, type PaymentFieldName, type PaymentValue } from "../payments"
import { PhoneInput } from "../phone-input"
import { RadioCard, RadioGroup } from "../radio"
import "../../../registry/uiset/ui/templates/templates.css"

// The checkout template in Solid, as React's (registry/uiset/ui/templates/checkout.tsx): the
// same sample shop (checkout-sample.ts), on the payments and address kits.

type CheckoutOrder = {
  email: string
  /** E.164, or "" for none. */
  phone: string
  delivery: AddressValue
  deliveryOption: DeliveryOption
  payment: PaymentValue
  /** The billing address, or null when it's the delivery address. */
  billing: AddressValue | null
  lines: OrderLine[]
  discount: OrderDiscount | null
  total: number
}

type CheckoutTemplateProps = {
  lines?: OrderLine[]
  deliveryOptions?: DeliveryOption[]
  currency?: string
  locale?: string
  /** The country an address starts in. The page language's region by default. */
  country?: string
  /** Only these countries, by code: where you deliver. */
  countries?: readonly string[]
  /** Applies a discount code: the discount, or why it's refused. */
  onApplyCode?: (code: string) => OrderDiscount | string | Promise<OrderDiscount | string>
  /** The tax on the goods for an address, or null until it can be worked out. */
  tax?: (address: AddressValue, goods: number) => number | null
  /** Charges and places the order: nothing when it's placed, or a message to show (a declined card). */
  onPlaceOrder?: (order: CheckoutOrder) => Promise<string | void> | string | void
  heading?: JSX.Element
  /** The page's own element; pass "div" inside a page that already has a <main>. */
  contentElement?: "main" | "div"
}

const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Drops the problems of the fields that changed. */
function without<Name extends string>(errors: Partial<Record<Name, string>>, changed: (name: Name) => boolean) {
  const kept = Object.fromEntries(Object.entries(errors).filter(([name]) => !changed(name as Name))) as Partial<Record<Name, string>>
  return Object.keys(kept).length === Object.keys(errors).length ? errors : kept
}
/** An address's change drops its field's problem; a new country, or an agent's fill, drops them all (they were the old address's). */
const addressChanged = ({ field }: AddressFieldsDetails) => (name: AddressFieldName) => !field || field === "country" || name === field
const paymentPart = (value: PaymentValue, name: PaymentFieldName) => {
  const [group, key] = name.split(".") as ["card" | "bank", string]
  return (value[group] as Record<string, string>)[key]
}

function CheckoutTemplate(props: CheckoutTemplateProps) {
  const locale = () => props.locale ?? "en-US"
  const currency = () => props.currency ?? "USD"
  const options = () => props.deliveryOptions ?? sampleDelivery
  const [lines, setLines] = createSignal<OrderLine[]>(() => props.lines ?? sampleLines)
  const [discount, setDiscount] = createSignal<OrderDiscount | null>(null)
  const [email, setEmail] = createSignal("")
  const [phone, setPhone] = createSignal("")
  const [delivery, setDelivery] = createSignal<AddressValue>(() => emptyAddress(startCountry(props.country, locale())))
  const [option, setOption] = createSignal(() => options()[0]?.id ?? "")
  const [payment, setPayment] = createSignal<PaymentValue>(emptyPayment())
  const [sameBilling, setSameBilling] = createSignal(true)
  const [billing, setBilling] = createSignal<AddressValue>(() => emptyAddress(startCountry(props.country, locale())))
  const [emailError, setEmailError] = createSignal<string | null>(null)
  const [deliveryErrors, setDeliveryErrors] = createSignal<Partial<Record<AddressFieldName, string>>>({})
  const [paymentErrors, setPaymentErrors] = createSignal<Partial<Record<PaymentFieldName, string>>>({})
  const [billingErrors, setBillingErrors] = createSignal<Partial<Record<AddressFieldName, string>>>({})
  const [refused, setRefused] = createSignal<string | null>(null)
  const [placed, setPlaced] = createSignal<CheckoutOrder | null>(null)
  const [attempt, setAttempt] = createSignal(0)
  let form: HTMLFormElement | undefined
  let done: HTMLHeadingElement | undefined

  const money = () => new Intl.NumberFormat(locale(), { style: "currency", currency: currency() })
  const chosen = () => options().find((each) => each.id === option()) ?? options()[0]!
  const goods = () => orderTotals(lines(), { discount: discount() }).total
  const taxNow = () => (props.tax ?? sampleTax)(sameBilling() ? delivery() : billing(), goods())
  const total = () => orderTotals(lines(), { discount: discount(), shipping: chosen().price, tax: taxNow() }).total

  // After Pay, focus goes to the first problem on the page, in the order the fields show. Each
  // part focuses its own first in its own effect, so this waits for them.
  createEffect(attempt, (count) => {
    if (count) queueMicrotask(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  })
  createEffect(placed, (order) => {
    if (order) done?.focus()
  })

  const pay = async () => {
    setRefused(null)
    const address = { locale: locale() }
    const text = email().trim()
    const problems = {
      email: !text ? "Email is required." : emailShape.test(text) ? null : "Enter an email address, like name@example.com.",
      delivery: checkAddress(delivery(), address),
      payment: checkPayment(payment()),
      billing: sameBilling() ? {} : checkAddress(billing(), address),
    }
    setEmailError(problems.email)
    setDeliveryErrors(problems.delivery)
    setPaymentErrors(problems.payment)
    setBillingErrors(problems.billing)
    if (problems.email || [problems.delivery, problems.payment, problems.billing].some((each) => Object.keys(each).length)) {
      setAttempt((count) => count + 1)
      return
    }
    const order: CheckoutOrder = { email: text, phone: phone(), delivery: delivery(), deliveryOption: chosen(), payment: payment(), billing: sameBilling() ? null : billing(), lines: lines(), discount: discount(), total: total() }
    const result = await (props.onPlaceOrder ?? samplePlaceOrder)(order)
    if (typeof result === "string" && result) setRefused(result)
    else setPlaced(order)
  }

  return (
    <Dynamic component={props.contentElement ?? "main"} class="checkout">
      <Show
        when={placed()}
        fallback={
          <>
            <h1 class="checkout-title">{props.heading ?? "Checkout"}</h1>
            <div class="checkout-body">
              <form
                ref={(el: HTMLFormElement) => {
                  form = el
                }}
                class="checkout-form"
                aria-label="Checkout"
                novalidate
                onSubmit={(event) => {
                  event.preventDefault()
                  void pay()
                }}
              >
                <section class="checkout-section" aria-labelledby="checkout-contact">
                  <h2 id="checkout-contact" class="checkout-section-title">
                    Contact
                  </h2>
                  <Field invalid={emailError() ? true : undefined}>
                    <FieldLabel>Email</FieldLabel>
                    <Input
                      type="email"
                      autocomplete="email"
                      required
                      value={email()}
                      onValueChange={(next) => {
                        setEmail(next)
                        setEmailError(null)
                      }}
                    />
                    <FieldDescription>For the receipt and delivery updates.</FieldDescription>
                    <Show when={emailError()}>{(text) => <FieldError match>{text()}</FieldError>}</Show>
                  </Field>
                  <PhoneInput label="Phone (optional)" description="For delivery questions only." value={phone()} onValueChange={setPhone} defaultCountry={delivery().country} locale={locale()} />
                </section>

                <section class="checkout-section" aria-labelledby="checkout-delivery">
                  <h2 id="checkout-delivery" class="checkout-section-title">
                    Delivery address
                  </h2>
                  <AddressFields
                    label="Delivery address"
                    section="shipping"
                    value={delivery()}
                    onValueChange={(next, details) => {
                      setDelivery(next)
                      setDeliveryErrors((errors) => without(errors, addressChanged(details)))
                    }}
                    countries={props.countries}
                    errors={deliveryErrors()}
                    locale={locale()}
                  />
                </section>

                <section class="checkout-section" aria-labelledby="checkout-shipping">
                  <h2 id="checkout-shipping" class="checkout-section-title">
                    Delivery
                  </h2>
                  <Field class="checkout-options-field">
                    <FieldLabel class="uiset-visually-hidden">Delivery option</FieldLabel>
                    <RadioGroup class="uiset-radio-cards checkout-options" value={option()} onValueChange={(next) => next && setOption(String(next))}>
                      <For each={options()} keyed={(each) => each.id}>
                        {(each) => <RadioCard value={each().id} label={each().label} description={each().description} aside={money().format(each().price)} />}
                      </For>
                    </RadioGroup>
                  </Field>
                </section>

                <section class="checkout-section" aria-labelledby="checkout-payment">
                  <h2 id="checkout-payment" class="checkout-section-title">
                    Payment
                  </h2>
                  <PaymentFields
                    value={payment()}
                    onValueChange={(next) => {
                      const was = payment()
                      setPaymentErrors((errors) => without(errors, (name) => paymentPart(next, name) !== paymentPart(was, name) || next.method !== was.method))
                      setPayment(next)
                    }}
                    errors={paymentErrors()}
                  />
                  <Field class="checkout-check">
                    <Checkbox checked={sameBilling()} onCheckedChange={(checked) => setSameBilling(checked === true)} />
                    <FieldLabel>Billing address is the same as delivery</FieldLabel>
                  </Field>
                  <Show when={!sameBilling()}>
                    <AddressFields
                      label="Billing address"
                      section="billing"
                      value={billing()}
                      onValueChange={(next, details) => {
                        setBilling(next)
                        setBillingErrors((errors) => without(errors, addressChanged(details)))
                      }}
                      countries={props.countries}
                      errors={billingErrors()}
                      locale={locale()}
                    />
                  </Show>
                </section>
              </form>

              <aside class="checkout-summary" aria-label="Your order">
                <OrderSummary
                  lines={lines()}
                  currency={currency()}
                  locale={locale()}
                  discount={discount()}
                  onApplyCode={async (code) => {
                    const result = await (props.onApplyCode ?? sampleApplyCode)(code)
                    if (typeof result !== "string") setDiscount(result)
                    return result
                  }}
                  onRemoveCode={() => setDiscount(null)}
                  shipping={chosen().price}
                  tax={taxNow()}
                  messages={{ taxLater: "Calculated from your address" }}
                  onQuantityChange={(id, quantity) => setLines((all) => all.map((line) => (line.id === id ? { ...line, quantity } : line)))}
                >
                  <Show when={refused()}>
                    {(text) => (
                      <Alert tone="danger" urgent>
                        {text()}
                      </Alert>
                    )}
                  </Show>
                  <PayButton amount={total()} currency={currency()} locale={locale()} method={paymentMethodWords(payment())} onPay={pay} />
                </OrderSummary>
              </aside>
            </div>
          </>
        }
      >
        {(order) => (
          <section class="checkout-done" aria-labelledby="checkout-done-title">
            <h1
              id="checkout-done-title"
              class="checkout-title"
              tabindex={-1}
              ref={(el: HTMLHeadingElement) => {
                done = el
              }}
            >
              Order placed
            </h1>
            <p>
              Thanks, {order().delivery.name.split(" ")[0]}. A receipt for {money().format(order().total)} is on its way to {order().email}.
            </p>
            <p>
              {order().deliveryOption.label} delivery, {order().deliveryOption.description}, to {order().delivery.line1}, {order().delivery.city || order().delivery.region}, {countryName(order().delivery.country, locale())}.
            </p>
          </section>
        )}
      </Show>
    </Dynamic>
  )
}

export { CheckoutTemplate }
export type { CheckoutOrder, CheckoutTemplateProps }
