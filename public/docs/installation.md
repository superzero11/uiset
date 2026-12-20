# Installation

UISet installs with the shadcn CLI, one item at a time, into your project's components
folder. You need React 19 and a project the shadcn CLI can write to.

## With the shadcn CLI

### 1. Set up the project

If your project already uses shadcn/ui, skip this step, and if it has shadcn/ui's components,
add UISet [beside them](#beside-shadcnuis-components). Otherwise run `init` once; it
writes `components.json`, which tells the CLI where components go and what `@/` means.

```bash
npx shadcn@latest init
```

UISet doesn't need Tailwind, and works beside it ([With Tailwind CSS](#with-tailwind-css)).

### 2. Add the root

The root brings the tokens, the five skins, sound and haptics, and installs UI SDK's packages
(`@ui-sdk/core` and `@ui-sdk/react`) at the version UISet is tested with.

```bash
npx shadcn@latest add @uiset/uiset
```

npm records them with a `^`, which lets a later UI SDK beta in. Pin the version the root
installed: `npm install --save-exact @ui-sdk/core@<version> @ui-sdk/react@<version>`.

### 3. Wrap your app

```tsx
import { UISet } from "@/components/ui/uiset"

export function App() {
  return (
    <UISet skin="base">
      <Routes />
    </UISet>
  )
}
```

Every UISet and UI SDK component inside a root takes the skin, and nothing outside it does:
UISet's styles, UI SDK's default look included, stay in its roots. With a shadcn/ui theme
on the page, the base skin uses its colors and radius. Without one, it's black and white; for a color, pass `keyColor={{ l: 0.5, c: 0.19, h: 268 }}` or make a theme in the
[theme generator](/themes/generator).

### With Tailwind CSS

Nothing to set up for Tailwind CSS 4. On a page with Tailwind's layers, UISet puts its own
between Tailwind's `base` and `components`: Tailwind's reset doesn't touch UISet's controls,
and your utility classes still win over UISet's styles. An older copy of the root (one
without `components/ui/uiset/layers.ts`) doesn't do this; add the root again with
`--overwrite`.

On a server-rendered page, as in Next.js, UISet sets that order when the page hydrates. For
the first paint to have it too, import your global stylesheet before any UISet component, as
Next.js and Vite apps usually do, and put this line at the top of it, before
`@import "tailwindcss";`:

```css
@layer theme, base, uiset, components, utilities;
```

### 4. Add what you need

```bash
npx shadcn@latest add @uiset/button @uiset/field @uiset/data-grid
```

Each item lands in `components/ui/` and brings the items it depends on. Every docs page
has the command for its item, for pnpm, npm, yarn and bun.

### Addresses

`@uiset` is UISet's namespace in shadcn's registry directory, so the CLI finds
`@uiset/<item>` at `https://uiset.dev/r/<item>.json` with no setup. Two other addresses
reach the same items: the GitHub repository, and the site's URL for each.

```bash
npx shadcn@latest add superzero11/uiset/data-grid
npx shadcn@latest add https://uiset.dev/r/data-grid.json
```

### Beside shadcn/ui's components

shadcn/ui's components live in `components/ui` too, and 41 of UISet's items share a file
name with them (`button.tsx`, `select.tsx`, `dialog.tsx`…). In a project that has them, such
as one made with `npx shadcn@latest init --base ui-sdk`, take UISet from its second address,
which puts every file in `components/uiset/`. Add it to `components.json`:

```json
{
  "registries": {
    "@uiset": "https://uiset.dev/r/beside/{name}.json"
  }
}
```

The command on every docs page then works as it is, and leaves shadcn/ui's files alone:

```bash
npx shadcn@latest add @uiset/uiset @uiset/data-grid
```

Import UISet's parts from `components/uiset`, where the docs' examples say `components/ui`:

```tsx
import { Button } from "@/components/ui/button"
import { UISet } from "@/components/uiset/uiset"
import { DataGrid } from "@/components/uiset/data-grid"
```

You can wrap the whole app. shadcn/ui's components are UI SDK components too, and inside a
root they keep their own look: UISet leaves a button that brings its own classes alone, and
where their classes leave something unset, UI SDK's defaults fill it (a pointer cursor, a
slider's height, tab spacing). To keep them exactly as shadcn/ui draws them, wrap only the
parts made of UISet; a page can have as many roots as it needs. With shadcn/ui's theme on the
page, the base skin takes its colors and radius, so the two look like one app.

```tsx
<header>
  <Button>New order</Button> {/* shadcn/ui's, outside the root */}
</header>
<UISet skin="base">
  <DataGrid label="Orders" rows={orders} columns={columns} getRowId={(o) => o.id} />
</UISet>
```

In an app without server components, the CLI sometimes asks to overwrite
one of UISet's own files in `components/uiset`: it keeps `"use client"` in one copy and drops
it from another. Either answer is fine.

## Fonts

The base skin uses your app's fonts. The themed skins name the faces they were drawn for
and fall back to system fonts without them. Load the ones you use, from Google Fonts or
your own files:

| Skin        | Faces                           |
| ----------- | ------------------------------- |
| `blueprint` | Barlow Semi Condensed           |
| `studio`    | Saira Semi Condensed            |
| `phosphor`  | Spline Sans Mono                |
| `ink`       | Literata, Atkinson Hyperlegible |

## Web Components

For Vue, Svelte, Solid, Angular or plain HTML, use the Web Components build: one module and
one stylesheet, with UI SDK as a peer. Solid 2 also has its own package, written in Solid:
`@uiset/solid`, a preview ([Solid](./solid.md)); this build suits Solid 1.

```bash
npm install @uiset/web @ui-sdk/web
```

pnpm resolves UI SDK's `latest` tag, which can be another beta than the one UISet pins, so
name the versions there:

```bash
pnpm add @uiset/web @ui-sdk/web@0.1.0-beta.26 @ui-sdk/core@0.1.0-beta.26
```

```html
<link rel="stylesheet" href="node_modules/@uiset/web/dist/uiset.css" />
<script type="module">
  import "@uiset/web"
</script>

<uiset-root skin="base">
  <uiset-data-grid label="Orders"></uiset-data-grid>
</uiset-root>
```

With a bundler, import the stylesheet instead: `import "@uiset/web/uiset.css"`. The package
ships its TypeScript types. See [Web Components](./web-components.md) for every element, and
the [Vue](./vue.md) and [Svelte](./svelte.md) guides for those frameworks.

## Check it works

Render a button inside the root and tab to it: it should show the skin's focus ring. If it
looks unstyled, the root isn't around it, or `uiset.css` (imported by `uiset.tsx`) didn't
load.

## Updating

Run the same `add` command again with `--overwrite` to take a newer version of an item.
Your changes to that file are replaced, so commit first and compare.
