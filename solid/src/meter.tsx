import type { ComponentProps } from "@solidjs/web"
import { Meter as MeterRoot, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "@ui-sdk/solid/meter"

function Meter(props: ComponentProps<typeof MeterRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <MeterRoot {...props} />
  return (
    <MeterRoot {...props}>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </MeterRoot>
  )
}

// A meter drawn as a ring, filled to its value, with the value in the middle: a goal or a quota
// on a dashboard. Its children are MeterValue (the default) and MeterLabel, or use aria-label.
function MeterRing(props: ComponentProps<typeof MeterRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <MeterRoot data-shape="ring" {...props} />
  return (
    <MeterRoot data-shape="ring" {...props}>
      <MeterValue />
    </MeterRoot>
  )
}

export { Meter, MeterIndicator, MeterLabel, MeterRing, MeterTrack, MeterValue }
