import type { AgentStep as BridgeStep } from "@ui-sdk/solid/agent"
import { elementOf } from "@ui-sdk/solid/observe"
import { createSignal, For, onCleanup, Show } from "solid-js"
import { plan } from "../../../src/site/demo-agent"
import { AgentActivity, AgentApprovals, AgentConsole, AgentSnapshot, AgentStep, type AgentStepStatus } from "../../src/agent-console"
import { ChatMessage, ChatSuggestions, ChatThread } from "../../src/chat"
import { ChatComposer } from "../../src/chat-composer"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../../src/tabs"
import { agent, approvals, history } from "./console-agent"

// The Agent Console kit's demo in Solid: React's (src/site/console-demo.tsx), part for part, with
// the same stand-in model (src/site/demo-agent.ts) changing the project settings beside it.

type Step = { say: string; status: AgentStepStatus; note?: string }
type Message = { id: number; from: "you" | "agent"; text: string; steps: Step[]; streaming: boolean }

const suggestions = ["Make it public and move it to Europe", "Turn on the weekly digest", "Rename it to Atlas", "Delete the project", "Undo that"]

const help =
  "I can rename the project, change its visibility or region, turn the weekly digest or deploy on push on or off, save it, or delete it. I'll ask you before anything destructive. Try “make it public and move it to Europe”."

const within = () => (typeof document === "undefined" ? null : document.getElementById("project-settings"))
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function ConsoleDemo() {
  const [messages, setMessages] = createSignal<Message[]>([{ id: 0, from: "agent", text: "Hi. Tell me what to change in the project settings.", steps: [], streaming: false }])
  const [running, setRunning] = createSignal(false)
  const [pending, setPending] = createSignal(approvals.pending().length)
  onCleanup(approvals.subscribe(() => setPending(approvals.pending().length)))
  let stopped = false
  let nextId = 1

  const status = () => (pending() ? "waiting" : running() ? "working" : "idle")

  const update = (id: number, patch: (message: Message) => Partial<Message>) => setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...patch(m) } : m)))

  async function stream(id: number, text: string) {
    const words = text.split(" ")
    for (let i = 1; i <= words.length; i++) {
      if (stopped) break
      update(id, () => ({ text: words.slice(0, i).join(" ") }))
      await wait(28)
    }
    update(id, () => ({ streaming: false }))
  }

  // Labels match by words, so "Region" could also name another control on the page. Like a
  // real model reading the bridge's "Use a ref" error, the demo picks the control with that
  // exact label in the settings it works on.
  function inSettings(step: BridgeStep): BridgeStep {
    const match = agent.snapshot().find((entry) => entry.label === step.ref && within()?.contains(elementOf(entry.ref) ?? null))
    return match ? { ...step, ref: match.ref } : step
  }

  async function send(text: string) {
    stopped = false
    setRunning(true)
    const id = nextId
    nextId += 2
    setMessages((all) => [...all, { id, from: "you", text, steps: [], streaming: false }, { id: id + 1, from: "agent", text: "", steps: [], streaming: true }])
    const reply = id + 1
    const intent = plan(text)

    if (intent.kind === "help") {
      await stream(reply, help)
    } else if (intent.kind === "look") {
      const seen = agent
        .snapshot()
        .filter((entry) => within()?.contains(elementOf(entry.ref) ?? null))
        .map((entry) => entry.label)
      await stream(reply, `I can see ${seen.length} controls here: ${seen.join(", ")}.`)
    } else if (intent.kind === "undo") {
      update(reply, () => ({ steps: [{ say: "Undo my changes", status: "running" }] }))
      const missed = await history.undoSource("agent")
      update(reply, () => ({ steps: [{ say: "Undo my changes", status: missed.length ? "failed" : "done" }] }))
      await stream(
        reply,
        missed.length
          ? `I put most things back, but ${missed.length} control${missed.length === 1 ? " was" : "s were"} gone or locked.`
          : "Done. Everything I changed is back the way it was. Anything you changed yourself stayed.",
      )
    } else {
      let done = 0
      for (const [index, { say, step }] of intent.steps.entries()) {
        if (stopped) break
        update(reply, (m) => ({ steps: [...m.steps, { say, status: "running" }] }))
        const result = await agent.act({ steps: [inSettings(step)] })
        const message = result.error?.message ?? ""
        const status: AgentStepStatus = result.ok ? "done" : /said no|refused|Needs a person/i.test(message) ? "refused" : "failed"
        if (result.ok) done++
        update(reply, (m) => ({ steps: m.steps.map((s, i) => (i === index ? { ...s, status, note: message } : s)) }))
        await wait(250)
      }
      const total = intent.steps.length
      await stream(
        reply,
        stopped
          ? "Stopped. What I'd already changed is in Activity, where you can undo it."
          : done === total
            ? `Done: ${done === 1 ? "one change" : `${done} changes`}. You can see and undo ${done === 1 ? "it" : "them"} in Activity.`
            : done === 0
              ? "I didn't change anything."
              : `I made ${done} of ${total} changes. The rest didn't go through.`,
      )
    }
    setRunning(false)
  }

  return (
    <AgentConsole title="Agent" status={status()} class="console-demo">
      <Tabs defaultValue="chat">
        <TabsList aria-label="Agent views">
          <TabsTab value="chat">Chat</TabsTab>
          <TabsTab value="activity">Activity</TabsTab>
          <TabsTab value="page">What it sees</TabsTab>
        </TabsList>
        <TabsPanel value="chat" keepMounted>
          <ChatThread>
            <For each={messages()} keyed={(m) => m.id}>
              {(m) => (
                <ChatMessage from={m().from === "you" ? "user" : "assistant"} name={m().from === "you" ? "You" : "Agent"} streaming={m().streaming}>
                  <For each={m().steps}>{(s) => <AgentStep status={s.status}>{s.say}</AgentStep>}</For>
                  <Show when={m().text}>
                    <p>{m().text}</p>
                  </Show>
                </ChatMessage>
              )}
            </For>
          </ChatThread>
          <Show when={messages().length === 1}>
            <ChatSuggestions suggestions={suggestions} onSelect={(text) => void send(text)} />
          </Show>
        </TabsPanel>
        <TabsPanel value="activity" keepMounted>
          <AgentActivity history={history} />
        </TabsPanel>
        <TabsPanel value="page">
          <AgentSnapshot agent={agent} within={within} />
        </TabsPanel>
      </Tabs>
      <AgentApprovals approvals={approvals} />
      <ChatComposer
        label="Message"
        placeholder="Ask the agent to change something…"
        running={running()}
        onSubmit={({ text }) => void send(text)}
        onStop={() => {
          stopped = true
          approvals.denyAll()
        }}
      />
      <p class="console-note">Simulated model, no API key. The bridge, approvals, history and undo are real.</p>
    </AgentConsole>
  )
}

export { ConsoleDemo }
