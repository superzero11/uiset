<!-- From UI SDK's docs (@ui-sdk/react 0.1.0-beta.26, Apache-2.0). Written by scripts/docs.mjs; don't edit. -->

## API Reference

### Stepper

- `value?` (`T | null`): The current step's value. Pass it to control the stepper. `null` makes the first step current.
- `defaultValue?` (`T | null`): The step current at first, when uncontrolled. Defaults to the first step, which never calls `onValueChange`.
- `onValueChange?` (`((value: T | null, details: ChangeDetails<StepperValueChangeReason>) => void)`): Runs when the current step wants to change. `details.reason` says why, and `details.cancel()` stops it.
- `orientation?` (`StepperOrientation`): Which arrow keys move between steps: left and right, or up and down.
- `linear?` (`boolean`): Whether steps are taken in order. A person can go back to any step, and forward only to the next one, or past steps marked `completed`.
- `loop?` (`boolean`): Whether arrow keys wrap from the last step to the first.
- `controller?` (`object`): Moves the stepper from anywhere. Create one with `createStepperController()`.
- `debug?` (`boolean`): Logs every state change with its reason to the console, in development builds.

### StepperItem

- `value` (`string`): Names the step. The current step's value is the stepper's `value`.
- `disabled?` (`boolean`): Whether the step can't be chosen. Next and previous skip it.
- `completed?` (`boolean`): Marks a step after the current one as done, which a linear stepper lets people jump past. Steps before the current one are done without it.

### StepperPanel

- `value` (`string`): The step whose content this is. It's in the page while that step is current.
- `keepMounted?` (`boolean`): Whether the panel stays in the page, hidden, while its step isn't current, so what people typed in it stays.

`StepperList`, `StepperTrigger`, `StepperIndicator`, `StepperSeparator`, `StepperTitle`, `StepperDescription`, `StepperPrevious` and `StepperNext` take no props of their own.

### State

What render functions and state-based class names receive on `Stepper`:

- `value` (`T | null`): The current step's value, or null when the first step is current by default.
- `orientation` (`StepperOrientation`): Which way the steps run.
- `hasNext` (`boolean`): Whether there is an enabled step after the current one. False on the server, where the root renders before its steps: `StepperNext`'s own `disabled` is right from the start.
- `hasPrevious` (`boolean`): Whether there is an enabled step before the current one. False on the server, like `hasNext`.

On `StepperItem` and the trigger, indicator, separator, title and description inside it:

- `status` (`StepperStatus`): Where the step stands.
- `disabled` (`boolean`): Whether the step can't be chosen now: disabled, or out of reach in a linear stepper.
- `orientation` (`StepperOrientation`): Which way the steps run.

### Controller

- `getValue()` (`() => T | null`): The current step's value, or null before one is chosen, when the first step is current.
- `setValue(value, options?)` (`(value: T, options?: StepperChangeOptions | undefined) => boolean`): Makes a step current. Disabled steps, steps out of reach in a linear stepper and values that name no step never do. Returns false when it doesn't change.
- `next(options?)` (`(options?: StepperChangeOptions | undefined) => boolean`): Moves to the next enabled step. Returns false at the last one or when canceled.
- `previous(options?)` (`(options?: StepperChangeOptions | undefined) => boolean`): Moves to the previous enabled step. Returns false at the first one or when canceled.
- `focus()` (`() => void`): Moves focus to the step that holds the tab stop, the current one unless focus moved.

## Accessibility

The stepper is a `group`, named with `aria-label`. Its steps are a `list` of `listitem`s, each holding a button. Each step's button is named by its title through `aria-labelledby` and described by its description through `aria-describedby`. The current step has `aria-current="step"`, and its panel is labelled by the step's title. Steps out of reach, and Previous or Next with no step to move to, have `aria-disabled="true"`.

### Keyboard

The steps have one tab stop, a roving focus. Tab enters on the current step.

| Key                        | Action                                           |
| -------------------------- | ------------------------------------------------ |
| `ArrowRight` / `ArrowLeft` | Move focus between steps in a horizontal stepper |
| `ArrowDown` / `ArrowUp`    | Move focus between steps in a vertical stepper   |
| `Home` / `End`             | Focus the first or last step                     |
| `Enter` / `Space`          | Make the focused step current, if it's in reach  |

In right-to-left text, Left and Right swap.

### Tested Behavior

Every line below is an automated test.

**A stepper**

- The steps are a list of buttons named by their titles.
- Tab lands on the current step only, then leaves the list.
- Arrow keys move between every step, and a step out of reach stays disabled.
- Pressing a step makes it current and shows its panel.
- A step out of reach is disabled and pressing it does nothing.
- Next and Back move a step at a time and stop at the ends.
- After Next, Tab from the list's start lands on the new current step.
- A controller jumps to a step it can reach.

**Options**

- Steps marked completed let a linear stepper jump past them.
- A stepper that isn't linear reaches any step, but never a disabled one.
- A vertical stepper moves with the up and down arrows.

Runs in React, Vue and web components.
