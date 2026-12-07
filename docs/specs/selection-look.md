# Selection look

> Related: [theming](theming.md), [components](components.md), [date picker](date-picker.md), [toggle](toggle.md),
> [text field](text-field.md)

## Problem Statement

The items a person picks or turns on, and the triggers that open a list or a month, have to show at a glance which
one is chosen, and keyboard focus has to show wherever it is, in one way across every component. A frame drawn
around a chosen item, or outside a focused one, reads as heavy. Apps differ in the mood they want around these
states: one a quiet surface from which the chosen item stands up, another a lighter, tinted glass.

## Solution

The kit draws chosen items, items under the pointer and keyboard focus in one of two looks, which the app chooses for
the whole page ([theming](theming.md) `theming::REQ-003`): `lifted`, where a choice sits recessed and the chosen one
rises as a card, and `glass`, where a choice is translucent and the chosen one takes a tint of the brand colour.
Keyboard focus is a solid outline inside the focused element's edge in both looks, with a glow around it in `glass`.

## Terms

- **Choice**: an item a person picks or turns on and that stays chosen: a `selectable` card, a toggle, a segment of a
  segmented control, a `pill` tab.
- **Chosen**: a choice that is selected or pressed.
- **Trigger**: the select's trigger, the date picker's trigger, and the date picker's year and month dropdowns.

## Functional Requirements

### selection-look::REQ-001 Choices in the lifted look

Applies to: every choice while the look is `lifted`.

- selection-look::REQ-001/AC-01: At rest a choice has a recessed ground, `--foreground` mixed 6% into `--card` in
  light and black mixed 30% into `--card` in dark, and no visible border.
- selection-look::REQ-001/AC-02: Under the pointer its ground is `--card` mixed into the recessed ground, 55% in light
  and 45% in dark.
- selection-look::REQ-001/AC-03: Chosen, it rises, under the pointer as well: the `--card` ground; no visible border in
  light and a 1px white border at 7% opacity in dark; and a shadow of `0 1px 2px` black at 6% with `0 6px 16px -6px`
  black at 18% in light, `0 1px 2px` black at 50% with `0 8px 18px -6px` black at 70% in dark.

### selection-look::REQ-002 Choices in the glass look

Applies to: every choice while the look is `glass`.

- selection-look::REQ-002/AC-01: At rest a choice has `--card` at 60% opacity as its ground (35% in dark) and a 1px
  white border at 85% (7% in dark).
- selection-look::REQ-002/AC-02: Under the pointer its ground is `--card` at 85% (55% in dark), with the same border.
- selection-look::REQ-002/AC-03: Chosen, under the pointer as well, it has `--primary` at 14% as its ground (24% in
  dark), a 1px `--primary` border at 30% (50% in dark), a 1px white highlight inside its top edge at 60% (10% in
  dark), and a `--primary` shadow of `0 10px 24px -10px` at 60% (80% in dark).

### selection-look::REQ-003 Shared by both looks

Applies to: every choice, in both looks.

- selection-look::REQ-003/AC-01: A chosen choice's label, or a card's title, is in `--primary-strong`; a toggle's and a
  segment's label is also semibold while chosen.
- selection-look::REQ-003/AC-02: Keyboard focus on a choice that is not chosen also gives it its ground under the
  pointer (selection-look::REQ-001/AC-02, selection-look::REQ-002/AC-02).

### selection-look::REQ-004 The segmented control

- selection-look::REQ-004/AC-01: The control is drawn as a choice at rest (selection-look::REQ-001/AC-01,
  selection-look::REQ-002/AC-01), with `rounded-md` corners and 2px of room between its edge and its segments. The
  segments have `rounded-sm` corners and no line between them.
- selection-look::REQ-004/AC-02: A segment at rest has no ground or border of its own; under the pointer and chosen it
  takes those of a choice under the pointer and chosen, in the look in force.

### selection-look::REQ-005 Triggers

Applies to: every trigger.

- selection-look::REQ-005/AC-01: In the `lifted` look a trigger at rest has the recessed ground of
  selection-look::REQ-001/AC-01 and no visible border, and under the pointer the ground of
  selection-look::REQ-001/AC-02. While the select's or the date picker's popup is open, its trigger has the `--card`
  ground, a 1px white border at 7% in dark, and a shadow of `0 1px 2px` black at 8% with `0 3px 8px -2px` black at
  14% in light, `0 1px 2px` black at 50% with `0 3px 8px -2px` black at 60% in dark.
- selection-look::REQ-005/AC-02: In the `glass` look a trigger at rest has the `--background` ground and a 1px
  `--border-strong` border. Under the pointer, and while the select's or the date picker's popup is open, its trigger
  has `--primary` at 8% as its ground (16% in dark) and a 1px `--primary` border at 45%.

### selection-look::REQ-006 The date picker's selected day (direct acceptance)

The selected day of [date-picker::REQ-006/AC-06](date-picker.md) casts a `--primary` shadow: in the `lifted` look
`0 2px 6px -1px` at 50% (60% in dark), in the `glass` look `0 4px 12px -3px` at 65% (80% in dark).

### selection-look::REQ-007 Keyboard focus in the glass look (direct acceptance)

Applies to: every element that shows keyboard focus by [components::REQ-001/AC-01](components.md), and the search box
and the text field while focused. In the `glass` look the element also casts a glow: a 1px `--primary` ring at 22%
against its edge and an `18px` blur spread `2px` of `--primary` at 30% (40% in dark).

## Failure modes and boundaries

- **A `selectable` card whose image runs to its edge** ([components::REQ-006/AC-05](components.md)): the focus outline
  of components::REQ-001/AC-01 is drawn over the image, and the image does not cover the chosen border.
- **Keyboard focus on a chosen choice**: the choice keeps its chosen look, and the focus outline is drawn over it; in
  the `glass` look its shadow and the glow of selection-look::REQ-007 both show.
- **A date picker dropdown while its list is open**: the list is the system's own, and the dropdown keeps its look at
  rest or under the pointer, with its keyboard focus; only the select's and the date picker's triggers take the open
  look of selection-look::REQ-005.

## Implementation Decisions

- **Keyboard focus is a solid 2px `--ring` outline inside the element's edge in both looks, and `glass` adds a glow**
  (components::REQ-001/AC-01, selection-look::REQ-007). WCAG 2.2 asks 3:1 of a focus indicator against what it
  touches (SC 1.4.11), counts no glow outside the element towards a focus indicator's area (SC 2.4.13), and names a
  solid 2px outline as the simplest indicator that meets both; Radix Themes draws its focus so. A `--ring` outline on
  a `--primary` fill would not show, since `--ring` is `--primary` in every theme, so on a solid fill the outline
  takes the text's colour. Rejected: a 1px `--primary` line at 60% opacity for `lifted` and a glow with a 22% ring
  alone for `glass`, which fall short of 3:1 against the grounds of the light themes; a 1px solid outline, which
  anti-aliasing renders fainter than its colour; and a 2px outline 2px outside the element, the frame the owner chose
  to drop.
- **Each choice is recessed or raised on its own** (selection-look::REQ-001). The kit has no component for a group of
  cards: an app lays out its selectable cards and wraps them in Base UI's toggle group itself, so a card cannot tell
  whether a ground stands behind it. Rejected: a kit component drawing one recessed track behind a group of cards,
  a component and layout rules no app has asked for; and an unselected card drawn as a `default` card, which on an
  app's own track would keep its ground and border.
- **A chosen label also changes colour, and a toggle's and a segment's weight** (selection-look::REQ-003/AC-01), so
  the state is not told by grounds and shadows alone, which differ little from the rest ground in contrast.

## Out of Scope

- **Page tabs and the select's options in the two looks**: a selected `page` tab joins its panel
  ([components::REQ-013](components.md)) and a selected option shows its label and check
  ([components::REQ-004/AC-03](components.md)) in both looks. Buttons, the collapsible's button, toasts, the search
  box and the text field have no chosen state; the looks change only how they show focus
  (selection-look::REQ-007).
- **A recessed track behind a group of cards**: see the decision above.
