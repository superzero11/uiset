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
- Phase 5: the package itself, planned in [Phase 5](#phase-5-the-package) below; five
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
as a preview. The goal: `npm install @uiset/solid` works in a fresh Solid 2 app, server
rendering and hydration included, and the docs say so, in one release with `@uiset/web`.

### Facts it rests on (checked 2026-11-29)

- `solid/src/` has 118 item files, `shell/` (icons and helpers, internal) and 12 templates. They
  import 113 shared files from `registry/uiset/ui/` by relative path (`../../registry/…`),
  CSS included (`uiset/uiset.css`, each kit's own), so the source can't ship as it sits.
- Third-party imports: `libphonenumber-js/min`, `unified`, `remark-parse`, `remark-gfm`,
  `remark-rehype`, `remend`; shiki through the shared code highlighter. `@uiset/web` bundles
  the first six and keeps shiki a peer.
- Pins: `@ui-sdk/solid` and `@ui-sdk/core` 0.1.0-beta.16; `solid-js` and `@solidjs/web` 2.0.3
  (npm's latest `@solidjs/web` is 2.0.4).
- **SolidStart has no Solid 2 release.** Every `@solidjs/start` version, 2.2.3 and the 2.0
  prereleases included, takes `solid-js` ^1.9. `@solidjs/router` 2.0.1 takes Solid 2. So the
  install test can't be "a fresh SolidStart app" yet; it's a Vite app with server rendering,
  as `solid/demo/ssr/` already does.
- The push check already covers `@uiset/solid` once a doc says `install @uiset/solid`
  (`scripts/lint/index.ts`): npm must have it with the docs' UI SDK pin before a push.
- `content/solid-parity` refuses a dated release while `solid/to-port.json` lists anything
  once `solid/package.json` exists. The list is empty.

### What gets built

1. **`solid/package.json`**: `@uiset/solid`, MIT, `type: module`, `files: ["dist"]`,
   `sideEffects` for the CSS, `prepublishOnly` running the build, as `web/package.json` does.
   - Peers, exact where UISet pins: `@ui-sdk/solid` and `@ui-sdk/core` 0.1.0-beta.16;
     `solid-js` and `@solidjs/web` ^2.0.0; shiki optional, as in `@uiset/web`.
   - Dependencies at the root's exact versions: the six libraries above.
2. **Entries, generated, never hand-kept.** `scripts/solid-package.mjs` writes `exports` from
   the registry's item list (`scripts/registry.mjs`) for every item with a Solid file:
   `@uiset/solid` (the `UISet` root), `@uiset/solid/<item>`,
   `@uiset/solid/templates/<name>`, `@uiset/solid/uiset.css`. `shell/` stays internal. A lint
   rule fails when `solid/package.json`'s exports are stale, as the registry's hook does.
3. **Three builds per entry, the usual Solid library shape:**
   - `solid` condition: the source, JSX kept, for the app's own Solid compiler (Vite,
     SolidStart later), so server rendering and hydration match the app's Solid version.
     The build copies `solid/src/**` and the shared files they reach into
     `dist/source/`, keeping the relative layout so no import is rewritten.
   - `browser`/`import`: compiled for the DOM by `@solidjs/vite-plugin`, Vite library mode,
     one module per entry, shared chunks.
   - `node`/`worker` (server): compiled with `generate: "ssr"`, for tools that render on the
     server without compiling dependencies.
   - Types: `.d.ts` per entry (`tsc` with `solid/tsconfig.json`), as `scripts/web-types.mjs`.
4. **CSS.** Each source module keeps its CSS imports (Vite and SolidStart load them). The
   compiled builds drop them and ship one `dist/uiset.css`, which the docs tell non-Vite apps
   to import once. To decide: see Decisions.
5. **`solid/README.md`** for npm's page: install, the root, one kit, server rendering, links.

### How it's checked

- **The tarball** (Vitest, `tests/unit/solid-package.test.ts`): `npm pack` the package, then
  every export resolves under each condition, every file it names is in the tarball, no
  `registry/` path escapes `dist/`, no dev dependency is imported, and the size is printed
  (`@uiset/web` is 386 kB packed). A mutation check: drop an entry from the generator, the
  test fails.
- **A fresh app** (`scripts/install-test-solid.sh`, beside `install-test.sh`): Vite with
  `@solidjs/vite-plugin` and `@solidjs/router` 2, installing the packed tarball and its peers
  from npm. A page uses the root, a component, the data grid and the checkout template; it
  typechecks, builds for the client and the server, renders on the server, and Playwright
  (Chrome) loads it: hydration with no console warnings, a press on each of the four, axe
  once. A second run renders with the compiled server build from plain Node, no compiler.
- **This repo keeps working from source.** The demo and tests still import `solid/src`, so
  nothing else changes; the package build runs in `pnpm check` after the web build.
- **The release run:** the full suite in every browser (Firefox asked for first), both
  builds, both install tests, then the owner publishes both packages.

### Docs, site and skills (same commit as the code, as always)

- `docs/solid.md`: the `npm install @uiset/solid` line back (the push check then needs it on
  npm), imports, CSS, server rendering with Vite today and SolidStart once it takes Solid 2,
  and "a preview" taken out or kept (Decisions).
- `docs/installation.md` and every kit's and template's `## Solid` section: install from npm,
  not "use `@uiset/web` until then".
- What's new on the home page; CHANGELOG **Added** (the In progress Solid entries move there);
  the README; the core skill's Solid row; `pnpm registry:build` for the llms files and kit
  skills.

### Order, each step committed and checked before the next

1. The generator, `solid/package.json` and the stale-exports lint rule, with tests.
2. The source copy and the compiled client, server and type builds; the tarball test.
3. The fresh-app install test, and fixes to anything it finds (expect some: hydration of a
   package compiled apart from the app is new ground for UI SDK's Solid parts).
4. Docs, README, skills, What's new, CHANGELOG.
5. The release: full suite, both builds and install tests, the owner publishes
   `@uiset/web` and `@uiset/solid`, then the push.

### Decisions for the owner

- **Version.** The 2026-11-24 plan says one version for both packages. With Solid added,
  that's 0.8.0 for both, `@uiset/web` included even if nothing in it changed. Or `@uiset/solid`
  starts at 0.1.0 on its own.
- **Builds.** Source plus compiled client and server (recommended: any tool works), or the
  source alone (smaller, Vite and SolidStart only).
- **CSS.** Source modules import their CSS and compiled ones need one `uiset.css`
  (recommended), or every app imports `uiset.css` once and no module imports CSS.
- **"Preview."** Keep the label while Solid 2, `@ui-sdk/solid` and the testing library are
  this new, or drop it once the install test passes.
- **SolidStart.** Ship now with a Vite server-rendering example (recommended), or wait for a
  SolidStart that takes Solid 2.

### Risks

- Hydration across a package boundary: the app and the package must compile with the same
  Solid version, which is why the `solid` condition serves source. The install test is where
  this shows.
- `dist/source` duplicates the shared files `@uiset/web` bundles: two copies in an app that
  uses both packages. Acceptable; noted in the docs.
- Solid 2 moves fast (2.0.3 to 2.0.4 this week): the peer range stays ^2.0.0, and the install
  test takes npm's latest each run, so a break shows before a release.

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
