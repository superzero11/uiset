import { appShellTests } from "./app-shell-tests"

// The App shell kit's page; the tests are shared with Solid's App shell page (app-shell-tests.ts).
// The kit page sits in the site's own shell, which shares the remembered sidebar.

appShellTests({ open: (page, search = "") => page.goto(`/docs/kits/app-shell${search}`).then(() => undefined) })
