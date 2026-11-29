import type { ComponentProps } from "@solidjs/web"
import { Switch as SwitchRoot, SwitchThumb } from "@ui-sdk/solid/switch"

function Switch(props: ComponentProps<typeof SwitchRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <SwitchRoot {...props} />
  return (
    <SwitchRoot {...props}>
      <SwitchThumb />
    </SwitchRoot>
  )
}

export { Switch, SwitchThumb }
export { createSwitchController } from "@ui-sdk/solid/switch"
