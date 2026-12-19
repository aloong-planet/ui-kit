# Switch

> Related: [components](components.md), [toggle](toggle.md), [checkbox](checkbox.md)

## Problem Statement

An app has settings that take effect as soon as they are changed — notifications on, a feature enabled. People need
to see whether each setting is on and change it in one action, whether they read the screen or hear it from a screen
reader, and the setting's name must stay the same whichever way it is set.

## Solution

`Switch` is a labelled on/off switch for a setting that takes effect at once.

> Pending: the package root does not yet export `Switch`.

## Functional Requirements

### switch::REQ-001 The switch

- switch::REQ-001/AC-01: `@aloong-planet/ui` exports `Switch` and `SwitchProps`. `label: string` is required: it is
  shown before the switch and is its accessible name, the same in both states. Omitting it, passing anything but a
  string, or passing `aria-label` or `aria-labelledby` fails the type check. The switch is announced as a switch, on
  or off.
- switch::REQ-001/AC-02: With neither state prop the switch starts off. `defaultChecked?: boolean` sets its initial
  state only. With `checked: boolean` the switch shows the state the app passes, and changing the prop alone reports no
  change. Passing both fails the type check.
- switch::REQ-001/AC-03: A click on the switch or on its label, or Space or Enter while it has keyboard focus, requests
  the opposite state once through `onCheckedChange?: (checked: boolean) => void`; neither key submits a form the switch
  is in.
- switch::REQ-001/AC-04: With `name`, a form the switch is in submits `"on"` under that name while it is on, and nothing
  while it is off.
- switch::REQ-001/AC-05: `disabled?: boolean` shows [components::REQ-001/AC-02](components.md)'s muted look on the switch
  and its label, and nothing changes or is reported.
- switch::REQ-001/AC-06: `className?: string` places the switch in the layout; its label wraps within the width it is
  given, and the switch keeps its size.

### switch::REQ-002 Look

- switch::REQ-002/AC-01: The track is 28 × 16px with fully rounded ends; off, it has an `--input` ground and a 12px
  `--card` knob 2px from its left end; on, it has a `--primary` ground and a 12px `--primary-foreground` knob 2px from
  its right end. The knob changes ends at once, without moving across.
- switch::REQ-002/AC-02: Under the pointer, on the switch or on its label, an off track has an `--border-strong`
  ground.
- switch::REQ-002/AC-03: Keyboard focus shows [components::REQ-001/AC-01](components.md)'s outline along the track's
  edge, in `--primary-foreground` while the switch is on.
- switch::REQ-002/AC-04: The label is `text-sm` in `--foreground`, and the switch stands 8px after it, centred on the
  label's first line.

## Failure modes and boundaries

- **The app declines a change** (it keeps passing the same `checked`): the switch keeps showing the app's state
  (switch::REQ-001/AC-02).
- **A label longer than the width given**: switch::REQ-001/AC-06.

## Implementation Decisions

The component starts from shadcn/ui's `switch` in the Mira style on Base UI, as [components::CON-003](components.md)
has the kit's components start, and follows the shared requirements of [components](components.md).

- **A switch is for a setting that takes effect at once.** Atlassian's design system uses its toggle for changes that
  happen instantly and a checkbox for options applied by pressing a button; a form's choice is a
  [checkbox](checkbox.md). A switch therefore has no error message: nothing is submitted later for the app to refuse.
  Rejected: a switch with an `error`, which can be added later without breaking a caller.
- **One label for both states.** The WAI-ARIA switch pattern requires that a switch's label does not change with its
  state; the state is announced apart from the name. Rejected: a label per state.
- **A switch and a [toggle](toggle.md) are different components.** A toggle is a pressed button for a command in a
  toolbar; a switch is a setting with a label. Rejected: a switch variant of the toggle.
- **The label stands before the switch**, as in a list of settings, where the names line up on the left. Rejected: the
  switch before its label, as a checkbox stands.
- **The knob does not slide.** The kit animates no change of colour ([components::REQ-001/AC-04](components.md)), and
  its floating surfaces appear without moving; a sliding knob would be the one moving state change in the kit.
  Rejected: shadcn/ui's sliding knob.

## Out of Scope

- **Sizes, a hint line, and text inside the track**: no consumer needs them yet.
