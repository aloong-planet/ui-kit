# Checkbox

> Related: [components](components.md), [text field](text-field.md)

## Problem Statement

An app asks people to turn one option on or off — agreeing to terms, showing archived items — or to tick any number
of options in a list, and to correct their choice when the app cannot accept it. People need to see what each box
means, which boxes are ticked, and what is wrong with their choice, whether they read the screen or hear it from a
screen reader.

## Solution

`Checkbox` is one box beside its label. `CheckboxGroup` is a labelled list of boxes that shows the app's error message
under it.

## Functional Requirements

### checkbox::REQ-001 A single checkbox

- checkbox::REQ-001/AC-01: `@aloong-planet/ui` exports `Checkbox` and `CheckboxProps`. `label: string` is required: it
  is shown beside the box and is the box's accessible name. Omitting it, passing anything but a string, or passing
  `aria-label` or `aria-labelledby` fails the type check.
- checkbox::REQ-001/AC-02: With neither state prop the box starts unticked. `defaultChecked?: boolean` sets its initial
  state only. With `checked: boolean` the box shows the state the app passes, and changing the prop alone reports no
  change. Passing both fails the type check.
- checkbox::REQ-001/AC-03: A click on the box or on its label, or Space while the box has keyboard focus, requests the
  opposite of its state once through `onCheckedChange?: (checked: boolean) => void`. Enter does nothing, and does not
  submit a form the box is in.
- checkbox::REQ-001/AC-04: With `indeterminate`, the box shows a dash and is announced as partly checked, whatever
  `checked` is; activating it requests the opposite of `checked` (checkbox::REQ-001/AC-03), and the dash stays while
  the app passes `indeterminate`.
- checkbox::REQ-001/AC-05: With `name`, a form the box is in submits `value` (`"on"` when no `value` is passed) under
  that name while the box is ticked, and nothing while it is not or while it is disabled (checkbox::REQ-001/AC-06).
- checkbox::REQ-001/AC-06: `disabled?: boolean` shows [components::REQ-001/AC-02](components.md)'s muted look on the
  box and its label, and neither a click on them nor Space changes or reports anything.
- checkbox::REQ-001/AC-07: `className?: string` places the checkbox in the layout; its label wraps within the width
  it is given.

### checkbox::REQ-002 A group of checkboxes

- checkbox::REQ-002/AC-01: `@aloong-planet/ui` exports `CheckboxGroup` and `CheckboxGroupProps`. `label: string` is
  required: it is shown above the boxes, and the group is announced as a group under it. Omitting it, passing anything
  but a string, or passing `aria-label` or `aria-labelledby` fails the type check.
- checkbox::REQ-002/AC-02: `options: readonly { value: V; label: string; disabled?: boolean }[]` gives one box per
  option, stacked in the order given, each named by its label.
- checkbox::REQ-002/AC-03: The value is the array of the ticked options' values: `value: readonly V[]` shows the
  values the app passes, and `defaultValue?: readonly V[]` sets the initial value only (none ticked without either).
  Passing both fails the type check. Ticking or unticking a box reports the new array once through
  `onValueChange?: (value: V[]) => void`, in the order of `options`.
- checkbox::REQ-002/AC-04: With `name`, a form the group is in submits the value of each ticked option that is not
  disabled (checkbox::REQ-002/AC-06) under that name, and nothing when there is none.
- checkbox::REQ-002/AC-05: With `error` a non-empty string, the message shows under the boxes as plain text, the group
  is marked invalid and has the message as its accessible description, and the message is announced as
  [text-field::REQ-002/AC-02](text-field.md) announces a field's message. With no `error`, or an empty string, no
  message shows and the group is not marked invalid.
- checkbox::REQ-002/AC-06: `disabled?: boolean` on the group disables every box as checkbox::REQ-001/AC-06 does, the
  group label and the message included; an option's `disabled` disables that box only.
- checkbox::REQ-002/AC-07: `className?: string` sizes and places the group; the group label, the boxes' labels and the
  message wrap within the width it gives.

### checkbox::REQ-003 Look

- checkbox::REQ-003/AC-01: The box is 16px square with `rounded-sm` corners, a `--card` ground and a 1px `--input`
  border; under the pointer, on the box or on its label, its border is `--primary`.
- checkbox::REQ-003/AC-02: Ticked or partly checked, the box has a `--primary` ground and border, and shows a 12px
  check, or a 12px dash, in `--primary-foreground`.
- checkbox::REQ-003/AC-03: Keyboard focus shows [components::REQ-001/AC-01](components.md)'s outline on the box, in
  `--primary-foreground` while the box is ticked or partly checked.
- checkbox::REQ-003/AC-04: The label is `text-sm` in `--foreground`, 8px after the box, and the box stands centred on
  the label's first line.
- checkbox::REQ-003/AC-05: In a group, the group label is drawn as [text-field::REQ-003/AC-04](text-field.md) draws a
  field's label, 6px above the first box; the boxes stand 8px apart; the message is drawn as that criterion draws a
  field's message, 6px below the last box.
- checkbox::REQ-003/AC-06: While the group is marked invalid, every box that is not ticked has an
  `--error-foreground` border. Under the pointer, on the box or on its label, that border is 2px of
  `--error-foreground` drawn inside the box, so the box keeps its size, in place of checkbox::REQ-003/AC-01's
  `--primary`.

## Failure modes and boundaries

- **A group value holding a value none of the options has** (options built from data that changed): the value is kept
  as the app passed it, no box shows it, and a change reports it back unchanged with the ticked options after it, in
  the order the app passed it.
- **A group with no options**: the group label and any message show, with no boxes.
- **A label or a message longer than the width given**, such as a path: it wraps, and a word longer than the width
  breaks onto the next line (checkbox::REQ-001/AC-07, checkbox::REQ-002/AC-07).
- **`indeterminate` on a box inside a group**: not offered; a group's boxes take their state from the group's value.

## Implementation Decisions

The component starts from shadcn/ui's `checkbox` in the Mira style on Base UI, as [components::CON-003](components.md)
has the kit's components start, and follows the shared requirements of [components](components.md).

- **Two components: a single box and a group.** A single box serves one option on or off, and a group serves several
  options under one question, as GOV.UK's checkboxes serve both. The error belongs to the group, as Primer shows it on
  its CheckboxGroup and not on a single checkbox, and the group's label is announced over its boxes, as the WAI-ARIA
  checkbox pattern asks of a labelled set. Rejected: a single checkbox only, which leaves each app to link a group
  label and an error; and a group only, which makes a single "I agree" box a group of one.
- **The label and the message come with the component**, as in the [text field](text-field.md): the type check requires
  the label (components::CON-001), and the kit links the group label and the message to the group. Rejected:
  shadcn/ui's separate label and field parts.
- **The box stands before its label.** GOV.UK places checkboxes left of their labels, where people using a screen
  magnifier find them. Rejected: a box after its label.
- **A ticked box is filled with `--primary`**, as the date picker's selected day is, so the state shows at the box's
  size. Rejected: the tinted grounds of the two looks ([selection look](selection-look.md)), which differ too little
  from an empty box at 16px.
- **Under the pointer, an invalid group's unticked box thickens its error border** (checkbox::REQ-003/AC-06), as focus
  thickens an invalid text field's (text-field::REQ-003/AC-03): the error stays while the person points at the box to
  fix it, and the pointer still shows. Rejected: `--primary`, which hides the error under the pointer; and no change,
  as shadcn/ui's Mira checkbox, which shows no pointer state on those boxes.
- **The value reported is in the order of the options**, so an app comparing or storing it gets the same array however
  the boxes were ticked. Rejected: Base UI's order, which is the order of ticking.

## Out of Scope

- **A select-all box that ticks a group's boxes**: an app builds it from a `Checkbox` with `indeterminate`; it can be
  added to the group later without breaking a caller.
- **A hint line under the group label or under an option, a required marker, an error on a single checkbox, and
  options side by side**: no consumer needs them yet, and each can be added later without breaking a caller.
