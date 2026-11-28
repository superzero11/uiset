import { paymentsTests } from "./payments-tests"

// The Payments kit's page; the tests are shared with Solid's Payments page (payments-tests.ts).

paymentsTests({ open: (page, search = "") => page.goto(`/docs/kits/payments${search}`).then(() => undefined) })
