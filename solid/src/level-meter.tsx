import type { ComponentProps } from "@solidjs/web"
import { Meter, MeterIndicator, MeterTrack } from "@ui-sdk/solid/meter"
import { omit } from "solid-js"
import "../../registry/uiset/ui/studio/instruments.css"

// The Studio kit's level meter in Solid, as React's: UI SDK's Meter, named, as a bar.

type LevelMeterProps = Omit<ComponentProps<typeof Meter>, "children"> & { label: string }

function LevelMeter(props: LevelMeterProps) {
  return (
    <Meter aria-label={props.label} class={["level-meter", props.class].filter(Boolean).join(" ")} {...omit(props, "label", "class")}>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  )
}

export { LevelMeter }
export type { LevelMeterProps }
