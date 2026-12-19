import { cn } from "cn"
import type { ChangeEvent, ComponentProps } from "react"
import { Field, fieldBoxClass } from "./field"

// text-field::REQ-004, components::CON-003: shadcn/ui's `textarea` in the Mira style, restyled to the text field's box
// (text-field::REQ-003/AC-01) with 6px above and below the text in place of its 28px height
// (text-field::REQ-004/AC-02). It resizes only in height, never below one line: `1lh` is the box's own line height
// (text-field::REQ-004/AC-03). The browser's own textarea scrolls the text that does not fit and wraps long lines
// (text-field::REQ-004/AC-04), and Return inserts a line break without submitting a form (text-field::REQ-004/AC-05).
const areaClass = cn("resize-y py-1.5 min-h-[calc(1lh+0.875rem)]", fieldBoxClass)

type NativeProps = Omit<
  ComponentProps<"textarea">,
  "aria-describedby" | "aria-invalid" | "aria-label" | "aria-labelledby" | "className"
>

// components::CON-001, text-field::REQ-004/AC-01. JSX accepts any attribute whose name has a dash unless the props
// declare it, so the ARIA props the kit sets are declared as never; `type`, which a textarea does not take, as well.
export type TextAreaProps = NativeProps & {
  "aria-describedby"?: never
  "aria-invalid"?: never
  "aria-label"?: never
  "aria-labelledby"?: never
  type?: never
  label: string
  // text-field::REQ-002/AC-01
  error?: string
  // text-field::REQ-001/AC-02: called with the new value
  onValueChange?: (value: string) => void
  // text-field::REQ-003/AC-06
  monospace?: boolean
  // text-field::REQ-001/AC-05
  className?: string
}

function TextArea({
  label,
  error,
  monospace = false,
  rows = 3,
  className,
  id,
  onChange,
  onValueChange,
  ...props
}: TextAreaProps) {
  const change = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onChange?.(event)
    onValueChange?.(event.currentTarget.value)
  }
  return (
    <Field label={label} error={error} className={className} id={id}>
      {(control) => (
        <textarea
          {...props}
          {...control}
          rows={rows}
          onChange={change}
          className={cn(areaClass, monospace && "font-mono")}
        />
      )}
    </Field>
  )
}

export { TextArea }
