import { render } from "@solidjs/web"
import { DemoPage } from "./demo-page"
import { agent } from "./kits/console-agent"
import { ConsoleDemo } from "./kits/console-demo"
import { ProjectSettings } from "./kits/project-settings"
import "./kits.css"

// The page's agent, as the site's kit pages have one (window.agent), for its browser tests: the
// console's own, so its steps that need a person wait on the console's cards.
Object.assign(window, { agent })

render(
  () => (
    <DemoPage
      title="Agent Console in Solid"
      description="The Agent Console kit in Solid 2: an agent changes the project settings beside it through the bridge, asks you before anything destructive, and lists what it changed with one Undo, as on the React kit page."
    >
      <div class="console-stage">
        <div class="console-target">
          <ProjectSettings />
        </div>
        <ConsoleDemo />
      </div>
    </DemoPage>
  ),
  document.getElementById("app")!,
)
