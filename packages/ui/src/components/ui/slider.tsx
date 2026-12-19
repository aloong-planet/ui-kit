import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import { cn } from "cn"
import { useEffect, useId, useRef, useState } from "react"
import { focusVisibleWithinClass } from "../../lib/focus"
import { fieldLabelClass } from "./field"

type Pair = [number, number]
// What the slider reports: a number for one thumb, a pair for a range, whatever literal the app passed
type Reported<V> = V extends number ? number : Pair

// components::CON-001, slider::REQ-001/AC-01: the label names the slider, which takes no ARIA name of its own. JSX
// accepts any attribute whose name has a dash unless the props declare it, so these are declared as never.
export type SliderProps<V extends number | Pair = number | Pair> = {
  label: string
  "aria-label"?: never
  "aria-labelledby"?: never
  // slider::REQ-001/AC-03
  min?: number
  max?: number
  step?: number
  // slider::REQ-001/AC-07
  formatValue: (value: number) => string
  // slider::REQ-001/AC-04, slider::REQ-001/AC-05
  onValueChange?: (value: Reported<V>) => void
  onValueCommit?: (value: Reported<V>) => void
  // slider::REQ-001/AC-08
  name?: string
  // slider::REQ-001/AC-09
  disabled?: boolean
  // slider::REQ-001/AC-10
  className?: string
} & (V extends number
  ? { formatRange?: never; thumbLabels?: never }
  : // slider::REQ-001/AC-07
    { formatRange: (value: Pair) => string; thumbLabels: [string, string] }) &
  // slider::REQ-001/AC-02
  ({ value: V; defaultValue?: never } | { value?: never; defaultValue: V })

// slider::REQ-001, slider::REQ-002, components::CON-003: shadcn/ui's `slider` in the Mira style on Base UI, restyled to
// the spec: the label and the app's value text on one line above the track, a 4px track with a `--primary` part,
// 14px thumbs with a `--card` ground and a `--primary` border, and nothing animated (components::REQ-001/AC-04). As
// Mira's, the thumbs stand inside the track's ends (`thumbAlignment="edge"`) and take the pointer 8px around them; its
// ring under the pointer and on focus gives way to a 2px border and the kit's focus outline (components::REQ-001/AC-01).
// Base UI draws each thumb as a `<div>` around an `<input type="range">`, which takes the focus and the keys and
// submits its value under `name`; the keys move a thumb one step, or `largeStep` with Page Up and Page Down.
const rootClass = "min-w-0"
const mutedClass = "pointer-events-none opacity-45"
// slider::REQ-002/AC-01: the label as a field's label, the value at the end of its line, which keeps its line while a
// long label wraps
const headerClass = "flex items-baseline justify-between gap-3"
const labelClass = cn("min-w-0", fieldLabelClass)
const valueClass = "shrink-0 text-sm whitespace-nowrap text-muted-foreground"
// slider::REQ-002/AC-01: the track stands 8px below the label's line, the thumbs' 14px row centred on it
const controlClass = "relative mt-[3px] flex h-3.5 w-full touch-none items-center select-none"
// slider::REQ-002/AC-02: the unfilled track in `--input`, the switch's off track, as the confirmed design draws it;
// fully rounded, as the radius steps go past half its height
const trackClass = "relative h-1 w-full grow overflow-hidden rounded-xl bg-input"
const indicatorClass = "h-full bg-primary"
// slider::REQ-002/AC-03; the thumbs are fully rounded, as the largest radius step is more than half their size.
// slider::REQ-002/AC-05: the pointer area 8px around the thumb's box, drawn by no colour, square as Mira's; it is set
// from inside the border, which is 1px, and 2px under the pointer and while dragged.
const thumbClass = cn(
  "block size-3.5 shrink-0 rounded-xl border border-primary bg-card select-none",
  "after:absolute after:-inset-[9px]",
  "hover:border-2 hover:after:-inset-[10px] data-dragging:border-2 data-dragging:after:-inset-[10px]",
  // slider::REQ-002/AC-04: the outline on the thumb while its input has keyboard focus
  focusVisibleWithinClass,
)

const pairOf = (value: number | readonly number[]): Pair =>
  typeof value === "number" ? [value, value] : [value[0] ?? 0, value[1] ?? 0]

// The value as the slider draws it: each number held within the bounds, a range in order (slider, Failure modes and
// boundaries)
function held(value: number | Pair, min: number, max: number): number | Pair {
  const clamp = (number: number) => Math.min(Math.max(number, min), max)
  if (typeof value === "number") return clamp(value)
  const [first, second] = value
  return [clamp(Math.min(first, second)), clamp(Math.max(first, second))]
}

function sameValue(a: number | Pair, b: number | Pair) {
  return typeof a === "number" ? a === b : typeof b !== "number" && a[0] === b[0] && a[1] === b[1]
}

// slider, Failure modes and boundaries: one warning on each render with a value the slider does not draw as given
function useWarning(label: string, value: number | Pair, min: number, max: number) {
  useEffect(() => {
    const unheld = !(min < max) || !sameValue(held(value, min, max), value)
    if (unheld) {
      console.warn(
        `Slider "${label}": the value ${JSON.stringify(value)} is not within ${min} to ${max} in order, so it is drawn held within them.`,
      )
    }
  })
}

// A production build logs nothing, as useValueNoneOfOptionsWarning's (hooks/use-value-none-of-options-warning.ts)
const useHeldValueWarning: typeof useWarning = process.env.NODE_ENV !== "production" ? useWarning : () => undefined

function Slider<V extends number | Pair>(props: SliderProps<V>) {
  const {
    label,
    min = 0,
    max = 100,
    step = 1,
    formatValue,
    onValueChange,
    onValueCommit,
    name,
    disabled = false,
    className,
  } = props
  const { formatRange, thumbLabels } = props as { formatRange?: (value: Pair) => string; thumbLabels?: [string, string] }
  const labelId = useId()
  const [uncontrolled, setUncontrolled] = useState<number | Pair>(() => props.defaultValue as number | Pair)
  const given = props.value === undefined ? uncontrolled : props.value
  // slider, Failure modes and boundaries, "A form reset": Base UI's slider does not listen for a reset of its form, so a
  // slider left to itself goes back to its `defaultValue` here, reporting nothing; one holding the app's value keeps it.
  // The reset reaches this listener on the form before React hands it to the app's `onReset`, so whether the app
  // cancelled it is read once the event has passed through every listener
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const form = root.current?.querySelector("input")?.form
    if (props.value !== undefined || !form) return
    const reset = (event: Event) => {
      setTimeout(() => {
        if (!event.defaultPrevented) setUncontrolled(props.defaultValue as number | Pair)
      })
    }
    form.addEventListener("reset", reset)
    return () => { form.removeEventListener("reset", reset) }
  })
  useHeldValueWarning(label, given, min, max)
  // `min` not below `max` holds every thumb at `min`, which no move leaves; Base UI is given a span it can draw
  const bounded = min < max
  const top = bounded ? max : min + step
  const shown = held(given, min, bounded ? max : min)
  const range = typeof shown !== "number"
  // The highest value a person can reach: the last whole step from `min` not above `max` (slider, Failure modes and
  // boundaries), where Base UI's End and a press at the end give `max` itself. Rounded to 12 places, as Base UI rounds
  // its own values, so that a fractional step gives 0.9 rather than 0.8999999999999999.
  const reachable = Number((min + Math.floor((top - min) / step + 1e-9) * step).toFixed(12))
  const capped = (number: number) => Math.min(number, reachable)
  const report = (next: number | readonly number[]) =>
    (range ? pairOf(next).map(capped) : capped(next as number)) as Reported<V>
  // Whether a move has been reported since the last commit: a key that moves nothing reports through neither callback
  // (slider::REQ-001/AC-05), where Base UI commits the value it would have set
  const changed = useRef(false)
  // slider, Failure modes and boundaries: from two thumbs at one value, a press or a drag moves the thumb on the side
  // the pointer moves towards. Base UI's "swap" lets the pressed thumb trade places with the other as it passes, and it
  // reads the behaviour when the press starts, before any handler of the press runs; so the swap is on while the
  // thumbs are drawn at one value, and off from the first move until the press ends, so that the moved thumb stops
  // where it meets the other again (slider::REQ-001/AC-06). The keys never swap the thumbs.
  const [parted, setParted] = useState(false)
  const together = range && shown[0] === shown[1] && !parted
  const text = range ? (formatRange?.(shown) ?? "") : formatValue(shown)
  const thumbs = range ? [0, 1] : [0]
  return (
    <SliderPrimitive.Root
      ref={root}
      value={range ? [...shown] : shown}
      min={min}
      max={top}
      step={step}
      // slider::REQ-001/AC-05: ten steps, so that the large step is a whole number of steps
      largeStep={step * 10}
      // slider::REQ-001/AC-06
      thumbCollisionBehavior={together ? "swap" : "none"}
      thumbAlignment={"edge"}
      name={name}
      disabled={disabled}
      aria-labelledby={labelId}
      onValueChange={(next) => {
        const reported = report(next)
        if (!bounded || sameValue(reported, shown)) return
        changed.current = true
        setParted(true)
        if (props.value === undefined) setUncontrolled(reported)
        onValueChange?.(reported)
      }}
      onValueCommitted={(next) => {
        setParted(false)
        if (!changed.current) return
        changed.current = false
        onValueCommit?.(report(next))
      }}
      className={cn(rootClass, disabled && mutedClass, className)}
    >
      <div className={headerClass}>
        <span id={labelId} className={labelClass}>
          {label}
        </span>
        {/* slider::REQ-001/AC-07 */}
        <span className={valueClass}>{text}</span>
      </div>
      <SliderPrimitive.Control className={controlClass}>
        <SliderPrimitive.Track className={trackClass}>
          <SliderPrimitive.Indicator className={indicatorClass} />
        </SliderPrimitive.Track>
        {thumbs.map((index) => (
          <SliderPrimitive.Thumb
            key={index}
            index={index}
            // slider::REQ-001/AC-01, slider::REQ-001/AC-07: one thumb is named by the label, a range's by the app
            getAriaLabel={range ? () => thumbLabels?.[index] ?? label : () => label}
            getAriaValueText={(_, value) => formatValue(value)}
            className={thumbClass}
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
