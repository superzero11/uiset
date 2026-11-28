import type { ComponentProps } from "@solidjs/web"
import { Toggle, ToggleGroup } from "@ui-sdk/solid/toggle"
import { For, omit } from "solid-js"
import "../../registry/uiset/ui/studio/instruments.css"

// The Studio kit's step sequencer in Solid, as React's: a UI SDK ToggleGroup of steps, the
// playing one and each bar's first marked.

type StepSequencerProps = Omit<ComponentProps<typeof ToggleGroup>, "children" | "multiple"> & {
  label: string
  steps?: number
  current?: number | null
  stepLabel?: (step: number) => string
}

function StepSequencer(props: StepSequencerProps) {
  const steps = () => props.steps ?? 16
  const stepLabel = (step: number) => (props.stepLabel ?? ((n: number) => `Step ${n}`))(step)
  const rest = omit(props, "label", "steps", "current", "stepLabel", "class", "style")
  return (
    <ToggleGroup
      multiple
      aria-label={props.label}
      class={["step-sequencer", props.class].filter(Boolean).join(" ")}
      style={{ "--steps": String(steps()) }}
      {...(rest as object)}
    >
      <For each={Array.from({ length: steps() }, (_, index) => index)}>
        {(index) => (
          <Toggle
            value={String(index + 1)}
            aria-label={stepLabel(index + 1)}
            data-current={props.current === index ? "" : undefined}
            data-downbeat={index % 4 === 0 ? "" : undefined}
          />
        )}
      </For>
    </ToggleGroup>
  )
}

export { StepSequencer }
export type { StepSequencerProps }
