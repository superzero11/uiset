// What's new on the home page, also read by tests/e2e/whats-new.spec.ts. Three, oldest first:
// the row reads left to right in time and has room for three before it scrolls. A release that
// adds something adds its entry here (lint: content/whats-new).
export const whatsNew = [
  {
    date: "2026-11-28",
    title: "Payments and addresses",
    href: "/docs/kits/payments",
    what: "Ways to pay as radio cards, a card that names its brand, a bank account with its mandate, an order summary with discount codes, and addresses whose fields follow their country, for 252 countries. Card numbers stay secret to agents.",
  },
  {
    date: "2026-11-28",
    title: "Checkout and invoice",
    href: "/templates/checkout",
    what: "A checkout an agent fills and a person pays, and an invoice that writes each address as its country does, says when it's due and prints without its buttons. React and Web Components.",
  },
  {
    date: "2026-12-01",
    title: "UISet for Solid 2",
    href: "/docs/solid",
    what: "Every component, kit and template written in Solid 2, as @uiset/solid: rendered on the server with Solid's start mode, named for agents, and checked in Chrome, WebKit and Firefox. A preview while Solid 2 is new.",
  },
]
