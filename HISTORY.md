# UISet history

What happened and why: the decision log, what shipped, and the UI SDK issues UISet found.
The plan is [docs/roadmap.md](docs/roadmap.md); research lives in `research/` (not in git).
When something lands, add a decision-log entry here and update the roadmap.

Until 2026-11-18 this was part of `ROADMAP.md`, with the plan; its old strategy sections
(thesis, catalog, architecture, the first 30-day schedule) are in
`research/strategy-2026-11-14.md`.

## UI SDK issues

Verify each against the latest beta, then file on vercel-labs/ui before launch.
Checked on 0.1.0-beta.5 (2026-11-16, repros in a worktree): all still present except #4
(not reproduced; dropped) and #18 (Chrome's own textarea undo; not filed); #7 is upstream
#541. UISet's typecheck, unit tests and Chromium e2e also pass on beta.5 unchanged. Drafts:
`research/upstream/ui-sdk-issues.md` (not in git).

On 0.1.0-beta.9 (2026-11-18, which UISet now pins), betas 6–9 fixed #1, #2, #5, #11, #14, #15,
#16, #19, #21, #22, #23, #24 and #26, by their release notes. UISet's own fixes for #1 and #26
are gone, and so (later that day) are those for #2, #14, #19, #21 and #22, and #16's in React.
#5's search field works and stays as it is. #23's code also restores the caret on Tab, so it
stays. #24's Cancel keeps a row ready to retry, which UI SDK's remove doesn't. The rest aren't
in betas 6–9's notes, and #25 is still open. New: #27, #28 and #29.

Upstream answers, as of 2026-11-18 (shadcn handled all of them): 15 of UISet's 24 issues are
fixed, each by a merged pull request (#27's, vercel-labs/ui#850, merged after beta.10 went out,
so it ships in the next beta). Three were closed as expected: #9 (vercel-labs/ui#612: labels are
page text, so steps that must land use a ref), #10 (#613: the card lands where its preview
showed, and Escape puts it back) and #20 (#621: only a script presses that soon). #12 and #13
(#615, #616) are confirmed and kept open as feature requests; for #12 shadcn suggests
`viewport.reveal(viewport.rectOf(port))` after `connect.keydown`. #6/#8 (#624) and #25 (#780)
have no answer yet. #28 and #29 (vercel-labs/ui#856, #857) shipped fixed in beta.12, #30
(#887) in beta.12 and #31 (#888) in beta.13, both filed and fixed on 2026-11-19; UISet moved
to beta.13 that day and dropped its workarounds. #32, a feature request, is
vercel-labs/ui#905 (2026-11-19).

1. **Image cropper nests sliders.** The selection is `role="slider"` with handle sliders
   inside it; slider children are presentational, so screen readers may not reach the
   handles. axe: `nested-interactive`. Tracked by an expecting test in
   `tests/e2e/components.spec.ts`.
2. **Date picker trigger stacks below its input.** web.css switches the root to
   `display:flex` when a trigger follows the input but keeps the earlier
   `flex-direction: column`. UISet overrides it in `base.css`.
3. **TriggerMenuInput doesn't set `aria-expanded`** on the textarea, so
   `createInputHistory`'s "leave arrows to an open popup" check can't see the menu.
4. **`createConnect` ignores a release in the same frame as the last move.** Humans never
   hit it; automated tests do.
5. **InputGroup with InputClear registers a second, unnamed agent component** (action
   `clear`), even inside a labelled Field. Marking InputClear `data-agent-hidden` only
   helps while it's rendered. UISet's SearchField skips InputGroup: a plain Input plus its
   own clear Button (agent-hidden) driven by `createInputController`.
6. **web.css leaves Timeline and Waterfall unstyled.** Not a bug, but worth suggesting;
   UISet styles both in `base.css`.
7. **Slot parts without an `id` or `value` silently share one key**, and so one set of
   props: every data grid cell answered as the last cell rendered. A development warning
   when two live parts of a slot share a key would have caught it. UISet keys cells with
   `value: "row:col"`.
8. **Slot `on` handlers get the native event**, whose `currentTarget` is the React root
   under delegation, not the part. Worth a line in the docs; use the context's `el`.
9. **An exact label doesn't beat a label that merely contains the word.** With a
   "Revenue by region" chart on the page, `ref: "Region"` fails as naming three
   components, though one is labelled exactly "Region". Suggest preferring the exact
   match (the error is clear, so a model recovers with a ref). UISet hides each chart's
   view switch from agents (the chart offers `showTable`) to keep snapshots quiet.
10. **`createTransfer` drops a card released over a full list, or outside every list,
    into the last list it passed that had room**, and calls it a move. A release where no
    list accepts the item should put it back, like Escape. UISet documents it in
    `docs/board.md`.
11. **`keepFocus` misses focus about to leave a disabled button.** Chrome drops focus from a
    button disabled while focused a frame later than `keepFocus` checks. It could treat a
    focused, disabled or inert element as already lost. UISet uses Toolbar, whose disabled
    items stay focusable.
12. **`createConnect` doesn't bring a keyboard-chosen port into view** on a panned canvas.
13. **A pinch can't take over a `createMove` drag** that one of its fingers started.
14. **web.css rings a tree item's whole branch:** its generic `[data-slot]:focus-visible`
    outline outranks `[data-slot="tree-item"] { outline: none }`, so a focused folder is
    outlined with everything inside it. UISet's base layer turns it off for tree items.
15. **Command's list is named by its search text** (`aria-labelledby` the input, so "conf"),
    and Command has no agent action that runs a command, though its controller has `run()`.
16. **A one-tab Tabs takes its agent label from the tab** ("index.ts"), not its list's label.
17. **A modal pauses page shortcuts without preventing them**, so ⌘P inside any dialog opens
    the browser's Print; and a dialog opened by its trigger's shortcut returns focus to the
    trigger rather than where the person was.
18. **In Chrome, any text change on the page during typing ends a textarea's undo step**,
    even in an animation frame, so an editor drawing its own colors can't keep native undo.
    UISet's CodeEditor keeps its own (createUndoStack, typing groups).
19. **`createStickToBottom` doesn't handle content removed above the view**: it turns off
    scroll anchoring, so a reader drifts as scrollback is trimmed, and `unseen` only follows
    height growth. UISet trims only while following. core.md's log guidance could mention
    in-place updates (`aria-relevant="additions"`).
20. **With reduced motion, a press on `DrawerHandle` right after the drawer opens closes it**
    (within about 150 ms; the press lands as a drag release, and its click on another
    element). Without reduced motion, and later, the press steps to the next snap point.
21. **A Listbox's value set from outside leaves focus on the old option**, and Drawer's
    reveal-the-focused-element on rest then scrolls a `bindScrollPicker` wheel back to it,
    choosing it again (an agent's `setValue` on a wheel in a sheet that's still settling).
    For a wheel, focus and value are one option; UISet's WheelPicker moves focus along.
    In WebKit the rest lands a few hundred ms after a reduced-motion sheet opens, and a tap on
    another wheel before then (AM/PM) can be scrolled back too.
22. **In Safari, `keepFocus` leaves focus on a focusable ancestor.** Safari doesn't focus a
    clicked button: focus goes to the nearest focusable ancestor, often an app's
    `<main tabindex="-1">`, and `keepFocus` reads that as focus the person moved. UISet wraps
    it as `returnFocus` (`registry/uiset/ui/uiset/focus.ts`), which also takes focus back from
    an ancestor of the target.
23. **Popups that return focus to a contenteditable lose its selection in Safari.** Focusing
    the editor puts the caret at the start and a late `selectionchange` reports it. UISet's
    rich text editor re-applies its own selection on focus; a `finalFocus` that restores the
    previous selection would help every contenteditable.
24. **An agent can't remove one file from a File input.** The bridge lists the file input
    with its files as items, but offers no way to remove one: `removeFile` takes a `File`,
    which a step can't pass, and the Remove buttons aren't pressable by name ("file-input
    has nothing to press now"). `clear` works. Found building `upload`, whose Cancel and
    Retry are UISet buttons for that reason. Filed as vercel-labs/ui#782 (2026-11-17): in
    plain UI SDK, `removeFile` with a name or an item's value returns `false` inside a step
    the bridge reports as `ok`, and the value reaches the agent as `[{}, {}]`.
25. **`bindScrollPicker` skips a selection that arrives while a scroll is settling.** In
    WebKit, a wheel in a sheet that has just opened has a scroll still settling; a value set
    then (an agent's `setValue`) is selected, focused and never glided to, so the wheel shows
    the old option, and the sheet's reveal-on-rest scroll then picks a third one as it
    passes. UISet's `keepWheelOnValue` (`registry/uiset/ui/mobile/wheel.ts`) scrolls the
    value back into the band when a scroll ends, or soon after a new value, and the
    selected option isn't in it. Filed as vercel-labs/ui#780 (2026-11-17), reproduced with
    UI SDK alone: a wheel in a `<ui-drawer>`, its value set as the drawer opens with focus
    moved along, ends on another option in WebKit, 10 runs of 10 (Chrome is fine).
26. **A web drop zone's trigger gets no space above it.** UI SDK's `web.css` gives the
    trigger's wrapper (`:has(> [data-slot="file-input-trigger"])`) a top margin, but
    `<ui-file-input-trigger>` is `display: contents`, so the margin never shows; React's
    trigger is the button itself and gets it. UISet spaces the button in `web/src/web.css`.
    Filed as vercel-labs/ui#781 (2026-11-17).
27. **A component's own `run` agent action is refused** unless its first argument is the key
    of a rendered item (fixed by vercel-labs/ui#850, after beta.10): since beta.8 the bridge checks `run` the way it checks Command's,
    for every component: `"ls" isn't shown in Shell (c1) now.` UISet's terminal and swipe
    list list `runCommand` and `runAction` for agents instead (`run` stays for code). Filed as
    vercel-labs/ui#848 (2026-11-18), with a plain `definePrimitive` repro.
28. **Pagination trips UI SDK's own dev check as it's defined** (beta.9): `the "link" part
    is a link, which takes focus, so its slot needs focus`. A console warning in a
    development build; with `__UI_SDK_STRICT__` it throws on import. UISet's unit setup loads
    Pagination before turning strict mode on. Filed as vercel-labs/ui#856 (2026-11-18): the
    `link` slot lists `roles: ["link"]` without `focus`; beta.8 on. Fixed in beta.12; the unit
    setup's early import is gone.
29. **The web agent bridge names tabs from their root, not their list.** A `<ui-tabs>` whose
    `<ui-tabs-list>` has `aria-label` is "tabs c1 has no name" to agents; React names it
    from the list. UISet's web code and pages put the list's name on the root too (the IDE's
    open files, code tabs, the settings template, the rich text demo's output, the gallery).
    Without it five web pages drop below 100 on `agent-check`. Filed as vercel-labs/ui#857
    (2026-11-18); the web Tabs docs name the list, as React's do. Fixed in beta.12; the names on
    the roots are gone.
30. **The web agent bridge names a scroll area from its root, not its viewport.** As in #29: a
    `<ui-scroll-area>` whose viewport has `aria-label`, as the docs show, has no name for
    agents; React names it from the viewport. UISet's web `scrollArea()` puts the viewport's
    name on the root too. Filed as vercel-labs/ui#887 (2026-11-19), from a jsdom repro. Already
    fixed in beta.12 by #29's change; the names on the roots are gone.
31. **`createStickToBottom` loses the reader's place when its rows sit in a wrapper.** The fix
    for vercel-labs/ui#620 anchors on the scroller's own children, so with the rows inside a
    Scroll Area's content, removing old rows moves the view by their height (row 100 to row
    150 in Chrome and WebKit). UISet's chat and terminal use Scroll Area's `stickToEnd`,
    which keeps the place. Filed as vercel-labs/ui#888 (2026-11-19); fixed in beta.13.
32. **`createTreeReorder` can't be told which items take children** (a feature request).
    Right while a row is up, or a drag sideways, nests it under the row above even when
    that's a leaf, and the default announcement reads the leaf as its parent. UISet's
    `sortable-tree` refuses those drops in `set`, says why and marks the row meanwhile; an
    `accepts(key, parent)` like `createTransfer`'s would keep the draft from offering them.
    Filed as vercel-labs/ui#905 (2026-11-19).
33. **Scroll Area's `stickToEnd` lets go after a sub-pixel move up at the end.** Content
    whose height ends between two pixels rounds the end; a wheel there settles a pixel up,
    which reads as scrolling up, and no later wheel or key at the end re-arms it (the same
    as shadcn-ui/ui#12766). UISet's `shell/rearm-end.ts` re-arms it. Filed as
    vercel-labs/ui#927 (2026-11-20).
34. **A closing modal dialog swallows clicks on the page.** While the content and backdrop
    have `data-ending-style`, a press outside is taken for one outside an open dialog: its
    pointerdown is prevented and its click stopped, so the next click on the page (a link
    under where the dialog was) is lost for as long as the exit transition lasts. Popovers
    let the click through. UISet closes dialogs at once until it's fixed. Filed as
    vercel-labs/ui#928 (2026-11-20).
35. **A popup that's leaving still counts for agents.** While a trigger menu (the rich text
    editor's mention list) fades out, it's still a component under the editor's name, so a
    step by that label, right after a person picks a mention, fails as naming two
    components. The message says to use a ref, and the step works once the list is gone.
    The bridge could skip parts with `data-ending-style`. Filed as vercel-labs/ui#929
    (2026-11-20).
36. **An agent's `setValue` on a Combobox with no options waits about four seconds.** A
    `multiple` Combobox with `allowCustomValue` and an empty list (a tag input without
    suggestions): the bridge opens the list to look, waits for options that never come, and
    only then sets the value (4,233 ms against 121 ms with any item, in jsdom on beta.14;
    `status` changes nothing). Refusing the open in `onOpenChange` makes the step wait for
    good. UISet's tag input gives agents its own component and hides the Combobox. Not filed
    yet (2026-11-23).
37. **A controlled `ToggleGroup` in Solid tears.** On beta.16 with Solid 2.0.3, a
    `ToggleGroup` whose `value` the page holds logs `EFFECT_RELAY_TEAR` in development when
    a press moves the value from one toggle to another: the root's attributes draw once with
    the new value and again after the `options` effect writes its `root attrs tick`. A stable
    value array doesn't help; an uncontrolled group doesn't tear. Chrome only (jsdom runs no
    frames). UISet's Solid chat feedback keeps the group's own value and applies the page's
    through `createToggleGroupController`. Filed as vercel-labs/ui#1672 (2026-12-01), after a
    smaller repro: it tears only when a toggle's own props read the signal behind `value`,
    as the chat's labels read their message; a plain controlled group and an uncontrolled
    one don't. Still on beta.20 and beta.23.
38. **A part's children given as a function are built again, whole, when anything at their
    top changes.** In Solid (beta.16, Solid 2.0.3), `usePart(handle, "root", …, { children:
    () => <>…<Show when={x()}>…</Show></> })` runs the function again when `x` changes, and
    every element in it is new: the function runs and its result is resolved in one
    computation, where Solid's own `children()` builds once and resolves apart. A `Show` or
    `For` inside an element doesn't do it, nor do children passed as a value. Built before
    the part, though, the children's own parts don't find it. UISet passes them through a
    getter, which UI SDK reads once inside the part (lint `solid/part-children-once`). Not
    filed yet (2026-11-25). Only `usePart`'s root does it: a `createParts` Root given a
    function of its state builds it once, a top-level `Show` included (found 2026-11-28 by the
    Studio patch bay's mutation check).
39. **Solid's password input loses the browser's "too short" check.** In `@ui-sdk/solid`
    (beta.16), `PasswordInput` writes its value back into the input as a person types,
    controlled or not, and a value set by script is no longer "edited by the user", so
    `minlength` never flags `tooShort`. A plain `Input` keeps it, and React's password input
    does too. UISet's Solid auth template adds `pattern=".{10,}"` (`patternMismatch` has no
    such condition) with the same message. Not filed yet (2026-11-29).
40. **Solid's input loses a default on an email field with `multiple`.** `@ui-sdk/solid`
    (beta.16) writes `defaultValue` as the `value` attribute, after `multiple`; Chrome shows no
    value for an email input whose `value` attribute is set after `multiple` (set before it, or
    as the property, it shows). React sets the property. UISet's Solid inbox gives the address
    a value instead of a default. Not filed yet (2026-11-29).

## What shipped

| Item                                                                                                 | Status  | Notes                                                                                                                                               |
| ---------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roadmap, CLAUDE.md, README, LICENSE, skills                                                          | done    | 2026-11-14; 10 project skills in `.claude/skills`                                                                                                   |
| Foundation: `<UISet>` root, tokens, base layer                                                      | done    | 2026-11-14                                                                                                                                          |
| Sound + haptics via UI SDK `observe()`                                                               | done    | 4 voice profiles; works for any UI SDK component and agent changes                                                                                  |
| Skins: base, blueprint                                                                               | done    | base adopts shadcn themes; blueprint is the switching proof                                                                                         |
| Base components: button, switch, slider, segmented-control, select, field, dialog, tabs              | done    | thin wrappers over UI SDK parts                                                                                                                     |
| Gallery site with live skin switch + agent panel                                                     | done    | skin/theme in URL                                                                                                                                   |
| Tests: 8 unit (agent + feedback), 10 e2e (axe × skins × themes, keyboard, forced colors, RTL, agent) | done    | 5/5 mutations caught                                                                                                                                |
| Registry build + fresh-app install test                                                              | done    | `scripts/install-test.sh`                                                                                                                           |
| CI workflow (incl. nightly against UI SDK `beta`)                                                    | written | runs once the repo is on GitHub                                                                                                                     |
| GitHub repo public under superzero11                                                                 | done    | 2026-11-16: github.com/superzero11/uiset, first commit pushed; CI blocked until the account's billing issue is resolved |
| Deploy the site to uiset.dev (Vercel, AppsYogi's Team)                                              | done    | 2026-11-16: live at https://uiset.dev; every item installs from the live registry (108/108); redeploy with `pnpm deploy:prod` |
| studio                                                                                               | done    | Shipped 2026-11-14, three days early: knob, patch-bay, fader, level-meter, step-sequencer, studio skin, playable synth demo                         |
| agent-console                                                                                        | done    | Shipped 2026-11-15, five days early: approvals, activity + undo, highlight, thread, prompt, snapshot, tool router; live demo with a simulated model |
| chat (full set: chat, chat-response, chat-parts, chat-composer, chat-sidebar)                        | done    | Shipped 2026-11-15 under the owner's complete-set rule                                                                                              |
| data-grid                                                                                            | done    | Shipped 2026-11-15, ten days early, as step 3 of the owner's 7-step plan; docs/data-grid.md                                                         |
| charts (chart, line-chart, bar-chart, scatter-chart, heatmap, segmented-bar, sparkline, stat trend)   | done    | Shipped 2026-11-15 as step 4; docs/charts.md                                                                                                        |
| board, scheduler                                                                                     | done    | Shipped 2026-11-15 as step 6 (part 1), reviewed: 22 bugs fixed; docs/board.md, docs/scheduler.md                                                   |
| canvas                                                                                               | done    | Shipped 2026-11-15 as step 6 (part 2), reviewed: 17 bugs fixed; docs/canvas.md                                                                      |
| ide (+ ide-app template)                                                                             | done    | Shipped 2026-11-15 as step 6 (part 3), reviewed: 17 bugs fixed, 12/13 mutations (1 moot); docs/ide.md                                               |
| mobile                                                                                               | done    | Shipped 2026-11-15 as step 6 (part 4), reviewed: 15 findings fixed; 15 e2e incl. touch, 5 unit, 11/11 mutations (1 moot); docs/mobile.md            |
| terminal                                                                                             | done    | Shipped 2026-11-15 as step 6 (part 5), reviewed: 19 bugs fixed, 14/15 mutations (1 accepted); docs/terminal.md                                      |
| Web Components: every kit as elements                                                                | done    | Step 7, 2026-11-15: 5 web kits reviewed (67 findings fixed), 6 more kits built; 214 web tests in 12 files, every new behavior mutation-checked; docs/web-components.md |
| Web Components: page templates                                                                       | done    | 2026-11-15: all eight as web pages (`web/templates/*.html`, IDE as `web/ide.html`), with App Shell, page header, empty state, chat model picker and usage as new elements; docs/web-components.md |
| rich-text (RichTextEditor, RichTextContent; `<uiset-rich-text>`, `<uiset-rich-text-content>`)         | done    | 2026-11-15: no editor library; 35 unit, 19 React e2e, 12 web e2e, axe in 3 skins × 2 themes; 16/16 mutations caught (3 survivors found test gaps, fixed); docs/rich-text.md |
| Skins: phosphor, ink                                                                                 | done    | 2026-11-15: design plans in docs/phosphor.md, docs/ink.md; axe-clean in every component, kit, template and web page; chart sets validated for color blindness; a "Five skins" band on the home page |
| Templates: project-board, calendar-app                                                               | done    | 2026-11-15: React and web; 39 tests, 9/9 mutations (2 survivors were dead code, removed); `calendar-app` so it doesn't clash with the Calendar item |
| Developer experience                                                                                 | done    | 2026-11-15: docs index, llms.txt and the skill catalog generated from the registry (`pnpm docs:build`); chat, app-shell, theming and migrate-from-shadcn docs; `skills/uiset`; theme builder (now /themes/generator); every item checked to install on its own |
| Name: UISet (from the working name Veneer)                                                           | done    | 2026-11-15: tagline "Themes, components, kits and templates for Vercel's UI SDK."; `@uiset` free on npm and shadcn; renamed everywhere |
| Website rebuilt for launch (owner's audit, 2026-11-15)                                              | done    | One header and footer, logo, home on the thesis, IA by Components / Kits / Templates / Themes / Agents, docs site (every item; component pages with live example, code, UI SDK's API and accessibility, live agent snapshot), copy on every command, ⌘K search, SEO/GEO/AEO (prerendered pages, meta, JSON-LD, sitemap, robots, llms.txt, og.png); design/site-plan.md |
| Agent benchmark on UISet's kits                                                                      | done    | 2026-11-15: 3 tasks × browser tools vs bridge × 3 runs, Claude Sonnet 5.5 through Claude Code, all 18 finished; bridge −40% tool calls, −79% text read, −40% time (medians); bench/README.md, /agents#benchmark |
| Theme generator                                                                                      | done    | 2026-11-15: /themes/generator; one key color to every token for light and dark, 32 checks per scheme with nearest-lightness fixes, exports a UISet skin, shadcn/ui variables and W3C design tokens, share link; 27 unit + 9 e2e |
| First batch from the 2026-11-16 research: `table`, `avatar-group`, `CountBadge`, `code-block`, `inline-edit`, `upload` | done | 2026-11-16: 113 items; each checked by eye in 5 skins × 2 themes and at phone width; 33 unit and 17 browser tests; 35/35 mutations caught after two assertions were added; docs in app-shell.md and the new forms.md. 2026-11-17: the Web Components versions (`web/content.html`, `tests/e2e/web/content.spec.ts`, decision log) |
| "Looking for a component?" docs page, home page lines                                                | done    | 2026-11-16: docs/looking-for.md maps the most-requested shadcn/ui components to UISet items; the home page says plain CSS, no Tailwind, and links the page |
| Vue and Svelte guides                                                                                | done    | 2026-11-16: docs/vue.md and docs/svelte.md, every code block run in a new Vite app of each (typecheck, build, and the production build driven in Chrome); UI SDK's native Vue and Svelte components take UISet's skin from `uiset.css` alone (button, switch, select, dialog compared property by property). Writing them found 12 problems in `@uiset/web` 0.1.1, listed in the decision log; fixed the same day in 0.1.2 (row below), and the guides re-run on that build |
| `@uiset/web` 0.2.0: works as Vue and Svelte write it, ships types                                    | done, not published | 2026-11-16: bound attributes reach every element, `"false"` is off, lists as text, Clear fires `input`, late app shell children, a stylesheet with no demo rules, a module that imports in Node, and types for every element a page works with (the grid and charts take a row type). 27/27 mutations caught; Chrome, WebKit and Firefox; both guide apps rerun on the final build. 2026-11-17: typed events, `v-model` on twelve elements, and clean hydration under `data-uiset-hydrating` (decision log). The owner publishes |
| Listed on LioRael/awesome-ui-sdk                                                                     | done    | 2026-11-16: the owner got UISet onto the new list of UI SDK libraries |
| Data grid: a list column's editor in the skin                                                        | done    | 2026-11-16: UI SDK's Combobox in the cell replaces the browser's datalist, React and web; the editor's focus ring stays inside its cell |
| Tailwind CSS 4 apps work with no setup                                                               | done, web not published | 2026-11-17: in a shadcn/ui app (Tailwind 4), Tailwind's reset stripped UISet's controls and UISet outranked utility classes. UI SDK's web.css now sits in `uiset.base.sdk`, and `uiset/layers.ts` puts `uiset` between Tailwind's `base` and `components` when a page has Tailwind's layers (React root and `<uiset-root>`). Same computed styles as a hand-made fix in a test app, both import orders, popups included; the site's 57 pages and the web demos unchanged (79,128 and 6,856 elements compared); 6 unit and 5 e2e tests (Chrome, WebKit, Firefox), 4/4 mutations caught; the full Chromium and web e2e suites pass apart from a canvas drag test that fails the same way without the change |
| Agent migration recipe (`docs/agent-migration.md`)                                                   | done | 2026-11-17: a shadcn/ui app moved to UISet by a coding agent, step by step with checks; written from a test migration of a 17-component app. Corrected Installation, Looking for, Coming from shadcn/ui on the way |
| Chat and board demos score 100 on `agent-check`                                                     | done | 2026-11-17: found filming the agent-check video (chat template 94 after a reply, chat demo 84, board demo 92, all through the bridge). Chat toolbars and feedback groups named per message, React and web; the board demos' search is "Search cards". Agent tests for both demos, the chat template with a reply, and a chat with replies (React unit, web e2e), 4/4 mutations caught |
| uiset.dev's home page scores 100 on `agent-check`                                                  | done | 2026-11-18: 94 through the bridge with the chat demo open, 80 with the rich text one. Four renames: the hero's skin picker, the hero form's "Tone", the "Kit demos" tabs, the editor demo's "Show as" tabs. An e2e test checks the page with each kit demo open (Chrome, WebKit, Firefox), 2/2 mutations caught |
| uiset.dev's Kits page scores 100 on `agent-check`                                                  | done | 2026-11-18: 98 through the bridge. The data grid's "View" menu met the scheduler's "View" switch and the canvas's "Fit to view", and the terminal's "Command" every install line's "Copy the command to …". Kit renames, React and web: "Calendar layout", "Zoom to fit", "Command line". An e2e test checks the page (Chrome, WebKit, Firefox), 2/2 mutations caught |
| Focus after Undo and Add node lands in the same task                                               | done | 2026-11-18: the project board's Undo, the canvas's Add node and Enter to a node's notes put focus off a frame or two, so a quick key could land first and lose its focus. Now the same task as the press, React and web, demos and the canvas example too. 7 tests (Chrome, WebKit, Firefox) that read focus before the next frame; 7/7 mutations caught |
| UISet on UI SDK 0.1.0-beta.9                                                                       | done | 2026-11-18: from beta.5. The image cropper's handles beside the selection; agents call the terminal's `runCommand` and a swipe list's `runAction` (vercel-labs/ui#848); agent-check stops counting a closed tooltip; UISet's drop zone rule gone. Chrome and WebKit 1718 + the 149 after the renames; Firefox 844 (2 load-timing failures pass 6/6 alone); 2 mutations caught |
| UISet's fixes for what UI SDK betas 6–9 fixed are gone                                           | done, not pushed | 2026-11-18: `returnFocus` (UI SDK's `keepFocus` in 8 places), the date picker and tree ring overrides, the wheel's focus-follow (React and web), React's editor tabs' root name; the terminal trims past scrollback while you're scrolled up (new web e2e and React unit tests, mutations caught). Web tabs keep their root name (3c #29). Chrome and WebKit 1734, Firefox 846 (one load-timing test since fixed) |
| Sortable list (`sortable-list`), React and Web Components                                          | done, not pushed | 2026-11-19: on `createReorder` and `createSelection`, with a guide of its own. 13 unit tests, 8/8 mutations caught |
| Sortable tree (`sortable-tree`), React and Web Components                                          | done, not pushed | 2026-11-19: on `createTreeReorder`, `createRovingFocus` and `createTypeahead`. 11 unit tests, 11/11 mutations caught |
| IDE file tree: drag a file or folder into a folder, React and Web Components                    | done, not pushed | 2026-11-19: `ide/file-drag.ts`, shared. 3 e2e tests each in React and web, also in WebKit; 6/6 mutations caught |
| Motion part 1: openings, closings and panels per skin, `motion="reduce"`, React and Web Components | done, not pushed | 2026-11-20: tokens in `tokens.css` and each skin, drawn by `base.css`; Blueprint and Phosphor clip in their own files. 13 e2e tests in `motion.spec.ts` and 1 web, each mutation-checked. Filmstrips of popover, dialog, toast and accordion in every skin. |
| Motion part 2: on and off, checks, errors and a refused press per skin, React and Web Components | done, not pushed | 2026-11-20: `--uiset-toggle-*`, `--uiset-check-scale` and `--uiset-nudge-*` per skin, drawn by `base.css`; Blueprint's inked check in its file; the nudge set by `feedback.ts`. 11 e2e tests in `motion.spec.ts`, each mutation-checked; filmstrips of a check and a nudge in every skin. |
| Motion part 3: moves per skin, `shell/glide.ts` for the sortable list, tree and board, React and Web Components | done, not pushed | 2026-11-20: `--uiset-move-*` per skin; the switch thumb and segmented indicator use them. 9 e2e tests (8 in `motion.spec.ts`, 1 web), mutation-checked; the list, tree, board and template specs (286) pass with items sliding. |
| Motion pieces: `number-ticker`, `text-reveal`, `thinking`, `crossfade`, React and Web Components | done, not pushed | 2026-11-20: per-skin tokens and Thinking styles in the skins, helpers in `motion/`, a Motion kit page and the menu's Motion live. 15 e2e tests in `motion-pieces.spec.ts` and 1 web, mutation-checked; axe in the gallery in every skin and theme. |
| Agent parts: approvals, subagent runs, checkpoints, a queue and AI SDK messages, React and Web Components | done, not pushed | 2026-11-20: `chat-message-parts` (new item), `ChatTool` `onApprove`, `ChatSubagent`, `ChatCheckpoint`, `ChatQueue`; the web chat's `checkpoint` and `subagent` parts, `restore` event and `<uiset-chat-queue>`. 5 e2e tests and 1 web, mutation-checked. |
| Every kit and template page in every skin: the audit and its fixes, React and Web Components | done, not pushed | 2026-11-20: five skins × two themes, kits and templates, reviewed by eye. Fixed: canvas opening fit, grid checkboxes, Studio meter ladder, Base track edges, Ink tab cue, square chips. Each with a test, mutation-checked. |

## Decision log

- 2026-11-14 — Plan approved by owner. Open source under `superzero11`, MIT.
- 2026-11-14 — Working name "Veneer", namespace `@veneer` (renamed to UISet on 2026-11-15; see that entry).
- 2026-11-14 — Plain CSS + cascade layers, no Tailwind dependency; OKLCH tokens mapped to
  shadcn variable names.
- 2026-11-14 — Single Vite package (registry + site) rather than a multi-package monorepo,
  following the proven SPEC-01 layout; split later if Web Components need their own build.
- 2026-11-14 — Build on UI SDK's `web.css` (layer `ui-sdk`) and override with UISet layers,
  so upstream fixes flow in and our CSS stays thin.
- 2026-11-14 — Feedback is global through UI SDK `observe()` + delegated pointer/key
  listeners, not per-component wrappers. Any UI SDK component inside a root gets sound.
- 2026-11-14 — Skins set CSS variables only (plus skin-only decoration), so nested roots
  don't leak. Found when the base page's button rule leaked into a nested Blueprint panel.
- 2026-11-14 — Registry: source `registry.json` uses GitHub addresses
  (`superzero11/uiset/<item>`, no hosting needed); hosted `public/r` uses URL deps.
  Lib files live under `components/ui/uiset/` with relative imports, so install needs no
  alias rewriting.
- 2026-11-14 — Sound is off by default in the library; the gallery turns it on.
- 2026-11-14 — Studio kit: Knob and PatchBay are new UI SDK primitives (`definePrimitive`
  with `bindDrag`, number helpers and `createConnect`), so they get UI SDK's keyboard map,
  server rendering, RTL, agent bridge and testing kit. Fader, LevelMeter and StepSequencer
  restyle shipped parts (Slider, Meter, ToggleGroup).
- 2026-11-14 — Knob drags measure from absolute pointer positions: `bindDrag` calls onMove
  once a frame with the latest event, so `movementX/Y` silently drops movement.
- 2026-11-14 — Agent-facing labels must not contain each other's words (UI SDK matches
  labels by words): jacks are "Filter mod in", not "Cutoff in", beside a "Cutoff" knob.
- 2026-11-14 — Possible upstream report: a pointer release in the same frame as the last
  move ignores that move in `createConnect`/`bindDrag`. Humans never hit it; tests wait for
  the target to light up. Verify and file on vercel-labs/ui before launch.
- 2026-11-14 — **Owner decision: don't publish until there is something for the broad
  developer community, not only Studio's audio/creative niche.** Proposed gate (mine, to
  confirm with the owner): Agent Console and Data Grid shipped. Build order: Agent Console,
  then Data Grid.
- 2026-11-15 — **Owner clarified the goal: a complete UI component, theme, interface and
  template system on UI SDK.** Judge what's missing against the UI SDK ecosystem, not the
  whole React market. "Already exists in React" is positioning input, never a reason to
  skip a category: a UI SDK app can't borrow Radix/shadcn chat kits without losing agent
  visibility, skins and one behavior system. Templates (whole pages/apps) are not started.
- 2026-11-15 — **Owner rule: every kit is a complete set.** Before building a kit, list
  everything a developer needs to ship that kind of product end to end, and build all of
  it. Applies to every kit in this roadmap. First application: the full chat set.
- 2026-11-15 — Full chat set shipped: `chat`, `chat-response`, `chat-parts`,
  `chat-composer`, `chat-sidebar` (thread, messages, actions, versions, suggestions, tasks,
  shimmer, streaming markdown via react-markdown + remend with raw HTML off, shiki code with
  a css-variables theme, reasoning, tool calls, sources, citations, images, composer with
  TriggerMenu commands/mentions, FileInput attachments, model picker, usage meter, chat list,
  launcher). Agent Console now reuses these instead of its own thread/prompt.
- 2026-11-15 — **Agent label rule for every kit:** controls inside reusable components get
  specific names ("Copy message", "Feedback on this response"), never bare common words.
  Found when the chat's "Rate this response" made the Studio "Rate" knob ambiguous. Kits
  will share pages in real apps.
- 2026-11-15 — UI SDK's TriggerMenuInput doesn't set `aria-expanded` on the textarea, so
  `createInputHistory`'s "leave arrows to an open popup" check can't see the menu. The
  composer tracks the menu through `onOpenChange` and skips history and Enter while it's
  open. Possible upstream report.
- 2026-11-15 — **Step 2 done: app shell and data display** (16 items). AppShell collapses
  to icons (Mod+B, remembered via UI SDK preferences) and becomes a Drawer below 48rem;
  sidebar tooltips show only when labels are hidden. Status tones were raised in dark mode
  so they clear 4.5:1 on Blueprint's and Studio's mid-dark panels, not only near-black.
  SearchField avoids InputGroup (it shows agents an unnamed second component).
- 2026-11-15 — **Step 1 of the owner's 7-step plan done: all 55 UI SDK components are
  UISet items.** Wrappers keep UI SDK's part names (its docs apply as-is) and add defaults
  where parts are boilerplate (checkbox/radio marks, number steppers, password toggle,
  OTP slots, calendar, color picker, pagination, progress, meter, rating, ScrollBox,
  Toaster, token chips). /components shows all of them in the chosen skin. Skins share one
  explicit list of button-like triggers, so pads and lettering never leak onto accordion
  rows or links. Vite pre-bundles every UI SDK entry to stop mid-session re-bundling.
- 2026-11-15 — Agent Console positioning: chat UI is crowded (Vercel AI Elements ~49
  components, shadcn AI Elements + chat primitives, assistant-ui 13k★). We don't compete on
  chat; we own "an agent that operates your UI": approvals, activity, undo, highlights,
  built on UI SDK's bridge, `createHistory` and `observe`.
- 2026-11-15 — Approval cards render as a top-layer popover with `bindPersistentLayer`.
  Found in a real browser: the bridge asks for a confirm step _after_ opening the agent's
  modal, whose backdrop covered the console, so nobody could click Allow. jsdom missed it.
- 2026-11-15 — The bridge calls `allow` twice for a press inside a closed dialog: once
  before opening (no `confirm` yet), once after (with `confirm`). Approvals only ask on
  the second, so the person sees one card.
- 2026-11-15 — **Step 3 done: Data Grid** (`data-grid`: `DataGrid`, `DataGridToolbar`, a
  `data-grid` primitive and framework-free `view.ts`). Built from `createGridFocus`,
  `createCellRange`, `createInlineEdit`, `createVirtualizer`, `bindDrag`, Menu, Popover and
  Select: 10,000 rows with only visible ones rendered, sort (Shift for multi), quick and
  column filters, grouping, pinned/resizable/movable columns (pointer, Shift+F10 column
  menu, Alt/Alt+Shift+Arrows), row checkboxes with Shift ranges, cell ranges, clipboard
  copy and paste, typed edits (number, date, yes/no, lists) refused with a message, CSV
  export with the formula guard, a saved layout, density, and agent actions that throw
  readable errors. 14 unit tests (12/12 mutations caught), 18 e2e incl. axe with a range
  and the editor open; on /components in every skin.
- 2026-11-15 — Grid lessons: parts need an `id` or `value` or they share props (cells use
  `value: "row:col"`); slot handlers must compare with the context's `el`, not
  `currentTarget`; attrs may not read options (server check), so span rows live in state;
  `aria-expanded` goes on a group's cell, not its row (rows only expand in a treegrid);
  the editor covers its cell border to border so axe's target-size sees one target; a
  saved layout loads in a layout effect and saving waits for it (StrictMode re-runs
  effects); web.css squares any button with an `aria-label` and a lone SVG, so icon+text
  buttons carry their name in text.
- 2026-11-15 — Data Grid review pass (web-design-guidelines, react-best-practices,
  composition-patterns, by an independent reviewer) found 10 bugs; all fixed with tests:
  Shift-click ranges now follow on-screen order (groups) by row key; numbers and dates
  parse with UI SDK's locale-aware `parseNumber`/`parseDate`; edit messages belong to one
  cell; the toolbar is a labelled group, not a keyless `role="toolbar"`; the body is its
  own stacking context; checkboxes never take focus; range edges are logical; agent
  arguments are checked; the column menu has a real (tab-stop-free) button plus Wider and
  Narrower. Performance: rows subscribe to the virtualizer in their own component, the
  filter is deferred over cached row text, drag-resize saves once on release (and
  measures from the press, not summed `movementX`). API: toolbar parts
  (`DataGridSearch`, `DataGridFilters`, …) and every view state controllable.
- 2026-11-15 — **Step 4 done: Charts** (`chart`, `line-chart`, `bar-chart`,
  `scatter-chart`, `heatmap`, `segmented-bar`, `sparkline`, and `stat` with a trend),
  following the dataviz method: form before color, one axis only, color by entity
  (fixed slots, never cycled, a ninth folds to "Other"), thin marks (≤24px bars with 4px
  data ends, 2px lines, ringed dots, 2px surface gaps), ink-colored labels, a legend for
  2+ series that isolates on press, and a table twin for every chart. No pie or donut:
  segmented bar for a whole at a glance, ranked bars to compare. Palettes were run through
  the six-checks validator per surface: Base light and dark and Studio use the reference
  sets (low-contrast slots relieved by labels and the table); Blueprint's mid-blue paper
  needed its own set (CVD ΔE 14.6, normal 22.5, all ≥3:1), deliberately above the
  validator's dark lightness band, which assumes a near-black surface. Sequential ramps
  mix in OKLab (OKLCH swung Studio's amber ramp through pink). The drawing is
  `aria-hidden`; an HTML listbox of data positions (UI SDK roving focus with a custom
  `move` for heatmap rows) carries keyboard, screen reader, hover and agents. 27 unit
  tests (scale, primitive, charts; 9 of 10 mutations caught, the tenth an equivalent
  redundant guard), 12 e2e incl. axe with a tooltip and a table open, label contrast and
  right-to-left, and the gallery axe in 3 skins × 2 themes.
- 2026-11-15 — Charts review pass (independent reviewer, three skills, edge cases
  server-rendered) found 13 bugs; all fixed with tests: empty data and all-null last
  values no longer crash or draw NaN; stacked domains use running sums, so negative
  layers stay in the plot; share labels inside segments flip to near-black above L 0.56
  (every slot now ≥4.5:1, measured in e2e, since axe can't see an aria-hidden SVG);
  charts draw left to right in right-to-left pages and the arrows match; aria-orientation
  comes from state (none for a heatmap); heatmap rows stop at edges; sorted bars keep
  data-index keys for `onSelect`; a `locale` prop for server rendering; Escape dismisses a
  focus tooltip; pointer-leave only looks at its own chart; negative bar sparklines stay
  in their box and areas break at gaps; a scatter click pins the nearest point.
  `LineChart` takes `layout` ("line" | "area" | "stacked") like BarChart; stacked totals
  join readings and tables. Lesson: a handler passed through `usePart` props may close
  over an old render; read live state from the primitive's store instead.
- 2026-11-15 — **Step 5 done: Templates.** `auth`, `dashboard`, `settings`, `admin`,
  `inbox`, `chat-app`, `pricing` as registry blocks installing to
  `components/ui/templates/`, built only from UISet items, each with sample data in one
  place and handlers as props. Shown live at `/templates`. Checks: axe in Base light and
  dark, Blueprint and Studio (28 runs), a keyboard path per template, a 375px no-sideways-
  scroll check, an agent test driving three of them, and 4/4 mutations caught. Fixes it
  surfaced in shared items: the chat composer's toolbar wraps on phones; the shell's
  content padding is a variable (`--app-shell-pad`) so full-bleed pages can cancel it.
  Keyboard-first choices: team and customer removal go through row selection plus a
  confirmed bulk action (no pointer-only row buttons); toggles keep one name while
  `aria-pressed` carries the state. The site's link color now skips `[data-slot]`, since
  unlayered app CSS beats UISet's layers (documented for developers).
- 2026-11-15 — Templates review pass (independent reviewer, verified in a browser) found
  14 bugs; all fixed, the stateful ones with e2e tests and mutation checks (4/4): inbox
  folder links handled around the whole shell (the sidebar sits beside the list); the
  inbox list uses `activation="manual"` so arrows browse and Enter opens, focus moves to
  the message heading and Back returns it; settings panels `keepMounted`; confirm dialogs
  for bulk removal live outside the selection bar with `finalFocus` on the grid, and
  DataGridSelection's Clear returns focus to the grid; the dashboard ends ranges at a
  `now` prop and has an empty state; the chat app runs one answer at a time, aborts on
  unmount, doesn't call a deliberate stop a failure, never leaves zero chats, and numbers
  untitled chats so agent labels don't collide; OTP codes validate natively; Resend
  can't double-send; ids are `crypto.randomUUID()`; duplicate invites are refused; inline
  edits follow the form's rules; the workspace name has its own form. Composition:
  templates take handlers (`onSave`, `onDelete`, `onSend`, `onMove`, `onAction`) and
  `default…` data names where they keep state.
- 2026-11-15 — **The install test had a hardcoded item list**, so new items (data-grid at
  first) were built into the registry but never installed by the test. It now reads every
  item from `registry.json`: 91 items install, typecheck (TS 5.9) and build.
- 2026-11-14 — Next for Studio: a `studio-synth` block (the whole rack + engine) once
  alias rewriting for blocks is verified with the shadcn CLI.
- 2026-11-15 — Board review pass (independent reviewer, checked in a browser) found 12
  bugs; all fixed, with 6 new unit and 9 new e2e tests, 7/7 mutations caught. A filter no
  longer leaves the board's one tab stop on a hidden card (the primitive takes `hidden`
  and calls `roving.check()` when it changes). While a filter hides cards nothing moves,
  and Space says why. A `createBoardController()` connects `BoardCardDialog` to the board:
  dialog moves go through `moveCard` (column limits, `onLanesChange`, the Undo toast; full
  columns can't be chosen), and focus returns to the card, or its neighbor after a delete
  or an edit the filter hides. The add form hands focus back to its button, or to the new
  card when it fills the column. The dialog resets per card and only edits the assignee and
  labels it was given. A picked-up card is tinted, edged and dash-ringed, out-ranking
  base.css's focus ring. Touch drags from a grip shown on coarse pointers, so a finger
  still scrolls. Cards are described (priority, due, person, labels); columns aren't
  landmarks; live state moved out of `attrs`. `onAddCard` returns the id, and an
  uncontrolled board adds it; agents hear when a board can't open or add cards.
  Composition: `locked`, `messages`, `moveMessage`, `describeCard`. Upstream issue 10.
- 2026-11-15 — Scheduler review pass (independent reviewer, checked in a browser) found 10
  bugs; all fixed, with 6 new unit and 10 new e2e tests, 15/15 mutations caught. Events are
  native buttons, so Enter and Space open them (a `<div>`'s `press` only hears clicks).
  `addEvent` keeps the rules a drag does (hours, steps, sizes, overlaps) and reports
  `{ id, action }`; moves and resizes respect `locked`; same-titled events must be named
  by id; `removeEvent` is off the agent list (deleting goes through the confirm). Names
  are built from this render's tracks, so paging weeks never leaves stale days, and
  include the place. Focus never falls to the page: Delete hands it to the next event or
  the schedule, the dialog returns it to the saved event or a deleted one's neighbor
  (`createScheduleController`), and choosing a month day focuses its first event. The
  dialog resets per event, keeps the hours and steps, and ties its error to the field.
  Time zones: minutes are wall-clock in `timeZone`, and `now` is read there. Touch scrolls
  the schedule. Contrast: today's name is full-contrast text with an accent bar; event
  edges mix the series halfway to the text color (checked at 3:1 in all six skin/theme
  pairs). Room bookings gained keyboard booking. Also: agent items must be
  `{ value, label }` — the bridge drops other fields — so Board, Scheduler, Data Grid and
  Charts items were blank to agents until now; each now carries the row as a person
  reads it, with tests.
- 2026-11-15 — **Base Slider range bug**, found from a UI SDK dev warning in the e2e logs:
  the wrapper rendered range thumbs without `index`, so both answered as the first value.
  Each thumb now gets its index; a unit test pins it (mutation caught). Full check after
  the Board and Scheduler reviews: 143 unit and 142 e2e tests pass, and the install test
  installs, typechecks and builds all 100 registry items.
- 2026-11-15 — **Canvas** shipped as step 6 (part 2): a node editor composed from UI SDK's
  viewport, move, selection, lasso, spatial focus and connect behaviors, with a minimap,
  zoom controls, a toolbar, an inspector and `useCanvasHistory`. Review pass (independent,
  in Chrome) found 17 bugs; all fixed, 11/11 mutations caught, 22 e2e and 13 unit tests.
  Highlights: menu items run through `onAction` (Enter did nothing with `onClick`; the IDE's
  file menu had the same bug, fixed and tested); the inspector keys its whole body by node;
  `createFocusRecovery` plus Toolbar keep focus off the page after removals and undo; the
  minimap freezes its frame during a drag; pointer focus no longer pans; agent adds don't
  steal focus; the selection drops nodes that go; history skips no-op steps; wires sit on a
  physical layer for RTL; keyboard wires let Tab through and end when focus leaves; a
  3:1 accent for selection and drafts; rings scale with zoom; the zoom readout is live
  state, so zooming renders no React; nodes are named in visual order. The toolbar's name
  no longer contains the canvas's, because of upstream issue 9. Upstream issues 11–13.
- 2026-11-15 — **IDE** built as step 6 (part 3): FileTree, EditorTabs, CodeEditor,
  CommandPalette, ProblemsList, StatusBar and an `ide-app` page template. The shiki loader
  and token colors moved to shared `code/` files used by the chat kit too. Skins dress
  fields, so the editor's textarea undoes that in the skin layer (tested in all skins).
  Review pass running.
- 2026-11-15 — **Mobile** built (step 6, part 4): SwipeList (createSwipeActions + roving
  focus; Left/Right reach a row's actions, Escape returns), PullToRefresh (bindDrag +
  rubberBand, a Refresh button on focus for the keyboard, `touch-action: pan-x pan-down` at
  the top), WheelPicker and TimeWheel (bindScrollPicker on Listbox), Sheet and ActionSheet
  (Drawer; `await sheet.choose()`), AppBar and TabBar. Accent text uses `--mobile-accent`
  (primary pulled toward the text color) after axe caught `--ui-primary` text at under 4.5:1
  in base dark. Tested with real touch through CDP.
- 2026-11-15 — Mobile review pass (independent, in Chrome) found 15 bugs; all fixed, with 7
  new e2e and 5 unit tests, 11/11 mutations caught (a 12th was moot: `bindScrollPicker`
  already centers a wheel's starting value and glides to new ones, so that code went). Rows:
  focus goes back to the row after an action, or to the row now in its place
  (createFocusRecovery); a tap on an open row closes it, decided at press time; each row has
  an Actions menu, out of the tab order and out of sight until focused, for screen readers'
  own navigation; unlabeled rows are named by their content; a side's first action sits at
  the edge and alone fills the row past a full swipe; filled actions ring in their own text
  color; nothing gets selected during swipes and pulls. Agents: `run(row, action)` and
  `openRow` on **Messages**; a `danger` action refuses with "Needs a person" and points at
  the row's menu, whose item asks. Wheels snap (`scroll-snap-type`), show a value between
  steps (00:07), and keep focus on the value (upstream issue 21). Sheets: Drawer props pass
  through; with several snap points the sheet is 85% of the screen (UI SDK's cap) and its
  handle is a named button. ActionSheet's destructive choices carry `data-agent-confirm`.
  TabBar items are UI SDK Buttons (agents press them) and links leave modified clicks to
  the browser; AppBar takes `headingLevel`; PullToRefresh announces failures, hands them to
  `onError`, takes `messages`, and moves by a CSS variable instead of rendering per frame.
  The demo's Delete all can be undone, and a Help sheet shows two snap points. Upstream
  issues 20–21.
- 2026-11-15 — **Terminal** built (step 6, part 5): commands that print, stream (async
  iterables, `\r` progress redraws) or throw; ANSI colors as 8 tokens checked at 4.5:1 in
  all six skin/theme pairs (256/true colors keep the skin's, cursor codes are dropped);
  links; createInputHistory and createStickToBottom; Tab completion that leaves an empty
  prompt's Tab alone; Ctrl+C and Ctrl+L; agent `run` and `clear`. Lines live in a ref so
  React's double-run updaters in development can't print twice.
- 2026-11-15 — IDE review pass (independent, in Chrome) found 17 bugs; all fixed, with 11
  new e2e and 2 unit tests. **Focus rings across nine kits used `--ui-ring`, the 30% halo,**
  instead of `--ui-ring-border` (1.3–2.5:1): all fixed, and a static test now fails on any
  outline drawn with the halo. Tabs: `onClose` can refuse (to ask about unsaved changes),
  the parent picks the next tab (`nextTab`), focus lands on the next tab or the empty pane,
  and every open file keeps its own mounted editor (caret, scroll, undo). The editor keeps
  its own undo on `createUndoStack`: a bare-page experiment showed that in Chrome any text
  change on the page during typing ends a textarea's undo step, even in an animation frame
  (upstream issue 18). Its text is uncontrolled while typing (with an echo list, so lagging
  renders can't overwrite newer text), colors persist per line during edits, the current
  line is one moved bar, the gutter and colors are memoized, the cursor lives in a store
  only the status bar reads, linting is cached per file, and tree items no longer remount.
  Palette: focus returns where you were, Escape closes in any mode, ⌘P/⌘⇧P switch modes
  inside it. Tree: F2/Delete act on the focused item; agent selections open files; folder
  rings sit on the row (UI SDK's generic ring outlined the branch, issue 14). Editor: Page
  Up/Down move the caret, `dir="ltr"` and `translate="no"`, gutter-aware scrolling, glyph
  problem marks that survive forced colors, and a per-skin `--code-selection` that keeps
  4.5:1 (tested in all six pairs). Upstream issues 14–18.
- 2026-11-15 — **Step 7, Web Components (first slice)**: a separate `web/` build (its own Vite
  config, port 5640, and a Playwright project on 5642, so it never disturbs the React site)
  makes `uiset.js` (17 KB, 6 KB gzipped; UI SDK stays a peer) and `uiset.css` (includes
  UI SDK's web.css). Proven: UISet's skins style **UI SDK's own custom elements** with no
  React, since they emit the same `data-slot` attributes; axe passes in all six skin/theme
  pairs. `<uiset-root>` mirrors the React root; the knob and swipe rows register through
  `createParts` (the swipe list's outer slot became `root`, which custom elements need); the
  feedback layer now imports `observe` from `@ui-sdk/core`, so it's framework-free. 12 tests
  including one against the built files; 3/3 mutations caught. Docs cover plain HTML, Vue,
  Svelte and Solid. The rich kits (grid, charts, board, scheduler, canvas, IDE, chat,
  terminal, templates) are React-only for now; their primitives and CSS are framework-free,
  so they come over element set by element set.
- 2026-11-15 — **Step 7, web kit reviews and the remaining kits** (the owner: "Review the web
  kits first then implement Remaining kits next"). Independent reviews of the five web kits
  found 67 issues; all are fixed with tests, and every fix was mutation-checked (a mutation
  that slipped through got a sharper test, or showed dead code, which went). The ones worth
  remembering: properties a page sets before the element is defined were lost (now picked
  up everywhere, `upgradeProperties`); a redraw rebuilt focused things (legend buttons,
  column menus, header cells, toolbar tools, board cards), so each is now kept by key and
  patched in place; the data grid lost its tab stop when rows or columns went (the shared
  primitive now clamps the active cell, for React too), row checkboxes ignored clicks (a
  range drag captured the pointer; shared fix), and an invalid edit left by focus blocked
  every other edit (it now gives way); a stale chart pin drew a crosshair off the edge (the
  shared geometry now ignores keys the data no longer has, `focusKey`); Blueprint's chart
  slots 1 and 4 were the same lavender for everyone (re-picked with the validator, first
  six now clear every pair; `tests/unit/chart-palette.test.ts` guards it); the chat
  command menu dropped descriptions. Then Scheduler, Canvas (with toolbar, inspector and
  `history` undo), IDE (file tree, tabs, code editor, palette, problems, status bar, and the
  IDE template as a page), Agent Console, Terminal, sparkline and stat became elements. To
  keep React and web from drifting, more logic moved to framework-free modules: the
  terminal's run/stop/complete session (`terminal/session.ts`, React now runs on it), the
  sparkline's geometry, canvas wire descriptions, the IDE's `Problem` type and the IDE
  template's sample project and linter (`templates/ide-sample.ts`, shipped with ide-app).
  Web lessons: UI SDK's web tab and tree items wrap their own button or label (a tab's role
  went to an icon until the content sat in a `<button>`); a `default-*` attribute is read
  as an element starts, so it must be there at creation; `dialog.open = false` fires no
  events, so closes go through `api.close()`; an attribute observer on your own element
  loops if your draw writes that attribute unconditionally (`attr()` now skips unchanged
  values); a dialog trigger that opens with the same payload fires no `payloadchange`, so
  the palette resets its query on every open. The seven other page templates wait for the
  owner's call. Full check green (190 unit, 432 e2e incl. 214 web), install test 105/105.
  The web build is one module for every kit: uiset.js 89.5 KB gzipped, uiset.css 32 KB,
  and the markdown chunk 53 KB, loaded only by the chat.
- 2026-11-15 — **Step 7, page templates for Web Components** (the owner: "Yes, port them").
  Auth, pricing, dashboard, admin, settings, inbox and the chat app are web pages now
  (`web/templates/*.html`), built only from UI SDK's elements and UISet's, linked from the
  web index with every kit's page. The parts they needed that the web lacked became
  elements: the App Shell (`<uiset-app-shell>`: the same `uiset-sidebar` storage as
  React, Mod+B, a drawer below 48rem, tooltips on collapsed links), `<uiset-page-header>`,
  `<uiset-empty-state>`, `<uiset-chat-model-picker>` and `<uiset-chat-usage>` (the
  composer now puts its children in its toolbar); the data grid takes
  `data-part="selection"` actions and builds its tools when `toolbar` is set. Each
  template's sample data moved into a framework-free module (`templates/*-sample.ts`:
  pricing, dashboard with `summarize`, admin, settings, inbox, and the chat app's stand-in
  model), shipped with its template as an extra file, so React and web show the same thing.
  Fixed for React too: the model picker's descriptions sat beside the names (now under
  them), and untitled chats skipped numbers (they shared the turn counter). 19 behavior
  tests plus axe for every page in all six skin/theme pairs and a phone-width check;
  16/16 mutations caught. Full check green (190 unit, 494 e2e incl. 276 web), install test
  105/105. uiset.js is 92 KB gzipped (the templates are pages to copy, not in the build).
  Still React-only: the search field, copy button and stepper behaviors.
- 2026-11-15 — **Renamed to UISet** (the owner: "Go ahead with full rename to UISet with
  option 1 tagline"). Tagline: "Themes, components, kits and templates for Vercel's UI SDK."
  The owner asked about "UI SDK Kit"; "SDK" stays out of the name: UI SDK's Apache-2.0
  license (section 6) grants no use of Vercel's product names beyond describing where the
  code comes from, a name with it reads as Vercel's own (Vercel's official AI SDK
  components are "AI Elements"), and `@ui-sdk-kit/*` would be mixed up with `@ui-sdk/*`.
  Checked free on 2026-11-15: npm scope `@uiset` and package `uiset`, the shadcn namespace
  `@uiset`; uiset.dev, .app and .io have no DNS, uiset.com is registered. One pass renamed
  176 files (3,073 replacements) and 6 paths: `registry/uiset/`, `<UISet>`, `<uiset-*>`
  elements, `data-uiset`, the CSS layers `uiset.tokens`, `uiset.base` and `uiset.skin`,
  storage keys, `uiset.config.json`, the registry `@uiset` at `uiset.vercel.app` (a
  placeholder until a deploy is approved), the web package `@uiset/web` with `uiset.js` and
  `uiset.css`, and the planned repo `superzero11/uiset`. Older log entries now read UISet;
  the naming entry keeps Veneer. The README calls UISet a community project, not
  affiliated with Vercel. The tagline's "themes" are the API's skins (`skin`); `theme`
  still means light or dark. After the rename: full check green (190 unit, 494 e2e), install
  test 105/105.
- 2026-11-15 — **Step 7, broad kits for Web Components** (the owner chose "broad kits first,
  then check in"): Mobile, Board, Charts, Data Grid and Chat are elements now, each with its
  own page under `web/`, axe in all six skin/theme pairs, keyboard, pointer, events, script
  and agent tests (83 web tests in all), and every new behavior mutation-checked (8 + 5 + 6
  + 8 + 10, after tests were tightened where a mutation slipped). The chat log keeps each
  message's element and moves only what's out of place, so screen readers hear new text,
  not the conversation again (tested by watching the log's removals). Shiki is a peer of
  the web build like UI SDK (it had pulled 250 language chunks in); the build is three files. The pattern: kits whose
  markup follows live state are data elements (UI SDK's `render(el, instance)` hook, or a
  vanilla element around a primitive's root part) that take data as properties and report
  changes as events, so Vue and Svelte bind them like components. To keep React and web from
  drifting, the logic moved into shared framework-free modules: each chart's geometry now
  returns plain nodes (`chart/plots/*.ts`, drawn by React's ChartFrame and by the web frame;
  all React chart tests unchanged and passing), the grid's column and edit rules live in
  `data-grid/columns.ts`, icons in `shell/icon-paths.ts`, cable paths in `studio/cables.ts`.
  Primitive callbacks took UI SDK's `(value, details)` shape where a second argument was a
  bare value (`onAction(row, { action })`, `onAdd(column, { title })`), since a web
  element spreads the second argument into its event's detail. Web-only lessons, each now
  handled: a popup inside a row or header gets that row's pointer and key handlers on the
  web (React portals it), so menus are marked as handles; chart CSS sets `display` that
  outranks `hidden`; a dialog's `final-focus` is a selector read as it opens; setting
  `dialog.open` fires no events (use `api.open()`); a `title` attribute would give a chart
  the browser's tooltip (it's `label`); `hidden` and `submit` clash with built-ins (the
  board's property is `hiddenCards`, the composer's event `send`). The chat renders markdown
  with remark (unified, remark-parse, remark-rehype pinned as direct dependencies), loaded
  on demand. Bugs found on the way: the swipe list's focus recovery lost a removed row's
  place when cleanup runs after removal (fixed in the primitive, for React too); Blueprint's
  chat code blocks put the dark keyword color at 4.37:1 on its muted blue (now 0.84
  lightness, all six pairs pass); the chart refactor briefly produced duplicate React keys
  (fixed); the thread list's `select` met the rename box's native `select` (now
  `valuechange`). Full check green with Chat (179 unit, 300 e2e), install test 105/105.
- 2026-11-15 — **Step 7, Studio for Web Components**: `<uiset-patch-bay>` is a data element
  in UI SDK's sense: its root's `render(el, instance)` hook subscribes to the primitive and
  draws the cables, the same `cablePath` the React bay now uses (`studio/cables.ts`). Its
  ports take their names from the jacks' `aria-label`s (for agents and "Patched to …"),
  `bay.value` reads and sets the cables through a live `state` mapping (the primitive gained
  `cables()` and `setCables()`), and `api` exposes plug, unplug and clear. Faders, meters
  and step sequencers are UI SDK's own elements in UISet's classes, as in React. The web
  demo has an agent bridge now; 3 new web tests, 3/3 mutations. This is the pattern for the
  rest: kits whose markup follows live state (a board mid-move, a scheduler drag) render
  from properties inside the element, so Vue and Svelte bind props and events as with any
  component. `web/` is now in the root tsconfig (it was never typechecked). Two Board tests
  were ambiguous once the Canvas toolbar's own Undo shared the page, and ChatModelPicker
  passed a default while controlled (a UI SDK warning); both fixed. The install test caught
  the IDE template typing its tabs by inference, which differs without
  `noUncheckedIndexedAccess`; typed explicitly. Full check green (179 unit, 233 e2e incl.
  15 web), install test 105/105.
- 2026-11-15 — Terminal review pass (independent, in Chrome) found 19 bugs; all fixed, with
  5 new unit and 8 new e2e tests, 14/15 mutations caught (the Ctrl+C race is backed up by
  `stop()`, so its own removal goes unnoticed; accepted). Output now runs through a small
  screen with a cursor: `\r` returns to the line start without erasing (Python's
  `end="\r"`, `\r\n` split across chunks), `\b`, erase-line, column and cursor-up codes
  (ora and log-update spinners), styles carried across lines, escapes split across chunks,
  colon parameters, private sequences, OSC 8 links (http(s) only), bidi overrides dropped.
  Lines render memoized with one update per frame and `content-visibility`. Inverse is a
  solid fill (Jest's PASS/FAIL were 1.2–2.9:1), dim keeps its color, bright black is grey,
  color styles are scoped to terminal lines. Ctrl+C always returns the prompt; the log
  reads additions only and quiet lines are hidden; scrollback trims only while following;
  Tab quotes and lists on the second press; prototype names aren't commands; agents can't
  fake the echo; `messages` and `createTerminalController` (output from a socket). A dev
  remount used to stop repainting (a cancelled frame left marked pending) — caught by tests.
- 2026-11-15 — Rich text editor built on UI SDK with no editor library (no Tiptap,
  ProseMirror or Lexical), so a UI SDK app never mixes in a second UI stack. A flat block
  document (paragraphs, headings, quotes, code, lists with an indent, to-dos, dividers,
  images; runs with marks and mention tokens) edited through `beforeinput` on a
  contenteditable, redrawn from the document; "/" and "@" are UI SDK's TriggerMenu through
  its `TextEditorAdapter`; undo is `createUndoStack`; the toolbar is Toolbar, Toggle,
  Select and Popover. Agents see one component whose value is Markdown (`setValue`,
  `insert`, `clear`, one undo step each); the toolbar is agent-hidden. HTML in is a
  whitelist (paste is untrusted); HTML out is a fixed tag set. Quote blocks in a row are
  one quote in HTML and Markdown. Deleting everything leaves an empty paragraph. The same
  view backs `<uiset-rich-text>`, with the area as a createParts element.
- 2026-11-15 — **Phosphor and Ink skins.** Phosphor is dark only, Ink light only, like
  Blueprint and Studio's fixed schemes; the test loops skip the scheme a fixed skin
  doesn't have. Phosphor's Dim went from L 0.68 to 0.75 and its red from 0.72 to 0.75
  after axe found them under 4.5:1 on tinted surfaces. Ink's plan drew chart series as dots
  and hatching, but the chart kit fills marks with one color per series and a legend
  couldn't show which pattern is which, so data alone takes a muted, print-like set (like a
  color e-paper panel); the interface stays ink only. Inside inverse-video and solid rows,
  both skins reverse the muted tokens, so hints and counts stay readable. The stale "Coming
  next" band became "Five skins, one set of components".
- 2026-11-15 — **Rich text review.** An independent review found 25+ issues; fixed: two
  security holes (a link at a collapsed caret skipped `safeHref`; the editor's own
  clipboard format and app documents were trusted, allowing `javascript:` links,
  attribute injection through `level`, and a hang through a huge `indent`; now
  `sanitizeDoc` checks every document that comes in), triple-click delete merging the next
  block, no way out of a trailing code block, Enter swallowed by an empty "/" menu, the
  caret mapping after a line break in bold, Markdown marks inside words, typing over a
  selection dropping its marks, undo's caret, Escape losing the selection, an agent's
  insert re-reading the whole document (`applyMarkdown` now appends), Markdown round trips
  (C#, "1) ", "---", links with parentheses, code with backticks), input-method text
  ignoring typing marks, pasted tables, to-do boxes (click activation, named by task),
  read-only focus, web late `uploadImage`/`messages`, `value` attribute, removal leak.
  15/15 new mutations caught. Left as known: pasting "a\n\nb" into a list item ends the
  list; whole-document work per keystroke on very long documents; Backspace removes a
  whole grapheme in scripts where native editing removes one code point.
- 2026-11-15 — **Docs follow the registry.** `scripts/docs.mjs` writes docs/README.md,
  public/llms.txt, public/llms-full.txt, the served docs and the skill's catalog from
  registry.json, and fails when an item has no docs page. A new unit test checks that every
  item's files and registry dependencies resolve all its relative imports, as if installed
  alone; it found `chat-app` and `pricing` missing `icon-paths.ts`, and `canvas`, `mobile`
  and `dashboard` missing `toolbar`, `menu` and `empty-state`. The base skin now adopts
  shadcn's `--radius`. Known, from the docs pass: the chat composer offers agents only the
  trigger menu's `insert` (no `setValue`); a chat rename needs Enter or blur to save;
  per-answer controls repeat names across answers; React `ChatTool` has no built-in
  Allow/Deny; the composer has no `TriggerMenuStatus`.
- 2026-11-15 — **Check after the four-part push** (fixes, templates, rich text, skins, DX):
  typecheck clean; 346 unit tests; 611 e2e (React and web, every skin) green after fixing
  three tests that raced UI SDK's page announcer (it repeats a toast's text for a moment;
  lookups are now scoped to the toast region) and giving the template gallery 15s to load
  under a full parallel run; registry build and fresh-app install test 108/108. The
  "Five skins" band's sample forms are `inert` and hidden from assistive tech: the
  interactive specimen above already demonstrates them, and five copies repeated its
  field names for screen readers.
- 2026-11-15 — **Website rebuilt before launch**, from the owner's audit (two headers, no
  positioning, poor IA, no visible docs or skill, no logo, unclear SEO, no benchmark, no copy
  buttons, a shallow theme builder). Plan in design/site-plan.md. One shell (header with
  Docs, Components, Kits, Templates, Themes, Agents and ⌘K search; one footer); the home
  page argues the thesis (UI SDK gives behavior, UISet gives everything else) with live
  kits, the benchmark and the checks behind every item; a docs site with an introduction,
  installation, quick start, theming, AI, Web Components, migration and roadmap, a page per
  kit and skin, and a page per UI SDK component. Component pages load only their own
  example (examples split into `src/site/examples/`, metadata in `meta.ts`), show its code,
  carry UI SDK's own API reference and accessibility sections (extracted from the installed
  `@ui-sdk/react` docs at build, Apache-2.0, credited, links rewritten), and show the
  example's live `agent.snapshot()`. Every page is prerendered with its title,
  description, canonical link and structured data; robots.txt welcomes AI crawlers.
  Found on the way: bands and install commands were grids whose column grew to the widest
  child, so /kits was 1,602px wide on a phone and the hero's copy button was cut; pages that
  load lazily ignored a `#section` in the address on arrival.
- 2026-11-15 — **Benchmark method.** Mirrors UI SDK's comparison on our own kits: the same
  prompt and page for both approaches, the browser approach getting Playwright-MCP-style
  tools (snapshot, click, fill, press, select, check) that return the snapshot after each
  action, the bridge approach getting snapshot, act and query; the harness checks the page
  afterwards. Tokens are published per task but kept out of the headline: Claude Code's own
  ~67,000 tokens of instructions dominate them for both approaches. Claude Code shortens
  very long command output, so browser agents saw less than the full grid snapshot; that
  favors browser tools, and the README says so.
- 2026-11-15 — **Theme generator skins don't set `color-scheme`.** In the `uiset.skin` layer
  it would override the `color-scheme` that `[data-theme]` sets in `uiset.tokens`, so
  `theme="light"`/`"dark"` would stop pinning the scheme and nested roots would break. A
  unit test asserts it. The old /theme builder and its test are removed; /theme now opens
  the generator.
- 2026-11-15 — **Launch notes from the rebuild.** The static build (`pnpm build:static`)
  prerenders with Playwright, so the deploy needs a browser at build time (install
  Chromium in the build command) or a prebuilt upload. The site's URL is assumed to be
  https://uiset.dev; meta, the sitemap, llms.txt and the registry all read it from
  `homepage` in uiset.config.json, so that's the one place to change it.
- 2026-11-15 — **Nested corners are concentric.** The owner spotted the segmented control's
  track rounder than its chosen item: base.css had put the track on the popup radius
  (1.5×), 12px around a 5px item. The track now keeps UI SDK's radius, whose item is that
  radius less the 3px gap and edge; Studio's track is 8px around its 3px pads with a 4px
  gap. A scan of every page (each rounded box against a rounded child in its corner) found
  the same fault in toolbars: a select or menu button kept the full radius. Controls in a
  toolbar now take the toolbar item radius (the rich text toolbar, 4px inside the editor,
  uses the radius less 5px; Studio's toolbar is 6px around 3px pads). The scan is clean in
  all five skins.
- 2026-11-15 — **Review of the rebuilt site** (Web Interface Guidelines, by a separate agent):
  fixed the skip link hidden under the sticky header, the search button's missing name on
  narrow screens, no theme switch on phones, no page-level `color-scheme` (light scrollbar
  in dark mode, and a flash of the wrong scheme on prerendered pages; a pre-paint script now
  applies a kept choice), focus going to an unnamed `<main>` after navigation (now the
  page's h1), "Loading…" between pages and on a cold load (pages and their Markdown now load
  before the address changes, and before the first render), lost scroll on Back, the docs
  sidebar coming before the article in tab order, every docs table named "Table", every copy
  button named "Copy" (CopyButton takes an `aria-label`), straight quotes, a ⌘K hint that
  never showed, and the search index and benchmark screens in the entry bundle. Also found:
  the terminal kit wrote its welcome text before mounting, which on a heavy page warned
  "state update on a component that hasn't mounted yet"; writes before mount now wait for
  it (test in tests/unit/terminal-mount.test.tsx, mutation caught).
- 2026-11-15 — **In-page links and the Studio kit, from the owner's review.** Links to a
  section of the same page (/kits#scheduler, the docs' On this page) jumped back to the top:
  the Back-button scroll restoration added in the review pass handled every `popstate`,
  including the browser's own fragment jumps, with "saved position or top". The router now
  leaves a same-page jump to the browser, keeps the reading position in the history entry as
  you scroll, and on Back goes to the saved position, else the #section, else the top (test
  in site.spec; the original bug put back fails it). The Studio kit was pinned to its own
  skin on /kits, and its stage painted `var(--studio-rack)` unlayered, which left Blueprint,
  Phosphor and Ink text at about 1.1:1 over the page; the stage is hardware only in Studio,
  the band opens in Studio and then follows the skin picker (Base included), and the rack is
  now axe-checked in all five skins × both themes (stage mutation fails 3 of 10). On the
  owner's follow-up the band no longer opens in Studio while the page shows Base (that was
  misleading): it follows the picker from the start, with a link to see it in Studio.
- 2026-11-15 — **Docs examples match the components page.** The owner found most docs examples
  looking different from the gallery: the article's prose rules (`h2` size and margin, `p`
  width, list and inline-code styles, `line-height: 1.7`) reached into live examples, so a
  dialog's or calendar's `h2` came out as a section heading, and the frame stretched examples
  to 614px against a gallery card's 340px. The prose rules now stop at a nested `<UISet>`, the
  preview has the gallery's type context, and examples are card width (22rem), centered; wide
  ones take the frame. tests/e2e/docs-examples.spec.ts compares every element's type and
  spacing, and the width, for all 55 components (both mutations fail all 55). The same guard
  went on `.band h3`.
- 2026-11-15 — **Code blocks: the first line sat 4px right.** UI SDK styles every `<code>` as
  inline code; inside `<pre>` its padding indents only the first line. It hit the site and the
  chat kit's code blocks. base.css now resets `pre > code` (padding, radius, tint); a test
  measures each block's first character against its edge (mutation fails).
- 2026-11-15 — **Data grid column menus return focus to their own column.** React: a column
  menu's button doesn't take focus on press, so UI SDK returned focus to whichever header
  had it before (Escape from Status's menu went to Region), every time. Web: the same check
  ran only if focus was already in that header, which a menu closed within a few
  milliseconds (reduced motion, fast input) never reached. Both now send focus to the menu's
  column header when the menu closes from itself (`escape-key`, `item-press`,
  `trigger-press`, `close-press`), and leave it where it went otherwise. New React test;
  the web test that failed when run alone now passes alone and in its file (mutations fail).
- 2026-11-15 — **Safari and Firefox.** The e2e suite now runs in WebKit and Firefox too, for
  React and Web Components (about 2,000 runs). Playwright's Firefox won't start on this Mac
  ("Could not find profile folder", even with a hand-made profile), so Firefox runs in
  Playwright's Linux image (`scripts/test-firefox-docker.sh`), as in CI. Real bugs fixed:
  Safari doesn't focus a clicked button, so focus that should come back after a click (the
  board's add form, the canvas inspector) stayed on an app's `<main tabindex="-1">`
  (`returnFocus` in `uiset/focus.ts`, used wherever kits return focus); the rich text
  editor lost its selection when a popover returned focus (it now re-applies it on focus);
  Back between sections on the site jumped to the top in Safari; Firefox added the data
  grid's scroll box as a second tab stop; Blueprint's checked switch and slider fill were
  invisible in Windows high contrast in Firefox (hatching is dropped there). Test-side:
  Safari's Tab skips links and buttons, so keyboard-order tests press Option+Tab there;
  clipboard permissions and CDP-driven touch and IME tests run in Chromium only; Safari has
  no forced-colors mode; Firefox empties the data of a script-made paste event, so paste
  tests skip there; the heaviest pages get more time. Known: Playwright's Firefox build
  crashes (signal 11 in the content process) when automation inspects the canvas pages and
  the Agent Console (axe's structural rules, and once a plain `evaluateAll`); selecting and
  moving nodes by hand in the same build doesn't. Those three tests are `fixme` in Firefox
  only; report to Playwright with a reduced case.
- 2026-11-15 — **Where it lives.** Code: github.com/superzero11/uiset (public, created by the
  owner). Site and registry: https://uiset.dev, a Vercel project in AppsYogi's Team
  (`apps-yogi-team`, Pro), where the domain is registered; uiset.vercel.app belongs to
  someone else. Deploy with `vercel build --prod` then `vercel deploy --prebuilt --prod
  --scope apps-yogi-team`, since the build prerenders pages in a local browser. npm:
  `@uiset/web` needs an npm organization named `uiset`.
- 2026-11-15 — **Lighthouse pass, and two prerender bugs.** Every prerendered page linked its
  on-demand CSS and code to `http://localhost:5698` (the prerender's own server): deployed,
  visitors' browsers would have asked their own machines for them. The prerender now makes
  them relative, drops preloads for chunks the drawn page doesn't need (the components page
  had 331), keeps the fonts' stylesheet non-blocking, and refuses to write a page that still
  names localhost. The fonts load without holding up the first paint. Lighthouse, on the
  prerendered build: accessibility 100 and SEO 100 on every page; best practices 100, except
  /components at 89 (the one-time-code input handles paste itself, which Lighthouse flags);
  performance on desktop 94 to 98; on Lighthouse's mobile profile 74 to 84 for docs, agents
  and the generator, 47 to 56 for home, kits and components. Known: the app renders each page
  afresh over the prerendered HTML (createRoot), so the largest paint on home and kits lands
  when the app's code has run (7 to 9 s on the mobile profile). Hydrating instead needs the
  first client render to match the saved page (theme, skin and kit in the address, the
  scheduler's dates), a follow-up.
- 2026-11-16 — **Public.** The code is on github.com/superzero11/uiset and the site on
  https://uiset.dev (prebuilt here and uploaded; Vercel's Git deploys are off, since its
  build machines have no browser for the prerender). Commits use the GitHub no-reply address,
  which GitHub requires for this account. Checked live: every page and deep link serves its
  prerendered HTML, `/kits/` redirects to `/kits`, the registry, llms.txt, docs Markdown,
  sitemap, robots and social card have the right types, and the pages load with no console
  errors or failed requests. `REGISTRY=https://uiset.dev scripts/install-test.sh` installed,
  typechecked and built all 108 items from the live registry; `superzero11/uiset/<item>`
  resolves through GitHub. Known: an unknown path answers 200 with the app's not-found page
  (a soft 404); CI won't run until the GitHub account's billing lock is lifted.
- 2026-11-16 — **The README tells the home page's story, with pictures.** The first README
  read like a reference manual. It now follows the home page: the pitch, UISet over UI SDK,
  three install steps, what's in the set, a gallery of the kits, the skins (an animation of
  one form through all five), the theme generator, the agent benchmark, docs, templates, Web
  Components, the quality bar and the roadmap, with uiset.dev linked at the top and from
  every picture. The pictures are drawn from the running site by `scripts/readme-assets.mjs`
  (`.github/assets/*.webp`, about 740 KB), so they can be redrawn when the site changes; the
  banner has light and dark versions. Per-kit API stays in the docs.
- 2026-11-16 — **`@uiset/web` 0.1.0 is on npm**, published by the owner under the `uiset`
  npm organization (MIT, homepage the Web Components guide, peers pinned to UI SDK
  `0.1.0-beta.2`). With the registry and site already live, 0.1.0 is released: the changelog
  carries the date, and the README links the package with a version badge.
- 2026-11-16 — **Real 404s, and the first paint keeps its font.** Every unknown address used
  to be rewritten to the app with a 200 (a soft 404). vercel.json now has no catch-all: the
  build writes `dist/404.html` (the not-found page, marked noindex, with no canonical), Vercel
  serves it with a 404 status, `/theme` redirects to `/themes/generator`, and the prerender
  fails if any page links to an address that isn't a page or a file. Mobile LCP was the same
  paragraph drawn twice: once from the prerendered HTML in the fallback font, then again by
  React after the web font had loaded, slightly larger, so Chrome counted the second, late
  paint (home 5.9 s, kits 6.3 s on Lighthouse mobile). The fonts now come from the site
  (`scripts/fonts.mjs` → `public/fonts`, OFL licenses alongside, `src/site/fonts.css`) and
  index.html preloads Instrument Sans, so the first paint already uses it and React's redraw
  is the same size: in local runs the observed LCP equals first paint on home, kits and docs,
  and visitors no longer connect to Google. Hydrating the prerendered DOM would avoid the
  redraw entirely, but the prerender saves the browser's DOM rather than React's server
  output (no text separators or Suspense markers), so it isn't a drop-in change.
- 2026-11-16 — **Search palette fills its dialog.** The palette kept its standalone 22rem
  width inside the 40rem dialog, and the empty-results message (a live region that's always
  there) was padded even when empty, leaving a gap under the field. A test checks the widths
  and the gap. The placeholder is shorter so it fits a phone. The favicon was still the old
  Veneer "V"; it's the UISet mark now.
- 2026-11-16 — **UI SDK 0.1.0-beta.5, and CI by hand.** UI SDK's `beta` tag reached beta.5
  (its `latest` tag is beta.3). UISet moved its pins without code changes: web.css is
  byte-identical, and the bridge changes (Combobox `setValue` refuses non-items, read-only
  inputs show as disabled, `registerTools` passes `consequentialHint`) don't touch UISet's
  usage. `registerTools(agent, { allow: () => true })` stays: the bridge's own `allow`
  (Agent Console approvals) already sends every `step.confirm` to the person first.
  Registry, docs and the README say beta.5; `@uiset/web` 0.1.1 carries the new peers (the
  owner publishes it). The GitHub account's Actions are on hold, and a run that can't start
  showed as a failed check on every commit, so CI is `workflow_dispatch` only until that's
  lifted (the file says how to restore its triggers); `pnpm check` runs before every change.
- 2026-11-16 — **Launch submissions.** Opened shadcn-ui/ui#12725 (`@uiset` in the registry
  directory; fork superzero11/ui), birobirobiro/awesome-shadcn-ui#772 (Registries) and
  bytefer/awesome-shadcn-ui#61 (UI Libs). registry.directory took a POST submission (pending
  review; its update token is in `launch/`, outside git). skills.sh lists skills from install
  telemetry, so one `npx skills add superzero11/uiset` installed all 14. Filed
  vercel-labs/ui#607–#624 from ROADMAP 3c (verified on beta.5) and added UISet's case to #541.
  Once #12725 merges: send registry.directory the `namespace`, switch posts and docs to
  `@uiset/...`, and tag @shadcn. 21st.dev needs the owner's account. Posts and clips are in
  `launch/`.
- 2026-11-16 — **The first paint no longer waits for scripts, and slow phones keep one LCP.**
  On slow 4G with 4× CPU (Playwright, Pixel 7), the live pages painted at about 2 s and
  reached LCP at 5–6 s: the site font still arrived after the first paint there, so React's
  redraw came out larger and counted again, and forty module preloads competed with the CSS
  and font. Now Instrument Sans (preloaded) uses `font-display: block`, so its text waits for
  it and the redraw is the same size (the skins' faces keep `swap`), and the prerender drops
  every module preload (the entry fetches its imports itself). Same conditions, medians of 3:
  home LCP 6.0 s → 1.2 s, docs 4.0 s → 1.2 s, kits 1.7 s → 1.4 s; the app starts 0.25–0.5 s
  later. Lighthouse mobile, local: home 0.67 → 0.79, kits 0.57 → 0.65, docs 0.78 → 0.93.
  `dist/app.html` is gone (it only existed to read those preloads).
- 2026-11-16 — **A daily community watch.** A scheduled task (9:30 IST, read-only) reports
  stars, traffic, npm downloads, the directory PRs, the filed UI SDK issues, mentions and new
  feedback, and keeps a ranked backlog of capabilities people ask for in `launch/watch/`.
- 2026-11-16 — **Patch bay: cables hold inside a scaled container.** Found while filming the
  Studio kit with a zooming camera: the patch bay turned screen positions into its own with
  plain subtraction, so under an ancestor's `transform: scale()` a re-measure put the cables'
  ends off their jacks (74 px at 0.7×) and a dragged cable trailed the pointer. `localPoint`
  in `studio/cables.ts` divides the scale back out (the element's screen size over its layout
  size); the React patch bay, its drag point and the web element all use it. An e2e test for
  each scales the rack, forces a re-measure and checks the ends on screen. `@uiset/web` 0.1.2.
- 2026-11-16 — **What to build next, from research.** Demand (shadcn-ui/ui and
  vercel-labs/ui issues and discussions, Hacker News) set against supply (940 registry
  entries): 2% of the official directory names keyboard or screen reader support, 1% has
  sound, none ships Web Components or lets an agent operate the UI. So build where demand is
  proven and those are missing. Write-up and ranked backlog in `launch/` (not in git). The
  first batch is the small, most-asked components and the docs that say what already exists.
- 2026-11-16 — **Table.** A real `<table>` inside UI SDK's Scroll area, so the scrolling
  region is a tab stop only while it scrolls, and `data-at-x-start` draws the kept column's
  edge. Borders are separate, not collapsed (a sticky cell's collapsed border scrolls away).
  Stacking is a container query on the table's own width; a table that stacks states every
  role itself, because browsers have dropped table roles when CSS changes `display`, and its
  headings stay in the tree, clipped. Each column's heading is copied onto its cells for the
  stacked layout to print, with empty alt text so screen readers don't read it twice.
- 2026-11-16 — **Code block.** The scroller is a named group, not a region: a docs page of
  code blocks shouldn't be a page of landmarks. Each newline sits between the line elements,
  not inside one: a marked line is an inline block, and with the newline inside it the next
  line ran off to its right (seen by eye, line 5 missing). A marked line takes the page color,
  not a tint of the accent: token colors are checked against the block's color and the
  page's, and Blueprint's tint failed 4.5:1. The package manager is a UI SDK preference, so
  every command on a page follows one choice.
- 2026-11-16 — **Inline edit.** A primitive on `createInlineEdit`. The value is a button, so a
  press, Enter or Space edits; F2 too. Tab is left to the browser (focus moves on, and
  leaving saves) because the helper's own Tab keeps focus for a grid to place; text that
  can't be saved keeps focus in the field. The value's button is gone while the field shows,
  so the new one takes focus as it arrives after Enter, Escape, Save or Cancel. Save and
  Cancel cancel both `pointerdown` and `mousedown`, so a press there isn't first read as
  leaving the field, which saves (Safari doesn't focus a clicked button).
- 2026-11-16 — **Upload.** UI SDK's File input holds the files; a framework-free queue
  (`upload/queue.ts`) holds each one's status and runs the app's `upload` a few at a time.
  An upload canceled before it began is never started: React's Strict Mode stops and starts
  the queue in one tick, and the first version started both, so the example's "fails once"
  file never failed. Cancel and Retry are UISet buttons out of the Tab order, like UI SDK's
  Remove; Enter on a row that stopped retries it. The root is a group named by `label`, so
  agents find "Attachments" rather than "Choose files".
- 2026-11-16 — **Data grid: the editor's ring was outside its cell** (owner's report). The
  editor asked for an inset ring (`outline-offset: -2px`) with a plain class selector, and the
  skin's default ring for any focused part, added later with `:focus-visible`, outranked it:
  the ring sat four pixels outside the cell, over its neighbours. The editor now states its
  ring where it has focus. The other inset rings (chart points, terminal, IDE, tab bar,
  sidebar, scroll areas, the grid's own active cell) were measured in the browser and are
  right.
- 2026-11-16 — **Data grid: a list column's editor is UI SDK's Combobox** (owner's request:
  the browser's datalist "goes out of sync with the UI"). A datalist's arrow and list are
  the browser's and take no skin. The grid keeps `createInlineEdit` for text, numbers and
  dates; for a column with `options` the cell renders a Combobox instead, open, with the
  current option highlighted. The primitive gained three small things so an editor of its
  own can finish an edit: `typed()` (the character that started it, set before the edit
  starts because the web element draws as the state changes), `choose(text)` (saves through
  `onCellEdit`, ends the edit, puts focus back on the cell; the same value saves nothing)
  and `leaveEdit(refocus)`. Escape refocuses the cell; a press elsewhere doesn't. Tab saves
  the highlighted option, as it saves text in the other editors. The popup sits inside the
  cell, which takes no pointer while editing, so the list asks for it back, and a press in
  it is marked `data-grid-control` so it isn't read as the start of a range drag. On the
  web the same `<ui-combobox>` is built in the cell; selecting the text or applying the
  typed character waits a tick, since the combobox fills its input as its parts connect.
  Tests: 3 unit, a keyboard-and-pointer test and an axe pass with the list open in each
  build, in Chrome and WebKit; 12/12 mutations caught after two tests were strengthened.
- 2026-11-16 — **Vue and Svelte guides, and what writing them found in `@uiset/web` 0.1.1.**
  Each guide was written against a new Vite app and every code block in it ran there. UI
  SDK's native Vue and Svelte components take UISet's look from `uiset.css` alone, so the
  guides offer both routes. To fix in `@uiset/web`, none done yet: (1) Vue can't set
  attributes that share a name with a read-only member (`<uiset-data-grid>` `label`,
  `locale`, `selectable`, and `editable`, which throws; `<uiset-search-field>` `label` and
  `shortcut`; `<uiset-rich-text>` `label`; `<uiset-agent-activity>` `source`), so the Vue
  guide binds them with `.attr`; (2) `values="4,6,,8"` on a sparkline and `trend` on a stat
  break when a framework sets them as properties; (3) no type declarations; (4) `uiset.css`
  carries the demo pages' rules: an unlayered `body` rule, `uiset-root { min-block-size:
  100dvh }`, Instrument Sans on `uiset-root`, and 36 `.web-*` classes; (5) importing the
  module in Node throws "HTMLElement is not defined"; (6) `toolbar="false"` still shows the
  toolbar, while the stepper's `linear="false"` turns it off; (7) the search field's Clear
  fires `valuechange` but no `input`, so Vue's `v-model` misses it; (8) a direct child added
  to `<uiset-app-shell>` after it mounts never appears; (9) hydrating after the elements are
  defined mismatches in both frameworks. Docs fixed now: the pnpm install line (pnpm takes UI
  SDK's `latest` tag, an older beta), the web page's list of skins, and where the guides are.
- 2026-11-16 — **`@uiset/web` 0.1.2: the problems the guides found, fixed.** Owner: "Yes,
  fix them". (1) Each attribute that shared a name with a read-only member or method is now
  a property that writes its attribute; a unit test reads every element class and fails if
  a member hides an attribute again. (2) One `isOn` in `dom.ts` reads every presence
  attribute, so `"false"` is off everywhere, the root's `sound` and `haptics` included.
  (3) `values` and `trend` take the attribute's text as a property. (4) The search field's
  Clear dispatches `input` on its input, and `valuechange` follows from the one listener.
  (5) The app shell adopts children added after it mounts (its own `appendChild`,
  `insertBefore` and `removeChild`, and an observer for the rest). (6) `web.css` is only
  what the elements need; the demo pages' layout, `body` rule and web font moved to
  `demo.css`, which only they load. (7) Element classes extend `ElementBase`
  (`HTMLElement` where there is one), so the module imports in Node and defines nothing
  there. (8) Types: `scripts/web-types.mjs` emits declarations after the build, rewrites
  the `@/` paths and checks the result as a consumer would, with `skipLibCheck` off. UI SDK
  primitives can't be written into a declaration (their inferred types name UI SDK
  internals), so the ten primitives are marked `@internal` and left out, and the kits made
  from them are typed by what a page sets and calls: `UISetBoard`, `UISetSchedule`,
  `UISetCanvas`, `UISetTerminal`, `UISetSwipeList`, `UISetPatchBay`, `UISetKnob` and the
  five charts. Their script APIs are written out, and `tests/unit/web-types.test.ts`
  makes the typecheck fail if one drifts from its primitive; it also fails if the build
  defines an element the tag map doesn't name. Not changed, by choice: the key color stays
  `data-key` with three variables (no root attribute), and hydrating markup after the
  elements are defined still mismatches, so the guides keep their import order. Checks:
  typecheck; 427 unit tests; the web build with its declaration self-check (`skipLibCheck` off, lib ES2022);
  the whole browser suite in Chrome and WebKit, React and web (1,469 passed, 6 skipped, 1
  failed, below); the web tests in Firefox in Docker (322 passed, 7 skipped: 315 in the
  run, and 7 rerun green after one loose assertion was fixed and six were traced to a host
  test run and a source edit made while Firefox was running); the static site (92 pages).
  Both guide apps were reinstalled from the final tarball and rerun: Vue `vue-tsc`,
  `strictTemplates` and a type probe pass, 224 browser checks pass; Svelte `svelte-check`
  passes, 205 browser checks pass. 27/27 mutations caught. Still open in `@uiset/web`:
  events are untyped, and `v-model` works on the search field only (the guides show the
  bind-and-listen pair for the rest).
- 2026-11-16 — **A WebKit-only intermittent failure in the React Mobile kit, not fixed.**
  "a value an agent sets on a wheel stays, while the sheet is still settling" failed once
  in the full run, 1 of 8 alone, and 5 of 10 with ten copies in parallel. The Mobile kit is
  unchanged since the last commit (one comment in `swipe-list.ts`), and the same test passed
  in the batch 1 run. It is the timing in upstream note 21 (WebKit rests a sheet a few
  hundred ms late), so the workaround in `WheelPicker` may not always win. Needs its own
  look.
- 2026-11-16 — **Canvas: `addNode` renders before it returns.** The Firefox run failed
  "agents add, wire, move and select nodes by name": the step after `addNode` looked the new
  node up in the options of the last render, and React hadn't rendered yet ("No node Log").
  Chrome and WebKit happen to render in time. `onAdd` now sets the nodes inside `flushSync`.
  A unit test adds a node through the controller and looks for it in the same tick; without
  the fix it fails.
- 2026-11-16 — **A Firefox crash that is the test tooling's, not the upload's.** In
  Playwright's Firefox (in Docker), `expect(section).toContainText(...)` on the upload example
  followed by an axe scan of that section crashes the page: 4 runs of 4, against 0 of 12
  when the test waits another way, and 0 of 4 when a different section is scanned. The
  phone-width tests wait with a DOM query and scan one section per page load. Nothing a
  person does reaches it.
- 2026-11-16 — **Checks for this batch.** Typecheck; 422 unit tests; the web build; the whole
  browser suite in Chrome and WebKit, React and web (1,425 passed, 6 skipped; one WebKit
  canvas drag test failed under the parallel run and passed 3 of 3 alone); Firefox in Docker
  (695 passed, 16 skipped, 5 failed: two were the tooling crash above and one the canvas
  bug, all three fixed and rerun green in Firefox; a page-heading focus test and a chat
  streaming test passed alone); a fresh-app install, typecheck and build of all 113 items.
- 2026-11-17 — **The WebKit wheel failure, found and fixed.** Owner asked about the open
  items. Logging scroll, focus and selection on the hour wheel showed the cause: the
  selection the agent makes arrives while a scroll on the wheel (from the sheet opening) is
  still settling, and `bindScrollPicker` doesn't glide to it (upstream note 25). The wheel
  kept showing 8 with 3 selected; when the sheet came to rest, Drawer revealed the focused
  option with a smooth `scrollBy`, and the picker chose each option it passed, ending on 5
  (or 2, or 12). The agent highlight's `scrollIntoView` wasn't it: with that turned off, it
  still failed. `keepWheelOnValue` (shared by React's `WheelPicker` and `<uiset-wheel>`)
  checks when a scroll ends, and 120 ms after a new value, whether the selected option is
  in the band, and if not scrolls it there at once, which the picker reads as the same
  value. Probe: 8 of 12 runs failed before, 0 of 16 after. The test: 48 of 48 (React and
  web, 24 each, three workers); with the helper turned off, the React test fails again.
- 2026-11-17 — **`@uiset/web` events are typed.** Elements extend `Evented<Events>()`, a
  base typed as UI SDK's `UiElement<Events>` (the grid, generic over its row type, declares
  its listeners in a merged interface instead: a class can't use its own type parameter in
  its base). The kits made from primitives intersect `UiElement<…Events>` into their types.
  Each element's map is exported (`UISetKnobEvents`, `UISetDataGridEvents<Row>`, …). Tests:
  type checks in `tests/unit/web-types.test.ts`, and a unit test that every event a module
  dispatches is in its map; 4 mutations caught.
- 2026-11-17 — **`v-model` on every element with a value.** Vue's `v-model` on a custom
  element sets `value` and reads it on `input`. Eleven more elements now keep that: the
  stepper and chat threads gained a live `value`, the composer's is its text, the wheel's
  is its listbox's, and each fires `input` once a change is in (`change` too for a finished
  choice; the knob's on `valuecommit`). Found on the way: the browser reads lifecycle
  callbacks once, at `define`, so the knob and patch bay are wired in createParts' root
  `render` hook, which runs again when a property is set, so the wiring happens once per
  element; UI SDK's `<ui-select>` and `<ui-listbox>` fire their own `input` and `change`,
  which bubbled out of the model picker and wheel as a second report, so those stop at the
  part; and the knob's `value` was a controlled option, so a page that set it froze the
  knob. Its value now follows a turn unless `valuechange` is refused (CHANGELOG, Changed).
  Checked in a real Vue 3.5 app (29 checks, Chrome and WebKit) and in
  `frameworks.spec.ts`, which does what `v-model` does by hand; 8 mutations caught. Vue's
  server compiler rejects `v-model` on custom elements, so the guide says to use the pair
  there.
- 2026-11-17 — **Hydrating server-rendered HTML: `data-uiset-hydrating`.** Tested with Vue's
  `renderToString` and Svelte's `render`, hydrated in Chrome and WebKit. Module loaded
  before hydration: in Vue, the app shell had already laid out its children and Vue threw
  the page away ("Hydration node mismatch"); Svelte reported "Failed to hydrate" and
  rendered again. After: Vue wrote arrays as attributes and the grid, stepper and patch bay
  stayed empty. Now `defineElement` holds an element's first `connectedCallback`, and
  `holdRender` a createParts root's `render`, while an ancestor has `data-uiset-hydrating`;
  removing it draws them in the order they connected. With the module loaded before
  hydration and the attribute removed after, both frameworks hydrate with no warning and
  every element draws with its data. `<uiset-root>` isn't held, so the skin applies at once.
  A test in `frameworks.spec.ts` checks the held tree is the server's and that it draws on
  release; 2 mutations caught.
- 2026-11-17 — **Batch 1 as Web Components.** `<uiset-table>` (your `<table>` in a scroll
  area; stacked roles and labels; a framework can still add and remove the table, as with the
  app shell), `<uiset-avatar-group>`, `<uiset-count-badge>`, `<uiset-code-block>`,
  `<uiset-code-tabs>`, `<uiset-package-command>` (`web/src/content.ts`), `<uiset-inline-edit>`
  on the shared primitive (`web/src/inline-edit.ts`) and `<uiset-upload>` on UI SDK's file
  input with the shared queue (`web/src/upload.ts`). The package-manager preference moved to
  `code-block/commands.ts`, so React and web share one choice. Found on the way: UISet's
  icon-button rule (`[aria-label]:has(> svg:only-child)`) squeezed a labelled copy button's
  text, so the web copy button wraps its label in a span as React's does; UI SDK's web tabs
  need a button in each tab; UI SDK's drop zone spaces the trigger's `display: contents`
  wrapper, so the space never shows (UISet spaces the button in `web.css`); taking UI SDK's
  remove part out of an upload row while its item was binding left the item unbound (no
  role, no tab stop), so Remove stays and is hidden by an unlayered rule; and a part's own
  `display` beats `hidden`, so parts show by presence (`showIn`). Compared by eye with the
  React examples, and looked at in five skins at phone width. Tests: axe in every skin ×
  theme with the inline edit's error and an upload showing, and each element's behavior by
  keyboard, pointer and agent, in Chrome and WebKit; 10/10 mutations caught. `@uiset/web` is
  126 KB gzipped (118 before) and its CSS 40 KB.
- 2026-11-17 — **`<uiset-upload>` keeps what's set before it upgrades.** `upload` and
  `messages` were plain class fields, which replace a property a framework set before the
  element was defined, and a `value` set before the element built was dropped. Now accessors
  over private fields, with the files held until it builds. A test sets both on an element in
  a template's content (not upgraded) and adopts it; 2 mutations caught.
- 2026-11-17 — **Another Playwright-Firefox page crash, the test's.** The Content page's axe
  tests crashed Firefox's page in all six skin × theme runs. Isolated in Docker: a role query
  (`getByRole("region", { name })`) in `beforeEach`, then a scan, crashed 3 runs of 3; a DOM
  query in its place, 0 of 3. Without that wait, the edit, the upload, the skin and the WCAG
  2.1/2.2 rules each scanned fine. The test waits with a DOM query.
- 2026-11-17 — **Checks for the open items.** Typecheck; 428 unit tests; the web build with
  its declaration self-check (63 files); the whole browser suite in Chrome and WebKit, React
  and web (1,508 passed, 7 skipped, 1 failed: a WebKit rich-text axe test whose editor didn't
  show its heading in 5 s under the full run, 5 of 5 alone; the WebKit wheel test passed),
  and the files changed after it rerun (35 passed, 1 skipped); Firefox in Docker for the web
  tests and the React Mobile and new-parts specs (384 passed, 9 skipped, after the crash
  above); the static site (92 pages); a fresh-app install, typecheck and build of all 113 items; Vue 3.5 and Svelte 5 apps on the final tarball (29
  `v-model` checks; server rendering hydrated with no warning in both). 27 mutations caught
  in all.
- 2026-11-17 — **Released as 0.2.0.** The unreleased section held new items and two changed
  behaviors (the grid's option editor, the knob's live `value`), which the changelog's policy
  makes a minor release; the owner approved 0.2.0. Everything written as 0.1.2 above is in it.
  The owner publishes `@uiset/web` to npm.
- 2026-11-17 — **Batch 3 before Batch 2.** Asked which batch matters most, I said the
  agent-first one: none of 563 registries mention an agent operating the UI, the schema form
  has the backlog's joint-highest demand (8 signals), and a community UI SDK inspector
  appeared on 2026-11-15, so the readiness check is time-sensitive. Batch 2 improves kits
  where others already lead. The owner agreed: Batch 3 first, starting with the schema form,
  then Batch 2.
- 2026-11-17 — **`schema-form` (React).** UI SDK has no per-form tool API: components join the
  bridge through `definePrimitive`'s `agent` key, and `registerTools` exposes snapshot, act
  and query. So the form is a primitive (`schema-form/form.ts`) with `fill`, `goTo` and
  `reset` for agents, its fields as items, and its values and step in the snapshot; and
  `schema-form/tool.ts` turns the definition into a tool whose `execute` fills the form
  through the bridge, so `allow` and the submit's `data-agent-confirm` still decide. The
  definition is UISet's own (typed, no dependency), with any Standard Schema for rules
  across fields; JSON Schema comes from it for tools. WebMCP probed in jsdom: UI SDK calls
  `registerTool(tool, { signal })` and unregisters by aborting, and `registerFormTool` does
  the same. Found while building: the step's Next and the review's Submit sat in one slot,
  so React reused the button and turned it into a submit during its own click, which sent
  the form (Chrome; jsdom doesn't do this), so they're keyed apart and an e2e test guards
  it; the last step's action and the stepper's review step were both named "Review", so
  the action says Next everywhere; the review's narrow layout needed a container to query;
  Enter in a step's only field would have submitted, so a submit before the review is Next.
  An agent pressing the form's submit by name works; pressing it through the form fails
  ("has nothing to press"), which the docs say. Checked by eye in 5 skins, light and dark,
  and at phone width. Tests: 35 unit for the definition, 10 React and agent, 11 e2e in Chrome
  and WebKit (steps, server errors, agent fill and approval, phone width, axe in every skin
  and theme on a problem and on the review); 12 mutations caught (removing one key alone
  changes nothing, since one key keeps the buttons apart). The React suite in Chrome: 415
  passed, 5 failed (board and canvas drags, unchanged kits, 34 of 34 on a rerun alone); a
  fresh-app install of all 114 items; the static site (92 pages).

- 2026-11-17 — **`<uiset-schema-form>` (Web Components).** On the same primitive, with the
  labels, the review's wording and the focus target shared with React
  (`schema-form/labels.ts`). The root binds the `<form>` inside it (createParts' `target`),
  so it submits as a form does and has the form role. `send` is a function property rather
  than an `onSubmit` event: an event can't return the problems to show, and Vue reads any
  `on…` binding as a listener. `value` is live through createParts' `state`, and setting it
  fires nothing, as with UI SDK's own number input, radio group, select, checkbox, switch
  and date input (checked). A page sets `form` after the element is on the page, so the
  primitive now takes a definition given later, and fields it adds start at their defaults.
  Found while building, and fixed in React too: Enter did nothing on a step with two or
  more text fields (a form with no submit button submits on Enter only with one field), so
  Next is the form's submit on a step; and a step change dropped focus to the page when it
  took away what had it (the field Enter was pressed in, Back on the first step, an Edit),
  so focus goes to the new step's first field, or to Send on the review (keyboard only:
  Safari doesn't focus a button a mouse presses). Found on the web only: WebKit dropped
  every click on Next, because each draw rewrote the buttons' text and WebKit cancels a
  click whose pressed text node was replaced; and taking out a focused field fired its
  blur check inside the draw, which drew again mid-draw, so draws don't nest. Found in
  `<uiset-stepper>`: upcoming steps in a linear flow looked enabled (UI SDK's button takes
  `disabled` on its wrapper); and the stepper's labels sat high beside their marks on a page
  with a normal line height, and the marks grew without a `border-box` reset. Checked by eye
  in 5 skins, light and dark, and at phone width, beside React's. Tests: 476 unit (2 new for
  the primitive's `setValues` and late definition, and the element's API typed against the
  primitive's); 18 web e2e (steps, Enter and focus, server problems, every control, agent
  fill and approval, `v-model`, a select and checkbox from script, `disabled` and `label`,
  taken off the page and back, phone width, axe in every skin) and 12 React, in Chrome,
  WebKit and Firefox (Docker; its axe tests use DOM queries, as the Content page's do). 16
  mutations caught; one missed until the move test took the element off the page long enough
  to get a new instance. The whole suite in Chrome and WebKit: 1,566 passed, 1 failed (a
  canvas drag under load, 3 of 3 alone); a fresh-app install of all 114 items; the static
  site (92 pages).
- 2026-11-17 — **The schema form's native submit is a no-op.** Checking the deploy found
  that Next, now the form's submit, made the prerendered form submit natively before React
  hydrated: a GET that loaded the page with the typed email in its URL (the fields have
  names). The form is `method="dialog"` (React and web), whose native submit does nothing
  outside an open dialog, while the submit event still fires for the hydrated form. Tests
  copy the form's HTML into a page with JavaScript off and press Enter and Next (2 mutations
  caught).
- 2026-11-17 — **Release 0.3.0, with 0.2.0 unpublished.** The owner's `npm publish` from
  `main` would have shipped the schema form as 0.2.0, which the changelog put in 0.3.0
  (it also failed: `pnpm` wasn't on that shell's path, fixed with `corepack enable pnpm`).
  Asked whether to publish 0.2.0 from its commit or release 0.3.0, the owner chose 0.3.0
  now. npm goes from 0.1.1 to 0.3.0; the changelog says 0.3.0 carries 0.2.0's changes, and
  the Vue and Svelte guides now say "0.3.0 or later" for what npm users first get there.
- 2026-11-17 — **`agent-check`, the agent-readiness check.** A registry item with no
  framework in it: `checkAgentReadiness(agent)` takes any UI SDK bridge and asks the bridge
  itself, so it reads a page as an agent does. Errors: `unnamed` (a listed component with no
  name), `ambiguous` (a name `query` resolves to more than one component a step would take;
  a list found by one of its items doesn't count, and components with no actions, like
  avatars, may share a name), and `unseen` (a control Tab reaches with no `data-slot`, which
  UI SDK puts on every element it binds; a component's own inner parts, out of the Tab order
  inside it, are skipped). Warnings: `unconfirmed` (a label starting with Delete, Pay, Deploy
  and the like, with no `data-agent-confirm`) and `overflow` (past the snapshot's 100). The
  score is the share of controls an agent can find by name. `expectAgentReady` for tests,
  `checkPage` for Playwright, and `cli.ts` for URLs. Found while building: a query stops at
  100 too, and returns a different 100 than the snapshot; and the bridge counts components
  earlier tests removed in `more`, even on a new bridge. The page check reaches the bridge as
  the browser's agent would, by keeping the tools the app registers with WebMCP
  (`registerTools`), or through a named global; functions it runs in the page are
  self-contained. `cli.ts` types `process` itself, since an app checks its components with the
  browser's types (the install test caught it). Its first run on UISet's own pages: the
  templates score 50 to 91 and the gallery 66. Real problems it found: chart legend toggles
  and the calendar app's upcoming events are plain buttons agents can't see; closed tooltips
  and menus take their trigger's name (#604); a grid named "Customers" beside its "Search
  customers" field; an unnamed dialog; the site's "Template" tabs beside each "Copy the
  command to install the … template" button. Tests: 8 unit (every rule, past 100, `ignore`,
  `root`) with 14 mutations caught, and 2 e2e (WebMCP tools on the React site, a named global
  on a web page) with 5 mutations caught; the fresh-app install of 115 items.
  Then, at the owner's question ("I don't see it anywhere in the gallery"): the gallery shows
  components, so the check got a live demo on the Agents page instead. "Check this page" runs
  the real check through the site's bridge, beside a form with a switch for three mistakes
  an agent meets and a person doesn't (an avatar with no name for the bridge, "Country" inside
  "Revenue by country", a plain button), so a nameless button wasn't one: it fails axe too.
  Building it, the check found the page's own clashes, now fixed for every page: each install
  command's package manager control was named "Package manager" (eleven on /kits), and a
  command's copy button "Copy the command", inside each install button's "Copy the command to
  install …". Without the mistakes, /agents scores 100. The "near" of a control agents can't
  see now also reads a heading in a container's first child, like a card's title row.
  Later the same day, asked by the session making UISet's pages score 100: a control Tab
  can't reach inside a component (no tabindex on a non-native widget, or a negative one) is
  that component's own part, not unseen. The rich text editor's task boxes were flagged
  before. Outside any component such a widget is still flagged, since nothing drives it.
- 2026-11-17 — Listed on Context7 as `/superzero11/uiset`
  (https://context7.com/superzero11/uiset), submitted from the owner's account from the GitHub
  repo: 185 docs files, 3,358 snippets. Linked beside the skills install in docs/ai.md (a
  "Context7" section with a `use library` prompt), the /agents page's "Or give it the docs"
  card and the README. skills.sh already lists the skill at
  https://www.skills.sh/superzero11/uiset/uiset. The outreach list of threads to answer is in
  `launch/outreach.md`.
- 2026-11-17 — **UISet's own pages score 100 on `agent-check`.** At the owner's request.
  First run: React templates auth 75, dashboard 68, settings 88, admin 81, inbox 80, chat app
  86, project board 97, calendar 69, pricing 91, IDE 80; the web pages 61 to 100, rich text 20.
  Now every template (React and web) and every web page scores 100, held by
  `tests/e2e/agent-ready-pages.spec.ts` and `tests/e2e/web/agent-ready-pages.spec.ts` in
  Chrome, WebKit and Firefox (each fix mutation-checked: 23 caught; two names that changed nothing
  came out: a second one on the web IDE's tabs, and one on the agent page's tabs). The fixes, by kind:
  - **Controls that repeat a component's own action, hidden from agents** with
    `data-agent-hidden`: the grid's search field and Group by select (`filter`, `groupBy`), the
    web grid's filters popover (`filterColumn`), and a chart's legend (`isolate`). Their names
    held the component's, so its name found two. A ToggleGroup legend was tried first: it
    added a "Revenue series" beside the chart "Revenue", the same clash, so it was reverted.
  - **Tooltips that repeat their trigger's name, hidden from agents** (the app shell's sidebar,
    Compose, New event): a closed tooltip takes its trigger's name (#604). Probed in jsdom:
    `data-agent-hidden` on the content drops the tooltip and keeps the button.
  - **A verb for a row's main control**, as UI SDK advises: chat threads are "Open <title>"
    beside "More for <title>".
  - **Names an agent can tell apart:** "Send me a one-time link" (it held "Email" and "Sign
    in"), "Full name" (beside the inline edit's "Project name"), "Bottom panel" (beside "Editor
    and panel"), "Project files" (beside "Open files"), the site's "Templates" tabs.
  - **Names that were missing:** the IDE palette's dialog has two triggers, so no name while
    closed: its content is `keepMounted`, as UI SDK advises. The calendar's upcoming events
    became UI SDK buttons (skins' list-button exceptions and the time line's own weight keep
    their look, checked in five skins).
  - **The web bridge names some components from their root element only**, though UI SDK's
    web docs name tabs on `ui-tabs-list`: tabs, scroll areas and sliders named on an inner part
    had no name. UISet's tables, code blocks, code tabs and IDE tabs now name the root too, and
    the avatar group names each avatar as an image. The React editor tabs showed the first
    file's name in Chrome (jsdom: "Open files") until the root was named. Worth filing upstream
    with the owner's go-ahead: the web bridge ignoring a list's or viewport's name, and an icon
    button named only by its tooltip (`type="label"`) having no name for agents.
  Two other sessions worked in this folder at the same time: the owner's fork of this one made
  the check skip untabbable parts inside a component (asked for here; the rich text editor's
  task boxes) and added a live check to /agents, and the outreach session listed UISet on
  Context7. Each committed its own files by name.
- 2026-11-17 — **Install lines are `@uiset/<item>`** (the owner's go-ahead). The docs, the README,
  the site's command builder (`src/site/shell/code.tsx`) and the generated skills and llms files
  (`scripts/docs.mjs`, from `uiset.config.json`'s `namespace`). Items' own dependencies still
  name `superzero11/uiset/<item>` in `registry.json` and the site's URLs in `public/r`, so an
  older CLI that doesn't know the directory still resolves them. Checked in fresh Vite apps with
  shadcn 4.23.0 and latest: `add @uiset/uiset @uiset/schema-form @uiset/data-grid
  @uiset/agent-check` brought 22 items from uiset.dev, and the app typechecked and built. The
  installation docs keep the GitHub and URL forms as other addresses.
- 2026-11-17 — **`agent-check` for any site, and a bookmarklet.** Asked whether "any developer"
  could use it: the bridge check needs a UI SDK page, so `page.ts` reads any page's
  accessibility tree instead, as browser agents do. Errors: a control with no name (an
  approximation of the browser's name rules, tested by pairs whose names must come out
  equal), controls of one kind sharing a name (links only when they go to different places;
  radios, tabs, options and menu items only within their group), and what only looks
  clickable (a pointer cursor that starts on it, or an `onclick`, on no control). Playwright's
  `checkPage` and `cli.ts` use the bridge when a page has one and read the page otherwise;
  functions sent into the page get a `__name` stand-in, since tsx compiles helpers with one.
  `overlay.ts` draws the report over the page in a shadow root, with outlines on a problem's
  elements; the Agents page offers it as a bookmarklet (16.7 KB, built by
  `scripts/bookmarklet.mjs`; a test catches a stale bundle by its sources' hash), with a copy
  for people who can't drag and a "Try it on this page". Asked about a paste-a-link checker
  on uiset.dev: it needs a server-side browser (a Vercel function with Chromium, or a hosted
  browser), with guards against private addresses and rate limits, as PageSpeed Insights
  runs; the bookmarklet and command line came first, needing no server and reaching
  localhost and signed-in pages. First runs: example.com 100, ui.shadcn.com 96 (two "Home"
  links to different places), Hacker News 64 (the search box has no label; 30 "hide"
  links). A child's `title` naming a link (HN's vote arrows) was missed at first, and fixed.
- 2026-11-17 — **The site can build on Vercel, for deploy-on-push** (the owner's go-ahead).
  Every deploy had been built on the owner's Mac (`vercel build`, then `--prebuilt`), so with
  several sessions in one folder a deploy shipped whatever was uncommitted. Vercel's machines
  could not build it: the prerender opens pages in Chromium, and they have none. Two private
  previews of the committed code: Playwright's Chromium downloaded but failed for a missing
  `libnspr4.so`; with Chromium's libraries installed by `dnf` first (the build image is Amazon
  Linux) it built in 3 minutes, all 93 pages prerendered. `scripts/vercel-build.sh` does that
  on a Vercel build machine only (VERCEL set, Linux, `dnf` present) and sets `CI` so the
  prerender takes Playwright's Chromium; anywhere else it runs `pnpm build:static` as before,
  and a local `vercel build` still prerenders with installed Chrome. `vercel.json`'s build
  command runs it. A third preview built with the script alone. Left to the owner: connect
  `superzero11/uiset` to the Vercel project (Settings, Git), after which a push to main deploys
  and other branches get previews.
- 2026-11-17 — **uiset.dev/check, the paste-a-link checker** (the owner: "Yes, build it").
  `GET /api/agent-check?url=` loads the page in headless Chromium on a Vercel function
  (`@sparticuz/chromium-min` 153 with `playwright-core` 1.65.1; the pack for the function's
  processor, arm64, comes from its release on a cold start, as the full package is x64 only)
  and runs `checkPage`. Vercel couldn't compile the function with the project's TypeScript 7,
  so `scripts/api.mjs` bundles it to `api/agent-check.js`, with a sources hash a test checks.
  Private networks: the address must resolve only to public IPs, on ports 80 and 443, and
  every connection the browser makes, including redirects and WebSockets, goes through a
  SOCKS5 proxy in the function (`proxy.ts`) that resolves the host itself and connects only
  to the public address it checked, so a DNS answer that changes between lookups gets
  nowhere. IPv6 is judged by its bytes: the first version let `[::ffff:7f00:1]`
  (127.0.0.1 as a URL prints it) through, found while writing the proxy. The browser gets a
  minimal environment, WebRTC sends nothing around the proxy, and Sparticuz's flags that
  turn off web security are dropped. Each check has its own browser and proxy, killed after
  45 seconds at most (the function has 60): the first preview reused one browser, which
  Sparticuz runs as a single process, and the next check found it closed, while Hacker News
  ran into Vercel's 300-second limit. A visitor gets 10 checks in 10 minutes (refused
  addresses don't count), an instance runs two at once, and the CDN keeps each address's
  report for 10 minutes. Tests: address ranges and spellings, the proxy as a SOCKS client
  (refusals, a tunnel, early bytes), and in Chrome a page whose script, fetch, WebSocket and
  redirect reach for a private host once allowed and once not; each rule was broken to see a
  test fail. Preview: example.com 100 (13 s cold), Hacker News 63 (4 s), uiset.dev/agents 88
  through its bridge (the demo's three planted mistakes), github.com 90, ui.shadcn.com 96;
  private names (localtest.me, nip.io) and addresses refused, and redirects (through
  postman-echo.com) to 169.254.169.254 and to the function runtime's API on 127.0.0.1:9001
  stopped at the proxy, while one to example.com was followed. The /check page: a shared link
  ran its check twice under React's development double effects, fixed; a long address in an
  error widened the page on a phone, fixed and tested. A migration test in another session
  found page mode reporting a UI SDK calendar's day cells (`role="gridcell"`, pointer
  cursor) as only looking clickable: an interactive grid's cells, rows and headers are no
  longer reported, nor scored, since a data grid's cells repeat each other's text.

- 2026-11-17 — Tailwind CSS 4 needs no setup. A test migration of a shadcn/ui app found two
  problems: UI SDK puts its `ui-sdk` layer first in the page, so Tailwind's reset (in `base`)
  outranked web.css and stripped every control's padding, border and radius; and UISet's
  layers, first read after Tailwind's, outranked utility classes (`text-red-600` on a Button
  stayed white). Fix: `uiset.css` imports web.css into `uiset.base.sdk` (below UISet's own
  base rules, so nothing changes without Tailwind: the site's computed styles are identical),
  and `uiset/layers.ts` restates the page's own layer order with `uiset` just after `base`
  when the page has Tailwind's `theme, base … utilities`, keeping every other layer where the
  page put it and `ui-sdk` first. It runs at import and before the root's first paint. Pages
  without Tailwind are left alone; renaming UISet's layers into Tailwind's `components` was
  rejected (35 files, users' skins, and a risk to Panda-style layer orders). Server-rendered
  pages get the order at hydration; one optional line in the global stylesheet gives it to the
  first paint (docs/installation.md, With Tailwind CSS).
- 2026-11-17 — **Every page's links have names of their own** (the owner: "fix the duplicate
  link names in the site nav"). Page mode, run on all 95 pages, found 65 sets of links sharing
  a name but opening different pages, 230 times in all. In-page links were named like other pages: "On this page"
  and heading links now say "Agents section", apart from the header's Agents page. The
  sidebar names kits and skins ("Studio kit", "Studio skin") and its templates entry
  ("Templates guide", apart from the header's gallery), as labels that keep the visible text.
  Two docs links got text saying where they go. The walk also found every root-relative link
  in the docs (`/check`, `/docs/components/dialog`), 24 on 13 pages, sent to a broken GitHub
  address; site paths now stay on the site, and `https://uiset.dev/` links become site paths.
  The check itself counted a link to a section of a page apart from a link to the page; links
  into one page now count as one place. A test walks every page in Chromium and fails on a
  shared name or a docs link sent to GitHub. Code blocks' copy buttons ("Copy the tsx code")
  still share names on pages with several blocks in one language.
- 2026-11-17 — **What's new on the home page, and the checker in the footer** (the owner's
  list). Asked whether What's new needed a component of its own: no. UI SDK's Timeline is
  made for "an activity feed, a changelog", and UISet styles it, but only vertically; a
  horizontal Timeline was unstyled. base.css now gives it a look (markers on one line, text
  under each, a connector to the next marker), the components page shows one ("Release
  plan"), and the home page opens with the three latest releases in a row, which scrolls
  sideways on a phone so the hero stays near the top. Its entry for the agent readiness check
  goes to the Agents page's check (`/agents#agent-check`); the footer's "Agent readiness
  checker" goes to `/check`. The footer link isn't called "Agent readiness check", which the
  docs sidebar uses for `/docs/agent-check`, so no name finds two places. Held by
  `tests/e2e/whats-new.spec.ts` (Chrome, WebKit, Firefox; three mutations caught: the row's
  flow, the connector's reach, the footer's address), with axe passing on the components page
  in every skin and theme. Screenshots checked in five skins, two themes, and at 1280, 820
  and 375 px.
- 2026-11-17 — **Each Vite server keeps its own dependency cache** (the owner: "Yes, add the
  per-port cache fix"). Every server in the checkout shared `node_modules/.vite`. When one
  bundled a different set of dependencies (another session's Tailwind test server, a dev
  server after a lockfile change), a browser still holding the other server's page loaded
  React from both bundles: a blank page with "Invalid hook call". With several agent sessions
  each starting dev and e2e servers, it happened twice in an hour. `scripts/vite-cache-dir.ts`
  names the folder for the server's port (`node_modules/.vite-5620`, `-5631`, `-5642`, and
  the web config's own 5640). Both configs use it; Vitest and builds, with no port, keep
  Vite's default. A unit test holds the naming (mutation caught: one shared folder). Checked
  live: with a browser on the dev server, a second server bundling extra dependencies on 5631
  left the dev server's cache untouched, and three more pages opened without errors. The
  crash itself couldn't be reproduced on demand (bundles of the same dependencies come out
  identical), so the check is that no server writes into another's folder.
- 2026-11-17 — **Copy buttons named for what they copy** (the owner: "fix the duplicate copy
  button names too"). 31 sets of copy buttons shared a name on 20 pages: a code block's was
  "Copy the tsx code", and the docs' install commands all said "Copy the command to install".
  A code block without a file name now names the heading it's under, counting blocks of one
  language there (`Copy the second vue code under "Data in"`), and an install command in the
  docs names what it installs ("Copy the command to install agent-check"). The every-page test
  now checks every control, not only links. Still open, in the kits, and listed in that test:
  the chat kit names every message's actions alike ("Copy message" on each reply), the File
  input and Upload demos both say "Choose files", and the rich text kit's task checks are
  clickable but reach agents as images (`role="img"`).
- 2026-11-17 — **The kits' last shared names** (the owner: "Do this task here", after the
  copy buttons). With them, the every-page test checks every control on every page with no
  exceptions. The chat kit's message actions carried no sign of their message, so each reply
  had the same Copy, Retry, Edit and feedback buttons; the owner chose names with the
  message's first words (`Copy message: "Here's a summary of the…"`) over reply numbers,
  which React's actions can't know without a new prop, or times, which repeat within a
  minute. React reads them from `text`, or from the message shown when an app passes none
  (Edit, on a person's message); `<uiset-chat>` from the message. One function,
  `chat/opening.ts`, serves both. Upload's Choose files button now carries the upload's label
  ("Choose files, Attachments"), joined with a comma rather than "for" so a translated
  `choose` doesn't mix languages; the bridge already named the upload by its label, but the
  page itself didn't. The File input demo says "Choose images or PDFs". The rich text kit's
  task boxes were already checkboxes in the editor; shown read-only they are pictures of the
  state, and the static view kept the editor's pointer cursor, so it looked clickable. The
  cursor is gone there; no control was added to a read-only view.
- 2026-11-17 — **The Content page's Firefox crash, again the test's.** The Web Components
  Content page's six axe tests crashed Playwright's Firefox page ("Page crashed") on every
  run in Docker since `df18f88`, which added the schema form to that page; 0.2.0 (`45f6bc3`)
  passes 6 of 6, `df18f88` fails 6 of 6. Probes on the live commit: a scan alone passes, role
  queries alone pass, and role queries with the schema form left out of the scan pass. The
  crash needs a `getByRole("textbox", { name })` query (even one matching nothing), then
  axe's `label` or `label-title-only` rule on the schema form's inputs; the other 13 rules
  that reach those inputs, the stepper and the buttons don't. Pages aren't affected: both
  steps are test tooling, and the same scan without the role query passes. The test now
  opens the inline edit with DOM queries, like its `beforeEach` (Firefox: the whole spec, 17
  passed; Chrome and WebKit: 35 passed, 1 skipped). Worth a Playwright report, with the
  owner's go-ahead, once it reproduces without UISet.
- 2026-11-17 — **The Firefox crash is Playwright's known one; no report filed.** Asked to
  report it, I cut it to a page with no UISet: `<div id="l">Email</div><input id="c"
  aria-labelledby="l">`, a named `getByRole("textbox")`, then axe-core's `label` rule. That
  crashes Playwright 1.65.1's Firefox (159.0) on arm64 and x86 Linux, in either order; Chromium
  and WebKit pass, and so do an unnamed query or `aria-label`. It's microsoft/playwright#43967
  (Mozilla bug 2090055: reading `ariaLabelledByElements` from both the page and Playwright's
  isolated world), closed as fixed by the Firefox roll in #43982; #44135, the same crash
  through axe, was closed as its duplicate. Playwright 1.66.0-alpha-2026-11-17 passes the
  repro, so a new report would be a third copy. When UISet moves to Playwright 1.66, the
  Content spec's DOM-query workarounds can go back to role queries. The reporter of #43967
  says stock Firefox 159 crashes too when a page and an extension both read that property.
- 2026-11-17 — **Chat and board names an agent can tell apart.** Filming the agent-check video,
  every kit and template was checked through the site's agent bridge: the chat template fell to
  94 after one reply, the site's chat demo scored 84 and its board demo 92 (the e2e walk of
  every page reads the accessibility tree instead, not the bridge). Chat: each
  reply's toolbar is now `Actions: "<first words>"` and its feedback group
  `Feedback: "<first words>"`, React and web, like its buttons. The word "message" stays out:
  `Message actions: "…"` was tried and the composer's "Message" still found every toolbar (96).
  Board: `BoardToolbar`'s `label` is what the board holds ("Cards", as the project board
  template's "Issues" and the web board's "Search cards"), not the board's name, which the
  search's name then contained; the kit is unchanged and its `label` is documented. Still
  repeating between replies: a code block's "Wrap lines" and "Previous version". Not touched:
  uiset.dev's home page scores 85 through the bridge ("Skin", "Sound", "Kit", "Message").
- 2026-11-17 — **Slow links show progress, and a second click doesn't open a page twice**
  (the owner: links on uiset.dev sometimes opened after 5 to 6 seconds, and people clicked
  again). The site's router loads a page's code before changing the address, with nothing on
  screen meanwhile, so a slow page looked like a dead link. Measured on uiset.dev, click to
  new heading: on this Mac 0.4 to 1 s; on a 4G connection with a 4x slower processor, Kits
  1.8 s (53 files before the address changes), Components 3.7 s (197 files, then 2.5 s to
  draw 79 live examples), Templates and Docs 0.5 s. Now: a bar runs along the top when a page
  takes over 150 ms (`data-navigating` on `<html>`, `aria-busy` on the main area, a progress
  cursor; still without motion when reduced motion is on, Highlight in forced colors), and
  stays until the new page has drawn. Only the latest click lands, so clicking a slow link
  again opens it once, a click on another link takes over, and Back takes over from a click
  still loading. A page starts loading when its link is pointed at for 80 ms, pressed,
  focused or touched. `tests/e2e/navigation.spec.ts` holds the Kits page's code back and
  checks all three (Chrome, WebKit, Firefox; mutations caught: a late page still landing, no
  bar, no loading on hover). The Components page's own weight is still there: on a slow
  phone it takes about 3.7 s whatever the router does.
- 2026-11-18 — **The Components page opens at once and fills in behind** (the owner: "Do
  this task here"). The gallery imported all 85 examples and their source text before the
  page could open. Now `src/site/examples/index.ts` loads each example on request, the page
  waits only for the first six (its `preload`), every card's heading is there from the start
  (links to an example and find-in-page work), cards near the viewport load first, and the
  rest fill in a few at a time while the browser is idle. A card still loading keeps a typical
  card's room. A link to an example far down still lands on it: browsers keep a link's target
  in view as the cards above it draw, even with scroll anchoring off (Safari has it only since
  27). A re-scroll I wrote for that changed nothing in Chrome or WebKit, so it came out.
  Measured on a local production build with a 4G connection and a 4x slower processor (the
  same profile both times, three runs): click to new address 6.6 s → 0.6 s, with 229 files
  loaded first → 11; click to heading drawn 9.4 s → 0.8 s; the whole gallery 9.6 s → 8.7 s,
  now in the background. Tests that need every example (axe in every skin, the docs-page
  comparison, the kits' specs) open the page with `tests/e2e/gallery.ts`, which waits for
  `.gallery[data-ready]`; `tests/e2e/components-gallery.spec.ts` holds the new behavior (Chrome,
  WebKit, Firefox; mutations caught: no loading as cards come into view, the page not waiting
  for its first examples). All ten specs that open the page: 497 passed in Chrome and WebKit.
  The static build prerenders the page with every example drawn.
- 2026-11-18 — **uiset.dev's home page scores 100 through the agent bridge** (the owner: "fix
  the home page score"). It scored 94 with the chat demo open, and other demos added their own
  clash: one-word names met the same word in another control's name, or in a list item's text,
  which the bridge reads as a control's row. "Sound" (the hero form) was in the first install
  step's text, "Skin" (the hero's picker) in the second's, "Kit" (the demo tabs) in every
  "Install the … kit" command, and the hero form's "Output" named the editor demo's tabs too
  (80 with that demo open). The step text stays as written: renaming the short names holds
  whatever the text says next. The hero form's "Sound" is now "Tone", the hero's picker "Skin
  of the live form" (other pages keep "Skin"), the tabs "Kit demos", and the editor demo's tabs
  "Show as" ("View as" was tried: the data grid's and the scheduler's "View" found it on
  /kits). Only "Tone" is visible; it was checked in every skin and theme and at phone width.
  `agent-ready-pages.spec.ts` checks the page through the bridge with each kit demo open
  (Chrome, WebKit, Firefox); mutations caught: "Sound" back, the editor's "Output" back. The
  rest of the site, templates apart, is checked only by the every-page walk, which reads the
  accessibility tree, not the bridge. Through the bridge, not touched: /kits 98 ("View",
  "Command"; fixed in the next entry), /agents 88 (its demo form's three planted mistakes, on
  by default: `agent-check.spec.ts` already holds the page at 100 with them off), /components
  85 (20 ambiguous names).
- 2026-11-18 — **uiset.dev's Kits page scores 100 through the agent bridge** (the owner, "Yes,
  fix them", to fixing /kits and /agents next). /kits scored 98: the data grid's "View" menu,
  the scheduler's "View" switch and the canvas's "Fit to view" button all answered a step by
  "View", and the terminal's prompt, "Command", answered as every install line's "Copy the
  command to install the … kit". Each kit is fine alone; a page that puts them together, like a
  dashboard, isn't. So the kits' names changed, not the page: the scheduler's switch is
  "Calendar layout", the canvas's button "Zoom to fit" (beside "Zoom in" and "Zoom out"), the
  terminal's prompt "Command line" (React and web; the web scheduler's switch is in the
  calendar template's and the demo page's markup). The grid keeps its visible "View" menu, the
  one name a person reads. All three are aria-labels: nothing on screen changed.
  `agent-ready-pages.spec.ts` checks /kits through the bridge (Chrome, WebKit, Firefox);
  mutations caught: the scheduler's "View" back, the terminal's "Command" back. Tests that used
  the old names follow them. /agents needed nothing: its 88 is the demo's planted mistakes, and
  with the switch off the page scores 100, which `agent-check.spec.ts` already checks. Listed
  under Changed in the changelog, since steps and tests that used the old names need the new
  ones.
- 2026-11-18 — **The web board's keyboard test waits out Undo's focus.** It failed 5 times in
  6 in WebKit on main: Undo focuses the card two frames after the toast closes, and headless
  WebKit's frames came late enough that the focus landed on the next card's move, so Escape
  returned focus to the undone card. The test now waits three frames after Undo and checks
  focus is on the card (30/30 in Chrome and WebKit). The same deferred focus is in the
  project-board templates and the canvas; nobody acts within two frames, so they stay. On the
  same day a long local WebKit run stalled with two WebKit processes at about 7 GB each; a run
  from a fresh start stayed under 340 MB a process.
- 2026-11-18 — **Focus after Undo and Add node lands in the same task as the press** (the
  owner: "fix the same delayed focus in the templates and canvas"). Undo on the project board
  and Add node on the canvas put focus off by two frames, waiting for the toast or menu to
  hand it back as it closed; Enter on a canvas node put its notes' focus off by one or two.
  A key or click in those frames lost its focus to the late one (the web board's test, 5 of 6
  in WebKit). Each now lands in the press's task, using what each case has: the board's
  `focusCard` before the toast closes (a toast that no longer has focus hands nothing on); in
  the web demo, once the board has drawn, in a microtask, since a deleted card has no element
  until then; React's canvas `focusNode` before the menu closes, as the node renders with the
  update; Web Components' canvas from the closing menu's own hand-back to Add node, since the
  canvas draws the node in the next frame and a `ui-menu-content`'s `finalFocus` takes a
  string only (a function is turned into one, though the docs list functions); the notes with
  `flushSync` (React) or a microtask (web). The web board's keyboard test no longer waits
  frames. 7 new tests read where focus is before the next frame (Chrome, WebKit, Firefox);
  putting the old code back fails all 7 in both Chromium and WebKit. Not touched: about 20
  more one- or two-frame focus moves in rich text, the IDE, chat, and the admin, settings
  and calendar templates.
- 2026-11-18 — **UISet moves to UI SDK 0.1.0-beta.9** (the owner: "start beta.9 after the
  focus fix is pushed"), from beta.5, skipping 6–8; their 239 changes were read first. What
  had to change: the image cropper example puts its handles beside the selection (beta.9 moved
  them out, so screen readers reach them; checked by eye in 5 skins × 2 themes, and the axe
  test's exception for it is gone); `web/src/web.css` loses its drop zone spacing, which
  UI SDK's `web.css` now has. Two upstream changes needed more:
  - Since beta.8 the bridge checks a `run` action's first argument as one of the
    component's items, for every component, so the terminal's `run("ls")` and the swipe
    list's `run("Ada Lovelace", "Archive")` were refused in every browser (14 e2e tests).
    Agents now call `runCommand` and `runAction`; `run` stays on the API for code. Filed as
    vercel-labs/ui#848 with the owner's go-ahead, from a plain `definePrimitive` repro
    (renamed, the same step passes; the check is in beta.8's bridge and not beta.7's).
  - beta.8 leaves a closed tooltip out of the snapshot and presses the trigger for a step by
    its name, but `query` still finds it, so `agent-check` called "Account" ambiguous. The
    check now drops a tooltip the snapshot leaves out; a closed menu or dialog named like its
    trigger still counts, since the snapshot lists both (new unit test; mutation caught).
  Also: UI SDK's own Pagination trips its dev check on import (3c #28), so the unit setup
  loads it before strict mode; beta.8's snapshot dropped the tooltip from agent-check's
  sample page (9 controls to 8). The registry, `@uiset/web`'s peers and the 56 SDK docs pages
  follow beta.9. Typecheck, 517 unit tests, web build and build:static pass; e2e Chrome and
  WebKit (React and web) 1718 passed with only the 14 `run` failures, which pass after the
  renames (149); Firefox, React and web, 844 passed and 26 skipped (Chromium-only), its two
  failures load timing (6/6 alone). Next: the workarounds betas 6–9 made unneeded (3c).
- 2026-11-18 — **UISet's own fixes for what UI SDK betas 6–9 fixed are gone** (the owner: "Yes,
  remove them"). Each was checked as it went:
  - `returnFocus` (3c #22): beta.9's `keepFocus` treats focus on an ancestor of the target
    as lost, Safari's clicked button, and retries the same way, so the 8 callers use it and
    `uiset/focus.ts` is gone (its unit test now holds `keepFocus` to those cases).
  - The date picker override (#2): the input and trigger measure the same with and without
    it in 6 skin and theme pairs. The tree ring (#14): `ide.spec.ts`'s ring test passes.
  - The wheel's focus-follow (#21), React and web: the mobile specs pass 3 times over in
    Chrome and WebKit, the tests where an agent's value moves focus among them (#25's
    `keepWheelOnValue` stays).
  - The terminal (#19) trims past `scrollback` while you're scrolled up: UI SDK holds the
    view still as rows above go. New tests, web e2e (Chrome and WebKit, line 50 doesn't move
    as the oldest go) and React unit (a wheel up in jsdom); with the old guard back both fail.
  - Tabs' root names (#16): React's editor tabs drop theirs, but the web bridge still names
    tabs from their root, not their list: without them five web pages fell below 100, so
    they stay (3c #29).
  Checks: typecheck, 518 unit tests, both builds; e2e Chrome and WebKit, React and web, 1734
  passed; Firefox 846 passed and 26 skipped. Its one failure, in two full Firefox runs now,
  was the package manager tabs test reading the Code block after a reload before it had drawn:
  it brings the example into view first now, as it does before the reload (3/3 in each
  browser).
- 2026-11-18 — **The footer links the owner's X account, and What's new leads with beta.9.**
  Under the footer's tagline, an X icon linking to https://x.com/IAMSuperZero11 (the owner's
  handle, not the GitHub name), named "@IAMSuperZero11 on X"; the owner asked for the icon,
  after a first version showed the handle as text. What's new shows, as the owner chose from a reviewed
  draft: On UI SDK beta.9, Tailwind CSS 4 with no setup, and the agent readiness check
  (Schema form and the shadcn directory listing make room). Checked by eye in four skins and
  at phone width; `whats-new.spec.ts` holds the X link on two pages and the beta.9 entry.
- 2026-11-18 — **One plan, one history, research apart** (the owner: plans were kept in too
  many places, and the 1,788-line `ROADMAP.md` didn't show what's happening or what's next).
  `docs/roadmap.md`, public on uiset.dev, is now the one plan: Now, Next in order, items added
  but not yet ordered, Later, Following UI SDK, Waiting on others. This file holds what
  happened: the decision log, what shipped and the UI SDK issues. Research moved to a
  git-ignored `research/` folder (the ideas backlog and the daily watch's reports, the
  brainstorm, the sink gap map, a landscape note, issue drafts, and ROADMAP's old strategy
  sections word for word); `launch/` keeps launch assets. ROADMAP's architecture and quality
  bar were out of date and `CONTRIBUTING.md` already had the current ones. The daily community
  watch now reads the roadmap and writes to `research/`. Added to the plan, not yet ordered:
  Agent view, sortable list and tree reordering, a confirm button, an emoji picker, draggable
  tabs, password rules and radio cards, and recipes (from UI SDK's sink and Keyframery).
- 2026-11-18 — **A project lint, with a rule for every slip** (the owner, after asking how
  the new plan process would keep from drifting: "a lint rule for every slop or drift").
  `pnpm lint` (`scripts/lint/`, TypeScript run by Node, no new dependencies) has ten rules,
  each with the incident behind it in its `why`: one plan file, the roadmap's sections and
  length, the roadmap re-dated after each decision, a changelog entry with its decision-log
  entry, focus not put off to a later frame, no hand-written roles UI SDK provides, relative
  imports in `registry/`, no `!important` outside the reduced-motion reset, `@ui-sdk/*` pinned
  exactly, and no `test.only`. It runs first in `pnpm check`, in CI, and as a pre-commit hook
  on staged files (installed by `pnpm install` through `core.hooksPath`; `--no-verify` skips
  it once). An exception needs `lint-ignore <rule>: <reason>`; the `[hidden]` rule in
  `uiset.css` has one. Problems already there sit in `scripts/lint/baseline.json`: the 24
  deferred-focus sites, now on the roadmap. `tests/unit/lint.test.ts` holds a sample each rule
  must catch and one it must allow (15 tests); breaking the focus rule, the roadmap's order
  check and the ignore's reason each failed a test (the order check only after a swapped-order
  case was added). For contributors: the `plan/` rules only fire when CHANGELOG.md,
  HISTORY.md or the roadmap change, and CONTRIBUTING.md says maintainers write those.
- 2026-11-18 — **UISet on UI SDK 0.1.0-beta.10** (the owner: work on Agent view and beta.10
  first). beta.10's seven fixes change no markup: date picker focus and opening on the
  selected date, an image cropper drag's detail, focus returning to the next control when a
  dialog's action removes what opened it, `FieldDescription` ids, a controlled Input's form
  reset, and a value wrapper under StrictMode. Nothing in UISet needed to change; the registry,
  `@uiset/web`'s peers and the SDK docs pages follow. Checked: lint, typecheck, 533 unit tests,
  both builds; e2e, the whole React suite in Chrome (469, part of a full run the owner stopped
  as too slow for the machine) and, in WebKit, the specs beta.10 touches (board, templates,
  scheduler, schema form, React and web: 118). From now on the full suite runs only when the
  owner asks; changes run the specs for what they touch. Pagination still trips its dev
  check (vercel-labs/ui#856). The board demo's own delete-focus handling may now be redundant
  (beta.10's 211b82a); not changed.
- 2026-11-18 — **Agent view** on every component page and on Kits (the owner: Agent view on
  every component and kit page, after beta.10). A switch shows, under the live example, what
  UI SDK's agent bridge reads from it: each component's name, kind and state, the example's
  agent-check score, its actions, and the raw snapshot. It replaces the JSON-only view under
  each example. A yes-or-no setter is one button that flips it; a choice comes from the items
  the bridge lists, or, for a closed list that lists none, a typed label beside the bridge's
  own note. Agent view, its switch included, is `data-agent-hidden`, so turning it on changes
  nothing an agent sees: the switch had made "View" ambiguous with the IDE's View menu (UI SDK
  matches names by words), dropping Kits to 99. The bridge queues every `query`, so eleven
  panels checking at once kept each waiting 6–12 s in WebKit; a panel now reads and checks
  only near the viewport, one run at a time, keeping each result. It sits under the example,
  not beside it as planned: the docs column is 696px at most. Checked: lint, typecheck, the
  Agent view spec (10 tests) and the Kits and component readiness tests in Chrome and WebKit;
  five mutations, each failing a test (switch or panel not hidden, no flip button, no reads
  past the snapshot's 100, every panel reading at once); by eye in base, phosphor and ink,
  light and dark, at 1280 and 390px. Not run: the full suite, and Firefox.
- 2026-11-18 — **uiset.dev in a new layout and look** (the owner's direction, built from
  UISet's own components): Inter at 13px, neutral grays, an 18px-radius panel, 14px cards. The
  home and Agent pages get a top nav with a Library menu (Build: Components, Kits, Themes, Templates; Animate:
  Illustrations and Motion, coming soon and now on the roadmap). Docs and the library use
  AppShell: a 256px sidebar and the page in an inset panel, capped at 1440px. The library's tabs
  show live cards (inert, hidden from agents) that open each piece's page; kit pages open on
  their demo, templates get pages of their own, and the all-live gallery moved to /gallery
  (its tests kept). The skin beside the theme switch dresses the whole site; the frame's
  palette is also given as shadcn variables, so the base skin's examples wear it. Contrast
  held on purpose: muted text 4.9:1 (#737373 would be 4.35:1 on the sidebar), a 3:1 edge on a
  selected segment, the base skin's focus rings. The logo is a white circle on a black tile.
  Agent-check caught new name clashes the frame made: "Docs" (the sidebar's group and "Search
  docs"), "Collapse sidebar" (the site and a template are both AppShells), "Skin", "Site",
  "Library", and two copy buttons per page; the sidebar's groups and the site's AppShell
  buttons are hidden from agents (they only show links, or share the template's setting).
  Known: a template or kit that is an AppShell shares the site's remembered sidebar setting.
  From the owner's review: the 22 app parts (Badge, Stat…) get pages of their own, like UI
  SDK's components; card previews are measured without resetting their zoom (resetting it
  made the image cropper's card flicker), kits and templates show through a window sized per
  card, and the tag pills read; the theme generator previews one mode with a Light/Dark
  switch; the panel's sticky bar covers the gap above it and keeps its corners; the nav reads
  Library, Docs, Agent. Bugs the change exposed: the frame's AppShell styles reached templates
  that are AppShells (now scoped to the site's own); the docs preview's examples lacked
  `data-ready`, so a hover card opened far from its trigger (a test, mutation-checked); the
  Agent Console kit page had lost its form (a test); the IDE's selection and the pricing
  table's hidden labels broke contrast and layout under the neutral palette (both fixed in
  the registry). Checked: the affected Chrome specs, WebKit (475 passed, 10 skipped), and
  every site page at 1440 and 390px for sideways scroll, errors and broken links.
- 2026-11-19 — **An audit of the new site** (the owner asked for one after the change):
  every page at 1440 and 390px, screenshots across the five skins, light and dark, and
  full-page shots of the home and Agent pages. Fixed: the docs introduction and README said
  21 app parts where the site says 22, and a new rule, `content/stated-counts`, holds counts
  in README.md and docs/ to src/site/facts.ts; What's new still led with "On UI SDK beta.9",
  and `content/current-ui-sdk` holds the site to the UI SDK version package.json pins (docs/
  may name beta.5, the published `@uiset/web`'s peer, until 0.4.0 is on npm). The search
  palette sat centered on UI SDK's white wash, so it jumped with each key and barely stood
  off the page: it's pinned near the top on a dim scrim (a test; with the pin removed it
  moved 168px and failed). A monospace skin's `ch` broke the home heading into four lines;
  it's measured in `em`. The home page's skin form put Output twice as far from its select
  as the other labels (Select's root renders no element, so the site's rule never matched).
  The Agent page's docs links are the home page's pill buttons. Checked: lint, typecheck,
  unit (536), and the What's new, site and agent-ready specs in Chrome (77 passed). Not
  run: WebKit for these fixes, Firefox, the full suite.
- 2026-11-19 — **The base skin is black and white by default** (the owner's call). uiset.dev
  gave its examples a near-black `--primary`, so Base looked black and white there, but an
  app with no shadcn/ui theme and no `keyColor` got blue (`oklch(0.5 0.19 268)`) with
  blue-leaning grays: the site showed a look those apps didn't get. Now, with neither, the
  accent is `light-dark(oklch(0.205 0 0), oklch(0.922 0 0))` (shadcn/ui's default neutral) on
  neutral grays (the grays' chroma follows the key only under `keyColor`), and the site no
  longer sets `--primary`, so its examples show the real default. Text on that accent is
  given (`--primary-foreground`, else near-white or near-black), not worked out from it:
  Chrome and WebKit resolve `light-dark()` inside relative color, but Firefox wasn't checked
  for it. Solid buttons without `keyColor` hover 10% toward the page, as shadcn/ui's do; the
  old mix toward the text left a near-black button unchanged, on uiset.dev too. A test on
  the Web Components page (no theme there) holds the default, the hover and `keyColor`; with
  the old blue default, and with the old hover, it failed. Checked: 282 axe and contrast
  tests on the React and Web Components pages, the theme generator and Tailwind specs.
- 2026-11-19 — **The roadmap, reordered to stay ahead of UI SDK** (the owner's direction: be
  ahead of UI SDK should it ship its own component library, and better in features and
  quality; add animated components, kits and templates and developer tools). The order now
  says how it's chosen: first what UI SDK's own showcase of styled screens does that UISet
  doesn't (the gap map of 117 tiles: 73 done, 24 partly, 20 missing), then the most-asked
  components by votes (tag input +87 and 128 up, phone input 54 and 43 up), then what nobody
  ships. Motion per skin moved to third: another UI SDK library leads on motion, and it makes
  the animated components, kits and templates possible. Thirteen items in order; motion and
  developer tools (an Agent view browser extension, upgrade help, a starter app) follow;
  the niche sink tiles went to Later.
- 2026-11-19 — **The full suite after the new site and the black-and-white Base** (the
  owner asked for Firefox and the full suite before pushing). Chrome and the Web Components
  pages in Chrome: 889 passed. WebKit: the first run died with the app (a stall: "Navigation
  cancelled" and timeouts); the re-run passed the WebKit project, but its Web Components half
  never reached its server (a leftover server from the crash, reused and gone); re-run, 396
  passed. All 1,778 Chrome and WebKit tests pass, 12 skipped as designed. Firefox: 852 passed,
  11 failed, all fixed. The gallery link landed 350px past its example: Chrome and Safari keep
  a link's target in view as cards above it draw, Firefox doesn't, so the gallery holds it
  until the reader scrolls. Firefox's page crashed in the rich text axe tests, as axe named the
  block-type select's trigger, most often after a select had been opened: a Firefox bug (no
  name cycle, no shared id, no single DOM read crashes it); those tests leave that trigger to
  Chrome and Safari in Firefox (30 of 30 pass). And Ctrl+I after Bold sometimes made nothing
  italic in Firefox: the editor took a collapsed page selection while the button had focus.
  It now reads the selection only while the text has focus (a unit test; without the fix it
  fails), and the test passed 6 of 6 in Firefox. Firefox's rich text and gallery specs re-run
  after the fixes; the full Firefox suite wasn't re-run.
- 2026-11-19 — **Release 0.4.0, prepared** (the owner's go-ahead). `@uiset/web` goes from
  0.3.0 (UI SDK beta.5 peers) to 0.4.0 (beta.10), carrying the 23 commits to the package since
  2026-11-17; the changelog is dated and names the three changes to act on. A dry run packs 76
  files, 268 kB: the module, the stylesheet and 69 type files. The owner publishes; then the
  install commands and the README badge move from beta.5 to beta.10.
- 2026-11-19 — **@uiset/web 0.4.0 on npm**, published by the owner after an expired npm
  sign-in (a 401 that npm reports as 404 on the upload) was renewed. The install commands,
  the README badge and the Vue and Svelte guides move from beta.5 to beta.10, and two
  statements of the pin that had said beta.5 since the move to beta.9 (the docs introduction,
  the README) are fixed. A new rule, `content/install-versions`, holds install lines and
  stated versions in README.md, web/README.md and docs/ to package.json's pin. The package's
  own README, inside the 0.4.0 tarball, still says beta.5 until the next release. The guides
  were checked against the published package: a new Vue app and a new Svelte app with
  their first screen install with `npm install @uiset/web @ui-sdk/web`, typecheck (vue-tsc
  with and without `strictTemplates`; svelte-check with no warnings), build, and in Chrome
  upgrade, take Base's black-and-white default and update their state.
- 2026-11-19 — **The roadmap after today's watch.** birobirobiro/awesome-shadcn-ui merged
  UISet's entry (#772, 2026-11-18), so only bytefer#61 and registry.directory still wait; UI
  SDK closed #856 and #857 as fixed for the beta after beta.10, beside #848, leaving #780
  open. Also from the watch: vercel-labs/ui#867 asks whether Vercel's Public Beta Agreement
  covers the Apache-2.0 `@ui-sdk/*` packages UISet builds on (no answer yet; watching).
- 2026-11-19 — **Scroll edge fades**, the first of the roadmap's small ones (the owner's go-ahead
  on the plan). UI SDK documents the pattern and ships no styles, so UISet adds them: a mask on
  the viewport, both axes, flipped right to left, on by default (`data-fades="none"` off). A
  mask rather than overlays: overlays need the surface's color, which differs inside cards
  and panels. First built from UI SDK's overflow variables, taken onto the viewport with
  `inherit`: WebKit didn't restyle the viewport when they changed (no fades at all). Now the
  root's `data-at-*` edges switch each fade, and registered `--uiset-fade-*` lengths make it
  grow in. The viewport's own ring would be masked, so the frame wears it. The table keeps
  its sticky header and column solid. Only Scroll Area, the code block and the table use UI
  SDK's scroll area; the kits' own scrollers (chat, IDE, data grid) don't get fades yet.
  Checked: Chrome and WebKit tests (each fade by edge, the ring, the opt-out; two mutations
  each fail one), axe in every skin, every skin by eye, the table at 640px.
- 2026-11-19 — **Radio cards.** UI SDK's "Choice Card" wraps the whole card in the label, which
  makes the radio's name the card's every word; its "Description" pattern puts each radio in
  its own Field. `RadioCard` takes both: a Field per card (name: the title; description: the
  line), and the label's `::after` stretched over the card so a press anywhere chooses it.
  The card, not the dot, wears the ring. Agents see the group ("Plan") with `setValue`, so
  they choose by value. Web: UI SDK's `ui-field`, whose label chooses its radio the same way,
  in the same classes, now on `web/index.html`. Checked: Chrome and WebKit (press on the line
  and the price, arrow keys, the ring, an agent's `setValue`, web in both; without the
  stretched label the press test fails), axe in every skin (React and web), every skin by
  eye, 390px, the library card. No template used radios, so none changed.
- 2026-11-19 — **Rings for meters and progress.** UI SDK puts the reading in `--meter-value`
  and `--progress-value`, so a conic gradient cut to a ring by a mask needs no SVG. First drawn
  on the track: Phosphor, Ink and Studio style the bar's track (a border, a dotted fill,
  stripes) in the later skin layer, and broke it. Drawn on the root's `::before` instead,
  which no skin styles; the ring form leaves the track out. The unfilled part uses
  `--ui-border`, not the bar's `--ui-muted`, which nearly vanished on a light page. An
  endless turn cut to no length by the reduced-motion reset stopped at a random angle, so the
  turn is off there and the quarter rests at the top. Checked: Chrome and WebKit (the fill
  from the value, the name, the turn and its hold; two mutations each fail one), axe in every
  skin (React and web), every skin by eye. Also: radio cards' text takes the skin's size, as
  the web demo showed its price larger than React's.
- 2026-11-19 — **A textarea's count.** UI SDK's own example derives "n / 160" from the value;
  `TextareaCount` makes it a part: the field's description (heard with the textarea), and
  announcements only when the band changes (20 left, then none), since one per key would
  drown a screen reader. The tone first went on the description itself, and Phosphor's skin
  rule for every description won; it's on a span inside now. Web: `<uiset-textarea-count>`
  finds its field's textarea; aligned with `align-self` too, as the web field is flex.
  Checked: Chrome and WebKit, React and web (the description, the bands, quiet keys between,
  the cap; without the near announcement the test fails), axe in every skin, every skin by
  eye in each state.
- 2026-11-19 — **Password rules.** UI SDK's "New Password" example derives a checklist with
  hidden "Done:" and "To do:" words; `PasswordRules` makes it a part and adds the one thing
  the example leaves out: saying a rule that changes, once, gathered into one message ("Every
  rule is met" when the last one goes). Web: rules as `<li data-min-length>` and
  `<li data-pattern>`, so a page writes its policy in HTML. The auth template kept its
  strength meter and no rules: its form enforces only a length, and a list of unenforced
  rules would mislead. Checked: Chrome and WebKit, React and web (marks, words, each
  announcement; without the change announcement the test fails), axe in every skin, every
  skin by eye in three states.
- 2026-11-19 — **A confirm button**, the last of the roadmap's small ones from UI SDK's
  showcase. The first press arms (destructive look, the label becomes `confirmLabel`, which is
  announced), the second acts; Escape, blur and a timeout disarm. Two choices: a second press
  within 600 ms is ignored, since a double-click or a held key's repeat would otherwise arm
  and act in one gesture; and an agent's press, which UI SDK's Button reports with `source:
  "agent"` and the bridge only lets through after the person approves `data-agent-confirm`,
  acts at once rather than arming, so the person's approval is the second press. Checked:
  unit (arm, settle, Escape, blur, timeout, an approved agent's press, a refused one; without
  the agent path and without the settle guard a test fails), Chrome and WebKit in React and
  web, axe in every skin, every skin by eye armed.
- 2026-11-19 — **Every kit and template scrolls in UI SDK's Scroll Area**, so they get its
  scrollbars and the edge fades, like the components. `ScrollBox` grew `axis` and `viewport`,
  and `data-frame="none"` (no specificity, so a kit's own class can add a border back) drops
  the frame. Each kit's old scrolling class stayed on the viewport, so its logic (stick to
  the newest message, the grid's virtual rows, the editor's caret) and users' height rules
  keep working; borders moved to `*-frame` classes. Fades are off where they'd hide
  something: sticky headers, columns and gutters, the code editor's sides, and the whole rich
  text editor (the caret sits at the edge as you type; the code editor keeps it two lines
  clear itself). Kept native: popup lists (UI SDK's command, combobox and trigger menu
  manage their own scrolling), the wheel picker (scrolling is how it chooses), rich text code
  blocks (part of the editable document) and the IDE status bar; in Web Components also
  `<uiset-pull-refresh>`, whose children are the page's own, which can't be moved into a
  scroll area without breaking the framework that owns them. Tab stops follow UI SDK: a
  region is one only while it scrolls and holds nothing focusable.
- 2026-11-19 — **Scroll areas join the agent snapshot**, with no actions, and need a name; a
  name that contains an actionable component's name makes that name ambiguous ("Shell output"
  around the terminal "Shell"). So each kit's scroll area has a short name of its own
  (Output, Rows, Hours, Columns, Files, Tabs, Lines, Panel, Content, Writing area). The web
  bridge names a scroll area from `ui-scroll-area`, React from the viewport, so the web
  helper names both (as the web table and code block already did). And `createStickToBottom`
  anchors the reader's place on the scroller's own children, which a scroll area's content
  wrapper hides: with it, trimming old terminal lines while scrolled up moved the view by
  their height. The chat thread and terminal now follow with the scroll area's `stickToEnd`,
  which leaves the browser's scroll anchoring on (checked: the line being read stays put).
  Both are worth raising with UI SDK.
- 2026-11-19 — **Sortable list.** A listbox of options with `aria-roledescription` "sortable
  list" and "sortable item", as UI SDK's own sortable list demo has it. Space picks an item
  up rather than selecting it, so UI SDK's `checkPattern(listbox)` doesn't fit (it expects
  Space to select); the unit test checks the roles, names, help and one tab stop instead.
  With `multiple`, selection takes Shift+Space (Space is taken), Shift with the arrows,
  Control or Command+A, and a press on an item's check or a modified click; the check is
  decoration (`aria-hidden`), since a checkbox inside an option would nest controls, and
  `aria-selected` carries the selection. Without `multiple`, `aria-selected` marks the
  picked-up item, as the demo does. The drag copy is kept inside the list, as the board's
  is, so it keeps the skin; that helper moved to `shell/drag-preview.ts`. Options the items
  draw (`multiple`, `orientation`, which keys are locked) are copied into state, as
  `checkServer` asks, so the server's HTML has them.
- 2026-11-19 — **Sortable tree, built from UI SDK's blocks, not on its Tree.** UI SDK's Tree
  has no seam for `createTreeReorder`: its rows nest in groups (a row's box holds its
  children, which a drag can't measure) and its own key handler runs before any of ours.
  So `sortable-tree` is a primitive of rows drawn flat and indented, with `role="tree"` and
  `treeitem`s carrying `aria-level`, `aria-posinset` and `aria-setsize`; focus is
  `createRovingFocus`, names `createTypeahead`, and Right and Left open, close and step in
  and out as the tree pattern says. Enter opens a branch or runs `onAction`, rather than
  picking up (Space does), as the board's Enter opens a card. `createTreeReorder` lets an
  item nest under a leaf and has no `accepts` like `createTransfer`'s, so a drop inside an
  item that isn't a branch is refused in `set`, read out, and marked while it's carried
  there (a feature request for UI SDK). The IDE's file tree keeps UI SDK's Tree: files sort
  by name, so a drag there should move a file into a folder, not set an order.
- 2026-11-19 — **The IDE's file tree takes a drag into a folder, not a sortable tree.**
  Files sort by name, so where a file lands among its neighbours means nothing; only the
  folder does. The tree stays UI SDK's (its keys, selection, typeahead and controller), and
  `ide/file-drag.ts` adds a pointer drag from outside it with `bindDrag`, `bindDragPreview`
  and `createAutoScroll`: onto a folder, into it; onto a file, into its folder; onto the room
  under the last row (2rem kept there when the tree is movable), to the top. Resting 700 ms
  on a closed folder opens it, as file managers do. The drop runs the same move as Move to…,
  which stays the way to move from the keyboard and on a touch screen, where a finger
  scrolls the tree. A guard against the drop's press counting as a click was dropped:
  mutation testing showed `bindDrag` already swallows that click.
- 2026-11-19 — **A layout audit of every kit and template page** (the owner asked after
  finding the lists kit's demos run together). All 15 kit pages and 10 templates, in Base
  light at 1440 and 390: the automated checks (unstyled helper classes, sideways scroll,
  page errors) were clean, and by eye seven things were wrong, fixed one commit each. First,
  charts: the horizontal bar chart's value axis drew five labels whatever its width, so on a
  phone they ran together; it now fits as many as there's room for (a unit test checks the
  spacing at three widths; it fails with the old count). The charts kit put the short
  Traffic sources bar beside the tall heatmap and left the scatter chart alone; Traffic
  sources now spans the row under the figures, and the heatmap and scatter share the last.
- 2026-11-19 — **Calendars at 1440 and on phones** (from the layout audit). The Calendar
  template cut Sunday off at 1440: seven 7rem columns plus the gutter didn't fit beside the
  site's and the template's sidebars. Days now share the room down to 5.5rem, and a narrow
  event with room for three lines gives two to its title, with the place only when a full
  line is left for it (a first try showed it cut in half). On a phone the week showed a day
  and a half; the template and the kit's demo now open on one day there. The width can't
  be known on the server, so the switch happens before the first paint in a layout effect
  (React) or at start (Web Components), through `isNarrowScreen()` in the scheduler's core.
  Two e2e tests (React and web) check the phone's first view and Sunday's column at 1440;
  each fails with its fix undone.
- 2026-11-19 — **Studio's meter and the agent's requests** (from the layout audit). The
  Signal meter had no visible name and, turned upright with negative margins, sat apart from
  the Output module like a stray scrollbar. It now stands in a box as tall as the fader's
  travel with "Signal" under it, lined up with "Master". Two snags on the way: UI SDK's
  styles give every meter a 12rem minimum width, which beat the meter's own width, so the
  turned bar was pushed onto its label until `min-inline-size: 0`; and a live reading under
  the bar was dropped, since the bar already shows it and a number changing many times a
  second adds noise. The agent panel's requests under a demo were ghost buttons, with no edge
  or fill in Base, so they read as plain text; under a demo they're now outlined and flow as
  a row. The Web Components page's meter got its name too. An e2e test checks the bar stands
  upright above its name, inside the module, and that the requests have an edge; it fails
  with either fix undone.
- 2026-11-19 — **Canvases open at a readable zoom** (from the layout audit). `fitView`
  fitted every node on first show at any zoom: the Canvas kit opened at 66% at 1440 and 25%
  on a phone, with 11–13px node text drawn at 3–9px. The first view is now `fitOnOpen`: fit
  if that keeps 80% or more, else 80% from the graph's top-left (centred vertically when it
  fits). Zoom to fit keeps fitting everything, since asking for it is the person's choice.
  The gallery's narrow card now opens with Reply past its edge, so the port-drag test zooms
  to fit first, as a person would. A phone test checks 80% and the first node in view; it
  fails with the old fit.
- 2026-11-19 — **The Project board fits at 1440** (from the layout audit, the last of its
  seven). Four 13rem columns needed 880px where the board had 812, so Done was cut off with
  nothing to say it scrolled. They now go down to 11.5rem each; a narrower page still
  scrolls the board, with the scroll area's edge fade. In the narrower columns "Add a card
  to To do" broke before "do", so the button's label balances its lines. An e2e test (React
  and web) checks Done ends inside the board at 1440; it fails at 13rem.
- 2026-11-19 — **Chart labels sized for the widest skin's font.** Checking the fixes in all
  five skins found Phosphor clipping "Middle East and Africa" on a phone: the plots lay out
  labels without measuring, at 6.6px a character, and Phosphor's monospace is 6.9px at the
  axis size (the others 4.5–5.6px). One shared `LABEL_CHAR_WIDTH` of 7 now serves the bar,
  line, scatter and heatmap plots. A unit test checks the room for that label; it fails at
  6.6.
- 2026-11-19 — **UI SDK 0.1.0-beta.13** (the owner asked: two betas came out today and fixed
  four of our issues). Pins moved in package.json and web/package.json (peers too, so
  `@uiset/web` 0.5.0 must publish with the push). Dropped: the unit setup's early Pagination
  import (#856), the web roots' repeated names for tabs (#857: the IDE's open files, code
  block versions, the gallery, settings and rich text pages) and for scroll areas (#887:
  `scrollArea()`, `nameScrollArea`, the data table and code block, five pages). #888 needed
  nothing: UISet's chat and terminal used Scroll Area's `stickToEnd` already. The two lint
  samples pinned to a version or a count now read package.json and the site facts, after
  both went stale today. Unit tests all pass in strict mode; the web agent and affected
  specs ran; the full suite waits for the end-of-day check.
- 2026-11-19 — **The end-of-day check on UI SDK beta.13** (the owner asked for it, and for
  Firefox). Lint, typecheck and 571 unit tests pass. Chrome (React and web): 928 passed, 1
  failed: the chart hover test aimed at the kit's first plot, now the Traffic sources bar;
  it finds the line chart by name. WebKit: 916 passed, 12 skipped as designed, 1 failed: the
  theme generator's refused-name message was also in UI SDK's announcer for a moment; the
  check reads the field's error (3 of 3 before the change, 18 of 18 after in both engines).
  Firefox in Docker: 898 passed, 25 skipped, 6 failed, all in rich text and all passing run
  alone (27 of 27): five waited 5s for the editor to load under the full run; the wait is
  15s, as in the templates spec. The web build first failed to write @uiset/web's
  declarations: the sortable list and tree primitives weren't marked @internal (TS2883); they
  are, and a lint rule, `web/internal-primitives`, catches the next one. The build writes 76
  declaration files, the built-package spec passes, and a dry run packs 83 files, 291.5 kB
  (still 0.4.0). The install test puts all 117 items into a fresh Vite app, which typechecks
  and builds. Docker was quit afterwards.
- 2026-11-19 — **Release 0.5.0, prepared** (the owner's go-ahead to close the day).
  `@uiset/web` goes from 0.4.0 (UI SDK beta.10 peers) to 0.5.0 (beta.13): the day's sortable
  list and tree, IDE drag into folders, scroll fades, radio cards, rings, the textarea count,
  password rules and the confirm button, the layout audit's fixes, and the scroll areas. The
  changelog is dated and names what to act on: the UI SDK pin and the scroll areas' classes.
  The tarball packs 83 files, 291.5 kB, with 76 type files (the sortable list and tree
  included), peers on beta.13, and a README that installs beta.13. Preparing it caught a
  slip in the beta.13 move: a blanket edit had changed the Vue and Svelte guides' "What was
  tested" record from beta.10 to beta.13; that run was on 0.4.0 with beta.10, and the record
  says so again. The owner publishes; then the push.
- 2026-11-19 — **Two items onto the roadmap** (the owner's go-ahead on the day's
  suggestions). **Agent parts for AI apps** goes first in Next: another library on UI SDK
  (Kind UI, started 2026-11-14) ships approvals, checkpoints, a task queue, a context meter,
  subagent runs and an AI SDK adapter, and the roadmap's first rule is that UISet should
  already be past anything styled on UI SDK. **Every kit and template page, in every skin**
  joins Now beside motion: the day's layout audit covered Base light only, and found seven
  things there. The rest of Next keeps its order, renumbered.
- 2026-11-19 — **Publishing from GitHub, ready but waiting** (the owner's go-ahead, after
  the 0.5.0 publish failed). The publish's 404 was an expired sign-in: since npm revoked
  classic tokens (December 2025), `npm login` gives a session of about two hours, so a
  morning sign-in is gone by the evening release. `.github/workflows/release.yml` publishes
  `@uiset/web` on a `web-vX.Y.Z` tag with npm's trusted publishing (OIDC, `id-token: write`,
  npm 11.5.1 or newer), so nothing secret is stored and npm records provenance. It checks the
  tag against web/package.json (tried both ways locally), then runs lint, typecheck and the
  unit tests before `npm publish`, whose prepublishOnly builds the package. It can't run yet:
  the account's Actions are locked over billing (GitHub's message on the last runs,
  2026-11-15), and the owner adds the trusted publisher on npmjs.com. Until then a release is
  `npm login` and `npm publish` from web/, right before publishing.
- 2026-11-19 — **@uiset/web 0.5.0 on npm**, published by the owner after signing in again
  (the morning's session had lapsed) and approving the publish with two-step verification;
  npm answered `+ @uiset/web@0.5.0` and said it would take a few minutes to list. Two first
  tries ran in the repo root, where npm refused the private root package; the publish runs
  in web/. Then the push.
- 2026-11-20 — **Theme cards, and skins that stop at a nested skin** (the owner found the
  Themes page's cards wrong). Each card drew its form at a fixed 62% from the stage's
  corner, under the "Skin" tag and against the edges; it now uses the component cards'
  fit, below the tag and centred. Checking every site skin then found the page's skin
  leaking into the cards: skins wrote their decoration as descendant selectors under
  `[data-uiset][data-skin]`, which reach into a nested root of another skin wherever it
  leaves a property unset (on a Blueprint page the Ink card had uppercase labels; in Ink,
  dark, the Base card lost its labels), and the Base card was transparent onto the page's
  ground. Each skin file is now wrapped in `@scope (its root) to (another skin's root)`; a
  first try left the root rules bare, which inside `@scope` match only a nested root, so
  every card but the page's own skin went Base; they start with `:where(:scope)`, keeping
  every selector's specificity. The Base card is transparent only on a Base page. Popups
  keep their skin (their portal root is its own scope root), and lightningcss keeps the
  scopes in the site and `@uiset/web` builds. `@scope` is Baseline since Firefox 146. A lint
  rule, `css/skin-scope`, holds the wrapper and the root rule, and an e2e test checks the
  cards on a Blueprint page (each fix undone fails it). The theming guide's claim that
  nested skins never inherit decoration was the bug; it now shows the scoped pattern.
- 2026-11-20 — **Release 0.5.1, prepared** (the owner checked the Themes page and said go
  ahead). A patch: skins stop at a nested skin, and the theme cards are fitted. The tarball
  packs 83 files, 291.6 kB, with the five skin scopes in `dist/uiset.css`. The owner
  publishes it (`npm login` first: sessions last two hours); the registry fix ships with
  the push.
- 2026-11-20 — **@uiset/web 0.5.1 on npm**, published by the owner (signed in again first,
  then approved with two-step verification); npm answered `+ @uiset/web@0.5.1`. The registry
  fix had gone live with the push before it.
- 2026-11-20 — **Chats keep following after a wheel at the end** (from the daily watch's lead,
  shadcn-ui/ui#12766, checked against UISet on the owner's go-ahead). The React chat kit had
  it: its content was 977.609px tall, so the end sat at 433.609; the browser reports 434, a
  wheel at the end settles on 433, and UI SDK's `stickToEnd` takes that as a scroll up and
  lets go. At the rounded end no further wheel, End or PageDown fires a scroll, so nothing
  re-armed it, and the next answer landed 507px below the view. End, PageDown and ArrowDown
  alone were fine. `shell/rearm-end.ts` sticks to the end again after a downward wheel or key
  at the end, through the scroll area's controller; `ScrollBox` (with its own controller when
  none is passed) and the web `scrollArea()` wire it, so the chat and terminal in both
  builds get it. An e2e test forces the case (a short thread whose content ends .6 past a
  pixel; a .2 fraction rounds down and doesn't show it) and fails without the re-arm; the web
  build doesn't round that way in the same setup, so its test guards following only, and a
  unit test of the helper fails without it. To file with UI SDK: a sub-pixel move up at the
  end shouldn't let go, or a downward input at the end should re-arm.
- 2026-11-20 — Motion part 1 approved and built: the five directions as revised, Ink still
  with no ghost, and reduced motion keeps fades while nothing moves. Skins set timing
  variables and `base.css` draws them, so a nested skin moves its own way and reduced motion
  swaps the variables, not the rules. `motion="reduce"` on a root applies the same reset as
  the system setting, `!important` included, so the lint rule's one exception now covers
  both. A filmstrip (pause `document.getAnimations()` and step `currentTime`) checked each
  skin frame by frame. The tests count transitions that change something visible: Chrome
  starts a transition from `scale: 1` to `none`, which moves nothing.
- 2026-11-20 — The skins audit (every kit and template page, each skin and theme) found four
  clear defects and some minor ones. A canvas opening no smaller than 80% cut Reply off on a
  desktop: it now fits when the whole graph fits at 60% or more. The grid's row checkboxes
  were the browser's: they stay native, for the grid's keys, and wear the checkbox slot so
  skins draw them. Studio's meter ladder was sized to the lit part: it's sized to the track
  with container units. Base's tracks were 1.1:1: an inner edge in `--ui-input`. Ink's tab
  cue and the chat's chips in square skins were cheap to fix. Left as they are: the kit
  frame's 16px corners are the site's frame, the same in every skin; calendar events drop
  their place when the title wraps, by design. Still open for a look: Blueprint's event
  fills and disabled Send, Ink's coloured canvas stripes, Phosphor's near-white code.
- 2026-11-20 — Tracks hold 3:1 in every skin. After the Base fix, measuring the rack's
  tracks in every skin (fill, border or a solid edge, whichever is strongest, against what's
  behind) found Blueprint's meter at 1.3:1, Studio's slots at 1.7:1 and Phosphor's slider
  travel under 3:1 once its translucent fill was composited. Each skin draws it its own way:
  a rectangle in line, a milled lip, a dim outline like Phosphor's meter. The e2e test covers
  all five; it failed on Phosphor before its fix, and the measurement on the other two. Left for later: a ring meter's remainder in Base dark
  is faint (its value is also written in the ring).
- 2026-11-20 — A slip, caught by the full suite: writing motion part 1, the scripted
  replacement of `base.css`'s old popup, backdrop and reduced-motion rules took 137 lines
  above them too (block code padding, the popup radius, toolbar radii, the switch's track
  and thumb, the toast's layout, the calendar's size, arrow buttons, date segments, the
  segmented control and slider thumb). Two code block tests failed on the 4px first-line
  indent; the rules are back as they were, and every other removal of the day was checked
  line by line. Since then, a replacement in a shared file is checked with `git diff` for
  removed lines before it's committed.
- 2026-11-20 — Dialogs close at once, in every skin. The full suite found the web inbox's
  Sent link and the project board's New issue doing nothing right after a dialog closed: UI
  SDK swallows a press outside a modal dialog while it's still leaving (UI SDK issue #34).
  The motion plan's rule is that a part that's leaving never catches a click, so a dialog
  and its backdrop now leave at once and keep their opening motion; popovers, menus and
  toasts, which let the click through, keep their closings. An e2e test clicks the page
  right after Escape and fails with a 200ms close. In the same run, reduced motion let
  every opacity change ease, not only what appears and disappears; a toolbar button that
  came on was read by axe mid-fade. Now only popups, dialogs, toasts and backdrops fade.
- 2026-11-20 — Motion part 2, state changes, built the same day as part 1, to release
  together tonight (the owner keeps to one release a day). On and off uses its own timing
  per skin, with off apart from on so Studio's lamp can cool slower than it warms. UI SDK
  gives every button a 300ms transition delay for its pending dimming; the first filmstrip
  showed checkboxes filling late, so on and off sets its delay to zero and a test checks it.
  The refusal nudge needs no UI SDK event: an alert dialog never closes on an outside press,
  so a press outside an open one is the refusal. A count changing waits for a part that
  shows one.
- 2026-11-20 — The unit run exited 1 since UI SDK beta.13: its development check refuses
  the `drop` reason with a keyboard event, and the sortable tree passed a keyboard drop's
  keydown when it opened the folder it dropped into. The tests passed, so only the exit
  code showed it, and the summary line hid it. The folder now opens with no event for a
  keyboard drop; the unit run exits 0. Check the exit code, not only the counts.
- 2026-11-20 — Motion part 3, moves, the same day. `shell/glide.ts` watches a container for
  reorders (a MutationObserver), and slides each item from where it was with the browser's
  own animations, reading the skin's `--uiset-move-*` from the container. It notes places
  relative to the container's scrolled content, so scrolling moves nothing, and less any
  slide in progress, so a second move continues from where the item is. A card moved to
  another column is a new element in React, so places are also kept by accessible name.
  The item being dragged is left alone, and so is a drag's copy. The data grid's columns
  aren't included: each column is cells in every row. With motion done, the next planned
  item, agent parts for AI apps, is Now on the roadmap.
- 2026-11-20 — The owner found Blueprint's check looked the same as Base's. Slowed down, it
  was being drawn left to right, but the box's light fill faded in with it, so the dark
  stroke hardly showed until the end and the whole thing read as a fade. Blueprint's box
  now fills at once and the check is drawn on it, over 200ms instead of 160. The tests
  check the box changes at once in Blueprint and the check is clipped from the start of the
  line. No lint rule fits a perceptual miss like this; filmstrips are now taken slowed down
  and zoomed (research/motion/check-slow.mjs) as well as at full speed.
- 2026-11-20 — The ranking list on the lists page was titled "Rank what to build next" but
  named "Priorities", so the owner, following written steps, couldn't find it, and voice
  control and agents had to use a name nobody sees. It's now named as titled, in React and
  Web Components; the web demo shows both lists' titles as the React page does. The three
  UI SDK issues found today are filed as vercel-labs/ui#927, #928 and #929.
- 2026-11-20 — Next: the Motion pieces before agent parts (the owner's choice). The owner
  asked how UISet compares with AffectUI's motion page; today's motion is how every part
  moves, while the Library's Animate → Motion is pieces a page places. A number ticker, a
  text reveal, Thinking and a crossfade, each per skin, are Now on the roadmap
  (`design/motion-pieces-plan.md`); agent parts are first in Next and will use them.
  Illustrations stay with the later Animate item.
- 2026-11-20 — The owner asked to build the Motion pieces today and release everything at
  9 PM, so they joined 0.6.0 with a 17:30 cutoff (a piece not solid by then would wait). All
  four made it: each a DOM helper in `motion/` that React and Web Components share, so the
  skins behave the same in both, and skins choose a ticker's mode (roll, count, type or none)
  and a reveal's unit from CSS variables. The ticker's moving face is hidden from screen
  readers and agents, which read the final value; the reveal keeps the whole text in the
  page. Under reduced motion the helpers don't animate at all rather than rely on the CSS
  reset. Chat and stat don't use them yet: that's with the agent parts, which are Now again.
- 2026-11-20 — The full run's agent-readiness check caught the rename: on the web content page,
  "Rank what to build next" contained "Next", the schema form's button, so a step by "Next"
  was ambiguous (97 of 100). The list is now "Rank what to build first", title and name alike,
  which also reads with the "First: …" line under it; every page scores 100 again.
- 2026-11-20 — The owner caught What's new: ready to release 0.6.0, the home page still led
  with Nov 18–19 entries and had missed 0.5.0's sortable lists. It now shows sortable lists,
  motion per skin and the Motion pieces. Lint `content/whats-new` refuses a dated release
  whose changelog adds things while What's new's newest entry is older (it fired on the old
  row with 0.6.0 dated, and passes now), and CLAUDE.md's first hard rule names What's new.
- 2026-11-20 — Agent parts, the next roadmap item, built for tonight's release inside a 19:00
  cutoff (the owner asked for it with the afternoon left; Firefox moved to the morning). The
  chat kit already had a context meter and a plan, and the web chat already read AI SDK
  parts with approvals; React caught up (`ChatTool`'s `onApprove`, and `ChatMessageParts`
  for `UIMessage` parts with no `ai` dependency), and both builds gained checkpoints,
  subagent runs and a queue. Allow and Restore carry `data-agent-confirm`, so an agent asks
  a person first. The web queue needed its slot name for `hidden` to win over its own
  display. What's new now leads with the three Nov 20 entries; the inputs asked for most are
  Now on the roadmap.

- 2026-11-20 — Agent view answers its own approvals. Pressing an action marked
  `data-agent-confirm` from Agent view queued an approval that only the Agents page drew, so on
  a component's page the bridge waited with nothing to answer (the owner found it on the
  checkpoint's Restore). The row that asked now shows the ask with Allow and Don't allow, and
  the panel's output says it's waiting. Not a lint rule (which page draws an approval isn't in
  one file): an e2e test in `agent-view.spec.ts`, mutation-checked.
- 2026-11-20 — Agent view reads a demo that loads after it. With Agent view on, a kit page's
  panel read the stage before the demo's code arrived, and UI SDK's `agent.subscribe` reports
  state changes, not components arriving, so it never read again: the chat kit said "No
  controls here" beside its Send button (the owner caught it), the board listed nothing while
  agent-check counted 14. The panel now also re-reads when the stage's DOM changes (throttled to
  100 ms). An e2e test with Agent view on before the page loads, mutation-checked.
- 2026-11-20 — The chat kit's install command names `chat-message-parts`. The adapter joined
  the kit's items and its page's Agent parts, but `docs/chat.md`'s command still named five
  items, and the core skill's table too; the owner asked whether it was in the kit. New lint
  `content/kit-install`: a kit doc's install commands name every item of the kit
  (`scripts/docs.mjs`), or one an item brings by importing it (each chart's `./chart`).
- 2026-11-20 — Every kit item is live on its kit's page. `chat-message-parts` was live only on
  its component page: the chat kit's Agent parts section was code only, because Claude judged
  putting it in the kit's demo a bigger change and left it out without asking, then described
  the section as if it showed it. The owner: never again (CLAUDE.md rule "No silent scope
  cuts", and a memory). Kit pages now draw an item's live example under its section
  (`sections` in `src/site/library.ts`, h2 or h3): Chat's Agent parts, Forms' Inline edit and
  Upload, App frame's Table, which had the same gap. New lint `content/kit-live`: every kit
  item is used by the kit's demo or named under a section. `kit-sections.spec.ts` with axe,
  mutation-checked. Still open, the owner's call: agent parts in the chat kit's main demo.
- 2026-11-20 — Agent parts finished where they belong (the owner chose this over starting the
  inputs). The chat kit's demo has an agent's turn from AI SDK parts (a checkpoint, a
  subagent's run, a pull request waiting for Allow) and a queue; the web Chat page runs the
  same turn from a suggestion (its tests rely on an empty start). The composer queues while
  running (`onQueue`; `<uiset-chat-composer queue>` and a `queue` event): before, it refused
  what was written, so a real queue couldn't be filled. The chat-app template, React and Web
  Components, works as an agent: `checkpoint` and `subagent` events, `approval(id)` for
  Allow and Deny, Restore with `onRestore`, the queue; answers kept as AI SDK parts and drawn
  by `ChatMessageParts`; the sample assistant does it all when asked to fix something.
  Screenshots caught a typing caret under an approval while the agent waited: a message whose
  tool call waits for a person is no longer marked streaming (`<uiset-chat>`, the template).
  `chat-app` now lists `chat-message-parts` as a dependency: `registry-closure.test.ts`
  catches the gap; I hadn't run it until the full unit run. Specs: `chat-kit-agent`,
  `chat-app-agent`, `web/chat-agent` (with axe in every skin for the kit demo); mutation
  checks on the React and web queue, the template's Restore and the web caret.
- 2026-11-20 — Full Chrome and web run for 0.6.0: 1025 passed, 5 failed. Two phone-width
  tests (the gallery at 375 px) were real: today's agent parts pushed the page to 474 px.
  The queue's grid and the subagent header's task line sized to their longest unbroken text;
  the queue now has `minmax(0, 1fr)` columns, and the task a zero flex basis, so both end in an
  ellipsis. The other three (two canvas gallery loads over 60 s, a crossfade timing check)
  passed alone. Free memory never fell below 25% at 2 workers, with a 4 GB job alongside.
- 2026-11-20 — Tests through the agent bridge, browsers only for rendering, is Now on the
  roadmap, to start once 0.6.0 ships; the inputs move to Next 1. The owner asked why a suite
  for an agent-friendly UI still runs everything in Playwright, after the WebKit run at 3
  workers crashed the Mac at the gallery page (19:39; each WebKit worker near 5.4 GB). Of 657
  e2e tests, about 235 only check state or behavior and can drive components through the
  bridge in Vitest; WebKit and Firefox will run only what can differ between engines (layout,
  CSS, contrast, motion). The run stopped at 355 of 1030; WebKit for 0.6.0 is still to do, at
  2 workers and 1 for the gallery specs.
- 2026-11-21 — **Release 0.6.0, prepared.** Motion per skin, the Motion pieces, agent parts
  (in the chat kit's demo and the chat-app template too), live kit sections, and the
  composer's queue. Tested in all three browsers: Chrome and web (1025 passed, two phone-width
  bugs found and fixed); WebKit in full in four guarded runs (big pages at 1 worker); Firefox
  in Docker with its VM capped at 4 GB (`MemoryMiB` 4096 in Docker Desktop's settings, the
  owner's yes), 1,002 passed, two Firefox page crashes during axe that pass on rerun. A
  memory guard (pressure level, swap growth, browser size; it also stops the Docker
  container) stopped runs before harm several times while the owner's Chrome and jobs ran.
  Dated 2026-11-21, What's new too. The tarball packs 89 files, 300.9 kB; the fresh-app
  install test passed (122 items). The owner publishes (`npm login` first).
- 2026-11-21 — `@uiset/web` 0.6.0 on npm (the owner published; `latest`, 89 files, 1.24 MB
  unpacked). The registry and the site ship with the push, after the owner's check.
- 2026-11-21 — `@uiset/web` 0.6.0 is live on uiset.dev too (pushed after the owner's check;
  the registry serves `chat-message-parts` about 3.5 minutes later). From the daily community
  watch, the owner approved: a 0.6.1 fix batch first in Now (React toasts readable by agents,
  since `toast.tsx` hid the toast region from the bridge, per vercel-labs/ui#978; searchable
  selects checked against #931, new in beta.13; the chat message list's focus rings checked
  in every skin, per shadcn-ui/ui#12788), then the bridge testing. "Following UI SDK" now
  lists #927 and #928 open and #929 fixed for the next beta. A reply to the contributor on
  #927 is drafted for the owner to post (`research/upstream/927-reply.md`).
- 2026-11-21 — Replied on vercel-labs/ui#927 (the owner said post): option 1 (treat a
  sub-pixel stop short of the end as at the end) fixes UISet's case, with the repro for the
  contributor's spec; re-arming on a scroll back to the end suggested as a separate follow-up.
- 2026-11-21 — Solid 2.0 natively is Next 2 on the roadmap (the owner asked): Solid 2.0 came
  out on 2026-11-17 (`solid-js` 2.0.3 now), and UI SDK ships `@ui-sdk/solid` at beta.13 with
  `solid-js` and `@solidjs/web` ^2.0.0 as peers. UISet's components, then kits, on it; until
  then Solid apps use the Web Components build. It replaces the "Solid guide" in Later. L.
- 2026-11-21 — 0.6.1, fix 1: toasts readable by agents. `Toaster` dropped `data-agent-hidden`
  (on its region since 0.1.0, from UI SDK's agent-ready advice; vercel-labs/ui#978, found by
  the watch). A Vitest test drives it through the agent bridge with no browser: the toast is
  in the snapshot and its Undo presses; it failed before the fix. Lint `agent/toasts-visible`
  refuses the mark on a toast region in React and Web Components, since the installed UI SDK
  skill still advises it. 46 browser tests on agent scores, templates and toasts pass.
- 2026-11-21 — 0.6.1, checks 2 and 3. **#931** (a select search field with its own value and
  a `flushSync` in `onChange` loses the typed text since beta.13): no UISet component, kit,
  template or demo has a select with a search field; `SelectInput` is only re-exported. UI SDK
  fixed it in PR #935 (closed today), so apps that use it get the fix with the next beta.
  **Focus rings in the chat** (after shadcn-ui/ui#12788): a check that focuses every control in
  the thread and measures its ring against the box that clips it found Ink's 3px ring cut by
  1px at the scroller's sides on four of five surfaces; the thread now leaves 6px. New
  `tests/e2e/rings.ts`, used by a React and a Web Components test across all five skins;
  both fail with the old padding.
- 2026-11-21 — Tests through the agent bridge, started (the owner said go ahead; plan in
  `design/bridge-testing-plan.md`). Of 654 browser tests, 198 only check behavior, 231 need a
  real page but no engine differences, 225 can differ between engines. Both bridges work in
  jsdom (a probe rendered the web chat and listed Allow and Deny). Pilot: the five agent-parts
  tests now drive the example through the bridge in Vitest (`tests/unit/bridge.ts`, a helper
  with a stand-in person and an unattended agent), in about a second; removing approvals, the
  confirm mark or the queue's Remove each fails them. `tests/e2e/agent-parts.spec.ts` is gone.
- 2026-11-21 — Bridge testing, step 2: `@engine` tags. 390 of 654 browser test blocks are
  tagged (225 engine-sensitive, 165 key and pointer tests in the kits whose input UISet
  wrote: board, canvas, data grid, IDE, mobile, rich text, scheduler, terminal, the sortable
  lists, the web shell parts and chat), and the WebKit and Firefox projects run only those
  (`grep: /@engine/`). Each engine goes from 1,030 runs to 715; Chrome is unchanged. Tagged by
  `research/bridge-testing/tag.mjs` from the classifier; one motion test by hand.
- 2026-11-21 — Bridge testing, step 3: the gallery's axe scans go a group at a time
  (`/gallery?group=`, the owner OK'd the run). WebKit at 1 worker: 10 passed, its biggest
  process at 885 MB, where the whole gallery reached about 2 GB (5.4 GB per worker in the
  crash). Chrome: 10 passed.
- 2026-11-21 — Bridge testing, step 4: behavior tests moved (the owner said move them all).
  Four background batches, each on its own spec files, moved 151 of the 193 behavior tests to
  Vitest through the agent bridge (39 new `*.bridge.test.*` files; each failed on a deliberate
  break before its browser test was deleted; no product file left changed). 42 stay in the
  browser because they need one (listed in the plan). Vitest now runs 758 tests in 106 s at 2
  workers; Chrome runs 862 browser tests (from 1,032), WebKit and Firefox 715 each (from 1,030).
  `bridge.ts` skips components left from an earlier test (offPage); the unit setup gives
  jsdom's ElementInternals a form value. Two browser tests fixed on review: the web v-model
  test read the index page's own `#stepper` (now scoped to what it mounts), and the agent
  console's cards-above-a-modal test is `@engine` (the top layer). Found, not yet fixed: the
  month grids have no agent name, the pricing questions reach agents as q0 to q3, Mod+B is
  registered twice on template pages, the web IDE lists a file twice as Recent.
- 2026-11-21 — 0.6.1 gains the four fixes found while moving tests (the owner said fix them
  and add them to the next release). The scheduler's and calendar's month view is a group named
  by `label`, so agents find it (it was a nameless calendar); the pricing questions use their
  words as values, so `agent.query` names them; an `AppShell` inside another leaves Mod+B to
  the outer one (no "registered twice" warning on template pages); the web command palette
  makes one list from files, recent and commands set together (no duplicate item on load).
  Each has a Vitest test that failed before the fix, in React and Web Components where both
  exist; the readiness and web IDE tests now allow no UI SDK warning at all. The month view
  passes axe in Chrome, light and dark; the web IDE's browser spec passes (21). Vitest: 764.
- 2026-11-22 — The 0.6.1 release run (the owner said release today) stopped twice in Chrome,
  both times by the memory guard: first on 30 seconds of "warn" pressure with free memory at
  37% or more (the guard now ignores warn, as on 0.6.0), then when another session's 11 GB
  embedding job started and swap jumped 2.8 GB in five seconds. 60 tests had passed, none
  failed. Lint, typecheck, 764 unit tests and the web build passed. The run waited.
- 2026-11-23 — **UI SDK 0.1.0-beta.14 joins 0.6.1** (the owner approved it from the daily
  watch, to share one full run with the release). Pins move in package.json and
  web/package.json (peers too); the docs, the README badge and the site's header name
  beta.14. The Vue and Svelte guides said pnpm's `latest` was "the same beta today"; it isn't
  (`latest` is still beta.13), so they say it can be another beta. No UISet workaround waited
  on beta.14: #929 had none, and the toast advice behind #978 was already gone. A patch
  release can move UI SDK under **Changed**, as 0.1.1 did. Lint, typecheck and 764 unit tests
  pass on it; the browsers run with the release. The roadmap's Following UI SDK: #929 fixed
  in beta.14, #928's cause found upstream, #927's fix waiting for a pull request.
- 2026-11-23 — 0.6.1: agents read a board card's priority and labels (the owner approved it
  from the daily watch: vercel-labs/ui#1030 and #1014 show a team building a kanban board for
  agents and missing card fields). Each card's item for agents held its column, assignee and
  due date; it now holds what its face shows too, the "Urgent" or "High priority" badge and
  the labels: "Ship the beta (Doing, Urgent, Grace Hopper, due 2026-12-02; labels:
  Release)". React and Web Components share the wording with what screen readers hear. The
  React and web tests read it; with the priority taken out, both fail (mutation check). No
  visual change. Separate fields per card wait on UI SDK (ideas #13).
- 2026-11-23 — 0.6.1's Chrome and web run on beta.14: 860 passed, 2 failed, in 26.7 minutes
  at 2 workers (the guard's lowest free memory 31%, pressure never critical). Both failures
  were the calendar template's readiness, 95 of 100 in React and Web Components: "Today"
  named three buttons. beta.14 reads a name from content with a space between flex
  children (its 4be6e4a), so the upcoming events read "Lunch with Ada Today at 12:30 PM"
  instead of "…AdaToday…", and the toolbar's Today button lost its unique name. The button
  is named "Go to today" now (React `SchedulerToolbar`, `web/schedule.html`, the web
  template's toolbar), visible text unchanged, and the scheduler docs say why. jsdom has no
  layout, so only the browser specs see it; they failed before the fix and pass after (14 of
  the calendar and schedule specs, axe included).
- 2026-11-23 — 0.6.1's WebKit and Firefox runs. WebKit: 710 passed, 6 skipped, none failed,
  in four guarded parts (521 at 2 workers; the 189 on the big pages at 1 worker); its biggest
  process 1.2 GB. Firefox in Docker: 696 passed, 20 skipped (Chrome-only clipboard, CDP touch
  and IME, and the link checker's own Chrome), none failed, in 28.8 minutes at 2 workers,
  after the guard had stopped a first try at 67 passed when another session's 9.2 GB job
  started (the owner paused it). Lowest free memory 46%.
- 2026-11-23 — **Release 0.6.1, prepared.** UI SDK beta.14, and fixes: toasts an agent can
  read, chat focus rings, month views, pricing questions and board cards for agents, the
  scheduler's "Go to today", Mod+B in nested shells, the web IDE's palette. Tested in all
  three browsers. Dated 2026-11-23; no What's new entry, since a patch adds nothing. The
  tarball packs 89 files, 301.0 kB, with beta.14 peers; the fresh-app install test passed
  (122 items). The owner publishes (`npm login` first). The full run, timed against before
  for the bridge testing plan: about 1 h 50 min from about 3 hours, 40% less but short of
  half; WebKit's one-worker big pages are 39 of its 52 minutes (`design/bridge-testing-plan.md`).
- 2026-11-23 — `@uiset/web` 0.6.1 on npm (the owner published; `latest`, 89 files, 301.0 kB).
  The registry and the site shipped with the push after the owner's check; uiset.dev deployed.
  The roadmap's Now drops 0.6.1. The next release is set for Wednesday 2026-11-25, end of day
  (the owner): building until then, with the full suite once, for that batch.
- 2026-11-23 — **The tag input, for Wednesday's release** (the owner: "Start the tag input",
  roadmap Next 1; the next release is Wednesday 2026-11-25, end of day, with the full suite
  once, then). On UI SDK's Combobox with `multiple` and `allowCustomValue`, in a Field, after
  a jsdom check of what Combobox does alone: Enter adds, arrows and Backspace move through
  and remove chips, but "c, d" is one chip (vercel-labs/ui#551), text is lost on Tab (#570)
  and a chip can't be edited (#569). UISet adds delimiters, the paste split, adding on
  blur, editing in place, and the rules (`tag-input/tags.ts`, shared by React and Web
  Components). Combobox reports a person's Enter as `programmatic`, so the change's reason,
  not its source, tells adds, removals and edits apart. Agents get the tag input's own
  primitive (`setValue`, `add`, `remove`; a refusal fails the step with its reason) because
  Combobox's `setValue` waits four seconds with no options (UI SDK issue 36 above).
- 2026-11-23 — Chips are styled for every Combobox with chips: UI SDK's `web.css` has no chip
  rules, and UISet hadn't added any, so a `multiple` Combobox showed bare text and grey
  buttons. The chip box is the field (its edge and its one ring; the text inside has
  neither), and each skin sets `--uiset-chip-*`. A schema form's `tags` kind draws a tag
  input, React and Web Components, and the invite demo has Teams, so it's live in the kit
  demo too. Tests: 8 for the rules, 15 React, 8 web, 3 for `tags` fields; each new rule
  mutation-checked (a comma ending a tag, an edit's place, case in duplicates, an agent's
  refusal, the paste split, Backspace while editing, the most tags, an agent's text split).
  Backspace while editing had no test until its mutation passed; one was added in React and
  on the web.
- 2026-11-23 — The tag input's affected Chrome specs: 42 passed (the gallery's axe in every
  skin and theme, the schema form's 11, the forms kit's sections, the new parts at phone
  width), and they found three things, fixed: the web error line emptied when focus left (an
  empty `<ui-field-error>` on the page fills itself with the browser's message, so it's added
  only with its text, as UI SDK's docs show), a very long tag widened the field past its card
  (the field's column is `minmax(0, 1fr)` now), and the layout test's long tag fit the field.
  Each fix was replayed in one Chrome against the dev servers. The memory guard stopped three
  runs as swap jumped (6.4, 9.6 and 17.5 GB) while Playwright started its servers; the owner
  chose to commit and leave the 12 not run (the tag input's layout and phone-width checks,
  the web content page's axe in each skin, the web schema form spec) to Wednesday's full run.
- 2026-11-23 — **The phone input** (the owner: "Start the phone field", after the tag input).
  UI SDK has no phone field, and nothing that formats a field as it's typed with the caret
  kept, so that part is UISet's own, written once (`shell/format-as-you-type.ts`) for the
  input masks next: the caret stays after the same kept character, and a deleted separator
  takes the character beyond it. The phone rules are libphonenumber-js 1.13.17's small
  build (MIT, about 36 KB gzipped), as vercel-labs/ui#863's prototype and shadcn/ui's phone
  inputs use; the item depends on it, and `@uiset/web` loads it as a chunk when a phone field
  first connects. The main country for a calling code comes from its metadata
  (`countryCallingCodes`, not in its types; the version is pinned). Country names from
  `Intl.DisplayNames`. #863's list of what's easy to get wrong (right to left, the caret,
  E.164, Arabic-Indic digits) is each covered and tested. Found while building: a Field
  labels every input inside it, so the country search (inside the field's box) read
  "Phone" and was marked invalid with the number; a nested Field around the country picker
  keeps them apart, in React and on the web. On the web, a `?? "message"` turned an agent's
  successful step (null) into an error. The field box is a general `data-field-box` in
  base.css and the skins. Tests: 11 rules, 12 React, 6 web; each rule mutation-checked
  (two mutations found gaps first: choosing a country after a `+` number had no test, and a
  broken mutation hid the nested field's; both fixed). A schema form `phone` kind waits on
  the owner: it would make libphonenumber-js a dependency of every schema form.
- 2026-11-23 — With memory free again (56% to 68%), the affected browser specs ran at 1 worker
  under the guard: 31 passed, the tag input's 12 owed from the guard's stops among them (its
  layout and phone-width checks, the web content page's axe in each skin, the web schema
  form spec), with the phone input's own and the forms kit's sections. Three expectations
  were wrong, not the parts: React wrote `data-editing="true"` where the web writes `""`
  (React now writes `""`), Backspace after "051 " takes the 1 ("052 345 678"), and "+44"
  finds Guernsey, the Isle of Man and Jersey with the United Kingdom. A fresh web sheet of the
  tag input shows the email field's error line. Nothing owed to Wednesday from these.
- 2026-11-23 — A schema form `phone` kind, loaded on demand (the owner: "Yes, on demand").
  The phone input is a dependency of the schema form, but React draws it with `lazy` (a
  plain field takes the number until it's in) and the web form uses `<uiset-phone-input>`,
  whose rules load as a chunk; a form without a phone field downloads none of it. The form's
  sync checks take the E.164 shape, an agent fills it in international form, and submit
  (`validateForm`, already async) imports the phone rules to check the country, in the
  form's own words. The invite demo has Mobile. Found: the web element took a country it
  had just moved to, then read its old one from a stale state snapshot after a redraw in
  between, and formatted a UK number as American; it reads the country fresh now. Tests: a
  phone-field test each for the schema, React (two) and the web; each rule mutation-checked.
- 2026-11-23 — **Input masks** (the owner: "Yes, go ahead"), the last of the inputs. UI SDK's
  NumberInput already formats currency, reading it back in the locale, when it's left, so
  a schema form's `currency` uses it; what the masks add is formatting as typed, on the phone
  input's formatter: card numbers by brand (names in words, no logos) with the Luhn check,
  MM / YY expiries, codes by brand, IBANs (lengths from Wikipedia's table, read through a
  summary because the page fetch split; twelve countries' example IBANs pass), amounts
  grouped as typed, and patterns. Card numbers and codes are `data-agent-secret`: UI SDK's
  bridge then redacts their refusals too, which the docs say. Found: the shell's `$T` isn't
  split into words in zsh, so a mutation loop ran no tests until the files were written out;
  the web element's own-value guard couldn't be told apart (every mask reads its value back
  as typed), so it was removed rather than kept untested; a web amount set as text read as
  nothing. Tests: 8 rules, 8 React, 6 web, and the schema form's masks; each rule
  mutation-checked. The schema form's `mask` and `currency` are in its docs and tests but
  not in a demo form: the checkout template (roadmap Next) is where they'd show.
- 2026-11-23 — **The payments kit** (the owner: "Go with checkout template next, also maybe
  add a few more kits based on newly created components like a card kit"; the plan in
  `design/checkout-plan.md`: a payments kit and an address kit, then the checkout template
  on both, with a contact kit, a shop kit and an invoice template offered for later).
  `PaymentFields` (methods as radio cards, a card whose code follows its brand, a bank
  account by IBAN with the mandate), `OrderSummary` (lines, steppers, a discount code your
  function applies or refuses with a reason, sums in whole cents) and `PayButton`
  (`data-agent-confirm` with the amount and the method); React and Web Components, its own
  kit page and web page. Found: the payments page's axe failed in Blueprint and Studio on
  the field errors' red (3.4 to 4.2:1): neither skin set `--ui-destructive`, so both took
  Base's, made for Base's surface; each sets its own now (5.1:1 or more, measured on each of
  its surfaces), and the gallery's, the schema form's and the web content page's axe pass in
  every skin. A $19.99 test catches sums that leave whole cents (0.1 × 100 is exact, so the
  first test didn't). Tests: 6 React, 6 web, 17 browser; each rule mutation-checked.
- 2026-11-23 — **The address kit**, the second of the checkout plan's kits. `AddressFields`
  and `<uiset-address-fields>`: the country first, then the fields it uses in its order and
  by its names, its required ones, a region list where it has one (eight countries) and its
  postal code's shape, plus the region a US ZIP code (and seven other countries' codes)
  belongs to. The formats are generated by `scripts/address-data.mjs` from Google's address
  data service (CC BY 4.0), fetched live for all 252 countries: libaddressinput's checked-in
  test copy was out of date for 18 of 22 countries compared (the UK's region, Ireland's
  Eircode, Mexico's required state). An address is one agent component with `fill` by field
  name or label, its fields hidden from agents, so a delivery and a billing address never
  share a field's name (UI SDK's bridge refuses an ambiguous label). The phone stays out of
  the address, beside it in a checkout: a phone in an agent's fill would need the phone rules
  loaded first. Found on the web: an object option (`value`) on a UI SDK element is a plain
  property, not live, and setting any option during a draw draws the element again (a loop),
  so the element keeps its own `value` accessor and passes `fields` as a function. **Found
  while testing it, and fixed everywhere:** a field that checks itself as focus leaves
  (masks, phone, schema form, address) showed its problem at once, pushing the button under
  it down mid-press, so the click on Save, Pay or Next never came; `shell/after-press.ts`
  holds the problem until the press is over (Chrome tests for Save, Pay and the web Save;
  each fails with the old timing). Tests: 6 React, 5 web, 16 browser; 12 rules mutation-checked.
  Also found: the schema form's registry item lacked `input-mask`, which its `mask` field
  imports since f7f9312; `registry-closure.test.ts` catches it, and wasn't run with that
  commit. It's now in the affected tests for any change to `scripts/registry.mjs`.

- 2026-11-23 — **Hotfix: switching the package manager crashed the home page** on
  uiset.dev, from the site's new layout (0033e4b, 2026-11-19) until today: four days. (The
  Library tabs have the same cards but no switch, so they never crashed.) `useInstallText`
  called the hook `useManager()` inside `managers.find()`, so each library card's copy
  button called it once per manager it checked (1 for pnpm, 4 for bun); a switch changed
  the count and React threw (error #310), and with no error boundary the page went blank.
  The owner found it. Why nothing caught it: no lint knew React's rules of hooks (the repo
  had no ESLint, only its own rules), the one test that switched managers had no library
  card beside it, the full suite loads the home page but never clicked those tabs, and the
  layout was checked by screenshots and axe, not by using each control. Fixed: the hook is
  called once; `react/hooks-at-top-level` flags a hook in a callback or behind a condition
  (it flags the old line); a unit test switches all four managers beside a card and a
  Chrome test does it on the home page (both fail on the old code); each page draws inside
  an error boundary, so a crash shows a message, not a blank site. Shipped alone on top of
  0.6.1's site; 0.7.0 stays unpushed until Wednesday.
- 2026-11-23 — **Two guards after the hotfix** (the owner: "Yes, add both"). React's rules
  of hooks now run in `pnpm lint`, so on every commit: a hook in a callback, a condition, a
  loop or after an early return fails it. React's own plugin (`eslint-plugin-react-hooks`)
  can't run here: it needs typescript-eslint, which refuses TypeScript 7 outright
  (typescript-eslint#10940), and pnpm gives it the repo's TypeScript 7 as a peer whatever an
  override says. So it's oxlint's port of the same rule (oxlint 1.92.0, no TypeScript needed,
  603 files in 18 ms), run over staged content with `--staged`; it flags the hotfix's line in
  both modes. Switch to React's plugin when typescript-eslint supports TypeScript 7. And a
  control sweep (`tests/e2e/controls.spec.ts`): every page of the site, every tab, radio,
  switch and pressed toggle through each option, failing on any page error.
- 2026-11-23 — **The checkout template**, the last of the checkout plan
  (`design/checkout-plan.md`). `CheckoutTemplate` and `web/templates/checkout.html`: contact
  (email, an optional phone), the delivery address (the address kit), delivery options as
  radio cards, payment (the payments kit) with "billing address is the same as delivery", a
  second address when unticked, and the order beside it (under it on a phone) with Pay
  inside. Pay checks every part and focuses the first problem on the page, after each part
  has focused its own; a placed order replaces the page with its confirmation, focus on its
  heading. The sample charge declines the test card ending 0002, as a provider's test mode
  does. On the web, `<uiset-order-summary>` now keeps what a page puts inside it below its
  totals (it was wiped by the first draw, which an attribute's callback runs before
  connectedCallback), keeps its own 14px text (on a 16px web page its lines read larger than
  React's), and disables Apply until there's a code, as React's does. Also found: the web agent-readiness spec didn't list the payments and
  address pages, which didn't publish `window.agent`; both do now and score 100. Tests: 3
  React, 3 web (a wrong email alone stops the order), 12 axe, the sweep on the page; 10
  rules mutation-checked.
- 2026-11-23 — **The invoice template** (the owner: "Invoice template", then "finish the
  invoice work properly end to end"). `InvoiceTemplate` and `web/templates/invoice.html`
  from one `Invoice` (`templates/invoice-model.ts` holds its sums and status, the sample its
  data): both parties' addresses as their countries write them, issued and due dates with
  a status as of `now`, the lines in UISet's table (stacked on a phone), VAT on the lines
  after any discount in whole cents, bank transfer details with the IBAN and reference to
  copy, and notes; Print, and a print style without the buttons. For it, the address kit's
  generated table keeps each country's whole format (its own text between parts: "CH-",
  "〒", the comma in "Portland, OR 97204"), its form rows now read from it, and
  `addressLines` writes an address out: a part that's missing takes the text that joined it.
  The sample bank account is invented (bank code SAMP, valid check digits). Found on the
  way: UISet's table sets tabular figures on all its text, and in Base's Inter that widens
  a hyphen ("Pour - over"); the invoice keeps them on its figures only, and the table itself
  is left for its own fix. Also, emptying an address's country asked the combobox for no
  value and the handler ignored it (UI SDK warned, and the web field showed no country):
  both now refuse it and show the country again. Tests: 5 React, 2 web, address lines in
  four countries' formats; 10 rules mutation-checked.

- 2026-11-24 — The IDE editor wore a form field's look in two skins: in Studio its syntax
  colors were gone (plain text in a dark box, the field's fill over the highlighted code) and
  in Blueprint a field's underline ran across it. Found by the IDE test ("in every skin the
  editor's text is drawn by its colors"). bae57b7 kept a field's own ring off inside a field
  box with `:is(…):not([data-field-box] *)`, and a `:not()` inside `:is()` counts toward
  specificity, so base.css's field rule outweighed the IDE's own "not a field" rule. The 16
  such selectors in base.css and the Blueprint, Studio, Phosphor and Ink skins now wrap the
  exclusion in `:where()`, which counts for nothing, so each weighs what it did before 0.7.0.
  First fixed on the season branch, brought back to main on its own when Season was paused.

- 2026-11-24 — The first issue from someone using UISet,
  [superzero11/uiset#1](https://github.com/superzero11/uiset/issues/1) (smalibary, on
  `@uiset/web` 0.6.1): `theme` only changes Base. That's by design today, but the docs said
  otherwise: each component page said every skin came "in light and dark", so did
  @uiset/web's README, the web-components docs presented `theme` as general, and the skill
  and the Vue and Svelte docs named only some of the one-scheme skins. Every page that
  documents `theme` now says Blueprint, Studio and Phosphor are dark and Ink is light, each
  skin's design notes say its scheme, and the root's types say it too. New lint rule
  `content/skin-schemes` reads each skin's `color-scheme` and checks the docs against it
  (mutation-checked; it finds all eight at the commit before). The owner's call: light and
  dark in every skin goes on the roadmap with the new skins, as Next #9: light Blueprint and
  Studio first, then a dark Ink and a light Phosphor; Print, Cockpit and Paper have both
  from the start.

- 2026-11-24 — **UI SDK 0.1.0-beta.16 joins 0.7.0.** The owner's call: move now; the full
  suite waits until enough of the roadmap is built, and runs on beta.16 before 0.7.0 ships.
  beta.15 never reached npm; beta.15 and beta.16 are fixes only, and no UISet workaround
  depended on them. Checked on beta.16: typecheck, lint, and the unit suite at 2 workers, 905
  of 910 (the 5 that failed pass on their own: 4 timed out under memory pressure on cold
  loads of web/content.html, and 1 found the same message in both live regions, below). In
  the browser: dialog, menu, select, toast, one-time code (a pasted Arabic-Indic code goes
  in), the mobile kit's sheet, checkout and the web content page, and the dialog in all five
  skins. Not run: e2e, WebKit, Firefox and the builds; the control sweep was stopped by the
  memory guard before its browser started (pressure at warn, swap near full). Found on the
  way, the same on beta.14: a schema form's phone field that fails its check on submit is
  announced twice, urgently by the form and politely by the phone input, and focus goes to
  its country button rather than the number. Known in beta.16: vercel-labs/ui#1072 (a
  submenu kept open by its owner blocks Escape); UISet doesn't keep one open.

- 2026-11-24 — **A schema form says each problem once.** Found by the beta.16 unit run: a
  failed submit put the same words in both live regions. UI SDK's Field reads out an error
  part as it appears (an internal step, `field.internal.announce`, with no option), and the
  form also announced the first problem, urgently, while focus moving to the field read it
  through `aria-describedby`: two or three times. A problem under `form` was said by its
  `role="alert"` and announced too. Measured before changing: the standalone tag, phone,
  masked and discount-code inputs also announce what their Field says, but both are polite
  and UI SDK's announcer keeps the last, so it lands once; left as they are. The form now
  says only what nothing else does: the problem when focus is already on its field
  (`focusProblem`), the same whole-form problem again, or one sent back for no field. The
  form's count ("2 problems: …") went with it; UI SDK's own forms don't give one either.
  `controlIn` takes a field's text box first, skipping anything hidden or untabbable (UI
  SDK's hidden form textarea, a closed popup's search box), so focus lands on a phone's
  number. On the way: leaving a field cleared a problem a fuller check had found (the
  server's, a phone number's country), since leaving runs only the quick check; leaving now
  only adds one. Going back a step passed the press or submit under `imperative`, which UI
  SDK refuses in development. In Web Components the phone element draws its parts a promise
  after it's put back, so the form focused the old number, which went; the new one takes
  the focus over. Next still checks only a phone number's shape (its country waits for the
  send), so a too-short number passes Next; noted for the owner, not changed. 9 tests, each
  mutation-checked; React and Web Components checked by eye in all five skins.
- 2026-11-24 — **Next checks a phone number's country.** The owner's call, after the entry
  above: Next and an agent's `goTo` ran only the quick shape check, so a number too short for
  its country passed every step and the send brought the person back. The country check
  lives in `checkField` now and runs whenever the phone rules are given; Next, `goTo` and the
  submit give them. The rules stay a lazy chunk (libphonenumber-js) and load as a form with a
  phone field starts. Considered: always async `next` and `goTo` (UI SDK's bridge reports a
  promise as "pending", so an agent wouldn't hear the problem), and checking the country
  only when the rules happen to be in (Next would pass or stop by timing). Chosen: a promise
  only while the rules are on their way, and the answer at once after; a second Next pressed
  during the wait is the same press. Forms without a phone field are unchanged, and the
  field is new in 0.7.0, so nothing released changes. Leaving the field and typing in it
  stay with the shape check (the phone field checks its own country as it's left).
  8 tests, each mutation-checked.
- 2026-11-24 — **A push put docs ahead of npm; pushes now check first.** After the owner
  checked the dev server and said push, 17 commits went to main, and the deploy put the
  beta.16 install lines live while npm's `@uiset/web` was 0.6.1, which takes beta.14 only:
  the Web Components docs' `npm install` failed with ERESOLVE. The agent knew the package
  had to be published with the pin and didn't connect that a push deploys the docs first;
  it found out after the push. The owner let the deploy stand and called it a grave mistake.
  Now `pnpm lint --push` (rule `release/docs-ahead-of-npm`) reads npm's latest `@uiset/web`
  and refuses while its peers differ from package.json's UI SDK pin. It runs from
  `.githooks/pre-push` and from the agent's push guard, which also refuses `--no-verify`.
  It refuses today, so the next push waits for `@uiset/web` 0.7.0 on npm. Not a file lint
  rule: it needs npm's live state.
- 2026-11-24 — **Solid 2.0 comes before the 0.7.0 release, as `@uiset/solid`.** The owner's
  call: Solid support is very important and must be done and checked properly, and the
  release follows it. UI SDK's `@ui-sdk/solid` (beta.16) has React's 69 entries, all 55
  components and agents included, on Solid 2 (`solid-js` and `@solidjs/web` 2.0.3). The shadcn
  CLI copies only React files, so the registry can't carry Solid; the owner chose an npm
  package beside `@uiset/web`, same version and release, its source served under the `solid`
  condition for SolidStart's server rendering. The shared TypeScript (about 15,700 lines) and
  CSS stay shared; each item gets a Solid view ported from React's, a demo page and tests.
  Order and checks: `design/solid-plan.md`.
- 2026-11-24 — **Solid, phase 0: the foundation.** `solid-js`, `@solidjs/web` 2.0.3 and
  `@ui-sdk/solid` beta.16, pinned. `solid/` is its own Vite app (`pnpm solid:dev`, 5650);
  `solid/src` holds what `@uiset/solid` will ship, `solid/demo` the pages. The root reads its
  props through getters and `omit`, so it follows them (a test sets each signal and
  flushes). Vitest has three projects: React's, Solid's (jsdom, through UI SDK's Solid agent
  bridge; `createBridge` takes the framework's createAgent and settle) and `solid-ssr`
  (Node, `renderToString`). `/ssr/<page>` on the Solid server renders on the server and
  hydrates in the browser; Playwright's `solid` project checks it with no errors or
  warnings, and axe in every skin and scheme. Seen on the server: Solid writes an empty
  attribute bare (`data-uiset`), and the root's `div` has no hydration key of its own
  while UI SDK's parts do; hydration still claims it. Lint `content/solid-parity` holds
  every React view to a Solid one or a name in `solid/to-port.json` (127 today), and a
  dated release refuses a list with anything on it. The push check also wants
  `@uiset/solid` on npm once the docs say to install it. Solid 2 is not Solid 1: its
  cheatsheet (`node_modules/solid-js/CHEATSHEET.md`) is the reference.
- 2026-11-24 — **Solid, phase 1: every component.** 70 items in `solid/src`: 35 that only
  re-export UI SDK (each name checked against `@ui-sdk/solid`'s entries first; all there)
  and 35 with UISet's own parts or defaults, ported from React with Solid 2's rules: props
  read where they're used (`omit`, getters), a JSX prop read once (`<Show>` hands it on, as
  each read builds it anew), effects split into compute and apply, `class` arrays, a part's
  `render` as a function, and a bound handler called as given (`shell/events.ts`). Tests
  carry React's assertions (59 in Solid, with signals for React's re-renders), plus new ones
  for what Solid does itself: the textarea count's and password rules' announcements, a
  segmented control's state function, a slider's own parts; 33 mutations, all caught but
  one the count's two guards cover twice. The 68 React docs examples in Solid make
  `solid/components.html` (axe in every skin and scheme, every control pressed, no console
  error or warning, every component named for agents), and each docs page has a Solid tab
  with its source. Found on the way: a script lowercasing attributes turned a password
  input's `autoComplete` option into a plain attribute, and the typechecker caught it; and
  phase 0 never added `/docs/solid` to the site's navigation, so the guide was only in the
  repo. 57 React views left.
- 2026-11-24 — **Solid, phase 2a: charts and motion.** The chart frame draws the shared
  geometry (chart/plots) as Solid elements through `Dynamic`, redrawn on each change as the
  Web Components build redraws it; its data points are keyed by their key, so an option
  keeps its element and focus as the drawing changes under it (a test moves focus across a
  redraw). React's 21 chart tests pass in Solid, with signals for its re-renders. The
  crossfade first moved its live children into the leaving pane, which emptied the new one:
  in Solid the old and new content are the same DOM. Each value now builds its content in
  a keyed branch, so the old branch stops updating and leaves showing the old plan. A check
  that every React docs example whose items are all in Solid has a Solid twin found the
  charts example missing; it's in. The browser sweep then failed the crossfade on Solid's
  own warnings: its swap effect cleared `leaving` while reading it (a swap with nothing to
  animate ends at once), and an effect relayed the value change into `leaving`, a frame
  late. Now the new value's branch sets `leaving` as it's built (`ownedWrite`) and runs the
  swap once settled. Solid's unit tests now fail on any console warning or error, as the
  browser sweep does; that found the chart table reading a `<For>` index where Solid doesn't
  track it. 17 mutations, all caught.
- 2026-11-24 — **Solid, phase 2b: the inputs.** Tag, phone and masked inputs and inline edit.
  A field that formats as it's typed writes its text and caret in the input handler, and
  what it shows is derived, not relayed: what was typed while it's still the reported value,
  else the value read anew. React's 47 tests pass in Solid, plus new ones: typed text kept
  ("12,"), refused text never shown, the input not rebuilt as a problem comes and goes. A
  mutation that passed found a real bug: the phone input seeded its own country from
  `value` in Solid's derived form, so in a controlled field a chosen country snapped back to
  the default while a partial number was typed; it now seeds from the defaults (a test
  holds it). The tag edit's Backspace guard was caught only when its test ran first (the
  combobox's state from earlier tests decides), so the test checks the cancel itself. 19
  mutations, all caught.
- 2026-11-24 — **Solid, phase 2c: the schema form and upload.** The same `defineForm`
  definition and primitive as React's; each field's control picked with `Switch`/`Match`,
  the phone field lazy behind `Loading`. The root's state goes to the body untouched and is
  read where it shows, so the body isn't rebuilt as fields change (a mutation that reads it
  up front loses the typing field). Its focus effects read in their compute step; clearing
  the focus marker waits for the next task, so the effect doesn't rerun off its own write.
  UI SDK's Solid field links a label to its control once the form has settled, so the tests
  settle after each render. React's 21 form tests, its bridge test and the upload's 5 pass;
  focus following each step, checked in React's browser spec, is now a Solid unit test too
  and a Solid browser test. 10 mutations, all caught.
- 2026-11-24 — **Solid, phase 2d: the table, code block and sortable list and tree.** Phase
  2's last batch. The table's stacking context holds a getter, so a table that starts or stops
  stacking tells every part. The code block keeps colors with the code they're for, so new
  code shows plain until its own colors come, never in the old code's; the package command
  reads the shared choice through `@ui-sdk/solid/preferences`. Two finds on the way:
  - **A controlled sortable tree hung in Solid**, filling memory. UI SDK core syncs Solid's
    options on reads, and the tree's `sync` built new rows on each call, so each read changed
    the state and woke its readers again. The shared primitive now keeps one shape per items
    array; React and Web Components behave as before.
  - **Server rendering was checked only for the root**, though the plan asks it of every item.
    Now each of the 85 Solid examples renders with `renderToString`, and `/ssr/components`
    hydrates them all (a browser test). It found the schema form's phone field: Solid's
    server-side `lazy()` throws without an asset manifest, which SolidStart has and a plain
    server render doesn't. The phone input now loads after mount, so server and hydration
    both draw the plain field.

  React's assertions ported (12 and 14 tests) with Solid's own besides; 46 mutations, all
  caught.
- 2026-11-24 — **Solid's browser checks for phase 2, and what they found.** Chrome ran the
  Solid specs: axe in every look, every control pressed, and the server-rendered components
  page hydrating. Three finds, all fixed with a test that fails without the fix:
  - **The avatar group** built every avatar and showed `max` of them. On the server the rest
    still took hydration keys, so the page hydrated with key misses. The rest now wait in a
    hidden element: server and client build the same nodes, and no one sees or hears them.
  - **The upload's picture** was given a `blob:` address on the server, which a browser can't
    open. It's made once on the page; until then, server and hydration both show the icon.
  - **A step that opens on radios** got focus on the first text box after them, in React and
    Web Components too: this morning's "a field's text box first" was applied to the whole
    step instead of its first field. `firstControl` now picks the step's first field, then
    its control (`labels.ts`, shared). Unit tests in all three and React's, web's and
    Solid's browser specs pass.
- 2026-11-24 — **Solid, phase 3: the chat kit.** All six of React's chat files in Solid,
  with React's 25 unit tests, its 7 kit bridge tests and 5 agent-parts tests, and a Solid
  chat page mirroring the web one (axe in six looks, the thread following at its end, Jump to
  latest, Stop, the chat list, an answer streaming past an open tool call and Wrap, the
  composer's menu, focus rings, 35 controls pressed, and the page server-rendered and
  hydrated). Answers parse with the same remark pipeline as React's and the web build's, into
  JSX by position, so streaming updates in place as React's reconciler does: a code block
  keeps its Wrap and focus. The web build's link and image checks moved to
  `registry/uiset/ui/chat/urls.ts`, so both use one copy, and its same-origin check runs on
  a server. Found on the way:
  - **Two answers with footnotes shared ids** (`footnote-label`); Solid's are unique to each
    answer. React's and the web build's still share them.
  - **A rename finished with Enter left focus nowhere** in React; Solid's gives it back to
    the chat, as the web element does.
  - **UI SDK issue 37**: a controlled `ToggleGroup` tears in Solid; the feedback toggles go
    through the group's controller instead.
  - **Footnote attributes came out as `data--footnote-ref`** in the web build, a doubled
    dash from the name converter. It's shared now (`registry/uiset/ui/chat/hast.ts`) and
    writes `data-footnote-ref`, for both.

  41 mutations, then 5 on the gaps they showed and 3 against the browser spec: all caught but
  one, which showed a focus call doing nothing (UI SDK's menu already hands focus to the
  rename field), now removed.
- 2026-11-24 — **Solid, phase 3: rich text.** The editor's wrapper in Solid; the editing is
  the shared view and model. React's 31 browser tests moved into one body
  (`tests/e2e/rich-text-tests.ts`) that runs on React's kit page and on Solid's page, and
  both pass it, axe in ten looks included. Solid's own: 11 unit tests (agents, a document set
  from outside, read-only and disabled, form values, the count, the read-only view made
  safe), the page server-rendered and hydrated, and 19 controls pressed.
  - **The toolbar's toggles warned in React too.** Bold, the lists and Link are pressed by
    the text's state, so a press that left the text as it was (a list the line can't become,
    Link opening its popover) logged UI SDK's "asked for `pressed`" warning. React's site
    sweep fails on errors, not warnings, so it went unseen. Both now refuse the toggle's own
    change and let the editor's state show, as the web element always did.
  - **Rich text never imported shell.css**, in React either, though it draws UISet's icons
    and hides "Block type" with its class. The site loads it through other parts; Solid's
    own page showed broken toolbar icons and the label, as a React app installing only rich
    text would. Both import it now, and lint rule `css/shell-styles-imported` catches a file
    that uses shell.css's icons or hidden text without importing it.

  16 unit mutations, all caught once two tests were added (a hand-built unsafe document; a
  caret move that isn't a change). 4 against the browser spec: 2 caught; the other 2 remove
  React's guards for keeping the text's selection while the toolbar or link popover has
  focus, which the view already keeps in Chrome. They stay, as in React.
- 2026-11-24 — **Solid, phase 3: the data grid.** The grid's state, virtualized rows, column
  menu and toolbar parts in Solid, over the shared primitive, view and columns. React's 22
  browser tests (23 with the new one) moved into one body (`tests/e2e/data-grid-tests.ts`) that runs on React's kit
  page and Solid's; both pass. React's DataGrid unit tests ported, with Solid's own besides
  (state the page holds, a saved layout, the toolbar, editors, moving and resizing columns):
  14. The page renders on the server and hydrates, and 35 controls are pressed.
  - **Solid's ScrollBox rebuilt everything inside it** whenever its viewport props changed:
    it read the viewport's ref while building, so the build followed every viewport prop. The
    grid's sticky width changes with column widths, so a resize threw away the grid and the
    header's focus, and the second Alt+Right went nowhere. The ref is read once now; it
    touched every Solid page, and all their specs pass.
  - Solid keys header cells by column, so a moved column's cell keeps its focus through the
    move; the grid is still told, so its arrows go on from the new place (a test presses one).
  - **Solid's grid drew 9 rows into a 30rem grid** until the first scroll, seen in its
    screenshots: the rows listened to the virtualizer after the scroller was measured. They
    start from the measurement now, and a shared test makes React and Solid fill the grid
    from the first paint (it fails without the fix).

  22 unit mutations, all caught once three tests were sharpened (React's Shift-click test had
  the same blind spot: its range gave what a single click gives). The virtualizer's
  `refresh()` after the rows change is the documented call, and stays though no test sees it
  go.
- 2026-11-24 — **Solid, phase 3: the board.** The board, its toolbar, add form and card
  dialog in Solid, over the shared primitive. React's 12 browser tests moved into one body
  (`tests/e2e/board-tests.ts`) that runs on React's gallery and Solid's board page; both
  pass. React's board unit tests ported, with Solid's own besides (the add form, the dialog
  saving, moving, refusing a full column and deleting, a filter set later, an uncontrolled
  board's filter state): 22, and 2 through the agent bridge. The page renders on the server
  and hydrates, a search and a person filter say nothing on the console, and every control on
  the page and in the card dialog is pressed.
  - **A delete confirmation nested a form**, in React's board and scheduler and on the theme
    generator's preview: the "Delete" alert sat inside the form, and UI SDK's popups render
    in place, so UI SDK warned in development. Each renders beside its form now, through
    `container`. Lint rule `jsx/no-dialog-in-form` found the other two and catches the next.
  - **Solid's card dialog sent focus to the wrong card** after a move: the dialog closed in
    the same flush that drew the card in its new column, before the card was bound, so focus
    fell to its old neighbor. The board draws first now (a shared browser test failed on it).
  - **A filter tore Solid's cards** (`EFFECT_RELAY_TEAR`): a card took "hidden" as a prop in
    one flush and lost the tab stop in the next, when UI SDK's Solid parts applied the board's
    options. The board primitive now keeps the hidden cards in its state, so a card hides and
    hands off the tab stop in one update. React and Web Components still pass `filtered`,
    with the same value. Found by the browser log; a Solid browser test now fails on it.

  23 unit mutations, 20 caught (one once the dialog test checked labels). `direct` on the
  card's `hidden` survived and was dropped: the hidden list in state is what hides a card,
  and two mutations catch that. The `selects` entry survives; it only narrows which cards
  hear a filter. Remembering a deleted card as the focus target survives in jsdom and in
  Chrome, since the card has no element when the dialog closes; it stays, as in React.
- 2026-11-24 — **React's two chat gaps, found porting chat to Solid, fixed.**
  - **Footnotes:** React's answers all named their footnotes `user-content-fn-1` and their
    heading `footnote-label`, so with two answers a footnote link jumped to the first. Looking
    closer: React's link component kept only `href`, so the reference lost its id (the "↩"
    went nowhere) and "↩" lost its name; and the heading's `sr-only` showed, since UISet
    doesn't load Tailwind. Web Components prefixed by message number, so two chats on a page,
    or two text parts in one message, still shared ids, and the heading's id was shared. One
    rule now, `messageId` in `chat/hast.ts`, for all three; React applies it with a rehype
    plugin, which also swaps `sr-only` for `chat-visually-hidden`.
  - **Rename:** React lost focus after Enter or Escape; it returns to the chat now, as in
    Solid, and a rename finishes once even when a blur comes in the same update.

  10 unit mutations, all caught once the rename test also clicked away from the field and sent
  Enter and a blur together. Chrome checked by hand on the kit page: one rename, focus back.
- 2026-11-24 — **Solid, phase 3: the scheduler.** The week, day and timeline, the month,
  the toolbar and the event dialog in Solid, over the shared primitive. React's 11 browser
  tests moved into one body (`tests/e2e/scheduler-tests.ts`) that runs on React's gallery and
  Solid's scheduler page, which shows the Team calendar and Room bookings as the gallery does.
  React's scheduler unit tests ported, with Solid's own besides (the now line, the dialog's
  checks and focus, deleting, the month, the toolbar, event order and placement): 16, and 4
  through the agent bridge. The page renders on the server and hydrates, paging, layouts and
  moves say nothing on the console, and 29 controls are pressed, the event dialog's included.
  - Solid's event dialog flushes the schedule's redraw before it closes, as the board's does,
    so focus follows an event saved onto another day.
  - The kit page starts a phone on one day, as React's does, so the shared swipe test switches
    to Week first; on React's gallery that's the week it already shows.
  - **The test bridge's `run` took the first entry by a name.** After a failed submit a field
    is listed by its label beside its input: React's after the input, Solid's before it, so
    Solid's step landed on the field, which takes no `setValue`. The helper now does what UI
    SDK's agent does with a name: when exactly one of the matches takes the action, that one.
    All 60 bridge test files pass with it.

  22 unit mutations, all caught once four tests were sharpened: deleting the middle of three
  events (the neighbor had been the first event too), the month's per-day limit, events'
  placement, and their time order, which is their Tab order. React's contrast test, six
  gallery loads, was stopped by the memory guard each try; its body is unchanged but for how
  it opens the page, and it passes on Solid's.
- 2026-11-25 — **Solid, phase 3: the canvas.** The nodes, wires, minimap, toolbar, inspector
  and history in Solid, over the shared primitive and geometry. React's 25 browser tests
  moved into one body (`tests/e2e/canvas-tests.ts`) that runs on React's gallery and kit page
  and on Solid's canvas page. React's canvas unit tests ported, with Solid's own besides (the
  view's parts, an uncontrolled canvas, opening, the minimap, the toolbar, the inspector):
  19, and 3 through the agent bridge. The page renders on the server and hydrates, moving,
  wiring, zooming and the inspector say nothing on the console, and 16 controls are pressed.
  - The history is `createCanvasHistory`, with getters for what changes. Solid applies a
    write at the next flush, so its tests flush between steps; the app reads it in JSX.
  - An added node is drawn before `addNode` returns, by a flush, as React's `flushSync` does.
  - The disconnect marks render whole as SVG through `render`, so their `<title>` is SVG's.
  - Solid's demo pages stop at 64rem, which left the canvas 694px: too narrow to show the
    workflow whole at 60%, so it opened at 80% and the shared desktop test failed. The canvas
    page is 72rem wide, and its canvas, 822px, opens at 69% like React's kit page.
  - **The minimap's colors didn't match their nodes**, on every page: a mix with the text
    color in oklch turned each hue toward the text's (Draft answer's teal, 162, came out 121
    on the site and 188 on Solid's page). They mix in oklab now; lint rule
    `css/series-mix-keeps-hue` catches the next one.

  25 unit mutations, 24 caught once two tests were added (opening a node, the plural Remove
  label); the one left follows positions untracked, which reruns with the nodes anyway. React's
  selected-node contrast test, six gallery loads, was stopped by the memory guard each try; its
  body is unchanged but for how it opens the page, and it passes on Solid's.
- 2026-11-25 — **Solid, phase 3: the IDE, with its app template.** The file tree, editor
  tabs, code editor, command palette, problems and status bar in Solid, on UI SDK's Tree,
  Tabs, Command and Dialog, with the editing and file-drag logic shared. The kit's page and
  every one of its browser tests are the IDE app template, so it came to Solid now rather
  than with the other templates: `solid/src/templates/ide-app.tsx`, on the same sample project
  and linter. React's 22 browser tests moved into one body (`tests/e2e/ide-tests.ts`) that runs
  on React's template and Solid's IDE page; both pass. Solid's own unit tests: 9, and 1
  through the agent bridge. The page renders on the server and hydrates, typing, the palette,
  problems and closing tabs say nothing on the console, and 23 controls are pressed.
  - **A tab redrew twice when a file opened** (`EFFECT_RELAY_TEAR`): each tab took a fresh
    `{ path, dirty }` and redrew, then redrew again when Tabs applied its new value. Each tab
    reads memos now, so an unchanged tab doesn't redraw.
  - The file tree's reveal first wrote its own input from its effect, which re-ran it and
    cancelled the frame that focuses a new or renamed item (the shared test failed on it). It
    keeps the path in a plain variable now.
  - The server runs cleanups too: a `cancelAnimationFrame` in one broke `/ssr/ide`, found by
    its hydration test.
  - jsdom names a palette option "Go to line12": it drops the space that ends the first
    highlighted part, which a browser keeps; the unit test matches either.

  28 unit mutations, 27 caught; the last, a dialog handing focus straight to the new item,
  turned out not to be needed once the reveal was fixed, and was taken out.
- 2026-11-25 — **Solid, phase 3: the mobile kit.** The swipe list, wheel picker, time wheel,
  sheet, action sheet, tab bar, app bar and pull to refresh in Solid, over the shared swipe
  primitive (`mobile/swipe-list.ts`) and wheel helper, on UI SDK's Listbox, Drawer, Menu and
  Button. React's 12 browser tests moved into one body (`tests/e2e/mobile-tests.ts`) that runs
  on React's gallery and kit page and on Solid's mobile page; both pass. React's unit tests
  ported, with one more each in React and Solid: 6, and 4 through the agent bridge. The page
  renders on the server and hydrates; swipes, the action sheet, an alarm and the help sheet
  say nothing on the console; and 68 controls are pressed.
  - **The page stopped on load** (`PRIMITIVE_IN_FORBIDDEN_SCOPE`, then `REACTIVITY_HALTED`): a
    row's Actions menu read its name in `onSettled`, and reading a prop there can create a
    memo, which Solid 2 forbids. The name comes from an effect now, which also renames the
    menu when the row's content changes, as React's does on every render.
  - **The app bar changed height between screens, in React too.** Solid's page has no
    box-sizing reset, and its phone looked off beside React's: the badge 26px wide, not 18.
    Measuring every part with and without a reset found four kit rules that leaned on one,
    and that the reset itself broke the app bar: its `min-block-size: 3rem` took in the
    status bar's 28px inset, so on React's kit page the bar was 73px on Inbox and 53px on
    Settings. The bar's minimum now adds the inset and border, and the frame, badge and
    spinner set `border-box`; all three pages measure the same (77, 18, 16). A page's reset
    outside any layer beats the kit's layered rules, so the fix works under `border-box`
    rather than declaring `content-box`.
  - The new tests met two of UI SDK's, the same on React's page: a press on the page while a
    sheet closes is lost (issue 34: a closing modal swallows clicks; about 150 ms with
    reduced motion, 450 ms without, so a quick person can meet it too; corrected the same
    day, first put down to the scroll lock), and with reduced motion a press on a wheel in a
    sheet's first ~50 ms closes the sheet (issue 20, closed as expected: only a script is
    that quick). The tests wait for the sheet.

  28 mutations, 26 caught once two tests were added, in React and Solid (a row's keys help;
  the action sheet's Delete all asking the person). Of the two left, one changes nothing (a
  swipe already refuses a side with no actions, so `disabled` adds nothing) and one is
  `keepWheelOnValue`, a WebKit fix whose shared test runs only in WebKit.
- 2026-11-25 — **Solid: a part's children are built once.** Porting the terminal found that
  its output was built again, whole, the moment New output below appeared, so the view
  jumped back to the end and the button never stayed (UI SDK issue 38: a part's children
  given as a function are rebuilt when a `Show` or `For` at their top changes). The mobile
  kit's rows were rebuilt on every change to the list (archiving one rebuilt them all), and
  the canvas whole when its controls or minimap came or went. Those three and the data grid
  now pass their children through a getter, which UI SDK reads once inside the part;
  building them before the part lost its context, and the rows' and nodes' own parts failed.
  Lint rule `solid/part-children-once` flags a children function that doesn't read the
  part's state. Two unit tests, a row kept when another goes and a node kept when the
  minimap comes, fail on the old code. Solid's mobile (15), canvas (27) and data grid (25)
  browser tests pass.
- 2026-11-25 — **Solid, phase 3: the terminal.** The terminal in Solid over the shared screen
  and session (`terminal/ansi.ts`, `terminal/session.ts`): output with ANSI colors, cursor
  codes and links, history, Tab completion, Ctrl+C and Ctrl+L, streaming commands, the
  controller and agent actions. React's 10 browser tests moved into one body
  (`tests/e2e/terminal-tests.ts`) that runs on React's gallery and on Solid's terminal page.
  Solid passes all 10. React passes 8; its two contrast tests, six gallery loads each, were
  stopped by the memory guard twice (the same as canvas's), and pass on Solid's page. React's
  bridge tests ported (5), with 8 of Solid's own. The page renders on the server and
  hydrates, streaming and the keys say nothing on the console, and the sweep runs every
  command, key and control: 28.
  - Lines are drawn as rows kept while their version holds, keyed by line, with each run in
    place: a progress bar redrawn changes its text, not its nodes, so the log (which reads
    additions) doesn't read it out again. A unit test checks it, and React passes it too.
  - **New output below never showed**: UI SDK issue 38. The terminal's children are a getter
    now, and so are three kits' (the entry before this one).
  - The colors test read the output before the frame that draws it: React's slower page hid
    the race. It waits for the colors now. The New output test scrolled up in the same moment
    as Enter, before the command's line was drawn, and the view followed that line down; it
    waits for the first reply, as a person would.

  23 mutations, all caught once five tests were added: an unchanged line not turned into runs
  again, output written before the terminal is on the page, Ctrl+C over a selection copying,
  Enter while a command runs, and a click on the output reaching the prompt. The last three
  went into React's tests too, which had none, and catch the same mutations there.
- 2026-11-25 — **Solid paused; 0.7.0 first.** The owner paused the Solid port to release 0.7.0
  after a complete test run, and chose to show the Solid work as a preview rather than hide
  it. 0.7.0 ships without `@uiset/solid`: the docs' Solid page, the kit pages' Solid sections,
  the component pages' Solid tab, the README and the core skill say it isn't on npm yet and
  comes in a later release, and the changelog lists it under In progress, not Added. The
  parity rule (`content/solid-parity`) now refuses a dated release with views still to port
  only once `solid/package.json` exists, the release that publishes it. Where the port
  stands, what's left and how each kit was done are in `design/solid-plan.md`; the roadmap's
  Now item says the same.
- 2026-11-28 — **Release 0.7.0, prepared.** The tag, phone and masked inputs (and the schema
  form's `tags`, `phone`, `mask` and `currency`), the payments and address kits, the checkout
  and invoice templates, UI SDK beta.16 and fixes, in React and Web Components; Solid as a
  preview, not published. Dated 2026-11-28, with What's new's three entries. The full run
  (2026-11-25, on code unchanged since): Vitest 1,499 in 3.2 minutes at 2 workers; Chrome
  1,149 (React 579 in 22.9 minutes, web 372, Solid 198, at 2 workers, each project with only
  its own dev server); WebKit 787 passed and 4 skipped (591 at 2 workers in 13.9 minutes, the
  200 big pages at 1); Firefox in Docker 748 passed, 20 skipped, 23 crashed, at 2 workers in
  35 minutes. The run found and fixed the IDE palette's Escape warning, web/content.html's
  ambiguous "Email" for agents, a Solid test without `matchMedia`, and the What's new test's
  old names. The tarball packs 109 files, 386.0 kB, with beta.16 peers; the fresh-app
  install test passed (129 items). The owner's Chrome and the Claude app kept memory at warn,
  so the owner let the guard ride through warn (it still stops at critical pressure, swap
  +1.5 GB, free under 20% or a browser over 3 GB); it stopped WebKit's big pages and a
  Firefox check once each for swap, and both were rerun. The owner publishes.
- 2026-11-28 — **21 Firefox axe scans marked `fixme`, the owner's call.** Playwright's Firefox
  (1.65.1, in Docker) crashes ("Page crashed") while axe scans the address and payments kit
  pages, in all ten looks, and the forms kit's input-mask section, every try, alone at one
  worker too. The VM logged no out-of-memory kill. No single axe rule does it: groups of
  eight pass and some larger sets crash, and the same scan passed once and crashed once.
  Chrome and WebKit pass these scans, and Firefox passes the parts' gallery scans and the
  pages' other tests. The tag and phone input sections crashed at two workers and passed at
  one; they stay in, watched. Open: find the cause after the release (as for the canvas,
  2026-11-15). With the marks, the three specs run 11 passed and 21 skipped in Firefox.
- 2026-11-28 — `@uiset/web` 0.7.0 on npm (the owner published; `latest`, 109 files, 386.0 kB,
  shasum 0aed7da, beta.16 peers). npm took about three minutes to list it ("being
  processed"). The registry and the site ship with the push after the owner's check.
- 2026-11-28 — **Solid resumed after 0.7.0; phase 3: Studio.** The knob, fader, level meter,
  step sequencer and patch bay in Solid, over the shared primitives (`studio/knob.ts`,
  `studio/patch-bay.ts`) and UI SDK's Slider, Meter and ToggleGroup, and the rack on the same
  synth (`src/site/synth.ts`). React's Studio browser tests left `site.spec.ts` for one body
  (`tests/e2e/studio-tests.ts`), run on React's kit page and Solid's Studio page: 24 there plus
  a new one, the page's heading and agent panel staying in `site.spec.ts`; React 29 and Solid
  27 pass. Solid's own unit tests: 8, and the site's agent script played through the bridge.
  The page renders on the server and hydrates, playing and patching say nothing on the
  console, and 42 controls are used.
  - **A cable that didn't follow its jacks went untested, in React too.** The bay measures
    the jacks again when it resizes; without that a cable hangs where its jacks were after
    the rack reflows. The scaled-container test couldn't tell, since the first measure came
    after its scale. "A cable follows its jacks when the rack reflows" passes on both pages
    and fails without the remeasure.
  - The patch bay's root takes a function of its state, the shape issue 38 rebuilds, but
    through `createParts`, which builds it once; a test keeps the jacks' elements across a
    cable.

  20 mutations, 19 caught once three tests were added (the fader showing its value, the
  rack's sixteen steps, the reflow); the last, a top-level `Show` in the patch bay's root,
  changes nothing there (`createParts`).
- 2026-11-28 — **Solid, phase 3: the Agent Console.** The console, its steps, the approval
  cards (a manual popover in the top layer, kept usable under the agent's modal by
  `bindPersistentLayer`), the activity with one Undo and Show, and the snapshot, in Solid,
  over the shared `agent/approvals.ts`, `agent/highlight.ts` and `agent/tools.ts`. The demo is
  React's part for part, with the same stand-in model (`src/site/demo-agent.ts`) changing the
  project settings beside it. React's five bridge tests run on Solid's demo, plus four unit
  tests; the page renders on the server and hydrates, the card answers above the agent's
  dialog, asking, approving, refusing and undoing say nothing on the console, axe passes in
  all ten looks, and 17 controls are pressed.
  - **Five behaviors went untested, in React too**: an undo that can't put a change back
    saying so, Show marking the control, the snapshot keeping to its area (`within`), the
    snapshot following a change, and Stop refusing a request that waits. Each now has a test
    in Solid and React, and each fails when its line is broken, in both.
  - Stop can't be pressed while the agent's delete dialog covers the console; closing the
    dialog with Escape leaves the request waiting, and then Stop refuses it. The test takes
    that path.

  17 mutations, all caught once the five tests were added.
- 2026-11-28 — **Solid, phase 3: Payments.** The payment fields, the order summary and the Pay
  button in Solid, on the shared sums and words (`payments/order.ts`) and card and IBAN masks
  (`input-mask/masks.ts`). React's browser tests left `payments.spec.ts` for one body
  (`tests/e2e/payments-tests.ts`): axe in ten looks with problems showing, the phone width,
  and Pay's press; React 12 and Solid 15 pass, Solid's with hydration, a quiet console and 23
  controls pressed. Solid's unit tests are React's plus three, and its demo runs the web
  page's tests through the bridge, plus an agent filling the card by name (the bridge keeps
  what's typed on a card out of its snapshot: "[redacted]").
  - **Two behaviors went untested, in React too**: the applied code showing where the field
    was, and the security code's check following the card's brand (only an American Express
    code was typed, and the mask keeps four digits for any brand; the brand sets the check).
    Each now has a test in Solid and React that fails when its line is broken, in both.
  - A radio card's label covers the card, so Playwright can't press the radio under it; the
    tests press the card, as a person does.
  - The memory guard stopped the browser run at warn before any browser started (swap 4.9 of
    6 GB); the owner chose "stop only on danger" for it, at one worker.

  27 mutations, all caught once the two tests were added.
- 2026-11-28 — **Solid, phase 3: Address.** `AddressFields` in Solid, on the shared countries'
  formats, checks and fill (`address/address.ts`, `address/formats.ts`) and the part an agent
  sees (`address/address-fields.ts`). Writes land at the next flush in Solid 2, so the part
  keeps what it last reported, as React's keeps a ref: autofill sets every field in one go,
  and a test fills four at once with none lost. React's browser tests left `address.spec.ts`
  for one body (`tests/e2e/address-tests.ts`): React 13 and Solid 16 pass, Solid's with
  hydration, a quiet console and 18 controls used.
  - **A new country kept a Save's problems, in the old country's words**, on React's kit page
    too: "ZIP code should look like 95014." under Japan's postal code, "State is required."
    under its prefecture. Seen in the Solid screenshots. The demos only dropped the changed
    field's problem; a new country now drops them all, as the web element does, and the docs
    say to. A test on each demo fails without it.
  - **Two behaviors went untested, in React too**: the country's flag, and each list button's
    name ("Show the list: State"). Tests in Solid and React fail when either is broken.
  - Japan's prefecture is a typed field in the address data, not a list.

  26 mutations: 25 caught once the two tests were added; the last, a query change that isn't
  typing, only repeats a choice already made.
- 2026-11-29 — **Solid, phase 3 done: the app shell, the last kit.** `AppShell`, `SidebarNav`,
  `SidebarGroup` and `SidebarItem` in Solid, on the same remembered sidebar preference as
  React's; the kit's other parts were already in Solid. React's app shell had no browser
  tests; one body now (`tests/e2e/app-shell-tests.ts`) runs on React's kit page and Solid's
  page: axe in ten looks, collapsed and expanded, the tooltip only while collapsed, the choice
  kept across a reload, and the drawer at a phone's width. React 13 and Solid 16 pass,
  Solid's with hydration, a quiet console and 17 controls pressed.
  - **A JSX prop read twice is built twice.** `<Show when={props.header}>…{props.header}` (and
    the icon and badge in `SidebarItem`) built the header once to test it and again to draw
    it, and the first copy took the server's hydration keys: 20 "Hydration key miss"
    warnings. Show's value (`{(icon) => icon()}`) and a memo for the header build each once;
    the hydration test fails without it. A check of every Solid file found no other JSX prop
    read this way (the other hits are strings). In the plan's lessons.
  - **A narrow shell with no header of its own** must still draw the bar with the menu
    button, or the drawer can't open. Untested in React too; a test in each now.
  - The sidebar link's name and the agent's view match React's: the tooltips are hidden from
    agents, and only the collapse button is listed.

  19 mutations, all caught once the test was added (the double read by the hydration test).
- 2026-11-29 — **Solid, phase 4: the checkout template**, on the payments and address kits,
  with the same sample shop (`checkout-sample.ts`). The templates' browser tests became one body
  (`tests/e2e/templates-tests.ts`): React's spec runs it for all twelve (the same 87 tests), and
  Solid's for those ported, with hydration, a quiet console and every control pressed (32 on
  the checkout). One Solid page draws any template (`solid/<id>.html`, `solid/demo/templates.tsx`).
  - **Payment and address fields moved focus while a person typed a fix, in React too.**
    After a submit showed problems, the first key in a field dropped its problem, the fields
    got a new errors object, and their "focus the first problem" ran again: typing a card
    number went on in Expiry after one digit. Focus now moves only for new problems
    (`shell/problems.ts`, `onlyFixes`), in React and Solid; a test on the checkout fails
    without each of the four fixes. Found by the checkout's mutation check, whose new test
    typed after Pay. The web elements' `check()` was never affected.
  - **The checkout kept Pay's address problems when the country changed**, the address
    demo's slip again, in React too; fixed in both, with a test.
  - Solid runs a parent's effect before its children's: the checkout's "focus the first
    problem on the page" waits a microtask, so the parts' own focus doesn't win.

  17 mutations, all caught once one test was added (three fixes each dropping only their own
  problem).
- 2026-11-29 — **Solid, phase 4: the invoice template**, on the same model and sample
  (`invoice-model.ts`, `invoice-sample.ts`). React's bridge tests run on it, plus four: Pay by
  card only for an open invoice with somewhere to pay, the status counted from the `now` it's
  given, a discount and notes. Two of them weren't tested in React either; they are now.
  15 mutations, all caught.
  - **A stacked table labelled cells after a wide one with the wrong column**, in React and
    the web element too: on a phone the invoice's footer read "Quantity €737.00" beside
    Subtotal, since labels went by a cell's position and "Subtotal" spans three columns. Seen
    in the Solid screenshots. Columns count by `colspan` now, and a cell spanning several is a
    heading itself, with no label. A test in React, Solid and the web fails without each fix.
    `@uiset/web` needs a release for it.
- 2026-11-29 — **Solid, phase 4: the pricing template.** React's test runs on it, plus two:
  what's free, custom and recommended with the yearly saving, and the comparison's "Included"
  and "Not included" in words with a question opened by its words. 15 mutations, all caught
  once the lede was checked (in React's test too). Solid's per-template tests live in
  `tests/unit/solid-templates.bridge.test.tsx`, as React's do.
- 2026-11-29 — **Solid, phase 4: the auth template**: sign in, sign up, forgot and reset
  password and the code, with the demo's screens and sample handlers. Auth had browser tests
  only; Solid's bridge tests cover each screen, and two came to React too (a second press
  while signing in calls the handler once; the email field's input hints). React's three auth
  browser tests run on Solid's page. 17 mutations, all caught once those two were added.
  - **UI SDK issue 39**: Solid's password input writes its value back as a person types, so
    `minlength` never flags "too short". The Solid template adds `pattern=".{10,}"` and shows
    its message; a test fails without it.
  - `inputHints` returns React's prop names (`autoComplete`); Solid lowercases them.
- 2026-11-29 — **Solid, phase 4: the settings template**: six tabs in the app shell, from the
  same sample. React's two settings tests run on it, plus two that came to React too (a save
  hands its section and form to `onSave`, and a failed one says so; the bio counts, a
  sign-out moves focus on, and an invite adds one person to the grid and the count). React's
  browser test (tabs by keyboard, a save's toast) runs on Solid's page. 15 mutations, all
  caught once the invite test counted. Its new password takes the pattern too (issue 39).
- 2026-11-29 — **Solid, phase 4: the dashboard template**, every figure from the shared
  summary (`dashboard-sample.ts`). React's test runs on it, plus three: figures from the orders
  given, the empty state, and the sidebar's new-orders count (in React's test too). 10
  mutations, all caught once the count was checked.
  - **Solid's chart legend rebuilt its buttons on each data change** when the page built its
    series in the prop (`plans.map(…)`, as the dashboard does): its list was keyed by object,
    and Solid warned (`UNSTABLE_LIST_IDENTITY`) when the date range changed. Keyed by series
    key now. jsdom doesn't reproduce it; the browser sweep of the dashboard fails without the
    fix and passes with it.
- 2026-11-29 — **Solid, phase 4: the admin template**: customers in a data grid with a
  drawer to create and edit, bulk delete and export. React's test runs on it, plus four: an
  agent's filter and a fresh form on each opening, the checked delete with its confirmation,
  inline edits that keep the form's rules, and a save that closes the drawer or says it
  failed (that one in React too). 12 mutations: 11 caught; the fresh form on each opening is
  also what the drawer does by unmounting its content, so that one changes nothing.
- 2026-11-29 — **Solid, phase 4: the inbox template**: folders, the message list, the message
  with star, archive and delete (with Undo), search and compose. React's tests run on it, plus
  three (delete and Undo with search, a reply sent to Sent, and opening marks it read, which
  came to React's test too); 13 mutations, all caught. A new shared browser test checks a
  reply's address and subject on both pages.
  - **A reply's address was empty in Solid**, seen in the screenshots: UI SDK issue 40 (Chrome
    shows no default on an email field with `multiple` when the default is written after it).
    The address is a value now, seeded each time the composer opens. jsdom doesn't reproduce
    it; the new browser test fails without the fix.
- 2026-11-29 — **Solid, phase 4: the chat app template**, on the chat kit with the same sample
  assistant and agent. React's test runs on it, plus five that came to React too: the queue
  goes next, Stop holds it until Send now, an agent's deploy waits for a person and Deny
  refuses it, Restore goes back to the checkpoint, Retry on an earlier answer waits while
  another runs, and chats are numbered with one always left to type into. 11 mutations, all
  caught. Writes land at the next flush in Solid, so "an answer runs" is a plain flag too.
- 2026-11-29 — **Solid, phase 4: the project board template**, on the board kit, the data grid
  and the same sample project. React's tests run on it, plus three (the agent's move with
  Undo, New issue and a fresh form, the list opening the card dialog that edits both views),
  and React's five project board browser tests pass on Solid's page. 11 mutations: 10
  caught (one check, the board kept mounted but hidden in the list, came to React's test too);
  the fresh form on each opening is also what the dialog does by unmounting, so it changes
  nothing. Solid's template pages are 80rem wide now, as the IDE's: at 1440 the board's four
  columns fit beside its sidebar, as on React's page (a shared browser test checks it).
- 2026-11-29 — **Solid, phase 4: the calendar app template**, the last of the twelve, on the
  scheduler kit with the same sample week. React's three agent tests run on it, plus two new
  ones that came to React too (an agent adds an event and it shows; Delete asks in its dialog
  and the toast offers Undo; New event lands on the first calendar that's shown). React's
  calendar browser tests pass on Solid's page (11 with the phone width). 10 mutations, all
  caught. A phone opens on one day once the page is up, as in React: the server can't know
  the width, so the view is set after the first render. Every kit and template is now in
  Solid; left are the checks (axe on the older Solid kit pages, WebKit and Firefox) and the
  package (phase 5).
- 2026-11-29 — **Solid checks: axe on every kit page.** The board, canvas, IDE, mobile,
  scheduler and terminal pages in Solid had behavior tests but no axe; each now runs axe in
  the six looks (Base light and dark, Blueprint, Studio and Phosphor dark, Ink light), as the
  components page does: 36 tests, all pass in Chrome. The schema form is on the components
  page, which had it already. Mutation: the board's avatar without its name fails the scan.
  React's four contrast tests the memory guard stopped on 2026-11-25 (scheduler event
  edges, the canvas's selected node, the terminal's ANSI colors and its badges and dim text)
  ran one at a time and pass. Left for Solid: the `@engine` tests in WebKit and Firefox.
- 2026-11-29 — **Solid in WebKit and Firefox.** WebKit: all 345 of Solid's `@engine` tests
  pass. The first run had 14 failures: 12 page loads past 30 seconds with swap nearly full,
  which passed on a rerun, and the Solid home page's links failing axe's target-size in
  Blueprint and Phosphor. The demo pages' links (`web/src/demo.css`, shared with the Web
  Components demo) were plain text with rows 4px apart, and WebKit drew them under 24px in
  those skins' fonts; each is 24px tall now. Firefox, in Docker (`PROJECTS=solid-firefox
  scripts/test-firefox-docker.sh`): the guard stopped the run at test 183 for swap; up to
  there, everything passed but the Agent Console's ten axe scans and the canvas page's six,
  which crash Playwright's Firefox page ("Page crashed"), as the address and payments scans
  do (2026-11-28). Left: Firefox from test 184, and the owner's call on those 16 scans.
- 2026-11-29 — **The 16 Firefox scans marked `fixme`, the owner's call; Firefox done.** The
  Agent Console's and canvas page's axe scans crash Playwright's Firefox page, as the address
  and payments scans do; Chrome and WebKit run them. The rest of Solid's Firefox run (rich
  text, root, scheduler, schema form, Studio, templates, terminal): 158 passed, 5 skipped.
  Every Solid engine test now passes in WebKit and Firefox. Open: why the scans crash.
- 2026-11-29 — **Release 0.7.1, prepared.** Fixes only: the stacked table's labels after a wide
  cell (`table` and `<uiset-table>`), payment and address fields keeping focus while a fix is
  typed, and the checkout's and Address demo's problems clearing on a new country. The full
  suite ran first: lint, typecheck, 1,651 unit tests, the web build; Chrome 581 of 595 for
  React, 372 for Web Components and 427 for Solid; WebKit 496 of 502 for React (5 skipped)
  and 303 for Web Components. The 15 failures passed on a rerun at one worker: 13 board and
  canvas page loads that stalled, one Studio cable drag in WebKit, and one real one, the Solid
  docs' "Templates" link sharing its name with the site's own Templates link (now "Templates
  in Solid"). Firefox and Solid's WebKit and Firefox runs were today's, not this run's.
  `@uiset/web` 0.7.1: 109 files, 386.0 kB. The owner publishes.
- 2026-11-29 — `@uiset/web` 0.7.1 on npm (the owner published; `latest`, 109 files, 386.0 kB),
  then main pushed: the 0.7.1 fixes, and Solid's twelve templates and checks in the docs as a
  preview.
- 2026-11-29 — **Phase 5 planned, then corrected.** The first draft said SolidStart has no Solid
  2 release, from `@solidjs/start` on npm (still Solid 1). The owner pointed to UI SDK's Solid
  installation page: Solid 2's SolidStart is `@solidjs/vite-plugin` 3's start mode
  (`solid({ start: true, ssr: true })`, `npm init solid@latest`), and the plugin documents how
  to publish a library: JSX source under a `solid` condition plus a compiled client build, no
  server build. The plan follows it, and the install test is a fresh start-mode app. The
  last two community watches added the order: UI SDK beta.20 (out 2026-11-29, `latest`) fixes
  #928 and reworks the agent bridge, and an exact pin on beta.16 would fail beside a fresh
  `@ui-sdk/solid`, so beta.20 comes first, then the package, released with `@uiset/web` as
  0.8.0 (the owner to confirm). The roadmap's registry.directory and #928 lines are current.
- 2026-11-29 — **UI SDK 0.1.0-beta.20** (from beta.16), the owner's call after the community
  watch, before the Solid package. The release notes for beta.17 to beta.20 are in
  `research/upstream/ui-sdk-beta17-20-notes.md`. Typecheck clean; the unit suite had 23 of
  1,651 failing, for four reasons. (1) The snapshot ends with a `closed` entry (beta.19)
  that UISet counted as a nameless control: `agent-check` scored the settings, pricing and
  IDE templates and the chat demo below 100, and the Agent Console listed it; both now leave
  it out as they do `more`, in React, Web Components and Solid. (2) A closed web dialog is
  named by its trigger, as in React (beta.18): "Delete workspace", not "Delete Acme Cloud?";
  the web agent demo's lookup by trigger words went. (3) UI SDK's announcer keeps its last
  message, so a Solid payments test looks in field errors. (4) beta.20's naming reads
  `el.labels` on every component's element, and `createParts` had made the patch bay's
  `labels` option a property of `<uiset-patch-bay>`: a page with one gave agents no
  snapshot (confirmed in Chrome). The owner chose to rename it to `names` in all three
  frameworks (0.8.0, Changed) and to file a UI SDK issue. Mutation: a `labels` object put
  back on the bay fails three tests. And #928 is fixed (beta.20, `9dca5e2`): UISet's
  dialogs left at once since 2026-11-20 so a press after closing wasn't lost; that CSS is
  gone, and the motion test now checks the dialog animates out while the click lands
  (Base and Phosphor, Chrome; it fails with the old CSS back).
- 2026-11-29 — **Two more from beta.20, found by the affected browser specs.** (1) The
  Payments kit page had three buttons named "Increase": beta.20's agent lists a component's
  buttons by their text, and the order summary's steppers were "Increase" and "Decrease" on
  every line. They're "One more {item}" and "One fewer {item}" now (`oneMore`, `oneFewer` in
  the payment words), in React, Solid and `<uiset-order-summary>`. (2) Six Solid pages
  rendered on the server logged hydration key misses, at every Select. UI SDK's own Select
  hydrated cleanly on a bare page; UISet's `SelectTrigger` didn't. It wrote
  `{props.children ?? <SelectValue />}`, which on beta.20 builds the default inside the
  part's children on a pass the server didn't make. A memo moved the miss; choosing the
  default first, by `"children" in props`, and writing it as plain JSX fixed it. Thirteen
  wrappers had the pattern (lint `solid/default-children-as-jsx`, which found six more than
  the pages showed). After: all 27 Solid hydration tests and 681 Solid unit and server tests
  pass. The dialog's exit is back in every skin (screenshots held halfway, sent); Ink's is
  0ms by design. Still on beta.16's terms: `solid/src/chat.tsx` keeps its ToggleGroup
  controller workaround (EFFECT_RELAY_TEAR); to check whether beta.20 still needs it.
- 2026-11-29 — UI SDK issue [#1570](https://github.com/vercel-labs/ui/issues/1570) filed (the
  owner's yes): the agent's naming spreads `el.labels` for every component, so an element
  whose `labels` isn't a NodeList, like one `createParts` makes from a primitive option
  named `labels`, breaks the whole snapshot. A 20-line Vitest repro on `definePrimitive`,
  `createParts` and `createAgent` (`research/upstream/labels-option-repro.test.ts`). No
  earlier issue matched. UISet already renamed its patch bay's option to `names`.
- 2026-11-29 — **Solid, phase 5, step 1: `solid/package.json`, generated.**
  `scripts/solid-package.ts` writes the whole file from the repo: an entry per Solid view
  with a React one (types, the `solid` source condition, a compiled `import`), the version
  from `@uiset/web`, and the packages found by following every relative import from the
  views through the shared registry files (template strings and comments blanked, type-only
  imports skipped: the IDE sample's code once read as an import). It found what the plan
  expected and nothing more: peers `@ui-sdk/solid` and `@ui-sdk/core` exact, `solid-js` and
  `@solidjs/web` ^2.0.0, shiki optional; six dependencies; no React. `private: true` until
  the release. `pnpm registry:build` runs it; lint `content/solid-package` (31 rules)
  refuses a stale file; three mutations of the generator are caught. Then restarting the
  Solid dev server broke every page ("React is not defined"): `solid/` is the demo's Vite
  root, and Solid's plugin reads that root's dependencies and devDependencies, not peers,
  to find packages it must compile, so `@ui-sdk/solid` was pre-bundled as React JSX. The
  tests run from the repo root and didn't see it. The peers are listed again as dev
  dependencies at the repo's versions; from a cold cache the Agent Console page fails
  without them and passes with them.
- 2026-11-29 — **Solid, phase 5, step 2: the builds.** `pnpm solid:build` writes
  `solid/dist`: the compiled build for tools without Solid's `solid` condition (Vite library
  mode, a module per view, one `uiset.css`), and the source for that condition (TypeScript
  7, JSX kept, at the repo's own paths so `solid/src` and `registry/` imports hold), with
  the stylesheets the views reach. The walk now follows a stylesheet's `@import`: without it,
  uiset.css's tokens, base and five skins would have been left out. Then it checks the files
  `npm pack` ships: export targets, relative imports (none may leave the package), and
  every imported package declared. On the real tarball it caught the invoice model's
  declaration naming its return type through the repo's `@` alias; the function has an
  explicit `OrderTotals` now. Its tests: a sound package and each fault; five mutations
  (exports, leaving, dev dependencies, CSS `@import`, template strings), all caught. 131
  exports, 627 files, 932 kB packed. `prepublishOnly` builds it; `pnpm check` runs it.
- 2026-11-29 — **Solid, phase 5, step 3: the install tests.** `scripts/install-test-solid.sh`
  packs `@uiset/solid` and installs it from the tarball, peers from npm, into two fresh apps:
  a Solid 2 start-mode app with server rendering (what `npm init solid@latest` makes), which
  typechecks, builds and serves its server build; and a page esbuild bundles from the
  compiled build. `scripts/install-test-solid-check.mjs` checks both in Chrome: 13 checks,
  all pass, on Solid 2.0.4 from npm (the repo has 2.0.3). The first run's four failures were
  the check's own (a lookup by "Region" also found "Country or region", axe wanting a page
  from its own context, the favicon's 404, the quantity field found by its label); the
  package needed nothing. Mutation: without the `solid` condition the app's server takes the
  client-only compiled build and stops, "Client-only API called on the server side", and the
  test fails there with the server's log. It installs from npm, so it runs at a release.
- 2026-11-29 — **Solid, phase 5, step 4: the docs say how to install it.** `docs/solid.md`:
  Solid's starter (`npm init solid@latest`, Solid 2.0), then `npm install @uiset/solid
  @ui-sdk/solid@0.1.0-beta.20 @ui-sdk/core@0.1.0-beta.20`, start mode with UI SDK's
  `optimizeDeps`, and the compiled build with `uiset.css` for tools without the `solid`
  condition. Every page that said "isn't on npm yet" (15 kit and template pages,
  installation, the introduction, the Web Components guide, the README, the docs index, the
  site's Solid tab and nav) now points to the install, and the label stays "a preview", the
  owner's call. The core skill's Solid row and description name `@uiset/solid`. CHANGELOG:
  one Added entry for the package, folding the eight in-progress Solid entries; What's new:
  "UISet for Solid 2". Screenshots of What's new and the Install section in six looks, sent.
  `pnpm lint --push` refuses now: npm has no `@uiset/solid`, and `@uiset/web` 0.7.1 takes
  beta.16. The control sweep of the changed pages was stopped three times by the memory
  guard (free 17% as its server started, with the dev servers and the browser pane closed);
  it runs in the release's full suite.
- 2026-11-29 — **Three more for 0.8.0, the owner's pick (items 3, 5, 6).** (5) Long text,
  after shadcn-ui/ui#12860: a URL in a dialog's title ran 29px past the dialog (the
  description and label had only fit at hyphens), UISet's alert clipped a long title (a grid
  item won't shrink below its longest word), and a checkbox's label ran 9px past its field.
  The root now has `overflow-wrap: break-word` (breaks only a word that can't fit, so nothing
  measures differently), labels `anywhere`, the alert's body and the chat launcher's title
  may shrink. Checked in the browser in React and Web Components, screenshots in six looks.
  No UISet dialog floats a close button over its title. (6) Tab, segmented-control and
  navigation-menu indicators are hidden until UI SDK sets `data-visible` (beta.18), as UI
  SDK's Tabs docs say: before a server-rendered page's script ran, the segmented control's
  bordered indicator was a dot in its list's corner. (3) The Solid chat's ToggleGroup
  workaround is still needed on beta.20: a plain controlled `value` passed the 42 unit tests
  in jsdom but logged EFFECT_RELAY_TEAR on the first press in Chrome; restored, with its
  comment saying so. Two browser tests are written (the indicator, the long word) but not
  run: the memory guard stopped every browser run tonight at 17% free; they and their
  mutation checks run in the release's suite.
- 2026-11-30 — **Release 0.8.0, prepared** (the owner: "start the release"). `@uiset/web` and
  `@uiset/solid` at 0.8.0, on UI SDK beta.20 (still `latest` this morning); `@uiset/solid`
  is no longer private. CHANGELOG dated; What's new's "UISet for Solid 2" dated 2026-11-30;
  the roadmap says ready for 0.8.0 until npm has both. Next, the heavy run, once the owner
  says so (design/solid-plan.md, phase 5, step 5).
- 2026-12-01 — **The 0.8.0 heavy run passed, after four fixes to tests and scripts.** The
  owner let the guard stop only on danger. Lint, typecheck, 1,658 unit tests and both builds
  pass; Chrome 1,394 passed, WebKit 1,142, Firefox (Docker, two workers) 1,067. The fixes:
  What's new's entries moved to `src/site/whats-new.ts` and its test reads them, instead of
  three hard-coded links that had gone stale; the canvas drag test polls for the wires (a
  late frame in solid-webkit); the long-word test measures the text with a Range, since the
  mutation check showed that removing the root's wrap rule didn't fail it (a block title's
  box stays inside its dialog while its words run out); and `scripts/install-test.sh`, whose
  app comes from a heredoc tsc never sees, still wrote `<PatchBay labels=…>`: it says `names`
  now, and lint `api/renamed` flags the old name. The /check test's one failure was
  `ERR_NETWORK_CHANGED`, and it passed on rerun. The four mutation checks (indicator, root
  wrap, label wrap, alert shrink) each fail their test. The fresh-app install tests pass:
  React (129 items) and Solid (13 checks). Neither package changed. The new long-word test
  ran in Chrome and WebKit, not again in Firefox.
- 2026-12-01 — **The tag and phone input scans marked `fixme` in Firefox, the owner's call.**
  In the 0.8.0 run the phone input's axe scan on the forms kit page crashed Playwright's
  Firefox page at two workers, and the tag input's crashed once in three tries at one
  worker, as the input mask's does on every try (2026-11-28). Chrome and WebKit run them,
  and all seven sections pass in Chrome today. Open, with the others: why axe crashes
  Firefox's page.
- 2026-12-01 — `@uiset/web` 0.8.0 on npm (the owner published; `latest`, 109 files, shasum
  eba6dff, beta.20 peers). `@uiset/solid`'s first publish failed with E402, "You must sign
  up for private packages": npm takes a new scoped package as private unless its
  package.json sets `publishConfig.access` to "public". `web/package.json` had it;
  `scripts/solid-package.ts`, which writes `solid/package.json`, didn't. It writes it now
  (627 files still pack), and lint `package/public` refuses a scoped package that isn't
  private and doesn't set it. The owner publishes `@uiset/solid` again.
- 2026-12-01 — **0.8.0 released: `@uiset/solid` on npm**, its first publish (the owner
  published; public, `latest`, 627 files, 933.3 kB packed, shasum 911d811), beside
  `@uiset/web` 0.8.0. The release takes the day both reached npm, 2026-12-01, in the
  CHANGELOG and What's new (0.7.0 did the same); the roadmap has UI SDK beta.20 and Solid
  shipped, and the Solid plan's phase 5 is done. Left after it: a UI SDK issue for the Solid
  ToggleGroup tear (the owner's yes), smaller declarations, and why 39 Firefox axe scans
  crash its page.
- 2026-12-01 — UI SDK issue [#1672](https://github.com/vercel-labs/ui/issues/1672) filed (the
  owner's yes): a controlled `ToggleGroup` in Solid tears (`EFFECT_RELAY_TEAR`) when a
  toggle's own props read the signal behind `value`. Taking the chat's workaround out
  showed the tear on beta.20; a page of seven variants (`research/upstream/toggle-tear/`)
  narrowed it to that, and it still tears on beta.23 (released 2026-11-30, not yet pinned).
  No earlier issue matched; #582 was the same relay in `Command`. The chat keeps its
  controller workaround until it's fixed. [#1570](https://github.com/vercel-labs/ui/issues/1570)
  was closed upstream on 2026-11-29 (PR #1571).
- 2026-12-20 — **Plan: UI SDK beta.26 as 0.9.0, then shadcn's UI SDK base** (the owner:
  "Start beta.26", after three weeks of the daily watch). UISet's own community was quiet
  (11 stars, no outside issues since 11-24, `@uiset/web` about 160 downloads a week,
  `@uiset/solid` 393 in its first month; new listings on shadcntemplates.com and UI SDK
  Hub). Upstream moved: UI SDK went from beta.20 to beta.26 (`latest` since 12-19) and fixed
  #1570, #1672, #780 and #928; shadcn/ui shipped UI SDK as a fourth base (shadcn-ui/ui#12942,
  2026-12-03), so UISet's plain components now sit beside shadcn's and its kits, skins,
  agents and templates are the difference. While UISet pins beta.20, a fresh install gets
  beta.26 beside code tested on beta.20, and Solid 2.0.5 logs `RUN_WITH_ANCESTOR_OWNER` from
  every `@uiset/solid` component (fixed upstream in #2008). The roadmap's Now takes the move
  (new parts styled in every skin, UISet's stepper onto UI SDK's, fixed workarounds out) and
  the shadcn base check; Next takes rich text tables, a lightbox and gallery, and a
  notification center and activity feed from the ideas backlog (three signals each), after
  the data grid's filters.
- 2026-12-20 — **UI SDK beta.26, and the stepper on UI SDK's Stepper** (the move, first part).
  Pins at beta.26 in package.json, `@uiset/web`'s peers (and so `@uiset/solid`'s), the docs
  and the README badge. Typecheck clean; six unit tests failed and were fixed: jsdom has no
  `Element.scrollTo` (beta.26 popups call it) or `matchMedia` (stubbed in tests/unit/setup.ts);
  the agent snapshot now leaves out an empty component (186f748), so agent-check's `unnamed`
  test uses an unnamed Progress instead of an avatar, and the docs say so; and UI SDK's new
  Stepper made `stepper` one of its components. Workarounds: the Solid chat's ToggleGroup
  controller is gone (#1672 fixed in beta.24; no `EFFECT_RELAY_TEAR` pressing it in Chrome);
  `shell/rearm-end.ts` stays (#927 was closed unfixed, pending a failing spec). The stepper is
  UI SDK's parts now, styled in base.css by `data-slot` (moved from shell.css), its parts
  exported, with UISet's `steps` shorthand kept in React, Solid and `<uiset-stepper>` (now on
  `<ui-stepper>`): a done step's title says "(done)", and the mark's number is `aria-hidden`
  so an agent lists the steps by title (with the number showing, UI SDK's agent labels them
  "1", "2", "3", as its own demo would: worth an upstream note). Two things found in the
  browser: UI SDK drops a press released outside the trigger's box, so a hit area stretched
  over the title only focused (the mark alone takes the press, as in UI SDK's design); and a
  linear stepper reaches the next step, where the schema form's forward `goTo` throws, so a
  press on the next step goes through `next()` and shows what's missing; `<uiset-stepper>`
  cancels UI SDK's change (it fires `valuechange` before applying it) when the page puts its
  step back. Counts: 56 UI SDK components and 30 app parts. A part's page title no longer
  says "UI SDK component, styled". Checked: 1,665 unit tests, both typechecks, lint; in Chrome
  the schema form specs (11), the web schema form, frameworks and built specs (20) and the
  control sweep of the changed pages; axe on the stepper in ten looks in React, Web
  Components and Solid, no violations; screenshots of all thirty. Mutations: the number shown
  (the agent test fails), `goTo` for the next step (an unhandled error fails the run), the web
  cancel removed (the web test fails). Left in the move: UI SDK's new toast progress, dialog
  viewport, menu arrow and select scroll arrows in every skin, and the behaviour checks.
- 2026-12-20 — **The move, second part: UI SDK's new parts.** `DialogViewport`, `MenuArrow`,
  `SelectScrollUpArrow`, `SelectScrollDownArrow` and `ToastProgress` are exported in React
  and Solid. `Toaster` draws `ToastProgress` (and the web demo pages' toast templates
  `<ui-toast-progress>`): UI SDK's stylesheet draws the bar; UISet rounds its starting
  corner. Under reduced motion every animation is 0s, so the bar emptied at once: it isn't
  drawn there, with `data-motion="reduce"` or in Ink (no motion by design); the timer still
  runs. Toasts now pause under the pointer and while the window is inactive (beta.26's
  default). The dialog viewport checked in Blueprint on a long web dialog: it scrolls over
  the page in the skin. The arrows draw the icon put in them and no skin styles them, as
  with the popover, select and tooltip arrows: a question for the owner, not done. Also: the
  Agent Console demo kept streaming after it left the page, and an update landing after the
  test's teardown failed a unit run ("window is not defined"); it stops updating once gone.
  Checked: 1,666 unit tests (the toast bar in React and Solid, with a mutation: no bar, the
  test fails), both typechecks, lint, the control sweep of the touched pages, the bar in ten
  looks (React) and on a web page.
- 2026-12-20 — **The Agents page demo's first mistake is a nameless period switch.** The full
  Chrome run found it: the demo planted an unnamed avatar, which beta.26's bridge no longer
  lists (an empty component), so the check found two mistakes, not three. The form's heading
  now has a Month, Quarter, Year segmented control, named "Period" without the mistakes and
  nameless with them: a person reads its options beside the title, an agent has nothing to
  call it, and axe doesn't ask a radio group for a name, so the page still passes it. The
  heading wraps on a phone. The first run stopped after two minutes (memory pressure at warn
  for two minutes, with six Vite servers up); the projects now run one at a time.
- 2026-12-20 — **A tool call's Allow and Deny are named by the tool.** The React run's
  page-naming spec found two "Allow" and two "Deny" buttons on /docs/kits/chat: the kit
  demo's pull request and the live example's deploy, both waiting. Neither file changed since
  0.8.0; under beta.20 one of the two was out of the check's sight (beta.23 fixed a collapsible
  panel that stayed inert after reopening, 22d4adc, the likely cause). The names now carry the
  tool ("Allow Open a pull request", "Deny Deploy preview") in React, Solid and `<uiset-chat>`;
  the visible text is unchanged. A breaking change for a test that finds them by the bare
  name, said so in the CHANGELOG. Checked: the chat unit tests (177) and, in Chrome, the chat
  and page-naming specs of React (9), web (30) and Solid (15). Mutation: names taken out, five
  tests across the three fail.
- 2026-12-20 — **The full run in Chrome, React and web.** React's 597 pass (one worker: two
  stopped on two minutes of warn pressure with 40% free and swap flat, then the last 171 run
  apart). Web: 371 of 372; the one, an agent setting the alarm wheel while its sheet opens,
  acted in the same task as the click that opened it, and beta.25's snapshot (6f2d219, read
  afresh) lists only what's drawn, so the wheel came a frame later. One `act` with both steps,
  press then set, works (UI SDK waits between steps) and the hour stays: the test now sends
  both, as an agent would.
- 2026-12-20 — **Solid's run: 426 of 427, and the schema form cancels a step it doesn't
  take.** The components page's sweep heard UI SDK warn that the schema form's stepper was
  asked for step 1 and stayed at 0: a press on the next step goes through `next()`, which
  refuses (or waits for the phone rules), and the stepper wasn't told. React and Solid now
  call `details.cancel()` whenever the step isn't taken at once, as `<uiset-schema-form>`
  already did; when the phone rules arrive and it moves, the controlled value follows. The
  warning shows in Solid in a browser only (not jsdom, not React's adapter), so the check is
  the Solid sweep: without the cancel it fails, with it it passes. React's schema form spec
  (11) and its page's sweep pass.
- 2026-12-20 — **Release 0.9.0, prepared: Chrome is enough** (the owner: no WebKit or
  Firefox run for it). Both packages at 0.9.0 on UI SDK beta.26, CHANGELOG dated 2026-12-20,
  What's new's "Toast timers and steppers" (Payments and addresses steps off: three fit),
  the roadmap ready until npm has both. Both install tests pass: 129 items installed,
  typechecked and built in a fresh React app; `uiset-solid-0.9.0.tgz` in a fresh Solid 2
  start-mode app and an esbuild page, 13 checks in Chrome. `pnpm web:build` and both
  typechecks pass; What's new's spec and the home page's sweep (11) pass, and the row was
  looked at in the five site skins, light and dark, and at 390.
- 2026-12-20 — **0.9.0 published: @uiset/web and @uiset/solid.** npm now asks for a browser
  approval on every publish ("Authenticate your account at …"), as well as at `npm login`, and
  Enter in the app's terminal doesn't open the browser: the link has to be opened by hand. A
  publish run before the sign-in finished failed with E404, as before. A second
  `@uiset/solid` publish failed with E409 ("Cannot publish over previously staged version"):
  the first had gone through. npm stages a publish and lists it a few minutes later.
- 2026-12-20 — **Beside shadcn/ui's components: a second registry address** (the owner chose
  it over moving every file for everyone, or docs only). In a fresh `shadcn init --base
  ui-sdk` app (shadcn 4.24.1, Nova, `^0.1.0-beta.26`), 41 of UISet's files share a name with
  shadcn/ui's in `components/ui`: adding `@uiset/button` asked to overwrite theirs, and
  `--path` doesn't help, since UISet's files name their targets (`@ui/…`).
  `scripts/registry-beside.ts` writes `public/r/beside/` after `shadcn build`: every target
  `@components/uiset/…`, every dependency on a UISet item kept inside the copy (unit test,
  mutation-checked both ways). One `registries` line in `components.json` sends `@uiset`
  there. `scripts/install-test-shadcn.sh` adds every shadcn/ui component, then all 129 items
  through that line: no file of the app or of shadcn/ui's changes, all 414 UISet files arrive
  as the registry has them, the template's own tsconfig passes, and the page with both passes
  10 checks in Chrome (layer order, the shared theme, both dialogs, axe on UISet's part).
  What it found:
  - **The Vite template's strict typecheck failed on ten items** (14 unused imports or
    variables, one parameter property; `noUnusedLocals`, `noUnusedParameters`,
    `erasableSyntaxOnly`). The plain install test writes its own lenient tsconfig, so it never
    saw them. Fixed, and `pnpm typecheck` now runs `tsconfig.registry.json` with those three
    on `registry/` (an unused import put back fails it).
  - **Inside `<UISet>`, shadcn/ui's components take part of the skin**, as every UI SDK
    component does: in Base their outline button's text turns white on white (UISet's
    solid-button rule matches a button with no `data-variant`, and shadcn/ui's outline sets no
    text color); in Phosphor they take its font and text color. The docs and the skill say to
    wrap only UISet's parts; the install check keeps shadcn/ui's outline button readable
    (mutation: moved inside a root, it and axe fail). Keeping UISet's styles off shadcn/ui's
    parts inside a root is the owner's call.
  - **The shadcn CLI drops `"use client"`** from a file that arrives as a dependency and keeps
    it on one added itself (rsc off), then asks to overwrite UISet's own file. The docs say
    either answer is fine; the test passes `--overwrite` and catches a real clash by checksums.
  - The home page's FAQ said "shadcn/ui styles Radix UI"; since 2026-12-03 it styles UI SDK
    too. The FAQ and the introduction now say so, and lead with what UISet adds.
- 2026-12-20 — **UISet's styles stay in its roots, and leave shadcn/ui's buttons alone** (the
  owner: "Fix both", after research/shadcn-beside-styles.md measured 463 shadcn/ui parts in and
  out of a root). Two causes, two fixes:
  - **UI SDK's web.css was global.** `uiset.css` imported it for UISet's parts, and it styles
    every `[data-slot]` and plain `a`, `hr`, `code`, `kbd`: on a page with UISet, 31 kinds of
    shadcn/ui element changed outside any root, and an app's links were underlined.
    `scripts/sdk-css.ts` writes `uiset/sdk.css` from the pinned `@ui-sdk/core`: the token
    rule stays on `:root` (custom properties and `color-scheme` only, checked), the one
    `@keyframes` stays global, every other rule sits in `@scope ([data-uiset])`. It refuses a
    web.css whose shape it doesn't know. `registry:build` runs it; lint `content/sdk-css`
    refuses a stale copy (samples in the lint tests). Measured: 1 of 890 elements changes
    outside a root (a skeleton mid-pulse).
  - **The solid-button rule took any button without a `data-variant`.** In Base, 97 of
    shadcn/ui's 160 buttons changed inside a root and axe found 50 new contrast failures
    (outline white on white, ghost and link solid). The rule now skips a `<button>` or `<a>`
    with a class and no variant unless `<ui-button>` wraps it (Web Components' native buttons
    sit inside one: the first version, without that, cleared the Pay and Sign in buttons, and
    the pixel diff caught it), inside `:where()` so its specificity is as before. UISet's
    Button writes `data-variant="solid"` when it has a class (React and Solid); the invoice
    pay link names its variant. Measured: no button changes, 0 new contrast failures.
  - **Checked by pixels:** 109 full pages before and after (the site's kits, templates,
    gallery and home in Base, five in Phosphor, Studio, Blueprint and Ink; every Web
    Components and Solid page), against a second unchanged run for noise. Everything left is
    noise (seven pages re-shot under the new code match the old pixel for pixel) or the
    anti-aliasing of a few rounded corners: inline code chips, Blueprint's skeleton bars, a
    Solid checkout input, the same on every re-shoot and invisible at 1x.
  - The shadcn/ui install check now also keeps shadcn/ui's outline button as it is inside a
    root and its ghost button unpainted (UI SDK's default background fills what the ghost's
    classes leave unset; the first version of the check wanted it transparent and failed), and
    an app's own link outside a root un-underlined. Mutations: the old button rule fails the
    first and axe; web.css for the whole page fails the second. The docs say wrapping
    the whole app is fine (UI SDK's defaults fill what shadcn/ui's classes leave unset), the
    Web Components README's "styles nothing outside `<uiset-root>`" is true now.
- 2026-12-22 — **Release 0.10.0, prepared** (the owner: "Suite, then 0.9.1", then 0.10.0 when told
  the CHANGELOG keeps patch releases for fixes: this one adds the beside address and changes
  where UISet's styles reach). Both packages at 0.10.0 on UI SDK beta.26, CHANGELOG dated
  2026-12-22, What's new's "Beside shadcn/ui's components" (Checkout and invoice steps off), the
  roadmap ready until npm has both. The full suite passes in Chrome: React 597, Web
  Components 372, Solid 427; 1,675 unit tests. WebKit and Firefox didn't run. The run took
  two days of pieces: the memory guard stopped it twelve times, first blamed on the test
  browser, but the owner's Chrome held 8.5 GB and a voice job in another project 5.2 GB, and
  swap reached 11.9 GB. What finished it: one spec file at a time, each waiting for normal
  pressure, flat swap and no voice job. Two tests timed out at 30 s under that pressure (the
  count badge, inline edit by keyboard) and pass in their reruns. The unit suite timed out the
  same way (24 tests, at a load average of 63, during a video render) and passed in four
  parts, each run when the Mac was quieter. No time limit was raised.
- 2026-12-23 — **0.10.0 published: @uiset/web and @uiset/solid.** Both went up today, so the
  CHANGELOG, What's new and the roadmap take that date. `@uiset/solid` took three tries: its
  first browser approval expired unused (E404 on npm's `/-/v1/done`), and the second ran a
  command with a placeholder one-time code in it (E400). Nothing was uploaded by either.
