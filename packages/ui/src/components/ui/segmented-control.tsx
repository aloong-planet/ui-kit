import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import { useState, type ReactNode } from "react"
import { useValueNoneOfOptionsWarning } from "../../hooks/use-value-none-of-options-warning"
import { focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"
import type { AccessibleNameProps, SelectedValueProps } from "../../lib/props"

// components::REQ-005, components::REQ-001/AC-04, components::CON-003: from Mira's toggle-group and toggle.
//
// The container and its segments (selection-look::REQ-004), the selected segment (components::REQ-005/AC-01). The
// container does not clip its segments, so the chosen one's shadow shows. Keyboard focus by components::REQ-001/AC-01.
// A disabled control lets the pointer through as a whole (components::REQ-001/AC-02). Its labels
// (components::REQ-001/AC-05).
const groupClass =
  "inline-flex max-w-full min-w-0 rounded-xl border border-choice-border bg-choice p-0.5 shadow-choice sheen data-disabled:pointer-events-none data-disabled:opacity-45"

const segmentVariants = cva(
  ["block min-w-0 cursor-pointer truncate rounded-lg border border-transparent text-center text-muted-foreground outline-none select-none data-unchecked:hover:bg-segment-hover data-unchecked:hover:text-foreground data-unchecked:focus-visible:bg-segment-hover data-unchecked:focus-visible:text-foreground data-checked:border-chosen-border data-checked:bg-segment-chosen data-checked:font-medium data-checked:text-primary-strong data-checked:shadow-chosen", stateTransitionClass, focusVisibleClass],
  {
    variants: {
      // The line height fills the segment's box, inside its border and the container's border and room, which centres
      // the label and keeps the control as tall as its size (components::REQ-005/AC-04)
      size: {
        default: "px-3 text-sm leading-5",
        sm: "px-2.5 text-xs leading-3.5",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
)

type Option<V extends string> = { value: V; label: ReactNode }

type BaseProps<V extends string> = Omit<
  RadioGroupPrimitive.Props<V>,
  "aria-label" | "aria-labelledby" | "children" | "className" | "defaultValue" | "onValueChange" | "value"
> & {
  // Sets the control's place in the layout
  className?: string
  options: readonly Option<V>[]
  size?: "default" | "sm"
  onValueChange?: (value: V) => void
}

// components::REQ-005/AC-06, components::CON-001
export type SegmentedControlProps<V extends string = string> = BaseProps<V> & SelectedValueProps<V> & AccessibleNameProps

function SegmentedControl<V extends string>({
  className,
  options,
  size = "default",
  onValueChange,
  ...props
}: SegmentedControlProps<V>) {
  // The value an uncontrolled control holds, the one it was given or the one the user picked since, for the warning
  // (components::REQ-016/AC-04); Base UI holds it for the control itself
  const [picked, setPicked] = useState(props.defaultValue)
  useValueNoneOfOptionsWarning("SegmentedControl", props.value ?? picked, options.map((option) => option.value))
  return (
    <RadioGroupPrimitive<V>
      className={cn(groupClass, className)}
      onValueChange={(value) => {
        setPicked(value)
        onValueChange?.(value)
      }}
      {...props}
    >
      {options.map((option) => (
        <RadioPrimitive.Root key={option.value} value={option.value} className={segmentVariants({ size })}>
          {option.label}
        </RadioPrimitive.Root>
      ))}
    </RadioGroupPrimitive>
  )
}

export { SegmentedControl }
