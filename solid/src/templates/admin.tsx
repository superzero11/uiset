import type { JSX } from "@solidjs/web"
import { inputHints, type InputHintKind, type InputHintOptions } from "@ui-sdk/core"
import { createSignal, For, Show } from "solid-js"
import { day, planOptions, sampleCustomers, statusOptions, tone, type Customer } from "../../../registry/uiset/ui/templates/admin-sample"
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "../alert-dialog"
import { AppShell, SidebarGroup, SidebarItem, SidebarNav } from "../app-shell"
import { Badge } from "../badge"
import { Button } from "../button"
import { DataGrid, DataGridExport, DataGridFilters, DataGridSearch, DataGridSelection, DataGridViewMenu, type DataGridColumn } from "../data-grid"
import { Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "../drawer"
import { EmptyState } from "../empty-state"
import { Field, FieldError, FieldLabel, Input } from "../field"
import { PageHeader } from "../page-header"
import { ScrollBox } from "../scroll-area"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "../select"
import { Icon } from "../shell/icons"
import { toast } from "../toast"
import "../../../registry/uiset/ui/templates/templates.css"

// The admin template in Solid, as React's (registry/uiset/ui/templates/admin.tsx): a records
// page to list, search, filter, create, edit, bulk delete and export, from the same sample. The
// list is a DataGrid; create and edit share one form in a drawer; deletes ask first and need a
// person's approval when an agent asks.

/** UI SDK's input hints as Solid writes attributes: `autocomplete`, not `autoComplete`. */
const hints = (kind: InputHintKind, options?: InputHintOptions) =>
  Object.fromEntries(Object.entries(inputHints(kind, options)).map(([key, value]) => [key.toLowerCase(), value])) as Pick<
    JSX.InputHTMLAttributes<HTMLInputElement>,
    "autocomplete" | "inputmode" | "enterkeyhint" | "autocapitalize" | "spellcheck"
  >

const columns: DataGridColumn<Customer>[] = [
  { id: "name", header: "Name", value: (c) => c.name, width: 180, hideable: false, pinned: true },
  { id: "email", header: "Email", value: (c) => c.email, width: 210 },
  { id: "company", header: "Company", value: (c) => c.company, width: 170 },
  { id: "plan", header: "Plan", value: (c) => c.plan, options: planOptions, editable: true, width: 100 },
  { id: "status", header: "Status", value: (c) => c.status, options: statusOptions, editable: true, render: (c) => <Badge tone={tone[c.status]}>{c.status}</Badge>, width: 110 },
  { id: "seats", header: "Seats", type: "number", value: (c) => c.seats, editable: true, width: 90 },
  { id: "joined", header: "Joined", type: "date", value: (c) => c.joined, text: (c) => day.format(c.joined), width: 140 },
]

/** The create and edit form. Native checks first; the first problem takes focus. */
function CustomerForm(props: { customer: Customer | null; onSave: (values: Omit<Customer, "id" | "joined">) => void }) {
  const submit = (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    props.onSave({
      name: String(data.get("name")),
      email: String(data.get("email")),
      company: String(data.get("company")),
      plan: String(data.get("plan")) as Customer["plan"],
      status: String(data.get("status")) as Customer["status"],
      seats: Number(data.get("seats")),
    })
  }
  return (
    <form class="admin-form" onSubmit={submit} aria-label={props.customer ? `Edit ${props.customer.name}` : "New customer"}>
      <Field name="name">
        <FieldLabel>Full name</FieldLabel>
        <Input required defaultValue={props.customer?.name} {...hints("name", { enter: "next" })} />
        <FieldError match="valueMissing">Enter a name.</FieldError>
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" required defaultValue={props.customer?.email} {...hints("email", { enter: "next" })} />
        <FieldError match="valueMissing">Enter an email address.</FieldError>
        <FieldError match="typeMismatch">Enter an email address like ada@example.com.</FieldError>
      </Field>
      <Field name="company">
        <FieldLabel>Company</FieldLabel>
        <Input required defaultValue={props.customer?.company} autocomplete="organization" />
        <FieldError match="valueMissing">Enter a company.</FieldError>
      </Field>
      <div class="admin-form-row">
        <Field name="plan">
          <Select name="plan" defaultValue={props.customer?.plan ?? "Free"}>
            <SelectLabel>Plan</SelectLabel>
            <SelectTrigger />
            <SelectContent>
              <For each={planOptions}>{(p) => <SelectItem value={p}>{p}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </Field>
        <Field name="status">
          <Select name="status" defaultValue={props.customer?.status ?? "Trial"}>
            <SelectLabel>Status</SelectLabel>
            <SelectTrigger />
            <SelectContent>
              <For each={statusOptions}>{(s) => <SelectItem value={s}>{s}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field name="seats">
        <FieldLabel>Seats</FieldLabel>
        <Input type="number" required min={1} max={500} defaultValue={String(props.customer?.seats ?? 1)} {...hints("numeric")} />
        <FieldError match="rangeUnderflow">At least one seat.</FieldError>
        <FieldError match="rangeOverflow">Up to 500 seats; contact sales for more.</FieldError>
        <FieldError match="valueMissing">Enter a number of seats.</FieldError>
      </Field>
      <div class="admin-form-actions">
        <DrawerClose>Cancel</DrawerClose>
        <Button type="submit">{props.customer ? "Save changes" : "Add customer"}</Button>
      </div>
    </form>
  )
}

function AdminTemplate(props: {
  /** The records when the page opens; the template keeps them after that. */
  defaultCustomers?: readonly Customer[]
  brand?: JSX.Element
  contentElement?: "main" | "div"
  /** Saves a new or edited customer (and inline edits). */
  onSave?: (customer: Customer) => void | Promise<void>
  /** Deletes customers by id. */
  onDelete?: (ids: string[]) => void | Promise<void>
}) {
  const [customers, setCustomers] = createSignal<Customer[]>(() => [...(props.defaultCustomers ?? sampleCustomers)])
  const [selected, setSelected] = createSignal<string[]>([])
  // The drawer edits one customer or makes a new one (null). Its content stays while it closes,
  // so the title doesn't flip on the way out.
  const [drawerOpen, setDrawerOpen] = createSignal(false)
  const [editing, setEditing] = createSignal<Customer | null>(null)
  const [confirming, setConfirming] = createSignal(false)
  // Each opening gets a fresh form, so a second "New customer" starts empty.
  const [opened, setOpened] = createSignal(0)
  let grid: HTMLDivElement | undefined
  const chosen = () => customers().filter((c) => selected().includes(c.id))
  const who = () => (chosen().length === 1 ? chosen()[0]!.name : `${chosen().length} customers`)
  const openDrawer = (customer: Customer | null) => {
    setEditing(customer)
    setOpened((n) => n + 1)
    setDrawerOpen(true)
  }

  const save = async (values: Omit<Customer, "id" | "joined">) => {
    const was = editing()
    const customer: Customer = was ? { ...was, ...values } : { ...values, id: crypto.randomUUID(), joined: new Date() }
    try {
      await props.onSave?.(customer)
    } catch {
      toast(`Couldn't save ${values.name}. Try again.`)
      return
    }
    setCustomers((all) => (was ? all.map((c) => (c.id === customer.id ? customer : c)) : [customer, ...all]))
    toast(was ? `Saved ${values.name}` : `Added ${values.name}`)
    setDrawerOpen(false)
  }

  return (
    <AppShell
      label="Admin navigation"
      brand={<span class="template-brand">{props.brand ?? "Acme Cloud"}</span>}
      contentElement={props.contentElement ?? "main"}
      sidebar={
        <SidebarNav label="Admin sections">
          <SidebarGroup title="Records">
            <SidebarItem href="#customers" current icon={<Icon name="users" />}>
              Customers
            </SidebarItem>
            <SidebarItem href="#orders" icon={<Icon name="orders" />}>
              Orders
            </SidebarItem>
            <SidebarItem href="#invoices" icon={<Icon name="card" />}>
              Invoices
            </SidebarItem>
          </SidebarGroup>
        </SidebarNav>
      }
    >
      <div class="admin">
        <PageHeader
          title="Customers"
          description={`${customers().length} accounts. Press Enter on a row to edit it.`}
          actions={
            <Button onClick={() => openDrawer(null)}>
              <Icon name="plus" />
              New customer
            </Button>
          }
        />
        <Show
          when={customers().length > 0}
          fallback={<EmptyState icon="users" title="No customers yet" description="Customers you add show up here, with their plan and seats." actions={<Button onClick={() => openDrawer(null)}>Add a customer</Button>} />}
        >
          <div
            ref={(el: HTMLDivElement) => {
              grid = el
            }}
          >
            <DataGrid
              label="Customers"
              rows={customers()}
              columns={columns}
              getRowId={(c) => c.id}
              selectable
              selected={selected()}
              onSelectedChange={setSelected}
              onRowAction={(c) => openDrawer(c)}
              onCellEdit={({ rowId, column, value }) => {
                // Inline edits follow the form's rules.
                if (column === "seats" && (typeof value !== "number" || value < 1 || value > 500)) {
                  toast("Seats go from 1 to 500; contact sales for more.")
                  return false
                }
                const next = customers().find((c) => c.id === rowId)
                if (!next) return false
                const customer = { ...next, [column]: value }
                setCustomers((all) => all.map((c) => (c.id === rowId ? customer : c)))
                void props.onSave?.(customer)
              }}
              height="26rem"
              locale="en-US"
              persist="uiset-admin-customers"
            >
              <div class="admin-tools">
                <Show when={selected().length} fallback={<DataGridSearch />}>
                  <DataGridSelection>
                    <Button variant="outline" onClick={() => setConfirming(true)}>
                      <Icon name="trash" />
                      Delete selected
                    </Button>
                  </DataGridSelection>
                </Show>
                <div class="admin-tools-end">
                  <DataGridFilters />
                  <DataGridViewMenu />
                  <DataGridExport filename="customers" />
                </div>
              </div>
            </DataGrid>
          </div>
        </Show>
      </div>
      {/* Outside the selection bar, which goes away with the selection; focus returns to the grid. */}
      <AlertDialog open={confirming()} onOpenChange={setConfirming}>
        <AlertDialogBackdrop />
        <AlertDialogContent finalFocus={() => grid?.querySelector<HTMLElement>('[role=grid] [tabindex="0"]') ?? undefined}>
          <AlertDialogTitle>Delete {who()}?</AlertDialogTitle>
          <AlertDialogDescription>Their accounts, invoices and notes are deleted for good.</AlertDialogDescription>
          <div class="admin-form-actions">
            <AlertDialogClose>Keep them</AlertDialogClose>
            <AlertDialogClose
              data-variant="destructive"
              data-agent-confirm={`Deletes ${who()} for good`}
              onClick={async () => {
                const ids = [...selected()]
                const name = who()
                try {
                  await props.onDelete?.(ids)
                } catch {
                  toast(`Couldn't delete ${name}. Try again.`)
                  return
                }
                const gone = new Set(ids)
                setCustomers((all) => all.filter((c) => !gone.has(c.id)))
                setSelected([])
                toast(`Deleted ${name}`)
              }}
            >
              Delete {who()}
            </AlertDialogClose>
          </div>
        </AlertDialogContent>
      </AlertDialog>
      <Drawer side="end" preventEdgeSwipe open={drawerOpen()} onOpenChange={setDrawerOpen}>
        <DrawerBackdrop />
        <DrawerContent class="admin-drawer">
          <ScrollBox data-frame="none" class="admin-drawer-frame" viewport={{ class: "admin-drawer-scroller", role: "group", "aria-label": "Content" }}>
            <div class="admin-drawer-body">
              <DrawerTitle>{editing() ? `Edit ${editing()!.name}` : "New customer"}</DrawerTitle>
              <DrawerDescription>{editing() ? `Customer since ${day.format(editing()!.joined)}.` : "They'll get a welcome email."}</DrawerDescription>
              {/* Keyed by the opening: each one gets a fresh form. */}
              <For each={[opened()]}>{() => <CustomerForm customer={editing()} onSave={save} />}</For>
            </div>
          </ScrollBox>
        </DrawerContent>
      </Drawer>
    </AppShell>
  )
}

export { AdminTemplate, sampleCustomers }
export type { Customer as AdminCustomer }
