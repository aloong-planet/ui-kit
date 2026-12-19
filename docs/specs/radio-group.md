# Radio group

> Related: [components](components.md), [checkbox](checkbox.md), [text field](text-field.md)

## Problem Statement

An app asks people a question with a few answers, of which they choose exactly one — a plan, a delivery method — and
asks them to correct their answer when the app cannot accept it. People need to see every answer at once, which one
they chose, and what is wrong with it, whether they read the screen or hear it from a screen reader, and they must not
find an answer chosen for them before they have answered.

## Solution

`RadioGroup` is a labelled list of answers, one of which can be chosen, with the app's error message under it.

## Functional Requirements

### radio-group::REQ-001 The group and its answers

- radio-group::REQ-001/AC-01: `@aloong-planet/ui` exports `RadioGroup` and `RadioGroupProps`. `label: string` is
  required: it is shown above the answers, and the group is announced as a radio group under it. Omitting it, passing
  anything but a string, or passing `aria-label` or `aria-labelledby` fails the type check.
- radio-group::REQ-001/AC-02: `options: readonly { value: V; label: string; disabled?: boolean }[]` gives one radio
  button per option, in the order given, each named by its label.
- radio-group::REQ-001/AC-03: The value is the chosen option's value, or `null` when none is chosen: `value: V | null`
  shows the answer the app passes, and `defaultValue?: V` sets the initial answer only. With neither, no answer is
  chosen. Passing both fails the type check.
- radio-group::REQ-001/AC-04: Choosing an answer that is not chosen reports its value once through
  `onValueChange?: (value: V) => void`; activating the chosen answer again reports nothing. Once an answer is chosen,
  nothing the person does in the group returns it to none.
- radio-group::REQ-001/AC-05: A click on a radio button or on its label chooses it. Tab moves the focus into the group
  onto the chosen answer, or onto the first enabled answer when none is chosen, and out of it again in one step; the
  arrow keys move the focus to the next or previous enabled answer, wrapping at the ends, and choose it; Space chooses
  the focused answer.
- radio-group::REQ-001/AC-06: With `name`, a form the group is in submits the chosen value under that name, and nothing
  when none is chosen or the chosen answer is disabled (radio-group::REQ-001/AC-08).
- radio-group::REQ-001/AC-07: With `error` a non-empty string, the message shows under the answers, the group is marked
  invalid and has the message as its accessible description, and the message is announced as
  [text-field::REQ-002/AC-02](text-field.md) announces a field's message. With no `error`, or an empty string, no
  message shows and the group is not marked invalid.
- radio-group::REQ-001/AC-08: `disabled?: boolean` on the group shows
  [components::REQ-001/AC-02](components.md)'s muted look on the whole group, its label and message included, and no
  answer can be chosen or focused; an option's `disabled` does so for that answer only.
- radio-group::REQ-001/AC-09: `orientation?: "vertical" | "horizontal"`, `"vertical"` by default. Vertical answers are
  stacked; horizontal answers stand in a row and wrap onto further rows when the width runs out.
- radio-group::REQ-001/AC-10: `className?: string` sizes and places the group; the group label, the answers' labels and
  the message wrap within the width it gives.

### radio-group::REQ-002 Look

- radio-group::REQ-002/AC-01: A radio button is a 16px circle with a `--card` ground and a 1px `--input` border; under
  the pointer, on the circle or on its label, its border is `--primary`. Chosen, it keeps the `--card` ground, its
  border is `--primary`, and an 8px `--primary` dot stands at its centre.
- radio-group::REQ-002/AC-02: Keyboard focus shows [components::REQ-001/AC-01](components.md)'s outline on the circle,
  following its round edge, whether the answer is chosen or not.
- radio-group::REQ-002/AC-03: An answer's label is `text-sm` in `--foreground`, 8px after its circle, which stands
  centred on the label's first line.
- radio-group::REQ-002/AC-04: The group label is drawn as [text-field::REQ-003/AC-04](text-field.md) draws a field's
  label, 6px above the answers; stacked answers stand 8px apart, and answers in a row 16px apart, rows 8px apart; the
  message is drawn as that criterion draws a field's message, 6px below the answers.
- radio-group::REQ-002/AC-05: While the group is marked invalid, every answer that is not chosen has an
  `--error-foreground` border. Under the pointer, on the circle or on its label, that border is 2px of
  `--error-foreground` drawn inside the circle, so the circle keeps its size, in place of radio-group::REQ-002/AC-01's
  `--primary`.

## Failure modes and boundaries

- **A value none of the options holds** (options built from data that changed): the value is kept as the app passed
  it, no answer shows as chosen, Tab reaches the first enabled answer as when none is chosen
  (radio-group::REQ-001/AC-05), and a form submits nothing under the group's name.
- **Every answer disabled, or a group with no options**: the group label and any message show, and Tab passes the group
  by.
- **The chosen answer disabled by the app**: it stays chosen and shows the muted look; Tab reaches the first enabled
  answer as when none is chosen (radio-group::REQ-001/AC-05), and the arrow keys skip it.

## Implementation Decisions

The component starts from shadcn/ui's `radio-group` in the Mira style on Base UI, as [components::CON-003](components.md)
has the kit's components start, and follows the shared requirements of [components](components.md).

- **No answer is chosen until the person chooses one**, unless the app passes one. The WAI-ARIA radio pattern names
  groups that start with no radio checked so that the person must answer, and GOV.UK notes that a chosen answer
  cannot be taken back to none. A question with a preselected answer is answered for the person. This is where a radio
  group differs from the [segmented control](components.md) (`components::REQ-005`), which shows the current value of
  a setting and always holds one. Rejected: a group that requires a value, as the select and the segmented control do.
- **The label and the message come with the component**, as in the [text field](text-field.md). Rejected: shadcn/ui's
  separate label and field parts.
- **Answers are stacked unless the caller asks for a row**, as GOV.UK offers inline radios beside the stacked ones.
- **A chosen answer is a `--primary` dot inside a `--primary` ring**, on the circle's own ground. Rejected: filling
  the chosen circle with `--primary` as a ticked checkbox is ([checkbox](checkbox.md), Implementation Decisions).
- **Under the pointer, an invalid group's unchosen circle thickens its error border** (radio-group::REQ-002/AC-05), as
  an invalid checkbox group's unticked box does ([checkbox::REQ-003/AC-06](checkbox.md)), so the two read alike in one
  form. Rejected: `--primary`, which hides the error under the pointer; and no change, as shadcn/ui's Mira radio.
- **A disabled answer is not submitted** (radio-group::REQ-001/AC-06), as the HTML Standard leaves a disabled control
  out of a form's submission, and as a disabled [checkbox](checkbox.md) or [switch](switch.md) is left out; the app
  still holds the value. Rejected: submitting the chosen answer of a disabled group, a value the person cannot change.

## Out of Scope

- **A hint line under the group label or under an answer, a required marker, and an answer that reveals more
  questions**: no consumer needs them yet, and each can be added later without breaking a caller.
