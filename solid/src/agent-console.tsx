import { bindPersistentLayer } from "@ui-sdk/core"
import type { JSX } from "@solidjs/web"
import type { AgentComponent } from "@ui-sdk/solid/agent"
import { describeEntry, type createHistory } from "@ui-sdk/solid/history"
import { elementOf } from "@ui-sdk/solid/observe"
import { createEffect, createMemo, createSignal, createUniqueId, For, onCleanup, onSettled, Show } from "solid-js"
import type { Approval, Approvals } from "../../registry/uiset/ui/agent/approvals"
import { highlightElement } from "../../registry/uiset/ui/agent/highlight"
import type { Agent } from "../../registry/uiset/ui/agent/tools"
import { Button } from "./button"
import { ScrollBox } from "./scroll-area"
import "../../registry/uiset/ui/agent/console.css"

// The Agent Console in Solid, as React's: the approvals queue, the history with undo, the
// highlight and the tool router are the shared agent/approvals.ts, agent/highlight.ts and
// agent/tools.ts, over UI SDK's agent bridge.

type History = ReturnType<typeof createHistory>
type Status = "idle" | "working" | "waiting"

const statusText: Record<Status, string> = {
  idle: "Idle",
  working: "Working…",
  waiting: "Waiting for you",
}

/** The console's frame: a titled region the agent can't see, with its status. */
function AgentConsole(props: { title?: string; status?: Status; class?: string; children: JSX.Element }) {
  const titleId = createUniqueId()
  return (
    <section aria-labelledby={titleId} data-agent-hidden="" data-status={props.status ?? "idle"} class={["agent-console", props.class].filter(Boolean).join(" ")}>
      <header class="agent-console-header">
        <h2 id={titleId}>{props.title ?? "Agent"}</h2>
        <span class="agent-console-status" role="status">
          <span class="agent-console-lamp" aria-hidden="true" />
          {statusText[props.status ?? "idle"]}
        </span>
      </header>
      {props.children}
    </section>
  )
}

type StepStatus = "running" | "done" | "failed" | "refused"
const stepText: Record<StepStatus, string> = {
  running: "Running",
  done: "Done",
  failed: "Failed",
  refused: "You said no",
}

/** One step of the agent's work, with how it went. */
function AgentStep(props: { status: StepStatus; children: JSX.Element }) {
  return (
    <div class="agent-step" data-status={props.status}>
      <span class="agent-step-mark" aria-hidden="true" />
      <span class="agent-step-text">{props.children}</span>
      <span class="agent-step-status">{stepText[props.status]}</span>
    </div>
  )
}

function popoverOpen(el: HTMLElement) {
  try {
    return el.matches(":popover-open")
  } catch {
    return false
  }
}

/** A signal of an outside store's value, kept current while the component lives. */
function fromStore<T>(subscribe: (listener: () => void) => () => unknown, read: () => T) {
  const [value, setValue] = createSignal<T>(read() as Exclude<T, Function>)
  const stop = subscribe(() => setValue(() => read()))
  onCleanup(() => void stop())
  return value
}

/** The steps waiting for the person: Allow or Don't allow, above anything the agent opened. */
function AgentApprovals(props: { approvals: Approvals }) {
  const pending = fromStore<readonly Approval[]>(props.approvals.subscribe, props.approvals.pending)
  const latest = () => pending().at(-1)
  let layer: HTMLDivElement | undefined

  // Agents usually ask after opening a modal, whose backdrop covers the page and whose
  // focus trap makes it inert. The cards go to the top layer, above that modal, and
  // bindPersistentLayer keeps them usable while it's open.
  onSettled(() => (layer ? bindPersistentLayer(layer) : undefined))
  createEffect(
    () => pending().length,
    (count) => {
      const el = layer
      if (!el || typeof el.showPopover !== "function") return
      if (count) {
        // Showing it again moves it above anything that opened since.
        if (popoverOpen(el)) el.hidePopover()
        el.showPopover()
      } else if (popoverOpen(el)) {
        el.hidePopover()
      }
    },
  )

  return (
    <>
      <p class="agent-visually-hidden" role="status">
        {latest() ? `The agent is waiting for you: ${latest()!.message}` : ""}
      </p>
      <Show when={pending().length > 0}>
        <p class="agent-approvals-waiting">Waiting for your answer…</p>
      </Show>
      <div
        ref={(el: HTMLDivElement) => {
          layer = el
        }}
        popover="manual"
        role="group"
        aria-label="Agent requests"
        class="agent-approvals"
      >
        <For each={pending()} keyed={(approval) => approval.id}>
          {(approval) => (
            <div class="agent-approval">
              <p class="agent-approval-ask">The agent wants to:</p>
              <blockquote>{approval().message}</blockquote>
              <div class="agent-approval-actions">
                <Button onClick={() => props.approvals.approve(approval().id)}>Allow</Button>
                <Button variant="outline" onClick={() => props.approvals.deny(approval().id)}>
                  Don’t allow
                </Button>
              </div>
            </div>
          )}
        </For>
      </div>
    </>
  )
}

/** What the agent changed, newest first, each shown on the page, and one Undo for all of it. */
function AgentActivity(props: { history: History; source?: string }) {
  const source = () => props.source ?? "agent"
  const version = fromStore(props.history.subscribe, () => Symbol())
  const [problem, setProblem] = createSignal<string | null>(null)
  const entries = createMemo(() => {
    version()
    return props.history.entries().filter((entry) => entry.source === source())
  })
  const active = () => entries().filter((entry) => !entry.reverted)

  const undo = async () => {
    const missed = await props.history.undoSource(source())
    setProblem(missed.length ? `Couldn't put back ${missed.length} change${missed.length === 1 ? "" : "s"}: those controls are gone or locked. Change them yourself.` : null)
  }

  return (
    <div class="agent-activity">
      <div class="agent-activity-header">
        <p>{active().length ? `${active().length} change${active().length === 1 ? "" : "s"} by the agent` : "No changes to undo"}</p>
        <Button variant="outline" disabled={!active().length} onClick={() => void undo()}>
          Undo agent changes
        </Button>
      </div>
      <Show when={problem()}>
        <p class="agent-activity-problem" role="alert">
          {problem()}
        </p>
      </Show>
      <Show when={entries().length > 0} fallback={<p class="agent-empty">Nothing yet. Changes the agent makes show up here, and you can undo them.</p>}>
        <ol class="agent-activity-list">
          <For each={[...entries()].reverse()} keyed={(entry) => entry.id}>
            {(entry) => (
              <li data-reverted={entry().reverted ? "" : undefined}>
                <span>{describeEntry(entry())}</span>
                <Show
                  when={!entry().reverted}
                  fallback={<span class="agent-activity-badge">Undone</span>}
                >
                  <Button variant="ghost" aria-label={`Show ${entry().label}`} onClick={() => highlightElement(elementOf(entry().ref))}>
                    Show
                  </Button>
                </Show>
              </li>
            )}
          </For>
        </ol>
      </Show>
    </div>
  )
}

function stateOf(entry: AgentComponent) {
  const value = entry.checked ?? entry.value ?? entry.open
  if (value === undefined || value === null) return "—"
  return typeof value === "string" ? `“${value}”` : String(value)
}

/** What the agent can see, as a table: each control's name, kind, state and actions. */
function AgentSnapshot(props: { agent: Agent; within?: () => Element | null }) {
  const version = fromStore(props.agent.subscribe, () => Symbol())
  const [entries, setEntries] = createSignal<AgentComponent[]>([])
  // Read a frame later, once the change that bumped the version is on the page.
  createEffect(
    () => version(),
    () => {
      if (typeof requestAnimationFrame === "undefined") return
      const frame = requestAnimationFrame(() => {
        const root = props.within?.()
        setEntries(props.agent.snapshot().filter((entry) => !entry.offPage && entry.component !== "more" && entry.component !== "closed" && (!root || root.contains(elementOf(entry.ref) ?? null))))
      })
      return () => cancelAnimationFrame(frame)
    },
  )

  return (
    <ScrollBox axis="both" data-frame="none" class="agent-snapshot-frame" viewport={{ class: "agent-snapshot-view", role: "region", "aria-label": "Snapshot" }}>
      <table>
        <caption class="agent-visually-hidden">What the agent can see on this page</caption>
        <thead>
          <tr>
            <th scope="col">Label</th>
            <th scope="col">Kind</th>
            <th scope="col">State</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          <For each={entries()} keyed={(entry) => entry.ref}>
            {(entry) => (
              <tr>
                <th scope="row">{entry().label ?? "Unnamed"}</th>
                <td>{entry().component}</td>
                <td>{entry().confirm ? "Needs you" : stateOf(entry())}</td>
                <td>{entry().actions.join(", ")}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </ScrollBox>
  )
}

export { AgentActivity, AgentApprovals, AgentConsole, AgentSnapshot, AgentStep }
export type { Status as AgentStatus, StepStatus as AgentStepStatus }
