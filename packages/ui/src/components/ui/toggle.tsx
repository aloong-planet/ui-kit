import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "cn"
import { useState } from "react"

export type ToggleProps = {
  children: string
  className?: string
  disabled?: boolean
  onPressedChange?: (pressed: boolean) => void
} & ({ pressed: boolean; defaultPressed?: never } | { pressed?: never; defaultPressed?: boolean })

// Adapted from shadcn/ui's Mira toggle. The pressed border and weight stay visible on the hover wash.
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
        "inline-block h-7 max-w-full min-w-0 cursor-pointer truncate rounded-md border border-border-strong bg-background px-2 text-center align-middle text-sm leading-6.5 font-normal text-foreground outline-none select-none",
        "hover:bg-accent aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-accent-foreground",
        "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
    >
      {children}
    </ButtonPrimitive>
  )
}

export { Toggle }
