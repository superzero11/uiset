// The beside copy of the registry (scripts/registry-beside.ts): every file lands in
// components/uiset/, and dependencies on UISet's own items stay inside the copy.
import { expect, test } from "vitest"
import { beside } from "../../scripts/registry-beside"

const names = new Set(["uiset", "button", "data-grid"])

const grid = {
  $schema: "https://ui.shadcn.com/schema/registry-item.json",
  name: "data-grid",
  type: "registry:ui",
  dependencies: ["@ui-sdk/react@0.1.0-beta.26"],
  registryDependencies: ["https://uiset.dev/r/uiset.json", "http://localhost:5645/r/button.json", "https://example.com/r/chart.json", "utils"],
  files: [
    { path: "registry/uiset/ui/data-grid.tsx", type: "registry:ui", target: "@ui/data-grid.tsx", content: 'import { Button } from "./button"' },
    { path: "registry/uiset/ui/data-grid/grid.ts", type: "registry:ui", target: "@ui/data-grid/grid.ts", content: "" },
    { path: "registry/uiset/ui/notes.md", type: "registry:file", target: "~/notes.md", content: "" },
  ],
}

test("every @ui/ file lands in components/uiset/, keeping its folder", () => {
  const moved = beside(grid, names)
  expect(moved.files!.map((f) => f.target)).toEqual(["@components/uiset/data-grid.tsx", "@components/uiset/data-grid/grid.ts", "~/notes.md"])
  // The content isn't touched: imports between UISet's files are relative.
  expect(moved.files![0]!.content).toBe('import { Button } from "./button"')
})

test("a dependency on another UISet item points at its copy, on the same host", () => {
  expect(beside(grid, names).registryDependencies).toEqual([
    "https://uiset.dev/r/beside/uiset.json",
    "http://localhost:5645/r/beside/button.json",
    // Not one of UISet's items, so left alone.
    "https://example.com/r/chart.json",
    "utils",
  ])
})

test("everything else stays as it was", () => {
  const { files, registryDependencies, ...rest } = beside(grid, names)
  const { files: _f, registryDependencies: _r, ...original } = grid
  expect(rest).toEqual(original)
  expect(grid.files[0]!.target).toBe("@ui/data-grid.tsx")
})

test("a registry index moves each of its items", () => {
  const index = { name: "uiset", homepage: "https://uiset.dev", items: [grid, { name: "uiset", type: "registry:ui", files: [{ path: "x", type: "registry:ui", target: "@ui/uiset.tsx" }] }] }
  const moved = beside(index, names)
  expect(moved.items!.map((item) => item.files!.map((f) => f.target))).toEqual([
    ["@components/uiset/data-grid.tsx", "@components/uiset/data-grid/grid.ts", "~/notes.md"],
    ["@components/uiset/uiset.tsx"],
  ])
  expect(moved.homepage).toBe("https://uiset.dev")
})
