// Keyboard focus, shared by every component that shows it (components::REQ-001/AC-01, selection-look::REQ-007). The
// classes are written out in full so that Tailwind finds them.
// - `outline-solid` besides `outline-2`: `outline-none` leaves the outline style variable that `outline-2` reads at
//   `none`, and the outline would not show.
// - The glow stands in the place of Tailwind's ring offset shadow in the element's list of shadows, so the element's
//   own shadow (`--tw-shadow`) and ring (`--tw-ring-shadow`) stay drawn with it. It is set as that variable, for the
//   list another class of the element writes, and the list is written here as well, for an element that has none.

/** The outline and, in the glass look, the glow, while the element has keyboard focus */
export const focusVisibleClass =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring focus-visible:[--tw-ring-offset-shadow:var(--shadow-focus)] focus-visible:[box-shadow:var(--tw-inset-shadow,0_0_transparent),var(--tw-inset-ring-shadow,0_0_transparent),var(--shadow-focus),var(--tw-ring-shadow,0_0_transparent),var(--tw-shadow,0_0_transparent)]"

/**
 * The outline and the glow on an element while a control inside it has keyboard focus: a slider's thumb, whose
 * `<input>` takes the focus unseen
 */
export const focusVisibleWithinClass =
  "has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-solid has-focus-visible:outline-ring has-focus-visible:[--tw-ring-offset-shadow:var(--shadow-focus)] has-focus-visible:[box-shadow:var(--tw-inset-shadow,0_0_transparent),var(--tw-inset-ring-shadow,0_0_transparent),var(--shadow-focus),var(--tw-ring-shadow,0_0_transparent),var(--tw-shadow,0_0_transparent)]"

/**
 * The outline in the text's colour: on a `--primary` fill, where `--ring`, which is `--primary` in every theme, would
 * not show, and on a tonal button, so that the `danger` button's outline is in its own red (selection-look::REQ-008)
 */
export const focusOnFillClass = "focus-visible:outline-current"

/** The glow of a field while it has the focus, from the keyboard or the pointer; its border shows the focus itself */
export const fieldFocusClass =
  "focus:[--tw-ring-offset-shadow:var(--shadow-focus)] focus:[box-shadow:var(--tw-inset-shadow,0_0_transparent),var(--tw-inset-ring-shadow,0_0_transparent),var(--shadow-focus),var(--tw-ring-shadow,0_0_transparent),var(--tw-shadow,0_0_transparent)]"

/** The glow of a field's box while the input inside it has the focus, as `fieldFocusClass` draws it on a field */
export const fieldFocusWithinClass =
  "focus-within:[--tw-ring-offset-shadow:var(--shadow-focus)] focus-within:[box-shadow:var(--tw-inset-shadow,0_0_transparent),var(--tw-inset-ring-shadow,0_0_transparent),var(--shadow-focus),var(--tw-ring-shadow,0_0_transparent),var(--tw-shadow,0_0_transparent)]"
