// radio-group::REQ-001/AC-01, radio-group::REQ-001/AC-02, radio-group::REQ-001/AC-03 and components::CON-001,
// type-checked by `pnpm typecheck`, never run: each use marked `@ts-expect-error` breaks one rule and fails the type
// check, and the first uses keep every rule while passing the props an app needs.
import { RadioGroup, type RadioGroupProps } from '@aloong-planet/ui'

declare const plan: 'starter' | 'team' | null
declare const setPlan: (value: 'starter' | 'team') => void

const group = {
  label: 'Plan',
  options: [{ value: 'starter', label: 'Starter' }, { value: 'team', label: 'Team', disabled: true }],
} satisfies RadioGroupProps<'starter' | 'team'>

export const examples = <>
  <RadioGroup {...group} />
  <RadioGroup {...group} value={plan} onValueChange={(value: 'starter' | 'team') => setPlan(value)} />
  <RadioGroup {...group} value={null} />
  <RadioGroup {...group} defaultValue="team" name="plan" error="Choose a plan" disabled orientation="horizontal" className="w-60" />
  {/* @ts-expect-error A group needs its label. */}
  <RadioGroup options={group.options} />
  {/* @ts-expect-error The group label is plain text. */}
  <RadioGroup {...group} label={<strong>Plan</strong>} />
  {/* @ts-expect-error The label names the group; aria-label would replace it. */}
  <RadioGroup {...group} aria-label="Plan" />
  {/* @ts-expect-error The label names the group; aria-labelledby would replace it. */}
  <RadioGroup {...group} aria-labelledby="plan-heading" />
  {/* @ts-expect-error Only one owner can hold the value. */}
  <RadioGroup {...group} value="team" defaultValue="team" />
  {/* @ts-expect-error The value is one of the options' values. */}
  <RadioGroup {...group} defaultValue="enterprise" />
  {/* @ts-expect-error An option needs its label. */}
  <RadioGroup label="Plan" options={[{ value: 'starter' }]} />
  {/* @ts-expect-error An option's label is plain text. */}
  <RadioGroup label="Plan" options={[{ value: 'starter', label: <strong>Starter</strong> }]} />
  {/* @ts-expect-error The orientation is vertical or horizontal. */}
  <RadioGroup {...group} orientation="grid" />
</>
