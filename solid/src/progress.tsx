import type { ComponentProps } from "@solidjs/web"
import { Progress as ProgressRoot, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "@ui-sdk/solid/progress"

function Progress(props: ComponentProps<typeof ProgressRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <ProgressRoot {...props} />
  return (
    <ProgressRoot {...props}>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </ProgressRoot>
  )
}

// Progress drawn as a ring, filled to its value, with the value in the middle. With no value
// (unknown), a quarter of it turns, and holds still for reduced motion. Its children are
// ProgressValue (the default) and ProgressLabel.
function ProgressRing(props: ComponentProps<typeof ProgressRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <ProgressRoot data-shape="ring" {...props} />
  return (
    <ProgressRoot data-shape="ring" {...props}>
      <ProgressValue />
    </ProgressRoot>
  )
}

export { Progress, ProgressIndicator, ProgressLabel, ProgressRing, ProgressTrack, ProgressValue }
