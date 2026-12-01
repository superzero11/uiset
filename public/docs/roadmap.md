# Roadmap

Updated 2026-12-01. What we're building, what comes next, and what we won't do. What
shipped is in the [changelog](https://github.com/superzero11/uiset/blob/main/CHANGELOG.md), and
the decisions behind it in [HISTORY.md](https://github.com/superzero11/uiset/blob/main/HISTORY.md).
Sizes: S small, M medium, L large.

## How we order it

First, what UI SDK's own showcase of styled screens does and UISet doesn't yet: UISet should
already be past anything styled on UI SDK. Then what developers ask for most, by the votes on
shadcn/ui and UI SDK threads, then what nobody ships. Each piece has to beat a plainly styled
version: a kit around it, agents, five skins, sound and motion, and tests in all of them.

## Now

**The inputs asked for most: shipped in 0.7.0 (2026-11-28).** The tag input, the phone input (a
country picker, E.164, right to left) and input masks (cards, expiry dates, IBANs, amounts,
patterns), each a schema form field too, in React and Web Components, with agents. M

**Checkout and invoices: shipped in 0.7.0 (2026-11-28).** The payments and address kits (252
countries), and the checkout and invoice templates on them, React and Web Components. M

**UI SDK beta.20: shipped in 0.8.0 (2026-12-01).** It fixes #928, so dialogs animate out again, and
reworks the agent bridge; the patch bay's `labels` became `names` for it. M

**Solid 2.0, natively: shipped in 0.8.0 (2026-12-01).** `@uiset/solid`, a preview: every
component, kit and template written in Solid 2, rendered on the server in Solid's start
mode, installed and checked in a fresh Solid 2 app, beside `@uiset/web` ([plan](https://github.com/superzero11/uiset/blob/main/design/solid-plan.md#phase-5-the-package)). L

**Tests through the agent bridge, in place.** 1,658 behavior tests through UI SDK's bridge;
in the 0.8.0 run, Chrome 1,394, WebKit 1,142, Firefox 1,067 but 39 axe scans that crash it. M

## Next, in order

1. **Data grid: filters and saved views.** A filter bar with typed operators, saved views,
   and agents setting a filter by name. M
2. **Emoji picker, draggable tabs and a media player.** Reactions in chat, IDE tabs that
   reorder, and a player whose scrubber snaps to chapters, beside Studio. M each
3. **Locale packs.** Every component's and kit's built-in words translated, with
   right-to-left tested packs for the main languages. UI SDK ships none. M
4. **Theme import and exports.** Bring in a tweakcn or shadcn/ui preset, with contrast
   repair; export to Tailwind `@theme`, Figma variables and DESIGN.md. S
5. **Data grid: remote rows, tree rows and detail rows.** Server sort, filter and cursor
   paging. M–L
6. **App shell variants.** Menus that fly out when the sidebar is collapsed, drill-down, a
   double sidebar, a top bar. M
7. **More templates.** Travel booking, profile, helpdesk tickets and a file manager. S each
8. **Light and dark in every skin, and the Print skin.** Light Blueprint and Studio first
   ([#1](https://github.com/superzero11/uiset/issues/1)), then a dark Ink and a light Phosphor;
   Print (Swiss and letterpress type), like Cockpit and Paper later, comes in both. M–L
9. **SaaS console screens.** Team and roles, API keys and webhooks, an audit log, usage,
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
tests for what it changes pass: on 0.1.0-beta.20 from 0.8.0. Problems we find go upstream
with a test that shows them. Open now: [#780](https://github.com/vercel-labs/ui/issues/780) (a
wheel in a drawer in WebKit), [#905](https://github.com/vercel-labs/ui/issues/905) (a tree
reorder that knows which items take children), [#927](https://github.com/vercel-labs/ui/issues/927)
(a scroll area that stops following after a sub-pixel move), [#928](https://github.com/vercel-labs/ui/issues/928)
(a press lost while a modal closes; fixed in beta.20) and [#1672](https://github.com/vercel-labs/ui/issues/1672)
(Solid's controlled toggle group draws a toggle twice per press). Closed upstream: [#1570](https://github.com/vercel-labs/ui/issues/1570)
(a `labels` property that isn't the DOM's broke the agent's snapshot). Fixed in beta.14:
[#929](https://github.com/vercel-labs/ui/issues/929) (a closing popup still counted by the
agent bridge). Fixed in beta.12 and beta.13: #848, #856, #857, #887 and #888 (in HISTORY.md).

## Waiting on others

- [bytefer/awesome-shadcn-ui#61](https://github.com/bytefer/awesome-shadcn-ui/pull/61), quiet
  since 2026-11-16. birobirobiro/awesome-shadcn-ui listed UISet on 2026-11-18, and
  registry.directory on 2026-11-28.

## Shipped so far

The root and five skins with sound and haptics; all 55 UI SDK components styled, plus app
frame, data display and form parts, and the small ones from UI SDK's showcase (scroll edge
fades, radio cards, rings, a textarea's count, password rules, a confirm button); a
sortable list and a sortable tree, and files dragged into folders in the IDE; fourteen
kits (chat, rich text, data grid, charts, board, scheduler, canvas, IDE, mobile, terminal,
Studio, Agent Console, payments, address); twelve page templates; Web Components for every kit
and template; a schema form agents fill by field name; [agent-check](./agent-check.md),
which scores whether agents can use a page; and the theme generator.

## What we won't do

- Copy the look of a real product or brand. Every skin is an original design.
- Put a second UI library underneath. Behavior always comes from UI SDK.
- Use "Vercel" in a product name. UISet is a community project, not affiliated with Vercel.

## Asking for things

Ask for a component, kit or template, or share what you're building, in
[Discussions](https://github.com/superzero11/uiset/discussions); report a bug as an
[issue](https://github.com/superzero11/uiset/issues). Kits and templates that many people
need come first.
