import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"
import { useId } from "react"
import { focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"

// components::CON-001, switch::REQ-001/AC-01: the label is the switch's name, so the switch takes no ARIA name of its
// own. JSX accepts any attribute whose name has a dash unless the props declare it, so these are declared as never.
export type SwitchProps = {
  label: string
  "aria-label"?: never
  "aria-labelledby"?: never
  // switch::REQ-001/AC-03: called with the state requested
  onCheckedChange?: (checked: boolean) => void
  // switch::REQ-001/AC-04
  name?: string
  // switch::REQ-001/AC-05
  disabled?: boolean
  // switch::REQ-001/AC-06
  className?: string
} & ({ checked: boolean; defaultChecked?: never } | { checked?: never; defaultChecked?: boolean })

// switch::REQ-001, switch::REQ-002, components::CON-003: shadcn/ui's `switch` in the Mira style on Base UI, restyled to
// the spec: a 28 × 16px track with a 12px knob 2px from its end and no border, the knob sliding from end to end as
// Mira's does. Mira's sizes, its focus ring and its hit area larger than the track give way to the kit's focus outline
// (components::REQ-001/AC-01) and a `<label>` around the label and the switch, which a click anywhere on toggles.
// Base UI draws a `<span role="switch">` that takes Space and Enter, beside a hidden checkbox that submits "on" under
// `name` while the switch is on (switch::REQ-001/AC-03, switch::REQ-001/AC-04).
const rowClass =
  "group/switch flex w-fit max-w-full cursor-pointer items-start gap-2 text-sm text-foreground select-none"
const labelClass = "min-w-0 wrap-break-word"
// switch::REQ-002/AC-04: as tall as the label's first line, the track centred in it
const trackSlotClass = "flex h-lh items-center"
// The track's and the knob's ends are fully rounded, since the largest radius step is more than half their height
// (switch::REQ-002/AC-01), as the badge's count is drawn
const trackClass = cn(
  "flex h-4 w-7 cursor-pointer items-center rounded-xl bg-track p-0.5 shadow-track outline-none",
  stateTransitionClass,
  // switch::REQ-002/AC-02: a ring inside the edge, so the track keeps its size
  "data-checked:bg-mark data-checked:shadow-mark group-hover/switch:not-data-checked:bg-track-hover group-hover/switch:not-data-checked:inset-ring group-hover/switch:not-data-checked:inset-ring-mark",
  focusVisibleClass,
  // switch::REQ-002/AC-03: outside the track, as the outline would take most of a track this small
  "focus-visible:outline-offset-2",
)
const knobClass =
  "block size-3 rounded-xl bg-knob shadow-knob transition-transform duration-120 ease-ui data-checked:translate-x-3 data-checked:bg-mark-foreground motion-reduce:transition-none rtl:data-checked:-translate-x-3"

function Switch({ label, className, disabled = false, onCheckedChange, ...props }: SwitchProps) {
  const labelId = useId()
  return (
    <label className={cn(rowClass, disabled && "pointer-events-none opacity-45", className)}>
      <span id={labelId} className={labelClass}>
        {label}
      </span>
      <span className={trackSlotClass}>
        <SwitchPrimitive.Root
          {...props}
          aria-labelledby={labelId}
          disabled={disabled}
          onCheckedChange={(checked) => onCheckedChange?.(checked)}
          className={trackClass}
        >
          <SwitchPrimitive.Thumb className={knobClass} />
        </SwitchPrimitive.Root>
      </span>
    </label>
  )
}

export { Switch }
