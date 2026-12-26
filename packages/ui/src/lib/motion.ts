// The transitions the components draw (components::REQ-001/AC-04), shared by every component that has one. With the
// system's "reduce motion" on none of them runs, and the theme's switch cuts them short (theming::REQ-003/AC-03). The
// classes are written out in full so that Tailwind finds them.
//
// A surface moves only as it appears. Base UI keeps a surface that has a transition to run mounted until it ends, and a
// closing dialog's buttons and scrim would go on taking clicks and keys meanwhile, so a second press on the confirming
// button would run its action again (components::REQ-010/AC-04); `data-ending-style:transition-none` also cuts short a
// transition still running when the surface is closed.

/** What changes under the pointer, when chosen and when pressed: colours, border, shadow */
export const stateTransitionClass =
  "transition-[color,background-color,border-color,box-shadow,opacity] duration-120 ease-ui motion-reduce:transition-none"

/** A popup opening from its anchor */
export const popupTransitionClass =
  "origin-(--transform-origin) transition-[opacity,scale] duration-140 ease-ui data-starting-style:scale-97 data-starting-style:opacity-0 data-ending-style:transition-none motion-reduce:transition-none"

/** The scrim behind a drawer or a dialog, and a toast, as they appear */
export const fadeTransitionClass =
  "transition-opacity duration-220 ease-ui data-starting-style:opacity-0 data-ending-style:transition-none motion-reduce:transition-none"
