import type { ComponentProps, JSX } from "@solidjs/web"
import { Stepper as StepperRoot, StepperDescription, StepperIndicator, StepperItem, StepperList, StepperTitle, StepperTrigger } from "@ui-sdk/solid/stepper"
import { For, Show, omit } from "solid-js"
import { Icon } from "./shell/icons"
import "../../registry/uiset/ui/shell/shell.css"

export {
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPanel,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
  createStepperController,
} from "@ui-sdk/solid/stepper"

type Step = { value: string; label: string; description?: string; disabled?: boolean; completed?: boolean }

type RootProps = ComponentProps<typeof StepperRoot>
type ChangeDetails = Parameters<NonNullable<RootProps["onValueChange"]>>[1]

type StepperProps = Omit<RootProps, "children" | "onValueChange"> & {
  children?: JSX.Element
  /** Runs when a step asks to be current: `details.cancel()` keeps the one there. */
  onValueChange?: (value: string, details: ChangeDetails) => void
  /** The steps, drawn as a list of numbered marks. Leave it out to compose the parts yourself. */
  steps?: Step[]
  /** The stepper's name, unless `aria-label` gives one. */
  label?: string
}

// UI SDK's Stepper. With `steps`, it draws the list itself: each step's mark shows its number,
// or a check once done, and a done step's name says so. The number is hidden from assistive
// tech: the title names the step, and an agent lists the steps by their titles, not 1, 2, 3.
function Stepper(props: StepperProps) {
  const rest = omit(props, "steps", "label", "children", "onValueChange")
  return (
    <StepperRoot aria-label={props.label ?? "Progress"} {...rest} onValueChange={(value, details) => value !== null && props.onValueChange?.(value, details)}>
      <Show when={props.steps}>
        {(steps) => (
          <StepperList>
            <For each={steps()}>
              {(step, index) => (
                <StepperItem value={step.value} disabled={step.disabled} completed={step.completed}>
                  <StepperTrigger>
                    <StepperIndicator>
                      <span class="stepper-number" aria-hidden="true">
                        {index() + 1}
                      </span>
                      <Icon name="check" />
                    </StepperIndicator>
                  </StepperTrigger>
                  <StepperTitle>
                    {(state) => (
                      <>
                        {step.label}
                        <Show when={state.status === "complete"}>
                          {" "}
                          <span class="uiset-visually-hidden">(done)</span>
                        </Show>
                      </>
                    )}
                  </StepperTitle>
                  <Show when={step.description}>{(description) => <StepperDescription>{description()}</StepperDescription>}</Show>
                </StepperItem>
              )}
            </For>
          </StepperList>
        )}
      </Show>
      {props.children}
    </StepperRoot>
  )
}

export { Stepper }
export type { Step as StepperStep, StepperProps }
