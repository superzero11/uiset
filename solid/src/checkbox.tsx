import type { ComponentProps } from "@solidjs/web"
import { Checkbox as CheckboxRoot, CheckboxIndicator } from "@ui-sdk/solid/checkbox"

function Checkbox(props: ComponentProps<typeof CheckboxRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <CheckboxRoot {...props} />
  return (
    <CheckboxRoot {...props}>
      <CheckboxIndicator />
    </CheckboxRoot>
  )
}

export { Checkbox, CheckboxIndicator }
export { CheckboxGroup, createCheckboxController, createCheckboxGroupController } from "@ui-sdk/solid/checkbox"
