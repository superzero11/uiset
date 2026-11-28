import { createParts } from "@ui-sdk/solid/primitive"
import { createEffect, createMemo, createSignal, For, Show, untrack } from "solid-js"
import { addressFields, type AddressFieldsReason } from "../../registry/uiset/ui/address/address-fields"
import {
  addressCountries,
  addressLayout,
  addressMessages,
  checkAddress,
  emptyAddress,
  fillAddress,
  findCountry,
  findRegion,
  shownLabel,
  startCountry,
  tidyPostal,
  type AddressFieldName,
  type AddressMessages,
  type AddressPart,
  type AddressValue,
  type Region,
} from "../../registry/uiset/ui/address/address"
import { afterPress } from "../../registry/uiset/ui/shell/after-press"
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger } from "./combobox"
import { Field, FieldError, FieldLabel, Input } from "./field"
import { Icon } from "./shell/icons"
import { onlyFixes } from "../../registry/uiset/ui/shell/problems"
import "../../registry/uiset/ui/shell/shell.css"
import "../../registry/uiset/ui/address/address.css"

// The Address kit in Solid, as React's: the countries' formats, the checks and an agent's fill
// are the shared address/address.ts and address/formats.ts, and the part an agent sees is the
// shared address/address-fields.ts.

const parts = createParts(addressFields, { root: "div" })

type AddressFieldsDetails = { field: AddressFieldName | null; reason: AddressFieldsReason; source: "user" | "agent" }

type AddressFieldsProps = {
  /** The address's name, like "Delivery address": what agents and screen readers call it. */
  label?: string
  value?: AddressValue
  defaultValue?: Partial<AddressValue>
  onValueChange?: (value: AddressValue, details: AddressFieldsDetails) => void
  /** Which address autofill fills: `shipping` or `billing`. */
  section?: "shipping" | "billing"
  /** Only these countries, by code. */
  countries?: readonly string[]
  /** These countries first in the list, by code. */
  preferredCountries?: readonly string[]
  /** Region lists of your own, by country: `[key, name, postal code start?][]`. */
  regions?: Record<string, readonly Region[]>
  /** Problems from a submit (`checkAddress`), by field. Focus goes to the first. */
  errors?: Partial<Record<AddressFieldName, string>>
  /** Submits each field as `name.field` (`shipping.city`) in a form. */
  name?: string
  disabled?: boolean
  /** The language country names are in. The page's by default. */
  locale?: string
  messages?: Partial<AddressMessages>
  class?: string
}

const autofill: Record<AddressFieldName, string> = {
  country: "country-name",
  name: "name",
  line1: "address-line1",
  line2: "address-line2",
  district: "address-level3",
  city: "address-level2",
  region: "address-level1",
  postalCode: "postal-code",
}

type ChoiceItem = { value: string; label: string; flag?: string; keywords?: string[] }

/** A list to choose from by typing: the country, and a region where the country has a list. */
function Choice(props: {
  label: string
  value: string
  items: readonly ChoiceItem[]
  onChoose: (value: string) => void
  /** Text that names one item outright, as autofill types it. */
  find: (text: string) => string | undefined
  autoComplete: string
  required: boolean
  disabled?: boolean
  name?: string
  empty: string
  showList: string
}) {
  const chosen = () => props.items.find((item) => item.value === props.value)
  return (
    <Combobox
      value={props.value || null}
      // Emptying the text asks for no value; an address keeps its country (and a region from
      // its list), so the combobox is told no and shows the chosen one again.
      onValueChange={(next, details) => (next ? props.onChoose(String(next)) : details.cancel())}
      // Autofill and a whole name typed out choose the item at once.
      onQueryChange={(query, details) => {
        if (details.reason !== "input-change") return
        const found = props.find(query)
        if (found && found !== props.value) props.onChoose(found)
      }}
      itemToLabel={(item) => props.items.find((entry) => entry.value === item)?.label ?? String(item)}
      disabled={props.disabled}
      required={props.required}
      name={props.name}
    >
      <div class="address-choice">
        <Show when={chosen()?.flag}>
          {(flag) => (
            <span class="address-flag" aria-hidden="true">
              {flag()}
            </span>
          )}
        </Show>
        <ComboboxInput autocomplete={props.autoComplete} class="address-choice-input" />
        <ComboboxTrigger aria-label={`${props.showList}: ${props.label}`} class="address-choice-toggle">
          <Icon name="down" />
        </ComboboxTrigger>
      </div>
      <ComboboxContent class="address-choices">
        <ComboboxEmpty>{props.empty}</ComboboxEmpty>
        <ComboboxList>
          <For each={props.items} keyed={(item) => item.value}>
            {(item) => (
              <ComboboxItem value={item().value} label={item().label} keywords={item().keywords}>
                <Show when={item().flag}>
                  {(flag) => (
                    <span class="address-flag" aria-hidden="true">
                      {flag()}
                    </span>
                  )}
                </Show>
                <span class="address-choice-name">{item().label}</span>
              </ComboboxItem>
            )}
          </For>
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

/** An address whose fields follow its country: their order, names, required ones and postal code shape. */
function AddressFields(props: AddressFieldsProps) {
  const words = () => ({ ...addressMessages, ...props.messages })
  const section = () => props.section ?? "shipping"
  const errors = () => props.errors ?? {}
  const [own, setOwn] = createSignal<AddressValue>(() => ({ ...emptyAddress(startCountry(props.defaultValue?.country, props.locale)), ...props.defaultValue }))
  const current = () => props.value ?? own()
  // A field's own problem, found when focus leaves it: a postal code's shape, a region it's outside.
  const [found, setFound] = createSignal<Partial<Record<AddressFieldName, string>>>({})
  const layout = createMemo(() => addressLayout(current().country, { messages: words(), regions: props.regions }))
  const list = createMemo(() => addressCountries({ locale: props.locale, only: props.countries, preferred: props.preferredCountries }))
  const countryItems = createMemo(() => list().map((country) => ({ value: country.code, label: country.name, flag: country.flag, keywords: [country.code] })))
  const regionItems = createMemo(() => layout().regions?.map(([key, regionName]) => ({ value: key, label: regionName, keywords: [key] })) ?? null)
  let root: HTMLDivElement | undefined
  // Writes land at the next flush: what was last reported, for the edits that follow at once
  // (autofill fills every field in one go). A value set from outside replaces it.
  let latest = untrack(current)
  createEffect(current, (value) => {
    latest = value
  })

  const report = (next: AddressValue, field: AddressFieldName | null, source: "user" | "agent") => {
    latest = next
    if (props.value === undefined) setOwn(next)
    props.onValueChange?.(next, { field, reason: source === "agent" ? "fill" : "input", source })
  }
  const dropFound = (field: AddressFieldName) => setFound(({ [field]: _, ...rest }) => rest)
  const edit = (field: AddressFieldName, text: string) => {
    if (found()[field]) dropFound(field)
    report({ ...latest, [field]: text }, field, "user")
  }
  const chooseCountry = (code: string) => {
    if (code === latest.country) return
    const next = addressLayout(code, { messages: words(), regions: props.regions })
    // A region from another country's list isn't one here.
    const region = next.regions && !next.regions.some(([key]) => key === latest.region) ? "" : latest.region
    setFound({})
    report({ ...latest, country: code, region }, "country", "user")
  }
  const chooseRegion = (key: string) => {
    if (key === latest.region) return
    if (found().region || found().postalCode) setFound({})
    report({ ...latest, region: key }, "region", "user")
  }
  const blur = (field: AddressFieldName) => {
    const text = latest[field]
    const shape = layout()
    if (field === "postalCode" && text && tidyPostal(text, shape) !== text) report({ ...latest, postalCode: tidyPostal(text, shape) }, field, "user")
    afterPress(() => {
      const problem = latest[field].trim() ? checkAddress(latest, { messages: words(), regions: props.regions, locale: props.locale })[field] : undefined
      setFound(({ [field]: _, ...rest }) => (problem ? { ...rest, [field]: problem } : rest))
    })
  }

  // An agent's fill: the same rules, and the reasons back when refused.
  const request = (entries: Record<string, unknown>) => {
    const options = { messages: words(), regions: props.regions, locale: props.locale }
    const result = fillAddress(latest, entries, { ...options, countries: props.countries })
    if (result.filled.length) report(result.value, null, "agent")
    // What's filled but wrong shows under its field, as a person's would; what's missing waits for a submit.
    const wrong = Object.fromEntries(Object.entries(checkAddress(result.value, options)).filter(([field]) => result.value[field as AddressFieldName].trim()))
    setFound(wrong)
    const problems = [...result.problems, ...Object.values(wrong)]
    if (problems.length) throw new Error(problems.join(" "))
    return result.filled
  }

  // New problems from a submit: focus goes to the first, in the order the fields show. A fix
  // that only drops its own problem leaves focus where it is.
  let shown: object = {}
  createEffect(
    () => {
      const problems = errors()
      return { problems, first: untrack(() => layout().fields.find((field) => problems[field])) }
    },
    ({ problems, first }) => {
      const before = shown
      shown = problems
      if (!first || onlyFixes(before, problems)) return
      root?.querySelector<HTMLElement>(`[data-address-field="${first}"] input`)?.focus()
    },
  )

  // A field's own problem, found as focus left it, is newer than a submit's.
  const problemOf = (field: AddressFieldName) => found()[field] ?? errors()[field]

  // Each part is keyed by its field, so its name never changes.
  function Part(part: { name: AddressFieldName }) {
    const field = untrack(() => part.name)
    const problem = () => problemOf(field)
    const shown = () => shownLabel(layout(), field, words())
    const required = () => layout().required.has(field)
    const token = () => `${section()} ${autofill[field]}`
    const submitted = () => (props.name ? `${props.name}.${field}` : undefined)
    const postal = () => layout().postal.example
    return (
      <div class="address-field" data-address-field={field}>
        <Field invalid={problem() ? true : undefined} disabled={props.disabled}>
          <FieldLabel>{shown()}</FieldLabel>
          <Show
            when={field === "country"}
            fallback={
              <Show
                when={field === "region" && regionItems()}
                fallback={
                  <Input
                    value={current()[field]}
                    autocomplete={token()}
                    required={required()}
                    name={submitted()}
                    inputmode={field === "postalCode" && postal() && /^[\d]+$/.test(postal()!) ? "numeric" : undefined}
                    placeholder={field === "postalCode" ? postal() : undefined}
                    onValueChange={(text) => edit(field, text)}
                    onBlur={() => blur(field)}
                  />
                }
              >
                {(items) => (
                  <Choice
                    label={shown()}
                    value={current().region}
                    items={items()}
                    onChoose={chooseRegion}
                    find={(text) => findRegion(text, layout().regions!)}
                    autoComplete={token()}
                    required={required()}
                    disabled={props.disabled}
                    name={submitted()}
                    empty={words().noRegions}
                    showList={words().showList}
                  />
                )}
              </Show>
            }
          >
            <Choice
              label={shown()}
              value={current().country}
              items={countryItems()}
              onChoose={chooseCountry}
              find={(text) => findCountry(text, { locale: props.locale, only: props.countries })}
              autoComplete={token()}
              required
              disabled={props.disabled}
              name={submitted()}
              empty={words().noCountries}
              showList={words().showList}
            />
          </Show>
          <Show when={problem()}>{(text) => <FieldError match>{text()}</FieldError>}</Show>
        </Field>
      </div>
    )
  }

  return (
    <parts.Root
      ref={(el: HTMLDivElement) => {
        root = el
      }}
      aria-label={props.label ?? words().label}
      value={current()}
      request={request}
      fields={() => layout().fields.map((part) => ({ value: part, label: layout().labels[part] }))}
      disabled={props.disabled}
      class={["address-fields", props.class]}
    >
      <div class="address-fields-body" data-agent-hidden="">
        <Part name="country" />
        <Part name="name" />
        <For each={layout().rows} keyed={(row) => row.join("-")}>
          {(row) => (
            <Show
              when={row().length > 1}
              fallback={<Part name={row()[0] as AddressPart} />}
            >
              <div class="address-row" data-fields={row().length}>
                <For each={row()} keyed={(part) => part}>
                  {(part) => <Part name={part()} />}
                </For>
              </div>
            </Show>
          )}
        </For>
      </div>
    </parts.Root>
  )
}

export { AddressFields }
export { addressCountries, addressLayout, addressLines, addressMessages, checkAddress, countryName, emptyAddress, fillAddress, findCountry, startCountry } from "../../registry/uiset/ui/address/address"
export { addressFormats, addressRegions } from "../../registry/uiset/ui/address/formats"
export type { AddressCountry, AddressFieldName, AddressLayout, AddressMessages, AddressValue, Region } from "../../registry/uiset/ui/address/address"
export type { AddressFieldsDetails, AddressFieldsProps, AddressFieldsReason }
