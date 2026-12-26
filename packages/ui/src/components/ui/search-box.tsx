import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"
import { Search } from "lucide-react"
import { stateTransitionClass } from "../../lib/motion"
import type { AccessibleNameProps } from "../../lib/props"

// components::REQ-003, components::REQ-001/AC-04, components::CON-003: from Mira's input-group, its inline-start addon
// and its input. Its focus: components::REQ-001/AC-01, components::REQ-003/AC-02. The icon lies over the field's
// leading padding and lets the pointer through to the field. The field is a text field announced as a search field
// rather than a search-type field, so the browser draws no clear button in it. Disabled, the whole box, icon included,
// lets the pointer through (components::REQ-001/AC-02).
const rootClass = "relative has-disabled:pointer-events-none has-disabled:opacity-45"
const iconClass = "pointer-events-none absolute inset-y-0 left-2.25 my-auto size-3.5 text-faint-foreground"
const fieldClass = cn(
  "h-7 w-full min-w-0 rounded-sm border border-field-border bg-field ps-7 pe-2.5 text-sm text-foreground shadow-field outline-none placeholder:text-muted-foreground not-focus:hover:border-field-hover-border not-focus:hover:bg-field-hover focus:border-ring focus:bg-card focus:shadow-field-focus",
  stateTransitionClass,
)

type BaseProps = Omit<
  InputPrimitive.Props,
  "aria-label" | "aria-labelledby" | "className" | "placeholder" | "role" | "type"
> & {
  // Sets the box's width and place in the layout
  className?: string
  placeholder: string
}

// components::CON-001
export type SearchBoxProps = BaseProps & AccessibleNameProps

const fieldType = "text"
const fieldRole = "searchbox"

function SearchBox({ className, ...props }: SearchBoxProps) {
  return (
    <div className={cn(rootClass, className)}>
      <Search aria-hidden className={iconClass} />
      <InputPrimitive type={fieldType} role={fieldRole} className={fieldClass} {...props} />
    </div>
  )
}

export { SearchBox }
