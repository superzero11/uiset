import { createAgent, registerTools } from "@ui-sdk/solid/agent"
import { createHistory } from "@ui-sdk/solid/history"
import { createApprovals } from "../../../registry/uiset/ui/agent/approvals"
import { highlightAgent } from "../../../registry/uiset/ui/agent/highlight"

// The Agent Console page's agent, as the site's (src/site/agent.ts): steps that need a person
// wait on the console's cards, and the history records what it changes in the settings.

const approvals = createApprovals()
const agent = createAgent({ allow: approvals.allow })

// The bridge's own allow already asks the person, so WebMCP must not ask a second time.
registerTools(agent, { allow: () => true })

// Both watch components as they're created, so they start before the page renders.
highlightAgent()
const history = createHistory(agent, {
  within: () => (typeof document === "undefined" ? null : document.getElementById("project-settings")),
})

export { agent, approvals, history }
