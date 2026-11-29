import type { JSX } from "@solidjs/web"
import { Toaster } from "../src/toast"
import { CheckoutTemplate } from "../src/templates/checkout"
import { InvoiceTemplate } from "../src/templates/invoice"
import { PricingTemplate } from "../src/templates/pricing"
import { SettingsTemplate } from "../src/templates/settings"
import { DashboardTemplate } from "../src/templates/dashboard"
import { AdminTemplate } from "../src/templates/admin"
import { InboxTemplate } from "../src/templates/inbox"
import { ChatAppTemplate } from "../src/templates/chat-app"
import { ProjectBoardTemplate } from "../src/templates/project-board"
import { CalendarAppTemplate } from "../src/templates/calendar-app"
import { AuthDemo } from "./kits/auth-demo"
import { DemoPage } from "./demo-page"

// The templates in Solid, each on its own page (solid/<id>.html) and rendered on the server
// (/ssr/<id>), framed as React's template pages frame them (.template-frame).

type TemplatePage = { title: string; description: string; render: () => JSX.Element }

const templates: Record<string, TemplatePage> = {
  checkout: {
    title: "Checkout in Solid",
    description: "The checkout template in Solid 2: contact, a delivery address that follows its country, a delivery option, payment with a billing address, and the order with Pay, which an agent can fill but only a person can press, as on the React template page.",
    render: () => <CheckoutTemplate contentElement="div" />,
  },
  invoice: {
    title: "Invoice in Solid",
    description: "The invoice template in Solid 2: from and to with each address as its country writes it, the dates and status, the lines and sums in the invoice's currency, a bank transfer's details to copy, and notes, printing clean, as on the React template page.",
    render: () => <InvoiceTemplate contentElement="div" />,
  },
  pricing: {
    title: "Pricing in Solid",
    description: "The pricing template in Solid 2: a monthly or yearly switch every price follows, plans with one recommended, a comparison table a screen reader can read, and questions, as on the React template page.",
    render: () => <PricingTemplate />,
  },
  auth: {
    title: "Auth in Solid",
    description: "The auth template in Solid 2: sign in, sign up with a password strength meter, forgot and reset password, and a one-time code, each checking itself and focusing the first problem, as on the React template page. Try \u201cwrong\u201d as the password, or 000000 as the code.",
    render: () => <AuthDemo />,
  },
  settings: {
    title: "Settings in Solid",
    description: "The settings template in Solid 2: profile, security, notifications, billing with usage, the team with invites and removals, and a workspace that waits for its name before it's deleted, in the app shell, as on the React template page.",
    render: () => <SettingsTemplate contentElement="div" />,
  },
  dashboard: {
    title: "Dashboard in Solid",
    description: "The dashboard template in Solid 2: a date range that scopes the figures with their trends, a line chart, a stacked bar chart, the plan mix and the recent orders, all from one list of orders, as on the React template page.",
    render: () => <DashboardTemplate contentElement="div" />,
  },
  admin: {
    title: "Admin in Solid",
    description: "The admin template in Solid 2: customers in a data grid to search, filter, edit in place or in a drawer, delete with a confirmation and export, in the app shell, as on the React template page.",
    render: () => <AdminTemplate contentElement="div" />,
  },
  inbox: {
    title: "Inbox in Solid",
    description: "The inbox template in Solid 2: folders, a message list you arrow through, the message with star, archive and delete (with Undo), search, and compose, in the app shell, as on the React template page.",
    render: () => <InboxTemplate contentElement="div" />,
  },
  "chat-app": {
    title: "Chat app in Solid",
    description: "The chat app template in Solid 2: chats on the side, a thread that streams reasoning, tool calls, sources and an agent's checkpoints, and a composer with commands, mentions, attachments, a model picker, usage and a queue, as on the React template page.",
    render: () => <ChatAppTemplate />,
  },
  "project-board": {
    title: "Project board in Solid",
    description: "The project board template in Solid 2: the sprint's progress, issues as a board with column limits and Undo or as a list, search and a person filter, the card dialog and New issue, in the app shell, as on the React template page.",
    render: () => <ProjectBoardTemplate contentElement="div" />,
  },
  "calendar-app": {
    title: "Calendar app in Solid",
    description: "The calendar app template in Solid 2: a day, a week or a month of events to draw, move and resize, a small month to jump around, calendars to show or hide, what's next, and the event dialog with Undo, in the app shell, as on the React template page.",
    render: () => <CalendarAppTemplate contentElement="div" />,
  },
}

function TemplateFrame(props: { id: string; server?: boolean }) {
  const page = templates[props.id]!
  return (
    <DemoPage title={page.title} description={props.server ? `${page.title.replace(" in Solid", "")}, rendered on the server.` : page.description}>
      <div class="template-frame">{page.render()}</div>
      <Toaster />
    </DemoPage>
  )
}

export { TemplateFrame, templates }
