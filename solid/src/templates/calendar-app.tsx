import type { ComponentProps, JSX } from "@solidjs/web"
import { keepFocus } from "@ui-sdk/core"
import { createMemo, createSignal, createUniqueId, For, onSettled, Show } from "solid-js"
import {
  END_HOUR,
  NOW,
  START_HOUR,
  TODAY,
  WEEK_STARTS_ON,
  ZONE,
  at,
  longDay,
  sampleCalendars,
  sampleEvents,
  startingView,
  stepView,
  upcoming,
  viewDays,
  viewTitle,
  viewTracks,
  visibleEvents,
  when,
  type CalendarEvent,
  type CalendarInfo,
  type CalendarView,
} from "../../../registry/uiset/ui/templates/calendar-app-sample"
import { AppShell } from "../app-shell"
import { Button } from "../button"
import { Calendar } from "../calendar"
import { Checkbox, CheckboxGroup } from "../checkbox"
import { Label } from "../label"
import { createScheduleController, EventDialog, MonthView, Schedule, SchedulerToolbar, type EventDraft, type ScheduleChange, type ScheduleEvent } from "../scheduler"
import { Icon } from "../shell/icons"
import { toast } from "../toast"
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip"
import "../../../registry/uiset/ui/templates/templates.css"

// The calendar app template in Solid, as React's (registry/uiset/ui/templates/calendar-app.tsx):
// a day, a week or a month of events from the same sample, with a small month to jump around,
// calendars to show or hide, and what's next. Events are drawn, moved and resized on the
// schedule, and created, edited and deleted in its dialog. Each event's color is its calendar's.

const series = (color: number) => ({ "--series": `var(--chart-${color})` }) as JSX.CSSProperties

function CalendarAppTemplate(props: {
  /** The events when the page opens; the template keeps them after that. */
  defaultEvents?: readonly CalendarEvent[]
  /** Calendars people can show or hide; each one's `color` is a chart slot, 1 to 8. */
  calendars?: readonly CalendarInfo[]
  /** Today, as an ISO date in `timeZone`. Pass the real date in an app; it's fixed for the sample. */
  today?: string
  /** Now, for the current-time line and "Upcoming". */
  now?: Date
  /** The zone event times are in. */
  timeZone?: string
  brand?: JSX.Element
  contentElement?: "main" | "div"
  /** Saves a new or changed event: from the dialog, a drag or the keyboard. */
  onSave?: (event: CalendarEvent) => void
  onDelete?: (event: CalendarEvent) => void
}) {
  const calendars = () => props.calendars ?? sampleCalendars
  const today = () => props.today ?? TODAY
  const now = () => props.now ?? NOW
  const schedule = createScheduleController()
  const [events, setEvents] = createSignal<CalendarEvent[]>(() => [...(props.defaultEvents ?? sampleEvents)])
  const [shown, setShown] = createSignal<string[]>(() => calendars().map((c) => c.id))
  const [view, setView] = createSignal<CalendarView>("week", { ownedWrite: true })
  // On a phone, one day once it's on the page: the server can't know the width.
  onSettled(() => void setView(startingView()))
  const [anchor, setAnchor] = createSignal(today())
  const [miniMonth, setMiniMonth] = createSignal(today().slice(0, 7))
  const [open, setOpen] = createSignal<EventDraft | null>(null)
  const calendarsId = createUniqueId()
  const upcomingId = createUniqueId()

  // Every jump moves the small month along with the view.
  const go = (day: string) => {
    setAnchor(day)
    setMiniMonth(day.slice(0, 7))
  }
  const days = () => viewDays(view(), anchor())
  const tracks = createMemo(() => viewTracks(view(), anchor()))
  const visible = createMemo(() => visibleEvents(events(), calendars(), shown()))
  // New events go on the first calendar that's shown.
  const target = () => calendars().find((c) => shown().includes(c.id)) ?? calendars()[0]!
  const next = () => upcoming(visible() as CalendarEvent[], now())

  const newEvent = () => {
    const inMonth = today().startsWith(anchor().slice(0, 7))
    const track = view() === "month" ? (inMonth ? today() : anchor()) : days().includes(today()) ? today() : days()[0]!
    setOpen({ track, start: 14 * 60, end: 15 * 60, calendar: target().id, color: target().color } as EventDraft)
  }

  const restore = (event: CalendarEvent) => setEvents((all) => (all.some((e) => e.id === event.id) ? all : [...all, event]))

  // The schedule draws only the shown calendars; hidden events stay as they were.
  const change = (drawn: ScheduleEvent[], details: ScheduleChange) => {
    const all = events()
    const ids = new Set(visible().map((e) => e.id))
    setEvents([...all.filter((e) => !ids.has(e.id)), ...(drawn as CalendarEvent[])])
    if (details.action === "delete") {
      const gone = all.find((e) => e.id === details.id)
      if (!gone) return
      props.onDelete?.(gone)
      toast(`Deleted “${gone.title}”`, { action: { label: "Undo", onAction: () => restore(gone) } })
      return
    }
    const changed = drawn.find((e) => e.id === details.id)
    if (changed) props.onSave?.(changed as CalendarEvent)
  }

  const sidebar = (
    <div class="calendar-sidebar">
      {/* Collapsed to icons, New event keeps its name in the hidden label and the tooltip. */}
      <Tooltip>
        <TooltipTrigger render={(part: JSX.HTMLAttributes<HTMLButtonElement>) => <Button {...(part as ComponentProps<typeof Button>)} class="calendar-new" onClick={newEvent} />}>
          <Icon name="plus" />
          <span class="sidebar-label">New event</span>
        </TooltipTrigger>
        {/* Hidden from agents: it repeats the button's name, which a closed tooltip takes (#604). */}
        <TooltipContent side="right" class="sidebar-tooltip" data-agent-hidden="">
          New event
        </TooltipContent>
      </Tooltip>
      <Calendar
        class="calendar-mini"
        value={anchor()}
        month={miniMonth()}
        onMonthChange={(month) => setMiniMonth(String(month))}
        onValueChange={(day) => day && go(String(day))}
        today={today()}
        weekStartsOn={WEEK_STARTS_ON}
        locale="en-US"
      />
      <div class="calendar-side-section">
        <p id={calendarsId} class="sidebar-group-title">
          Calendars
        </p>
        <CheckboxGroup aria-labelledby={calendarsId} class="calendar-list" value={shown()} onValueChange={(value) => setShown(value as string[])}>
          <For each={calendars()} keyed={(c) => c.id}>
            {(c) => (
              <Label class="calendar-list-item" style={series(c().color)}>
                <Checkbox value={c().id} />
                {c().label}
              </Label>
            )}
          </For>
        </CheckboxGroup>
      </div>
      <div class="calendar-side-section">
        <p id={upcomingId} class="sidebar-group-title">
          Upcoming
        </p>
        <Show when={next().length} fallback={<p class="calendar-upcoming-empty">Nothing else on the shown calendars.</p>}>
          <ul class="calendar-upcoming" aria-labelledby={upcomingId}>
            <For each={next()} keyed={(e) => e.id}>
              {(e) => (
                <li>
                  <Button
                    variant="ghost"
                    class="calendar-upcoming-item"
                    style={series(e().color ?? 1)}
                    onClick={() => {
                      if (view() === "month") setView("week")
                      go(e().track)
                      setOpen(e())
                    }}
                  >
                    <span class="calendar-upcoming-title">{e().title}</span>
                    <span class="calendar-upcoming-when">{when(e(), today())}</span>
                  </Button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </div>
    </div>
  )

  return (
    <div class="template-shell">
      <AppShell label="Calendar navigation" brand={<span class="template-brand">{props.brand ?? "Acme Calendar"}</span>} contentElement={props.contentElement ?? "main"} sidebar={sidebar}>
        <div class="calendar-app">
          <h1 class="uiset-visually-hidden">Calendar</h1>
          <SchedulerToolbar
            title={viewTitle(view(), anchor())}
            view={view()}
            onViewChange={(v) => setView(v as CalendarView)}
            unit={view()}
            onToday={() => go(today())}
            onPrevious={() => go(stepView(view(), anchor(), -1))}
            onNext={() => go(stepView(view(), anchor(), 1))}
            onNewEvent={newEvent}
          />
          <Show
            when={view() === "month"}
            fallback={
              <Schedule
                label="My calendar"
                controller={schedule}
                tracks={tracks()}
                events={visible()}
                onEventsChange={change}
                onEventOpen={setOpen}
                onCreate={(span) => ({ ...span, title: "New event", calendar: target().id, color: target().color }) as ScheduleEvent}
                now={now()}
                timeZone={props.timeZone ?? ZONE}
                today={today()}
                startHour={START_HOUR}
                endHour={END_HOUR}
              />
            }
          >
            <MonthView
              label="Month of events"
              month={anchor().slice(0, 7)}
              events={visible()}
              today={today()}
              weekStartsOn={WEEK_STARTS_ON}
              locale="en-US"
              onMonthChange={(month) => go(`${month}-01`)}
              onDayChoose={(day) => {
                go(day)
                setView("day")
                // The month gives way to the day: focus goes to its first event, or the day itself.
                keepFocus(() => schedule.element())
              }}
            />
          </Show>
        </div>
        <EventDialog
          schedule={schedule}
          startHour={START_HOUR}
          endHour={END_HOUR}
          step={15}
          event={open()}
          tracks={view() === "month" ? [{ id: open()?.track ?? anchor(), label: longDay.format(at(open()?.track ?? anchor())) }] : tracks()}
          onClose={() => setOpen(null)}
          onSave={(event) => {
            const saved = { ...event, calendar: (event as CalendarEvent).calendar ?? target().id } as CalendarEvent
            const isNew = !events().some((e) => e.id === saved.id)
            setEvents((all) => (isNew ? [...all, saved] : all.map((e) => (e.id === saved.id ? saved : e))))
            // A saved event shows, even when its calendar was hidden.
            if (!shown().includes(saved.calendar)) setShown((all) => [...all, saved.calendar])
            props.onSave?.(saved)
            toast(isNew ? `Added “${saved.title}”` : `Saved “${saved.title}”`)
          }}
          onDelete={(event) => {
            const gone = events().find((e) => e.id === event.id) ?? (event as CalendarEvent)
            setEvents((all) => all.filter((e) => e.id !== event.id))
            props.onDelete?.(gone)
            toast(`Deleted “${gone.title}”`, { action: { label: "Undo", onAction: () => restore(gone) } })
          }}
        />
      </AppShell>
    </div>
  )
}

export { CalendarAppTemplate, sampleEvents }
export type { CalendarEvent, CalendarInfo }
