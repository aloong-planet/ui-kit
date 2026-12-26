# Combobox

> Related: [components](components.md), [text field](text-field.md)

## Problem Statement

An app asks people to choose one or several items from a list too long to scan — a country, a repository, the people
to notify. People need to type part of a name to narrow the list, choose with the pointer or the keyboard, see what they
have chosen, and learn what is wrong with their choice, whether they read the screen or hear it from a screen reader.
Only items on the list can be chosen.

## Solution

`Combobox` is a labelled field that filters a popup list as people type; it takes one item, or several shown as chips
in the field, and shows the app's error message under it.

## Functional Requirements

### combobox::REQ-001 Filtering and choosing

- combobox::REQ-001/AC-01: `@aloong-planet/ui` exports `Combobox` and `ComboboxProps`. `label: string` is required: it
  is shown above the field and is the field's accessible name. `emptyText: string` is required. Omitting either, or
  passing `aria-label` or `aria-labelledby`, fails the type check. `placeholder?: string` shows in the empty field.
- combobox::REQ-001/AC-02: The items are `options: readonly { value: V; label: string }[]`, or `groups` of them, with or
  without a heading, in the shapes of [components::REQ-004/AC-04 and AC-10](components.md); a heading is a string.
- combobox::REQ-001/AC-03: Typing in the field opens the popup and shows only the items whose label contains the typed
  text, ignoring case and accents, in their order, each group keeping its heading while one of its items shows; with
  nothing typed every item shows. When none matches, the popup shows `emptyText` instead of the list.
- combobox::REQ-001/AC-04: The popup also opens on Down Arrow in the field, and on a click on the field or on its
  chevron; a click on the chevron while it is open closes it. Esc closes it, and keeps the field's choice as it was.
- combobox::REQ-001/AC-05: Up and Down Arrow move a highlight through the items shown, with the focus staying in the
  field; Enter chooses the highlighted item, as a click on an item does. A screen reader is told which item is
  highlighted.
- combobox::REQ-001/AC-06: One item at a time is the default. The value is `V | null`: `value` shows the item the app
  passes, `defaultValue?: V` sets the initial item only, and with neither nothing is chosen; passing both fails the type
  check. Choosing an item reports its value once through `onValueChange?: (value: V | null) => void`, closes the popup
  and shows the item's label in the field.
- combobox::REQ-001/AC-07: When the focus leaves the field, the field shows the chosen item's label again, or nothing
  when none is chosen; text that names no item is never kept. Leaving the field after deleting all its text chooses
  nothing and reports `null`.
- combobox::REQ-001/AC-08: With `multiple`, the value is `V[]` (`value`, or `defaultValue`, none chosen without
  either), and each chosen item shows as a chip in the field before the typed text, in the order chosen. Choosing an
  item adds it, clears the typed text, closes the popup and reports the new array through
  `onValueChange?: (value: V[]) => void`; choosing a chosen item again removes it.
- combobox::REQ-001/AC-09: With `multiple`, each chip has a remove button named by the required
  `removeLabel: (label: string) => string`, given the item's label; a click on it removes the item and reports. With the
  text empty, Backspace in the field removes the last chip. A chip's button is reached by the pointer, not by Tab.
- combobox::REQ-001/AC-10: Chosen items show a check in the popup, as the select's chosen option does.
- combobox::REQ-001/AC-11: With `name`, a form the combobox is in submits the chosen value under that name, each chosen
  value with `multiple`, and nothing when none is chosen.
- combobox::REQ-001/AC-12: With `error` a non-empty string, the message shows under the field, the field is marked
  invalid and has the message as its accessible description, and the message is announced as
  [text-field::REQ-002/AC-02](text-field.md) announces a field's message. With no `error`, or an empty string, no
  message shows.
- combobox::REQ-001/AC-13: `disabled?: boolean` shows [components::REQ-001/AC-02](components.md)'s muted look on the
  whole combobox, its label and message included, and the field cannot be focused or opened.
- combobox::REQ-001/AC-14: `className?: string` sizes and places the combobox; the label, the field and the message span
  the width it gives, and without it the width of their container.

### combobox::REQ-002 Look

- combobox::REQ-002/AC-01: The field is drawn as [text-field::REQ-003/AC-01 to AC-03](text-field.md) draw a text
  field's box, focus and invalid state, with a 14px chevron in `--faint-foreground` 9px from its trailing edge, and the
  text stopping 28px from that edge. The label and the message are drawn as text-field::REQ-003/AC-04 draws them.
- combobox::REQ-002/AC-02: With `multiple`, chips stand in the field 4px apart, wrapping onto further rows as they fill
  it, and the field grows by one 22px row for each further row. A chip is 20px tall, `text-xs` in `--foreground`,
  drawn as [selection-look::REQ-011](selection-look.md) says with `rounded-sm` corners, 6px between its leading side and its label, and its remove button is a
  12px cross in `--muted-foreground`, `--foreground` under the pointer, 2px from its trailing side.
- combobox::REQ-002/AC-03: The popup is a floating surface drawn and placed as the select's popup:
  [components::REQ-001/AC-03](components.md) for its ground, border and shadow, components::REQ-004 for its corners,
  padding, options, group headings, dividers, highlight and check, and components::REQ-004/AC-02 and AC-07 for where it
  opens and how wide it is, the field taking the trigger's place.
- combobox::REQ-002/AC-04: `emptyText` shows in the popup in `text-sm` `--muted-foreground`, on a row as tall as an
  option, aligned with the options' labels.
- combobox::REQ-002/AC-05: The popup stands in the floating surfaces' order with the select popups
  ([components::REQ-001/AC-06](components.md)), and closes and moves with its field as components::REQ-014 says of the
  select popup.

## Failure modes and boundaries

- **A value none of the items holds** (items built from data that changed): the value is kept as the app passed it,
  the field shows no label for it and no chip, a form submits nothing for it, and with `multiple` a change reports it
  back unchanged with the chosen items after it.
- **Items that change while the popup is open** (the app loads more): the popup shows the new items filtered by the
  text typed, and the highlight keeps its place in the list, on the item now shown there, or leaves the list when fewer
  items show than that place.
- **Text typed that matches nothing, then Enter**: nothing is chosen, nothing is reported, and the popup keeps showing
  `emptyText`.
- **More items than the popup holds**: the popup scrolls, as the select's does (components::REQ-004/AC-02).
- **Two items with the same label**: both show; the field and the chips show the label, so the app gives items labels
  people can tell apart.
- **A click outside the open popup**: it closes, and the click acts on what it lands on, as components::REQ-004/AC-08
  says of the select.
- **A form reset**: a field left to itself goes back to its `defaultValue`, or to nothing chosen without one, in what it
  shows and in what its form holds as soon as the reset has run, as the browser's own inputs do; a field holding the
  app's value keeps showing it; either drops text typed and not chosen; neither reports the reset through
  `onValueChange`. A reset the app cancels leaves the field as it is.

## Implementation Decisions

The component starts from shadcn/ui's `combobox` in the Mira style on Base UI, as [components::CON-003](components.md)
has the kit's components start, and follows the shared requirements of [components](components.md).

- **Only items on the list can be chosen.** Base UI's combobox takes no free text and leaves typing any value to its
  autocomplete; an app that accepts any text uses a [text field](text-field.md). Rejected: free text in the combobox.
- **One item or several.** shadcn/ui's combobox and Base UI's offer both, the several shown as removable chips.
  Rejected: one item only.
- **A visible label, unlike the select.** The combobox is a field one types in, as the [text field](text-field.md) is,
  where the label above it says what to type. Rejected: a name by `aria-label` alone, as the select's.
- **The texts are the app's**: the empty-list text, and each chip's remove button name, which Base UI asks for and does
  not provide (components::CON-001).
- **The popup is the select's.** The kit's floating surfaces share one form ([components](components.md),
  Implementation Decisions). Rejected: shadcn/ui's combobox popup, with its own sizes and motion.
- **Leaving the field restores its choice.** Text that names no item is not a value; restoring the label shows what is
  chosen. Deleting the text and leaving is how a person clears a single choice. Rejected: a clear button, which can be
  added later without breaking a caller.

## Out of Scope

- **Loading items as people type, free text, a clear button, an item that adds what was typed, and creating items**:
  no consumer needs them yet; loading and a clear button can be added later without breaking a caller, and free text is
  a component of its own.
