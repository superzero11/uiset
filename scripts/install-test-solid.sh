#!/usr/bin/env bash
# Installs @uiset/solid, packed from this repo, into two fresh apps from npm, and checks each in
# Chrome (scripts/install-test-solid-check.mjs). Proves the package works outside this repo.
#
#   1. A Solid 2 app in start mode with server rendering (@solidjs/vite-plugin's
#      `start: true, ssr: true`, what `npm init solid@latest` makes for Solid 2.0): it takes the
#      `solid` condition, typechecks, builds, serves its server build, and hydrates.
#   2. A page esbuild bundles, which doesn't know the `solid` condition: it takes the compiled
#      build and uiset.css, and renders in the browser.
#
#   scripts/install-test-solid.sh [workdir]
set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
work="${1:-$(mktemp -d)}"
ssr_port=5660
plain_port=5661
mkdir -p "$work"
pin() { node -p "require('$repo/package.json').devDependencies['$1'] ?? require('$repo/package.json').dependencies['$1']"; }
sdk_solid="$(pin @ui-sdk/solid)"
sdk_core="$(pin @ui-sdk/core)"

echo "== build and pack @uiset/solid"
pnpm --dir "$repo" -s solid:build
rm -f "$work"/uiset-solid-*.tgz
(cd "$repo/solid" && npm pack --ignore-scripts --silent --pack-destination "$work" >/dev/null)
tarball="$(ls "$work"/uiset-solid-*.tgz)"
echo "   $(basename "$tarball")"

pids=()
cleanup() { for pid in "${pids[@]:-}"; do kill "$pid" 2>/dev/null || true; done; }
trap cleanup EXIT

# ---------------------------------------------------------------- 1. start mode, server-rendered
app="$work/start-app"
rm -rf "$app" && mkdir -p "$app/src"
cd "$app"
cat > package.json <<JSON
{
  "name": "uiset-solid-install-test",
  "private": true,
  "type": "module",
  "scripts": { "build": "tsc --noEmit && vite build" },
  "dependencies": {
    "@uiset/solid": "file:$tarball",
    "@ui-sdk/solid": "$sdk_solid",
    "@ui-sdk/core": "$sdk_core",
    "solid-js": "^2.0.0",
    "@solidjs/web": "^2.0.0"
  },
  "devDependencies": { "vite": "^8.0.0", "@solidjs/vite-plugin": "^3.0.0", "typescript": "^7.0.0" }
}
JSON
cat > tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "jsxImportSource": "@solidjs/web",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["vite/client"]
  },
  "include": ["src"]
}
JSON
cat > vite.config.ts <<'TS'
import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [solid({ start: { nodeServer: true }, ssr: true })],
  // UI SDK's Solid installation page: one copy of the core.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
})
TS
cat > src/Document.tsx <<'TSX'
import type { JSX } from "@solidjs/web"
import { HydrationScript } from "@solidjs/web"

export default function Document(props: { children?: JSX.Element }) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>UISet install test</title>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  )
}
TSX
cat > src/App.tsx <<'TSX'
import { createSignal } from "solid-js"
import { UISet } from "@uiset/solid"
import { Button } from "@uiset/solid/button"
import { DataGrid, type DataGridColumn } from "@uiset/solid/data-grid"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@uiset/solid/select"
import { Switch } from "@uiset/solid/switch"
import { CheckoutTemplate } from "@uiset/solid/templates/checkout"

type Task = { id: string; title: string; points: number }
const columns: DataGridColumn<Task>[] = [
  { id: "title", header: "Task", value: (t) => t.title, width: 240 },
  { id: "points", header: "Points", type: "number", value: (t) => t.points, width: 100 },
]
const tasks: Task[] = [
  { id: "t1", title: "Ship the invoice export", points: 5 },
  { id: "t2", title: "Fix the login redirect", points: 2 },
  { id: "t3", title: "Rate-limit the public API", points: 8 },
]

export default function App() {
  const [saved, setSaved] = createSignal(0)
  return (
    <UISet skin="base" theme="light">
      <main>
        <h1>UISet, installed</h1>
        <section aria-label="Parts">
          <Switch aria-label="Email me a summary" />
          <Select name="region" defaultValue="na">
            <SelectLabel>Region</SelectLabel>
            <SelectTrigger />
            <SelectContent>
              <SelectItem value="na">North America</SelectItem>
              <SelectItem value="eu">Europe</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => setSaved(saved() + 1)}>Save</Button>
          <p>Saved {saved()} times</p>
        </section>
        <DataGrid label="Sprint tasks" rows={tasks} columns={columns} getRowId={(t) => t.id} height="12rem" />
        <CheckoutTemplate contentElement="div" />
      </main>
    </UISet>
  )
}
TSX
echo "== start-mode app: install, typecheck, build"
npm install --no-audit --no-fund --loglevel=error
version() { node -p "JSON.parse(require('fs').readFileSync('node_modules/$1/package.json', 'utf8')).version"; }
echo "   solid-js $(version solid-js), @solidjs/web $(version @solidjs/web), @ui-sdk/solid $(version @ui-sdk/solid), vite $(version vite)"
npm run -s build
PORT=$ssr_port node dist/server/node.js >"$work/start-app.log" 2>&1 &
pids+=($!)
up() { for _ in $(seq 1 50); do curl -fs "$1" >/dev/null && return 0; sleep 0.2; done; return 1; }
if ! up "http://localhost:$ssr_port/"; then
  echo "The start-mode app's server didn't answer. Its log:"
  tail -20 "$work/start-app.log"
  exit 1
fi

# ---------------------------------------------------------------- 2. esbuild, the compiled build
plain="$work/esbuild-page"
rm -rf "$plain" && mkdir -p "$plain/out"
cd "$plain"
cat > package.json <<JSON
{
  "name": "uiset-solid-install-test-esbuild",
  "private": true,
  "type": "module",
  "dependencies": {
    "@uiset/solid": "file:$tarball",
    "@ui-sdk/solid": "$sdk_solid",
    "@ui-sdk/core": "$sdk_core",
    "solid-js": "^2.0.0",
    "@solidjs/web": "^2.0.0"
  },
  "devDependencies": { "esbuild": "^0.28.0" }
}
JSON
# No JSX: esbuild can't compile Solid's. The app builds its tree with createComponent.
cat > entry.js <<'JS'
import { createComponent, render } from "@solidjs/web"
import { UISet } from "@uiset/solid"
import { Button } from "@uiset/solid/button"
import { Switch } from "@uiset/solid/switch"
import "@uiset/solid/uiset.css"

render(
  () =>
    createComponent(UISet, {
      skin: "base",
      theme: "light",
      get children() {
        return [createComponent(Switch, { "aria-label": "Email me a summary" }), createComponent(Button, { children: "Save" })]
      },
    }),
  document.getElementById("app"),
)
JS
cat > out/index.html <<'HTML'
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>UISet install test, esbuild</title>
    <link rel="icon" href="data:," />
    <link rel="stylesheet" href="./entry.css" />
  </head>
  <body>
    <main id="app"></main>
    <script type="module" src="./entry.js"></script>
  </body>
</html>
HTML
echo "== esbuild page: install, bundle"
npm install --no-audit --no-fund --loglevel=error
npx esbuild entry.js --bundle --format=esm --outdir=out --log-level=warning
python3 -m http.server "$plain_port" --bind 127.0.0.1 --directory out >/dev/null 2>&1 &
pids+=($!)
up "http://localhost:$plain_port/" || { echo "The esbuild page's server didn't answer."; exit 1; }

echo "== check both in Chrome"
cd "$repo"
node scripts/install-test-solid-check.mjs "http://localhost:$ssr_port/" "http://localhost:$plain_port/"
