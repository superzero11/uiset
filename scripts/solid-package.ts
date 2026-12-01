// Writes solid/package.json, the @uiset/solid package, from the repo: one entry per Solid view
// (solid/src/<item>.tsx beside registry/uiset/ui/<item>.tsx), and the packages those views
// and the shared files they import reach for. Nothing in it is kept by hand, so an item or an
// import can't be missed; lint `content/solid-package` refuses a stale file.
//
//   node scripts/solid-package.ts           # write it
//   node scripts/solid-package.ts --check   # exit 1 if it's stale
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { join, posix } from "node:path"

const OUT = "solid/package.json"

/** The Solid views that have a React one: `uiset`, `button`, `templates/auth`. */
function views(files: string[]) {
  const react = new Set(files.flatMap((path) => /^registry\/uiset\/ui\/((?:templates\/)?[\w-]+)\.tsx$/.exec(path)?.[1] ?? []))
  return files
    .flatMap((path) => /^solid\/src\/((?:templates\/)?[\w-]+)\.tsx$/.exec(path)?.[1] ?? [])
    .filter((name) => react.has(name))
    .sort()
}

// The build (phase 5, step 2) writes the source, JSX kept, under dist/source at the repo's own
// paths, so relative imports between solid/src and registry/ hold; and a compiled build per entry.
const entry = (name: string) => ({
  types: `./dist/source/solid/src/${name}.d.ts`,
  solid: `./dist/source/solid/src/${name}.jsx`,
  import: `./dist/${name}.js`,
})

const IMPORT = /(?:^|[\s;])(?:import|export)\s+(type\s+)?(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g
// A stylesheet's own imports: uiset.css brings the tokens, the base and every skin this way.
const CSS_IMPORT = /@import\s+(?:url\(\s*)?["']([^"']+)["']/g

/** A file's imports: TypeScript and JavaScript (`import`, `export … from`, `import()`) or CSS `@import`. */
export function importsOf(path: string, source: string) {
  // Template strings and comments can hold code that isn't imported, like the IDE's sample files.
  const text = source.replace(/`(?:\\[\s\S]|[^`\\])*`/g, "``").replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "$1")
  return path.endsWith(".css")
    ? [...text.matchAll(CSS_IMPORT)].map((m) => ({ spec: m[1]!, typeOnly: false }))
    : [...text.matchAll(IMPORT)].map((m) => ({ spec: m[2] ?? m[3]!, typeOnly: Boolean(m[1]) }))
}

/** The package an import names: `@ui-sdk/solid` for `@ui-sdk/solid/button`. */
export const packageName = (spec: string) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]!)

/**
 * What the views reach, following their relative imports through the repo: the packages, each
 * with a file that imports it, and the repo's files (TypeScript and CSS) the package is built from.
 */
export function reached(read: (path: string) => string | undefined, files: Set<string>, starts: string[]) {
  const found = new Map<string, string>()
  const seen = new Set<string>()
  const resolve = (from: string, spec: string) => {
    const base = posix.normalize(posix.join(posix.dirname(from), spec.replace(/\?.*$/, "")))
    return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find((path) => files.has(path))
  }
  const visit = (path: string) => {
    if (seen.has(path) || !path.match(/\.(tsx?|css)$/)) return
    seen.add(path)
    for (const { spec, typeOnly } of importsOf(path, read(path) ?? "")) {
      if (typeOnly) continue // a type-only import brings nothing at runtime
      if (spec.startsWith(".")) {
        const next = resolve(path, spec)
        if (!next) throw new Error(`${path}: "${spec}" isn't a file in the repo`)
        visit(next)
      } else if (!spec.startsWith("node:")) {
        const name = packageName(spec)
        if (!found.has(name)) found.set(name, path)
      }
    }
  }
  for (const start of starts) visit(start)
  return { packages: found, files: seen }
}

/** The views' files: `solid/src/<name>.tsx` for each Solid view with a React one. */
export const viewFiles = (all: string[]) => views(all).map((name) => `solid/src/${name}.tsx`)

type Json = Record<string, unknown>

/** solid/package.json as it should be, from the repo's files. */
export function solidPackage(read: (path: string) => string | undefined, all: string[]): Json {
  const root = JSON.parse(read("package.json")!) as { dependencies: Record<string, string>; devDependencies: Record<string, string> }
  const web = JSON.parse(read("web/package.json")!) as { version: string; peerDependencies: Record<string, string> }
  const pinned = { ...root.devDependencies, ...root.dependencies }
  const names = views(all)
  const files = new Set(all)
  const { packages } = reached(read, files, viewFiles(all))

  const peers: Record<string, string> = {}
  const dependencies: Record<string, string> = {}
  for (const [name, from] of [...packages].sort(([a], [b]) => a.localeCompare(b))) {
    if (name === "solid-js" || name === "@solidjs/web") peers[name] = "^2.0.0"
    else if (name.startsWith("@ui-sdk/")) peers[name] = pinned[name] ?? fail(`${from} imports ${name}, which package.json doesn't pin`)
    // Code blocks highlight with shiki when the app has it, as in @uiset/web.
    else if (name === "shiki") peers[name] = web.peerDependencies.shiki ?? fail("web/package.json has no shiki peer")
    else dependencies[name] = root.dependencies[name] ?? fail(`${from} imports ${name}, which isn't in package.json's dependencies`)
  }

  const exports: Json = { ".": entry("uiset") }
  for (const name of names) exports[`./${name}`] = entry(name)
  exports["./uiset.css"] = "./dist/uiset.css"
  exports["./package.json"] = "./package.json"

  return {
    name: "@uiset/solid",
    // One version with @uiset/web: they're released together.
    version: web.version,
    description: "UISet's skins, components, kits and templates for Solid 2, written in Solid on UI SDK's @ui-sdk/solid.",
    license: "MIT",
    type: "module",
    homepage: "https://uiset.dev/docs/solid",
    repository: { type: "git", url: "git+https://github.com/superzero11/uiset.git", directory: "solid" },
    bugs: "https://github.com/superzero11/uiset/issues",
    keywords: ["ui-sdk", "solid", "solidjs", "design-system", "themes", "data-grid", "chat", "rich-text", "accessibility", "ai-agents"],
    files: ["dist"],
    sideEffects: ["**/*.css", "./dist/source/solid/src/uiset.jsx", "./dist/uiset.js"],
    types: entry("uiset").types,
    exports,
    scripts: { prepublishOnly: "cd .. && pnpm solid:build" },
    peerDependencies: peers,
    ...(peers.shiki ? { peerDependenciesMeta: { shiki: { optional: true } } } : {}),
    dependencies,
    // The peers at the versions they're built and tested with. solid/ is also the Solid demo's
    // Vite root, and Solid's plugin finds the packages to compile (not pre-bundle) among the
    // root package.json's dependencies and devDependencies: as peers alone, @ui-sdk/solid was
    // pre-bundled with React's JSX ("React is not defined").
    devDependencies: Object.fromEntries(Object.keys(peers).sort().map((name) => [name, pinned[name] ?? fail(`package.json doesn't pin ${name}`)])),
    // npm takes a new scoped package as private without it: 0.8.0's first publish got E402.
    publishConfig: { access: "public" },
  }
}

function fail(message: string): never {
  throw new Error(`solid/package.json: ${message}`)
}

export const solidPackageText = (read: (path: string) => string | undefined, all: string[]) => `${JSON.stringify(solidPackage(read, all), null, 2)}\n`

/** Every file under these folders, as repo paths. */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path.split("\\").join("/")]
  })
}

if (import.meta.main) {
  const all = ["package.json", "web/package.json", ...walk("solid/src"), ...walk("registry/uiset/ui")]
  const read = (path: string) => {
    try {
      return readFileSync(path, "utf8")
    } catch {
      return undefined
    }
  }
  const text = solidPackageText(read, all)
  if (process.argv.includes("--check")) {
    if (read(OUT) !== text) {
      console.error(`${OUT} is stale: run node scripts/solid-package.ts`)
      process.exit(1)
    }
  } else {
    writeFileSync(OUT, text)
    const pkg = JSON.parse(text) as { exports: object; peerDependencies: object; dependencies: object }
    console.log(`${OUT}: ${Object.keys(pkg.exports).length} exports, peers ${Object.keys(pkg.peerDependencies).join(", ")}; dependencies ${Object.keys(pkg.dependencies).join(", ")}`)
  }
}
