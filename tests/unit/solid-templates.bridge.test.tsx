import { render, screen, within } from "@solidjs/testing-library"
import userEvent from "@testing-library/user-event"
import type { JSX } from "@solidjs/web"
import { afterEach, beforeAll, expect, test } from "vitest"
import { AuthDemo } from "@/solid/demo/kits/auth-demo"
import { SignInForm } from "@/solid/src/templates/auth"
import { PricingTemplate } from "@/solid/src/templates/pricing"
import { Toaster } from "@/solid/src/toast"
import { UISet } from "@/solid/src/uiset"
import { createSolidBridge, settle } from "./solid-bridge"

// The page templates in Solid as their pages show them (solid/demo/templates.tsx), driven through
// the agent bridge by the names people see, with React's assertions
// (tests/unit/templates.bridge.test.tsx), template by template as each is ported.

const bridge = createSolidBridge()

// jsdom has no media queries: every template lays out wide, as at 1440.
beforeAll(() => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
})

afterEach(() => {
  window.location.hash = ""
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
