import { render } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import { TemplateFrame } from "./templates"
import "./kits.css"

// A template's page: solid/<id>.html, the template named by the file.
Object.assign(window, { agent: createAgent() })

const id = location.pathname.split("/").pop()!.replace(/\.html$/, "")
render(() => <TemplateFrame id={id} />, document.getElementById("app")!)
