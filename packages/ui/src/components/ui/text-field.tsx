import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"
import { Field, fieldBoxClass } from "./field"

// text-field::REQ-003/AC-01: the text field's box is 28px tall
const fieldClass = cn("h-7", fieldBoxClass)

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
  return (
    <Field label={label} error={error} className={className} id={id}>
      {(control) => (
        <InputPrimitive {...props} {...control} type={type} className={cn(fieldClass, monospace && "font-mono")} />
      )}
    </Field>
  )
}

export { TextField }
