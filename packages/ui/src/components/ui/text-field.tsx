import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"
import { useId } from "react"
import { fieldFocusClass } from "../../lib/focus"

// text-field::REQ-003, components::REQ-001/AC-04, components::CON-003, text-field::REQ-003/AC-01,
// text-field::REQ-003/AC-02. Focus while invalid adds a 1px inset ring of the same colour inside the border, so the
// border reads 2px (text-field::REQ-003/AC-03); Tailwind emits `aria-invalid:` after `focus:`, so the error border wins
// over `--ring`. Disabled, the whole field lets the pointer through (text-field::REQ-003/AC-07).
const rootClass = "min-w-0 has-disabled:pointer-events-none has-disabled:opacity-45"
const labelClass = "mb-1 block text-sm font-semibold wrap-anywhere text-foreground"
const fieldClass = cn(
  "block h-7 w-full min-w-0 rounded-md border border-input bg-card px-2.75 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring aria-invalid:border-error-foreground aria-invalid:focus:ring-1 aria-invalid:focus:ring-error-foreground aria-invalid:focus:ring-inset",
  fieldFocusClass,
)
const messageClass = "mt-1 text-xs wrap-anywhere text-error-foreground"

type InputProps = Omit<
  InputPrimitive.Props,
  "aria-describedby" | "aria-invalid" | "aria-label" | "aria-labelledby" | "className" | "type"
>

// components::CON-001, text-field::REQ-001/AC-01, text-field::REQ-001/AC-02. JSX accepts any attribute whose name has a
// dash unless the props declare it, so the ARIA props the kit sets are declared as never.
export type TextFieldProps = InputProps & {
  "aria-describedby"?: never
  "aria-invalid"?: never
  "aria-label"?: never
  "aria-labelledby"?: never
  label: string
  // text-field::REQ-002/AC-01
  error?: string
  // text-field::REQ-001/AC-06
  type?: "text" | "password"
  // text-field::REQ-003/AC-06
  monospace?: boolean
  // text-field::REQ-001/AC-05
  className?: string
}

function TextField({ label, error, type = "text", monospace = false, className, id, ...props }: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? `${generatedId}field`
  const messageId = `${generatedId}message`
  const invalid = Boolean(error)
  return (
    <div className={cn(rootClass, className)}>
      <label htmlFor={inputId} className={labelClass}>
        {label}
      </label>
      <InputPrimitive
        {...props}
        id={inputId}
        type={type}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? messageId : undefined}
        className={cn(fieldClass, monospace && "font-mono")}
      />
      {/* text-field::REQ-002/AC-02: the region is on the page before any message */}
      <div aria-live={"polite"} aria-atomic>
        {invalid && (
          <p id={messageId} className={messageClass}>
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

export { TextField }
