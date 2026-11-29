import { Dynamic, type JSX } from "@solidjs/web"
import { announce } from "@ui-sdk/core"
import { createEffect, createSignal, createUniqueId, For, Show } from "solid-js"
import { cardBrand, cardCode, cardExpiry, cardNumber, iban, maskMessages, type MaskMessages } from "../../registry/uiset/ui/input-mask/masks"
import { moneyFormat, orderTotals, paymentMessages, type OrderDiscount, type OrderLine, type PaymentMessages } from "../../registry/uiset/ui/payments/order"
import { Button } from "./button"
import { Field, FieldError, FieldLabel, Input } from "./field"
import { MaskedInput } from "./input-mask"
import { NumberInput, NumberInputControl, NumberInputDecrement, NumberInputGroup, NumberInputIncrement } from "./number-input"
import { RadioCard, RadioGroup } from "./radio"
import { Icon } from "./shell/icons"
import { onlyFixes } from "../../registry/uiset/ui/shell/problems"
import "../../registry/uiset/ui/shell/shell.css"
import "../../registry/uiset/ui/payments/payments.css"

// The Payments kit in Solid, as React's: the sums, the words and the masks are the shared
// payments/order.ts and input-mask/masks.ts.

/* ------------------------------------------------------------------ the order */

type OrderSummaryProps = {
  lines: readonly OrderLine[]
  /** ISO 4217, like "USD". */
  currency?: string
  locale?: string
  /** The discount applied, from your `onApplyCode`. */
  discount?: OrderDiscount | null
  /** Applies a code: the discount, or the reason it's refused ("That code has expired."). */
  onApplyCode?: (code: string) => OrderDiscount | string | Promise<OrderDiscount | string>
  onRemoveCode?: () => void
  /** Null while it isn't known yet. */
  shipping?: number | null
  tax?: number | null
  /** Quantities change with steppers when this is given. */
  onQuantityChange?: (id: string, quantity: number) => void
  /** The heading's level, or false to leave it to your page. */
  heading?: 2 | 3 | false
  messages?: Partial<PaymentMessages>
  /** Below the totals: a PayButton, terms, a note. */
  children?: JSX.Element
  class?: string
}

/** An order's lines, a discount code, and its sums in the shop's currency. */
function OrderSummary(props: OrderSummaryProps) {
  const words = () => ({ ...paymentMessages, ...props.messages })
  const money = () => moneyFormat(props.currency ?? "USD", props.locale)
  const discount = () => props.discount ?? null
  const shipping = () => props.shipping ?? null
  const tax = () => props.tax ?? null
  const totals = () => orderTotals(props.lines, { discount: discount(), shipping: shipping(), tax: tax(), decimals: money().decimals })
  const heading = () => (props.heading === undefined ? 2 : props.heading)
  const titleId = createUniqueId()
  const [code, setCode] = createSignal("")
  const [codeError, setCodeError] = createSignal<string | null>(null)
  const [applying, setApplying] = createSignal(false)

  const apply = async () => {
    const text = code().trim()
    if (!text || !props.onApplyCode || applying()) return
    setApplying(true)
    try {
      const result = await props.onApplyCode(text)
      if (typeof result === "string") {
        setCodeError(result)
        announce(result)
      } else {
        setCodeError(null)
        setCode("")
      }
    } finally {
      setApplying(false)
    }
  }

  return (
    <section class={["order-summary", props.class]} aria-labelledby={heading() ? titleId : undefined} aria-label={heading() ? undefined : words().summary}>
      <Show when={heading()}>
        {(level) => (
          <Dynamic component={`h${level()}`} id={titleId} class="order-summary-title">
            {words().summary}
          </Dynamic>
        )}
      </Show>
      <ul class="order-lines">
        <For each={props.lines} keyed={(line) => line.id}>
          {(line) => (
            <li class="order-line">
              <Show when={line().image}>{(image) => <img class="order-line-image" src={image()} alt="" width={48} height={48} />}</Show>
              <div class="order-line-text">
                <span class="order-line-name">{line().name}</span>
                <Show when={line().detail}>
                  <span class="order-line-detail">{line().detail}</span>
                </Show>
                <Show when={props.onQuantityChange} fallback={<span class="order-line-detail">{words().quantityShort(line().quantity)}</span>}>
                  {(change) => (
                    <NumberInput class="order-line-quantity" value={line().quantity} min={1} max={99} step={1} onValueChange={(next) => next && change()(line().id, next)}>
                      <NumberInputGroup>
                        <NumberInputDecrement aria-label={words().oneFewer(line().name)} />
                        <NumberInputControl aria-label={words().quantity(line().name)} />
                        <NumberInputIncrement aria-label={words().oneMore(line().name)} />
                      </NumberInputGroup>
                    </NumberInput>
                  )}
                </Show>
              </div>
              <span class="order-line-amount">{money().format(line().price * line().quantity)}</span>
            </li>
          )}
        </For>
      </ul>
      <Show when={props.onApplyCode}>
        <Show
          when={discount()}
          fallback={
            <Field invalid={codeError() ? true : undefined} class="order-code">
              <FieldLabel>{words().discountCode}</FieldLabel>
              <div class="order-code-row">
                <Input
                  value={code()}
                  autocomplete="off"
                  onValueChange={(next) => {
                    setCode(next)
                    if (codeError()) setCodeError(null)
                  }}
                  onKeyDown={(event: KeyboardEvent) => {
                    // Enter applies the code, without sending a form the summary sits in.
                    if (event.key === "Enter") {
                      event.preventDefault()
                      void apply()
                    }
                  }}
                />
                <Button variant="outline" onClick={() => void apply()} disabled={!code().trim() || applying()} aria-busy={applying() ? "true" : undefined}>
                  {words().apply}
                </Button>
              </div>
              <Show when={codeError()}>
                <FieldError match>{codeError()}</FieldError>
              </Show>
            </Field>
          }
        >
          {(applied) => (
            <p class="order-code-applied">
              <Icon name="check" />
              <span>{applied().code}</span>
              <Show when={props.onRemoveCode}>
                {(remove) => (
                  <Button variant="ghost" aria-label={words().removeCode(applied().code)} onClick={() => remove()()}>
                    <Icon name="close" />
                  </Button>
                )}
              </Show>
            </p>
          )}
        </Show>
      </Show>
      <dl class="order-totals">
        <div>
          <dt>{words().subtotal}</dt>
          <dd>{money().format(totals().subtotal)}</dd>
        </div>
        <Show when={discount() && totals().discount > 0}>
          <div class="order-totals-discount">
            <dt>{words().discount(discount()!.code)}</dt>
            <dd>−{money().format(totals().discount)}</dd>
          </div>
        </Show>
        <div>
          <dt>{words().shipping}</dt>
          <dd>
            <Show when={shipping() !== null} fallback={<span class="order-later">{words().shippingLater}</span>}>
              {money().format(shipping()!)}
            </Show>
          </dd>
        </div>
        <div>
          <dt>{words().tax}</dt>
          <dd>
            <Show when={tax() !== null} fallback={<span class="order-later">{words().taxLater}</span>}>
              {money().format(tax()!)}
            </Show>
          </dd>
        </div>
        <div class="order-totals-total">
          <dt>{words().total}</dt>
          <dd>{money().format(totals().total)}</dd>
        </div>
      </dl>
      {props.children}
    </section>
  )
}

/* ------------------------------------------------------------------ paying */

type PaymentValue = {
  method: string
  card: { number: string; expiry: string; code: string; name: string }
  bank: { name: string; iban: string }
}

type PaymentFieldName = "card.number" | "card.expiry" | "card.code" | "card.name" | "bank.name" | "bank.iban"

type PaymentMethod = {
  id: string
  label: string
  description?: string
  aside?: JSX.Element
  /** What the method asks for. `card` and `bank` have their own fields. */
  panel?: JSX.Element
}

const emptyPayment = (method = "card"): PaymentValue => ({ method, card: { number: "", expiry: "", code: "", name: "" }, bank: { name: "", iban: "" } })

/** What's missing or wrong in a payment, field by field; empty when it can be sent. */
function checkPayment(
  value: PaymentValue,
  { messages = paymentMessages, masks = maskMessages, now }: { messages?: PaymentMessages; masks?: MaskMessages; now?: () => Date } = {},
): Partial<Record<PaymentFieldName, string>> {
  const problems: Partial<Record<PaymentFieldName, string>> = {}
  const need = (name: PaymentFieldName, text: string, label: string, check?: string | null) => {
    if (!text.trim()) problems[name] = messages.required(label)
    else if (check) problems[name] = check
  }
  if (value.method === "card") {
    const { number, expiry, code, name } = value.card
    need("card.number", number, messages.cardNumber, cardNumber().check(number, masks))
    need("card.expiry", expiry, messages.expiry, cardExpiry({ now }).check(cardExpiry().keep(expiry), masks))
    need("card.code", code, messages.code, cardCode({ brand: () => cardBrand(number) }).check(code, masks))
    need("card.name", name, messages.nameOnCard)
  } else if (value.method === "bank") {
    need("bank.name", value.bank.name, messages.accountHolder)
    need("bank.iban", value.bank.iban, messages.iban, iban().check(value.bank.iban, masks))
  }
  return problems
}

/** "the card ending 4242": what a payment pays with, for the Pay button's confirm. */
function paymentMethodWords(value: PaymentValue, messages: PaymentMessages = paymentMessages) {
  if (value.method === "card" && value.card.number.length >= 4) return messages.cardEnding(value.card.number.slice(-4))
  if (value.method === "bank" && value.bank.iban.length >= 4) return messages.bankEnding(value.bank.iban.slice(-4))
  return value.method === "card" ? messages.card.toLowerCase() : value.method
}

type PaymentFieldsProps = {
  value?: PaymentValue
  defaultValue?: PaymentValue
  onValueChange?: (value: PaymentValue) => void
  /** The ways to pay, in order. By default a card and a bank account. */
  methods?: readonly PaymentMethod[]
  /** Problems to show, from `checkPayment` on submit: focus goes to the first. */
  errors?: Partial<Record<PaymentFieldName, string>>
  messages?: Partial<PaymentMessages>
  maskMessages?: Partial<MaskMessages>
  disabled?: boolean
  class?: string
}

/** How to pay: the methods as cards to choose from, and what the chosen one asks for. */
function PaymentFields(props: PaymentFieldsProps) {
  const words = () => ({ ...paymentMessages, ...props.messages })
  const masks = () => ({ ...maskMessages, ...props.maskMessages })
  const errors = () => props.errors ?? {}
  const [own, setOwn] = createSignal<PaymentValue>(() => props.defaultValue ?? emptyPayment())
  const current = () => props.value ?? own()
  const list = (): readonly PaymentMethod[] =>
    props.methods ?? [
      { id: "card", label: words().card, description: words().cardAbout },
      { id: "bank", label: words().bank, description: words().bankAbout },
    ]
  let root: HTMLDivElement | undefined

  const change = (next: PaymentValue) => {
    if (props.value === undefined) setOwn(next)
    props.onValueChange?.(next)
  }
  const setCard = (key: keyof PaymentValue["card"], text: string) => change({ ...current(), card: { ...current().card, [key]: text } })
  const setBank = (key: keyof PaymentValue["bank"], text: string) => change({ ...current(), bank: { ...current().bank, [key]: text } })

  // New problems from a submit: focus goes to the first, in the order the fields show. A fix
  // that only drops its own problem leaves focus where it is.
  let shown: object = {}
  createEffect(
    () => errors(),
    (problems) => {
      const before = shown
      shown = problems
      const first = Object.keys(problems)[0]
      if (!first || onlyFixes(before, problems)) return
      root?.querySelector<HTMLElement>(`[data-payment-field="${first}"] input`)?.focus()
    },
  )

  const numberMask = cardNumber()
  const expiryMask = cardExpiry()
  const codeMask = cardCode({ brand: () => cardBrand(current().card.number) })
  const ibanMask = iban()
  const chosen = () => list().find((method) => method.id === current().method) ?? list()[0]

  return (
    <div
      ref={(el: HTMLDivElement) => {
        root = el
      }}
      class={["payment-fields", props.class]}
    >
      <Show when={list().length > 1}>
        <Field class="payment-methods-field">
          <FieldLabel>{words().method}</FieldLabel>
          <RadioGroup class="uiset-radio-cards payment-methods" value={current().method} disabled={props.disabled} onValueChange={(next) => next && change({ ...current(), method: String(next) })}>
            <For each={list()} keyed={(method) => method.id}>
              {(method) => <RadioCard value={method().id} label={method().label} description={method().description} aside={method().aside} />}
            </For>
          </RadioGroup>
        </Field>
      </Show>
      <Show when={chosen()?.id === "card" && !chosen()?.panel}>
        <div class="payment-panel">
          <div data-payment-field="card.number">
            <MaskedInput label={words().cardNumber} mask={numberMask} value={current().card.number} onValueChange={(next) => setCard("number", String(next ?? ""))} error={errors()["card.number"]} messages={masks()} required disabled={props.disabled} />
          </div>
          <div class="payment-row">
            <div data-payment-field="card.expiry">
              <MaskedInput label={words().expiry} mask={expiryMask} value={current().card.expiry} onValueChange={(next) => setCard("expiry", String(next ?? ""))} error={errors()["card.expiry"]} messages={masks()} required disabled={props.disabled} />
            </div>
            <div data-payment-field="card.code">
              <MaskedInput label={words().code} mask={codeMask} value={current().card.code} onValueChange={(next) => setCard("code", String(next ?? ""))} error={errors()["card.code"]} messages={masks()} required disabled={props.disabled} />
            </div>
          </div>
          <div data-payment-field="card.name">
            <Field invalid={errors()["card.name"] ? true : undefined} disabled={props.disabled}>
              <FieldLabel>{words().nameOnCard}</FieldLabel>
              <Input value={current().card.name} autocomplete="cc-name" required onValueChange={(next) => setCard("name", next)} />
              <Show when={errors()["card.name"]}>
                <FieldError match>{errors()["card.name"]}</FieldError>
              </Show>
            </Field>
          </div>
        </div>
      </Show>
      <Show when={chosen()?.id === "bank" && !chosen()?.panel}>
        <div class="payment-panel">
          <div data-payment-field="bank.name">
            <Field invalid={errors()["bank.name"] ? true : undefined} disabled={props.disabled}>
              <FieldLabel>{words().accountHolder}</FieldLabel>
              <Input value={current().bank.name} autocomplete="name" required onValueChange={(next) => setBank("name", next)} />
              <Show when={errors()["bank.name"]}>
                <FieldError match>{errors()["bank.name"]}</FieldError>
              </Show>
            </Field>
          </div>
          <div data-payment-field="bank.iban">
            <MaskedInput label={words().iban} mask={ibanMask} value={current().bank.iban} onValueChange={(next) => setBank("iban", String(next ?? ""))} error={errors()["bank.iban"]} messages={masks()} required disabled={props.disabled} />
          </div>
          <p class="payment-mandate">{words().mandate}</p>
        </div>
      </Show>
      <Show when={chosen()?.panel}>
        <div class="payment-panel">{chosen()!.panel}</div>
      </Show>
    </div>
  )
}

type PayButtonProps = {
  /** The total to pay. */
  amount: number
  currency?: string
  locale?: string
  /** What it pays with, for the person an agent asks: "the card ending 4242". */
  method?: string
  /** Pays. While it runs the button is busy; throw to stop. */
  onPay: () => void | Promise<void>
  disabled?: boolean
  messages?: Partial<PaymentMessages>
  class?: string
}

/** "Pay $1,234.50". An agent's press waits for a person, who's told what it pays and with what. */
function PayButton(props: PayButtonProps) {
  const words = () => ({ ...paymentMessages, ...props.messages })
  const total = () => moneyFormat(props.currency ?? "USD", props.locale).format(props.amount)
  const [busy, setBusy] = createSignal(false)
  return (
    <Button
      class={["pay-button", props.class]}
      data-agent-confirm={words().confirmPay(total(), props.method ?? words().method.toLowerCase())}
      aria-busy={busy() ? "true" : undefined}
      disabled={props.disabled || busy()}
      onClick={async () => {
        setBusy(true)
        try {
          await props.onPay()
        } finally {
          setBusy(false)
        }
      }}
    >
      {busy() ? words().paying : words().pay(total())}
    </Button>
  )
}

export { checkPayment, emptyPayment, OrderSummary, PayButton, PaymentFields, paymentMethodWords }
export { moneyFormat, orderTotals, paymentMessages } from "../../registry/uiset/ui/payments/order"
export type { OrderDiscount, OrderLine, OrderTotals, PaymentMessages } from "../../registry/uiset/ui/payments/order"
export type { OrderSummaryProps, PayButtonProps, PaymentFieldName, PaymentFieldsProps, PaymentMethod, PaymentValue }
