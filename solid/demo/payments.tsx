import { render } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import { Toaster } from "../src/toast"
import { DemoPage } from "./demo-page"
import { PaymentsDemo } from "./kits/payments-demo"
import "./kits.css"

// The page's agent, as the site's kit pages have one (window.agent), for its browser tests.
Object.assign(window, { agent: createAgent() })

render(
  () => (
    <DemoPage
      title="Payments in Solid"
      description="The Payments kit in Solid 2: payment methods as cards, card fields whose security code follows the brand, a bank account by IBAN, an order summary with a discount code, and a Pay button an agent can't press without a person, as on the React kit page."
    >
      <div class="payments-stage">
        <PaymentsDemo />
      </div>
      <Toaster />
    </DemoPage>
  ),
  document.getElementById("app")!,
)
