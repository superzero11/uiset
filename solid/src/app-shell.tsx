import { Dynamic, type JSX } from "@solidjs/web"
import { createLocalStorage, createPreference } from "@ui-sdk/core"
import { Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "@ui-sdk/solid/drawer"
import { Preferences, usePreference } from "@ui-sdk/solid/preferences"
import { useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts"
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip"
import { createContext, createMemo, createSignal, createUniqueId, onSettled, Show, untrack, useContext } from "solid-js"
import { Button } from "./button"
import { Icon } from "./shell/icons"
import "../../registry/uiset/ui/shell/shell.css"

// The app shell in Solid, as React's: the sidebar's state is the same remembered preference
// (`uiset-sidebar`), so a page in either keeps the person's choice.

const sidebar = createPreference({
  values: ["expanded", "collapsed"],
  defaultValue: "expanded",
  attribute: "data-sidebar",
  storage: createLocalStorage("uiset-sidebar"),
})

/** Whether the screen is narrower than `width`. False on the server and in the first draw, so both match. */
function createNarrow(width: string) {
  const [narrow, setNarrow] = createSignal(false, { ownedWrite: true })
  onSettled(() => {
    const query = matchMedia(`(max-width: ${width})`)
    const update = () => setNarrow(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  })
  return narrow
}

// An AppShell inside another (a template shown in an app's own shell) leaves Mod+B to the outer
// one: both toggle the same remembered sidebar, and UI SDK warns about a shortcut registered twice.
const InShell = createContext(false)

/**
 * A sidebar layout. On wide screens the sidebar collapses to icons (Mod+B, remembered); on
 * narrow ones it moves into a drawer opened from the header.
 */
function AppShell(props: {
  brand?: JSX.Element
  sidebar: JSX.Element
  header?: JSX.Element
  children: JSX.Element
  label?: string
  narrowBelow?: string
  contentElement?: "main" | "div"
}) {
  const narrow = createNarrow(untrack(() => props.narrowBelow ?? "48rem"))
  const state = usePreference(sidebar)
  const expanded = () => state().value === "expanded"
  const toggle = () => sidebar.set(expanded() ? "collapsed" : "expanded")
  const nested = useContext(InShell)
  useShortcut(() => (narrow() || nested ? null : "mod+b"), toggle, { description: "Collapse or expand the sidebar" })
  const hint = useShortcutHint("mod+b")
  const label = () => props.label ?? "Navigation"
  // Read once: a JSX prop builds its elements each time it's read, and the header is both
  // tested and drawn.
  const header = createMemo(() => props.header)

  return (
    <InShell value={true}>
      <Preferences preferences={[sidebar]}>
        <div class="app-shell" data-narrow={narrow() ? "" : undefined}>
          <Show when={!narrow()}>
            <aside class="app-sidebar" aria-label={label()}>
              <div class="app-sidebar-top">
                <div class="app-brand">{props.brand}</div>
                <Button variant="ghost" class="app-sidebar-toggle" aria-label={expanded() ? "Collapse sidebar" : "Expand sidebar"} aria-keyshortcuts={hint.ariaKeyshortcuts()} onClick={toggle}>
                  <Icon name="sidebar" />
                </Button>
              </div>
              {props.sidebar}
            </aside>
          </Show>
          <div class="app-main">
            <Show when={header() || narrow()}>
              <header class="app-header">
                <Show when={narrow()}>
                  <Drawer side="start">
                    <DrawerTrigger class="app-menu-button" aria-label="Open navigation">
                      <Icon name="menu" />
                    </DrawerTrigger>
                    <DrawerBackdrop />
                    <DrawerContent class="app-drawer">
                      <div class="app-sidebar-top">
                        <DrawerTitle class="app-brand">{props.brand ?? label()}</DrawerTitle>
                        <DrawerClose aria-label="Close navigation" class="app-sidebar-toggle">
                          <Icon name="close" />
                        </DrawerClose>
                      </div>
                      {props.sidebar}
                    </DrawerContent>
                  </Drawer>
                </Show>
                {header()}
              </header>
            </Show>
            <Dynamic component={props.contentElement ?? "main"} class="app-content">
              {props.children}
            </Dynamic>
          </div>
        </div>
      </Preferences>
    </InShell>
  )
}

function SidebarNav(props: { label?: string; children: JSX.Element }) {
  return (
    <nav aria-label={props.label ?? "Sections"} class="sidebar-nav">
      {props.children}
    </nav>
  )
}

function SidebarGroup(props: { title?: string; children: JSX.Element }) {
  const id = createUniqueId()
  return (
    <div class="sidebar-group">
      <Show when={props.title}>
        <p id={id} class="sidebar-group-title">
          {props.title}
        </p>
      </Show>
      <ul aria-labelledby={props.title ? id : undefined}>{props.children}</ul>
    </div>
  )
}

/** A link in the sidebar. Its tooltip only shows while the sidebar is collapsed to icons. */
function SidebarItem(props: { href: string; icon?: JSX.Element; current?: boolean; badge?: JSX.Element; children: string }) {
  return (
    <li>
      <Tooltip>
        <TooltipTrigger render={(part: JSX.HTMLAttributes<HTMLAnchorElement>) => <a {...part} href={props.href} class="sidebar-link" aria-current={props.current ? "page" : undefined} />}>
          {/* Show hands its child the value it tested, so the icon and badge are built once. */}
          <Show when={props.icon}>{(icon) => <span class="sidebar-icon">{icon()}</span>}</Show>
          <span class="sidebar-label">{props.children}</span>
          <Show when={props.badge}>
            {(badge) => (
              <>
                <span class="uiset-visually-hidden">, </span>
                <span class="sidebar-badge">{badge()}</span>
              </>
            )}
          </Show>
        </TooltipTrigger>
        {/* It only repeats the link's name, and a closed tooltip takes its trigger's name for
            agents (vercel-labs/ui#604): hidden from them, so the name finds one component. */}
        <TooltipContent side="right" class="sidebar-tooltip" data-agent-hidden="">
          {props.children}
        </TooltipContent>
      </Tooltip>
    </li>
  )
}

export { AppShell, SidebarGroup, SidebarItem, SidebarNav }
