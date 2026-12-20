import type { ComponentProps } from "@solidjs/web"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger as SelectTriggerRoot, SelectValue } from "@ui-sdk/solid/select"

function SelectTrigger(props: ComponentProps<typeof SelectTriggerRoot>) {
  // With no children the trigger shows the value, written as plain JSX: a default chosen inside
  // the children (`props.children ?? <SelectValue />`) was built on a pass the server didn't
  // make (UI SDK beta.19), and hydration missed it.
  if ("children" in props) return <SelectTriggerRoot {...props} />
  return (
    <SelectTriggerRoot {...props}>
      <SelectValue />
    </SelectTriggerRoot>
  )
}

export { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger, SelectValue }
export {
  SelectArrow,
  SelectClear,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectInput,
  SelectItemIcon,
  SelectItemIndicator,
  SelectItemText,
  SelectItems,
  SelectList,
  SelectScrollDownArrow,
  SelectScrollUpArrow,
  SelectSelectAll,
  SelectSeparator,
  SelectStatus,
  SelectValueIcon,
  createSelectController,
} from "@ui-sdk/solid/select"
