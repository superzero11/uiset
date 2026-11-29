# Solid

UISet for Solid 2 is `@uiset/solid`: UISet's skins, components, kits and templates written
in Solid, on UI SDK's Solid components (`@ui-sdk/solid`). It shares its stylesheet and its
logic with the React registry and the Web Components build, so an item looks and behaves the
same in all three, agents included.

**A preview, from 0.8.0.** It has everything React has, tested the same way, and it's on
npm beside `@uiset/web`, at the same version. It stays a preview while Solid 2, UI SDK's
Solid components and Solid's testing library are this new: tell us what doesn't work in
your app ([issues](https://github.com/superzero11/uiset/issues)). Solid 1 apps use the
[Web Components build](./web-components.md#vue-svelte-and-solid). In it:

- The `UISet` root, with the five skins, the key color, Base's light and dark, motion, sound
  and haptics.
- UI SDK's 55 components, with UISet's defaults where React has them: a switch brings its
  thumb, a select trigger its value, a number input its named step buttons, a slider a thumb
  for each value.
- UISet's own parts: alert, avatar group, badge and count badge, breadcrumbs, card, confirm
  and copy buttons, description and item lists, empty state, keyboard keys, page header,
  password rules, radio cards, scroll box, search field, skeleton and loading, spinner,
  stepper, textarea count and toaster.
- The charts: line, bar, scatter, heatmap and segmented bar on one frame (legend, Chart and
  Table, keyboard, agents), the sparkline and the stat.
- The motion pieces: number ticker, text reveal, thinking and crossfade, each moving its
  skin's way.
- The inputs: tag input, phone input, masked input (cards, expiry, codes, IBANs, amounts,
  patterns) and inline edit, each formatting and checking as React's do, agents included.
- The schema form, from the same `defineForm` definition as React's (steps, review, agents
  filling it by field name, `formTool`), and upload with its queue.
- The table (stacking, sticky headings and columns), the code block with code tabs and the
  package command that every block on a page shares, and the sortable list and tree, by
  pointer, keyboard and agent.
- The chat kit: messages and Markdown answers that stream in place, reasoning, tool calls
  that wait for approval, sources and citations, an agent's turn from AI SDK message parts,
  the composer with commands, mentions, attachments and a queue, the model picker and usage,
  the chat list and the launcher ([Chat](./chat.md#solid)).
- The rich text editor: Markdown as you type, the toolbar, "/" for blocks and "@" for
  people, paste, links, undo, agents writing Markdown, and the read-only view
  ([Rich text](./rich-text.md#solid)).
- The data grid: ten thousand rows virtualized, sorting, filters, grouping, pinned, resizable
  and movable columns, inline editing with lists, copy and paste, CSV, a saved layout and
  agents ([Data grid](./data-grid.md#solid)).
- The board: columns with limits, cards moved by pointer, keyboard and agent with Undo,
  search and a person filter, adding cards, and the card dialog that edits, moves and
  deletes ([Board](./board.md#solid)).
- The scheduler: a week, a day and a month, events drawn, moved and resized by pointer,
  keyboard and agent, the event dialog that keeps the schedule's rules, and room bookings on
  a timeline ([Scheduler](./scheduler.md#solid)).
- The canvas: nodes and wires to pan, zoom, move, select and wire by pointer, keyboard and
  agent, the minimap, the toolbar with undo, and the inspector ([Canvas](./canvas.md#solid)).
- The IDE, and its app template: the file tree with version control marks and file drags,
  tabs, the code editor with syntax colors and its own undo, the command palette, problems
  and the status bar ([IDE](./ide.md#solid)).
- The mobile kit: rows that swipe aside to their actions, with a menu for screen readers, pull
  to refresh, wheel pickers and the time wheel, bottom sheets with snap points, the action
  sheet, the app bar and the tab bar ([Mobile](./mobile.md#solid)).
- The terminal: ANSI colors kept readable in every skin, links, commands that stream with
  progress lines, history, Tab completion, Ctrl+C and Ctrl+L, and agent actions
  ([Terminal](./terminal.md#solid)).
- Studio: knobs, a fader, a level meter, a step sequencer and a patch bay whose cables patch by
  pointer, keyboard and agent ([Studio](./studio-kit.md#solid)).
- The Agent Console: the console, its steps, the approval cards above the agent's dialogs, the
  activity with one Undo, and what the agent sees ([Agent Console](./agent-console.md#solid)).
- Payments: payment methods as cards, card and bank fields, an order summary with a discount
  code, and a Pay button an agent can't press without a person ([Payments](./payments.md#solid)).
- Address: fields that follow their country for 252 countries, filled by autofill or by an
  agent in one step ([Address](./address.md#solid)).
- The app shell: a sidebar that collapses to icons with Mod+B and remembers it, and a drawer
  on narrow screens ([App shell](./app-shell.md#solid)).
- Every template: checkout, invoice, pricing, auth, settings, the dashboard, admin, the
  inbox, the chat app, the project board and the calendar app, beside the IDE's
  ([Templates in Solid](./templates.md#solid)).

Each component's docs page has its example in Solid under the Solid tab.

## Install

Solid 2 only: `solid-js` and `@solidjs/web` 2.0 or later. For a new app, run Solid's starter
and choose Solid 2.0:

```bash
npm init solid@latest
```

Then add UISet, with UI SDK's Solid components and its core at the version UISet pins:

```bash
npm install @uiset/solid @ui-sdk/solid@0.1.0-beta.20 @ui-sdk/core@0.1.0-beta.20
```

UISet pins UI SDK exactly, so install those two at that version. With Vite, leave
`@ui-sdk/core` out of pre-bundling, as UI SDK's Solid docs say: a second copy of it makes
UI SDK's components throw in development. With Solid's start mode, rendered on the server:

```ts
// vite.config.ts
import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [solid({ start: true, ssr: true })],
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
})
```

Solid's Vite plugin compiles `@uiset/solid` with your app, from its source (the `solid`
export condition), and each item brings its own styles. A tool that doesn't know that
condition, like esbuild alone, takes the compiled build instead: import
`@uiset/solid/uiset.css` once, and render on the client, since a compiled build can't
hydrate a server's HTML.

## Components

Each item is its own entry, named as in the React registry, with the same parts:

```tsx
import { Button, ConfirmButton } from "@uiset/solid/button"
import { Field, FieldLabel, Input } from "@uiset/solid/field"
import { Switch } from "@uiset/solid/switch"
```

Props follow UI SDK's Solid components: `class`, not `className`, and lowercase HTML
attributes (`maxlength`, `autocomplete`) on the element a part renders. A UI SDK option keeps
its name, like a password input's `autoComplete`. A part's `render` takes a function,
`render={(props) => <a href="/ada" {...props} />}`, and children may be a function of the
part's state.

## The root

Wrap the app, or any part of it, in `UISet`. Importing it brings UISet's stylesheet; skins
set their colors on the root, so roots nest without leaking.

```tsx
import { createSignal } from "solid-js"
import { UISet, type Skin } from "@uiset/solid"

function App() {
  const [skin, setSkin] = createSignal<Skin>("base")
  return (
    <UISet skin={skin()} theme="system" sound>
      <Settings onSkinChange={setSkin} />
    </UISet>
  )
}
```

It takes the React root's props: `skin`, `keyColor` (`{ l, c, h }`, Base's accent), `theme`
(`"light"`, `"dark"` or `"system"`, for Base and generated skins; Blueprint, Studio and
Phosphor are dark, and Ink is light, whatever `theme` says), `motion` (`"reduce"` keeps
fades and moves nothing), `sound` and `haptics`, and any `div` attribute. As everywhere in
Solid 2, pass values (`skin={skin()}`), not the signal; the root follows them as they change.

UI SDK's own Solid components inside the root take its look already, because UISet styles
their `data-slot` parts. Sound and haptics follow them through UI SDK's `observe()`.

## Agents

UI SDK's agent bridge for Solid sees everything inside the root by the names people see:

```ts
import { createAgent } from "@ui-sdk/solid/agent"

const agent = createAgent()
await agent.act({ steps: [{ ref: "Save", action: "press" }] })
```

## Server rendering

`@uiset/solid` serves its source to Solid's compiler (the `solid` export condition), so
Solid's start mode (`ssr: true`) renders it on the server and hydrates it like your own
components. Every item
renders with `@solidjs/web`'s `renderToString` too, with no asset manifest: a part that loads
its code later, like a schema form's phone field, draws a plain field on the server and
while the page hydrates, then swaps in once its code is in.
