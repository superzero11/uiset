import { readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vite"
import { viewFiles } from "../scripts/solid-package.ts"

// @uiset/solid's compiled build, for tools that don't know Solid's `solid` export condition:
// one module per view, DOM output (it can't hydrate; apps that render on the server take the
// source), and every stylesheet in one uiset.css. scripts/solid-build.ts runs it, then writes
// the source beside it. The demo app is solid/vite.config.ts.
const root = fileURLToPath(new URL(".", import.meta.url))
const repo = join(root, "..")
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [relative(repo, path).split("\\").join("/")]
  })
const all = [...walk(join(repo, "solid/src")), ...walk(join(repo, "registry/uiset/ui"))]
const entry = Object.fromEntries(viewFiles(all).map((path) => [path.replace(/^solid\/src\//, "").replace(/\.tsx$/, ""), join(repo, path)]))

export default defineConfig({
  root,
  plugins: [solid()],
  logLevel: "warn",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    minify: false,
    lib: { entry, formats: ["es"], fileName: (_format, name) => `${name}.js`, cssFileName: "uiset" },
    // Peers and dependencies stay imports, for the app to install once.
    rolldownOptions: { external: (id) => !id.startsWith(".") && !id.startsWith("/") && !id.startsWith("\0") && !/^[a-zA-Z]:/.test(id) },
  },
})
