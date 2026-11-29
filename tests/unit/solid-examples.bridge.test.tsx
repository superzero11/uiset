import { render } from "@solidjs/testing-library"
import type { JSX } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import { beforeAll, expect, test } from "vitest"
import { exampleMetas } from "@/src/site/examples/meta"
import { Toaster } from "@/solid/src/toast"
import { UISet } from "@/solid/src/uiset"
import { settle } from "./solid-bridge"

// Every Solid example on the Components page (solid/demo/examples, the React docs pages'
// examples in Solid), one at a time: each component in it is named for an agent, as the React
// examples are. A component an agent can't name is one it can't find or tell apart.

// jsdom has no matchMedia: the IDE app asks it whether the screen is narrow. A wide one, here.
beforeAll(() => {
  window.matchMedia ??= ((media: string) => ({ matches: false, media, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as typeof window.matchMedia
})

const modules = import.meta.glob<{ default: () => JSX.Element }>("../../solid/demo/examples/*.tsx", { eager: true })
const agent = createAgent()

const ported = new Set(Object.keys(import.meta.glob("../../solid/src/**/*.tsx")).map((path) => path.replace("../../solid/src/", "").replace(".tsx", "")))

test("every React docs example whose items are all in Solid has its Solid twin", () => {
  const due = exampleMetas.filter((meta) => meta.items.every((item) => ported.has(item))).map((meta) => meta.slug)
  const missing = due.filter((slug) => !modules[`../../solid/demo/examples/${slug}.tsx`])
  expect(missing).toEqual([])
  expect(due.length).toBeGreaterThan(70)
})

for (const [path, module] of Object.entries(modules)) {
  const name = path.split("/").pop()!.replace(".tsx", "")
  test(`${name}: every component in it is named for agents`, async () => {
    const Example = module.default
    render(() => (
      <UISet>
        <Example />
        <Toaster />
      </UISet>
    ))
    await settle()
    const unnamed = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== "closed" && !entry.label?.trim())
      .map((entry) => entry.component)
    expect(unnamed).toEqual([])
  })
}
