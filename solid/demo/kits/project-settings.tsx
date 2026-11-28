import { createSignal, Show } from "solid-js"
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from "../../src/dialog"
import { Button } from "../../src/button"
import { Field, FieldLabel, Input } from "../../src/field"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "../../src/select"
import { Switch } from "../../src/switch"

// The settings the Agent Console's agent changes: React's (src/site/project-settings.tsx).

function ProjectSettings() {
  const [notice, setNotice] = createSignal<string | null>(null)
  // The name as it reads now (a person or an agent may have changed it).
  const [name, setName] = createSignal("Apollo")
  const [deleted, setDeleted] = createSignal(false)

  return (
    <Show
      when={!deleted()}
      fallback={
        <div id="project-settings" class="project-settings project-deleted">
          <p>The project was deleted. In this demo nothing is lost.</p>
          <Button onClick={() => setDeleted(false)}>Bring it back</Button>
        </div>
      }
    >
      <div id="project-settings" class="project-settings">
        <form
          id="project-form"
          class="project-fields"
          aria-label="Project settings"
          onSubmit={(event) => {
            event.preventDefault()
            setNotice("Saved.")
          }}
        >
          <Field name="project-name">
            <FieldLabel>Project name</FieldLabel>
            <Input defaultValue="Apollo" autocomplete="off" spellcheck={false} onValueChange={(value: string) => setName(value.trim() || "this project")} />
          </Field>
          <div class="project-row">
            <div class="project-select">
              <Select name="visibility" defaultValue="private">
                <SelectLabel>Visibility</SelectLabel>
                <SelectTrigger />
                <SelectContent>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="internal">Internal</SelectItem>
                  <SelectItem value="public">Public</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="project-select">
              <Select name="region" defaultValue="north-america">
                <SelectLabel>Region</SelectLabel>
                <SelectTrigger />
                <SelectContent>
                  <SelectItem value="north-america">North America</SelectItem>
                  <SelectItem value="europe">Europe</SelectItem>
                  <SelectItem value="asia-pacific">Asia Pacific</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Field class="project-switch">
            <FieldLabel>Weekly digest</FieldLabel>
            <Switch name="weekly-digest" />
          </Field>
          <Field class="project-switch">
            <FieldLabel>Deploy on push</FieldLabel>
            <Switch name="deploy-on-push" defaultChecked />
          </Field>
        </form>
        <div class="project-actions">
          <Button type="submit" form="project-form">
            Save project
          </Button>
          <AlertDialog>
            <AlertDialogTrigger>Delete project</AlertDialogTrigger>
            <AlertDialogBackdrop />
            <AlertDialogContent>
              <AlertDialogTitle>Delete {name()}?</AlertDialogTitle>
              <AlertDialogDescription>Its deployments, domains and settings go too. This can’t be undone.</AlertDialogDescription>
              <div class="project-actions">
                <AlertDialogClose>Keep it</AlertDialogClose>
                <AlertDialogClose
                  value="confirm"
                  data-variant="destructive"
                  data-agent-confirm={`Deletes the ${name()} project with its deployments, domains and settings`}
                  onClick={() => setDeleted(true)}
                >
                  Delete forever
                </AlertDialogClose>
              </div>
            </AlertDialogContent>
          </AlertDialog>
          <output class="project-notice" aria-live="polite">
            {notice()}
          </output>
        </div>
      </div>
    </Show>
  )
}

export { ProjectSettings }
