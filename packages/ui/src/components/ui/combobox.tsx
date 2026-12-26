import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox"
import { cn } from "cn"
import { Check, ChevronDown, X } from "lucide-react"
import { Fragment, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react"
import { useCloseOnOutsideScroll } from "../../hooks/use-close-on-outside-scroll"
import { useFormReset } from "../../hooks/use-form-reset"
import { stateTransitionClass } from "../../lib/motion"
import {
  checkClass,
  checkSlotClass,
  headingClass,
  itemClass,
  itemTextClass,
  popupClass,
  popupPlacement,
  positionerClass,
  separatorClass,
} from "../../lib/select-look"
import { Field } from "./field"

// combobox::REQ-001, combobox::REQ-002, components::CON-003: shadcn/ui's `combobox` in the Mira style on Base UI, its
// input group restyled to the text field's box with the chevron inside its end, its chips to the kit's, and its popup
// replaced by the select's (lib/select-look.ts). The label above and the message under the field are the text field's
// (Field). Base UI filters the items by their labels with a collator that ignores case and accents, moves the highlight
// with the arrow keys while the focus stays in the field, announces the highlighted item through
// `aria-activedescendant`, removes the last chip on Backspace in an empty field, and leaves the chips' remove buttons
// out of the tab sequence.
//
// The box (combobox::REQ-002/AC-01): text-field::REQ-003/AC-01 to AC-03 drawn on the box around the input, so that the
// chips stand inside it. The input's text starts 11px from the box's leading edge and stops 28px from its trailing edge.
const boxClass = cn(
  "relative flex w-full min-w-0 items-center rounded-sm border border-field-border bg-field text-sm text-foreground shadow-field not-focus-within:not-has-aria-invalid:hover:border-field-hover-border not-focus-within:hover:bg-field-hover focus-within:border-ring focus-within:bg-card focus-within:shadow-field-focus has-aria-invalid:border-error-border not-focus-within:has-aria-invalid:hover:bg-field-invalid-hover has-aria-invalid:focus-within:shadow-field-invalid",
  stateTransitionClass,
)
const singleBoxClass = "h-7"
// combobox::REQ-002/AC-02: with chips the box is 28px tall for one row of 20px chips 3px inside it, and grows 22px for
// each further row
const chipsBoxClass = "min-h-7 flex-wrap gap-x-1 gap-y-0.5 py-0.75 ps-0.75 pe-6.75"
const inputClass = "h-full min-w-0 flex-1 bg-transparent ps-2.5 pe-6.75 outline-none placeholder:text-muted-foreground"
// After the chips the typed text stands 4px further on; with none shown it starts where the single field's does
const chipsInputClass = "h-5 min-w-16 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
const chipsInputAfterChipsClass = "ps-1"
const chipsInputAloneClass = "ps-2"
// combobox::REQ-001/AC-04: the chevron, 14px in `--faint-foreground`, 9px from the box's trailing edge; the button
// around it covers the box's end, so a press there opens or closes the popup
const triggerClass = "absolute inset-y-0 end-0 flex w-6.75 cursor-pointer items-center justify-end pe-2 outline-none"
const chevronClass = "size-3.5 text-faint-foreground"
// combobox::REQ-002/AC-02: a chip
const chipClass =
  "inline-flex h-5 max-w-full min-w-0 items-center gap-1 rounded-sm bg-chip sheen ps-1.5 pe-0.5 text-xs text-foreground shadow-chip"
const chipTextClass = "min-w-0 truncate"
const chipRemoveClass =
  "inline-flex size-3 shrink-0 cursor-pointer items-center justify-center text-muted-foreground outline-none hover:text-foreground"
const chipRemoveIconClass = "size-3"
// combobox::REQ-002/AC-04: the empty text on a row as tall as an option, in line with the options' labels
const emptyClass = "flex h-7.5 items-center px-2 text-sm text-muted-foreground empty:hidden"

type Item<V extends string> = { value: V; label: string }
// A group of items, with or without a heading (components::REQ-004/AC-10)
type Group<V extends string> = readonly Item<V>[] | { heading: string; options: readonly Item<V>[] }

// combobox::REQ-001/AC-02: the items, in one list or in groups
type ItemsProps<V extends string> =
  | { options: readonly Item<V>[]; groups?: never }
  | { options?: never; groups: readonly Group<V>[] }

// combobox::REQ-001/AC-06
type SingleProps<V extends string> = {
  multiple?: false
  removeLabel?: never
  onValueChange?: (value: V | null) => void
} & ({ value?: NoInfer<V> | null; defaultValue?: never } | { value?: never; defaultValue?: NoInfer<V> })

// combobox::REQ-001/AC-08, combobox::REQ-001/AC-09
type MultipleProps<V extends string> = {
  multiple: true
  removeLabel: (label: string) => string
  onValueChange?: (value: V[]) => void
} & ({ value?: readonly NoInfer<V>[]; defaultValue?: never } | { value?: never; defaultValue?: readonly NoInfer<V>[] })

// components::CON-001, combobox::REQ-001/AC-01. JSX accepts any attribute whose name has a dash unless the props
// declare it, so these are declared as never.
type BaseProps = {
  label: string
  "aria-label"?: never
  "aria-labelledby"?: never
  emptyText: string
  placeholder?: string
  // combobox::REQ-001/AC-11
  name?: string
  // combobox::REQ-001/AC-12
  error?: string
  // combobox::REQ-001/AC-13
  disabled?: boolean
  // combobox::REQ-001/AC-14
  className?: string
}

export type ComboboxProps<V extends string = string> = BaseProps & ItemsProps<V> & (SingleProps<V> | MultipleProps<V>)

type Section<V extends string> = { heading: string | undefined; items: V[] }

function Combobox<V extends string>(props: ComboboxProps<V>) {
  const { label, emptyText, placeholder, name, error, disabled = false, className, options, groups } = props
  const multiple = props.multiple === true
  const sections: Section<V>[] = (groups ?? (options ? [options] : [])).map((group) =>
    "options" in group
      ? { heading: group.heading, items: group.options.map((item) => item.value) }
      : { heading: undefined, items: group.map((item) => item.value) },
  )
  const labels = new Map<string, string>()
  for (const group of groups ?? (options ? [options] : [])) {
    for (const item of "options" in group ? group.options : group) labels.set(item.value, item.label)
  }
  const labelOf = (value: V) => labels.get(value) ?? ""

  // The value as the combobox holds it: the app's while it passes `value`, else its own
  const [own, setOwn] = useState<V | null | readonly V[]>(() =>
    props.defaultValue !== undefined ? props.defaultValue : multiple ? [] : null,
  )
  const current = props.value !== undefined ? props.value : own
  const chosen: readonly V[] = multiple ? (current as readonly V[]) : current === null ? [] : [current as V]

  const report = (next: V | null | V[]) => {
    if (props.value === undefined) setOwn(next)
    if (props.multiple === true) props.onValueChange?.(next as V[])
    else props.onValueChange?.(next as V | null)
  }

  const [open, setOpen] = useState(false)
  // combobox::REQ-001/AC-01: while the popup is open Base UI hides everything outside the field and the popup from
  // screen readers, the label included, so the field also names itself by the label's id
  const labelId = useId()
  const boxRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  // combobox::REQ-002/AC-05: a scroll outside the open popup closes it, as it closes the select's
  useCloseOnOutsideScroll(open, popupRef, setOpen)

  // The text in the field: what the person typed, or, with one item and nothing typed since the field was left or an
  // item chosen, the chosen item's label (combobox::REQ-001/AC-06)
  const [typed, setTyped] = useState<string | null>(null)
  const text = typed ?? (multiple || current === null ? "" : labelOf(current as V))

  // combobox, Failure modes and boundaries, "A form reset": a field left to itself goes back to its `defaultValue`,
  // unreported; held or not, it drops the text typed in it, as a text input does
  useFormReset(() => boxRef.current?.closest("form"), true, () => {
    if (props.value === undefined) setOwn(props.defaultValue !== undefined ? props.defaultValue : multiple ? [] : null)
    setTyped(null)
  })

  // combobox::REQ-001/AC-07: leaving the field shows the choice again and keeps no typed text, and leaving it after
  // deleting all its text chooses nothing. Base UI keeps the typed text, and chooses nothing as soon as the text is
  // deleted, so that is put off until the focus leaves.
  // A value none of the items holds shows no text, which is not the person deleting it (combobox Failure modes and
  // boundaries).
  const leave = (event: FocusEvent<HTMLInputElement>) => {
    if (!multiple && event.currentTarget.value === "" && current !== null && labels.has(current as V)) report(null)
    setTyped(null)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void }) => {
    // combobox Failure modes and boundaries: Enter on text that matches nothing leaves the popup showing the empty text,
    // where Base UI closes it
    if (event.key === "Enter" && open && popupRef.current?.hasAttribute("data-empty")) event.preventBaseUIHandler()
    // combobox::REQ-001/AC-04: Esc with the popup closed leaves the choice as it was and goes on to what holds the field
    // (a drawer, a dialog), where Base UI clears the choice and stops the Esc there
    if (event.key === "Escape" && !open) event.preventBaseUIHandler()
  }

  const chevron = (
    <ComboboxPrimitive.Trigger className={triggerClass}>
      <ChevronDown aria-hidden className={chevronClass} />
    </ComboboxPrimitive.Trigger>
  )

  return (
    <Field label={label} error={error} className={className} labelId={labelId}>
      {(control) => (
        <ComboboxPrimitive.Root<V, boolean>
          items={sections}
          multiple={multiple}
          // With several, Base UI is given the chosen items it shows as chips, as its Backspace removes the value at the
          // last chip's place
          value={multiple ? chosen.filter((value) => labels.has(value)) : current}
          itemToStringLabel={labelOf}
          onValueChange={(next, details) => {
            if (multiple) {
              // combobox::Failure modes and boundaries: values none of the items holds stay, ahead of the chosen ones
              const kept = chosen.filter((value) => !labels.has(value))
              const picked = (next as V[]).filter((value) => labels.has(value))
              const reported = [...kept, ...picked]
              // combobox::REQ-001/AC-08: choosing closes the popup, which Base UI keeps open with several
              if (details.reason === "item-press") setOpen(false)
              if (reported.length === chosen.length && reported.every((value, index) => value === chosen[index])) return
              report(reported)
              return
            }
            if (next === null && details.reason === "input-clear") {
              details.cancel()
              return
            }
            if (next !== current) report(next)
          }}
          open={open}
          onOpenChange={setOpen}
          inputValue={text}
          onInputValueChange={(next, details) => {
            // Choosing an item shows its label, once the app has taken it as the value
            setTyped(!multiple && details.reason === "item-press" ? null : next)
          }}
          // combobox::REQ-001/AC-11: nothing is submitted while no item is chosen, nor for a value none of the items
          // holds, which the field does not show (combobox Failure modes and boundaries)
          name={multiple || (current !== null && labels.has(current as V)) ? name : undefined}
          disabled={disabled}
        >
          {multiple ? (
            <ComboboxPrimitive.Chips ref={boxRef} className={cn(boxClass, chipsBoxClass)}>
              {chosen
                .filter((value) => labels.has(value))
                .map((value) => (
                  <ComboboxPrimitive.Chip key={value} className={chipClass}>
                    <span className={chipTextClass}>{labelOf(value)}</span>
                    <ComboboxPrimitive.ChipRemove aria-label={props.removeLabel?.(labelOf(value))} className={chipRemoveClass}>
                      <X aria-hidden className={chipRemoveIconClass} />
                    </ComboboxPrimitive.ChipRemove>
                  </ComboboxPrimitive.Chip>
                ))}
              <ComboboxPrimitive.Input
                {...control}
                aria-labelledby={labelId}
                placeholder={placeholder}
                onBlur={leave}
                onKeyDown={onKeyDown}
                className={cn(
                  chipsInputClass,
                  chosen.some((value) => labels.has(value)) ? chipsInputAfterChipsClass : chipsInputAloneClass,
                )}
              />
              {chevron}
            </ComboboxPrimitive.Chips>
          ) : (
            <div ref={boxRef} className={cn(boxClass, singleBoxClass)}>
              <ComboboxPrimitive.Input {...control} aria-labelledby={labelId} placeholder={placeholder} onBlur={leave} onKeyDown={onKeyDown} className={inputClass} />
              {chevron}
            </div>
          )}
          <ComboboxPrimitive.Portal>
            <ComboboxPrimitive.Positioner {...popupPlacement} anchor={boxRef} className={positionerClass}>
              <ComboboxPrimitive.Popup ref={popupRef} className={popupClass}>
                <ComboboxPrimitive.Empty className={emptyClass}>{emptyText}</ComboboxPrimitive.Empty>
                <ComboboxPrimitive.List>
                  {(section: Section<V>, index: number) => (
                    <Fragment key={section.heading ?? section.items[0] ?? index}>
                      {index > 0 && <ComboboxPrimitive.Separator className={separatorClass} />}
                      <ComboboxPrimitive.Group items={section.items}>
                        {section.heading !== undefined && (
                          <ComboboxPrimitive.GroupLabel className={headingClass}>{section.heading}</ComboboxPrimitive.GroupLabel>
                        )}
                        <ComboboxPrimitive.Collection>
                          {(value: V) => (
                            <ComboboxPrimitive.Item key={value} value={value} className={itemClass}>
                              <span className={itemTextClass}>{labelOf(value)}</span>
                              {/* combobox::REQ-001/AC-10 */}
                              <span className={checkSlotClass}>
                                <ComboboxPrimitive.ItemIndicator>
                                  <Check aria-hidden className={checkClass} />
                                </ComboboxPrimitive.ItemIndicator>
                              </span>
                            </ComboboxPrimitive.Item>
                          )}
                        </ComboboxPrimitive.Collection>
                      </ComboboxPrimitive.Group>
                    </Fragment>
                  )}
                </ComboboxPrimitive.List>
              </ComboboxPrimitive.Popup>
            </ComboboxPrimitive.Positioner>
          </ComboboxPrimitive.Portal>
        </ComboboxPrimitive.Root>
      )}
    </Field>
  )
}

export { Combobox }
