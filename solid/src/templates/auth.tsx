import type { JSX } from "@solidjs/web"
import { inputHints, type InputHintKind, type InputHintOptions } from "@ui-sdk/core"
import { createEffect, createSignal, createUniqueId, Show } from "solid-js"
import { Alert } from "../alert"
import { Button } from "../button"
import { Checkbox } from "../checkbox"
import { Field, FieldDescription, FieldError, FieldLabel, Input } from "../field"
import { Meter } from "../meter"
import { OTPInput } from "../otp-input"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "../password-input"
import { Spinner } from "../spinner"
import "../../../registry/uiset/ui/templates/templates.css"

// The auth template in Solid, as React's (registry/uiset/ui/templates/auth.tsx): sign in, sign
// up, forgot and reset password, and verify a code. Each form takes an async handler: return
// nothing on success, or a message to show. Browser checks run first, and the first problem
// takes focus; your message shows above the form and is announced.

type AuthResult = string | void | undefined
type Handler<Values> = (values: Values) => Promise<AuthResult> | AuthResult

/** UI SDK's input hints as Solid writes attributes: `autocomplete`, not `autoComplete`. */
const hints = (kind: InputHintKind, options?: InputHintOptions) =>
  Object.fromEntries(Object.entries(inputHints(kind, options)).map(([key, value]) => [key.toLowerCase(), value])) as Pick<
    JSX.InputHTMLAttributes<HTMLInputElement>,
    "autocomplete" | "inputmode" | "enterkeyhint" | "autocapitalize" | "spellcheck"
  >

function createAuthSubmit<Values>(handler: () => Handler<Values>, read: (form: FormData) => Values) {
  const [error, setError] = createSignal<string | null>(null)
  const [pending, setPending] = createSignal(false)
  const [done, setDone] = createSignal(false)
  let busy = false
  const onSubmit = async (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    event.preventDefault()
    if (busy) return
    busy = true
    setPending(true)
    setError(null)
    try {
      const result = await handler()(read(new FormData(event.currentTarget)))
      if (typeof result === "string" && result) setError(result)
      else setDone(true)
    } catch {
      setError("Something went wrong. Check your connection and try again.")
    } finally {
      busy = false
      setPending(false)
    }
  }
  return { error, pending, done, onSubmit, clearError: () => setError(null), showError: (text: string) => setError(text) }
}

function FormError(props: { error: string | null }) {
  return (
    <Show when={props.error}>
      {(text) => (
        <Alert tone="danger" urgent>
          {text()}
        </Alert>
      )}
    </Show>
  )
}

function SubmitButton(props: { pending: boolean; children: string; busy: string }) {
  // Stays enabled while busy, so focus never drops to the page; repeat presses are ignored.
  return (
    <Button type="submit" class="auth-submit" aria-disabled={props.pending ? "true" : undefined} data-pending={props.pending ? "" : undefined}>
      <Show when={props.pending} fallback={props.children}>
        <Spinner label={props.busy} /> <span aria-hidden="true">{props.busy}</span>
      </Show>
    </Button>
  )
}

/** A centered panel with your brand, a heading and the form. Each auth screen uses it. */
function AuthLayout(props: { brand?: JSX.Element; title: string; description?: JSX.Element; children: JSX.Element; footer?: JSX.Element }) {
  return (
    <div class="auth-layout">
      <div class="auth-panel">
        <Show when={props.brand}>{(brand) => <div class="auth-brand">{brand()}</div>}</Show>
        <div class="auth-heading">
          <h1 class="auth-title">{props.title}</h1>
          <Show when={props.description}>{(description) => <p class="auth-description">{description()}</p>}</Show>
        </div>
        {props.children}
        <Show when={props.footer}>{(footer) => <div class="auth-footer">{footer()}</div>}</Show>
      </div>
    </div>
  )
}

type SignInValues = { email: string; password: string; remember: boolean }

function SignInForm(props: {
  onSignIn: Handler<SignInValues>
  forgotHref?: string
  signUpHref?: string
  /** Other ways in, like "Continue with a passkey", shown under a divider. */
  alternatives?: JSX.Element
  brand?: JSX.Element
}) {
  const form = createAuthSubmit(
    () => props.onSignIn,
    (data) => ({ email: String(data.get("email") ?? ""), password: String(data.get("password") ?? ""), remember: data.get("remember") === "on" }),
  )
  return (
    <AuthLayout
      brand={props.brand}
      title="Sign in"
      description="Welcome back."
      footer={
        <>
          New here? <a href={props.signUpHref ?? "#sign-up"}>Create an account</a>
        </>
      }
    >
      <form class="auth-form" onSubmit={form.onSubmit} aria-label="Sign in">
        <FormError error={form.error()} />
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" required {...hints("email", { enter: "next" })} onValueChange={form.clearError} />
          <FieldError match="valueMissing">Enter your email address.</FieldError>
          <FieldError match="typeMismatch">Enter an email address like ada@example.com.</FieldError>
        </Field>
        <Field name="password">
          <div class="auth-label-row">
            <FieldLabel>Password</FieldLabel>
            <a href={props.forgotHref ?? "#forgot-password"} class="auth-link">
              Forgot password?
            </a>
          </div>
          <PasswordInput required autoComplete="current-password" data-agent-secret="">
            <PasswordInputControl enterkeyhint="done" />
            <PasswordInputToggle aria-label="Show password" />
          </PasswordInput>
          <FieldError match="valueMissing">Enter your password.</FieldError>
        </Field>
        <Field name="remember" class="auth-check">
          <Checkbox />
          <FieldLabel>Keep me signed in</FieldLabel>
        </Field>
        <SubmitButton pending={form.pending()} busy="Signing in…">
          Sign in
        </SubmitButton>
        <Show when={props.alternatives}>
          {(alternatives) => (
            <>
              <p class="auth-divider">
                <span>or</span>
              </p>
              <div class="auth-alternatives">{alternatives()}</div>
            </>
          )}
        </Show>
      </form>
    </AuthLayout>
  )
}

/** 0–4 from length and variety: a nudge, not a rule. Your server decides what's allowed. */
function passwordStrength(password: string) {
  let score = 0
  if (password.length >= 10) score++
  if (password.length >= 14) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++
  return password ? Math.max(1, score) : 0
}
const strengthWords = ["", "Weak", "Fair", "Good", "Strong"]

function NewPassword(props: { label: string; name?: string }) {
  const [password, setPassword] = createSignal("")
  const strength = () => passwordStrength(password())
  return (
    <Field name={props.name ?? "password"}>
      <FieldLabel>{props.label}</FieldLabel>
      <PasswordInput required autoComplete="new-password" data-agent-secret="" onValueChange={(value) => setPassword(value)}>
        {/* @ui-sdk/solid's password input writes its value back as a person types, which loses
            the browser's "too short" check (UI SDK issue 39); a pattern is checked either way. */}
        <PasswordInputControl minlength={10} pattern=".{10,}" />
        <PasswordInputToggle aria-label={`Show ${props.label.toLowerCase()}`} />
      </PasswordInput>
      <FieldDescription>At least 10 characters. Longer is stronger.</FieldDescription>
      <Meter
        class="auth-strength"
        aria-label={`${props.label} strength`}
        value={strength()}
        max={4}
        format={(value: number) => (value ? strengthWords[value]! : "Not set")}
        data-strength={strength()}
        data-agent-hidden=""
      />
      <FieldError match="valueMissing">Choose a password.</FieldError>
      {/* The pattern's check, not "tooShort", which Solid's password input loses (issue 39). */}
      <FieldError match="patternMismatch">Use at least 10 characters.</FieldError>
    </Field>
  )
}

type SignUpValues = { name: string; email: string; password: string }

function SignUpForm(props: { onSignUp: Handler<SignUpValues>; signInHref?: string; termsHref?: string; brand?: JSX.Element }) {
  const form = createAuthSubmit(
    () => props.onSignUp,
    (data) => ({ name: String(data.get("name") ?? ""), email: String(data.get("email") ?? ""), password: String(data.get("password") ?? "") }),
  )
  return (
    <AuthLayout
      brand={props.brand}
      title="Create an account"
      description="It takes a minute."
      footer={
        <>
          Already have an account? <a href={props.signInHref ?? "#sign-in"}>Sign in</a>
        </>
      }
    >
      <form class="auth-form" onSubmit={form.onSubmit} aria-label="Create an account">
        <FormError error={form.error()} />
        <Field name="name">
          <FieldLabel>Full name</FieldLabel>
          <Input required {...hints("name", { enter: "next" })} />
          <FieldError match="valueMissing">Enter your name.</FieldError>
        </Field>
        <Field name="email">
          <FieldLabel>Work email</FieldLabel>
          <Input type="email" required {...hints("email", { enter: "next" })} onValueChange={form.clearError} />
          <FieldError match="valueMissing">Enter your email address.</FieldError>
          <FieldError match="typeMismatch">Enter an email address like ada@example.com.</FieldError>
        </Field>
        <NewPassword label="New password" />
        <Field name="terms" class="auth-check">
          <Checkbox required />
          <FieldLabel>
            I agree to the <a href={props.termsHref ?? "#terms"}>terms</a>
          </FieldLabel>
          <FieldError match="valueMissing">Accept the terms to continue.</FieldError>
        </Field>
        <SubmitButton pending={form.pending()} busy="Creating your account…">
          Create account
        </SubmitButton>
      </form>
    </AuthLayout>
  )
}

function ForgotPasswordForm(props: { onRequest: Handler<{ email: string }>; signInHref?: string; brand?: JSX.Element }) {
  const [email, setEmail] = createSignal("")
  const form = createAuthSubmit(
    () => props.onRequest,
    (data) => ({ email: String(data.get("email") ?? "") }),
  )
  return (
    <AuthLayout
      brand={props.brand}
      title={form.done() ? "Check your email" : "Reset your password"}
      description={form.done() ? `If ${email()} has an account, a reset link is on its way. It works for 30 minutes.` : "Enter your email and we'll send you a link."}
      footer={<a href={props.signInHref ?? "#sign-in"}>Back to sign in</a>}
    >
      <Show
        when={!form.done()}
        fallback={
          <Alert tone="success" live>
            Link sent. You can close this page.
          </Alert>
        }
      >
        <form class="auth-form" onSubmit={form.onSubmit} aria-label="Reset your password">
          <FormError error={form.error()} />
          <Field name="email">
            <FieldLabel>Email</FieldLabel>
            <Input type="email" required value={email()} onValueChange={(value) => setEmail(value)} {...hints("email", { enter: "send" })} />
            <FieldError match="valueMissing">Enter your email address.</FieldError>
            <FieldError match="typeMismatch">Enter an email address like ada@example.com.</FieldError>
          </Field>
          <SubmitButton pending={form.pending()} busy="Sending…">
            Send reset link
          </SubmitButton>
        </form>
      </Show>
    </AuthLayout>
  )
}

function ResetPasswordForm(props: { onReset: Handler<{ password: string }>; brand?: JSX.Element }) {
  const [mismatch, setMismatch] = createSignal(false)
  const confirmId = createUniqueId()
  const form = createAuthSubmit(
    () => props.onReset,
    (data) => ({ password: String(data.get("password") ?? "") }),
  )
  return (
    <AuthLayout brand={props.brand} title="Choose a new password" description="You'll use it the next time you sign in.">
      <form
        class="auth-form"
        aria-label="Choose a new password"
        onSubmit={(event) => {
          const data = new FormData(event.currentTarget)
          if (data.get("password") !== data.get("confirm")) {
            event.preventDefault()
            setMismatch(true)
            document.getElementById(confirmId)?.focus()
            return
          }
          // They match now, whichever field changed.
          setMismatch(false)
          void form.onSubmit(event)
        }}
      >
        <FormError error={form.error()} />
        <NewPassword label="New password" />
        <Field name="confirm" invalid={mismatch() ? true : undefined}>
          <FieldLabel>Confirm new password</FieldLabel>
          <PasswordInput required autoComplete="new-password" data-agent-secret="" onValueChange={() => setMismatch(false)}>
            <PasswordInputControl id={confirmId} />
            <PasswordInputToggle aria-label="Show confirmed password" />
          </PasswordInput>
          <FieldError match="valueMissing">Type the password again.</FieldError>
          <Show when={mismatch()}>
            <FieldError match>The passwords don't match.</FieldError>
          </Show>
        </Field>
        <SubmitButton pending={form.pending()} busy="Saving…">
          Save password
        </SubmitButton>
      </form>
    </AuthLayout>
  )
}

function VerifyCodeForm(props: {
  onVerify: Handler<{ code: string }>
  /** Sends a new code; the button waits 30 seconds between sends. */
  onResend?: () => void | Promise<void>
  /** Where the code went, like "ada@example.com". */
  destination: string
  length?: number
  brand?: JSX.Element
}) {
  const length = () => props.length ?? 6
  const [wait, setWait] = createSignal(30)
  const form = createAuthSubmit(
    () => props.onVerify,
    (data) => ({ code: String(data.get("code") ?? "") }),
  )
  createEffect(wait, (left) => {
    if (left <= 0) return
    const timer = setTimeout(() => setWait(left - 1), 1000)
    return () => clearTimeout(timer)
  })
  return (
    <AuthLayout brand={props.brand} title="Enter your code" description={`We sent a ${length()}-digit code to ${props.destination}.`}>
      <form class="auth-form" aria-label="Enter your code" onSubmit={form.onSubmit}>
        <FormError error={form.error()} />
        {/* The code field checks itself: empty and partial codes stop the submit with a message. */}
        <Field name="code">
          <FieldLabel>Verification code</FieldLabel>
          <OTPInput name="code" required maxLength={length()} onValueChange={() => form.clearError()} autoComplete="one-time-code" />
          <FieldError match="valueMissing">Enter the {length()}-digit code.</FieldError>
          <FieldError match="tooShort">Enter all {length()} digits.</FieldError>
        </Field>
        <SubmitButton pending={form.pending()} busy="Checking…">
          Verify
        </SubmitButton>
        <Show when={props.onResend}>
          {(resend) => (
            <Button
              type="button"
              variant="ghost"
              aria-disabled={wait() > 0 ? "true" : undefined}
              onClick={async () => {
                if (wait() > 0) return
                // The wait starts now, so a second press can't send a second code.
                setWait(30)
                try {
                  await resend()()
                } catch {
                  setWait(0)
                  form.showError("Couldn't send a new code. Try again.")
                }
              }}
            >
              {wait() > 0 ? `Send a new code in ${wait()}s` : "Send a new code"}
            </Button>
          )}
        </Show>
      </form>
    </AuthLayout>
  )
}

export { AuthLayout, ForgotPasswordForm, passwordStrength, ResetPasswordForm, SignInForm, SignUpForm, VerifyCodeForm }
export type { AuthResult, SignInValues, SignUpValues }
