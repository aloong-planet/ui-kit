import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { cn } from "cn"
import { useId, useState } from "react"
import { focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"
import { FieldMessage, fieldLabelClass } from "./field"

// components::CON-001, radio-group::REQ-001/AC-01: the label names the group, which takes no ARIA name of its own. JSX
// accepts any attribute whose name has a dash unless the props declare it, so these are declared as never.
export type RadioGroupProps<V extends string = string> = {
  label: string
  "aria-label"?: never
  "aria-labelledby"?: never
  // radio-group::REQ-001/AC-02
  options: readonly { value: V; label: string; disabled?: boolean }[]
  // radio-group::REQ-001/AC-04: called with the answer chosen
  onValueChange?: (value: V) => void
  // radio-group::REQ-001/AC-06
  name?: string
  // radio-group::REQ-001/AC-07
  error?: string
  // radio-group::REQ-001/AC-08
  disabled?: boolean
  // radio-group::REQ-001/AC-09
  orientation?: "vertical" | "horizontal"
  // radio-group::REQ-001/AC-10
  className?: string
} & ({ value: NoInfer<V> | null; defaultValue?: never } | { value?: never; defaultValue?: NoInfer<V> })

// radio-group::REQ-001, radio-group::REQ-002, components::CON-003: shadcn/ui's `radio-group` in the Mira style on Base
// UI, restyled to the spec: a 16px circle with the ground and the border of the kit's marks, chosen as a `--mark` dot
// inside a `--mark` ring. Mira's focus ring, its invalid ring and its hit area larger than the circle give way to the
// kit's focus outline (components::REQ-001/AC-01), the group's error border (radio-group::REQ-002/AC-05) and a
// `<label>` around the circle and its label, which a click anywhere on chooses. The label and the message come with the
// group, as the text field's do. Base UI draws a `<span role="radio">` that takes Space and ignores Enter, beside a
// hidden radio input that submits the answer's value under `name` while it is chosen (radio-group::REQ-001/AC-06). Its
// group moves the focus with the arrow keys over the enabled answers, wrapping at the ends, and chooses the answer they
// reach (radio-group::REQ-001/AC-05). Base UI also gives one answer the tab stop, but keeps it on a disabled answer
// when that answer is chosen or when every answer is disabled; the group sets the tab stop itself instead (see
// `tabStop`).
const groupClass = "min-w-0"
const mutedClass = "pointer-events-none opacity-45"
// radio-group::REQ-002/AC-04: the group label is drawn as the text field's label and the message as its message
// (text-field::REQ-003/AC-04): the label 8px above the answers, the message 6px below them
const groupLabelClass = cn("mb-2", fieldLabelClass)
const messageClass = "mt-1.5"
const optionsClass = {
  vertical: "flex flex-col gap-2",
  horizontal: "flex flex-wrap gap-x-4 gap-y-2",
}
const rowClass = "group/radio flex w-fit max-w-full cursor-pointer items-start gap-2 text-sm text-foreground select-none"
const labelClass = "min-w-0 wrap-break-word"
// radio-group::REQ-002/AC-03: as tall as the label's first line, the circle centred in it
const circleSlotClass = "flex h-lh items-center"
// The circle and the dot are fully rounded, since the largest radius step is more than half their size, as the
// switch's knob is
const circleClass = cn(
  "flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-mark-empty-border bg-mark-empty shadow-field outline-none",
  stateTransitionClass,
  // radio-group::REQ-002/AC-01
  "data-checked:border-mark data-checked:shadow-mark",
  // radio-group::REQ-002/AC-02
  focusVisibleClass,
)
// radio-group::REQ-002/AC-01, under the pointer on the circle or on its label
const hoverClass = "group-hover/radio:border-mark"
// radio-group::REQ-002/AC-05: an unchosen circle of an invalid group has the error border, which under the pointer, on
// the circle or on its label, a 1px inset ring of the same colour thickens inside the circle, as the checkbox's
const invalidClass =
  "not-data-checked:border-error-border not-data-checked:group-hover/radio:ring-1 not-data-checked:group-hover/radio:ring-inset not-data-checked:group-hover/radio:ring-error-border"
// radio-group::REQ-002/AC-01
const dotClass = "size-2 rounded-xl bg-mark"

type RadioItemProps = {
  label: string
  value: string
  disabled: boolean
  // The one answer Tab reaches (radio-group::REQ-001/AC-05)
  tabStop: boolean
  // An answer of a disabled group, which the group mutes as a whole (radio-group::REQ-001/AC-08)
  mutedByGroup: boolean
  invalid: boolean
  onFocus: () => void
}

function RadioItem({ label, value, disabled, tabStop, mutedByGroup, invalid, onFocus }: RadioItemProps) {
  const labelId = useId()
  return (
    <label className={cn(rowClass, disabled && !mutedByGroup && mutedClass)}>
      <span className={circleSlotClass}>
        <RadioPrimitive.Root
          value={value}
          disabled={disabled}
          tabIndex={tabStop ? 0 : -1}
          onFocus={onFocus}
          aria-labelledby={labelId}
          className={cn(circleClass, invalid ? invalidClass : hoverClass)}
        >
          <RadioPrimitive.Indicator className={dotClass} />
        </RadioPrimitive.Root>
      </span>
      <span id={labelId} className={labelClass}>
        {label}
      </span>
    </label>
  )
}

function RadioGroup<V extends string>({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  error,
  disabled = false,
  orientation = "vertical",
  className,
}: RadioGroupProps<V>) {
  const id = useId()
  const labelId = `${id}label`
  const messageId = `${id}message`
  // radio-group::REQ-001/AC-03: `null` is a value the app holds, no answer chosen
  const [uncontrolled, setUncontrolled] = useState<V | null>(defaultValue ?? null)
  // The answer holding the focus while the focus is in the group, else null
  const [focused, setFocused] = useState<V | null>(null)
  const current = value === undefined ? uncontrolled : value
  // radio-group::REQ-001/AC-07: an empty string is no error
  const invalid = Boolean(error)
  const enabled = (option: RadioGroupProps<V>["options"][number]) => !disabled && !option.disabled
  // radio-group::REQ-001/AC-05 and its boundaries: while the focus is in the group, the focused answer, so that Tab and
  // Shift+Tab leave in one step even when the app has not taken the answer the focus moved to; else the chosen answer
  // while it is enabled, else the first enabled answer, else none, so that Tab passes a group with no answer it can choose
  const focusedIndex = options.findIndex((option) => option.value === focused)
  const chosenIndex = options.findIndex((option) => option.value === current && enabled(option))
  const tabStop = focusedIndex !== -1 ? focusedIndex : chosenIndex !== -1 ? chosenIndex : options.findIndex(enabled)
  return (
    <RadioGroupPrimitive<V | null>
      value={current}
      // A person only ever chooses an answer, never none (radio-group::REQ-001/AC-04)
      onValueChange={(next) => {
        if (next === null) return
        if (value === undefined) setUncontrolled(next)
        onValueChange?.(next)
      }}
      name={name}
      disabled={disabled}
      aria-labelledby={labelId}
      aria-describedby={invalid ? messageId : undefined}
      aria-invalid={invalid || undefined}
      // A move within the group focuses the next answer right after, which sets it again
      onBlur={() => setFocused(null)}
      className={cn(groupClass, disabled && mutedClass, className)}
    >
      <span id={labelId} className={groupLabelClass}>
        {label}
      </span>
      <div className={optionsClass[orientation]}>
        {options.map((option, index) => (
          <RadioItem
            key={option.value}
            label={option.label}
            value={option.value}
            disabled={!enabled(option)}
            tabStop={index === tabStop}
            mutedByGroup={disabled}
            invalid={invalid}
            onFocus={() => setFocused(option.value)}
          />
        ))}
      </div>
      {/* radio-group::REQ-001/AC-07 */}
      <FieldMessage id={messageId} error={error} className={messageClass} />
    </RadioGroupPrimitive>
  )
}

export { RadioGroup }
