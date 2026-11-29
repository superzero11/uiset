import type { ComponentProps } from "@solidjs/web"
import { Repeat } from "solid-js"
import { OTPInput as OTPInputRoot, OTPInputGroup, OTPInputSlot } from "@ui-sdk/solid/otp-input"

function OTPInput(props: ComponentProps<typeof OTPInputRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <OTPInputRoot {...props} />
  return (
    <OTPInputRoot {...props}>
      <OTPInputGroup>
        <Repeat count={props.maxLength ?? 6}>{(index) => <OTPInputSlot index={index} />}</Repeat>
      </OTPInputGroup>
    </OTPInputRoot>
  )
}

export { OTPInput, OTPInputGroup, OTPInputSlot }
export { OTPInputSeparator, createOTPInputController } from "@ui-sdk/solid/otp-input"
