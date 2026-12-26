import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "cn"
import { useState } from "react"
import { focusVisibleClass } from "../../lib/focus"
import { stateTransitionClass } from "../../lib/motion"

export type ToggleProps = {
  children: string
  className?: string
  disabled?: boolean
  onPressedChange?: (pressed: boolean) => void
} & ({ pressed: boolean; defaultPressed?: never } | { pressed?: never; defaultPressed?: boolean })

// Adapted from shadcn/ui's Mira toggle (toggle::REQ-001/AC-06).
function Toggle({ children, className, defaultPressed, pressed, onPressedChange, disabled, ...triggerProps }: ToggleProps) {
  // Base UI's Toggle takes its state from the nearest ToggleGroup, even across a portal.
  const [localPressed, setLocalPressed] = useState(defaultPressed ?? false)
  const isPressed = pressed ?? localPressed
  function activate() {
    const next = !isPressed
    if (pressed === undefined) setLocalPressed(next)
    onPressedChange?.(next)
  }
  return (
    <ButtonPrimitive
      render={<button {...triggerProps} />}
      onClick={activate}
      aria-pressed={isPressed}
      disabled={disabled}
      className={cn(
        "inline-block h-7 max-w-full min-w-0 cursor-pointer truncate rounded-xl border border-choice-border bg-choice px-2.5 text-center align-middle text-sm leading-6.5 font-normal text-foreground shadow-choice outline-none select-none sheen",
        "not-aria-pressed:hover:border-choice-hover-border not-aria-pressed:hover:bg-choice-hover not-aria-pressed:focus-visible:bg-choice-hover aria-pressed:border-chosen-border aria-pressed:bg-chosen aria-pressed:bg-none aria-pressed:font-medium aria-pressed:text-primary-strong aria-pressed:shadow-chosen",
        stateTransitionClass,
        focusVisibleClass,
        "disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
    >
      {children}
    </ButtonPrimitive>
  )
}

export { Toggle }
