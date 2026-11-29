import type { ComponentProps } from "@solidjs/web"
import {
  ColorPicker as ColorPickerRoot,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
} from "@ui-sdk/solid/color-picker"

function ColorPicker(props: ComponentProps<typeof ColorPickerRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <ColorPickerRoot {...props} />
  return (
    <ColorPickerRoot {...props}>
      <>
        <ColorPickerArea>
          <ColorPickerAreaThumb />
        </ColorPickerArea>
        <ColorPickerSlider channel="hue">
          <ColorPickerSliderThumb />
        </ColorPickerSlider>
        <ColorPickerSlider channel="alpha">
          <ColorPickerSliderThumb />
        </ColorPickerSlider>
        <div class="color-picker-row">
          <ColorPickerSwatch />
          <ColorPickerInput aria-label="Hex" />
        </div>
      </>
    </ColorPickerRoot>
  )
}

export { ColorPicker, ColorPickerArea, ColorPickerAreaThumb, ColorPickerInput, ColorPickerSlider, ColorPickerSliderThumb, ColorPickerSwatch }
export {
  ColorPickerAreaCanvas,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerSwatchItem,
  ColorPickerSwatches,
  createColorPickerController,
} from "@ui-sdk/solid/color-picker"
