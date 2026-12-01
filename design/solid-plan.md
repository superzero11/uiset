# Solid 2.0: the plan

Planned on 2026-11-24. Roadmap: Next 1, "Solid 2.0, natively". The owner's call: Solid comes
before the 0.7.0 release, and goes out with it, done and checked properly.

**Paused on 2026-11-25** by the owner, to release 0.7.0 first: 0.7.0 ships without
`@uiset/solid`, and the docs show the Solid work as a preview, not on npm. It resumes after
0.7.0, at the next kit, and ships complete in a later release. Where it stands is below.

## Where it stands (2026-11-25)

**Written and checked** (unit and agent-bridge tests, a mutation check, server rendering and
hydration, a quiet console, every control pressed, screenshots in six looks beside React's):

- Phases 0 to 2: the root, every component, forms and content.
- Phase 3, done (2026-11-29), all fourteen kits: chat, rich text, data grid, board, scheduler,
  canvas, IDE (with the IDE app template, from phase 4), mobile, terminal, Studio (resumed
  2026-11-28, after 0.7.0), the Agent Console, payments, address and the app shell.
  From the board on, each kit's browser tests are one body (`tests/e2e/<kit>-tests.ts`) run on
  React's page and on Solid's.
- Phase 4, done (2026-11-29), all twelve templates: the IDE app, checkout, invoice, pricing,
  auth, settings, dashboard, admin, inbox, chat app, project board and calendar app, each
  running React's browser tests (`tests/e2e/templates-tests.ts`) and agent tests.

**Left**, as `solid/to-port.json` lists it (lint `content/solid-parity`):

- Checks, done (2026-11-29): WebKit and Firefox pass Solid's 345 `@engine` tests, but for the
  Agent Console's and canvas's axe scans in Firefox, `fixme` as the payments and address scans
  are (they crash Playwright's Firefox page); axe runs in all six looks on every Solid kit
  page (`tests/e2e/solid/axe-looks.ts` for the six that had none); React's contrast tests for
  canvas, scheduler and terminal pass. Open: why those scans crash Firefox's page.
- Phase 5: the package itself, planned in [Phase 5](#phase-5-the-package) below; four
  decisions there wait for the owner.

**Each kit, as the last six were done:** `solid/src/<kit>.tsx` over the shared logic;
`solid/demo/examples/<kit>.tsx` (shown under the docs' Solid tab, so written as an app
would); `solid/<kit>.html` and `solid/demo/<kit>.tsx`; a server page in
`solid/demo/ssr/pages.tsx` and its line in `tests/unit/solid-examples.ssr.test.tsx`; the
home page link; off `to-port.json`. Tests: `tests/unit/solid-<kit>.test.tsx` and
`.bridge.test.tsx` with React's assertions; React's browser spec moved into a shared body
with a `Target`; `tests/e2e/solid/<kit>.spec.ts` with the shared tests, hydration, a quiet
console and a sweep. Then a mutation script, screenshots, and the docs: the kit page's
`## Solid` section, `docs/solid.md`, the changelog's preview note, the core skill's row and
HISTORY.

**Solid 2 lessons, each cost a failure:** a part's children go through a getter, not a
function (UI SDK issue 38, lint `solid/part-children-once`); writes apply at the next flush,
so tests `flush()`; don't read signals in an effect's apply; a write from `onSettled` needs
`ownedWrite`; the server runs cleanups too (guard browser APIs); a controlled value passed
to a part can tear (`EFFECT_RELAY_TEAR`), so keep state in the primitive or memo the parts; a
JSX prop builds its elements each time it's read, so one that's tested and drawn
(`<Show when={props.header}>{props.header}`) is built twice and the server's markup misses
hydration: take Show's value (`{(header) => header()}`) or memo it.

## What there is today

- Solid apps use `@uiset/web`, the Web Components build ([installation](../docs/installation.md)).
  Nothing in UISet is written in Solid.
- UI SDK's `@ui-sdk/solid` (0.1.0-beta.16, the version UISet pins) has the same 69 entries as
  `@ui-sdk/react`: all 55 components, `primitive` (`usePrimitive`, `usePart`), `agent`,
  `observe` and `history`. It takes `solid-js` and `@solidjs/web` 2.x; Solid 1 isn't supported.
- Solid 2.0.3 is `latest` on npm. The Vite plugin is `@solidjs/vite-plugin` 3.0.1 (Vite 8, which
  UISet has); tests use `@solidjs/testing-library` 1.0.0-rc.2. Solid 2 renames props helpers
  (`merge`, `omit`), and a part's props must stay reactive: no destructuring. Solid 2 is not
  Solid 1: `node_modules/solid-js/CHEATSHEET.md` and its `skills/` are the reference.

## What gets written

UISet's React layer is about 19,700 lines: 116 component and kit files (15,400) and 12
templates (4,300). Under it sit 85 shared TypeScript files (15,700 lines: kit models,
primitives, rules, formats, feedback, sound) and the CSS (tokens, base, five skins). React and
Web Components already share all of that; Solid will too. What's new is the Solid view of each
item, ported from React's (closest in shape: JSX and parts), plus demo pages and tests.

## Delivery: `@uiset/solid` on npm

The shadcn CLI copies React files and doesn't set up Solid projects, so the registry can't carry
Solid. The owner chose (2026-11-24) an npm package beside `@uiset/web`, same version and release:

- `@uiset/solid/<item>` entries (`@uiset/solid/data-grid`), the root `UISet` and `uiset.css`.
- The `solid` export condition serves the source (JSX for the app's compiler, so SolidStart's
  server rendering and hydration work); `import` serves a compiled build for other tools.
- Peers pinned exactly: `@ui-sdk/solid` and `@ui-sdk/core` at UISet's pin, `solid-js` and
  `@solidjs/web` ^2.0.0.

Each release then publishes two packages. The push check grows to cover both.

## In the repo

- `solid/`: its own Vite app (`pnpm solid:dev`, port 5650), like `web/`: `solid/src/<item>.tsx`,
  and demo pages that mirror the Web Components ones (`solid/content.html`, `board.html`, …).
- Imports from the shared files stay relative, as the registry's do.
- `solid/tsconfig.json` (JSX preserved for `solid-js`); the root config leaves `solid/` out.
- A Vitest project for `tests/unit/solid-*.test.tsx` with Solid's plugin; Playwright projects
  `solid`, `solid-webkit`, `solid-firefox` on port 5650.

## Order

Each phase ends checked (below), committed and shown in screenshots before the next starts.

0. **Foundation.** Packages, `solid/` app, test projects, the `UISet` root (skins, theme, sound,
   haptics, cues), the agent bridge harness, `docs/solid.md`, and a parity check: a lint rule
   listing every React item that has no Solid one yet, so nothing is left out silently.
1. **Components:** the 55 UI SDK components styled, and UISet's own parts (alert, stepper,
   search field, password rules, confirm button, …): about 90 files, on one Components page.
2. **Forms and content:** schema form, tag, phone and masked inputs, inline edit, upload,
   sortable list and tree, code block, table, chart, motion pieces.
3. **Kits, one at a time:** chat, rich text, data grid, charts, board, scheduler, canvas, IDE,
   mobile, terminal, Studio, Agent Console, payments, address.
4. **Templates:** all twelve, as in Web Components.
5. **The package and its release:** see [Phase 5](#phase-5-the-package) below (planned
   2026-11-29, after 0.7.1).

Phase 3 is most of the work: the data grid and IDE alone are 2,800 lines in React.

## Phase 5: the package

Planned 2026-11-29, after 0.7.1 went out with all fourteen kits and twelve templates in Solid
as a preview; revised the same day after reading UI SDK's Solid installation page, Solid's
Vite plugin docs and the last two community watches. The goal: `npm install @uiset/solid`
works in a fresh Solid 2 app, server rendering and hydration included, and the docs say so,
in one release with `@uiset/web`.

### Facts it rests on (checked 2026-11-29)

- **SolidStart for Solid 2 is the Vite plugin's start mode.** `@solidjs/vite-plugin` 3 (3.0.1
  here) has `solid({ start: true, ssr: true })`: the plugin owns the entries, dev server and
  build, streams server rendering, and builds `dist/client` and `dist/server/server.js`
  (`start: { nodeServer: true }` adds a Node server). `npm init solid@latest` with "Solid 2.0",
  or Solid's `solid-v2/bare`, `basic` and `fullstack` templates, start there. The
  `@solidjs/start` package itself is still Solid 1 (2.2.3 takes `solid-js` ^1.9); the first
  draft of this plan read that as "no SolidStart for Solid 2", which was wrong.
- **UI SDK's Solid installation page** ([ui-sdk.dev/docs/solid/installation](https://ui-sdk.dev/docs/solid/installation),
  the same in the installed docs) starts from that starter, uses `solid({ start: true })`, and
  needs `optimizeDeps: { exclude: ["@ui-sdk/core"] }` in Vite, or `@ui-sdk/solid`'s components
  throw in development. UISet's docs say the same.
- **Solid's way to publish a library** (the plugin's README, "Building a library"): JSX source
  under a `solid` export condition, before `import`; `import` is a compiled, client-only build
  for tools that don't know the condition; `solid-js` and `@solidjs/web` are peers. The plugin
  adds `solid` to Vite's conditions, keeps such packages out of pre-bundling and bundles them
  into the server build, so the app compiles them for the client, the server and hydration.
  No separate server build is needed. `tsc` with `jsx: "preserve"` writes the `.jsx` source
  and the `.d.ts` files in one step; CSS is copied beside them.
- `solid/src/` has 118 item files, `shell/` (internal) and 12 templates. They import 113 shared
  files from `registry/uiset/ui/` by relative path, CSS included, so the source can't ship as
  it sits. Third-party imports: `libphonenumber-js/min`, `unified`, `remark-parse`,
  `remark-gfm`, `remark-rehype`, `remend`; shiki through the shared code highlighter.
- **UI SDK moved on.** UISet pins beta.16 (2026-11-23). beta.20 came out 2026-11-29 and is
  `latest`. It fixes UISet's [#928](https://github.com/vercel-labs/ui/issues/928) (a press lost
  while a modal closes; `9dca5e2`, merged as #1510 for the duplicate #1498) and changes the
  agent bridge a lot: a step that changes nothing fails, a field's `errors` are messages in
  the snapshot, a checkbox group's checkboxes are its items, popups are named by their own
  `aria-label`. `@ui-sdk/solid` beta.20 mounts with less work. Since UISet pins exactly, a
  package on beta.16 fails to install beside `npm install @ui-sdk/solid` (which gets beta.20).
- The push check already covers `@uiset/solid` once a doc says `install @uiset/solid`
  (`scripts/lint/index.ts`). `content/solid-parity` refuses a dated release while
  `solid/to-port.json` lists anything once `solid/package.json` exists; the list is empty.

### What gets built

1. **`solid/package.json`**: `@uiset/solid`, MIT, `type: module`, `files: ["dist"]`,
   `sideEffects: ["**/*.css"]`, `prepublishOnly` running the build, as `web/package.json` does.
   - Peers: `@ui-sdk/solid` and `@ui-sdk/core` at UISet's exact pin; `solid-js` and
     `@solidjs/web` ^2.0.0; shiki optional, as in `@uiset/web`.
   - Dependencies at the root's exact versions: the six libraries above.
2. **Entries, generated, never hand-kept.** `scripts/solid-package.mjs` writes `exports` from
   the registry's item list (`scripts/registry.mjs`) for every item with a Solid file:
   `@uiset/solid` (the `UISet` root), `@uiset/solid/<item>`,
   `@uiset/solid/templates/<name>`, `@uiset/solid/uiset.css`. Each has `types`, `solid` and
   `import`, in that order. `shell/` stays internal. A lint rule fails when the exports are
   stale, as the registry's hook does.
3. **Two builds, as Solid documents:**
   - `solid`: `tsc` with `jsx: "preserve"` over `solid/src` and the shared files they reach,
     rooted at the repo so `dist/source/solid/src/…` and `dist/source/registry/uiset/ui/…`
     keep their relative imports; `.d.ts` beside each; the CSS copied in.
   - `import`: Vite library mode with `@solidjs/vite-plugin`, one module per entry, shared
     chunks, `solid-js` and `@solidjs/web` external. Client-only, so the docs say to use the
     `solid` condition (any Vite or SolidStart app does) for server rendering.
4. **CSS.** Source modules keep their CSS imports (copied beside them; Vite loads them). The
   compiled build writes one `dist/uiset.css`, which apps on the `import` build import once.
5. **`solid/README.md`** for npm's page: install, Vite's `optimizeDeps`, the root, one kit,
   server rendering with start mode, links.

### How it's checked

- **The tarball** (Vitest, `tests/unit/solid-package.test.ts`): `npm pack`, then every export
  resolves under `solid` and `import`, every file it names is in the tarball, no path escapes
  `dist/`, no dev dependency is imported, and the size is printed (`@uiset/web` is 386 kB
  packed). Mutation: drop an entry from the generator, the test fails.
- **A fresh start-mode app** (`scripts/install-test-solid.sh`, beside `install-test.sh`, which
  writes its app the same way): `solid({ start: true, ssr: true })` with UI SDK's
  `optimizeDeps`, the packed tarball and its peers from npm (Solid's latest 2.x, so a Solid
  release that breaks it shows before ours). A page uses the root, a component, the data grid
  and the checkout template. It typechecks, builds client and server, and serves the built
  server; Playwright (Chrome) loads it: streamed HTML, hydration with no console warnings, a
  press on each of the four, axe once.
- **A tool without the `solid` condition**: the same page bundled by esbuild from the
  `import` build, client-rendered in Chrome with `uiset.css`.
- **This repo keeps working from source**: the demo and tests still import `solid/src`; the
  package build joins `pnpm check` after the web build.
- **The release run**: the full suite in every browser (Firefox asked for first), both
  builds, both install tests, then the owner publishes both packages.

### Docs, site and skills (same commit as the code, as always)

- `docs/solid.md`: `npm install @uiset/solid` back (the push check then needs it on npm), the
  starter (`npm init solid@latest`, Solid 2.0), `optimizeDeps`, imports, CSS, server rendering
  in start mode, and the preview label (Decisions).
- `docs/installation.md` and every kit's and template's `## Solid` section: install from npm,
  not "use `@uiset/web` until then".
- What's new on the home page; CHANGELOG **Added** (the In progress Solid entries move there);
  the README; the core skill's Solid row; `pnpm registry:build` for the llms files and kit
  skills.

### Order, each step committed and checked before the next

0. **UI SDK beta.20 first, for all three** (React, Web Components, Solid): the agent tests
   its bridge changes touch (schema form, payments, data grid, board, scheduler, checkbox
   groups, any step that "changes nothing"), #928's repro checked against it, the docs' pin,
   and a heavy run once asked. Its own roadmap item; released with the package.
1. The generator, `solid/package.json` and the stale-exports lint rule, with tests. **Done
   (2026-11-29):** `scripts/solid-package.ts` writes the whole file (131 exports: the root
   and `./uiset`, 115 items, 12 templates, the CSS, `package.json`), its version from
   `@uiset/web`'s, and its packages by following every relative import from the views:
   peers `@ui-sdk/solid`, `@ui-sdk/core` (exact), `solid-js`, `@solidjs/web` (^2.0.0), shiki
   (optional); six dependencies; `private: true` until the release. `pnpm registry:build`
   runs it; lint `content/solid-package` refuses a stale file. Found on the way: `solid/` is
   also the demo's Vite root, and Solid's plugin finds what to compile in that root's
   `dependencies` and `devDependencies`, not its peers, so the peers are listed again as dev
   dependencies at the repo's versions (without them, `@ui-sdk/solid` was pre-bundled with
   React's JSX and the pages broke).
2. The source and compiled builds; the tarball test. **Done (2026-11-29):** `pnpm solid:build`
   (`scripts/solid-build.ts`) writes the compiled build (`solid/vite.package.config.ts`: a
   module per view, shared chunks, every package external, one `uiset.css`), then the source
   (`solid/tsconfig.build.json`: TypeScript 7 with `jsx: "preserve"`, `.jsx`, `.js` and
   `.d.ts` at the repo's paths) and the 39 stylesheets the views reach, `@import`s
   followed (uiset.css brings the tokens, base and skins that way). Then it checks the
   files `npm pack` would ship (`scripts/solid-package-check.ts`): every export's file,
   every relative import inside the package, every package imported declared (a dev
   dependency doesn't count). It found one: the invoice model's inferred return type was
   named through the repo's `@` alias in its declaration. 627 files, 932 kB packed
   (5.7 MB unpacked: declarations 2.4 MB, compiled JS and source about 1.2 MB each, CSS
   0.8 MB); `@uiset/web` is 386 kB. Smaller declarations can come later. `pnpm check`
   runs it after the web build.
3. Both install tests, and fixes to what they find (expect some: a package compiled by the
   app is new ground for UI SDK's Solid parts). **Done (2026-11-29):**
   `scripts/install-test-solid.sh` packs the package and installs it from the tarball, with
   its peers from npm, into a fresh start-mode app (`solid({ start: { nodeServer: true },
   ssr: true })`, UI SDK's `optimizeDeps`) and into a page esbuild bundles from the compiled
   build; `scripts/install-test-solid-check.mjs` checks both in Chrome. 13 checks, all pass
   on Solid 2.0.4 (newer than the repo's 2.0.3): the server's HTML, hydration with a quiet
   console, the styles, a switch, a select, a button, the data grid's keys, the checkout's
   quantity, axe; and on the esbuild page rendering, `uiset.css` and a switch. Nothing in
   the package needed fixing; the earlier steps had caught it (the Select's hydration, the
   skins' `@import`, the `@` alias). Mutation: without the `solid` condition the app's server
   takes the compiled build and stops ("Client-only API called on the server side"), and
   the test says so. About 30 seconds; it installs from npm, so it runs at a release, not in
   `pnpm check`.
4. Docs, README, skills, What's new, CHANGELOG. **Done (2026-11-29):** `docs/solid.md` has the
   install again (Solid's starter, then `@uiset/solid` with `@ui-sdk/solid` and
   `@ui-sdk/core` at the pin), start mode with UI SDK's `optimizeDeps`, and when to take the
   compiled build and `uiset.css`; the 15 kit and template pages, installation, the
   introduction, the Web Components guide, the README, the docs index, the site's Solid tab
   and the core skill say how to install it, still a preview; CHANGELOG **Added** folds the
   in-progress Solid entries into one; What's new has "UISet for Solid 2" dated 2026-11-29
   (move it to the release's date). The push check now refuses until npm has both packages
   on beta.20. The control sweep of the changed pages was stopped by the memory guard (free
   17%) three times; it runs in the release's full suite.
5. **The release, 0.8.0** (planned for 2026-11-30, the owner's call), `@uiset/web` and
   `@uiset/solid` together. **Done (2026-12-01):** both on npm at 0.8.0; the run and its
   fixes are in HISTORY.md's decision log, 2026-12-01.

   **Prepare (about 15 minutes, light).**
   - `private: true` off in `scripts/solid-package.ts`; `web/package.json` to 0.8.0; then
     `node scripts/solid-package.ts`, so `@uiset/solid` follows at 0.8.0.
   - CHANGELOG: `## Unreleased` becomes `## 0.8.0 (date)`, "On UI SDK `0.1.0-beta.20`".
   - What's new: "UISet for Solid 2" takes the release's date (lint `content/whats-new`).
   - Roadmap: UI SDK beta.20 and Solid move to shipped; HISTORY "Release 0.8.0, prepared".
   - `pnpm registry:build`, lint, typecheck; commit.

   **Make room, then ask for the heavy run.** The memory guard stopped every browser run on
   2026-11-29 at 17% free, with the dev servers and the browser pane closed: before it, stop
   them again and, if the owner can, close other apps.

   **The heavy run, one thing at a time (about 3.5 to 4 hours).**
   - Lint, typecheck, unit (about 1,650); `pnpm web:build`; `pnpm solid:build` (checks the
     packed tarball).
   - Chrome: React (`chromium`, about 100 minutes at 2 workers; it presses every control on
     every page, so it includes the sweep the guard deferred, item 2), `web` (5), `solid` (8).
   - WebKit: React (`webkit`, about 55 minutes at 1 worker), `web-webkit` (6), and
     `solid-webkit` (about 25), which hasn't run since beta.20 and the 13 Solid wrappers
     changed (item 1).
   - Firefox, only once the owner says so: `scripts/test-firefox-docker.sh` for `firefox`
     and `web-firefox`, then `PROJECTS=solid-firefox` (item 1).
   - New tests' first runs and mutations: the indicator and the long word (`motion.spec.ts`,
     `components.spec.ts`); each fails with its CSS taken out.
   - Failures rerun once at 1 worker; real ones fixed and their specs run again.

   **Install tests (about 2 minutes).** `scripts/install-test.sh` (every registry item in a
   fresh React app) and `scripts/install-test-solid.sh` on the 0.8.0 tarball (item 4).

   **Publish (the owner), then push.** `npm login`, then `npm publish` in `web/` and in
   `solid/` (each builds first). Wait until npm lists both at 0.8.0 with beta.20 peers; then
   `pnpm lint --push` passes, and the push (the owner's go-ahead) deploys uiset.dev. Check
   the live `/docs/solid` and the registry, then HISTORY's publish entry.

   **After it, not in it:** a UI SDK issue for the Solid ToggleGroup tear (the owner's
   yes), smaller declarations, why 39 Firefox axe scans crash its page.

### Decisions for the owner

- **UI SDK first.** Move to beta.20 before the package (recommended: it fixes #928, and an
  exact pin on beta.16 fails beside a fresh `@ui-sdk/solid`), or ship the package on beta.16
  and move after.
- **Version.** 0.8.0 for both packages (recommended; the 2026-11-24 plan says one version),
  or `@uiset/solid` starting at 0.1.0 on its own.
- **Builds.** Source plus the compiled client build, as Solid documents (recommended), or the
  source alone (Vite and start-mode apps only).
- **"Preview."** Keep the label while Solid 2, `@ui-sdk/solid` and Solid's testing library
  are this new (recommended), or drop it once the install tests pass.

### Risks

- Hydration across a package boundary is new for UI SDK's Solid parts; the start-mode install
  test is where it shows, and problems go upstream with a test.
- `dist/source` repeats shared code `@uiset/web` bundles: two copies in an app using both.
- Solid 2 moves fast (`@solidjs/web` 2.0.3 to 2.0.4 this week), and so does UI SDK (four betas
  in six days): peers stay ^2.0.0 for Solid, exact for UI SDK, and each release moves the pin.

## Checked properly

For every Solid item, as for React and Web Components:

- **Behavior** in Vitest through UI SDK's agent bridge: named for agents, an agent test, and
  the same assertions as its React test (shared test bodies where the item's are alike).
- **A mutation check** on anything Solid does itself.
- **axe** in all five skins and their schemes, on its demo page.
- **Every control pressed** on every Solid page (`controls.spec.ts` gets the Solid pages).
- **Server rendering:** each item renders with `@solidjs/web`'s server renderer and hydrates
  with no warnings.
- **Engines:** `@engine` tests in WebKit and Firefox, as today.
- **By eye:** screenshots of each phase in every skin and scheme, beside React's.

## Docs, site and skills

- `docs/solid.md`: install, the root, imports, server rendering, agents. Every kit's and
  component's page gets its Solid usage beside React's; installation points Solid to it.
- The site's code tabs get Solid; What's new, the README and the core skill say Solid.
- Kit skills: Solid sections in their references.

## Unknowns

- Solid 2.0 is a week old and the testing library a release candidate: problems found go to
  their projects or UI SDK with a test, and are noted in HISTORY.md.
- `@ui-sdk/solid` is less used than React's; differences from React found in tests go upstream.
- Pushes wait for `@uiset/web` 0.7.0 on npm (the push check), so this work stays local until
  the release. A backup branch could be allowed by checking only pushes to `main`.
