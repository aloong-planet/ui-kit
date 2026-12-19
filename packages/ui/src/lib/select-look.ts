import { cn } from "cn"
import { focusVisibleClass } from "./focus"

// The select's trigger and the place of its popup, kept here because the date picker shares them
// (date-picker::REQ-001/AC-02, date-picker::REQ-006/AC-03, date-picker::REQ-002/AC-02, date-picker::REQ-002/AC-03).

// The select (components::REQ-004, components::CON-003).
//
// The box (selection-look::REQ-005, components::REQ-001/AC-04): the look under the pointer gives way to the open one.
// Keyboard focus (components::REQ-001/AC-01) is added by each box: a date picker dropdown adds it only while the
// pointer has not focused it.
export const fieldBoxClass =
  "h-7 rounded-md border border-trigger-border bg-trigger text-sm text-foreground outline-none not-data-popup-open:hover:border-trigger-hover-border not-data-popup-open:hover:bg-trigger-hover"

// The trigger shows the selected option's label (components::REQ-001/AC-05), in the box above, with keyboard focus;
// while open (selection-look::REQ-005), its chevron turns 180°. Disabled, it lets the pointer through
// (components::REQ-001/AC-02).
export const triggerClass = cn(
  "group inline-flex max-w-full min-w-0 cursor-pointer items-center gap-2.5 px-3 select-none data-disabled:pointer-events-none data-disabled:opacity-45 data-popup-open:border-trigger-open-border data-popup-open:bg-trigger-open data-popup-open:shadow-trigger-open",
  fieldBoxClass,
  focusVisibleClass,
)
export const valueClass = "min-w-0 flex-1 truncate text-left font-semibold"
export const chevronClass = "size-3.5 shrink-0 text-muted-foreground group-data-popup-open:rotate-180"

// The popup's place (components::REQ-004/AC-02). Base UI flips a popup to the other side when there is not room on its
// own, and by default also shifts it along the trigger to fit the window, which moves a popup wider than the room to
// the trigger's right off the trigger's left edge. The shift is turned off, so the room to the right is what
// `--available-width` measures.
export const popupPlacement = {
  side: "bottom",
  align: "start",
  sideOffset: 6,
  collisionAvoidance: { side: "flip", align: "none", fallbackAxisSide: "none" },
} as const
export const positionerClass = "z-50"

// A floating surface (components::REQ-001/AC-03, components::REQ-014/AC-02). Base UI renders it in a portal at the end
// of the page, out of any ancestor of the trigger that clips.
export const surfaceClass = "rounded-lg border border-border-strong bg-popover text-popover-foreground shadow-pop outline-none"

// The select's popup and its options, which the combobox's popup shares (combobox::REQ-002/AC-03).
//
// The popup (components::REQ-004/AC-02, components::REQ-004/AC-07).
export const popupClass = cn(
  "max-h-(--available-height) w-max max-w-(--available-width) min-w-(--anchor-width) overflow-y-auto p-1",
  surfaceClass,
)

// An option (components::REQ-004/AC-03, components::REQ-004/AC-07)
export const itemClass =
  "flex h-8 min-w-0 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm font-semibold outline-none select-none data-highlighted:bg-accent data-selected:text-primary-strong"
export const itemTextClass = "min-w-0 flex-1 truncate"
export const checkSlotClass = "inline-flex size-3.5 shrink-0"
export const checkClass = "size-3.5 text-primary"
export const separatorClass = "mx-2 my-1 h-px bg-border"
// A group's heading (components::REQ-004/AC-10, components::REQ-001/AC-05)
export const headingClass = "h-6 cursor-default truncate px-2.5 text-xs leading-6 font-semibold text-muted-foreground select-none"
