import type { JSX } from "@solidjs/web"
import { createSignal } from "solid-js"
import { Button } from "@ui-sdk/solid/button"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import { Input } from "@ui-sdk/solid/input"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/solid/segmented-control"
import { Switch, SwitchThumb } from "@ui-sdk/solid/switch"
import { IdeTemplate } from "../../src/templates/ide-app"
import { Toaster } from "../../src/toast"
import { UISet, type Skin } from "../../src/uiset"
import { Components } from "../components-page"
import { DemoPage } from "../demo-page"
import BoardExample from "../examples/board"
import CanvasExample from "../examples/canvas"
import MobileExample from "../examples/mobile"
import TerminalExample from "../examples/terminal"
import { StudioDevice } from "../kits/studio-device"
import { ConsoleDemo } from "../kits/console-demo"
import { ProjectSettings } from "../kits/project-settings"
import { PaymentsDemo } from "../kits/payments-demo"
import { AddressDemo } from "../kits/address-demo"
import AppShellExample from "../examples/app-shell"
import { TemplateFrame, templates } from "../templates"
import SchedulerTimelineExample from "../examples/scheduler-timeline"
import { ChatDemo } from "../kits/chat-demo"
import { EditorDemo } from "../kits/editor-demo"
import { GridDemo } from "../kits/grid-demo"
import { SchedulerDemo } from "../kits/scheduler-demo"
import "../kits.css"
import "../examples.css"
import "../demo.css"

// Pages the server renders and the browser hydrates (/ssr/<name>). Each item adds its own as
// it comes to Solid, so its hydration is checked in a real browser.

function Root() {
  const [skin, setSkin] = createSignal<Skin>("base")
  const [saved, setSaved] = createSignal(0)
  return (
    <UISet skin={skin()} class="solid-demo-root" keyColor={{ l: 0.55, c: 0.18, h: 265 }}>
      <main class="web-demo">
        <h1>The root, server-rendered</h1>
        <SegmentedControl value={skin()} onValueChange={(value) => setSkin(value as Skin)} aria-label="Skin">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="base">Base</SegmentedControlItem>
          <SegmentedControlItem value="ink">Ink</SegmentedControlItem>
        </SegmentedControl>
        <Field>
          <FieldLabel>Workspace name</FieldLabel>
          <Input placeholder="Acme" />
        </Field>
        <label class="web-row">
          <Switch>
            <SwitchThumb />
          </Switch>
          Email me a weekly summary
        </label>
        <Button onClick={() => setSaved((n) => n + 1)}>Save</Button>
        <p role="status">{saved() ? `Saved ${saved()} ${saved() === 1 ? "time" : "times"}` : "Not saved"}</p>
      </main>
    </UISet>
  )
}

function Chat() {
  return (
    <DemoPage title="Chat in Solid" description="The chat kit, rendered on the server.">
      <div class="chat-stage">
        <ChatDemo />
      </div>
    </DemoPage>
  )
}

function RichText() {
  return (
    <DemoPage title="Rich text in Solid" description="The rich text kit, rendered on the server.">
      <div class="rich-text-stage">
        <EditorDemo />
      </div>
    </DemoPage>
  )
}

function Grid() {
  return (
    <DemoPage title="Data grid in Solid" description="The data grid kit, rendered on the server.">
      <div class="grid-stage">
        <GridDemo />
      </div>
    </DemoPage>
  )
}

function Board() {
  return (
    <DemoPage title="Board in Solid" description="The board kit, rendered on the server.">
      <div class="board-stage">
        <BoardExample />
      </div>
      <Toaster />
    </DemoPage>
  )
}

function Scheduler() {
  return (
    <DemoPage title="Scheduler in Solid" description="The scheduler kit, rendered on the server.">
      <section class="scheduler-stage" aria-labelledby="scheduler-week">
        <h2 id="scheduler-week">Team calendar</h2>
        <SchedulerDemo />
      </section>
      <section class="scheduler-stage" aria-labelledby="scheduler-rooms">
        <h2 id="scheduler-rooms">Room bookings</h2>
        <SchedulerTimelineExample />
      </section>
      <Toaster />
    </DemoPage>
  )
}

function CanvasPage() {
  return (
    <DemoPage title="Canvas in Solid" description="The canvas kit, rendered on the server.">
      <div class="canvas-stage">
        <CanvasExample />
      </div>
    </DemoPage>
  )
}

function IdePage() {
  return (
    <DemoPage title="IDE in Solid" description="The IDE kit, rendered on the server.">
      <div class="ide-stage">
        <IdeTemplate headingLevel={2} />
      </div>
    </DemoPage>
  )
}

function MobilePage() {
  return (
    <DemoPage title="Mobile in Solid" description="The mobile kit, rendered on the server.">
      <div class="mobile-stage">
        <MobileExample />
      </div>
      <Toaster />
    </DemoPage>
  )
}

function TerminalPage() {
  return (
    <DemoPage title="Terminal in Solid" description="The terminal kit, rendered on the server.">
      <div class="terminal-stage">
        <TerminalExample />
      </div>
    </DemoPage>
  )
}

function StudioPage() {
  return (
    <DemoPage sound title="Studio in Solid" description="The Studio kit, rendered on the server.">
      <div class="studio-stage">
        <StudioDevice />
      </div>
    </DemoPage>
  )
}

function ConsolePage() {
  return (
    <DemoPage title="Agent Console in Solid" description="The Agent Console kit, rendered on the server.">
      <div class="console-stage">
        <div class="console-target">
          <ProjectSettings />
        </div>
        <ConsoleDemo />
      </div>
    </DemoPage>
  )
}

function PaymentsPage() {
  return (
    <DemoPage title="Payments in Solid" description="The Payments kit, rendered on the server.">
      <div class="payments-stage">
        <PaymentsDemo />
      </div>
      <Toaster />
    </DemoPage>
  )
}

function AddressPage() {
  return (
    <DemoPage title="Address in Solid" description="The Address kit, rendered on the server.">
      <div class="address-stage">
        <AddressDemo />
      </div>
      <Toaster />
    </DemoPage>
  )
}

function AppShellPage() {
  return (
    <DemoPage title="App shell in Solid" description="The App shell kit, rendered on the server.">
      <div class="app-shell-stage">
        <AppShellExample />
      </div>
    </DemoPage>
  )
}

const pages: Record<string, () => JSX.Element> = {
  root: Root,
  components: Components,
  chat: Chat,
  "rich-text": RichText,
  "data-grid": Grid,
  board: Board,
  scheduler: Scheduler,
  canvas: CanvasPage,
  ide: IdePage,
  mobile: MobilePage,
  terminal: TerminalPage,
  studio: StudioPage,
  "agent-console": ConsolePage,
  payments: PaymentsPage,
  address: AddressPage,
  "app-shell": AppShellPage,
  ...Object.fromEntries(Object.keys(templates).map((id) => [id, () => <TemplateFrame id={id} server />])),
}

export { pages }
