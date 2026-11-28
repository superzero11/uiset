import { render } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import { DemoPage } from "./demo-page"
import { StudioDevice } from "./kits/studio-device"
import "./kits.css"

// The page's agent, as the site's kit pages have one (window.agent), for its browser tests.
Object.assign(window, { agent: createAgent() })

render(
  () => (
    <DemoPage
      sound
      title="Studio in Solid"
      description="The Studio kit in Solid 2: knobs, a fader, a level meter, a step sequencer and a patch bay on a synth rack that plays real sound, by pointer, keyboard and agent, as on the React kit page."
    >
      <div class="studio-stage">
        <StudioDevice />
      </div>
    </DemoPage>
  ),
  document.getElementById("app")!,
)
