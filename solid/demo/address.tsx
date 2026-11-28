import { render } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import { Toaster } from "../src/toast"
import { DemoPage } from "./demo-page"
import { AddressDemo } from "./kits/address-demo"
import "./kits.css"

// The page's agent, as the site's kit pages have one (window.agent), for its browser tests.
Object.assign(window, { agent: createAgent() })

render(
  () => (
    <DemoPage
      title="Address in Solid"
      description="The Address kit in Solid 2: an address whose fields follow its country (their order, names, required ones, regions and postal code shape) for 252 countries, filled by autofill or by an agent in one step, as on the React kit page."
    >
      <div class="address-stage">
        <AddressDemo />
      </div>
      <Toaster />
    </DemoPage>
  ),
  document.getElementById("app")!,
)
