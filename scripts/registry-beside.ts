// Writes public/r/beside/: UISet's registry for a project that already has shadcn/ui's
// components in components/ui. The same items, but every file lands in components/uiset/, so
// UISet's button, select or dialog doesn't overwrite shadcn/ui's file of the same name (41 of
// them share one with shadcn/ui's UI SDK base). A project points `@uiset` at this copy in its
// components.json (docs/installation.md, "Beside shadcn/ui's components"). An item's files
// import each other relatively, so they work from the other folder unchanged.
//
//   node scripts/registry-beside.ts    # after `shadcn build` has written public/r
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"

export const BESIDE = "beside"

type File = { target?: string; [key: string]: unknown }
type Item = { files?: File[]; registryDependencies?: string[]; items?: Item[]; [key: string]: unknown }

/**
 * The item with each `@ui/` target moved to `@components/uiset/`, and each dependency on another
 * of UISet's items (`<base>/r/<name>.json`, `<name>` one of `names`) pointed at its copy here.
 * A registry index's `items` are moved the same way.
 */
export function beside(item: Item, names: ReadonlySet<string>): Item {
  const dependency = (url: string) => {
    const match = /^(.*)\/r\/([\w-]+)\.json$/.exec(url)
    return match && names.has(match[2]!) ? `${match[1]}/r/${BESIDE}/${match[2]}.json` : url
  }
  return {
    ...item,
    ...(item.files && {
      files: item.files.map((file) => (file.target?.startsWith("@ui/") ? { ...file, target: `@components/uiset/${file.target.slice(4)}` } : file)),
    }),
    ...(item.registryDependencies && { registryDependencies: item.registryDependencies.map(dependency) }),
    ...(item.items && { items: item.items.map((inner) => beside(inner, names)) }),
  }
}

if (import.meta.main) {
  const src = "public/r"
  const out = `${src}/${BESIDE}`
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out)
  const names = new Set(
    readdirSync(src)
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.slice(0, -".json".length)),
  )
  for (const name of names) {
    const item = JSON.parse(readFileSync(`${src}/${name}.json`, "utf8")) as Item
    writeFileSync(`${out}/${name}.json`, `${JSON.stringify(beside(item, names), null, 2)}\n`)
  }
  console.log(`${out}: ${names.size} items, every file in components/uiset/`)
}
