// The Agent Console's parts in Solid, with React's assertions (tests/unit/agent-console.test.tsx).
// The approvals queue, the step descriptions and the tool router are shared
// (agent/approvals.ts, agent/tools.ts) and tested there; these check the Solid parts over them.
import { render, screen, waitFor } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import { createAgent } from "@ui-sdk/solid/agent"
import { createSignal, flush, Show } from "solid-js"
import { createHistory } from "@ui-sdk/solid/history"
import { expect, test } from "vitest"
import { createApprovals } from "@/registry/uiset/ui/agent/approvals"
import { AgentActivity, AgentApprovals, AgentConsole, AgentSnapshot, AgentStep } from "@/solid/src/agent-console"
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogTitle, AlertDialogTrigger } from "@/solid/src/dialog"
import { Field, FieldLabel, Input } from "@/solid/src/field"
import { Switch } from "@/solid/src/switch"
import { settle } from "./solid-bridge"

test("the agent waits on the console card, and Allow lets the step run", async () => {
  const approvals = createApprovals()
  const agent = createAgent({ allow: approvals.allow })
  let deleted = 0
  render(() => (
    <>
      <AlertDialog>
        <AlertDialogTrigger>Delete project</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>Delete Apollo?</AlertDialogTitle>
          <AlertDialogClose>Keep it</AlertDialogClose>
          <AlertDialogClose value="confirm" data-agent-confirm="Deletes Apollo and all its data" onClick={() => deleted++}>
            Delete forever
          </AlertDialogClose>
        </AlertDialogContent>
      </AlertDialog>
      <AgentConsole>
        <AgentApprovals approvals={approvals} />
      </AgentConsole>
    </>
  ))
  await settle()
  const run = agent.act({ steps: [{ ref: "Delete project", action: "press", args: ["Delete forever"] }] })
  const allow = await screen.findByRole("button", { name: "Allow" })
  expect(screen.getByText("Deletes Apollo and all its data")).toBeTruthy()
  expect(screen.getByText(/The agent is waiting for you: Deletes Apollo/)).toBeTruthy()
  await userEvent.click(allow)
  const result = await run
  await settle()
  expect(result.ok, result.error?.message).toBe(true)
  expect(deleted).toBe(1)
  expect(screen.queryByRole("button", { name: "Allow" })).toBeNull()
})

test("the console hides itself from agents, so one can't press its own Allow", async () => {
  const agent = createAgent()
  render(() => (
    <AgentConsole>
      <Switch aria-label="Inside the console" />
    </AgentConsole>
  ))
  await settle()
  expect(agent.snapshot().some((entry) => entry.label === "Inside the console")).toBe(false)
})

test("the console says what it's doing, and a step how it went", async () => {
  render(() => (
    <AgentConsole title="Helper" status="waiting">
      <AgentStep status="refused">Delete the project</AgentStep>
    </AgentConsole>
  ))
  await settle()
  const region = screen.getByRole("region", { name: "Helper" })
  expect(region.getAttribute("data-status")).toBe("waiting")
  expect(screen.getByRole("status").textContent).toBe("Waiting for you")
  expect(region.querySelector(".agent-step")?.textContent).toBe("Delete the projectYou said no")
})

test("activity lists the agent's changes and undo keeps the person's", async () => {
  const agent = createAgent()
  const history = createHistory(agent)
  render(() => (
    <>
      <Field>
        <FieldLabel>Project name</FieldLabel>
        <Input defaultValue="Apollo" />
      </Field>
      <Switch aria-label="Weekly digest" />
      <AgentActivity history={history} />
    </>
  ))
  await settle()
  expect(screen.getByText(/Nothing yet/)).toBeTruthy()
  await agent.act({
    steps: [
      { ref: "Project name", action: "setValue", args: ["Atlas"] },
      { ref: "Weekly digest", action: "setChecked", args: [true] },
    ],
  })
  await settle()
  await userEvent.click(screen.getByRole("switch", { name: "Weekly digest" }))
  await settle()
  expect(await screen.findByText("2 changes by the agent")).toBeTruthy()
  expect(screen.getByRole("button", { name: "Show Project name" })).toBeTruthy()
  await userEvent.click(screen.getByRole("button", { name: "Undo agent changes" }))
  await waitFor(() => expect(screen.getByLabelText<HTMLInputElement>("Project name").value).toBe("Apollo"))
  // The person turned the digest off after the agent turned it on; their choice stays.
  expect(screen.getByRole("switch", { name: "Weekly digest" }).getAttribute("aria-checked")).toBe("false")
  expect(await screen.findAllByText("Undone")).toHaveLength(2)
  expect(screen.getByText("No changes to undo")).toBeTruthy()
  history.destroy()
})

test("Show puts the changed control in view and marks it", async () => {
  // jsdom has no media queries; the highlight asks whether motion is reduced.
  window.matchMedia ??= ((media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
  const agent = createAgent()
  const history = createHistory(agent)
  render(() => (
    <>
      <Field>
        <FieldLabel>Project name</FieldLabel>
        <Input defaultValue="Apollo" />
      </Field>
      <AgentActivity history={history} />
    </>
  ))
  await settle()
  await agent.act({ steps: [{ ref: "Project name", action: "setValue", args: ["Atlas"] }] })
  await settle()
  const input = screen.getByLabelText<HTMLInputElement>("Project name")
  input.removeAttribute("data-agent-touched")
  await userEvent.click(await screen.findByRole("button", { name: "Show Project name" }))
  await waitFor(() => expect(input.hasAttribute("data-agent-touched")).toBe(true))
  history.destroy()
})

test("an undo that can't put a change back says so", async () => {
  const agent = createAgent()
  const history = createHistory(agent)
  const [shown, setShown] = createSignal(true)
  render(() => (
    <>
      <Show when={shown()}>
        <Switch aria-label="Weekly digest" />
      </Show>
      <AgentActivity history={history} />
    </>
  ))
  await settle()
  await agent.act({ steps: [{ ref: "Weekly digest", action: "setChecked", args: [true] }] })
  await settle()
  setShown(false)
  flush()
  await settle()
  await userEvent.click(screen.getByRole("button", { name: "Undo agent changes" }))
  expect((await screen.findByRole("alert")).textContent).toBe("Couldn't put back 1 change: those controls are gone or locked. Change them yourself.")
  history.destroy()
})

test("the snapshot lists what the agent sees in its area, and follows changes", async () => {
  const agent = createAgent()
  render(() => (
    <>
      <div id="area">
        <Switch aria-label="Weekly digest" />
      </div>
      <Switch aria-label="Elsewhere" />
      <AgentSnapshot agent={agent} within={() => document.getElementById("area")} />
    </>
  ))
  await settle()
  const table = screen.getByRole("region", { name: "Snapshot" })
  await waitFor(() => expect(table.querySelector("tbody th")?.textContent).toBe("Weekly digest"))
  expect(table.textContent).not.toContain("Elsewhere")
  expect(table.querySelector("tbody tr")?.children[2]?.textContent).toBe("false")
  await agent.act({ steps: [{ ref: "Weekly digest", action: "setChecked", args: [true] }] })
  await waitFor(() => expect(table.querySelector("tbody tr")?.children[2]?.textContent).toBe("true"))
})
