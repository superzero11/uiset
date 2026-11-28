import { render } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import { DemoPage } from "./demo-page"
import AppShellExample from "./examples/app-shell"
import "./examples.css"
import "./kits.css"

// The page's agent, as the site's kit pages have one (window.agent), for its browser tests.
Object.assign(window, { agent: createAgent() })

render(
  () => (
    <DemoPage
      title="App shell in Solid"
      description="The App shell kit in Solid 2: a sidebar layout that collapses to icons with Mod+B and remembers it, and moves into a drawer on narrow screens, with sidebar navigation, as on the React kit page."
    >
      <div class="app-shell-stage">
        <AppShellExample />
      </div>
    </DemoPage>
  ),
  document.getElementById("app")!,
)
