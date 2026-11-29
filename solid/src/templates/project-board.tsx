import type { JSX } from "@solidjs/web"
import { createEffect, createSignal, For, Show, untrack } from "solid-js"
import {
  columnOf,
  dateOf,
  dueDay,
  initials,
  matches,
  priorities,
  priorityOf,
  progress,
  projects,
  sampleColumns,
  sampleIssues,
  sampleLabels,
  sampleLanes,
  samplePeople,
  type Issue,
  type IssueColumn,
  type Lanes,
} from "../../../registry/uiset/ui/templates/project-sample"
import { AppShell, SidebarGroup, SidebarItem, SidebarNav } from "../app-shell"
import { Avatar, AvatarFallback } from "../avatar"
import { Badge } from "../badge"
import { Board, BoardCardDialog, BoardToolbar, createBoardController, type BoardCardData, type BoardLanesChange } from "../board"
import { Button } from "../button"
import { DataGrid, type DataGridColumn } from "../data-grid"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle } from "../dialog"
import { Field, FieldError, FieldLabel, Input } from "../field"
import { Meter, MeterIndicator, MeterTrack, MeterValue } from "../meter"
import { PageHeader } from "../page-header"
import { SegmentedControl, SegmentedControlItem } from "../segmented-control"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "../select"
import { Icon } from "../shell/icons"
import { toast } from "../toast"
import "../../../registry/uiset/ui/templates/templates.css"

// The project board template in Solid, as React's (registry/uiset/ui/templates/project-board.tsx):
// a project's issue tracker with the sprint's progress, its issues as a board or a list, from the
// same sample. Both views read one set of cards and lanes, and the board's dialog edits a card
// from either. The board stays mounted while the list shows, so its rules (column limits) hold for
// edits made from the list too.

type IssueRow = Issue & { status: string; column: string }
type View = "board" | "list"

function ProjectBoardTemplate(props: {
  /** The issues by id when the page opens; the template keeps them after that. */
  defaultCards?: Readonly<Record<string, Issue>>
  /** Each column's issue ids, in order. */
  defaultLanes?: Readonly<Lanes>
  /** The board's columns; a `limit` caps how many issues one holds. The last one is "done". */
  columns?: IssueColumn[]
  /** People an issue can be assigned to; the header shows them as members. */
  people?: string[]
  labels?: string[]
  brand?: JSX.Element
  title?: string
  description?: JSX.Element
  /** Today, for overdue dates. Pass the real date in an app; it's fixed for the sample. */
  today?: string
  contentElement?: "main" | "div"
  /** Saves an edited issue. */
  onSave?: (issue: Issue) => void
  /** Saves a move to another column, by a person, an agent or an Undo. */
  onMove?: (id: string, column: string) => void
  /** Saves a new issue in its column. */
  onCreate?: (issue: Issue, column: string) => void
  onDelete?: (issue: Issue) => void
}) {
  const columns = () => props.columns ?? sampleColumns
  const people = () => props.people ?? samplePeople
  const today = () => props.today ?? "2026-11-16"
  const title = () => props.title ?? "Website relaunch"
  const board = createBoardController()
  const [cards, setCards] = createSignal<Record<string, Issue>>(() => ({ ...(props.defaultCards ?? sampleIssues) }))
  const [lanes, setLanes] = createSignal<Lanes>(() => Object.fromEntries(columns().map((c) => [c.id, [...((props.defaultLanes ?? sampleLanes)[c.id] ?? [])]])))
  const [view, setView] = createSignal<View>("board")
  const [query, setQuery] = createSignal("")
  const [person, setPerson] = createSignal<string | null>(null)
  const [open, setOpen] = createSignal<BoardCardData | null>(null)
  const [creating, setCreating] = createSignal(false)
  const [opened, setOpened] = createSignal(0)
  // Undo reads the lanes as they are when it's pressed, not as they were at the move.
  let lanesNow = untrack(lanes)
  createEffect(lanes, (value) => {
    lanesNow = value
  })
  let undoing = false

  const titleOf = (column: string) => columns().find((c) => c.id === column)?.title ?? column
  const sprint = () => progress(lanes(), columns())
  const filter = (card: BoardCardData) => matches(card, query(), person())
  const doneColumn = () => columns().at(-1)?.id
  const rows = (): IssueRow[] =>
    columns().flatMap((c) => (lanes()[c.id] ?? []).flatMap((id) => (cards()[id] && filter(cards()[id]!) ? [{ ...cards()[id]!, status: c.title, column: c.id }] : [])))

  const undoMove = (key: string, from: string, to: string, at: number) => {
    if (!lanesNow[to]?.includes(key)) return
    undoing = true
    try {
      board.moveCard(key, from, at + 1)
      props.onMove?.(key, from)
      // At once, as the card renders: a toast that no longer has focus doesn't hand it on.
      if (view() === "board") board.focusCard(key)
    } catch (failure) {
      toast((failure as Error).message)
    } finally {
      undoing = false
    }
  }

  const changeLanes = (next: Lanes, { key, from, to }: BoardLanesChange) => {
    const at = lanesNow[from]?.indexOf(key) ?? -1
    lanesNow = next
    setLanes(next)
    if (from === to || undoing || at < 0) return
    props.onMove?.(key, to)
    toast(`Moved “${cards()[key]?.title}” to ${titleOf(to)}`, { action: { label: "Undo", onAction: () => undoMove(key, from, to, at) } })
  }

  const remove = (card: BoardCardData) => {
    const column = columnOf(lanesNow, card.id)
    if (!column) return
    const at = lanesNow[column]!.indexOf(card.id)
    setLanes((all) => ({ ...all, [column]: all[column]!.filter((id) => id !== card.id) }))
    props.onDelete?.(card as Issue)
    toast(`Deleted “${card.title}”`, {
      action: {
        label: "Undo",
        onAction: () =>
          setLanes((all) => {
            const lane = [...(all[column] ?? [])]
            lane.splice(Math.min(at, lane.length), 0, card.id)
            return { ...all, [column]: lane }
          }),
      },
    })
  }

  const create = (event: SubmitEvent & { currentTarget: HTMLFormElement }) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const column = String(data.get("issue-column") || columns()[0]!.id)
    if (!board.hasRoom("", column)) {
      toast(`${titleOf(column)} is full. Finish an issue there first.`)
      return
    }
    const issue: Issue = {
      id: crypto.randomUUID(),
      title: String(data.get("issue-title")),
      assignee: String(data.get("issue-assignee") ?? "") || undefined,
      priority: String(data.get("issue-priority") || "medium") as Issue["priority"],
      due: String(data.get("issue-due") ?? "") || undefined,
      labels: [],
    }
    setCards((all) => ({ ...all, [issue.id]: issue }))
    setLanes((all) => ({ ...all, [column]: [...(all[column] ?? []), issue.id] }))
    props.onCreate?.(issue, column)
    setCreating(false)
    toast(`Added “${issue.title}” to ${titleOf(column)}`)
  }

  const issueColumns = (): DataGridColumn<IssueRow>[] => [
    { id: "title", header: "Title", value: (i) => i.title, width: 280, hideable: false, pinned: true },
    {
      id: "status",
      header: "Status",
      value: (i) => i.status,
      width: 130,
      render: (i) => <Badge tone={i.column === doneColumn() ? "success" : i.column === columns()[0]?.id ? "neutral" : "info"}>{i.status}</Badge>,
    },
    { id: "assignee", header: "Assignee", value: (i) => i.assignee ?? "", text: (i) => i.assignee ?? "Nobody", width: 170 },
    {
      id: "priority",
      header: "Priority",
      type: "number",
      align: "start",
      value: (i) => priorityOf(i).rank,
      text: (i) => priorityOf(i).label,
      width: 110,
      render: (i) => <Badge tone={priorityOf(i).tone}>{priorityOf(i).label}</Badge>,
    },
    {
      id: "due",
      header: "Due",
      type: "date",
      value: (i) => (i.due ? dateOf(i.due) : null),
      text: (i) => (i.due ? dueDay.format(dateOf(i.due)) : ""),
      width: 120,
      render: (i) =>
        i.due && i.due < today() && i.column !== doneColumn() ? <span class="project-overdue">Overdue, {dueDay.format(dateOf(i.due))}</span> : i.due ? dueDay.format(dateOf(i.due)) : null,
    },
  ]

  return (
    <div class="template-shell">
      <AppShell
        label="Project navigation"
        brand={<span class="template-brand">{props.brand ?? "Acme Projects"}</span>}
        contentElement={props.contentElement ?? "main"}
        sidebar={
          <SidebarNav label="Projects and issues">
            <SidebarGroup>
              <SidebarItem href="#my-issues" icon={<Icon name="inbox" />}>
                My issues
              </SidebarItem>
            </SidebarGroup>
            <SidebarGroup title="Projects">
              <For each={projects}>
                {(p) => (
                  <SidebarItem href={`#${p.id}`} current={p.label === title()} icon={<Icon name={p.icon} />}>
                    {p.label}
                  </SidebarItem>
                )}
              </For>
            </SidebarGroup>
          </SidebarNav>
        }
      >
        <div class="project">
          <PageHeader
            title={title()}
            description={props.description ?? "Sprint 24 runs until Friday, November 27."}
            actions={
              <div class="project-actions">
                <ul class="project-members" aria-label="Members">
                  <For each={people()}>
                    {(p) => (
                      <li>
                        <Avatar role="img" aria-label={p} class="project-member">
                          <AvatarFallback>{initials(p)}</AvatarFallback>
                        </Avatar>
                      </li>
                    )}
                  </For>
                </ul>
                <Button
                  onClick={() => {
                    setOpened((n) => n + 1)
                    setCreating(true)
                  }}
                >
                  <Icon name="plus" />
                  New issue
                </Button>
              </div>
            }
          />
          <Meter class="project-progress" value={sprint().done} max={Math.max(sprint().total, 1)} aria-label="Sprint progress" format={() => sprint().text}>
            <span class="project-progress-label">Sprint progress</span>
            <MeterValue />
            <MeterTrack>
              <MeterIndicator />
            </MeterTrack>
          </Meter>
          <BoardToolbar label="Issues" query={query()} onQueryChange={setQuery} people={people()} person={person()} onPersonChange={setPerson}>
            <SegmentedControl aria-label="View" class="project-view-switch" value={view()} onValueChange={(value) => value && setView(value as View)}>
              <SegmentedControlItem value="board">Board</SegmentedControlItem>
              <SegmentedControlItem value="list">List</SegmentedControlItem>
            </SegmentedControl>
          </BoardToolbar>
          <div class="project-view" hidden={view() !== "board"}>
            <Board
              label="Issue board"
              controller={board}
              columns={columns()}
              cards={cards()}
              lanes={lanes()}
              today={today()}
              filter={filter}
              onLanesChange={changeLanes}
              onCardOpen={setOpen}
              onAddCard={(column, name) => {
                const issue: Issue = { id: crypto.randomUUID(), title: name, priority: "medium" }
                setCards((all) => ({ ...all, [issue.id]: issue }))
                setLanes((all) => ({ ...all, [column]: [...(all[column] ?? []), issue.id] }))
                props.onCreate?.(issue, column)
                return issue.id
              }}
            />
          </div>
          <Show when={view() === "list"}>
            <div class="project-view">
              <DataGrid
                label="Issue list"
                rows={rows()}
                columns={issueColumns()}
                getRowId={(i) => i.id}
                onRowAction={(i) => setOpen(cards()[i.id] ?? null)}
                height="26rem"
                locale="en-US"
                empty={query() || person() ? "No issues match. Clear the search or choose Anyone." : "No issues yet."}
              />
            </div>
          </Show>
        </div>
        <BoardCardDialog
          board={board}
          card={open()}
          column={open() ? columnOf(lanes(), open()!.id) : undefined}
          columns={columns()}
          people={people()}
          labels={props.labels ?? sampleLabels}
          onClose={() => setOpen(null)}
          onSave={(card) => {
            setCards((all) => ({ ...all, [card.id]: card as Issue }))
            props.onSave?.(card as Issue)
          }}
          onDelete={remove}
        />
        <Dialog open={creating()} onOpenChange={setCreating}>
          <DialogBackdrop />
          <DialogContent class="board-dialog">
            <DialogTitle>New issue</DialogTitle>
            <DialogDescription>It goes at the end of its column.</DialogDescription>
            {/* Keyed by the opening: each one gets a fresh form. */}
            <For each={[opened()]}>
              {() => (
                <form class="board-dialog-form" onSubmit={create} aria-label="New issue">
                  <Field name="issue-title">
                    <FieldLabel>Title</FieldLabel>
                    <Input required autocomplete="off" />
                    <FieldError match="valueMissing">An issue needs a title.</FieldError>
                  </Field>
                  <div class="board-dialog-row">
                    <Field name="issue-column">
                      <Select name="issue-column" defaultValue={columns()[0]?.id}>
                        <SelectLabel>Column</SelectLabel>
                        <SelectTrigger />
                        <SelectContent>
                          <For each={columns()} keyed={(c) => c.id}>
                            {(c) => {
                              const full = () => c().limit !== undefined && (lanes()[c().id]?.length ?? 0) >= c().limit!
                              return (
                                <SelectItem value={c().id} disabled={full()}>
                                  {full() ? `${c().title} (full)` : c().title}
                                </SelectItem>
                              )
                            }}
                          </For>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field name="issue-assignee">
                      <Select name="issue-assignee" defaultValue="">
                        <SelectLabel>Assignee</SelectLabel>
                        <SelectTrigger />
                        <SelectContent>
                          <SelectItem value="">Nobody</SelectItem>
                          <For each={people()}>{(p) => <SelectItem value={p}>{p}</SelectItem>}</For>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  <div class="board-dialog-row">
                    <Field name="issue-due">
                      <FieldLabel>Due date</FieldLabel>
                      <Input type="date" />
                    </Field>
                    <Field name="issue-priority">
                      <Select name="issue-priority" defaultValue="medium">
                        <SelectLabel>Priority</SelectLabel>
                        <SelectTrigger />
                        <SelectContent>
                          <For each={[...priorities].reverse()}>{(p) => <SelectItem value={p.value}>{p.label}</SelectItem>}</For>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  <div class="board-dialog-actions">
                    <span class="board-dialog-spacer" />
                    <DialogClose>Cancel</DialogClose>
                    <Button type="submit">Add issue</Button>
                  </div>
                </form>
              )}
            </For>
          </DialogContent>
        </Dialog>
      </AppShell>
    </div>
  )
}

export { ProjectBoardTemplate, sampleIssues }
export type { Issue as ProjectIssue, IssueColumn as ProjectColumn }
