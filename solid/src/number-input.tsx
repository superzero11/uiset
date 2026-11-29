import type { ComponentProps } from "@solidjs/web"
import {
  NumberInput as NumberInputRoot,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/solid/number-input"

function NumberInput(props: ComponentProps<typeof NumberInputRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <NumberInputRoot {...props} />
  return (
    <NumberInputRoot {...props}>
      <NumberInputGroup>
        <NumberInputDecrement aria-label="Decrease" />
        <NumberInputControl />
        <NumberInputIncrement aria-label="Increase" />
      </NumberInputGroup>
    </NumberInputRoot>
  )
}

export { NumberInput, NumberInputControl, NumberInputDecrement, NumberInputGroup, NumberInputIncrement }
export { NumberInputScrubArea, NumberInputScrubAreaCursor, createNumberInputController } from "@ui-sdk/solid/number-input"
