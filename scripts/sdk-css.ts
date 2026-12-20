// Writes registry/uiset/ui/uiset/sdk.css: UI SDK's default look (@ui-sdk/core's web.css, at the
// pinned version) for UISet's roots only. web.css styles every [data-slot] on the page and plain
// a, hr, code and kbd, so loading it for UISet's parts restyled everything else too: shadcn/ui's
// components beside UISet, an app's own links. Here its rules sit in @scope ([data-uiset]); its
// tokens (--ui-* custom properties only) stay on :root, where the skins read them, and its
// @keyframes stay global. Lint `content/sdk-css` refuses a stale copy.
//
//   node scripts/sdk-css.ts           # write it (pnpm registry:build runs it)
//   node scripts/sdk-css.ts --check   # exit 1 if it's stale
import { readFileSync, writeFileSync } from "node:fs"

export const SDK_CSS = "registry/uiset/ui/uiset/sdk.css"
export const WEB_CSS = "node_modules/@ui-sdk/core/dist/web.css"
export const CORE_PACKAGE = "node_modules/@ui-sdk/core/package.json"

const fail = (what: string) => {
  throw new Error(`@ui-sdk/core's web.css ${what}: check scripts/sdk-css.ts against it.`)
}

export function scopedSdkCss(web: string, version: string): string {
  const lines = web.replace(/\r\n/g, "\n").split("\n")
  if (lines[0] !== "@layer ui-sdk {" || !lines[1]?.startsWith("  :where(:root, :host) {")) fail("no longer opens with its tokens in @layer ui-sdk")
  const tokensEnd = lines.indexOf("  }", 2)
  if (tokensEnd < 0) fail("has no end to its token rule")
  const tokens = lines.slice(1, tokensEnd + 1)
  // Left global, so it may only set custom properties and color-scheme.
  const declarations = tokens.slice(1, -1).join("\n").replace(/\/\*[\s\S]*?\*\//g, "")
  const properties = [...declarations.matchAll(/(?:^|;)\s*([\w-]+)\s*:/g)].map((m) => m[1]!)
  if (!properties.length || properties.some((name) => !name.startsWith("--") && name !== "color-scheme"))
    fail("sets more than custom properties and color-scheme on :root")
  const body = lines.slice(tokensEnd + 1)
  while (body.length && body.at(-1)!.trim() === "") body.pop()
  if (body.pop() !== "}") fail("has more than one top-level block")
  let text = `${body.join("\n")}\n`
  if (/(^|[\s,(])(:root|html|body|:host)\b/m.test(text)) fail("styles :root, html, body or :host outside its token rule, which a scope can't reach")
  const frames: string[] = []
  text = text.replace(/^ {2}@keyframes [\w-]+ \{\n(?:.*\n)*? {2}\}\n/gm, (block) => {
    frames.push(block)
    return ""
  })
  const indented = text.replace(/^(?=.)/gm, "  ")
  return [
    `/* UI SDK's default look (@ui-sdk/core ${version}, web.css) for UISet's roots only. Generated`,
    "   by UISet: add the root again when UI SDK moves. */",
    "@layer ui-sdk {",
    ...tokens,
    `${frames.join("")}  @scope ([data-uiset]) {`,
    `${indented}  }`,
    "}",
    "",
  ].join("\n")
}

export const sdkCssText = (read: (path: string) => string | undefined) => {
  const web = read(WEB_CSS)
  const core = read(CORE_PACKAGE)
  if (web === undefined || core === undefined) return undefined
  return scopedSdkCss(web, (JSON.parse(core) as { version: string }).version)
}

if (import.meta.main) {
  const read = (path: string) => {
    try {
      return readFileSync(path, "utf8")
    } catch {
      return undefined
    }
  }
  const text = sdkCssText(read)
  if (text === undefined) {
    console.error(`${WEB_CSS} is missing: run pnpm install`)
    process.exit(1)
  }
  if (process.argv.includes("--check")) {
    if (read(SDK_CSS) !== text) {
      console.error(`${SDK_CSS} is stale: run node scripts/sdk-css.ts`)
      process.exit(1)
    }
  } else {
    writeFileSync(SDK_CSS, text)
    console.log(`${SDK_CSS}: UI SDK's web.css scoped to [data-uiset]`)
  }
}
