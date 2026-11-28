import type { ConnectDraft } from "@ui-sdk/core"
import type { JSX } from "@solidjs/web"
import { createParts, type PartProps } from "@ui-sdk/solid/primitive"
import { createSignal, For, omit, onSettled, Show } from "solid-js"
import { cablePath as sag, localPoint, type Point } from "../../registry/uiset/ui/studio/cables"
import { patchBay, type Cable, type PatchBayOptions } from "../../registry/uiset/ui/studio/patch-bay"
import "../../registry/uiset/ui/studio/patch-bay.css"

// The Studio kit's patch bay in Solid, as React's: the shared primitive (studio/patch-bay.ts)
// wires outputs to inputs by pointer, keyboard and agent; the cables are drawn over the jacks.

const parts = createParts(patchBay, { root: "div", jack: "button" })

const cableColor = (index: number) => ({ "--cable-color": `var(--uiset-cable-${(index % 5) + 1})` })

/** The cables, measured from the jacks' centers and kept in step as the bay resizes. */
function Cables(props: { state: { cables: Cable[]; connecting: ConnectDraft | null } }) {
  let svg: SVGSVGElement | undefined
  const [centers, setCenters] = createSignal<Record<string, Point>>({}, { ownedWrite: true })
  onSettled(() => {
    const root = svg?.parentElement
    if (!root || typeof ResizeObserver === "undefined") return
    const measure = () => {
      const next: Record<string, Point> = {}
      for (const jack of root.querySelectorAll<HTMLElement>("[data-port]")) {
        const rect = jack.getBoundingClientRect()
        next[jack.dataset.port!] = localPoint(root, rect.left + rect.width / 2, rect.top + rect.height / 2)
      }
      setCenters(next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    for (const jack of root.querySelectorAll("[data-port]")) observer.observe(jack)
    void document.fonts?.ready.then(measure)
    return () => observer.disconnect()
  })
  const drawn = () =>
    props.state.cables.flatMap((cable, index) => {
      const a = centers()[cable.from]
      const b = centers()[cable.to]
      return a && b ? [{ key: `${cable.from}>${cable.to}`, a, b, index }] : []
    })
  const draft = () => {
    const d = props.state.connecting
    const loose = d && centers()[d.from]
    const end = d && (d.to ? centers()[d.to] : { x: d.x, y: d.y })
    return loose && end ? { a: loose, b: end } : null
  }
  return (
    <svg
      ref={(el: SVGSVGElement) => {
        svg = el
      }}
      class="patch-bay-cables"
      aria-hidden="true"
    >
      <For each={drawn()} keyed={(c) => c.key}>
        {(c) => (
          <g class="patch-bay-cable" style={cableColor(c().index)}>
            <path d={sag(c().a, c().b)} />
            <circle cx={c().a.x} cy={c().a.y} r="5.5" />
            <circle cx={c().b.x} cy={c().b.y} r="5.5" />
          </g>
        )}
      </For>
      <Show when={draft()}>
        {(d) => (
          <g class="patch-bay-cable" data-draft="" style={cableColor(props.state.cables.length)}>
            <path d={sag(d().a, d().b)} />
            <circle cx={d().a.x} cy={d().a.y} r="5.5" />
            <circle cx={d().b.x} cy={d().b.y} r="5.5" />
          </g>
        )}
      </Show>
    </svg>
  )
}

type PatchBayProps = PatchBayOptions & Omit<PartProps<"div">, "children"> & { children: JSX.Element }

function PatchBay(props: PatchBayProps) {
  const rest = omit(props, "children", "class")
  return (
    <parts.Root class={["patch-bay", props.class].filter(Boolean).join(" ")} {...(rest as object)}>
      {/* A function of the state, so the cables follow it. Its top is the jacks' markup and one
          <svg>, which don't change, so it isn't built again (lint solid/part-children-once). */}
      {(state: { cables: Cable[]; connecting: ConnectDraft | null }) => (
        <>
          {props.children}
          <Cables state={state} />
        </>
      )}
    </parts.Root>
  )
}

type PatchBayJackProps = Omit<PartProps<"button">, "value"> & { port: string; label: string }

function PatchBayJack(props: PatchBayJackProps) {
  return <parts.Jack value={props.port} aria-label={props.label} {...(omit(props, "port", "label") as object)} />
}

export { PatchBay, PatchBayJack }
export type { Cable, PatchBayJackProps, PatchBayProps }
