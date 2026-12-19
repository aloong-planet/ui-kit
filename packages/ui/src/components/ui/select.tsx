import { Select as SelectPrimitive } from "@base-ui/react/select"
import { cn } from "cn"
import { Check, ChevronDown } from "lucide-react"
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useCloseOnOutsideScroll } from "../../hooks/use-close-on-outside-scroll"
import { useValueNoneOfOptionsWarning } from "../../hooks/use-value-none-of-options-warning"
import type { AccessibleNameProps, SelectedValueProps } from "../../lib/props"
import {
  checkClass,
  checkSlotClass,
  chevronClass,
  headingClass,
  itemClass,
  itemTextClass,
  popupClass,
  popupPlacement,
  positionerClass,
  separatorClass,
  triggerClass,
  valueClass,
} from "../../lib/select-look"

// components::REQ-004, components::CON-003. lib/select-look.ts holds the trigger's look and the popup's place and
// surface, shared with the date picker, and the popup's options, shared with the combobox.

type Option<V extends string> = { value: V; label: ReactNode }

type BaseProps<V extends string> = {
  // Sets the trigger's width and place in the layout
  className?: string
  disabled?: boolean
  // components::REQ-004/AC-11
  name?: string
  onValueChange?: (value: V) => void
}

// A group of options, with or without a heading (components::REQ-004/AC-10)
type Group<V extends string> = readonly Option<V>[] | { heading: ReactNode; options: readonly Option<V>[] }

// The options, in one list or in groups (components::REQ-004/AC-04)
type OptionsProps<V extends string> =
  | { options: readonly Option<V>[]; groups?: never }
  | { options?: never; groups: readonly Group<V>[] }

// components::REQ-004/AC-09, components::CON-001
export type SelectProps<V extends string = string> = BaseProps<V> & OptionsProps<V> & SelectedValueProps<V> & AccessibleNameProps

type TriggerContent = { icon: ReactNode; className: string; description: string }

// The table supplies an icon trigger for the same single-choice popup.
export function SelectControl<V extends string>({
  trigger,
  className,
  disabled,
  name,
  onValueChange,
  options,
  groups,
  value,
  defaultValue,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: SelectProps<V> & { trigger?: TriggerContent }) {
  const lists = (groups ?? (options ? [options] : [])).map((group) =>
    "options" in group ? group : { heading: undefined, options: group },
  )
  const all = lists.flatMap((list) => list.options)
  const values = all.map((option) => option.value)
  // An uncontrolled select holds its value here and passes it on as a controlled value, so the value stays when Base
  // UI would change it on its own (below)
  const [selected, setSelected] = useState(defaultValue)
  // components::REQ-016/AC-01: once its popup has been open, Base UI's select sets its value back to the one it was
  // first given, or to none, when the options change without the selected one, and reports that as a change. It does
  // so while the options' change is committed, before this component's own layout effect has taken the new options
  // in, and a user's choice never comes then: a change reported while the options taken in differ from those rendered
  // is Base UI's, and the value stays.
  const optionsKey = JSON.stringify(values)
  const optionsTakenIn = useRef(optionsKey)
  useLayoutEffect(() => {
    optionsTakenIn.current = optionsKey
  })
  const current = value ?? selected
  useValueNoneOfOptionsWarning("Select", current, values)
  // components, Failure modes and boundaries, "A form reset": Base UI's select does not listen for a reset of its form,
  // so a select left to itself goes back to its `defaultValue` here, reporting nothing; one holding the app's value
  // keeps it. The reset reaches this listener on the form before React hands it to the app's `onReset`, so whether the
  // app cancelled it is read once the event has passed through every listener
  const triggerRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const form = triggerRef.current?.closest("form")
    if (value !== undefined || !form) return
    const reset = (event: Event) => {
      setTimeout(() => {
        if (!event.defaultPrevented) setSelected(defaultValue)
      })
    }
    form.addEventListener("reset", reset)
    return () => { form.removeEventListener("reset", reset) }
  })
  const [open, setOpen] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)
  // A scroll outside the open popup closes it; a scroll of its own list does not
  useCloseOnOutsideScroll(open, popupRef, setOpen)

  return (
    <SelectPrimitive.Root<V>
      items={all}
      value={current}
      // components::REQ-016/AC-06: a value none of the options holds is submitted under no name
      name={values.some((each) => each === current) ? name : undefined}
      onValueChange={(next, details) => {
        if (next === null || optionsTakenIn.current !== optionsKey) {
          details.cancel()
          return
        }
        setSelected(next)
        onValueChange?.(next)
      }}
      open={open}
      onOpenChange={setOpen}
      // Not modal, so the page stays scrollable while the popup is open (components::REQ-004/AC-08)
      modal={false}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger ref={triggerRef} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}
        aria-description={trigger?.description} title={trigger?.description} className={cn(trigger?.className ?? triggerClass, className)}>
        {trigger ? trigger.icon : <>
          <SelectPrimitive.Value className={valueClass}>
            {(current: V | null) => all.find((option) => option.value === current)?.label ?? null}
          </SelectPrimitive.Value>
          <ChevronDown aria-hidden className={chevronClass} />
        </>}
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner {...popupPlacement} align={trigger ? "end" : popupPlacement.align}
          collisionAvoidance={trigger ? undefined : popupPlacement.collisionAvoidance} alignItemWithTrigger={false} className={positionerClass}>
          <SelectPrimitive.Popup ref={popupRef} className={popupClass}>
            <SelectPrimitive.List>
              {lists.map((list, index) => (
                <Fragment key={list.options[0]?.value ?? index}>
                  {index > 0 && <SelectPrimitive.Separator className={separatorClass} />}
                  <SelectPrimitive.Group>
                    {list.heading !== undefined && (
                      <SelectPrimitive.GroupLabel className={headingClass}>{list.heading}</SelectPrimitive.GroupLabel>
                    )}
                    {list.options.map((option) => (
                      <SelectPrimitive.Item key={option.value} value={option.value} className={itemClass}>
                        <SelectPrimitive.ItemText className={itemTextClass}>{option.label}</SelectPrimitive.ItemText>
                        <span className={checkSlotClass}>
                          <SelectPrimitive.ItemIndicator>
                            <Check aria-hidden className={checkClass} />
                          </SelectPrimitive.ItemIndicator>
                        </span>
                      </SelectPrimitive.Item>
                    ))}
                  </SelectPrimitive.Group>
                </Fragment>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

export function Select<V extends string>(props: SelectProps<V>) {
  return <SelectControl<V> {...props} />
}
