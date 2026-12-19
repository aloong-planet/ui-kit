# Slider

> Related: [components](components.md), [text field](text-field.md)

## Problem Statement

An app lets people set a number within known bounds, or a span between two numbers — a volume, a price range — where
seeing the position between the bounds matters more than typing an exact figure. People need to see the current value
as the app writes it, and to set it with the pointer or the keyboard, whether they read the screen or hear it from a
screen reader.

## Solution

`Slider` is a labelled track with one thumb for a value, or two thumbs for a range, and shows the current value in the
app's words.

## Functional Requirements

### slider::REQ-001 Value and range

- slider::REQ-001/AC-01: `@aloong-planet/ui` exports `Slider` and `SliderProps`. `label: string` is required: it is
  shown above the track and names the slider; with one thumb it is the thumb's accessible name. Omitting it, passing
  anything but a string, or passing `aria-label` or `aria-labelledby` fails the type check.
- slider::REQ-001/AC-02: The value is one number, with one thumb, or a pair `[number, number]`, with two thumbs
  marking a range: `value` shows the value the app passes, and `defaultValue` sets the initial value only. One of the
  two is required, and passing both fails the type check.
- slider::REQ-001/AC-03: `min?: number` (0 by default), `max?: number` (100 by default) and `step?: number` (1 by
  default) bound the value; every value the slider reports is `min` plus a whole number of steps, within the bounds,
  with no more decimal places than `min` and `step` have.
- slider::REQ-001/AC-04: Dragging a thumb, or a press on the track, which moves the nearer thumb to that point,
  reports each new value through `onValueChange?: (value) => void` while it moves, and the final value once, when the
  pointer is released, through `onValueCommit?: (value) => void`. The value reported has the shape of the value
  passed.
- slider::REQ-001/AC-05: With a thumb focused, the arrow keys move it one step (Right and Up increase it), Page Up and
  Page Down ten steps, and Home and End to `min` and `max`; each key press that moves the thumb reports through both
  callbacks once, and one that moves it nowhere reports through neither.
- slider::REQ-001/AC-06: In a range, a thumb stops where it meets the other: the first value never exceeds the second,
  and movement past the other thumb is ignored.
- slider::REQ-001/AC-07: `formatValue: (value: number) => string` is required. With one thumb, its result for the
  current value is shown at the end of the label's line, and it is the thumb's announced value. With two thumbs,
  `formatRange: (value: [number, number]) => string` is also required, and its result is shown there; each thumb's
  announced value is `formatValue` of its own value, and `thumbLabels: [string, string]` is required, naming the lower
  and the upper thumb. Omitting a required one, or passing `formatRange` or `thumbLabels` with one thumb, fails the
  type check.
- slider::REQ-001/AC-08: With `name`, a form the slider is in submits its value under that name, a range as two
  values in order.
- slider::REQ-001/AC-09: `disabled?: boolean` shows [components::REQ-001/AC-02](components.md)'s muted look on the whole
  slider, its label and value included, and no thumb moves, takes focus, or reports.
- slider::REQ-001/AC-10: `className?: string` sizes and places the slider; the track spans the width it gives, and
  without it the width of its container.

### slider::REQ-002 Look

- slider::REQ-002/AC-01: The label is drawn as [text-field::REQ-003/AC-04](text-field.md) draws a field's label; the
  value shown is `text-sm` in `--muted-foreground` on the same line, at its end, and the track stands 8px below that
  line.
- slider::REQ-002/AC-02: The track is 4px tall with fully rounded ends, in `--input`; the part between `min` and the
  thumb, or between the two thumbs, is `--primary`.
- slider::REQ-002/AC-03: A thumb is a 14px circle with a `--card` ground and a 1px `--primary` border, centred on the
  track at its value; at `min` and `max` it stands inside the track's ends. Under the pointer and while dragged, its
  border is 2px.
- slider::REQ-002/AC-04: Keyboard focus shows [components::REQ-001/AC-01](components.md)'s outline on the thumb,
  following its round edge.
- slider::REQ-002/AC-05: A thumb takes the pointer within 8px of its edge, so a press there grabs the thumb rather than
  moving it to the press.

## Failure modes and boundaries

- **A value outside the bounds, a range whose first value exceeds its second, or `min` not below `max`**: the slider
  draws each thumb at its value held within the bounds, reports no change for it, and, in development, logs one console
  warning naming the slider's label and the value each time it is rendered with such a value; a production build logs
  nothing. The first move the person makes reports a value that meets slider::REQ-001/AC-03 and slider::REQ-001/AC-06.
- **A step that does not divide the span** (`max - min` not a whole number of steps): the highest value reachable is
  the last step below `max`, and End moves there.
- **Two thumbs at the same value**: a press on the track moves the thumb on the side of the press to it, and a press on
  the thumbs, or a drag starting there, moves the thumb on the side the pointer first moves towards; from then on that
  thumb stops where it meets the other (slider::REQ-001/AC-06).
- **A form reset**: a slider left to itself goes back to its `defaultValue`, both thumbs of a range included, and shows
  it and holds it in its form as soon as the reset has run, as the browser's own inputs do (slider::REQ-001/AC-08); a slider holding the app's value keeps showing that value; neither reports
  the reset through `onValueChange` or `onValueCommit`. A reset the app cancels leaves the slider as it is.

## Implementation Decisions

The component starts from shadcn/ui's `slider` in the Mira style on Base UI, as [components::CON-003](components.md)
has the kit's components start, and follows the shared requirements of [components](components.md).

- **One component for a value and for a range**, the shape of the value deciding, as in Base UI's and shadcn/ui's
  slider. Rejected: a separate range component.
- **Thumbs do not pass each other.** The WAI-ARIA multi-thumb slider pattern describes range thumbs that cannot pass one
  another; the lower thumb stays the lower value. Rejected: Base UI's default, where a thumb pushes the other along,
  and thumbs that swap places.
- **The value is shown, and its text is the app's.** A slider sets a value people need to read, and the kit writes no
  text of its own (components::CON-001); a range shows one text the app writes, so the app chooses how the two values
  are joined, and each thumb is announced by its own value, which the WAI-ARIA slider pattern asks to be readable as
  text when the number alone is not. Rejected: the number alone, and the kit joining two values with a dash it writes.
- **The thumbs of a range are named by the app.** Base UI asks for a label on each thumb of a range so that a screen
  reader tells them apart. Rejected: both thumbs named by the slider's label.
- **Page Up and Page Down move ten steps**, Base UI's large step expressed in steps, so the large step stays a whole
  number of steps whatever the step is. Rejected: Base UI's fixed amount of 10, which is no whole number of steps for a
  step of 3.
- **The label stands above the track, with the value at the end of its line**, as Atlassian's range places its label
  above the input. Rejected: a label beside the track.

## Out of Scope

- **Marks along the track, a vertical slider, more than two thumbs, and a field to type the value**: no consumer needs
  them yet, and Base UI offers no marks of its own.
