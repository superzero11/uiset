// What's new on the home page, also read by tests/e2e/whats-new.spec.ts. Three, oldest first:
// the row reads left to right in time and has room for three before it scrolls. A release that
// adds something adds its entry here (lint: content/whats-new).
export const whatsNew = [
  {
    date: "2026-12-01",
    title: "UISet for Solid 2",
    href: "/docs/solid",
    what: "Every component, kit and template written in Solid 2, as @uiset/solid: rendered on the server with Solid's start mode, named for agents, and checked in Chrome, WebKit and Firefox. A preview while Solid 2 is new.",
  },
  {
    date: "2026-12-20",
    title: "Toast timers and steppers",
    href: "/docs/components/toast",
    what: "A toast draws a bar that runs out with its timer and pauses under the pointer. The stepper is UI SDK's own now: one tab stop, with arrow keys between the steps. On UI SDK beta.26, in React, Web Components and Solid.",
  },
  {
    date: "2026-12-23",
    title: "Beside shadcn/ui's components",
    href: "/docs/installation#beside-shadcnuis-components",
    what: "One line in components.json puts UISet in components/uiset, clear of shadcn/ui's files. UISet's styles now stay inside its roots, so shadcn/ui's components and your own links keep their look. Checked in a fresh app on shadcn/ui's UI SDK base.",
  },
]
