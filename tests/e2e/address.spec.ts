import { addressTests } from "./address-tests"

// The Address kit's page; the tests are shared with Solid's Address page (address-tests.ts).

addressTests({ open: (page, search = "") => page.goto(`/docs/kits/address${search}`).then(() => undefined) })
