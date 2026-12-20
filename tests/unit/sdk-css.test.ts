// scripts/sdk-css.ts: UI SDK's web.css, scoped to UISet's roots.
import { readFileSync } from "node:fs"
import { expect, test } from "vitest"
import { scopedSdkCss, SDK_CSS, WEB_CSS } from "../../scripts/sdk-css"

const web = `@layer ui-sdk {
  :where(:root, :host) {
    /* a comment */
    color-scheme: light dark;
    --ui-background: light-dark(
      oklch(1 0 0),
      oklch(0.145 0 0)
    );
  }
  [data-slot="button"] {
    cursor: pointer;
  }
  a {
    color: inherit;
  }
  @keyframes ui-spin {
    to {
      rotate: 1turn;
    }
  }
  @media (pointer: coarse) {
    [data-slot="slider-thumb"] {
      inline-size: 2.75rem;
    }
  }
}
`

test("every rule but the tokens and the keyframes sits in @scope ([data-uiset])", () => {
  const css = scopedSdkCss(web, "0.1.0-beta.26")
  const scope = css.indexOf("@scope ([data-uiset]) {")
  expect(scope).toBeGreaterThan(0)
  expect(css.indexOf(":where(:root, :host)")).toBeLessThan(scope)
  expect(css.indexOf("@keyframes ui-spin")).toBeLessThan(scope)
  for (const rule of ['[data-slot="button"]', "\n    a {", "@media (pointer: coarse)"]) expect(css.indexOf(rule)).toBeGreaterThan(scope)
  expect(css).toContain("@ui-sdk/core 0.1.0-beta.26")
  // Balanced: as many closing braces as opening ones.
  expect(css.split("{").length).toBe(css.split("}").length)
})

test("a web.css it doesn't know fails loudly instead of scoping it wrong", () => {
  expect(() => scopedSdkCss(web.replace("@layer ui-sdk {", "@layer other {"), "x")).toThrow(/tokens/)
  expect(() => scopedSdkCss(web.replace("color-scheme: light dark;", "color: red;"), "x")).toThrow(/custom properties/)
  expect(() => scopedSdkCss(web.replace("  a {", "  :root a {"), "x")).toThrow(/scope can't reach/)
  expect(() => scopedSdkCss(`${web}@layer more {}\n`, "x")).toThrow(/more than one/)
})

test("the committed sdk.css is today's web.css, scoped", () => {
  const version = (JSON.parse(readFileSync("node_modules/@ui-sdk/core/package.json", "utf8")) as { version: string }).version
  expect(readFileSync(SDK_CSS, "utf8")).toBe(scopedSdkCss(readFileSync(WEB_CSS, "utf8"), version))
})
