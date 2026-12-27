import { cn } from "cn"
import { ChevronDown } from "lucide-react"
import { useEffect, useRef, useState, type ChangeEvent } from "react"
import { useFormReset } from "../../hooks/use-form-reset"
import { useValueNoneOfOptionsWarning } from "../../hooks/use-value-none-of-options-warning"
import type { SelectedValueProps } from "../../lib/props"
import { Field, fieldBoxClass } from "./field"

// components::CON-003: starts from shadcn/ui's Mira `native-select` (a wrapper holding the browser's own select and a
// chevron laid over its end), restyled to the text field's box (native-select::REQ-002/AC-01) with the label and the
// message the text field shows. The list the select opens is the system's own and takes no style
// (native-select::REQ-002/AC-03).

// native-select::REQ-002/AC-01: the text field's box, in the glass look with the ground of the select, 28px tall, the
// label cut with an ellipsis 28px from the trailing edge (27px of padding inside the 1px border), the system's arrow
// removed for the kit's chevron
const selectClass = cn(fieldBoxClass, "h-7 cursor-pointer appearance-none truncate pe-6.75 native-trigger sheen disabled:cursor-default")
// The chevron, 14px in `--faint-foreground`, 9px from the box's trailing edge; a press on it reaches the select
const wrapperClass = "relative"
const chevronClass = "pointer-events-none absolute end-2.25 top-1/2 size-3.5 -translate-y-1/2 text-faint-foreground"

type Option<V extends string> = { value: V; label: string; disabled?: boolean }

// native-select::REQ-001/AC-02: a group needs a heading, which the system shows above its options
type Group<V extends string> = { heading: string; options: readonly Option<V>[] }

type OptionsProps<V extends string> =
  | { options: readonly Option<V>[]; groups?: never }
  | { options?: never; groups: readonly Group<V>[] }

// components::CON-001, native-select::REQ-001/AC-01. JSX accepts any attribute whose name has a dash unless the props
// declare it, so the ARIA props the kit sets are declared as never.
export type NativeSelectProps<V extends string = string> = {
  "aria-describedby"?: never
  "aria-invalid"?: never
  "aria-label"?: never
  "aria-labelledby"?: never
  label: string
  // native-select::REQ-001/AC-03
  onValueChange?: (value: V) => void
  // native-select::REQ-001/AC-05
  name?: string
  // native-select::REQ-001/AC-06
  error?: string
  // native-select::REQ-001/AC-07
  disabled?: boolean
  // native-select::REQ-001/AC-08
  className?: string
} & OptionsProps<V> &
  SelectedValueProps<V>

function NativeSelect<V extends string>({
  label,
  options,
  groups,
  value,
  defaultValue,
  onValueChange,
  name,
  error,
  disabled,
  className,
}: NativeSelectProps<V>) {
  const lists = groups ?? [{ heading: undefined, options: options ?? [] }]
  const values = lists.flatMap((list) => list.options.map((option) => option.value))
  // An uncontrolled select holds its value here and passes it on to the browser's select as a controlled value
  const [selected, setSelected] = useState(defaultValue)
  const current = (value ?? selected) as V
  useValueNoneOfOptionsWarning("NativeSelect", current, values)
  // The native-select boundary "A value none of the options holds": the browser's select would show and submit its
  // first option instead, so the value stands in an option that is hidden from the list, shows no label and, disabled,
  // is not submitted
  const unheld = !values.includes(current)

  // native-select::REQ-001/AC-05 with a form reset: the browser's reset selects each select's default-selected option,
  // which React marks on no option of a select it controls. The option of the value the field starts from is marked
  // after every render: the app's value, or the `defaultValue` of a field left to itself, whose own value goes back to
  // it on the reset, unless the app cancels the reset (native-select, Failure modes and boundaries)
  const select = useRef<HTMLSelectElement>(null)
  const start = value ?? defaultValue
  useEffect(() => {
    const field = select.current
    if (!field) return
    for (const each of field.options) each.defaultSelected = each.value === start
  })
  useFormReset(() => select.current?.form, value === undefined, () => { setSelected(defaultValue) })

  const change = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = event.currentTarget.value as V
    if (value === undefined) setSelected(next)
    onValueChange?.(next)
  }

  const option = ({ value: optionValue, label: optionLabel, disabled: optionDisabled }: Option<V>) => (
    <option key={optionValue} value={optionValue} disabled={optionDisabled}>
      {optionLabel}
    </option>
  )

  return (
    <Field label={label} error={error} className={className}>
      {(control) => (
        <div className={wrapperClass}>
          <select
            {...control}
            ref={select}
            name={name}
            value={current}
            onChange={change}
            disabled={disabled}
            className={selectClass}
          >
            {unheld && <option value={current} disabled hidden />}
            {lists.map((list) =>
              list.heading === undefined ? (
                list.options.map(option)
              ) : (
                <optgroup key={list.heading} label={list.heading}>
                  {list.options.map(option)}
                </optgroup>
              ),
            )}
          </select>
          <ChevronDown aria-hidden className={chevronClass} />
        </div>
      )}
    </Field>
  )
}

export { NativeSelect }
