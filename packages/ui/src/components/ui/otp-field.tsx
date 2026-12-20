import { OTPField as OtpFieldPrimitive } from "@base-ui/react/otp-field"
import { cn } from "cn"
import { Fragment, useEffect, useRef, useState } from "react"
import { useFormReset } from "../../hooks/use-form-reset"
import { groupsAddUp } from "../../lib/otp-groups"
import { Field, fieldSurfaceClass } from "./field"

// components::CON-001, otp-field::REQ-001/AC-01: the label names the field and its first slot, and `slotLabel` each
// other slot. JSX accepts any attribute whose name has a dash unless the props declare it, so the ARIA props the kit
// sets are declared as never.
export type OtpFieldProps = {
  label: string
  "aria-label"?: never
  "aria-labelledby"?: never
  "aria-describedby"?: never
  "aria-invalid"?: never
  slotLabel: (position: number, length: number) => string
  length: number
  // otp-field::REQ-001/AC-02
  characters?: "digits" | "letters-and-digits"
  // otp-field::REQ-001/AC-05
  onValueChange?: (value: string) => void
  onComplete?: (value: string) => void
  // otp-field::REQ-001/AC-06
  autoComplete?: string
  // otp-field::REQ-001/AC-07
  groups?: readonly number[]
  // otp-field::REQ-001/AC-08
  name?: string
  // otp-field::REQ-001/AC-09
  error?: string
  // otp-field::REQ-001/AC-10
  disabled?: boolean
} & ({ value: string; defaultValue?: never } | { value?: never; defaultValue?: string })

// otp-field::REQ-001, otp-field::REQ-002, components::CON-003: shadcn/ui's `input-otp` in the Mira style on Base UI,
// built on Base UI's one-time code field (`OTPField`) in place of the `input-otp` package it wraps, with the text
// field's label and message (field.tsx). Mira's 28px slots joined into one bordered strip give way to slots standing
// 6px apart, each the text field's box (ground, border, focus and invalid state) with its character centred; its
// minus icon between groups to an 8 × 1px `--border-strong` line; its ring on the active slot to the text field's focus.
// Base UI renders each slot as an `<input>`: it filters what is typed or pasted by `validationType`, keeps the code
// without gaps, moves the focus, offers the first slot to autofill as a one-time code, and submits the code under
// `name` from a hidden input. Nothing is animated (components::REQ-001/AC-04).
const rowClass = "flex items-center gap-1.5"
// otp-field::REQ-002/AC-01, otp-field::REQ-002/AC-02, otp-field::REQ-002/AC-04: a focused slot selects its character,
// which shows as typed, with no selection ground, as the confirmed design draws it
const slotClass = cn("size-7 shrink-0 p-0 text-center selection:bg-transparent", fieldSurfaceClass)
// otp-field::REQ-001/AC-07, otp-field::REQ-002/AC-01: not announced
const separatorClass = "h-px w-2 shrink-0 bg-border-strong"

// otp-field, Failure modes and boundaries: one console error each time the field is given group sizes it cannot use
function useError(label: string, length: number, groups: readonly number[] | undefined) {
  const sizes = groups?.join()
  useEffect(() => {
    if (groups && !groupsAddUp(length, groups)) {
      console.error(
        `OtpField "${label}": the group sizes ${JSON.stringify(groups)} are not whole numbers above 0 adding up to the length ${length}, so the slots show as one group.`,
      )
    }
    // `sizes` stands for `groups`, which an app may pass as a new array on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, length, sizes])
}

// A production build logs nothing, as useValueNoneOfOptionsWarning's (hooks/use-value-none-of-options-warning.ts)
const useGroupsError: typeof useError = process.env.NODE_ENV !== "production" ? useError : () => undefined

function OtpField({
  label,
  slotLabel,
  length,
  characters = "digits",
  value,
  defaultValue,
  onValueChange,
  onComplete,
  autoComplete,
  groups,
  name,
  error,
  disabled = false,
}: OtpFieldProps) {
  useGroupsError(label, length, groups)
  // The code as the field holds it: the app's while it passes `value`, else its own, which a form reset takes back to
  // `defaultValue`, unreported (otp-field, Failure modes and boundaries, "A form reset")
  const [own, setOwn] = useState(defaultValue ?? "")
  const row = useRef<HTMLDivElement>(null)
  useFormReset(() => row.current?.closest("form"), value === undefined, () => { setOwn(defaultValue ?? "") })
  const sizes = groups && groupsAddUp(length, groups) ? groups : [length]
  const starts = sizes.map((_, group) => sizes.slice(0, group).reduce((sum, size) => sum + size, 0))
  return (
    <Field label={label} error={error}>
      {(control) => (
        <OtpFieldPrimitive.Root
          id={control.id}
          length={length}
          validationType={characters === "digits" ? "numeric" : "alphanumeric"}
          ref={row}
          value={value ?? own}
          onValueChange={(next) => {
            if (value === undefined) setOwn(next)
            onValueChange?.(next)
          }}
          onValueComplete={(next) => onComplete?.(next)}
          autoComplete={autoComplete}
          name={name}
          disabled={disabled}
          className={rowClass}
        >
          {sizes.map((size, group) => (
            <Fragment key={group}>
              {group > 0 ? <span aria-hidden className={separatorClass} /> : null}
              {Array.from({ length: size }, (_, offset) => {
                const index = (starts[group] ?? 0) + offset
                return (
                  <OtpFieldPrimitive.Input
                    key={index}
                    // otp-field::REQ-001/AC-01: the first slot is named by the label, through its `htmlFor`
                    aria-label={index === 0 ? undefined : slotLabel(index + 1, length)}
                    // otp-field::REQ-001/AC-09: every slot is invalid and described by the message
                    aria-invalid={control["aria-invalid"]}
                    aria-describedby={control["aria-describedby"]}
                    className={slotClass}
                  />
                )
              })}
            </Fragment>
          ))}
        </OtpFieldPrimitive.Root>
      )}
    </Field>
  )
}

export { OtpField }
