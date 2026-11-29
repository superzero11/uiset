// Builds @uiset/solid into solid/dist, then checks it as npm packs it.
//   - dist/*.js and dist/uiset.css: the compiled build (solid/vite.package.config.ts).
//   - dist/source: the source, JSX kept, for Solid's `solid` condition (solid/tsconfig.build.json),
//     at the repo's own paths so imports between solid/src and registry/ hold, with the CSS
//     the views reach copied beside it.
//
//   node scripts/solid-build.ts
import { execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { checkPackage } from "./solid-package-check.ts"
import { reached, viewFiles } from "./solid-package.ts"

const dist = "solid/dist"
const run = (command: string, args: string[]) => {
  try {
    execFileSync(command, args, { stdio: "pipe" })
  } catch (error) {
    const e = error as { stdout?: Buffer; stderr?: Buffer; message: string }
    console.error(String(e.stdout ?? "") + String(e.stderr ?? "") || e.message)
    console.error(`solid build: ${command} ${args.join(" ")} failed.`)
    process.exit(1)
  }
}
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path.split("\\").join("/")]
  })

rmSync(dist, { recursive: true, force: true })
// The package.json must be current before its files are checked against it.
run("node", ["scripts/solid-package.ts", "--check"])
run("pnpm", ["exec", "vite", "build", "--config", "solid/vite.package.config.ts"])
run("pnpm", ["exec", "tsc", "-p", "solid/tsconfig.build.json"])

// tsc writes no CSS: copy the stylesheets the views reach, at the same paths.
const all = [...walk("solid/src"), ...walk("registry/uiset/ui")]
const read = (path: string) => readFileSync(path, "utf8")
const { files } = reached((path) => (all.includes(path) ? read(path) : undefined), new Set(all), viewFiles(all))
const css = [...files].filter((path) => path.endsWith(".css"))
for (const path of css) {
  const to = join(dist, "source", path)
  mkdirSync(dirname(to), { recursive: true })
  copyFileSync(path, to)
}

// What npm would put in the tarball, then the checks on it.
const [packed] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: "solid", encoding: "utf8" })) as [
  { files: { path: string }[]; size: number; unpackedSize: number; entryCount: number },
]
const pkg = JSON.parse(read("solid/package.json"))
const problems = checkPackage(pkg, packed.files.map((file) => file.path), (path) => read(join("solid", path)))
if (problems.length) {
  for (const problem of problems.slice(0, 40)) console.error(`  ${problem}`)
  console.error(`solid build: ${problems.length} problem${problems.length === 1 ? "" : "s"} in the package.`)
  process.exit(1)
}
const kb = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`
console.log(`@uiset/solid ${pkg.version}: ${Object.keys(pkg.exports).length} exports, ${packed.entryCount} files (${css.length} stylesheets), ${kb(packed.size)} packed, ${kb(packed.unpackedSize)} unpacked.`)
