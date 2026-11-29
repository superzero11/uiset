import type { ComponentProps, JSX } from "@solidjs/web"
import { inputHints, type InputHintKind, type InputHintOptions } from "@ui-sdk/core"
import { createMemo, createSignal, flush, For, onSettled, Show, untrack } from "solid-js"
import {
  folders,
  full,
  initials,
  sampleMessages,
  when,
  type Folder,
  type Message,
} from "../../../registry/uiset/ui/templates/inbox-sample"
import { AppShell, SidebarGroup, SidebarItem, SidebarNav } from "../app-shell"
import { Avatar, AvatarFallback } from "../avatar"
import { Badge } from "../badge"
import { Button } from "../button"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../dialog"
import { EmptyState } from "../empty-state"
import { Field, FieldError, FieldLabel, Input } from "../field"
import { Listbox, ListboxItem } from "../listbox"
import { SearchField } from "../search-field"
import { Icon } from "../shell/icons"
import { Textarea } from "../textarea"
import { toast } from "../toast"
import { Toggle } from "../toggle"
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip"
import "../../../registry/uiset/ui/templates/templates.css"

// The inbox template in Solid, as React's (registry/uiset/ui/templates/inbox.tsx): folders, a
// message list you arrow through (a Listbox), and the message, from the same sample. Compose
// opens a dialog. On narrow screens the list and the message take turns, with a back button.

/** UI SDK's input hints as Solid writes attributes: `autocomplete`, not `autoComplete`. */
const hints = (kind: InputHintKind, options?: InputHintOptions) =>
  Object.fromEntries(
    Object.entries(inputHints(kind, options)).map(([key, value]) => [
      key.toLowerCase(),
      value,
    ]),
  ) as Pick<
    JSX.InputHTMLAttributes<HTMLInputElement>,
    "autocomplete" | "inputmode" | "enterkeyhint" | "autocapitalize" | "spellcheck"
  >

type Draft = { to: string; subject: string }

function InboxTemplate(props: {
  /** The mailbox when the page opens; the template keeps it after that. */
  defaultMessages?: readonly Message[]
  brand?: JSX.Element
  /** "Now", for relative times; pass the real clock in an app. */
  now?: Date
  contentElement?: "main" | "div"
  /** Sends a message; the template adds it to Sent. */
  onSend?: (message: {
    to: string
    subject: string
    body: string
  }) => void | Promise<void>
  /** Saves a move to another folder (archive, trash, back to the inbox). */
  onMove?: (id: string, folder: Message["folder"]) => void
}) {
  const initial = () => props.defaultMessages ?? sampleMessages
  const [messages, setMessages] = createSignal<Message[]>(() => [...initial()])
  const [folder, setFolder] = createSignal<Folder>("inbox")
  const [openId, setOpenId] = createSignal<string | null>(() => initial()[0]?.id ?? null)
  const [reading, setReading] = createSignal(false)
  const [query, setQuery] = createSignal("")
  const [draft, setDraft] = createSignal<Draft | null>(null)
  // Each opening gets a fresh form, so a reply starts with its address and subject.
  const [composed, setComposed] = createSignal(0)
  const compose = (next: Draft) => {
    setComposed((n) => n + 1)
    setDraft(next)
  }
  const now = () => props.now ?? new Date(Date.UTC(2026, 10, 15, 12))
  let list: HTMLElement | undefined
  let heading: HTMLHeadingElement | undefined
  // After opening a message, focus its heading; after Back, the list. Writes land at the next
  // flush, so the page is drawn first.
  const focusAfter = (target: "heading" | "list") => {
    flush()
    if (target === "heading") heading?.focus()
    else
      list
        ?.querySelector<HTMLElement>('[role=option][tabindex="0"], [role=option]')
        ?.focus()
  }

  // Folder links switch the list in place, caught before the link's own handling.
  let shell: HTMLDivElement | undefined
  onSettled(() => {
    const el = shell
    if (!el) return
    const follow = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href^='#']")
      const id = link?.getAttribute("href")?.slice(1) as Folder | undefined
      if (id && folders.some((f) => f.id === id)) {
        event.preventDefault()
        setFolder(id)
        setReading(false)
        setOpenId(null)
      }
    }
    el.addEventListener("click", follow, true)
    return () => el.removeEventListener("click", follow, true)
  })

  const inFolder = (m: Message, f: Folder) =>
    f === "starred" ? m.starred && m.folder !== "trash" : m.folder === f
  const shown = createMemo(() => {
    const words = query().toLowerCase().split(/\s+/).filter(Boolean)
    return messages()
      .filter((m) => inFolder(m, folder()))
      .filter((m) =>
        words.every((w) => `${m.from} ${m.subject} ${m.body}`.toLowerCase().includes(w)),
      )
      .sort((a, b) => b.sent.getTime() - a.sent.getTime())
  })
  const open = () =>
    messages().find((m) => m.id === openId() && shown().includes(m)) ?? null
  const unread = () => messages().filter((m) => m.folder === "inbox" && m.unread).length
  const folderLabel = () => folders.find((f) => f.id === folder())!.label

  const update = (id: string, change: Partial<Message>) =>
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...change } : m)))
  const moveTo = (m: Message, to: Message["folder"]) => {
    const list = shown()
    const index = list.findIndex((x) => x.id === m.id)
    const next = list[index + 1] ?? list[index - 1]
    update(m.id, { folder: to })
    props.onMove?.(m.id, to)
    setOpenId(next?.id ?? null)
    if (next) focusAfter("heading")
    toast(
      to === "trash"
        ? "Moved to Trash"
        : to === "archive"
          ? "Archived"
          : "Moved to Inbox",
      {
        action: {
          label: "Undo",
          onAction: () => {
            update(m.id, { folder: m.folder })
            props.onMove?.(m.id, m.folder)
          },
        },
      },
    )
  }
  const send = async (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const message = {
      to: String(data.get("to")),
      subject: String(data.get("subject")) || "(No subject)",
      body: String(data.get("body")),
    }
    try {
      await props.onSend?.(message)
    } catch {
      toast("Couldn't send. Your message is still here.")
      return
    }
    setMessages((all) => [
      {
        id: crypto.randomUUID(),
        from: "You",
        email: message.to,
        subject: message.subject,
        body: message.body,
        sent: new Date(),
        unread: false,
        starred: false,
        folder: "sent",
      },
      ...all,
    ])
    setDraft(null)
    toast("Message sent")
  }

  return (
    // Folder links switch the list in place. The handler wraps the whole shell, since the
    // sidebar (and its drawer on phones) sits beside the list, not inside it.
    <div
      class="inbox-shell"
      ref={(el: HTMLDivElement) => {
        shell = el
      }}
    >
      <AppShell
        label="Mail navigation"
        brand={<span class="template-brand">{props.brand ?? "Acme Mail"}</span>}
        contentElement={props.contentElement ?? "main"}
        sidebar={
          <>
            {/* Collapsed to icons, Compose keeps its name in the hidden label and the tooltip. */}
            <Tooltip>
              <TooltipTrigger
                render={(part: JSX.HTMLAttributes<HTMLButtonElement>) => (
                  <Button
                    {...(part as ComponentProps<typeof Button>)}
                    class="inbox-compose"
                    onClick={() => compose({ to: "", subject: "" })}
                  />
                )}
              >
                <Icon name="edit" />
                <span class="sidebar-label">Compose</span>
              </TooltipTrigger>
              {/* Hidden from agents: it repeats the button's name, which a closed tooltip takes (#604). */}
              <TooltipContent side="right" class="sidebar-tooltip" data-agent-hidden="">
                Compose
              </TooltipContent>
            </Tooltip>
            <SidebarNav label="Mail folders">
              <SidebarGroup>
                <For each={folders}>
                  {(f) => (
                    <SidebarItem
                      href={`#${f.id}`}
                      current={folder() === f.id}
                      icon={<Icon name={f.icon} />}
                      badge={
                        f.id === "inbox" && unread() ? (
                          <Badge tone="info">{unread()}</Badge>
                        ) : undefined
                      }
                    >
                      {f.label}
                    </SidebarItem>
                  )}
                </For>
              </SidebarGroup>
            </SidebarNav>
          </>
        }
      >
        <div class="inbox" data-reading={reading() ? "" : undefined}>
          <section
            class="inbox-list"
            aria-label="Messages"
            ref={(el: HTMLElement) => {
              list = el
            }}
          >
            <div class="inbox-list-header">
              <h1 class="inbox-title">{folderLabel()}</h1>
              <SearchField
                label="Search mail"
                placeholder="Search mail…"
                value={query()}
                onValueChange={(v: string) => setQuery(v)}
                shortcut="/"
              />
            </div>
            <Show
              when={shown().length}
              fallback={
                <EmptyState
                  icon="inbox"
                  level={2}
                  title={query() ? "No messages match" : "Nothing here"}
                  description={
                    query()
                      ? "Try other words, or search another folder."
                      : "Messages you move here show up in this list."
                  }
                />
              }
            >
              {/* Arrows browse; Enter, Space or a press opens, and focus moves to the message. */}
              <Listbox
                aria-label={`${folderLabel()} messages`}
                class="inbox-messages"
                activation="manual"
                value={open()?.id ?? null}
                onValueChange={(id) => {
                  if (!id) return
                  setOpenId(String(id))
                  update(String(id), { unread: false })
                  setReading(true)
                  focusAfter("heading")
                }}
              >
                <For each={shown()} keyed={(m) => m.id}>
                  {(m) => (
                    <ListboxItem
                      value={m().id}
                      label={`${m().unread ? "Unread, " : ""}${m().from}, ${m().subject}`}
                      class="inbox-message"
                      data-unread={m().unread ? "" : undefined}
                    >
                      <span class="inbox-message-top">
                        <span class="inbox-from">{m().from}</span>
                        <time datetime={m().sent.toISOString()}>
                          {when(m().sent, now())}
                        </time>
                      </span>
                      <span class="inbox-subject">
                        <Show when={m().unread}>
                          <span class="inbox-dot" aria-hidden="true" />
                        </Show>
                        {m().subject}
                      </span>
                      <span class="inbox-preview">{m().body}</span>
                    </ListboxItem>
                  )}
                </For>
              </Listbox>
            </Show>
          </section>
          <section class="inbox-reader" aria-label="Message">
            <Show
              when={open()}
              fallback={
                <EmptyState
                  icon="mail"
                  level={2}
                  title="No message selected"
                  description="Choose one from the list."
                />
              }
            >
              {(message) => (
                <article class="inbox-article">
                  <div class="inbox-actions" role="group" aria-label="Message actions">
                    <Button
                      variant="ghost"
                      class="inbox-back"
                      onClick={() => {
                        setReading(false)
                        setOpenId(null)
                        focusAfter("list")
                      }}
                    >
                      <Icon name="chevron" class="inbox-back-icon" />
                      Back to messages
                    </Button>
                    <Toggle
                      pressed={message().starred}
                      onPressedChange={(starred: boolean) =>
                        update(message().id, { starred })
                      }
                      aria-label="Star this message"
                      data-variant="ghost"
                    >
                      <Icon name="star" />
                    </Toggle>
                    <Show
                      when={message().folder !== "inbox" && message().folder !== "sent"}
                    >
                      <Button variant="ghost" onClick={() => moveTo(message(), "inbox")}>
                        <Icon name="inbox" />
                        <span class="inbox-action-label">Move to Inbox</span>
                      </Button>
                    </Show>
                    <Show when={message().folder !== "archive"}>
                      <Button
                        variant="ghost"
                        onClick={() => moveTo(message(), "archive")}
                      >
                        <Icon name="archive" />
                        <span class="inbox-action-label">Archive message</span>
                      </Button>
                    </Show>
                    <Show when={message().folder !== "trash"}>
                      <Button
                        variant="ghost"
                        onClick={() => moveTo(message(), "trash")}
                        data-agent-confirm={`Moves "${message().subject}" to Trash`}
                      >
                        <Icon name="trash" />
                        <span class="inbox-action-label">Delete message</span>
                      </Button>
                    </Show>
                  </div>
                  <header class="inbox-article-header">
                    <h2
                      class="inbox-article-subject"
                      ref={(el: HTMLHeadingElement) => {
                        heading = el
                      }}
                      tabindex={-1}
                    >
                      {message().subject}
                    </h2>
                    <Show when={message().label}>
                      {(label) => <Badge tone="info">{label()}</Badge>}
                    </Show>
                    <div class="inbox-sender">
                      <Avatar role="img" aria-label={message().from}>
                        <AvatarFallback>{initials(message().from)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <strong>{message().from}</strong>
                        <span class="inbox-email">{message().email}</span>
                      </div>
                      <time datetime={message().sent.toISOString()}>
                        {full.format(message().sent)}
                      </time>
                    </div>
                  </header>
                  <p class="inbox-body">{message().body}</p>
                  <Button
                    variant="outline"
                    onClick={() =>
                      compose({
                        to: message().email,
                        subject: message().subject.startsWith("Re: ")
                          ? message().subject
                          : `Re: ${message().subject}`,
                      })
                    }
                    class="inbox-reply"
                  >
                    Reply to {message().from}
                  </Button>
                </article>
              )}
            </Show>
          </section>
        </div>
        <Dialog
          open={draft() !== null}
          onOpenChange={(isOpen: boolean) => !isOpen && setDraft(null)}
        >
          <DialogBackdrop />
          <DialogContent class="inbox-composer">
            <DialogTitle>
              {draft()?.subject ? draft()!.subject : "New message"}
            </DialogTitle>
            <DialogDescription>Separate several addresses with commas.</DialogDescription>
            <For each={[composed()]}>
              {() => {
                // A value, not a default: Chrome shows no default on an email field with
                // `multiple`, and Solid's input writes the default after it (UI SDK issue 40).
                const [to, setTo] = createSignal(untrack(() => draft()?.to ?? ""))
                return (
                  <form class="admin-form" onSubmit={send} aria-label="New message">
                    <Field name="to">
                      <FieldLabel>To</FieldLabel>
                      <Input
                        type="email"
                        multiple
                        required
                        value={to()}
                        onValueChange={(value: string) => setTo(value)}
                        {...hints("email", { enter: "next" })}
                      />
                      <FieldError match="valueMissing">
                        Add someone to send to.
                      </FieldError>
                      <FieldError match="typeMismatch">
                        Use addresses like grace@example.com, separated by commas.
                      </FieldError>
                    </Field>
                    <Field name="subject">
                      <FieldLabel>Subject</FieldLabel>
                      <Input autocomplete="off" defaultValue={draft()?.subject} />
                    </Field>
                    <Field name="body">
                      <FieldLabel>Message</FieldLabel>
                      <Textarea
                        required
                        autoResize
                        {...(hints("message") as Record<string, string>)}
                      />
                      <FieldError match="valueMissing">Write something first.</FieldError>
                    </Field>
                    <div class="admin-form-actions">
                      <DialogClose>Discard</DialogClose>
                      <Button type="submit">
                        <Icon name="send" />
                        Send
                      </Button>
                    </div>
                  </form>
                )
              }}
            </For>
          </DialogContent>
        </Dialog>
      </AppShell>
    </div>
  )
}

export { InboxTemplate, sampleMessages }
export type { Message as InboxMessage }
