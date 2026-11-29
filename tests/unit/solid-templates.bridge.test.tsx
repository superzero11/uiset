import { render, screen, waitFor, within } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import type { JSX } from "@solidjs/web"
import { afterEach, beforeAll, expect, test } from "vitest"
import { AuthDemo } from "@/solid/demo/kits/auth-demo"
import { SignInForm } from "@/solid/src/templates/auth"
import { SettingsTemplate } from "@/solid/src/templates/settings"
import { DashboardTemplate } from "@/solid/src/templates/dashboard"
import { AdminTemplate } from "@/solid/src/templates/admin"
import { InboxTemplate } from "@/solid/src/templates/inbox"
import { ChatAppTemplate } from "@/solid/src/templates/chat-app"
import { ProjectBoardTemplate } from "@/solid/src/templates/project-board"
import { CalendarAppTemplate } from "@/solid/src/templates/calendar-app"
import { PricingTemplate } from "@/solid/src/templates/pricing"
import { Toaster, toast } from "@/solid/src/toast"
import { UISet } from "@/solid/src/uiset"
import { createSolidBridge, settle } from "./solid-bridge"

// The page templates in Solid as their pages show them (solid/demo/templates.tsx), driven through
// the agent bridge by the names people see, with React's assertions
// (tests/unit/templates.bridge.test.tsx), template by template as each is ported.

const bridge = createSolidBridge()

// jsdom has no media queries: every template lays out wide, as at 1440.
beforeAll(() => {
  // jsdom has no element scrolling; a grid scrolls a clicked row into view.
  Element.prototype.scrollTo ??= function () {} as typeof Element.prototype.scrollTo
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
})

afterEach(() => {
  window.location.hash = ""
  toast.dismiss?.()
})

async function open(template: () => JSX.Element) {
  render(() => (
    <UISet>
      {template()}
      <Toaster />
    </UISet>
  ))
  await settle()
}

test("pricing: the billing switch changes every price", async () => {
  await open(() => <PricingTemplate />)
  expect(screen.getByText("Every plan includes unlimited viewers and our full API.")).toBeTruthy()
  const pro = () => document.querySelectorAll(".pricing-plan")[1]?.querySelector(".pricing-amount")?.textContent
  expect(pro()).toBe("$41")
  expect(document.querySelectorAll(".pricing-plan")[1]?.querySelector(".pricing-per")?.textContent).toBe("per seat a month, billed yearly")
  await bridge.run("Billing period", "setValue", "monthly")
  await settle()
  expect(pro()).toBe("$49")
  expect(document.querySelectorAll(".pricing-plan")[1]?.querySelector(".pricing-per")?.textContent).toBe("per seat a month")
  expect(screen.getByRole("link", { name: "Start a 14-day trial: Pro" })).toBeTruthy()
})

test("pricing: the plans say what's free, what's custom and which is recommended; yearly says the saving", async () => {
  await open(() => <PricingTemplate />)
  const plans = screen.getByRole("list", { name: "Plans" })
  const cards = [...plans.querySelectorAll(":scope > li")]
  expect(cards[0]!.querySelector(".pricing-per")!.textContent).toBe("forever")
  expect(cards.at(-1)!.querySelector(".pricing-amount")!.textContent).toBe("Custom")
  expect(plans.querySelectorAll("[data-recommended]")).toHaveLength(1)
  expect(within(plans.querySelector<HTMLElement>("[data-recommended]")!).getByText("Most popular")).toBeTruthy()
  expect(screen.getByRole("radio", { name: /Yearly/ }).textContent).toMatch(/save \d+%/)
  expect(within(cards[1] as HTMLElement).getByRole("list", { name: "Pro includes" }).children.length).toBeGreaterThan(2)
})

test("pricing: the comparison says included and not in words; a question opens by its words", async () => {
  await open(() => <PricingTemplate />)
  // The section and its scrolling table are both named by the heading, as in React.
  const compare = screen.getAllByRole("region", { name: "Compare plans" })[0]!
  const cells = [...compare.querySelectorAll("tbody td")].map((cell) => cell.textContent)
  expect(cells).toContain("Included")
  expect(cells).toContain("–Not included")
  const faq = screen.getByRole("heading", { level: 2, name: "Questions" }).parentElement!
  const first = within(faq).getAllByRole("button")[0]!
  expect(first.getAttribute("aria-expanded")).toBe("false")
  await userEvent.click(first)
  expect(first.getAttribute("aria-expanded")).toBe("true")
  const result = await bridge.run("Pricing questions", "setValue", [first.textContent])
  expect(result.ok, result.error?.message).toBe(true)
})

const form = (name: string) => screen.getByRole("form", { name })

test("auth: an empty sign-in says what's missing and focuses it; a wrong password gets the server's words", async () => {
  await open(() => <AuthDemo />)
  await userEvent.click(within(form("Sign in")).getByRole("button", { name: "Sign in" }))
  await settle()
  expect(within(form("Sign in")).getByText("Enter your email address.")).toBeTruthy()
  expect(document.activeElement).toBe(within(form("Sign in")).getByRole("textbox", { name: "Email" }))
  await userEvent.type(within(form("Sign in")).getByRole("textbox", { name: "Email" }), "ada@example.com")
  await userEvent.type(form("Sign in").querySelector<HTMLInputElement>("input[type=password]")!, "wrong")
  await userEvent.click(within(form("Sign in")).getByRole("button", { name: "Sign in" }))
  expect(await within(form("Sign in")).findByRole("alert", undefined, { timeout: 2000 })).toBeTruthy()
  expect(within(form("Sign in")).getByRole("alert").textContent).toContain("don't match")
  // Typing again clears the server's message.
  await userEvent.type(within(form("Sign in")).getByRole("textbox", { name: "Email" }), "x")
  expect(within(form("Sign in")).queryByRole("alert")).toBeNull()
})

test("auth: while it signs in the button says so and stays focusable; a second press is ignored", async () => {
  await open(() => <AuthDemo />)
  await userEvent.type(within(form("Sign in")).getByRole("textbox", { name: "Email" }), "ada@example.com")
  await userEvent.type(form("Sign in").querySelector<HTMLInputElement>("input[type=password]")!, "right")
  const submit = within(form("Sign in")).getByRole("button", { name: "Sign in" })
  await userEvent.click(submit)
  await settle()
  expect(submit.getAttribute("aria-disabled")).toBe("true")
  expect(submit.textContent).toContain("Signing in…")
  expect(submit.hasAttribute("disabled")).toBe(false)
})

test("auth: sign-up rates the password, wants 10 characters and the terms", async () => {
  await open(() => <AuthDemo />)
  await userEvent.click(screen.getByRole("link", { name: "Create an account" }))
  await settle()
  const signUp = form("Create an account")
  await userEvent.type(within(signUp).getByRole("textbox", { name: "Full name" }), "Ada Lovelace")
  await userEvent.type(within(signUp).getByRole("textbox", { name: "Work email" }), "ada@example.com")
  const password = signUp.querySelector<HTMLInputElement>("input[autocomplete=new-password]")!
  expect(within(signUp).getByRole("meter", { name: "New password strength" }).getAttribute("aria-valuetext")).toBe("Not set")
  await userEvent.type(password, "short")
  expect(within(signUp).getByRole("meter", { name: "New password strength" }).getAttribute("aria-valuetext")).toBe("Weak")
  // Solid's password input loses "tooShort" (UI SDK issue 39); its pattern says it instead.
  await userEvent.click(within(signUp).getByRole("button", { name: "Create account" }))
  await settle()
  expect(within(signUp).getAllByText("Use at least 10 characters.")).toHaveLength(1)
  await userEvent.clear(password)
  await userEvent.type(password, "Correct-Horse-9-Battery")
  expect(within(signUp).getByRole("meter", { name: "New password strength" }).getAttribute("aria-valuetext")).toBe("Strong")
  await userEvent.click(within(signUp).getByRole("button", { name: "Create account" }))
  await settle()
  expect(within(signUp).getByText("Accept the terms to continue.")).toBeTruthy()
})

test("auth: forgot password sends a link and says where; reset wants the same password twice", async () => {
  window.location.hash = "forgot-password"
  await open(() => <AuthDemo />)
  await userEvent.type(within(form("Reset your password")).getByRole("textbox", { name: "Email" }), "ada@example.com")
  await userEvent.click(screen.getByRole("button", { name: "Send reset link" }))
  expect(await screen.findByRole("heading", { level: 1, name: "Check your email" }, { timeout: 2000 })).toBeTruthy()
  expect(screen.getByText(/If ada@example.com has an account/)).toBeTruthy()

  window.location.hash = "reset-password"
  window.dispatchEvent(new HashChangeEvent("hashchange"))
  await settle()
  const reset = form("Choose a new password")
  const [first, confirm] = [...reset.querySelectorAll<HTMLInputElement>("input[type=password]")]
  await userEvent.type(first!, "Correct-Horse-9-Battery")
  await userEvent.type(confirm!, "Correct-Horse-9-Batterz")
  await userEvent.click(within(reset).getByRole("button", { name: "Save password" }))
  await settle()
  expect(within(reset).getByText("The passwords don't match.")).toBeTruthy()
  expect(document.activeElement).toBe(confirm)
  await userEvent.type(confirm!, "{Backspace}y")
  expect(within(reset).queryByText("The passwords don't match.")).toBeNull()
})

test("auth: a code is checked, an expired one says so, and a new one waits 30 seconds", async () => {
  window.location.hash = "verify"
  await open(() => <AuthDemo />)
  const verify = form("Enter your code")
  expect(screen.getByText("We sent a 6-digit code to ada@example.com.")).toBeTruthy()
  const resend = within(verify).getByRole("button", { name: /Send a new code in \d+s/ })
  expect(resend.getAttribute("aria-disabled")).toBe("true")
  await userEvent.click(within(verify).getByRole("button", { name: "Verify" }))
  await settle()
  expect(within(verify).getByText("Enter the 6-digit code.")).toBeTruthy()
  const code = verify.querySelector<HTMLInputElement>("input")!
  await userEvent.type(code, "000000")
  await userEvent.click(within(verify).getByRole("button", { name: "Verify" }))
  expect(await within(verify).findByText("That code has expired. Send a new one.", undefined, { timeout: 2000 })).toBeTruthy()
})

test("auth: a second press while signing in calls the handler once; the email field carries its hints", async () => {
  let calls = 0
  await open(() => (
    <SignInForm
      onSignIn={async () => {
        calls++
        await new Promise((resolve) => setTimeout(resolve, 200))
      }}
    />
  ))
  const email = within(form("Sign in")).getByRole("textbox", { name: "Email" })
  expect([email.getAttribute("autocomplete"), email.getAttribute("enterkeyhint"), email.getAttribute("inputmode")]).toEqual(["email", "next", "email"])
  await userEvent.type(email, "ada@example.com")
  await userEvent.type(form("Sign in").querySelector<HTMLInputElement>("input[type=password]")!, "right")
  const submit = within(form("Sign in")).getByRole("button", { name: "Sign in" })
  await userEvent.click(submit)
  await userEvent.click(submit)
  await settle(300)
  expect(calls).toBe(1)
})

test("settings: deleting the workspace waits for its name", async () => {
  await open(() => <SettingsTemplate contentElement="div" />)
  await bridge.run("Settings sections", "setValue", "workspace")
  await bridge.press("Delete workspace")
  await waitFor(() => expect(screen.getByRole("alertdialog", { name: "Delete Acme Cloud?" })).toBeTruthy())
  expect(bridge.entry("Delete Acme Cloud?").buttons).toContain("Delete forever")
  const confirm = screen.getByRole("button", { name: "Delete forever" }) as HTMLButtonElement
  expect(confirm.disabled).toBe(true)
  await bridge.run("Workspace name to confirm", "setValue", "Acme Cloud")
  await settle()
  expect(confirm.disabled).toBe(false)
  expect(confirm.getAttribute("data-agent-confirm")).toMatch(/Deletes Acme Cloud/)
})

test("settings: tabs keep what you did, and an existing teammate can't be invited twice", async () => {
  await open(() => <SettingsTemplate contentElement="div" />)
  await bridge.run("Settings sections", "setValue", "security")
  await bridge.press("Sign out Safari on iPhone")
  await bridge.run("Settings sections", "setValue", "team")
  await bridge.run("Settings sections", "setValue", "security")
  expect(screen.queryByRole("button", { name: "Sign out Safari on iPhone" })).toBeNull()

  await bridge.run("Settings sections", "setValue", "team")
  await bridge.press("Invite people")
  await waitFor(() => expect(screen.getByRole("form", { name: "Invite people" })).toBeTruthy())
  const invite = screen.getByRole("form", { name: "Invite people" })
  await bridge.run("Email address", "setValue", "grace@example.com")
  await bridge.press("Send invite")
  await waitFor(() => expect(within(invite).getByText("grace@example.com is already on the team.")).toBeTruthy())
})

test("settings: a save hands its section and form to onSave and says so; a failed one says to try again", async () => {
  const saved: [string, string | null][] = []
  let fail = false
  await open(() => (
    <SettingsTemplate
      contentElement="div"
      onSave={async (section, data) => {
        if (fail) throw new Error("offline")
        saved.push([section, data.get("name") as string | null])
      }}
    />
  ))
  await userEvent.click(screen.getByRole("button", { name: "Save profile" }))
  await waitFor(() => expect(screen.getByText("Profile saved")).toBeTruthy())
  expect(saved).toEqual([["profile", "Ada Lovelace"]])
  fail = true
  await userEvent.click(screen.getByRole("button", { name: "Save profile" }))
  await waitFor(() => expect(screen.getByText("Couldn't save. Try again.")).toBeTruthy())
})

test("settings: the bio counts its characters, a sign-out moves focus on, and a new teammate joins", async () => {
  await open(() => <SettingsTemplate contentElement="div" />)
  const bio = screen.getByRole("textbox", { name: "Bio" })
  await userEvent.clear(bio)
  await userEvent.type(bio, "Hi")
  expect(screen.getByText("2 / 160")).toBeTruthy()
  await bridge.run("Settings sections", "setValue", "security")
  const devices = screen.getByRole("list", { name: "Signed-in devices" })
  const signOuts = within(devices).getAllByRole("button")
  await userEvent.click(signOuts[0]!)
  await settle()
  expect(document.activeElement).toBe(within(devices).getAllByRole("button")[0])
  await bridge.run("Settings sections", "setValue", "team")
  const count = () => Number(/(\d+) people in Acme Cloud/.exec(screen.getByRole("region", { name: "Team" }).textContent ?? "")?.[1])
  const before = count()
  await bridge.press("Invite people")
  await waitFor(() => expect(screen.getByRole("form", { name: "Invite people" })).toBeTruthy())
  await bridge.run("Email address", "setValue", "new.person@example.com")
  await bridge.press("Send invite")
  await waitFor(() => expect(screen.getByText("Invited new.person@example.com")).toBeTruthy())
  expect(count()).toBe(before + 1)
  await waitFor(() => expect(within(screen.getByRole("grid", { name: "Team members" })).getByText("new.person@example.com")).toBeTruthy())
})

const statValue = (n: number) => document.querySelectorAll(".stat")[n]?.querySelector(".stat-value")?.textContent

test("dashboard: the date range rescopes the figures and the table", async () => {
  await open(() => <DashboardTemplate contentElement="div" />)
  const thirty = statValue(1)
  // The sidebar counts the new orders beside Orders.
  expect(screen.getByRole("link", { name: /^Orders/ }).textContent).toMatch(/^Orders, \d+$/)
  expect(screen.getByText("Orders from the last 30 days, all channels.")).toBeTruthy()
  await bridge.run("Date range", "setValue", "7")
  await settle()
  expect(bridge.entry("Date range").value).toBe("7")
  expect(statValue(1)).not.toBe(thirty)
  expect(screen.getByText("Orders from the last 7 days, all channels.")).toBeTruthy()
  expect(bridge.entry("Recent orders").component).toBe("data-grid")
  expect(within(screen.getByRole("listbox", { name: "Revenue" })).getAllByRole("option")).toHaveLength(7)
})

test("dashboard: every figure, chart and row comes from the orders given", async () => {
  const sample = await import("@/registry/uiset/ui/templates/dashboard-sample")
  const now = new Date(Date.UTC(2026, 10, 15, 18))
  const day = (d: number) => new Date(now.getTime() - d * 86_400_000)
  const orders = [
    { id: "A-1", customer: "Ada", channel: "Web", plan: "Team", amount: 120, placed: day(1), refunded: false },
    { id: "A-2", customer: "Grace", channel: "Sales", plan: "Pro", amount: 30, placed: day(2), refunded: true },
  ] as unknown as Parameters<typeof sample.summarize>[0]
  await open(() => <DashboardTemplate contentElement="div" orders={orders} now={now} />)
  expect(statValue(1)).toBe("2")
  expect(statValue(3)).toBe("50%")
  expect(within(screen.getByRole("grid", { name: "Recent orders" })).getByText("A-1")).toBeTruthy()
})

test("dashboard: with no orders in the range it says so and how to find some", async () => {
  await open(() => <DashboardTemplate contentElement="div" orders={[]} now={new Date(Date.UTC(2026, 10, 15, 18))} />)
  expect(screen.getByRole("heading", { name: "No orders in the last 30 days" })).toBeTruthy()
  expect(screen.queryByRole("grid", { name: "Recent orders" })).toBeNull()
})

const toastTitles = () => [...document.querySelectorAll("[data-slot=toast-title]")].map((t) => t.textContent)

test("admin: create a customer in the drawer, then find them", async () => {
  await open(() => <AdminTemplate contentElement="div" />)
  await bridge.press("New customer")
  await waitFor(() => expect(screen.getByRole("form", { name: "New customer" })).toBeTruthy())
  const form = screen.getByRole("form", { name: "New customer" })
  await bridge.press("Add customer")
  await waitFor(() => expect(within(form).getByText("Enter a name.")).toBeTruthy())
  await bridge.run("Full name", "setValue", "Joan Clarke")
  await bridge.run("Email", "setValue", "joan@example.com")
  await bridge.run("Company", "setValue", "Codebreak Ltd")
  await bridge.press("Add customer")
  await waitFor(() => expect(toastTitles()).toContain("Added Joan Clarke"))
  await bridge.run("Customers", "filter", "joan")
  await waitFor(() => expect(screen.getByRole("grid", { name: "Customers" }).textContent).toContain("Codebreak Ltd"))
  expect(screen.getByText(/^9 accounts\./)).toBeTruthy()
})

test("admin: an agent filters the list; a second New customer starts empty", async () => {
  await open(() => <AdminTemplate contentElement="div" />)
  const result = await bridge.run("Customers", "filter", "hopper")
  expect(result.ok, result.error?.message).toBe(true)
  await waitFor(() => expect(document.querySelector(".data-grid-footer")?.textContent).toContain("1 of 8 rows"))
  await bridge.press("New customer")
  await waitFor(() => expect(screen.getByRole("form", { name: "New customer" })).toBeTruthy())
  await bridge.run("Full name", "setValue", "Draft")
  await userEvent.click(screen.getByRole("button", { name: "Cancel" }))
  await waitFor(() => expect(screen.queryByRole("form", { name: "New customer" })).toBeNull())
  await bridge.press("New customer")
  await waitFor(() => expect(screen.getByRole("form", { name: "New customer" })).toBeTruthy())
  expect((within(screen.getByRole("form", { name: "New customer" })).getByRole("textbox", { name: "Full name" }) as HTMLInputElement).value).toBe("")
})

test("admin: deleting the checked customers asks first, and agents need a person for it", async () => {
  const deleted: string[][] = []
  await open(() => <AdminTemplate contentElement="div" onDelete={(ids) => void deleted.push(ids)} />)
  const grid = screen.getByRole("grid", { name: "Customers" })
  const boxes = within(grid).getAllByRole("checkbox")
  await userEvent.click(boxes[1]!)
  await userEvent.click(boxes[2]!)
  await userEvent.click(screen.getByRole("button", { name: "Delete selected" }))
  const dialog = await screen.findByRole("alertdialog", { name: "Delete 2 customers?" })
  const confirm = within(dialog).getByRole("button", { name: "Delete 2 customers" })
  expect(confirm.getAttribute("data-agent-confirm")).toBe("Deletes 2 customers for good")
  await userEvent.click(confirm)
  await waitFor(() => expect(toastTitles()).toContain("Deleted 2 customers"))
  expect(deleted).toHaveLength(1)
  expect(deleted[0]).toHaveLength(2)
  expect(screen.getByText(/^6 accounts\./)).toBeTruthy()
})

test("admin: an inline edit keeps the form's rules, and a valid one saves", async () => {
  const { sampleCustomers } = await import("@/registry/uiset/ui/templates/admin-sample")
  const saved: string[] = []
  await open(() => <AdminTemplate contentElement="div" onSave={(c) => void saved.push(`${c.name}: ${c.seats}`)} />)
  const name = sampleCustomers[0]!.name
  const refused = await bridge.run("Customers", "editCell", name, "Seats", "900")
  expect(refused.ok).toBe(false)
  await waitFor(() => expect(toastTitles()).toContain("Seats go from 1 to 500; contact sales for more."))
  expect(saved).toEqual([])
  const done = await bridge.run("Customers", "editCell", name, "Seats", "12")
  expect(done.ok, done.error?.message).toBe(true)
  expect(saved).toEqual([`${name}: 12`])
})

test("admin: a save closes the drawer; a failed one says so and keeps it open", async () => {
  let fail = true
  await open(() => (
    <AdminTemplate
      contentElement="div"
      onSave={async () => {
        if (fail) throw new Error("offline")
      }}
    />
  ))
  await bridge.press("New customer")
  await waitFor(() => expect(screen.getByRole("form", { name: "New customer" })).toBeTruthy())
  await bridge.run("Full name", "setValue", "Joan Clarke")
  await bridge.run("Email", "setValue", "joan@example.com")
  await bridge.run("Company", "setValue", "Codebreak Ltd")
  await bridge.press("Add customer")
  await waitFor(() => expect(toastTitles()).toContain("Couldn't save Joan Clarke. Try again."))
  expect(screen.getByRole("form", { name: "New customer" })).toBeTruthy()
  fail = false
  await bridge.press("Add customer")
  await waitFor(() => expect(toastTitles()).toContain("Added Joan Clarke"))
  await waitFor(() => expect(screen.queryByRole("form", { name: "New customer" })).toBeNull())
})

const heading2 = (name: string) => screen.queryByRole("heading", { level: 2, name })

test("inbox: an agent opens a message by the list's name; opening it marks it read", async () => {
  const { sampleMessages } = await import("@/registry/uiset/ui/templates/inbox-sample")
  await open(() => <InboxTemplate contentElement="div" />)
  const result = await bridge.run("Inbox messages", "setValue", "msg-4")
  expect(result.ok, result.error?.message).toBe(true)
  await waitFor(() => expect(heading2("Numbers for the board deck")).toBeTruthy())
  expect(document.activeElement).toBe(heading2("Numbers for the board deck"))
  const unread = sampleMessages.find((m) => m.folder === "inbox" && m.unread)!
  const option = () => within(screen.getByRole("listbox", { name: "Inbox messages" })).getByRole("option", { name: new RegExp(unread.subject.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })
  expect(option().hasAttribute("data-unread")).toBe(true)
  await bridge.run("Inbox messages", "setValue", unread.id)
  await settle()
  expect(option().hasAttribute("data-unread")).toBe(false)
})

test("inbox: folder links switch the list, and archived mail can come back", async () => {
  await open(() => <InboxTemplate contentElement="div" />)
  await bridge.press("Archive message")
  await userEvent.click(screen.getByRole("link", { name: "Archive" }))
  await waitFor(() => expect(bridge.find("Archive messages")?.offPage).toBeFalsy())
  const archived = screen.getByRole("listbox", { name: "Archive messages" })
  const options = within(archived).getAllByRole("option")
  expect(options).toHaveLength(1)
  await bridge.run("Archive messages", "setValue", bridge.entry("Archive messages").items![0]!.value)
  await bridge.press("Move to Inbox")
  await waitFor(() => expect(screen.getByText("Nothing here")).toBeTruthy())
})

test("inbox: delete moves on to the next message and offers Undo; search narrows the list", async () => {
  const moves: string[] = []
  await open(() => <InboxTemplate contentElement="div" onMove={(id, folder) => void moves.push(`${id} ${folder}`)} />)
  const list = () => screen.getByRole("listbox", { name: "Inbox messages" })
  const count = within(list()).getAllByRole("option").length
  const first = screen.getByRole("heading", { level: 2 }).textContent
  const remove = screen.getByRole("button", { name: "Delete message" })
  expect(remove.getAttribute("data-agent-confirm")).toBe(`Moves "${first}" to Trash`)
  await userEvent.click(remove)
  await settle()
  expect(within(list()).getAllByRole("option")).toHaveLength(count - 1)
  expect(screen.getByRole("heading", { level: 2 }).textContent).not.toBe(first)
  expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 }))
  await waitFor(() => expect(toastTitles()).toContain("Moved to Trash"))
  await userEvent.click(screen.getByRole("button", { name: "Undo" }))
  await settle()
  expect(within(list()).getAllByRole("option")).toHaveLength(count)
  expect(moves).toHaveLength(2)
  expect(moves[1]).toMatch(/ inbox$/)
  await userEvent.type(screen.getByRole("searchbox", { name: "Search mail" }), "board deck")
  await settle()
  expect(within(list()).getAllByRole("option")).toHaveLength(1)
})

test("inbox: a reply starts with the sender and Re:, and sending adds it to Sent", async () => {
  const sent: string[] = []
  await open(() => <InboxTemplate contentElement="div" onSend={(m) => void sent.push(`${m.to}: ${m.subject}`)} />)
  const subject = screen.getByRole("heading", { level: 2 }).textContent!
  await userEvent.click(screen.getByRole("button", { name: /^Reply to / }))
  const form = await screen.findByRole("form", { name: "New message" })
  expect((within(form).getByRole("textbox", { name: "Subject" }) as HTMLInputElement).value).toBe(subject.startsWith("Re: ") ? subject : `Re: ${subject}`)
  // The address too: a form built before the reply kept an empty one (found in the Solid port).
  expect((form.querySelector("input[type=email]") as HTMLInputElement).value).toMatch(/@example\.com$/)
  await userEvent.type(within(form).getByRole("textbox", { name: "Message" }), "Thanks!")
  await userEvent.click(within(form).getByRole("button", { name: "Send" }))
  await waitFor(() => expect(toastTitles()).toContain("Message sent"))
  expect(sent).toHaveLength(1)
  await userEvent.click(screen.getByRole("link", { name: "Sent" }))
  await settle()
  expect(within(screen.getByRole("listbox", { name: "Sent messages" })).getAllByRole("option")[0]!.textContent).toContain("Thanks!")
})

test("chat app: a suggestion streams an answer with reasoning, a tool and sources", async () => {
  await open(() => <ChatAppTemplate />)
  await bridge.press("Suggestions", "Explain AbortController")
  const thread = screen.getByRole("region", { name: "Conversation" })
  await waitFor(() => expect(thread.textContent).toContain("Here's a short answer"), { timeout: 10_000 })
  expect(within(thread).getByText("Searched the docs")).toBeTruthy()
  await waitFor(() => expect(within(thread).getAllByText(/2 sources/i).length).toBeGreaterThan(0), { timeout: 10_000 })
  // The chat takes its first message as its title.
  expect(screen.getByRole("button", { name: "Open Explain AbortController" })).toBeTruthy()
}, 30_000)

test("chat app: what's written while it answers waits in the queue and goes next; Stop holds it", async () => {
  await open(() => <ChatAppTemplate />)
  const box = screen.getByRole("textbox", { name: "Message" })
  await userEvent.type(box, "First question{Enter}")
  await waitFor(() => expect(screen.getByRole("button", { name: "Stop" })).toBeTruthy())
  await userEvent.type(box, "Second question{Enter}")
  await waitFor(() => expect(screen.getByRole("region", { name: "Conversation" }).textContent).toContain("Second question"), { timeout: 20_000 })
  const thread = screen.getByRole("region", { name: "Conversation" })
  await waitFor(() => expect(screen.queryByRole("button", { name: "Stop" })).toBeNull(), { timeout: 20_000 })
  expect(within(thread).getAllByText(/question$/).map((p) => p.textContent)).toEqual(["First question", "Second question"])
}, 45_000)

test("chat app: new chats are numbered, and deleting the last one starts another", async () => {
  await open(() => <ChatAppTemplate />)
  await userEvent.click(screen.getByRole("button", { name: "New chat" }))
  await settle()
  expect(screen.getByRole("button", { name: "Open Untitled chat 2" })).toBeTruthy()
  expect(screen.getByRole("button", { name: "Open Untitled chat 1" })).toBeTruthy()
  for (const title of ["Untitled chat 2", "Untitled chat 1"]) {
    await userEvent.click(screen.getByRole("button", { name: `More for ${title}` }))
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }))
    const confirm = await screen.findByRole("alertdialog", { name: `Delete “${title}”?` })
    await userEvent.click(within(confirm).getAllByRole("button").at(-1)!)
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  }
  // There's always a chat to type into.
  expect(screen.getByRole("button", { name: "Open Untitled chat 3" })).toBeTruthy()
})

test("chat app: an agent's deploy waits for a person; Deny refuses it; Restore goes back to the checkpoint", async () => {
  const restored: string[] = []
  await open(() => <ChatAppTemplate onRestore={(c) => void restored.push(c.label ?? c.id)} />)
  await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "Fix the date format{Enter}")
  const thread = screen.getByRole("region", { name: "Conversation" })
  const deny = await within(thread).findByRole("button", { name: /^Deny/ }, { timeout: 15_000 })
  await userEvent.click(deny)
  await waitFor(() => expect(thread.textContent).toContain("Okay, no preview."), { timeout: 15_000 })
  await waitFor(() => expect(screen.queryByRole("button", { name: "Stop" })).toBeNull(), { timeout: 15_000 })
  expect(thread.textContent).toContain("now takes the locale")
  await userEvent.click(within(thread).getByRole("button", { name: /^Restore Before the fix/ }))
  await settle()
  expect(restored).toEqual(["Before the fix"])
  expect(thread.textContent).not.toContain("now takes the locale")
}, 45_000)

test("chat app: Stop holds the queue until Send now", async () => {
  await open(() => <ChatAppTemplate />)
  const box = screen.getByRole("textbox", { name: "Message" })
  await userEvent.type(box, "First question{Enter}")
  await waitFor(() => expect(screen.getByRole("button", { name: "Stop" })).toBeTruthy())
  await userEvent.type(box, "Second question{Enter}")
  await userEvent.click(screen.getByRole("button", { name: "Stop" }))
  await waitFor(() => expect(screen.queryByRole("button", { name: "Stop" })).toBeNull(), { timeout: 10_000 })
  await settle(300)
  const thread = screen.getByRole("region", { name: "Conversation" })
  expect(thread.textContent).not.toContain("Second question")
  await userEvent.click(screen.getByRole("button", { name: /^Send now/ }))
  await waitFor(() => expect(thread.textContent).toContain("Second question"), { timeout: 10_000 })
}, 45_000)

test("chat app: Retry on an earlier answer waits while another runs: one answer at a time", async () => {
  await open(() => <ChatAppTemplate />)
  const box = screen.getByRole("textbox", { name: "Message" })
  const thread = screen.getByRole("region", { name: "Conversation" })
  await userEvent.type(box, "First question{Enter}")
  await waitFor(() => expect(screen.queryByRole("button", { name: "Stop" })).toBeNull(), { timeout: 15_000 })
  await userEvent.type(box, "Second question{Enter}")
  await waitFor(() => expect(screen.getByRole("button", { name: "Stop" })).toBeTruthy())
  await userEvent.click(within(thread).getAllByRole("button", { name: /^Retry message/ })[0]!)
  await settle()
  expect(within(thread).getAllByText(/question$/).map((p) => p.textContent)).toEqual(["First question", "Second question"])
}, 45_000)

const issueBoard = () => screen.getByRole("group", { name: "Issue board" })
const issueColumn = (name: string) => within(issueBoard()).getByRole("listbox", { name })

test("project board: search and the person filter narrow the board and the list", async () => {
  await open(() => <ProjectBoardTemplate contentElement="div" />)
  await bridge.run("Search issues", "setValue", "safari")
  await waitFor(() => expect(within(issueBoard()).getAllByRole("option")).toHaveLength(1))
  expect(within(issueBoard()).getByRole("option", { name: "Fix the contact form on Safari" })).toBeTruthy()
  await bridge.run("Search issues", "setValue", "")
  await bridge.run("Cards for", "setValue", "Ada Lovelace")
  await waitFor(() => expect(within(issueBoard()).getAllByRole("option")).toHaveLength(3))
  await bridge.run("View", "setValue", "list")
  await waitFor(() => expect(screen.getByRole("grid", { name: "Issue list" }).getAttribute("aria-rowcount")).toBe("4"))
  // The board stays mounted, hidden, so its column limits still hold for the list's edits.
  expect(document.querySelector("[aria-label='Issue board']")?.closest("[hidden]")).toBeTruthy()
})

test("project board: an agent moves an issue by its name, the progress follows, and Undo puts it back", async () => {
  const moves: string[] = []
  await open(() => <ProjectBoardTemplate contentElement="div" onMove={(id, column) => void moves.push(column)} />)
  const result = await bridge.run("Issue board", "moveCard", "Search results layout", "Done")
  expect(result.ok, result.error?.message).toBe(true)
  await settle()
  expect(within(issueColumn("Done")).getByRole("option", { name: "Search results layout" })).toBeTruthy()
  expect(screen.getByRole("meter", { name: "Sprint progress" }).getAttribute("aria-valuetext")).toBe("5 of 14 issues done")
  await waitFor(() => expect(toastTitles()).toContain("Moved “Search results layout” to Done"))
  await userEvent.click(screen.getByRole("button", { name: "Undo" }))
  await settle()
  expect(within(issueColumn("Done")).queryByRole("option", { name: "Search results layout" })).toBeNull()
  expect(screen.getByRole("meter", { name: "Sprint progress" }).getAttribute("aria-valuetext")).toBe("4 of 14 issues done")
  expect(moves).toEqual(["done", expect.any(String)])
})

test("project board: New issue adds one at the end of its column, and the next starts empty", async () => {
  const created: string[] = []
  await open(() => <ProjectBoardTemplate contentElement="div" onCreate={(issue, column) => void created.push(`${issue.title} ${column}`)} />)
  await userEvent.click(screen.getByRole("button", { name: "New issue" }))
  const form = await screen.findByRole("form", { name: "New issue" })
  await userEvent.type(within(form).getByRole("textbox", { name: "Title" }), "Write the launch post")
  await userEvent.click(within(form).getByRole("button", { name: "Add issue" }))
  await waitFor(() => expect(toastTitles().some((t) => t?.startsWith("Added “Write the launch post”"))).toBe(true))
  expect(created).toHaveLength(1)
  const column = created[0]!.split(" ").at(-1)!
  const lane = within(issueBoard()).getAllByRole("listbox").find((l) => l.querySelector("[role=option]:last-child")?.textContent?.includes("Write the launch post"))
  expect(lane, `the new issue ends its column (${column})`).toBeTruthy()
  // A second New issue starts empty.
  await userEvent.click(screen.getByRole("button", { name: "New issue" }))
  const again = await screen.findByRole("form", { name: "New issue" })
  expect((within(again).getByRole("textbox", { name: "Title" }) as HTMLInputElement).value).toBe("")
})

test("project board: the list opens an issue in the card dialog, which edits it in both views", async () => {
  const saved: string[] = []
  await open(() => <ProjectBoardTemplate contentElement="div" onSave={(issue) => void saved.push(issue.title)} />)
  await bridge.run("View", "setValue", "list")
  await waitFor(() => expect(screen.getByRole("grid", { name: "Issue list" })).toBeTruthy())
  const grid = screen.getByRole("grid", { name: "Issue list" })
  const cell = within(grid).getByText("Fix the contact form on Safari")
  await userEvent.click(cell)
  await userEvent.keyboard("{Enter}")
  const dialog = await screen.findByRole("dialog")
  const titleBox = within(dialog).getAllByRole("textbox")[0] as HTMLInputElement
  await userEvent.clear(titleBox)
  await userEvent.type(titleBox, "Fix the Safari contact form")
  await userEvent.click(within(dialog).getByRole("button", { name: /^Save/ }))
  await waitFor(() => expect(saved).toEqual(["Fix the Safari contact form"]))
  await waitFor(() => expect(within(grid).getByText("Fix the Safari contact form")).toBeTruthy())
  await bridge.run("View", "setValue", "board")
  expect(within(issueBoard()).getByRole("option", { name: "Fix the Safari contact form" })).toBeTruthy()
})

const week = () => screen.getByRole("group", { name: "My calendar" })
const event = (name: RegExp) => within(week()).queryByRole("button", { name })

test("calendar: unchecking a calendar hides its events, and checking it brings them back", async () => {
  await open(() => <CalendarAppTemplate contentElement="div" />)
  expect(event(/^Lunch with Ada, Monday/)).toBeTruthy()
  await bridge.run("Personal", "setChecked", false)
  expect(event(/^Lunch with Ada, Monday/)).toBeNull()
  expect(event(/^Design review, Monday/)).toBeTruthy()
  expect(screen.getByRole("list", { name: "Upcoming" }).textContent).not.toContain("Lunch with Ada")
  await bridge.run("Personal", "setChecked", true)
  expect(event(/^Lunch with Ada, Monday/)).toBeTruthy()
})

test("calendar: the small month jumps the week to the day chosen", async () => {
  await open(() => <CalendarAppTemplate contentElement="div" />)
  await bridge.run("November 2026", "setValue", "2026-11-25")
  expect(screen.getByRole("heading", { name: "Nov 23 – 29, 2026" })).toBeTruthy()
  expect(event(/^Design critique, Wednesday, November 25/)).toBeTruthy()
  await bridge.press("Go to today")
  expect(screen.getByRole("heading", { name: "Nov 16 – 22, 2026" })).toBeTruthy()
})

test("calendar: the month lists each day's events; choosing a day opens it", async () => {
  await open(() => <CalendarAppTemplate contentElement="div" />)
  await bridge.run("Calendar layout", "setValue", "month")
  const month = screen.getByRole("grid", { name: "Month of events" })
  const day = within(month).getByRole("gridcell", { name: /November 18/ })
  expect(within(month).getByRole("gridcell", { name: /3 events: Standup at 9:00 AM, 1:1 with Grace at 11:00 AM, Launch rehearsal at 3:00 PM/ })).toBe(day)
  await userEvent.click(day)
  await waitFor(() => expect(bridge.entry("Calendar layout").value).toBe("day"))
  expect(screen.getByRole("heading", { name: "Wednesday, November 18" })).toBeTruthy()
  expect(event(/^Launch rehearsal, Wednesday/)).toBeTruthy()
})

test("calendar: an agent adds an event by the day's name; deleting it asks first and offers Undo", async () => {
  const deleted: string[] = []
  await open(() => <CalendarAppTemplate contentElement="div" onDelete={(e) => void deleted.push(e.title)} />)
  const result = await bridge.run("My calendar", "addEvent", "Thursday", "14:00", "15:00", "Pairing")
  expect(result.ok, result.error?.message).toBe(true)
  await settle()
  expect(event(/^Pairing, Thursday, November 19, 2:00 PM to 3:00 PM/)).toBeTruthy()
  await userEvent.click(event(/^Pairing, Thursday/)!)
  const dialog = await screen.findByRole("dialog")
  await userEvent.click(within(dialog).getByRole("button", { name: "Delete event" }))
  const confirm = await screen.findByRole("alertdialog", { name: "Delete “Pairing”?" })
  await userEvent.click(within(confirm).getAllByRole("button").at(-1)!)
  await settle()
  await waitFor(() => expect(event(/^Pairing, Thursday/)).toBeNull())
  expect(deleted).toEqual(["Pairing"])
  await waitFor(() => expect(toastTitles()).toContain("Deleted “Pairing”"))
  await userEvent.click(screen.getByRole("button", { name: "Undo" }))
  await settle()
  expect(event(/^Pairing, Thursday/)).toBeTruthy()
})

test("calendar: New event goes on the first calendar shown, and a saved event's calendar shows again", async () => {
  const saved: string[] = []
  await open(() => <CalendarAppTemplate contentElement="div" onSave={(e) => void saved.push(`${e.title} ${e.calendar}`)} />)
  await bridge.run("Personal", "setChecked", false)
  await userEvent.click(screen.getAllByRole("button", { name: "New event" })[0]!)
  const dialog = await screen.findByRole("dialog")
  const title = within(dialog).getAllByRole("textbox")[0] as HTMLInputElement
  await userEvent.clear(title)
  await userEvent.type(title, "Planning")
  await userEvent.click(within(dialog).getByRole("button", { name: /^(Save|Add)/ }))
  await waitFor(() => expect(saved).toHaveLength(1))
  expect(saved[0]).toMatch(/^Planning /)
  await waitFor(() => expect(toastTitles()).toContain("Added “Planning”"))
})
