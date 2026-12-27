import { cn } from "cn"
import { useId, type ReactNode } from "react"
import { stateTransitionClass } from "../../lib/motion"

// The label, the message and the box that the text field and the text area share (text-field::REQ-002,
// text-field::REQ-003), so that a form's fields match; the checkbox group draws its label and message with the same
// classes and region (checkbox::REQ-003/AC-05). Not exported from the package.

// text-field::REQ-003, components::REQ-001/AC-04, components::CON-003, text-field::REQ-003/AC-01,
// text-field::REQ-003/AC-02. Focus while invalid shows the error's glow around the box in place of the field's own
// (text-field::REQ-003/AC-03); Tailwind emits `aria-invalid:` after `focus:`, so the error border wins over `--ring`.
// Disabled, the whole field lets the pointer through (text-field::REQ-003/AC-07). A disabled option or
// option group inside a select is not the control disabled, and leaves the field as it is (native-select::REQ-001/AC-07).
const rootClass =
  "min-w-0 has-[:disabled:not(option,optgroup)]:pointer-events-none has-[:disabled:not(option,optgroup)]:opacity-45"

/** A field's label, without its distance from the control, which each control that shows one sets */
export const fieldLabelClass = "block text-sm font-medium wrap-anywhere text-muted-foreground"
const labelClass = cn("mb-1", fieldLabelClass)
const messageClass = "mt-1"

/** A field's ground, border, text, focus and invalid state, which the one-time code field's slots share */
export const fieldSurfaceClass = cn(
  "rounded-sm border border-field-border bg-field text-sm text-foreground shadow-field outline-none not-focus:not-aria-invalid:hover:border-field-hover-border not-focus:hover:bg-field-hover focus:border-ring focus:bg-card focus:shadow-field-focus aria-invalid:border-error-border not-focus:aria-invalid:hover:bg-field-invalid-hover aria-invalid:focus:shadow-field-invalid",
  stateTransitionClass,
)

/** The box of a field, without its height, which the text field and the text area each set */
export const fieldBoxClass = cn("block w-full min-w-0 px-2.5 placeholder:text-muted-foreground", fieldSurfaceClass)

/** The props the kit sets on the control: the app passes none of them */
export type FieldControlProps = {
  id: string
  "aria-invalid": true | undefined
  "aria-describedby": string | undefined
}

type FieldProps = {
  label: string
  error?: string
  className?: string
  id?: string
  // The label's id, for a control that also names itself by `aria-labelledby`
  labelId?: string
  children: (control: FieldControlProps) => ReactNode
}

/** A label above the control and the app's message under it, the control rendered by `children` */
export function Field({ label, error, className, id, labelId, children }: FieldProps) {
  const generatedId = useId()
  const controlId = id ?? `${generatedId}field`
  const messageId = `${generatedId}message`
  // text-field::REQ-002/AC-01: an empty string is no error
  const invalid = Boolean(error)
  return (
    <div className={cn(rootClass, className)}>
      <label id={labelId} htmlFor={controlId} className={labelClass}>
        {label}
      </label>
      {children({
        id: controlId,
        "aria-invalid": invalid || undefined,
        "aria-describedby": invalid ? messageId : undefined,
      })}
      <FieldMessage id={messageId} error={error} className={messageClass} />
    </div>
  )
}

const fieldMessageClass = "text-xs wrap-anywhere text-error-foreground"

/**
 * The app's message under a control, in a polite region that is on the page before any message
 * (text-field::REQ-002/AC-02); `className` sets its distance from the control. An empty string shows nothing.
 */
export function FieldMessage({ id, error, className }: { id: string; error?: string; className: string }) {
  return (
    <div aria-live={"polite"} aria-atomic>
      {error ? (
        <p id={id} className={cn(fieldMessageClass, className)}>
          {error}
        </p>
      ) : null}
    </div>
  )
}
