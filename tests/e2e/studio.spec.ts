import { studioTests } from "./studio-tests"

// The Studio kit on React's kit page; the tests are shared with Solid's Studio page
// (studio-tests.ts). The page's own parts (its heading, the agent panel) stay in site.spec.ts.

studioTests({ open: (page, search = "") => page.goto(`/docs/kits/studio${search}`).then(() => undefined) })
