# Selection look

> Related: [theming](theming.md), [components](components.md), [date picker](date-picker.md), [toggle](toggle.md),
> [text field](text-field.md)

## Problem Statement

The items a person picks or turns on, and the triggers that open a list or a month, have to show at a glance which
one is chosen, and keyboard focus has to show wherever it is, in one way across every component. A frame drawn
around a chosen item, or outside a focused one, reads as heavy. Apps differ in the mood they want around these
states: one a quiet surface from which the chosen item stands up, another a lighter, tinted glass. A main or danger
action filled solid with its colour outweighs everything around it.

## Solution

The kit draws chosen items, items under the pointer and keyboard focus in one of two looks, which the app chooses for
the whole page ([theming](theming.md) `theming::REQ-003`): <!-- members: Look -->`lifted`, where a choice sits recessed and the chosen one
rises as a card, and `glass`, where a choice is translucent and the chosen one takes a tint of the brand colour.
Keyboard focus is a solid outline inside the focused element's edge in both looks, with a glow around it in `glass`.
The `primary` and `danger` buttons take a tint of their colour, raised in `lifted` and translucent in `glass`, which
deepens under the pointer.

## Terms

- **Choice**: an item a person picks or turns on and that stays chosen: a `selectable` card, a toggle, a segment of a
  segmented control, a `pill` tab.
- **Chosen**: a choice that is selected or pressed.
- **Trigger**: the select's trigger, the date picker's trigger, and the date picker's year and month dropdowns.
- **Tonal button**: the `primary` or the `danger` button. Its **tone** is `--primary` for the `primary` button and
  `--destructive` for the `danger` button.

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

Applies to: every element that shows keyboard focus by [components::REQ-001/AC-01](components.md), and the search box,
the text field, the text area, the combobox's field, the slots of a one-time code field and the native select while
focused. In the `glass` look the element also casts a glow: a 1px `--primary` ring at 22% against its edge and an
`18px` blur spread `2px` of `--primary` at 30% (40% in dark).

### selection-look::REQ-008 Tonal buttons

Applies to: every tonal button ([components::REQ-002](components.md)), at rest and under the pointer.

- selection-look::REQ-008/AC-01: In the `lifted` look, at rest, its ground is its tone mixed 14% into `--card` (20% in
  dark), its 1px border its tone mixed 45% into `--card`, and its shadow `0 1px 2px` black at 6% with
  `0 4px 10px -4px` black at 18% in light, `0 1px 2px` black at 50% with `0 5px 12px -5px` black at 70% in dark.
- selection-look::REQ-008/AC-02: In the `lifted` look, under the pointer, its ground is its tone mixed 22% into
  `--card` (30% in dark), its border 55%, and its shadow `0 2px 4px` black at 8% with `0 7px 16px -5px` black at 24%
  in light, `0 2px 4px` black at 55% with `0 8px 18px -6px` black at 80% in dark.
- selection-look::REQ-008/AC-03: In the `glass` look, at rest, its ground is its tone at 20% (30% in dark) over what
  is behind it, its 1px border its tone at 45% (50% in dark), and its shadow `0 4px 12px -3px` of its tone at 50% (70%
  in dark), with no highlight inside its top edge.
- selection-look::REQ-008/AC-04: In the `glass` look, under the pointer, its ground is its tone at 26% (38% in dark),
  its border 55% (60% in dark), and its shadow `0 5px 14px -3px` of its tone at 65% (80% in dark).
- selection-look::REQ-008/AC-05: In both looks the `primary` button's label is in `--primary-strong` and the `danger`
  button's in `--error-foreground`.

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
  a `--primary` fill would not show, since `--ring` is `--primary` in every theme, so on the selected day the outline
  takes the text's colour, and on a tonal button too, so that the `danger` button's outline is in its own red.
  Rejected: a 1px `--primary` line at 60% opacity for `lifted` and a glow with a 22% ring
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
- **The `primary` and `danger` buttons are tinted, not filled** (selection-look::REQ-008). In purple light a white
  label on a solid `--primary` fill clears theming::QR-001 by little, so the fill cannot get lighter; a tint lets the
  label take the deeper colour of its tone. In `glass` a tonal button is drawn as the selected day is, with a shadow of
  its colour and no highlight inside its top edge. Rejected: a brighter solid fill, whose white label would fall under
  the bar; and the solid fill with a deeper step under the pointer, which keeps it the heaviest thing on the page.

## Out of Scope

- **Page tabs and the select's options in the two looks**: a selected `page` tab joins its panel
  ([components::REQ-013](components.md)) and a selected option shows its label and check
  ([components::REQ-004/AC-03](components.md)) in both looks. Buttons, the collapsible's button, toasts, the search
  box, the text field, the text area, the combobox's field and the native select have no chosen state; the looks
  change how they show focus (selection-look::REQ-007), the tonal buttons' grounds (selection-look::REQ-008), and the
  ground of a combobox's chips ([combobox::REQ-002/AC-02](combobox.md)).
- **A recessed track behind a group of cards**: see the decision above.
- **Checkboxes, radio buttons, switches, sliders and one-time code slots** ([checkbox](checkbox.md),
  [radio group](radio-group.md), [switch](switch.md), [slider](slider.md), [one-time code field](otp-field.md)): drawn
  alike in both looks, which change only their keyboard focus (selection-look::REQ-007).
