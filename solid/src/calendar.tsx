import type { ComponentProps } from "@solidjs/web"
import {
  Calendar as CalendarRoot,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/solid/calendar"

function Calendar(props: ComponentProps<typeof CalendarRoot>) {
  // No children: the default, as plain JSX. Chosen inside the children
  // (`props.children ?? …`), it was built on a pass the server didn't make (UI SDK beta.19).
  if ("children" in props) return <CalendarRoot {...props} />
  return (
    <CalendarRoot {...props}>
      <>
        <CalendarPrevious />
        <CalendarHeading />
        <CalendarNext />
        <CalendarGrid>
          <CalendarWeekdays>{(index) => <CalendarWeekday index={index} />}</CalendarWeekdays>
          <CalendarWeeks>{(cell) => <CalendarDay value={cell.date} />}</CalendarWeeks>
        </CalendarGrid>
      </>
    </CalendarRoot>
  )
}

export { Calendar, CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks }
export { CalendarMonthSelect, CalendarYearSelect, createCalendarController } from "@ui-sdk/solid/calendar"
