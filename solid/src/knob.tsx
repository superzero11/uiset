import { createParts, type PartProps } from "@ui-sdk/solid/primitive"
import { createUniqueId, omit, Show } from "solid-js"
import { knob, type KnobOptions } from "../../registry/uiset/ui/studio/knob"
import "../../registry/uiset/ui/studio/knob.css"

// The Studio kit's knob in Solid, as React's: the shared primitive (studio/knob.ts) with its
// label above and its value under it.

const parts = createParts(knob, { root: "div", indicator: "span", value: "span" })

type KnobProps = KnobOptions &
  Omit<PartProps<"div">, "children"> & {
    label: string
    hideLabel?: boolean
    hideValue?: boolean
  }

function Knob(props: KnobProps) {
  const labelId = createUniqueId()
  const rest = omit(props, "label", "hideLabel", "hideValue", "class")
  return (
    <div class={["knob-field", props.class].filter(Boolean).join(" ")}>
      <span id={labelId} class="knob-label" hidden={props.hideLabel}>
        {props.label}
      </span>
      <parts.Root aria-labelledby={props.hideLabel ? undefined : labelId} aria-label={props.hideLabel ? props.label : undefined} {...(rest as object)}>
        <parts.Indicator />
        <Show when={!props.hideValue}>
          <parts.Value>{(state: { text: string }) => state.text}</parts.Value>
        </Show>
      </parts.Root>
    </div>
  )
}

const KnobRoot = parts.Root
const KnobIndicator = parts.Indicator
const KnobValue = parts.Value

export { Knob, KnobIndicator, KnobRoot, KnobValue }
export type { KnobProps }
