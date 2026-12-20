# Roadmap

Updated 2026-12-20. What we're building, what comes next, and what we won't do. What
shipped is in the [changelog](https://github.com/superzero11/uiset/blob/main/CHANGELOG.md), and
the decisions behind it in [HISTORY.md](https://github.com/superzero11/uiset/blob/main/HISTORY.md).
Sizes: S small, M medium, L large.

## How we order it

First, what UI SDK's own showcase of styled screens does and UISet doesn't yet: UISet should
already be past anything styled on UI SDK. Then what developers ask for most, by the votes on
shadcn/ui and UI SDK threads, then what nobody ships. Each piece has to beat a plainly styled
version: a kit around it, agents, five skins, sound and motion, and tests in all of them.

## Now

**UI SDK beta.26: shipped in 0.9.0 (2026-12-20).** Six betas of fixes. The stepper moves onto
UI SDK's new one and a toast shows its time left, both styled in every skin; the dialog
viewport and the menu and select arrows are exported. The workarounds for what it fixed go. M

**Beside shadcn/ui's components: done (2026-12-20).** shadcn/ui ships UI SDK as a base, and
41 of UISet's items share a file name with its components. A second address puts UISet in
`components/uiset/` beside them, checked in a fresh `shadcn init --base ui-sdk` app with
every item of both. Ten items no longer fail a Vite app's strict typecheck. M

**Tests through the agent bridge, in place.** 1,666 behavior tests through UI SDK's bridge;
Chrome 1,396 in the 0.9.0 run; in 0.8.0's, WebKit 1,142, Firefox 1,067 but 39 axe scans that crash it. M

## Next, in order

1. **Data grid: filters and saved views.** A filter bar with typed operators, saved views,
   and agents setting a filter by name. M
2. **Rich text: tables.** Insert a table, add and remove rows and columns, move between
   cells by keyboard, and paste one without flattening it. M
3. **Lightbox and image gallery.** A grid that opens a full-screen viewer with zoom and
   swipe, on UI SDK's carousel. S–M
4. **Notification center and activity feed.** A bell with read state, a feed and comment
   threads. S–M
5. **Emoji picker, draggable tabs and a media player.** Reactions in chat, IDE tabs that
   reorder, and a player whose scrubber snaps to chapters, beside Studio. M each
6. **Locale packs.** Every component's and kit's built-in words translated, with
   right-to-left tested packs for the main languages. UI SDK ships none. M
7. **Theme import and exports.** Bring in a tweakcn or shadcn/ui preset, with contrast
   repair; export to Tailwind `@theme`, Figma variables and DESIGN.md. S
8. **Data grid: remote rows, tree rows and detail rows.** Server sort, filter and cursor
   paging. M–L
9. **App shell variants.** Menus that fly out when the sidebar is collapsed, drill-down, a
   double sidebar, a top bar. M
10. **More templates.** Travel booking, profile, helpdesk tickets and a file manager. S each
11. **Light and dark in every skin, and the Print skin.** Light Blueprint and Studio first
   ([#1](https://github.com/superzero11/uiset/issues/1)), then a dark Ink and a light Phosphor;
   Print (Swiss and letterpress type), like Cockpit and Paper later, comes in both. M–L
12. **SaaS console screens.** Team and roles, API keys and webhooks, an audit log, usage,
   CSV import. M

Between these, small ones: dialogs and popovers that open in place (UI SDK's `inline`), tree
select, matches marked in combobox results, an autocomplete that loads from a server,
swiping a toast away, a context menu on any area, an Angular guide, and focus that moves in
the same task in the 24 places the lint still lists.

## Then: motion and developer tools

- **Animated scenes and kits**, built on the motion above: the Library's Illustrations
  (animated scenes for landing pages), and kits and templates whose movement shows what
  changed. L
- **Developer tools:** Agent view as a browser extension for any UI SDK app; upgrade help,
  a per-item diff when UI SDK moves so your edits survive; a starter app with the templates
  as routed pages. M each

## Later

A map kit, a seat map, a Gantt chart, dragging onto dates and cards, a swipe deck and a
radial menu for the mobile kit, a window manager and resizable panels, sticky notes on the
canvas, a dashboard grid, a document viewer, voice in chat, the Cockpit and Paper skins,
more templates (onboarding, an agent-wired settings console, a docs site), generative UI
adapters, and a skin that follows the season where the person is (started, then paused).

## Following UI SDK

UI SDK is in public beta. UISet pins its exact version and moves with each release once the
tests for what it changes pass: on 0.1.0-beta.26 from 0.9.0. Problems we
find go upstream with a test that shows them. Open now: [#905](https://github.com/vercel-labs/ui/issues/905)
(a tree reorder that knows which items take children). Fixed upstream since 0.8.0:
[#1570](https://github.com/vercel-labs/ui/issues/1570) (beta.23), [#1672](https://github.com/vercel-labs/ui/issues/1672)
(beta.24), [#780](https://github.com/vercel-labs/ui/issues/780) (beta.25) and [#928](https://github.com/vercel-labs/ui/issues/928)
(beta.20); [#927](https://github.com/vercel-labs/ui/issues/927) was closed as not planned. Fixed earlier:
#929, #848, #856, #857, #887 and #888 (in HISTORY.md).

## Waiting on others

- [bytefer/awesome-shadcn-ui#61](https://github.com/bytefer/awesome-shadcn-ui/pull/61), quiet
  since 2026-11-16. Listed: birobirobiro/awesome-shadcn-ui (2026-11-18), registry.directory
  (2026-11-28), shadcntemplates.com (2026-12-15) and UI SDK Hub (2026-12-19).

## Shipped so far

The root and five skins with sound and haptics; all 56 UI SDK components styled, plus app
frame, data display and form parts, and the small ones from UI SDK's showcase (scroll edge
fades, radio cards, rings, a textarea's count, password rules, a confirm button); the tag
and phone inputs and input masks; a sortable list and a sortable tree, and files dragged
into folders in the IDE; fourteen kits (chat, rich text, data grid, charts, board,
scheduler, canvas, IDE, mobile, terminal, Studio, Agent Console, payments, address); twelve
page templates; Web Components for every kit and template; UISet for Solid 2
(`@uiset/solid`, a preview); a schema form agents fill by field name;
[agent-check](./agent-check.md), which scores whether agents can use a page; and the theme
generator.

## What we won't do

- Copy the look of a real product or brand. Every skin is an original design.
- Put a second UI library underneath. Behavior always comes from UI SDK.
- Use "Vercel" in a product name. UISet is a community project, not affiliated with Vercel.

## Asking for things

Ask for a component, kit or template, or share what you're building, in
[Discussions](https://github.com/superzero11/uiset/discussions); report a bug as an
[issue](https://github.com/superzero11/uiset/issues). Kits and templates that many people
need come first.
