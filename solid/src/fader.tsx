import { omit } from "solid-js"
import { Slider, type SliderProps } from "./slider"
import "../../registry/uiset/ui/studio/instruments.css"

// The Studio kit's fader in Solid, as React's: a vertical UI SDK Slider with its name under it.

type FaderProps = Omit<SliderProps, "orientation" | "aria-label"> & { label: string }

function Fader(props: FaderProps) {
  const rest = omit(props, "label", "class", "showValue")
  return (
    <div class={["fader-field", props.class].filter(Boolean).join(" ")}>
      <Slider orientation="vertical" aria-label={props.label} showValue={props.showValue ?? true} {...(rest as SliderProps)} />
      <span class="fader-label" aria-hidden="true">
        {props.label}
      </span>
    </div>
  )
}

export { Fader }
export type { FaderProps }
