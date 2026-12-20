import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { expect, test } from "vitest"
import { noImportant } from "../../scripts/lint/rules/code.ts"
import { SDK_CSS } from "../../scripts/sdk-css.ts"

// UISet's own CSS: sdk.css is UI SDK's web.css, copied by scripts/sdk-css.ts, and base.css
// overrides what these rules forbid in it.
const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (path === SDK_CSS) return []
    return statSync(path).isDirectory() ? cssFiles(path) : path.endsWith(".css") ? [path] : []
  })

// --ui-ring is the soft halo around a focused field, a translucent tint; it can't carry a
// focus outline at 3:1. Outlines use --ui-ring-border, as base.css does.
test("focus outlines use the ring border color, never the translucent halo", () => {
  const offenders = cssFiles("registry").flatMap((file) =>
    readFileSync(file, "utf8")
      .split("\n")
      .map((line, i) => ({ file, line: i + 1, text: line.trim() }))
      .filter(({ text }) => /outline[^:]*:[^;]*var\(--ui-ring\)/.test(text)),
  )
  expect(offenders).toEqual([])
})

// Layers keep skins nestable; only the reduced-motion reset may use !important. The lint
// rule reads which block each one sits in (a window of text before it once overran).
test("no !important outside the reduced-motion reset", () => {
  const offenders = cssFiles("registry").flatMap((file) => {
    const lines = readFileSync(file, "utf8").split("\n")
    return noImportant
      .check(lines.join("\n"), file)
      .filter((found) => !lines[found.line - 2]?.includes(`lint-ignore ${noImportant.id}:`))
      .map((found) => `${file}:${found.line}`)
  })
  expect(offenders).toEqual([])
})
