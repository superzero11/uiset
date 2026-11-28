import { render, screen } from "@solidjs/testing-library"
import { afterEach, beforeAll, expect, test } from "vitest"
import { studioScript } from "@/src/site/scripts"
import { StudioDevice, synth } from "@/solid/demo/kits/studio-device"
import { UISet } from "@/solid/src/uiset"
import { createSolidBridge, settle } from "./solid-bridge"

// The Studio kit's rack in Solid (solid/demo/kits/studio-device.tsx, its kit page), played
// through the agent bridge by the same script the site's agent panel plays React's by
// (src/site/scripts.ts), with React's assertions (tests/unit/studio.bridge.test.tsx).

const bridge = createSolidBridge()

// jsdom has no Web Audio. The rack's sound isn't under test, only that Play starts it: a
// stand-in context whose nodes take every call and make no sound.
beforeAll(() => {
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} })
  const node = (): Record<string, unknown> =>
    new Proxy({ connect: (next: unknown) => next, disconnect() {}, start() {}, stop() {}, getFloatTimeDomainData() {}, getChannelData: () => new Float32Array(1) } as Record<string, unknown>, {
      get: (target, key) => (typeof key !== "string" || key in target ? target[key as string] : (target[key] = param())),
      set: (target, key, value) => ((target[key as string] = value), true),
    })
  class AudioContextStandIn {
    state = "running"
    currentTime = 0
    sampleRate = 44100
    destination = node()
    resume = () => Promise.resolve()
    createGain = node
    createAnalyser = node
    createOscillator = node
    createBiquadFilter = node
    createBufferSource = node
    createDynamicsCompressor = node
    createBuffer = node
  }
  globalThis.AudioContext = AudioContextStandIn as unknown as typeof AudioContext
})
afterEach(() => synth.stop())

test("an agent plays the rack: beat, filter, cable, pattern, tempo, envelope", async () => {
  render(() => (
    <UISet>
      <StudioDevice />
    </UISet>
  ))
  await settle()
  for (const prompt of studioScript) {
    const result = await bridge.agent.act({ steps: prompt.steps })
    await settle()
    expect(result.ok, `${prompt.say}: ${result.error?.message}`).toBe(true)
  }
  expect(bridge.entry("Play").checked).toBe(true)
  expect(screen.getByRole("switch", { name: "Play" }).getAttribute("aria-checked")).toBe("true")
  expect(screen.getByRole("slider", { name: "Cutoff" }).getAttribute("aria-valuetext")).toBe("260 Hz")
  // "Make it plucky" plugs the envelope into the filter: an input takes one cable.
  expect(screen.getByRole("button", { name: "Filter mod in" }).getAttribute("aria-description")).toBe("Patched to Envelope out")
  expect(screen.getByRole("button", { name: "Step 5" }).getAttribute("aria-pressed")).toBe("true")
  expect(screen.getByRole("button", { name: "Step 3" }).getAttribute("aria-pressed")).toBe("false")
  // A bar of sixteen steps, as the synth's pattern has.
  expect(screen.getByRole("group", { name: "Pattern" }).querySelectorAll("button")).toHaveLength(16)
  expect(screen.getByRole("slider", { name: "Tempo" }).getAttribute("aria-valuenow")).toBe("148")
  expect(synth.playing).toBe(true)
  expect(synth.params).toMatchObject({ cutoff: 260, lfoRate: 1.5, lfoDepth: 75, tempo: 148, decay: 120, steps: ["1", "5", "9", "13"] })
  expect(synth.params.patches).toEqual([{ from: "env:out", to: "cutoff:in" }])
  await bridge.run("Play", "setChecked", false)
  expect(synth.playing).toBe(false)
})
