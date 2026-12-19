// native-select::REQ-001/AC-01 to native-select::REQ-001/AC-03, type-checked by `pnpm typecheck`, never run: each use
// marked `@ts-expect-error` breaks one rule and fails the type check, and the first uses keep every rule while passing
// the props an app needs.
import { NativeSelect, type NativeSelectProps } from '@aloong-planet/ui'

type Country = 'ie' | 'is' | 'nz'
declare const country: Country
declare const setCountry: (value: Country) => void

const options = [
  { value: 'ie', label: 'Ireland' },
  { value: 'is', label: 'Iceland', disabled: true },
  { value: 'nz', label: 'New Zealand' },
] as const satisfies readonly { value: Country; label: string; disabled?: boolean }[]
const groups = [
  { heading: 'Europe', options: [{ value: 'ie', label: 'Ireland' }, { value: 'is', label: 'Iceland' }] },
  { heading: 'Asia-Pacific', options: [{ value: 'nz', label: 'New Zealand' }] },
] as const

export const examples = <>
  <NativeSelect label="Country" options={options} defaultValue="ie" />
  <NativeSelect
    label="Country"
    groups={groups}
    value={country}
    onValueChange={(value: Country) => setCountry(value)}
    name="country"
    error="We do not ship there yet."
    disabled
    className="w-60"
  />
  {/* @ts-expect-error A field needs its label. */}
  <NativeSelect options={options} defaultValue="ie" />
  {/* @ts-expect-error The label is text from the app's dictionary, not an element. */}
  <NativeSelect label={<b>Country</b>} options={options} defaultValue="ie" />
  {/* @ts-expect-error The label names the field; it takes no aria-label. */}
  <NativeSelect label="Country" aria-label="Country" options={options} defaultValue="ie" />
  {/* @ts-expect-error The label names the field; it takes no aria-labelledby. */}
  <NativeSelect label="Country" aria-labelledby="heading" options={options} defaultValue="ie" />
  {/* @ts-expect-error The message describes the field; it takes no aria-describedby. */}
  <NativeSelect label="Country" aria-describedby="hint" options={options} defaultValue="ie" />
  {/* @ts-expect-error The field takes its options as a list or as groups, not both. */}
  <NativeSelect label="Country" options={options} groups={groups} defaultValue="ie" />
  {/* @ts-expect-error The field needs options. */}
  <NativeSelect label="Country" defaultValue="ie" />
  {/* @ts-expect-error A group needs a heading. */}
  <NativeSelect label="Country" groups={[{ options }]} defaultValue="ie" />
  {/* @ts-expect-error The field always has a selected value. */}
  <NativeSelect label="Country" options={options} />
  {/* @ts-expect-error The value is the app's or the field's, not both. */}
  <NativeSelect label="Country" options={options} value="ie" defaultValue="ie" />
  {/* @ts-expect-error The value is one of the options'. */}
  <NativeSelect label="Country" options={options} defaultValue="fr" />
  {/* @ts-expect-error A change reports one of the options' values. */}
  <NativeSelect label="Country" options={options} defaultValue="ie" onValueChange={(value: number) => value} />
</>

export const props: NativeSelectProps<Country> = { label: 'Country', options, defaultValue: 'nz' }
