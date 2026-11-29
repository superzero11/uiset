// Checks @uiset/solid as npm would pack it: every file its exports name is in the tarball,
// every relative import inside it finds its file without leaving the package, and every
// package it imports is one it depends on or takes as a peer (a dev dependency isn't
// installed for the app). scripts/solid-build.ts runs it on the real tarball's files.
import { posix } from "node:path"
import { importsOf, packageName } from "./solid-package.ts"

type Pkg = {
  types?: string
  exports: Record<string, string | Record<string, string>>
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

/** What's wrong with the package, by file: `files` are its tarball's paths, like `dist/switch.js`. */
export function checkPackage(pkg: Pkg, files: string[], read: (path: string) => string): string[] {
  const has = new Set(files)
  const problems: string[] = []
  const targets = Object.entries(pkg.exports).flatMap(([key, value]) =>
    typeof value === "string" ? [[key, "default", value]] : Object.entries(value).map(([condition, path]) => [key, condition, path]),
  )
  if (pkg.types) targets.push([".", "types (top level)", pkg.types])
  for (const [key, condition, path] of targets)
    if (!has.has(path!.replace(/^\.\//, ""))) problems.push(`exports "${key}" (${condition}) names ${path}, which isn't in the tarball`)

  const declared = { ...pkg.dependencies, ...pkg.peerDependencies }
  for (const file of files) {
    if (!/\.(js|jsx|css)$|\.d\.ts$/.test(file)) continue
    for (const { spec } of importsOf(file, read(file))) {
      if (spec.startsWith(".")) {
        const base = posix.normalize(posix.join(posix.dirname(file), spec))
        if (base.startsWith("..")) {
          problems.push(`${file}: "${spec}" leaves the package`)
          continue
        }
        const found = [base, `${base}.js`, `${base}.jsx`, `${base}.d.ts`, `${base.replace(/\.jsx?$/, "")}.d.ts`, `${base}/index.js`].some((path) => has.has(path))
        if (!found) problems.push(`${file}: "${spec}" isn't in the tarball`)
      } else if (!spec.startsWith("node:")) {
        const name = packageName(spec)
        if (name in declared) continue
        problems.push(
          pkg.devDependencies?.[name]
            ? `${file}: imports ${name}, a dev dependency only: the app won't have it`
            : `${file}: imports ${name}, which the package doesn't depend on`,
        )
      }
    }
  }
  return [...new Set(problems)]
}
