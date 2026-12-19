# Text field

> Related: [components](components.md)

## Problem Statement

An app asks people to type a short value on one line — a name, an identifier, a path — or a longer text over several
lines — a description, a message — and to correct it when the app cannot accept it. People need to see what the field is for, and to learn what is wrong with the value, whether
they read the screen or hear it from a screen reader. The search box is named without a visible label and has no way
to show what is wrong with what was typed.

## Solution

`TextField` is a single-line text field, and `TextArea` a multi-line one. Each has a visible label above it and shows
the app's error message under it, so that the person and a screen reader are told what is wrong with the value.

## Functional Requirements

### text-field::REQ-001 The field and its label

- text-field::REQ-001/AC-01: `@aloong-planet/ui` exports `TextField` and `TextFieldProps`. `label: string` is required:
  it is shown above the field and is the field's accessible name. Omitting it, passing anything but a string, or
  passing `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid` or a `type` that
  text-field::REQ-001/AC-06 does not name fails the type check.
- text-field::REQ-001/AC-02: Every other prop a single-line input takes reaches the input element, among them `value`
  and `defaultValue`, `onChange`, `onValueChange` (called with the new value), keyboard handlers such as `onKeyDown`,
  `autoComplete`, `spellCheck`, `name`, `placeholder`, `disabled` and `id`. A `ref` reaches the input element, so the
  app can focus it and select its text.
- text-field::REQ-001/AC-03: With `value`, the field shows the value the app passes; typing reports the value the
  person typed and leaves the field showing the app's value until the app passes another.
- text-field::REQ-001/AC-04: A click on the label moves the focus into the field.
- text-field::REQ-001/AC-05: `className?: string` sizes the field and places it in the layout; the label, the box and
  the message span the width it gives, and without it they span the width of their container.
- text-field::REQ-001/AC-06: `type?: "text" | "password"`, `"text"` by default. With `"password"` the field is the
  browser's password input: every typed character shows as a dot, and a screen reader is told that the field holds a
  password.

### text-field::REQ-002 The error message

- text-field::REQ-002/AC-01: With `error` a non-empty string, the message shows under the field as plain text; the
  field is marked invalid and has the message as its accessible description. With no `error`, or an empty string, no
  message shows, the field is not marked invalid, and it has no accessible description from the kit.
- text-field::REQ-002/AC-02: A message that appears, or that changes to another text, is offered to the screen reader
  as a polite update of the whole message; the field never requests an interrupting announcement. A message passed
  again unchanged is not announced again, and a message that goes away requests no announcement.

### text-field::REQ-003 Look

- text-field::REQ-003/AC-01: The box is 28px tall, in `text-sm` with `rounded-md` corners, with a `--card` ground, a
  1px `--input` border, `--foreground` text, the placeholder in `--muted-foreground`, and 11px between its sides and
  its text.
- text-field::REQ-003/AC-02: Focusing the field, from the keyboard or the pointer, turns its border `--ring` and shows
  no outline: the text field's exception to [components::REQ-001/AC-01](components.md).
- text-field::REQ-003/AC-03: While the field is marked invalid, its border is `--error-foreground`. Focused while
  invalid, the border is 2px of `--error-foreground` drawn inside the box, so the box keeps its size, and shows no
  `--ring` and no outline.
- text-field::REQ-003/AC-04: The label is `text-sm` semibold in `--foreground`, 4px above the box, and keeps its colour
  while the field is invalid. The message is `text-xs` in `--error-foreground`, 4px below the box.
- text-field::REQ-003/AC-05: The label and the message wrap within the field's width, and a word longer than the width
  breaks onto the next line instead of running past it.
- text-field::REQ-003/AC-06: With `monospace`, the typed text and the placeholder are set in `font-mono`; the label and
  the message keep the sans-serif stack, and the box keeps its height and text size.
- text-field::REQ-003/AC-07: A disabled field shows [components::REQ-001/AC-02](components.md)'s muted look on the
  whole field, its label and message included, and a click on its label does not focus it.

### text-field::REQ-004 The text area

- text-field::REQ-004/AC-01: `@aloong-planet/ui` exports `TextArea` and `TextAreaProps`. It takes the label, the
  message, the props, the controlled value, the `ref`, `className`, `monospace` and `disabled` of
  text-field::REQ-001 to REQ-003 as the text field does, with every prop a `<textarea>` takes in place of those of a
  single-line input, and no `type`; passing `type` fails the type check.
- text-field::REQ-004/AC-02: `rows?: number`, 3 by default, makes the box as tall as that many lines of its text, with
  6px between its top and bottom edges and its text, in place of the 28px height of text-field::REQ-003/AC-01.
- text-field::REQ-004/AC-03: The person can drag the box's lower trailing corner to make it taller or shorter, never
  shorter than one line; its width follows the layout only.
- text-field::REQ-004/AC-04: Text that does not fit scrolls inside the box; long lines wrap at the box's width.
- text-field::REQ-004/AC-05: Return inserts a line break, also in a form, and does not submit it.

> Pending: the package root does not yet export `TextArea`.

## Failure modes and boundaries

- **An empty string as `error`**: text-field::REQ-002/AC-01.
- **The person submits the same wrong value twice**, and the app passes the same message again:
  text-field::REQ-002/AC-02.
- **A message or a label longer than the field is wide**, such as a path: text-field::REQ-003/AC-05.
- **Return in a text field inside a form**: the browser submits the form, as for any input; an app that acts on Return
  itself, outside a form or instead of submitting, handles it through `onKeyDown` (text-field::REQ-001/AC-02).

## Implementation Decisions

The shadcn/ui counterpart and the shared requirements are in [components](components.md) (`components::CON-003`). Each
decision carries its reason and the alternative it rejected (this repository keeps decisions in its specs; see
`AGENTS.md`).

- **One component whose props carry the label and the message.** The kit draws the label and the message and links
  them to the field, so the type check requires the label ([components::CON-001](components.md)) and no app can leave
  the message unlinked. Rejected: shadcn/ui's compound field parts (a field, a label, an input and an error part), which
  each app would assemble and link itself.
- **The field is named by its visible label and takes no `aria-label`.** The name a screen reader reads is then the
  text on the screen. Rejected: a name passed apart from the label, which can differ from what is shown; a field
  named only by `aria-label` is the search box's case.
- **A password is a `type` of the text field.** It takes the same label, message and look, and only the display of the
  typed value differs. The browser's own password input hides the value and tells password managers and screen
  readers what the field is. Rejected: a second component, which would repeat every rule of this one; and hiding the
  characters of a text input with styles, after which the field still reports itself as plain text.
- **The box is the search box's** (text-field::REQ-003/AC-01), under the decision in [components](components.md) that
  controls side by side share the button heights. Rejected: a taller box in a text size off the type scale, as a
  consumer's sketch drew it.
- **Focus thickens an invalid field's error border instead of replacing it** (text-field::REQ-003/AC-03). The app
  shows its error while the focus is still in the field, after Return; the border keeps showing the error while the
  person corrects the value, and the focus still shows, on the border as for any text field. Primer React draws it
  the same way (38.48.0). The owner's choice. Rejected: the `--ring` border taking over on focus, as GOV.UK Frontend
  does (6.6.0), which hides the error's border while the person types; and no change on focus, as shadcn/ui's Mira
  input, which shows no focus at all on an invalid field.
- **The invalid border and the message take `--error-foreground`.** They sit on the page's and the card's grounds,
  where they must be read in light and in dark, as the in-page alert's text is. Rejected: `--destructive`, which
  shadcn/ui's field and input use and which is the danger button's colour, a dark red that stays below 3:1 against the
  dark grounds.
- **A new message is announced politely.** It is the kit's rule for errors in the page
  ([inline-alert::REQ-002/AC-01](inline-alert.md)), and the message stays the field's description, read again when the
  focus comes back to the field. The owner's choice. Rejected: no announcement, as Base UI's field error, which leaves
  a screen-reader user who pressed Return hearing nothing; and an interrupting alert, as shadcn/ui's field error.
- **A `monospace` option.** Identifiers, paths and code are typed into text fields in many apps, and design systems
  offer the same option (Primer React's `monospace`, 38.48.0; Atlassian's `isMonospaced`, `@atlaskit/textfield`
  11.0.1), so it is not an option for a single app. The owner's choice. Rejected: a `code` variant, since the field
  keeps one look and only its typeface changes; and no option, which would leave an app to restyle the kit's input.
- **The text area starts from shadcn/ui's `textarea`** in the Mira style on Base UI, as the text field starts from its
  `field` and `input` ([components::CON-003](components.md)).
- **The text area is a component of its own.** GOV.UK, Primer and Atlassian each offer a text area apart from their
  text input, as HTML has its own element; the two take different props, such as `rows` and `type`. It shares the text
  field's label, message and look, so a form's fields match. Rejected: a `multiline` option on the text field.
- **The text area's height is set in lines, and the person can make it taller.** GOV.UK sizes a text area by its
  `rows` to the length of answer expected; a person writing more can enlarge it. Rejected: a box that grows with its
  text, and a fixed box.
- **An empty string means no error.** Base UI's own field validation treats an empty message as a valid value.
  Rejected: an empty string marking the field invalid without a message, which gives a screen reader nothing to read.

## Out of Scope

- **Validating the value**: the app decides whether a value is acceptable and what the message says; the kit only
  shows the message the app passes.
- **A button that reveals a password**: no consumer needs it yet, and it can be added later without breaking a caller.
- **A hint or description line, a character counter, a clear button, leading or trailing adornments, a required
  marker, and sizes**: no consumer needs them yet, and each can be added later without breaking a caller. GOV.UK
  advises a character count only where there is a reason to limit the length.
