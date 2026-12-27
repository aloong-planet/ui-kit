import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { cn } from "cn"
import { Check, Minus } from "lucide-react"
import { useId, useState } from "react"
import { checkboxGroupValue } from "../../lib/checkbox-group"
import { focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"
import { FieldMessage, fieldLabelClass } from "./field"

// components::CON-001, checkbox::REQ-001/AC-01: the label is the box's name, so the box takes no ARIA name of its own.
// JSX accepts any attribute whose name has a dash unless the props declare it, so these are declared as never.
export type CheckboxProps = {
  label: string
  "aria-label"?: never
  "aria-labelledby"?: never
  // checkbox::REQ-001/AC-04
  indeterminate?: boolean
  // checkbox::REQ-001/AC-03: called with the state requested
  onCheckedChange?: (checked: boolean) => void
  // checkbox::REQ-001/AC-05
  name?: string
  value?: string
  // checkbox::REQ-001/AC-06
  disabled?: boolean
  // checkbox::REQ-001/AC-07
  className?: string
} & ({ checked: boolean; defaultChecked?: never } | { checked?: never; defaultChecked?: boolean })

// checkbox::REQ-001, checkbox::REQ-003, components::CON-003: shadcn/ui's `checkbox` in the Mira style on Base UI,
// restyled to the spec: a 16px box with `rounded-xs` corners (Mira's 4px is off the kit's scale), the ground and the
// border of the kit's marks, and a 12px check (Mira's is 14px). Mira's focus ring, its invalid ring and its hit area
// larger than the box give way to the kit's focus outline (components::REQ-001/AC-01), the group's error border
// (checkbox::REQ-003/AC-06) and a `<label>` around the box and its label, which a click anywhere on toggles. Base UI
// draws a `<span role="checkbox">` that takes Space and ignores Enter, beside a hidden checkbox that submits `value`,
// or "on", under `name` while ticked (checkbox::REQ-001/AC-03, checkbox::REQ-001/AC-05).
const rowClass = "group/checkbox flex w-fit max-w-full cursor-pointer items-start gap-2 text-sm text-foreground select-none"
const mutedClass = "pointer-events-none opacity-45"
const labelClass = "min-w-0 wrap-break-word"
// checkbox::REQ-003/AC-04: as tall as the label's first line, the box centred in it
const boxSlotClass = "flex h-lh items-center"
const boxClass = cn(
  "flex size-4 cursor-pointer items-center justify-center rounded-xs border border-mark-empty-border bg-mark-empty text-mark-foreground shadow-field outline-none",
  stateTransitionClass,
  // checkbox::REQ-003/AC-02
  "data-checked:border-mark data-checked:bg-mark data-checked:shadow-mark data-indeterminate:border-mark data-indeterminate:bg-mark data-indeterminate:shadow-mark",
  focusVisibleClass,
  // checkbox::REQ-003/AC-03: outside the box, as the outline would take most of a box this small
  "focus-visible:outline-offset-2",
)
// checkbox::REQ-003/AC-01, under the pointer on the box or on its label
const hoverClass = "group-hover/checkbox:border-mark"
// checkbox::REQ-003/AC-06: an unticked box of an invalid group has the error border, which under the pointer, on the box
// or on its label, a 1px inset ring of the same colour thickens inside the box (checkbox::REQ-003/AC-01)
const invalidClass =
  "not-data-checked:not-data-indeterminate:border-error-border not-data-checked:not-data-indeterminate:group-hover/checkbox:ring-1 not-data-checked:not-data-indeterminate:group-hover/checkbox:ring-inset not-data-checked:not-data-indeterminate:group-hover/checkbox:ring-error-border"
const indicatorClass = "flex"
const iconClass = "size-3"

type CheckboxItemProps = Omit<CheckboxProps, "label"> & {
  label: string
  // A box of an invalid group (checkbox::REQ-003/AC-06)
  invalid?: boolean
  // A box of a disabled group, which the group mutes as a whole (checkbox::REQ-002/AC-06)
  mutedByGroup?: boolean
}

function CheckboxItem({
  label,
  className,
  disabled = false,
  indeterminate = false,
  invalid = false,
  mutedByGroup = false,
  onCheckedChange,
  ...props
}: CheckboxItemProps) {
  const labelId = useId()
  return (
    <label className={cn(rowClass, disabled && !mutedByGroup && mutedClass, className)}>
      <span className={boxSlotClass}>
        <CheckboxPrimitive.Root
          {...props}
          aria-labelledby={labelId}
          disabled={disabled}
          indeterminate={indeterminate}
          onCheckedChange={(checked) => onCheckedChange?.(checked)}
          className={cn(boxClass, invalid ? invalidClass : hoverClass)}
        >
          <CheckboxPrimitive.Indicator className={indicatorClass}>
            {indeterminate ? <Minus className={iconClass} /> : <Check className={iconClass} />}
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
      </span>
      <span id={labelId} className={labelClass}>
        {label}
      </span>
    </label>
  )
}

function Checkbox(props: CheckboxProps) {
  return <CheckboxItem {...props} />
}

// components::CON-001, checkbox::REQ-002/AC-01: the label names the group, which takes no ARIA name of its own
export type CheckboxGroupProps<V extends string = string> = {
  label: string
  "aria-label"?: never
  "aria-labelledby"?: never
  // checkbox::REQ-002/AC-02
  options: readonly { value: V; label: string; disabled?: boolean }[]
  // checkbox::REQ-002/AC-03: called with the new value, in the order of the options
  onValueChange?: (value: V[]) => void
  // checkbox::REQ-002/AC-04
  name?: string
  // checkbox::REQ-002/AC-05
  error?: string
  // checkbox::REQ-002/AC-06
  disabled?: boolean
  // checkbox::REQ-002/AC-07
  className?: string
} & ({ value: readonly NoInfer<V>[]; defaultValue?: never } | { value?: never; defaultValue?: readonly NoInfer<V>[] })

// checkbox::REQ-002, checkbox::REQ-003/AC-05: the group label is drawn as the text field's label and the message as its
// message (text-field::REQ-003/AC-04): the label 8px above the boxes, the message 6px below them. Base UI's
// CheckboxGroup is not used: it reports the values in the order they were ticked, and holds strings only.
const groupClass = "min-w-0"
const groupLabelClass = cn("mb-2", fieldLabelClass)
const optionsClass = "flex flex-col gap-2"
const messageClass = "mt-1.5"

function CheckboxGroup<V extends string>({
  label,
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  error,
  disabled = false,
  className,
}: CheckboxGroupProps<V>) {
  const id = useId()
  const labelId = `${id}label`
  const messageId = `${id}message`
  const [uncontrolled, setUncontrolled] = useState<readonly V[]>(defaultValue ?? [])
  const value = valueProp ?? uncontrolled
  // checkbox::REQ-002/AC-05: an empty string is no error
  const invalid = Boolean(error)
  const change = (option: V, checked: boolean) => {
    const next = checkboxGroupValue(options, value, option, checked)
    if (valueProp === undefined) setUncontrolled(next)
    onValueChange?.(next)
  }
  return (
    <div
      role={"group"}
      aria-labelledby={labelId}
      aria-describedby={invalid ? messageId : undefined}
      aria-invalid={invalid || undefined}
      className={cn(groupClass, disabled && mutedClass, className)}
    >
      <span id={labelId} className={groupLabelClass}>
        {label}
      </span>
      <div className={optionsClass}>
        {options.map((option) => (
          <CheckboxItem
            key={option.value}
            label={option.label}
            name={name}
            value={option.value}
            checked={value.includes(option.value)}
            onCheckedChange={(checked) => change(option.value, checked)}
            disabled={disabled || option.disabled}
            mutedByGroup={disabled}
            invalid={invalid}
          />
        ))}
      </div>
      {/* checkbox::REQ-002/AC-05 */}
      <FieldMessage id={messageId} error={error} className={messageClass} />
    </div>
  )
}

export { Checkbox, CheckboxGroup }
