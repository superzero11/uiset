#!/usr/bin/env bash
# Installs UISet beside shadcn/ui's components, as docs/installation.md says: a fresh Vite app
# from `shadcn init --base ui-sdk` with every shadcn/ui component, then every UISet item from
# the beside copy of the registry (scripts/registry-beside.ts), which puts them in
# components/uiset/. Checks that no file of the app or of shadcn/ui's changed and that every
# UISet file arrived, typechecks and builds with the template's own config, and checks a page
# that uses both in Chrome (scripts/install-test-shadcn-check.mjs), shadcn/ui's buttons inside a
# UISet root included.
#
#   scripts/install-test-shadcn.sh [workdir]
set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
work="${1:-$(mktemp -d)}"
port=5645
preview_port=5649
shadcn="shadcn@4.24.1"
mkdir -p "$work"

# A registry built for, and served from, this machine; the site's own build comes back after.
REGISTRY_URL="http://localhost:$port" pnpm --dir "$repo" -s registry:build >/dev/null
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$repo/public" >/dev/null 2>&1 &
pids=($!)
cleanup() {
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  pnpm --dir "$repo" -s registry:build >/dev/null || true
}
trap cleanup EXIT
registry="http://localhost:$port/r/beside"
for _ in $(seq 1 50); do curl -fs "$registry/uiset.json" >/dev/null && break; sleep 0.1; done
curl -fs "$registry/uiset.json" >/dev/null || { echo "no beside registry at $registry"; exit 1; }

echo "== a fresh app from shadcn init --base ui-sdk, with every shadcn/ui component"
cd "$work" && rm -rf app
npx -y "$shadcn" init --template vite --base ui-sdk --preset nova --name app --no-monorepo --yes </dev/null >/dev/null
cd app
npx -y "$shadcn" add --all --yes </dev/null >/dev/null
theirs="$work/theirs.sha"
find src -type f | sort | xargs shasum >"$theirs"
echo "   $(grep -c . "$theirs") files, $(ls src/components/ui | wc -l | tr -d ' ') in components/ui"

echo "== every UISet item, through components.json's @uiset"
node -e '
const fs = require("fs")
const config = JSON.parse(fs.readFileSync("components.json", "utf8"))
config.registries = { ...config.registries, "@uiset": `${process.argv[1]}/{name}.json` }
fs.writeFileSync("components.json", `${JSON.stringify(config, null, 2)}\n`)' "$registry"
# Every item in the registry, so a new item can't be left out. (A plain array: macOS bash 3.2.)
items=($(node -e 'for (const i of require(process.argv[1]).items) console.log(i.name)' "$repo/registry.json"))
[ "${#items[@]}" -gt 0 ] || { echo "no items in registry.json"; exit 1; }
for item in "${items[@]}"; do
  # One retry for a network hiccup. --overwrite, because in an app without server components
  # the CLI drops "use client" from a file when it comes as a dependency and keeps it when it's
  # added itself, then asks to overwrite UISet's own file. A clash with shadcn/ui's would
  # overwrite theirs, and the checksums below catch that.
  if ! out=$(npx -y "$shadcn" add "@uiset/$item" --yes --overwrite </dev/null 2>&1) &&
    ! out=$(npx -y "$shadcn" add "@uiset/$item" --yes --overwrite </dev/null 2>&1); then
    printf 'installing %s failed:\n%s\n' "$item" "$out"
    exit 1
  fi
done
shasum -c --quiet "$theirs" || { echo "UISet changed a file of the app or of shadcn/ui's"; exit 1; }
echo "   ${#items[@]} items; no file of the app or of shadcn/ui's changed"
node -e '
const fs = require("fs")
const dir = process.argv[1]
const wrong = []
let count = 0
// The CLI may drop "use client" (see above); everything else arrives as the registry has it.
const body = (text) => text.replace(/^"use client"\n+/, "")
for (const name of fs.readdirSync(dir)) {
  if (name === "registry.json") continue
  for (const file of JSON.parse(fs.readFileSync(`${dir}/${name}`, "utf8")).files ?? []) {
    count++
    const path = `src/components/uiset/${file.target.replace("@components/uiset/", "")}`
    if (!fs.existsSync(path)) wrong.push(`${path} (missing)`)
    else if (body(fs.readFileSync(path, "utf8")) !== body(file.content)) wrong.push(`${path} (differs)`)
  }
}
if (wrong.length) {
  console.log(`not as the registry has them: ${[...new Set(wrong)].join(", ")}`)
  process.exit(1)
}
console.log(`   every UISet file in components/uiset, as the registry has it (${count} in the items)`)' "$repo/public/r/beside"

echo "== a page with both, typechecked and built"
# Import every UISet item, so each one is bundled.
{
  for item in "${items[@]}"; do
    path=$(node -e 'const i = require(process.argv[1]).items.find((x) => x.name === process.argv[2]); const t = i.files[0].target ?? ""; console.log(t.startsWith("@ui/") ? t.slice(4).replace(/\.tsx?$/, "") : process.argv[2])' "$repo/registry.json" "$item")
    echo "import * as item_${item//-/_} from \"@/components/uiset/${path}\""
  done
  echo "export const allItems = [$(printf 'item_%s, ' "${items[@]//-/_}")]"
} >src/uiset-items.ts
cat >src/App.tsx <<'TSX'
import { allItems } from "./uiset-items"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { UISet } from "@/components/uiset/uiset"
import { Button as UISetButton } from "@/components/uiset/button"
import {
  Dialog as UISetDialog,
  DialogContent as UISetDialogContent,
  DialogTitle as UISetDialogTitle,
  DialogTrigger as UISetDialogTrigger,
} from "@/components/uiset/dialog"
import { DataGrid, type DataGridColumn } from "@/components/uiset/data-grid"
import { Stepper } from "@/components/uiset/stepper"

type Order = { id: string; customer: string; amount: number }
const orders: Order[] = [
  { id: "A-1", customer: "Ada", amount: 120 },
  { id: "A-2", customer: "Lin", amount: 80 },
]
const columns: DataGridColumn<Order>[] = [
  { id: "id", header: "Order", value: (o) => o.id },
  { id: "customer", header: "Customer", value: (o) => o.customer },
  { id: "amount", header: "Amount", type: "number", value: (o) => o.amount },
]

export default function App() {
  return (
    <main className="flex min-h-svh flex-col gap-6 p-6" data-items={allItems.length}>
      <section aria-label="shadcn/ui" className="flex gap-2">
        <a href="#docs">Docs</a>
        <Button>Save</Button>
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>Open shadcn/ui's dialog</DialogTrigger>
          <DialogContent>
            <DialogTitle>From shadcn/ui</DialogTitle>
          </DialogContent>
        </Dialog>
      </section>
      <UISet skin="base">
        <section aria-label="UISet" className="flex flex-col gap-4">
          <div className="flex gap-2">
            <UISetButton>Publish</UISetButton>
            <UISetDialog>
              <UISetDialogTrigger>Open UISet's dialog</UISetDialogTrigger>
              <UISetDialogContent>
                <UISetDialogTitle>From UISet</UISetDialogTitle>
              </UISetDialogContent>
            </UISetDialog>
          </div>
          <div role="group" aria-label="shadcn/ui inside UISet" className="flex gap-2">
            <Button variant="outline">Export</Button>
            <Button variant="ghost">More</Button>
          </div>
          <Stepper label="Setup" steps={[{ value: "account", label: "Account" }, { value: "plan", label: "Plan" }]} defaultValue="account" />
          <DataGrid label="Orders" rows={orders} columns={columns} getRowId={(o) => o.id} height="12rem" />
        </section>
      </UISet>
    </main>
  )
}
TSX
npm run -s build >"$work/build.log" 2>&1 || { tail -40 "$work/build.log"; exit 1; }
echo "   typechecked (tsc -b, the template's tsconfig) and built"

echo "== the page in Chrome"
npx vite preview --port "$preview_port" --strictPort >/dev/null 2>&1 &
pids+=($!)
for _ in $(seq 1 100); do curl -fs "http://localhost:$preview_port/" >/dev/null && break; sleep 0.1; done
node "$repo/scripts/install-test-shadcn-check.mjs" "http://localhost:$preview_port/" "$work/beside.png"
echo "install test passed: ${#items[@]} items beside shadcn/ui's components in $work/app"
