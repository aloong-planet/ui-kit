# One-time code field

> Related: [components](components.md), [text field](text-field.md)

## Problem Statement

An app sends people a short code — by message or by an authenticator app — and asks them to enter it to prove who they
are. People need to type or paste the code quickly, see each character in its place, let the system fill in a code it
received, and learn what is wrong when the app refuses it, whether they read the screen or hear it from a screen reader.

## Solution

`OtpField` is a labelled row of single-character slots for a code of fixed length, with the app's error message under
it.

## Functional Requirements

### otp-field::REQ-001 Entering a code

- otp-field::REQ-001/AC-01: `@aloong-planet/ui` exports `OtpField` and `OtpFieldProps`. `label: string` is required: it
  is shown above the slots and is the first slot's accessible name. `slotLabel: (position: number, length: number) =>
  string` is required and names every other slot, `position` counting from 1. `length: number` is required and gives the
  number of slots. Omitting one of them, or passing `aria-label` or `aria-labelledby`, fails the type check.
- otp-field::REQ-001/AC-02: `characters?: "digits" | "letters-and-digits"`, `"digits"` by default, sets what a slot
  accepts; a character it does not accept is not entered, and the focus stays where it was. With `"digits"` touch
  keyboards show digits.
- otp-field::REQ-001/AC-03: Typing a character fills the focused slot and moves the focus to the next one; Backspace
  empties the focused slot, or the slot before it when it is already empty, and moves the focus back; the left and right
  arrow keys move between slots. The code is the slots' characters from the first, with no gaps: a character typed into
  a slot after an empty one goes into the first empty slot.
- otp-field::REQ-001/AC-04: Pasting fills the slots from the focused one with the accepted characters of the pasted
  text, skipping the others, up to the last slot; the rest is dropped.
- otp-field::REQ-001/AC-05: The value is the code typed so far: `value: string` shows the code the app passes, and
  `defaultValue?: string` sets the initial code only. Passing both fails the type check. Every change reports the new
  code once through `onValueChange?: (value: string) => void`, and when the code reaches `length` characters,
  `onComplete?: (value: string) => void` is called once with it.
- otp-field::REQ-001/AC-06: The first slot offers the code to the system's autofill as a one-time code unless the
  caller passes another `autoComplete`, so a code the device received can fill every slot at once.
- otp-field::REQ-001/AC-07: `groups?: readonly number[]`, whose sizes add up to `length`, splits the slots into groups
  with a separator between each two; the separator is not announced. Sizes that do not add up to `length` fail at run
  time in development with a console error naming the field's label, and the slots then show as one group.
- otp-field::REQ-001/AC-08: With `name`, a form the field is in submits the code under that name.
- otp-field::REQ-001/AC-09: With `error` a non-empty string, the message shows under the slots, every slot is marked
  invalid and has the message as its accessible description, and the message is announced as
  [text-field::REQ-002/AC-02](text-field.md) announces a field's message. With no `error`, or an empty string, no
  message shows.
- otp-field::REQ-001/AC-10: `disabled?: boolean` shows [components::REQ-001/AC-02](components.md)'s muted look on the
  whole field, its label and message included, and no slot can be focused or changed.

### otp-field::REQ-002 Look

- otp-field::REQ-002/AC-01: A slot is 28 × 28px with `rounded-sm` corners, drawn as a field of
  [selection-look::REQ-010](selection-look.md), its character centred in `text-sm` `--foreground`; slots stand 6px apart,
  and a separator is a 8 × 1px `--faint-foreground` line centred between two groups, 6px from each.
- otp-field::REQ-002/AC-02: The focused slot shows its focus as [text-field::REQ-003/AC-02](text-field.md) shows a text
  field's, and an invalid slot as [text-field::REQ-003/AC-03](text-field.md) shows an invalid field, focused or not.
- otp-field::REQ-002/AC-03: The label and the message are drawn as [text-field::REQ-003/AC-04](text-field.md) draws a
  field's label and message, above the first slot and below the slots.
- otp-field::REQ-002/AC-04: With `"letters-and-digits"`, characters show as typed; the code reported keeps their case.

## Failure modes and boundaries

- **A `value` longer than `length`, or holding characters the slots do not accept**: the slots show the first `length`
  accepted characters, and the app's value is not reported back as a change.
- **A code completed again** (the person pastes a full code into a complete field): `onComplete` is called again with
  the new code.
- **The app clears the field after refusing a code** (it passes `""`): the slots empty, and the focus stays where it
  was.
- **Group sizes that are not whole numbers above 0** (`[0, 6]`, `[2.5, 3.5]`): they count as sizes that do not add up to
  `length` (otp-field::REQ-001/AC-07).
- **A form submitted while the field holds part of a code**: the form is not submitted; the browser's own validation
  stops it and the focus goes back to the slots. A field holding no code submits an empty value under `name`.
- **A form reset**: a field left to itself goes back to its `defaultValue`, or to no code without one, in its slots and
  in what its form holds as soon as the reset has run, as the browser's own inputs do; a field holding the app's value
  keeps showing it; neither reports the reset through `onValueChange` or `onComplete`. A reset the app cancels leaves
  the field as it is.

## Implementation Decisions

The component starts from shadcn/ui's `input-otp` in the Mira style, on the base the first decision below names, as
[components::CON-003](components.md) has the kit's components start, and follows the shared requirements of
[components](components.md).

- **Built on Base UI's one-time code field.** Base UI 1.9.0 ships it, with paste, completion, character rules and the
  one-time-code autofill hint, and every kit component stands on Base UI (components::CON-003). Rejected: the
  third-party `input-otp` package that shadcn/ui's `input-otp` wraps, a dependency the kit would add for one component.
- **The first slot is named by the field's label and each other slot by the app.** Base UI labels the first slot with
  the field's label and asks for a label on each other slot so that a screen reader says which slot has the focus, and
  the kit writes no text (components::CON-001). Rejected: every slot named by the label alone.
- **Digits unless the app asks for letters too.** Base UI's default; codes sent by message and by authenticator apps are
  digits, and recovery or invite codes mix letters and digits.
- **The label and the message come with the component**, as in the [text field](text-field.md). Rejected: shadcn/ui's
  separate parts.

## Out of Scope

- **Hiding the typed characters, submitting the form when the code is complete, and a resend button**: no consumer
  needs them yet; the app can submit from `onComplete`.
