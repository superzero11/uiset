import { render, screen, within } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import { afterEach, expect, test } from "vitest"
import { AppShell, SidebarGroup, SidebarItem, SidebarNav } from "@/solid/src/app-shell"
import { UISet } from "@/solid/src/uiset"
import { createSolidBridge, settle } from "./solid-bridge"

// The app shell in Solid (solid/src/app-shell.tsx), with React's assertions
// (tests/unit/shell.test.tsx and app-shell-shortcut.test.tsx).

function setWidth(narrow: boolean) {
  window.matchMedia = ((query: string) => ({ matches: narrow, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
}

afterEach(() => localStorage.clear())

function Shell(props: { label?: string }) {
  return (
    <AppShell
      contentElement="div"
      brand="Acme"
      label={props.label}
      header={<p>Header</p>}
      sidebar={
        <SidebarNav>
          <SidebarGroup title="Workspace">
            <SidebarItem href="#a" current>
              Overview
            </SidebarItem>
            <SidebarItem href="#b" badge={<span>3</span>}>
              Projects
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      }
    >
      <p>Content</p>
    </AppShell>
  )
}

const press = () => userEvent.keyboard("{Control>}b{/Control}")

test("the sidebar collapses with its button and with Mod+B, and remembers", async () => {
  setWidth(false)
  const { container, unmount } = render(() => <Shell />)
  await settle()
  expect(screen.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBe("page")
  expect(screen.getByRole("link", { name: /^Projects/ }).getAttribute("aria-current")).toBeNull()
  // The badge reads after a comma, from text kept for screen readers.
  expect(screen.getByRole("link", { name: /^Projects/ }).textContent).toBe("Projects, 3")
  expect(screen.getByRole("list", { name: "Workspace" })).toBeTruthy()
  const toggle = screen.getByRole("button", { name: "Collapse sidebar" })
  expect(toggle.getAttribute("aria-keyshortcuts")).toMatch(/Control\+B|Meta\+B/)
  await userEvent.click(toggle)
  await settle()
  expect(container.querySelector('[data-sidebar="collapsed"]')).toBeTruthy()
  expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeTruthy()
  await press()
  await settle()
  expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeTruthy()
  await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }))
  await settle()
  expect(localStorage.getItem("uiset-sidebar") ?? "").toContain("collapsed")
  unmount()
  render(() => <Shell />)
  await settle()
  expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeTruthy()
})

test("the sidebar is a named region, and the content is the page's main", async () => {
  setWidth(false)
  render(() => (
    <AppShell sidebar={<p>Nav</p>} label="Site">
      <p>Page</p>
    </AppShell>
  ))
  await settle()
  expect(screen.getByRole("complementary", { name: "Site" })).toBeTruthy()
  expect(within(screen.getByRole("main")).getByText("Page")).toBeTruthy()
  // With no header and a wide screen, there's no header bar.
  expect(document.querySelector(".app-header")).toBeNull()
})

test("on a narrow screen the sidebar moves into a drawer, named by the brand", async () => {
  setWidth(true)
  render(() => <Shell />)
  await settle()
  expect(screen.queryByRole("link", { name: "Overview" })).toBeNull()
  expect(screen.queryByRole("button", { name: /sidebar/ })).toBeNull()
  // Mod+B does nothing here: there's no sidebar to collapse.
  await press()
  await settle()
  expect(localStorage.getItem("uiset-sidebar")).toBeNull()
  await userEvent.click(screen.getByRole("button", { name: "Open navigation" }))
  const drawer = await screen.findByRole("dialog", { name: "Acme" })
  expect(within(drawer).getByRole("link", { name: "Overview" })).toBeTruthy()
  await userEvent.click(within(drawer).getByRole("button", { name: "Close navigation" }))
  await settle(400)
  expect(screen.queryByRole("dialog")).toBeNull()
})

test("on a narrow screen with no header of its own, the shell still has a bar with the menu button", async () => {
  setWidth(true)
  render(() => (
    <AppShell sidebar={<p>Nav</p>}>
      <p>Page</p>
    </AppShell>
  ))
  await settle()
  expect(screen.getByRole("banner").querySelector(".app-menu-button")).toBeTruthy()
  expect(screen.getByRole("button", { name: "Open navigation" })).toBeTruthy()
})

test("a shell inside a shell registers Mod+B once, and it still works", async () => {
  setWidth(false)
  render(() => (
    <UISet>
      <AppShell sidebar={<p>Site</p>}>
        <AppShell sidebar={<p>Template</p>} contentElement="div">
          Page
        </AppShell>
      </AppShell>
    </UISet>
  ))
  await settle()
  const state = () => screen.getAllByRole("button", { name: /^(Collapse|Expand) sidebar$/ }).map((button) => button.getAttribute("aria-label"))
  expect(state()).toEqual(["Collapse sidebar", "Collapse sidebar"])
  await press()
  await settle()
  // One remembered sidebar: both follow it.
  expect(state()).toEqual(["Expand sidebar", "Expand sidebar"])
})

test("an agent sees the collapse button, and no tooltip that repeats a link's name", async () => {
  setWidth(false)
  render(() => <Shell />)
  const bridge = createSolidBridge()
  await settle()
  // As React's shell: the sidebar's tooltips are hidden from agents, so a link's name never
  // finds a second component.
  expect(bridge.agent.snapshot().filter((entry) => !entry.offPage).map((entry) => entry.label)).toEqual(["Collapse sidebar"])
  expect((await bridge.press("Collapse sidebar")).ok).toBe(true)
  await settle()
  expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeTruthy()
})
