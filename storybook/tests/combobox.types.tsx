// combobox::REQ-001/AC-01, combobox::REQ-001/AC-02, combobox::REQ-001/AC-06, combobox::REQ-001/AC-08,
// combobox::REQ-001/AC-09 and components::CON-001, type-checked by `pnpm typecheck`, never run: each use marked
// `@ts-expect-error` breaks one rule and fails the type check, and the first uses keep every rule while passing the props
// an app needs.
import { Combobox, type ComboboxProps } from '@aloong-planet/ui'

type Country = 'fi' | 'is' | 'nz'
declare const country: Country | null
declare const setCountry: (value: Country | null) => void
declare const notified: Country[]
declare const setNotified: (value: Country[]) => void

const options = [
  { value: 'fi', label: 'Finland' },
  { value: 'is', label: 'Iceland' },
  { value: 'nz', label: 'New Zealand' },
] as const satisfies readonly { value: Country; label: string }[]
const field = { label: 'Country', emptyText: 'No country matches.', options } satisfies ComboboxProps<Country>
const remove = (label: string) => `Remove ${label}`

export const examples = <>
  <Combobox {...field} />
  <Combobox {...field} value={country} onValueChange={(value: Country | null) => setCountry(value)} />
  <Combobox {...field} value={null} />
  <Combobox {...field} defaultValue="nz" name="country" placeholder="Search countries" error="Choose a country" disabled className="w-60" />
  <Combobox label="Country" emptyText="None." groups={[{ heading: 'Europe', options: [options[0], options[1]] }, [options[2]]]} />
  <Combobox {...field} multiple removeLabel={remove} value={notified} onValueChange={(value: Country[]) => setNotified(value)} />
  <Combobox {...field} multiple removeLabel={remove} defaultValue={['fi', 'nz']} name="notify" />
  {/* @ts-expect-error A combobox needs its label. */}
  <Combobox emptyText="None." options={options} />
  {/* @ts-expect-error The label is plain text. */}
  <Combobox {...field} label={<strong>Country</strong>} />
  {/* @ts-expect-error The label names the field; aria-label would replace it. */}
  <Combobox {...field} aria-label="Country" />
  {/* @ts-expect-error The label names the field; aria-labelledby would replace it. */}
  <Combobox {...field} aria-labelledby="country-heading" />
  {/* @ts-expect-error The text shown when nothing matches is the app's. */}
  <Combobox label="Country" options={options} />
  {/* @ts-expect-error The items are options or groups, not both. */}
  <Combobox {...field} groups={[options]} />
  {/* @ts-expect-error A group's heading is plain text. */}
  <Combobox label="Country" emptyText="None." groups={[{ heading: <strong>Europe</strong>, options }]} />
  {/* @ts-expect-error An item's label is plain text. */}
  <Combobox label="Country" emptyText="None." options={[{ value: 'fi', label: <strong>Finland</strong> }]} />
  {/* @ts-expect-error Only one owner can hold the value. */}
  <Combobox {...field} value="fi" defaultValue="fi" />
  {/* @ts-expect-error The value is one of the items' values. */}
  <Combobox {...field} defaultValue="se" />
  {/* @ts-expect-error One item is chosen at a time unless the combobox is multiple. */}
  <Combobox {...field} defaultValue={['fi']} />
  {/* @ts-expect-error A combobox with several items holds an array. */}
  <Combobox {...field} multiple removeLabel={remove} defaultValue="fi" />
  {/* @ts-expect-error The chips' remove buttons are named by the app. */}
  <Combobox {...field} multiple defaultValue={['fi']} />
  {/* @ts-expect-error Only a combobox with several items has chips to remove. */}
  <Combobox {...field} removeLabel={remove} />
  {/* @ts-expect-error A multiple combobox reports an array. */}
  <Combobox {...field} multiple removeLabel={remove} onValueChange={(value: Country | null) => setCountry(value)} />
</>
