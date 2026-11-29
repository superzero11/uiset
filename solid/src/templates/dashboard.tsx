import type { JSX } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
import { change, dateTime, exact, money, percent, plans, ranges, sampleOrders, summarize, whole, type Order } from "../../../registry/uiset/ui/templates/dashboard-sample"
import { AppShell, SidebarGroup, SidebarItem, SidebarNav } from "../app-shell"
import { Badge } from "../badge"
import { BarChart } from "../bar-chart"
import { DataGrid, DataGridExport, DataGridSearch, type DataGridColumn } from "../data-grid"
import { EmptyState } from "../empty-state"
import { LineChart } from "../line-chart"
import { PageHeader } from "../page-header"
import { SegmentedBar } from "../segmented-bar"
import { SegmentedControl, SegmentedControlItem } from "../segmented-control"
import { Icon, type IconName } from "../shell/icons"
import { Stat } from "../stat"
import "../../../registry/uiset/ui/templates/templates.css"

// The dashboard template in Solid, as React's (registry/uiset/ui/templates/dashboard.tsx): a
// date range that scopes everything below it, a row of figures with trends, three charts and
// the latest orders, all from the shared summary (dashboard-sample.ts).

const orderColumns: DataGridColumn<Order>[] = [
  { id: "id", header: "Order", value: (o) => o.id, width: 96, hideable: false },
  { id: "customer", header: "Customer", value: (o) => o.customer, width: 170 },
  { id: "channel", header: "Channel", value: (o) => o.channel, width: 110 },
  { id: "plan", header: "Plan", value: (o) => o.plan, width: 100, render: (o) => <Badge tone={o.plan === "Team" ? "info" : "neutral"}>{o.plan}</Badge> },
  { id: "amount", header: "Amount", type: "number", value: (o) => o.amount, text: (o) => exact.format(o.amount), width: 110 },
  { id: "placed", header: "Placed", type: "date", value: (o) => o.placed, text: (o) => dateTime.format(o.placed), width: 150 },
  {
    id: "refunded",
    header: "Status",
    value: (o) => (o.refunded ? "Refunded" : "Paid"),
    render: (o) => <Badge tone={o.refunded ? "warning" : "success"}>{o.refunded ? "Refunded" : "Paid"}</Badge>,
    width: 110,
  },
]

function DashboardNav(props: { current?: string; newOrders: number }) {
  const current = () => props.current ?? "overview"
  const Item = (item: { id: string; label: string; icon: IconName; badge?: JSX.Element }) => (
    <SidebarItem href={`#${item.id}`} current={current() === item.id} icon={<Icon name={item.icon} />} badge={item.badge}>
      {item.label}
    </SidebarItem>
  )
  return (
    <SidebarNav label="Dashboard sections">
      <SidebarGroup title="Store">
        <Item id="overview" label="Overview" icon="home" />
        <Item id="orders" label="Orders" icon="orders" badge={props.newOrders ? <Badge tone="info">{props.newOrders}</Badge> : undefined} />
        <Item id="customers" label="Customers" icon="users" />
        <Item id="reports" label="Reports" icon="reports" />
      </SidebarGroup>
      <SidebarGroup title="Account">
        <Item id="settings" label="Settings" icon="settings" />
      </SidebarGroup>
    </SidebarNav>
  )
}

type Range = "7" | "30" | "90"

function DashboardTemplate(props: {
  orders?: readonly Order[]
  /** Today, the end of every range. Pass the real clock in an app; it's fixed for the sample. */
  now?: Date
  brand?: JSX.Element
  /** "div" when the page already has a main landmark around it. */
  contentElement?: "main" | "div"
}) {
  const orders = createMemo(() => props.orders ?? sampleOrders())
  const now = () => props.now ?? new Date(Date.UTC(2026, 10, 15, 18))
  const [range, setRange] = createSignal<Range>("30")
  // Every number on the page comes from the shared summary, as the web page's do.
  const summary = createMemo(() => summarize(orders(), Number(range()), now()))
  return (
    <AppShell label="Dashboard navigation" brand={<span class="template-brand">{props.brand ?? "Acme Cloud"}</span>} sidebar={<DashboardNav newOrders={summary().newOrders} />} contentElement={props.contentElement ?? "main"}>
      <div class="dashboard">
        <PageHeader
          title="Overview"
          description={`Orders from the last ${summary().label}, all channels.`}
          actions={
            <div class="dashboard-filters">
              <SegmentedControl aria-label="Date range" value={range()} onValueChange={(value) => value && setRange(value as Range)}>
                <For each={ranges}>{(r) => <SegmentedControlItem value={r.value}>{r.label}</SegmentedControlItem>}</For>
              </SegmentedControl>
            </div>
          }
        />
        <section class="dashboard-figures" aria-label="Key figures">
          <Stat
            label="Revenue"
            value={money.format(summary().revenue(summary().current))}
            change={change(summary().revenue(summary().current), summary().revenue(summary().before))}
            trend={summary().daily.map((d) => d.revenue)}
            format={(n) => money.format(n)}
          />
          <Stat label="Orders" value={whole.format(summary().current.length)} change={change(summary().current.length, summary().before.length)} trend={summary().daily.map((d) => d.orders)} />
          <Stat label="Paid plans" value={whole.format(summary().paidPlans(summary().current))} change={change(summary().paidPlans(summary().current), summary().paidPlans(summary().before))} />
          <Stat label="Refund rate" value={percent.format(summary().refundRate(summary().current))} change={change(summary().refundRate(summary().current), summary().refundRate(summary().before), false)} />
        </section>
        <Show
          when={summary().current.length > 0}
          fallback={<EmptyState icon="reports" title={`No orders in the last ${summary().label}`} description="Orders show up here as they come in. Try a longer range." />}
        >
          <div class="dashboard-charts">
            <LineChart
              class="dashboard-wide"
              title="Revenue"
              description={`Daily, last ${summary().label}`}
              data={summary().daily}
              x={(d) => d.day}
              series={[{ key: "revenue", label: "Revenue", value: (d) => d.revenue }]}
              format={(n) => money.format(n)}
              layout="area"
            />
            <BarChart
              title="Orders by channel"
              description="Stacked by plan"
              data={summary().byChannel}
              x={(d) => d.channel}
              series={plans.map((plan) => ({ key: plan, label: plan, value: (d: ReturnType<typeof summarize>["byChannel"][number]) => d[plan] }))}
              layout="stacked"
              orientation="horizontal"
              sort="descending"
              format={(n) => whole.format(n)}
            />
            <SegmentedBar
              title="Plan mix"
              description={`${whole.format(summary().current.length)} orders`}
              parts={plans.map((plan) => ({ key: plan, label: plan, value: summary().current.filter((o) => o.plan === plan).length }))}
              format={(n) => whole.format(n)}
            />
          </div>
          <section class="dashboard-table" aria-labelledby="dashboard-recent">
            <h2 id="dashboard-recent" class="dashboard-section-title">
              Recent orders
            </h2>
            <DataGrid label="Recent orders" rows={summary().recent} columns={orderColumns} getRowId={(o) => o.id} defaultSort={[{ column: "placed", direction: "descending" }]} height="22rem" locale="en-US">
              <div class="dashboard-table-tools">
                <DataGridSearch />
                <DataGridExport filename="recent-orders" />
              </div>
            </DataGrid>
          </section>
        </Show>
      </div>
    </AppShell>
  )
}

export { DashboardTemplate, sampleOrders }
export type { Order as DashboardOrder }
