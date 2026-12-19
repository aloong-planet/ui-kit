// otp-field::REQ-001/AC-01, otp-field::REQ-001/AC-02, otp-field::REQ-001/AC-05 and components::CON-001, type-checked by
// `pnpm typecheck`, never run: each use marked `@ts-expect-error` breaks one rule and fails the type check, and the
// first uses keep every rule while passing the props an app needs.
import { OtpField, type OtpFieldProps } from '@aloong-planet/ui'

declare const code: string
declare const setCode: (value: string) => void
declare const verify: (value: string) => void

const field = { label: 'Verification code', slotLabel: (position: number, length: number) => `Digit ${position} of ${length}`, length: 6 } satisfies OtpFieldProps

export const examples = <>
  <OtpField {...field} />
  <OtpField
    {...field}
    value={code}
    onValueChange={(value: string) => setCode(value)}
    onComplete={(value: string) => verify(value)}
    characters="letters-and-digits"
    autoComplete="off"
    groups={[3, 3] as const}
    name="code"
    error={code ? undefined : 'Enter the code.'}
    disabled
  />
  <OtpField {...field} defaultValue="48" characters="digits" />
  {/* @ts-expect-error A field needs its label. */}
  <OtpField slotLabel={field.slotLabel} length={6} />
  {/* @ts-expect-error The label is plain text. */}
  <OtpField {...field} label={<strong>Code</strong>} />
  {/* @ts-expect-error Each slot after the first needs its name from the app. */}
  <OtpField label="Verification code" length={6} />
  {/* @ts-expect-error The slot names are text. */}
  <OtpField {...field} slotLabel={(position: number) => <span>{position}</span>} />
  {/* @ts-expect-error The field needs its number of slots. */}
  <OtpField label="Verification code" slotLabel={field.slotLabel} />
  {/* @ts-expect-error The visible label is the field's name. */}
  <OtpField {...field} aria-label="Code" />
  {/* @ts-expect-error The visible label is the field's name. */}
  <OtpField {...field} aria-labelledby="heading" />
  {/* @ts-expect-error The kit links the message as the description. */}
  <OtpField {...field} aria-describedby="hint" />
  {/* @ts-expect-error The message marks the field invalid. */}
  <OtpField {...field} aria-invalid />
  {/* @ts-expect-error A slot takes digits, or letters and digits. */}
  <OtpField {...field} characters="letters" />
  {/* @ts-expect-error The app's code, or an initial one, not both. */}
  <OtpField {...field} value={code} defaultValue="48" />
  {/* @ts-expect-error The code is a string. */}
  <OtpField {...field} value={481920} />
  {/* @ts-expect-error The code is reported as a string. */}
  <OtpField {...field} onValueChange={(value: number) => value} />
</>
