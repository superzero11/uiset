import { templatesTests } from "./templates-tests"

// The templates on React's pages; the tests are shared with Solid's pages (templates-tests.ts).

templatesTests(
  { goto: (page, template, search) => page.goto(`/templates/${template}${search}`) },
  ["auth", "dashboard", "settings", "admin", "inbox", "chat-app", "pricing", "checkout", "invoice", "ide-app", "project-board", "calendar-app"],
)
