# Native select

> Related: [components](components.md), [text field](text-field.md)

## Problem Statement

An app asks people in a form to choose one option, where the system's own picker serves them better than a popup the
app draws: on a touch screen, where the system shows its wheel or sheet; with a long list the system scrolls and
searches by typing; or where the choice must behave exactly as the browser's form controls do. People need to see what
the field is for and what is wrong with their choice, whether they read the screen or hear it from a screen reader.

## Solution

`NativeSelect` is the browser's own select, drawn in the kit's look, with a visible label above it and the app's error
message under it.

## Functional Requirements

### native-select::REQ-001 The field

- native-select::REQ-001/AC-01: `@aloong-planet/ui` exports `NativeSelect` and `NativeSelectProps`. `label: string` is
  required: it is shown above the field and is the field's accessible name. Omitting it, passing anything but a string,
  or passing `aria-label` or `aria-labelledby` fails the type check.
- native-select::REQ-001/AC-02: `options: readonly { value: V; label: string; disabled?: boolean }[]`, or
  `groups: readonly { heading: string; options: … }[]`, gives the options, a group's heading shown by the system above
  its options. Passing both, or neither, fails the type check.
- native-select::REQ-001/AC-03: The field always has a selected value: `value: V` or `defaultValue: V` is required, as
  for the select ([components::REQ-004/AC-09](components.md)), and passing both fails the type check. Choosing an
  option reports its value once through `onValueChange?: (value: V) => void`.
- native-select::REQ-001/AC-04: A click on the field, or the keys the system gives its select, open the system's own
  list or picker; typing letters on the closed field moves to the option they begin, as the system's select does.
- native-select::REQ-001/AC-05: With `name`, a form the field is in submits the selected value under that name.
- native-select::REQ-001/AC-06: With `error` a non-empty string, the message shows under the field, the field is marked
  invalid and has the message as its accessible description, and the message is announced as
  [text-field::REQ-002/AC-02](text-field.md) announces a field's message. With no `error`, or an empty string, no
  message shows.
- native-select::REQ-001/AC-07: `disabled?: boolean` shows [components::REQ-001/AC-02](components.md)'s muted look on the
  whole field, its label and message included, and the list cannot be opened.
- native-select::REQ-001/AC-08: `className?: string` sizes and places the field; the label, the field and the message
  span the width it gives, and without it the width of their container.

### native-select::REQ-002 Look

- native-select::REQ-002/AC-01: The field is drawn as [text-field::REQ-003/AC-01 to AC-03](text-field.md) draw a text
  field's box, focus and invalid state, but for what [selection-look::REQ-010/AC-04](selection-look.md) says, showing the
  selected option's label, with a 14px chevron in `--faint-foreground` 9px from its trailing edge; the label stops 28px
  from that edge and is cut with an ellipsis when it does not fit.
- native-select::REQ-002/AC-02: The label and the message are drawn as text-field::REQ-003/AC-04 draws them.
- native-select::REQ-002/AC-03: The list or picker that opens is the system's own, in the system's look.

## Failure modes and boundaries

- **A value none of the options holds**: [components::REQ-016/AC-01, AC-02 and AC-04](components.md) apply to the
  native select as to the select: the value is kept, the field shows no option's label, and development logs a warning;
  a form submits nothing under the field's name.
- **A disabled option as the value**: the field shows it, and a form submits nothing under the field's name, as the
  browser's select does.
- **A form reset**: a field left to itself goes back to its `defaultValue`, and a field holding the app's value shows that
  value; neither reports a change through `onValueChange`. A reset the app cancels leaves the field as it is.
- **The open list in dark**: the system draws it, and may draw it light, since the kit declares no `color-scheme`
  ([theming](theming.md), Out of Scope).
- **An option longer than the field is wide**: the field cuts it (native-select::REQ-002/AC-01); the system's list shows
  it whole or cuts it as the system does.

## Implementation Decisions

The component starts from shadcn/ui's `native-select` in the Mira style on Base UI, as [components::CON-003](components.md)
has the kit's components start, and follows the shared requirements of [components](components.md).

- **A native select beside the [select](components.md)**, which stands against the decision in components that each
  kind of component has one standard form, but serves another purpose, the owner's choice: the native select hands the
  list to the system — its picker on touch screens, its scrolling and typing in long lists, its form behaviour — while
  the select draws the kit's popup, for the desktop. shadcn/ui offers both for the same reasons, and Primer's select is
  native so that its interactions follow the system. Rejected: the select alone.
- **A visible label and a message, as the [text field](text-field.md).** The native select is a field in a form.
  Rejected: a name by `aria-label` alone, as the select's, which an app can still reach with the select.
- **The list is not restyled.** The browser draws a native select's list itself, and the list is the reason to use the
  native select. Rejected: styling the open list, which browsers support only in part.
- **Groups need a heading.** The browser shows a group only under a label; the select's divider between unnamed groups
  has no counterpart in a native select. Rejected: groups without a heading.

## Out of Scope

- **Choosing several options, and a field with no option selected**: the select has neither; GOV.UK leaves out
  multiple selection from its select for its poor usability and support by assistive technology.
