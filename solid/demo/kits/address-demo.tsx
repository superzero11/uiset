import { createSignal } from "solid-js"
import { AddressFields, checkAddress, countryName, emptyAddress, type AddressFieldName, type AddressValue } from "../../src/address"
import { Button } from "../../src/button"
import { toast } from "../../src/toast"

// The Address kit's demo in Solid: React's (src/site/address-demo.tsx), part for part.

/** An address whose fields follow its country, checked on Save. */
function AddressDemo() {
  const [value, setValue] = createSignal<AddressValue>(emptyAddress("US"))
  const [errors, setErrors] = createSignal<Partial<Record<AddressFieldName, string>>>({})
  return (
    <form
      class="address-demo"
      novalidate
      onSubmit={(event) => {
        event.preventDefault()
        const problems = checkAddress(value())
        setErrors(problems)
        if (!Object.keys(problems).length) toast(`Address saved, in ${countryName(value().country)}.`)
      }}
    >
      <AddressFields
        label="Delivery address"
        value={value()}
        onValueChange={(next, { field }) => {
          setValue(next)
          // A field the person changes drops its problem. A new country, or an agent's fill,
          // drops them all: they were checked against the address as it was.
          const now = errors()
          const all = !field || field === "country"
          if (all ? Object.keys(now).length : now[field]) setErrors(all ? {} : ({ [field]: _, ...rest }) => rest)
        }}
        preferredCountries={["US", "CA", "GB"]}
        errors={errors()}
      />
      <Button type="submit" class="address-demo-save">
        Save address
      </Button>
    </form>
  )
}

export { AddressDemo }
