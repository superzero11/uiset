// The Studio kit's parts in Solid, with React's assertions (tests/unit/knob.test.tsx and
// patch-bay.test.tsx). The knob's and the patch bay's keys, drags and ARIA are the shared
// primitives (studio/knob.ts, studio/patch-bay.ts), tested there through UI SDK's mount; these
// check the Solid parts over them, and the fader, meter and sequencer over UI SDK's own.
import { render, screen } from "@solidjs/testing-library"
import { createAgent } from "@ui-sdk/solid/agent"
import { createSignal, flush, For } from "solid-js"
import { expect, test } from "vitest"
import { Fader } from "@/solid/src/fader"
import { Knob } from "@/solid/src/knob"
import { LevelMeter } from "@/solid/src/level-meter"
import { PatchBay, PatchBayJack } from "@/solid/src/patch-bay"
import { StepSequencer } from "@/solid/src/step-sequencer"
import { settle } from "./solid-bridge"

test("an agent can find the knob by its label and turn it", async () => {
  const agent = createAgent()
  render(() => <Knob label="Cutoff" defaultValue={50} min={0} max={100} />)
  await settle()
  const entry = agent.snapshot().find((item) => item.label === "Cutoff")
  expect(entry, "Cutoff is missing from the snapshot").toBeTruthy()
  expect(entry?.actions).toEqual(expect.arrayContaining(["setValue", "increment", "decrement", "reset"]))
  const result = await agent.act({ steps: [{ ref: "Cutoff", action: "setValue", args: [20] }] })
  await settle()
  expect(result.ok, result.error?.message).toBe(true)
  expect(screen.getByRole("slider", { name: "Cutoff" }).getAttribute("aria-valuenow")).toBe("20")
})

test("a knob is named by its visible label, or by aria-label when the label is hidden, and shows its value", async () => {
  render(() => (
    <>
      <Knob label="Tune" defaultValue={3} min={-12} max={12} format={(v) => `${v > 0 ? "+" : ""}${v} st`} />
      <Knob label="Depth" hideLabel hideValue defaultValue={40} />
    </>
  ))
  await settle()
  const tune = screen.getByRole("slider", { name: "Tune" })
  expect(tune.getAttribute("aria-labelledby")).toBeTruthy()
  expect(tune.getAttribute("aria-valuetext")).toBe("+3 st")
  expect(tune.querySelector('[data-slot="knob-value"]')?.textContent).toBe("+3 st")
  const depth = screen.getByRole("slider", { name: "Depth" })
  expect(depth.getAttribute("aria-label")).toBe("Depth")
  expect(depth.querySelector('[data-slot="knob-value"]')).toBeNull()
})

test("a controlled knob follows its value", async () => {
  const [value, setValue] = createSignal(10)
  render(() => <Knob label="Level" value={value()} onValueChange={setValue} />)
  await settle()
  setValue(70)
  flush()
  await settle()
  expect(screen.getByRole("slider", { name: "Level" }).getAttribute("aria-valuenow")).toBe("70")
})

const labels = { "lfo:out": "LFO out", "env:out": "Envelope out", "cutoff:in": "Cutoff in", "pitch:in": "Pitch in" }

test("an agent patches by the names a person sees", async () => {
  const agent = createAgent()
  render(() => (
    <PatchBay aria-label="Patch bay" labels={labels}>
      <For each={Object.entries(labels)}>{([port, label]) => <PatchBayJack port={port} label={label} />}</For>
    </PatchBay>
  ))
  await settle()
  const entry = agent.snapshot().find((item) => item.label === "Patch bay")
  expect(entry?.actions).toEqual(expect.arrayContaining(["plug", "unplug", "clear"]))
  const result = await agent.act({ steps: [{ ref: "Patch bay", action: "plug", args: ["LFO out", "Cutoff in"] }] })
  await settle()
  expect(result.ok, result.error?.message).toBe(true)
  expect(screen.getByRole("button", { name: "Cutoff in" }).getAttribute("aria-description")).toBe("Patched to LFO out")
})

// The cables follow the bay's state from inside it: a new cable mustn't build the jacks again
// (lint solid/part-children-once), or focus on a jack would be lost as a cable lands.
test("a new cable leaves the jacks as they are", async () => {
  const [cables, setCables] = createSignal<{ from: string; to: string }[]>([])
  render(() => (
    <PatchBay aria-label="Patch bay" labels={labels} value={cables()} onValueChange={setCables}>
      <For each={Object.entries(labels)}>{([port, label]) => <PatchBayJack port={port} label={label} />}</For>
    </PatchBay>
  ))
  await settle()
  const jack = screen.getByRole("button", { name: "Cutoff in" })
  setCables([{ from: "lfo:out", to: "cutoff:in" }])
  flush()
  await settle()
  expect(screen.getByRole("button", { name: "Cutoff in" })).toBe(jack)
  expect(jack.getAttribute("aria-description")).toBe("Patched to LFO out")
})

test("the fader is a vertical slider named by its label, which it shows under it", async () => {
  render(() => <Fader label="Master" defaultValue={70} />)
  await settle()
  const slider = screen.getByRole("slider", { name: "Master" })
  expect(slider.getAttribute("aria-orientation")).toBe("vertical")
  expect(document.querySelector(".fader-label")?.textContent).toBe("Master")
  // It shows its value, as a mixer's fader does, unless told not to.
  expect(document.querySelector('.fader-field [data-slot="slider-value"]')?.textContent).toBe("70")
})

test("the level meter is a meter named by its label", async () => {
  render(() => <LevelMeter label="Signal" value={42} />)
  await settle()
  expect(screen.getByRole("meter", { name: "Signal" }).getAttribute("aria-valuenow")).toBe("42")
})

test("the sequencer names its steps, marks each bar's first and the one playing, and toggles by value", async () => {
  const [steps, setSteps] = createSignal(["1", "5"])
  render(() => <StepSequencer label="Pattern" steps={8} current={4} value={steps()} onValueChange={setSteps} />)
  await settle()
  const group = screen.getByRole("group", { name: "Pattern" })
  const buttons = [...group.querySelectorAll("button")]
  expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["Step 1", "Step 2", "Step 3", "Step 4", "Step 5", "Step 6", "Step 7", "Step 8"])
  expect(buttons.filter((b) => b.hasAttribute("data-downbeat")).map((b) => b.getAttribute("aria-label"))).toEqual(["Step 1", "Step 5"])
  expect(buttons.filter((b) => b.hasAttribute("data-current")).map((b) => b.getAttribute("aria-label"))).toEqual(["Step 5"])
  expect(buttons.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.getAttribute("aria-label"))).toEqual(["Step 1", "Step 5"])
  buttons[2]!.click()
  flush()
  await settle()
  // In step order, as UI SDK keeps a group's value.
  expect(steps()).toEqual(["1", "3", "5"])
})
