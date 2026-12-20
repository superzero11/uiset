"use client"

import { Stepper as StepperRoot, StepperDescription, StepperIndicator, StepperItem, StepperList, StepperTitle, StepperTrigger } from "@ui-sdk/react/stepper"
import type { ComponentProps, ReactNode } from "react"
import { Icon } from "./shell/icons"
import "./shell/shell.css"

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
} from "@ui-sdk/react/stepper"

type Step = { value: string; label: string; description?: string; disabled?: boolean; completed?: boolean }

type RootProps = ComponentProps<typeof StepperRoot>
type ChangeDetails = Parameters<NonNullable<RootProps["onValueChange"]>>[1]

type StepperProps = Omit<RootProps, "children" | "onValueChange"> & {
  children?: ReactNode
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
function Stepper({ steps, label = "Progress", children, onValueChange, ...props }: StepperProps) {
  return (
    <StepperRoot aria-label={label} {...props} onValueChange={(value, details) => value !== null && onValueChange?.(value, details)}>
      {steps && (
        <StepperList>
          {steps.map((step, index) => (
            <StepperItem key={step.value} value={step.value} disabled={step.disabled} completed={step.completed}>
              <StepperTrigger>
                <StepperIndicator>
                  <span className="stepper-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <Icon name="check" />
                </StepperIndicator>
              </StepperTrigger>
              <StepperTitle>
                {(state) => (
                  <>
                    {step.label}
                    {state.status === "complete" && (
                      <>
                        {" "}
                        <span className="uiset-visually-hidden">(done)</span>
                      </>
                    )}
                  </>
                )}
              </StepperTitle>
              {step.description && <StepperDescription>{step.description}</StepperDescription>}
            </StepperItem>
          ))}
        </StepperList>
      )}
      {children}
    </StepperRoot>
  )
}

export { Stepper }
export type { Step as StepperStep, StepperProps }
