import { createSignal, For, onCleanup, onSettled } from "solid-js"
import { Fader } from "../../src/fader"
import { Knob } from "../../src/knob"
import { LevelMeter } from "../../src/level-meter"
import { PatchBay, PatchBayJack, type Cable } from "../../src/patch-bay"
import { SegmentedControl, SegmentedControlItem } from "../../src/segmented-control"
import { StepSequencer } from "../../src/step-sequencer"
import { Switch } from "../../src/switch"
import { Synth, type SynthParams, type Wave } from "../../../src/site/synth"

// The Studio kit's demo in Solid: React's rack (src/site/studio-device.tsx), part for part, on
// the same synth.

const ports = {
  "lfo:out": "LFO out",
  "env:out": "Envelope out",
  "cutoff:in": "Filter mod in",
  "pitch:in": "Pitch mod in",
  "level:in": "Amp mod in",
}

const waves: { value: Wave; label: string; path: string }[] = [
  { value: "sawtooth", label: "Saw", path: "M1 11 L8 1 V11 L15 1 V11 L22 1 V11" },
  { value: "square", label: "Square", path: "M1 11 V1 H7 V11 H13 V1 H19 V11 H23" },
  { value: "triangle", label: "Triangle", path: "M1 11 L6 1 L12 11 L18 1 L23 11" },
]

const hz = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(1)} kHz` : `${Math.round(value)} Hz`)
const ms = (value: number) => `${Math.round(value)} ms`

const synth = new Synth({
  wave: "sawtooth",
  tune: 0,
  cutoff: 900,
  resonance: 6,
  attack: 4,
  decay: 260,
  lfoRate: 2,
  lfoDepth: 40,
  tempo: 112,
  level: 70,
  steps: ["1", "3", "5", "7", "9", "11", "13", "14", "15"],
  patches: [],
})

function Jack(props: { port: keyof typeof ports }) {
  return (
    <span class="rack-jack">
      <PatchBayJack port={props.port} label={ports[props.port]} />
      <span aria-hidden="true">{ports[props.port].replace(/ (in|out)$/, "")}</span>
      <span aria-hidden="true" class="rack-jack-kind">
        {props.port.endsWith(":out") ? "out" : "in"}
      </span>
    </span>
  )
}

/** A synth setting as a signal: the rack shows it, and a change reaches the synth at once. */
function param<K extends keyof SynthParams>(key: K) {
  const [value, setValue] = createSignal<SynthParams[K]>(synth.params[key] as Exclude<SynthParams[K], Function>)
  const set = (next: SynthParams[K]) => {
    setValue(() => next)
    synth.update({ [key]: next } as Partial<SynthParams>)
  }
  return [value, set] as const
}

function StudioDevice() {
  const [wave, setWave] = param("wave")
  const [tune, setTune] = param("tune")
  const [cutoff, setCutoff] = param("cutoff")
  const [resonance, setResonance] = param("resonance")
  const [attack, setAttack] = param("attack")
  const [decay, setDecay] = param("decay")
  const [lfoRate, setLfoRate] = param("lfoRate")
  const [lfoDepth, setLfoDepth] = param("lfoDepth")
  const [tempo, setTempo] = param("tempo")
  const [level, setLevel] = param("level")
  const [steps, setSteps] = param("steps")
  const [patches, setPatches] = param("patches")
  const [playing, setPlaying] = createSignal(false)
  const [current, setCurrent] = createSignal<number | null>(null)
  const [signal, setSignal] = createSignal(0)

  // While it plays, the playing step and the signal level follow the synth once a frame.
  let frame = 0
  const play = (on: boolean) => {
    synth.unlock()
    if (on) synth.start()
    else synth.stop()
    setPlaying(on)
    cancelAnimationFrame(frame)
    if (!on) {
      setCurrent(null)
      setSignal(0)
      return
    }
    let count = 0
    const loop = () => {
      setCurrent(synth.currentStep())
      if (count++ % 3 === 0) setSignal(Math.round(synth.level()))
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
  }
  onSettled(() => () => {
    cancelAnimationFrame(frame)
    synth.stop()
  })
  // The server runs cleanups too, where there's no synth to stop.
  onCleanup(() => {
    if (typeof cancelAnimationFrame !== "undefined") cancelAnimationFrame(frame)
  })

  return (
    <div class="rack" onPointerDown={() => synth.unlock()}>
      <PatchBay aria-label="Patch bay" labels={ports} value={patches()} onValueChange={(next: Cable[]) => setPatches(next)} class="rack-modules">
        <section class="rack-module" aria-labelledby="osc-title">
          <h3 id="osc-title">Oscillator</h3>
          <SegmentedControl aria-label="Wave" value={wave()} onValueChange={(value) => value && setWave(value as Wave)}>
            <For each={waves}>
              {(item) => (
                <SegmentedControlItem value={item.value}>
                  <svg viewBox="0 0 24 12" aria-hidden="true" class="wave-glyph">
                    <path d={item.path} />
                  </svg>
                  <span class="visually-hidden">{item.label}</span>
                </SegmentedControlItem>
              )}
            </For>
          </SegmentedControl>
          <div class="rack-knobs">
            <Knob label="Tune" min={-12} max={12} value={tune()} onValueChange={setTune} format={(v) => `${v > 0 ? "+" : ""}${v} st`} />
          </div>
          <div class="rack-jacks">
            <Jack port="pitch:in" />
          </div>
        </section>

        <section class="rack-module" aria-labelledby="filter-title">
          <h3 id="filter-title">Filter</h3>
          <div class="rack-knobs">
            <Knob label="Cutoff" min={80} max={8000} step={1} scale="log" value={cutoff()} onValueChange={setCutoff} format={hz} />
            <Knob label="Resonance" min={0} max={20} step={0.5} value={resonance()} onValueChange={setResonance} />
          </div>
          <div class="rack-jacks">
            <Jack port="cutoff:in" />
          </div>
        </section>

        <section class="rack-module" aria-labelledby="env-title">
          <h3 id="env-title">Envelope</h3>
          <div class="rack-knobs">
            <Knob label="Attack" min={1} max={500} scale="log" value={attack()} onValueChange={setAttack} format={ms} />
            <Knob label="Decay" min={40} max={1500} scale="log" value={decay()} onValueChange={setDecay} format={ms} />
          </div>
          <div class="rack-jacks">
            <Jack port="env:out" />
          </div>
        </section>

        <section class="rack-module" aria-labelledby="lfo-title">
          <h3 id="lfo-title">LFO</h3>
          <div class="rack-knobs">
            <Knob label="Rate" min={0.1} max={12} step={0.1} scale="log" value={lfoRate()} onValueChange={setLfoRate} format={hz} />
            <Knob label="Depth" min={0} max={100} value={lfoDepth()} onValueChange={setLfoDepth} format={(v) => `${v}%`} />
          </div>
          <div class="rack-jacks">
            <Jack port="lfo:out" />
          </div>
        </section>

        <section class="rack-module" aria-labelledby="out-title">
          <h3 id="out-title">Output</h3>
          <div class="rack-row">
            <Fader label="Master" value={level()} onValueChange={(v: number | number[]) => setLevel(v as number)} />
            <div class="fader-field">
              <div class="rack-meter-box">
                <LevelMeter label="Signal" value={signal()} class="rack-meter" />
              </div>
              <span class="fader-label" aria-hidden="true">
                Signal
              </span>
            </div>
          </div>
          <div class="rack-jacks">
            <Jack port="level:in" />
          </div>
        </section>
        <section class="rack-module rack-module-wide" aria-labelledby="seq-title">
          <h3 id="seq-title">Sequencer</h3>
          <div class="rack-row">
            <label class="rack-play">
              <Switch checked={playing()} onCheckedChange={(on: boolean) => play(on)} />
              Play
            </label>
            <Knob label="Tempo" min={60} max={180} value={tempo()} onValueChange={setTempo} format={(v) => `${v} bpm`} />
          </div>
          <StepSequencer label="Pattern" value={steps()} onValueChange={(next: string[]) => setSteps(next)} current={current()} />
        </section>
      </PatchBay>
      <p class="rack-hint">
        Drag a cable from an out jack to an in jack. With the keyboard, focus an out jack, press Enter, choose an input with the arrow keys and press Enter again.
        Double-click a knob to reset it.
      </p>
    </div>
  )
}

export { StudioDevice, synth }
