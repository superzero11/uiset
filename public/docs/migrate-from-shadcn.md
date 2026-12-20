# Coming from shadcn/ui

UISet installs with the same CLI into the same folder, and its base skin adopts your
shadcn theme. What changes is underneath: components are UI SDK's, so keyboard, focus,
screen reader and agent behavior come built in, and the API follows UI SDK's.

## Moving an app over

If a coding agent is doing the move, give it the [Agent migration recipe](./agent-migration.md):
the same steps, written for an agent, with a check after each one.

To move without replacing anything, put UISet [beside shadcn/ui's components](./installation.md#beside-shadcnuis-components)
instead: UISet's files land in `components/uiset/`, shadcn/ui's stay in `components/ui/`,
and a screen moves over when its imports do. The steps below replace them in place.

1. **Commit first.** UISet items have the same file names as shadcn's
   (`components/ui/button.tsx`), and the CLI asks before it overwrites one.
2. **Add the root** and wrap the app. Your theme variables are picked up as they are:

   ```bash
   npx shadcn@latest add @uiset/uiset
   ```

   ```tsx
   <UISet skin="base">
     <App />
   </UISet>
   ```

   Tailwind CSS 4 needs no setup; for server rendering there's one optional line
   ([With Tailwind CSS](./installation.md#with-tailwind-css)).

3. **Replace components one at a time.** Move the shadcn files that import shadcn's button
   (dialog, alert-dialog, sheet, calendar, pagination) before the button itself: UISet's
   button has no `buttonVariants` and none of shadcn's sizes, so replacing it first breaks
   them. Leaves like badge, input and checkbox can go at any time. With that order the app
   keeps building between steps.
4. **Run your tests.** Selectors by role and name keep working; selectors on Radix's
   `data-state` need the UI SDK attributes below.

## What maps to what

| shadcn/ui            | UISet item        | Notes                                                                 |
| -------------------- | ----------------- | --------------------------------------------------------------------- |
| Button               | `button`          | `variant`: `solid` (default), `outline`, `ghost`; no `size` and no `buttonVariants` |
| Input, Label, Form   | `field`           | `Field`, `FieldLabel`, `Input`, `FieldDescription`, `FieldError`; native forms, no form library needed |
| Select               | `select`          | `SelectTrigger` shows the chosen value by itself; `SelectLabel` names it; `placeholder` goes on `Select`; `onValueChange` passes `string \| null` |
| DropdownMenu         | `menu`            | `Menu`, `MenuTrigger`, `MenuContent`, `MenuItem`; handle `onAction` on the menu |
| Dialog               | `dialog`          | `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogClose`; no Header or Footer parts, use your own markup; `DialogBackdrop` dims the page |
| AlertDialog          | `alert-dialog`    | `AlertDialogClose` for both buttons (`value="confirm"` on the confirming one), `AlertDialogBackdrop`; no Header, Footer, Action or Cancel |
| Sheet                | `drawer`          | `Drawer`, with snap points and a handle; `side` goes on `Drawer`       |
| Popover, Tooltip, HoverCard | `popover`, `tooltip`, `hover-card` | Same idea, UI SDK's parts            |
| Tabs                 | `tabs`            | `TabsTab` for TabsTrigger, `TabsPanel` for TabsContent                |
| Accordion            | `accordion`       | `AccordionItem`, `AccordionTrigger`, `AccordionPanel` for AccordionContent |
| Command              | `command`         | `CommandInput`, `CommandList`, `CommandItem`, `CommandEmpty`          |
| Toast (Sonner)       | `toast`           | `toast("Saved", { description })`, with a `ToastRegion` in the app    |
| Checkbox, Switch, Slider, RadioGroup | `checkbox`, `switch`, `slider`, `radio` | Same use; Slider takes a number or an array |
| Calendar, DatePicker | `calendar`, `date-picker` | Values are ISO date strings (`value`, `onValueChange`); plus `date-input` and `time-input` for typed dates |
| Table, DataTable     | `data-grid`       | Sorting, filters, grouping, pinning, editing and virtual rows built in |
| Card, Badge, Alert, Skeleton, Breadcrumb | `card`, `badge`, `alert`, `skeleton`, `breadcrumbs` | See [App frame and data display](./app-shell.md) |
| Sidebar              | `app-shell`       | A sidebar that collapses to icons and becomes a drawer on phones      |
| Chart (Recharts)     | `line-chart`, `bar-chart`, … | No chart library: keyboard-explorable, with a table view    |

Things shadcn/ui doesn't have: the [chat kit](./chat.md), a
[rich text editor](./rich-text.md), [board](./board.md), [scheduler](./scheduler.md),
[canvas](./canvas.md), [IDE](./ide.md), [terminal](./terminal.md), the
[Agent Console](./agent-console.md) and [whole-page templates](./templates.md).

## API differences

- **`asChild` becomes `render`.** `<Button asChild><a href="/">Home</a></Button>` is
  `<Button render={<a href="/" />}>Home</Button>`.
- **State attributes.** Radix's `data-state="open"` and `data-state="checked"` are
  `data-open` and `data-checked` (also `data-pressed`, `data-highlighted`,
  `data-disabled`). Every part has a `data-slot`, like `data-slot="dialog-content"`.
- **Change handlers** are `onValueChange`, `onOpenChange`, `onCheckedChange` and
  `onPressedChange`, with a second `details` argument that says why it changed (a click,
  a key, an agent) and can cancel it.
- **Styling.** UISet ships plain CSS in cascade layers, not Tailwind classes. Tailwind
  keeps working beside it: a class on any part wins over UISet's styles
  ([With Tailwind CSS](./installation.md#with-tailwind-css)).
- **Names for agents.** UI SDK's agent bridge finds controls by their accessible names.
  A control with a visible label is already named; an icon button needs `aria-label`.

## Theme

Nothing to change: the base skin reads `--background`, `--foreground`, `--muted`,
`--muted-foreground`, `--border`, `--input`, `--primary`, `--primary-foreground` and
`--radius`. Without a shadcn theme it's black and white; to set the accent, pass `keyColor`, or try one in the
[theme generator](https://uiset.dev/themes/generator), which also exports shadcn/ui variables. See [Theming](./theming.md).
