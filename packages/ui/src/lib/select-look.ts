import { cn } from "cn"
import { focusVisibleClass } from "./focus"

// The select's trigger and the place of its popup, kept here because the date picker shares them: its trigger has the
// select trigger's look (date-picker::REQ-001/AC-02), its year and month dropdowns the trigger's box
// (date-picker::REQ-006/AC-03), and its popup opens where a select popup opens and is drawn as one
// (date-picker::REQ-002/AC-02, AC-03).

// components::REQ-004, restyled from shadcn/ui's Mira select to the kit's look and scale (components::CON-003).
//
// The box is 28px tall, as tall as a `default` button, drawn as a trigger at rest and under the pointer
// (selection-look::REQ-005); the look under the pointer gives way to the open one. No colour changes with a transition
// (components::REQ-001/AC-04). Keyboard focus (components::REQ-001/AC-01) is added by each box: a date picker dropdown
// adds it only while the pointer has not focused it.
export const fieldBoxClass =
  "h-7 rounded-md border border-trigger-border bg-trigger text-sm text-foreground outline-none not-data-popup-open:hover:border-trigger-hover-border not-data-popup-open:hover:bg-trigger-hover"

// The trigger shows the selected option's label, cut with an ellipsis when it does not fit (components::REQ-001/AC-05),
// in the box above, with keyboard focus; while open, drawn as an open trigger (selection-look::REQ-005), and its chevron
// turns 180°. Disabled, it is muted and lets the pointer through (components::REQ-001/AC-02).
export const triggerClass = cn(
  "group inline-flex max-w-full min-w-0 cursor-pointer items-center gap-2.5 px-3 select-none data-disabled:pointer-events-none data-disabled:opacity-45 data-popup-open:border-trigger-open-border data-popup-open:bg-trigger-open data-popup-open:shadow-trigger-open",
  fieldBoxClass,
  focusVisibleClass,
)
export const valueClass = "min-w-0 flex-1 truncate text-left font-semibold"
export const chevronClass = "size-3.5 shrink-0 text-muted-foreground group-data-popup-open:rotate-180"

// The popup opens 6px below the trigger, or above it when there is not room below (Base UI flips it), with its left
// edge on the trigger's (components::REQ-004/AC-02). Base UI flips a popup to the other side when there is not room on
// its own, and by default also shifts it along the trigger to fit the window, which moves a popup wider than the room
// to the trigger's right off the trigger's left edge. The shift is turned off, so the room to the right is what
// `--available-width` measures.
export const popupPlacement = {
  side: "bottom",
  align: "start",
  sideOffset: 6,
  collisionAvoidance: { side: "flip", align: "none", fallbackAxisSide: "none" },
} as const
export const positionerClass = "z-50"

// A floating surface: `--popover` ground, 1px `--border-strong` border, `--shadow-pop` (components::REQ-001/AC-03). Base
// UI renders it in a portal at the end of the page, out of any ancestor of the trigger that clips, and moves it with
// its trigger when the window is resized (components::REQ-014/AC-02).
export const surfaceClass = "rounded-lg border border-border-strong bg-popover text-popover-foreground shadow-pop outline-none"
