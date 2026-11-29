import { expect, test } from "vitest"
import { checkPackage } from "../../scripts/solid-package-check"
import { reached } from "../../scripts/solid-package"

// scripts/solid-build.ts runs this on @uiset/solid's real tarball; here, on a small one.

const pkg = {
  types: "./dist/source/solid/src/uiset.d.ts",
  exports: {
    ".": { types: "./dist/source/solid/src/uiset.d.ts", solid: "./dist/source/solid/src/uiset.jsx", import: "./dist/uiset.js" },
    "./uiset.css": "./dist/uiset.css",
  },
  dependencies: { remend: "1.4.0" },
  peerDependencies: { "solid-js": "^2.0.0", "@ui-sdk/core": "0.1.0-beta.20" },
  devDependencies: { "solid-js": "2.0.3", "@ui-sdk/core": "0.1.0-beta.20", vitest: "4.0.0" },
}
const sound: Record<string, string> = {
  "package.json": "{}",
  "dist/uiset.js": `import { createSignal } from "solid-js"\nimport { words } from "./words-Ab12.js"`,
  "dist/words-Ab12.js": `import remend from "remend"`,
  "dist/uiset.css": `@layer uiset.base;`,
  "dist/source/solid/src/uiset.jsx": `import { installUISet } from "../../registry/uiset/ui/uiset/feedback"\nimport "../../registry/uiset/ui/uiset/uiset.css"\nexport const sample = \`import { x } from "./not-a-file"\``,
  "dist/source/solid/src/uiset.d.ts": `import type { JSX } from "solid-js"\nexport declare function UISet(): import("solid-js").JSX.Element`,
  "dist/source/registry/uiset/ui/uiset/feedback.js": `import { observe } from "@ui-sdk/core/observe"`,
  "dist/source/registry/uiset/ui/uiset/feedback.d.ts": `export declare function installUISet(): void`,
  "dist/source/registry/uiset/ui/uiset/uiset.css": `@import "@ui-sdk/core/web.css";\n@import "./skins/ink.css";`,
  "dist/source/registry/uiset/ui/uiset/skins/ink.css": `:root {}`,
}
const problems = (files: Record<string, string | undefined>, p: typeof pkg = pkg) => {
  const kept = Object.entries(files).filter((entry): entry is [string, string] => entry[1] !== undefined)
  const read = Object.fromEntries(kept)
  return checkPackage(p, Object.keys(read), (path) => read[path]!)
}

test("a sound package has no problems: its exports, relative imports and packages all found", () => {
  expect(problems(sound)).toEqual([])
})

test("an export whose file isn't packed", () => {
  expect(problems({ ...sound, "dist/uiset.css": undefined })).toEqual(['exports "./uiset.css" (default) names ./dist/uiset.css, which isn\'t in the tarball'])
})

test("a relative import that isn't packed, or that leaves the package", () => {
  expect(problems({ ...sound, "dist/source/registry/uiset/ui/uiset/skins/ink.css": undefined })).toEqual([
    'dist/source/registry/uiset/ui/uiset/uiset.css: "./skins/ink.css" isn\'t in the tarball',
  ])
  expect(problems({ ...sound, "dist/uiset.js": `import { x } from "../../registry/uiset/ui/uiset/feedback"` })).toEqual([
    'dist/uiset.js: "../../registry/uiset/ui/uiset/feedback" leaves the package',
  ])
})

test("a package the tarball imports but doesn't depend on, or only as a dev dependency", () => {
  expect(problems({ ...sound, "dist/words-Ab12.js": `import { marked } from "marked"` })).toEqual(["dist/words-Ab12.js: imports marked, which the package doesn't depend on"])
  expect(problems({ ...sound, "dist/words-Ab12.js": `import { vi } from "vitest"` })).toEqual(["dist/words-Ab12.js: imports vitest, a dev dependency only: the app won't have it"])
})

test("the walk the build copies stylesheets from follows a stylesheet's own @import", () => {
  const repo: Record<string, string> = {
    "solid/src/uiset.tsx": `import "../../registry/uiset/ui/uiset/uiset.css"`,
    "registry/uiset/ui/uiset/uiset.css": `@import "@ui-sdk/core/web.css" layer(uiset.base.sdk);\n@import "./skins/ink.css" layer(uiset.skin);`,
    "registry/uiset/ui/uiset/skins/ink.css": `:root {}`,
  }
  const found = reached((path) => repo[path], new Set(Object.keys(repo)), ["solid/src/uiset.tsx"])
  expect([...found.files].sort()).toEqual(["registry/uiset/ui/uiset/skins/ink.css", "registry/uiset/ui/uiset/uiset.css", "solid/src/uiset.tsx"])
  expect([...found.packages.keys()]).toEqual(["@ui-sdk/core"])
})
