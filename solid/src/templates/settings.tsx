import type { JSX } from "@solidjs/web"
import { inputHints, type InputHintKind } from "@ui-sdk/core"
import { createContext, createSignal, flush, For, Show, useContext } from "solid-js"
import { day, money, notificationGroups, sample, timezones, usage, type Invoice, type Member } from "../../../registry/uiset/ui/templates/settings-sample"
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from "../alert-dialog"
import { AppShell, SidebarGroup, SidebarItem, SidebarNav } from "../app-shell"
import { Avatar, AvatarFallback } from "../avatar"
import { Badge } from "../badge"
import { Button } from "../button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../card"
import { DataGrid, DataGridSelection, type DataGridColumn } from "../data-grid"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../dialog"
import { Field, FieldDescription, FieldError, FieldLabel, Input } from "../field"
import { Item, ItemList } from "../item-list"
import { Meter, MeterIndicator, MeterTrack, MeterValue } from "../meter"
import { PageHeader } from "../page-header"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "../password-input"
import { ScrollBox } from "../scroll-area"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "../select"
import { Icon } from "../shell/icons"
import { Switch } from "../switch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../tabs"
import { Textarea } from "../textarea"
import { toast } from "../toast"
import "../../../registry/uiset/ui/templates/templates.css"

// The settings template in Solid, as React's (registry/uiset/ui/templates/settings.tsx): six
// tabs from the same sample. Every form hands its FormData to `onSave(section, data)` and says
// so with a toast; buttons that leave the page call `onAction`. Destructive steps ask first,
// and agents need a person's approval for them. Tabs keep their state while you switch.

type SettingsSection = "profile" | "password" | "notifications" | "workspace"
type SettingsAction = "change-photo" | "change-plan" | "add-seats" | "update-card"
type SettingsHandlers = {
  onSave: (section: SettingsSection, data: FormData) => Promise<void> | void
  onAction: (action: SettingsAction) => void
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const fallbackHandlers: SettingsHandlers = {
  onSave: () => wait(400),
  onAction: (action) => toast(`${action.replace("-", " ")}: connect onAction to your billing portal`),
}
const Handlers = createContext<SettingsHandlers>(fallbackHandlers)

/** UI SDK's input hints as Solid writes attributes: `autocomplete`, not `autoComplete`. */
const hints = (kind: InputHintKind) =>
  Object.fromEntries(Object.entries(inputHints(kind)).map(([key, value]) => [key.toLowerCase(), value])) as Pick<
    JSX.InputHTMLAttributes<HTMLInputElement>,
    "autocomplete" | "inputmode" | "enterkeyhint" | "autocapitalize" | "spellcheck"
  >

function Section(props: { title: string; description?: JSX.Element; children: JSX.Element }) {
  return (
    <section class="settings-section" aria-label={props.title}>
      <div class="settings-section-intro">
        <h2>{props.title}</h2>
        <Show when={props.description}>{(description) => <p>{description()}</p>}</Show>
      </div>
      <div class="settings-section-body">{props.children}</div>
    </section>
  )
}

function createSave(section: SettingsSection, message: string) {
  const handlers = useContext(Handlers)
  const [saving, setSaving] = createSignal(false)
  let busy = false
  const onSubmit = async (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    event.preventDefault()
    if (busy) return
    busy = true
    setSaving(true)
    try {
      await handlers.onSave(section, new FormData(event.currentTarget))
      toast(message)
    } catch {
      toast("Couldn't save. Try again.")
    } finally {
      busy = false
      setSaving(false)
    }
  }
  return { saving, onSubmit }
}

function SaveButton(props: { saving: boolean; children: string }) {
  return (
    <Button type="submit" aria-disabled={props.saving ? "true" : undefined}>
      {props.saving ? "Saving…" : props.children}
    </Button>
  )
}

function ProfileTab() {
  const [bio, setBio] = createSignal(sample.profile.bio)
  const form = createSave("profile", "Profile saved")
  const handlers = useContext(Handlers)
  return (
    <Section title="Profile" description="How you appear to your team.">
      <form class="settings-form" onSubmit={form.onSubmit} aria-label="Profile">
        <div class="settings-avatar-row">
          <Avatar role="img" aria-label={sample.profile.name} class="settings-avatar">
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
          <Button variant="outline" type="button" onClick={() => handlers.onAction("change-photo")}>
            Change photo
          </Button>
        </div>
        <Field name="name">
          <FieldLabel>Full name</FieldLabel>
          <Input required defaultValue={sample.profile.name} {...hints("name")} />
          <FieldError match="valueMissing">Enter your name.</FieldError>
        </Field>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" required defaultValue={sample.profile.email} {...hints("email")} />
          <FieldDescription>
            Used to sign in. <Badge tone="success">Verified</Badge>
          </FieldDescription>
          <FieldError match="valueMissing">Enter your email address.</FieldError>
          <FieldError match="typeMismatch">Enter an email address like ada@example.com.</FieldError>
        </Field>
        <Field name="bio">
          <FieldLabel>Bio</FieldLabel>
          <Textarea maxlength={160} value={bio()} onValueChange={(value: string) => setBio(value)} autoResize />
          <FieldDescription>{bio().length} / 160</FieldDescription>
        </Field>
        <Field name="timezone">
          <Select defaultValue={sample.profile.timezone}>
            <SelectLabel>Time zone</SelectLabel>
            <SelectTrigger />
            <SelectContent>
              <For each={timezones}>{(zone) => <SelectItem value={zone}>{zone.replace("_", " ")}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </Field>
        <div class="settings-actions">
          <SaveButton saving={form.saving()}>Save profile</SaveButton>
        </div>
      </form>
    </Section>
  )
}

function SecurityTab() {
  const [twoStep, setTwoStep] = createSignal(true)
  const [sessions, setSessions] = createSignal(sample.sessions)
  const form = createSave("password", "Password changed")
  let list: HTMLDivElement | undefined
  return (
    <>
      <Section title="Password" description="Use at least 10 characters.">
        <form class="settings-form" onSubmit={form.onSubmit} aria-label="Change password">
          <Field name="current">
            <FieldLabel>Current password</FieldLabel>
            <PasswordInput required autoComplete="current-password" data-agent-secret="">
              <PasswordInputControl />
              <PasswordInputToggle aria-label="Show current password" />
            </PasswordInput>
            <FieldError match="valueMissing">Enter your current password.</FieldError>
          </Field>
          <Field name="next">
            <FieldLabel>New password</FieldLabel>
            <PasswordInput required autoComplete="new-password" data-agent-secret="">
              {/* A pattern too: Solid's password input loses "too short" (UI SDK issue 39). */}
              <PasswordInputControl minlength={10} pattern=".{10,}" />
              <PasswordInputToggle aria-label="Show new password" />
            </PasswordInput>
            <FieldError match="valueMissing">Choose a new password.</FieldError>
            <FieldError match="patternMismatch">Use at least 10 characters.</FieldError>
          </Field>
          <div class="settings-actions">
            <SaveButton saving={form.saving()}>Change password</SaveButton>
          </div>
        </form>
      </Section>
      <Section title="Two-step verification" description="A code from your phone each time you sign in somewhere new.">
        <Field class="settings-switch">
          <FieldLabel>Ask for a code at sign-in</FieldLabel>
          <Switch
            data-agent-confirm={twoStep() ? "Turns off two-step verification" : undefined}
            checked={twoStep()}
            onCheckedChange={(checked: boolean) => {
              setTwoStep(checked)
              toast(checked ? "Two-step verification is on" : "Two-step verification is off")
            }}
          />
        </Field>
      </Section>
      <Section title="Sessions" description="Where you're signed in.">
        <div
          ref={(el: HTMLDivElement) => {
            list = el
          }}
        >
          <ItemList label="Signed-in devices">
            <For each={sessions()} keyed={(s) => s.id}>
              {(s) => (
                <Item
                  title={s().device}
                  description={`${s().where} · ${s().when}`}
                  meta={s().current ? <Badge tone="info">This device</Badge> : undefined}
                  actions={
                    s().current ? undefined : (
                      <Button
                        variant="ghost"
                        data-agent-confirm={`Signs you out on ${s().device}`}
                        onClick={() => {
                          const gone = s()
                          const index = sessions()
                            .filter((x) => !x.current)
                            .findIndex((x) => x.id === gone.id)
                          setSessions((all) => all.filter((x) => x.id !== gone.id))
                          toast(`Signed out of ${gone.device}`)
                          // Focus the next device's button, or the list's heading.
                          flush()
                          const buttons = list?.querySelectorAll<HTMLElement>("button") ?? []
                          ;(buttons[Math.min(index, buttons.length - 1)] ?? list?.closest("section")?.querySelector("h2"))?.focus()
                        }}
                      >
                        Sign out {s().device}
                      </Button>
                    )
                  }
                />
              )}
            </For>
          </ItemList>
        </div>
      </Section>
    </>
  )
}

function NotificationsTab() {
  const form = createSave("notifications", "Notification settings saved")
  return (
    <Section title="Notifications" description="Choose what reaches you, and where.">
      <form class="settings-form" onSubmit={form.onSubmit} aria-label="Notifications">
        <For each={notificationGroups}>
          {(group) => (
            <fieldset class="settings-fieldset">
              <legend>{group.channel}</legend>
              <For each={group.options}>
                {(option) => (
                  <Field name={option.key} class="settings-switch">
                    <FieldLabel>
                      {group.channel}: {option.label}
                    </FieldLabel>
                    <Switch defaultChecked={option.on} />
                  </Field>
                )}
              </For>
            </fieldset>
          )}
        </For>
        <div class="settings-actions">
          <SaveButton saving={form.saving()}>Save notification settings</SaveButton>
        </div>
      </form>
    </Section>
  )
}

const invoiceColumns: DataGridColumn<Invoice>[] = [
  { id: "id", header: "Invoice", value: (i) => i.id, width: 120 },
  { id: "date", header: "Date", type: "date", value: (i) => i.date, text: (i) => day.format(i.date), width: 140 },
  { id: "amount", header: "Amount", type: "number", value: (i) => i.amount, text: (i) => money.format(i.amount), width: 120 },
  { id: "status", header: "Status", value: (i) => i.status, render: (i) => <Badge tone={i.status === "Paid" ? "success" : "warning"}>{i.status}</Badge>, width: 110 },
]

function BillingTab() {
  const handlers = useContext(Handlers)
  return (
    <>
      <Section title="Plan" description="Billed monthly. Changes take effect right away.">
        <Card class="settings-plan">
          <CardHeader>
            <CardTitle>
              Pro <Badge tone="info">Current plan</Badge>
            </CardTitle>
            <CardDescription>$49 a seat each month, 10 seats.</CardDescription>
          </CardHeader>
          <CardContent>
            <div class="settings-usage">
              <For each={usage}>
                {(u) => (
                  <Meter
                    value={u.value}
                    max={u.max}
                    aria-label={`${u.label} used`}
                    format={(value: number) => `${value.toLocaleString("en-US")} of ${u.max.toLocaleString("en-US")} ${u.unit}`}
                    data-high={u.value / u.max >= 0.75 ? "" : undefined}
                  >
                    {/* Children replace the meter's default parts, so all of them are here, as on the web page. */}
                    <span class="settings-usage-label">{u.label}</span>
                    <MeterValue />
                    <MeterTrack>
                      <MeterIndicator />
                    </MeterTrack>
                  </Meter>
                )}
              </For>
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={() => handlers.onAction("change-plan")}>Change plan</Button>
            <Button variant="ghost" onClick={() => handlers.onAction("add-seats")}>
              Add seats
            </Button>
          </CardFooter>
        </Card>
      </Section>
      <Section title="Payment method">
        <ItemList label="Payment methods">
          <Item
            media={<Icon name="card" />}
            title="Card ending in 4242"
            description="Expires 08/2028"
            actions={
              <Button variant="outline" onClick={() => handlers.onAction("update-card")}>
                Update card
              </Button>
            }
          />
        </ItemList>
      </Section>
      <Section title="Invoices">
        <DataGrid label="Invoices" rows={sample.invoices} columns={invoiceColumns} getRowId={(i) => i.id} defaultSort={[{ column: "date", direction: "descending" }]} height="14rem" locale="en-US" />
      </Section>
    </>
  )
}

const memberColumns: DataGridColumn<Member>[] = [
  { id: "name", header: "Name", value: (m) => m.name, width: 180, hideable: false },
  { id: "email", header: "Email", value: (m) => m.email, width: 220 },
  { id: "role", header: "Role", value: (m) => m.role, options: ["Admin", "Member"], editable: true, width: 120 },
  { id: "active", header: "Last active", value: (m) => m.active, width: 120 },
]

function TeamTab() {
  const [members, setMembers] = createSignal<Member[]>(sample.members)
  const [selected, setSelected] = createSignal<string[]>([])
  const [confirming, setConfirming] = createSignal(false)
  const [inviteError, setInviteError] = createSignal<string | null>(null)
  const [inviteOpen, setInviteOpen] = createSignal(false)
  let grid: HTMLDivElement | undefined
  const chosen = () => members().filter((m) => selected().includes(m.id) && m.role !== "Owner")
  const who = () => (chosen().length === 1 ? chosen()[0]!.name : `${chosen().length} people`)
  return (
    <Section title="Team" description={`${members().length} people in ${sample.workspace}.`}>
      <div class="settings-team-actions">
        <Dialog open={inviteOpen()} onOpenChange={setInviteOpen}>
          <DialogTrigger data-variant="solid">
            <Icon name="plus" />
            Invite people
          </DialogTrigger>
          <DialogBackdrop />
          <DialogContent>
            <DialogTitle>Invite people</DialogTitle>
            <DialogDescription>They'll get an email with a link to join.</DialogDescription>
            <form
              class="settings-form"
              aria-label="Invite people"
              onSubmit={(event) => {
                event.preventDefault()
                const data = new FormData(event.currentTarget)
                const email = String(data.get("invite-email")).trim()
                if (members().some((m) => m.email.toLowerCase() === email.toLowerCase())) {
                  setInviteError(`${email} is already on the team.`)
                  return
                }
                setMembers((all) => [...all, { id: crypto.randomUUID(), name: email.split("@")[0]!, email, role: String(data.get("invite-role")) as Member["role"], active: "Invited" }])
                setInviteOpen(false)
                toast(`Invited ${email}`)
              }}
            >
              <Field name="invite-email" invalid={inviteError() ? true : undefined}>
                <FieldLabel>Email address</FieldLabel>
                <Input type="email" required {...hints("email")} onValueChange={() => setInviteError(null)} />
                <Show when={inviteError()}>{(text) => <FieldError match>{text()}</FieldError>}</Show>
                <FieldError match="valueMissing">Enter an email address.</FieldError>
                <FieldError match="typeMismatch">Enter an email address like grace@example.com.</FieldError>
              </Field>
              <Field name="invite-role">
                <Select defaultValue="Member" name="invite-role">
                  <SelectLabel>Role</SelectLabel>
                  <SelectTrigger />
                  <SelectContent>
                    <SelectItem value="Member">Member</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <div class="settings-actions">
                <DialogClose>Cancel invite</DialogClose>
                <Button type="submit">Send invite</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      {/* Check people in the first column, then remove them; the owner always stays. */}
      <div
        ref={(el: HTMLDivElement) => {
          grid = el
        }}
      >
        <DataGrid
          label="Team members"
          rows={members()}
          columns={memberColumns}
          getRowId={(m) => m.id}
          selectable
          selected={selected()}
          onSelectedChange={setSelected}
          height="16rem"
          locale="en-US"
          onCellEdit={({ rowId, value }) => {
            if (members().find((m) => m.id === rowId)?.role === "Owner") {
              toast("The owner's role can't change. Make someone else owner first.")
              return false
            }
            setMembers((all) => all.map((m) => (m.id === rowId ? { ...m, role: value as Member["role"] } : m)))
            toast("Role changed")
          }}
        >
          <DataGridSelection>
            <Button variant="outline" disabled={!chosen().length} onClick={() => setConfirming(true)}>
              Remove from team
            </Button>
          </DataGridSelection>
        </DataGrid>
      </div>
      {/* Outside the selection bar, which goes away with the selection; focus returns to the grid. */}
      <AlertDialog open={confirming()} onOpenChange={setConfirming}>
        <AlertDialogBackdrop />
        <AlertDialogContent finalFocus={() => grid?.querySelector<HTMLElement>('[role=grid] [tabindex="0"]') ?? undefined}>
          <AlertDialogTitle>Remove {who()} from the team?</AlertDialogTitle>
          <AlertDialogDescription>They lose access right away. You can invite them again later.</AlertDialogDescription>
          <div class="settings-actions">
            <AlertDialogClose>Keep them</AlertDialogClose>
            <AlertDialogClose
              data-variant="solid"
              data-agent-confirm={`Removes ${who()} from the team`}
              onClick={() => {
                const name = who()
                const gone = new Set(chosen().map((m) => m.id))
                setMembers((all) => all.filter((m) => !gone.has(m.id)))
                setSelected([])
                toast(`Removed ${name}`)
              }}
            >
              Remove {who()}
            </AlertDialogClose>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  )
}

function WorkspaceTab(props: { workspace: string }) {
  const [typed, setTyped] = createSignal("")
  const form = createSave("workspace", "Workspace name saved")
  return (
    <>
      <Section title="Workspace" description="The name your team and invoices show.">
        <form class="settings-form" onSubmit={form.onSubmit} aria-label="Workspace name">
          <Field name="workspace-name">
            <FieldLabel>Workspace name</FieldLabel>
            <Input required defaultValue={props.workspace} autocomplete="organization" />
            <FieldError match="valueMissing">Name the workspace.</FieldError>
          </Field>
          <div class="settings-actions">
            <SaveButton saving={form.saving()}>Save workspace name</SaveButton>
          </div>
        </form>
      </Section>
      <Section title="Danger zone" description="This can't be undone.">
        <div class="settings-danger">
          <div>
            <strong>Delete {props.workspace}</strong>
            <p class="settings-muted">Every project, member and invoice goes with it.</p>
          </div>
          <AlertDialog onOpenChange={(open: boolean) => !open && setTyped("")}>
            <AlertDialogTrigger data-variant="destructive">Delete workspace</AlertDialogTrigger>
            <AlertDialogBackdrop />
            <AlertDialogContent>
              <AlertDialogTitle>Delete {props.workspace}?</AlertDialogTitle>
              <AlertDialogDescription>Type the workspace name to confirm. Everything in it is deleted for good.</AlertDialogDescription>
              <Field>
                <FieldLabel>Workspace name to confirm</FieldLabel>
                <Input value={typed()} onValueChange={(value: string) => setTyped(value)} autocomplete="off" />
              </Field>
              <div class="settings-actions">
                <AlertDialogClose>Keep the workspace</AlertDialogClose>
                <AlertDialogClose
                  data-variant="destructive"
                  disabled={typed() !== props.workspace}
                  data-agent-confirm={`Deletes ${props.workspace} and everything in it`}
                  onClick={() => toast(`${props.workspace} is scheduled for deletion`)}
                >
                  Delete forever
                </AlertDialogClose>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </Section>
    </>
  )
}

const tabs = [
  { id: "profile", label: "Profile" },
  { id: "security", label: "Security" },
  { id: "notifications", label: "Notifications" },
  { id: "billing", label: "Billing" },
  { id: "team", label: "Team" },
  { id: "workspace", label: "Workspace" },
] as const

function SettingsTemplate(props: {
  brand?: JSX.Element
  contentElement?: "main" | "div"
  defaultTab?: (typeof tabs)[number]["id"]
  /** Saves a form; reject to show "Couldn't save". */
  onSave?: SettingsHandlers["onSave"]
  /** Buttons that leave the page: change photo, change plan, add seats, update card. */
  onAction?: SettingsHandlers["onAction"]
}) {
  const outer = useContext(Handlers)
  const handlers: SettingsHandlers = {
    onSave: (section, data) => (props.onSave ?? outer.onSave)(section, data),
    onAction: (action) => (props.onAction ?? outer.onAction)(action),
  }
  return (
    <Handlers value={handlers}>
      <AppShell
        label="Settings navigation"
        brand={<span class="template-brand">{props.brand ?? sample.workspace}</span>}
        contentElement={props.contentElement ?? "main"}
        sidebar={
          <SidebarNav label="Settings sections">
            <SidebarGroup title="Store">
              <SidebarItem href="#overview" icon={<Icon name="home" />}>
                Overview
              </SidebarItem>
              <SidebarItem href="#orders" icon={<Icon name="orders" />}>
                Orders
              </SidebarItem>
            </SidebarGroup>
            <SidebarGroup title="Account">
              <SidebarItem href="#settings" current icon={<Icon name="settings" />}>
                Settings
              </SidebarItem>
            </SidebarGroup>
          </SidebarNav>
        }
      >
        <div class="settings">
          <PageHeader title="Settings" description="Your account, your team and how you pay." />
          <Tabs defaultValue={props.defaultTab ?? "profile"}>
            <ScrollBox axis="x" data-frame="none" class="settings-tabs-frame" viewport={{ class: "settings-tabs-scroller", role: "group", "aria-label": "Tabs" }}>
              <TabsList aria-label="Settings sections" class="settings-tabs">
                <For each={tabs}>{(t) => <TabsTab value={t.id}>{t.label}</TabsTab>}</For>
              </TabsList>
            </ScrollBox>
            {/* Kept mounted, so a removed member, an unsaved draft or a sign-out survives a tab switch. */}
            <TabsPanel value="profile" keepMounted>
              <ProfileTab />
            </TabsPanel>
            <TabsPanel value="security" keepMounted>
              <SecurityTab />
            </TabsPanel>
            <TabsPanel value="notifications" keepMounted>
              <NotificationsTab />
            </TabsPanel>
            <TabsPanel value="billing" keepMounted>
              <BillingTab />
            </TabsPanel>
            <TabsPanel value="team" keepMounted>
              <TeamTab />
            </TabsPanel>
            <TabsPanel value="workspace" keepMounted>
              <WorkspaceTab workspace={sample.workspace} />
            </TabsPanel>
          </Tabs>
        </div>
      </AppShell>
    </Handlers>
  )
}

export { SettingsTemplate }
export type { SettingsAction, SettingsSection }
