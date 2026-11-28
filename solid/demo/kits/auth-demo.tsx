import { createSignal, Match, onSettled, Switch } from "solid-js"
import { Button } from "../../src/button"
import { ForgotPasswordForm, ResetPasswordForm, SignInForm, SignUpForm, VerifyCodeForm } from "../../src/templates/auth"

// The auth screens in Solid, wired as React's demo is (src/site/templates/auth-demo.tsx): links
// move between them, and sample handlers succeed or explain why not. Try "wrong" as the
// password, or 000000 as the code.

const screens = ["sign-in", "sign-up", "forgot-password", "reset-password", "verify"] as const
type Screen = (typeof screens)[number]

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const Brand = () => (
  <>
    <span class="template-logo" aria-hidden="true" />
    Acme Cloud
  </>
)

function AuthDemo() {
  const [screen, setScreen] = createSignal<Screen>("sign-in", { ownedWrite: true })
  onSettled(() => {
    const follow = () => {
      const hash = window.location.hash.slice(1) as Screen
      if (screens.includes(hash)) setScreen(hash)
    }
    follow()
    window.addEventListener("hashchange", follow)
    return () => window.removeEventListener("hashchange", follow)
  })
  const go = (next: Screen) => {
    window.location.hash = next
    setScreen(next)
  }

  return (
    <Switch
      fallback={
        <SignInForm
          brand={<Brand />}
          onSignIn={async ({ password }) => {
            await wait(700)
            if (password === "wrong") return "That email and password don't match. Try again or reset it."
          }}
          alternatives={
            <>
              <Button variant="outline" type="button">
                Continue with a passkey
              </Button>
              <Button variant="outline" type="button">
                Send me a one-time link
              </Button>
            </>
          }
        />
      }
    >
      <Match when={screen() === "sign-up"}>
        <SignUpForm
          brand={<Brand />}
          onSignUp={async () => {
            await wait(600)
            go("verify")
          }}
        />
      </Match>
      <Match when={screen() === "forgot-password"}>
        <ForgotPasswordForm brand={<Brand />} onRequest={() => wait(600)} />
      </Match>
      <Match when={screen() === "reset-password"}>
        <ResetPasswordForm
          brand={<Brand />}
          onReset={async () => {
            await wait(600)
            go("sign-in")
          }}
        />
      </Match>
      <Match when={screen() === "verify"}>
        <VerifyCodeForm
          brand={<Brand />}
          destination="ada@example.com"
          onVerify={async ({ code }) => {
            await wait(500)
            if (code === "000000") return "That code has expired. Send a new one."
            go("sign-in")
          }}
          onResend={() => wait(300)}
        />
      </Match>
    </Switch>
  )
}

export { AuthDemo, screens as authScreens }
