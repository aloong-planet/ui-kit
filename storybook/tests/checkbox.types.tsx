// checkbox::REQ-001/AC-01, checkbox::REQ-001/AC-02, checkbox::REQ-002/AC-01, checkbox::REQ-002/AC-03 and
// components::CON-001, type-checked by `pnpm typecheck`, never run: each use marked `@ts-expect-error` breaks one rule
// and fails the type check, and the first uses keep every rule while passing the props an app needs.
import { Checkbox, CheckboxGroup, type CheckboxGroupProps, type CheckboxProps } from '@aloong-planet/ui'

declare const agreed: boolean
declare const setAgreed: (checked: boolean) => void
declare const topics: readonly ('news' | 'offers')[]
declare const setTopics: (value: ('news' | 'offers')[]) => void

const box = { label: 'I agree to the terms' } satisfies CheckboxProps
const group = {
  label: 'Email me about',
  options: [{ value: 'news', label: 'News' }, { value: 'offers', label: 'Offers', disabled: true }],
} satisfies CheckboxGroupProps<'news' | 'offers'>

export const examples = <>
  <Checkbox {...box} />
  <Checkbox {...box} checked={agreed} indeterminate onCheckedChange={(checked: boolean) => setAgreed(checked)} />
  <Checkbox {...box} defaultChecked name="terms" value="yes" disabled className="w-40" />
  <CheckboxGroup {...group} />
  <CheckboxGroup {...group} value={topics} onValueChange={(value) => setTopics(value)} />
  <CheckboxGroup {...group} defaultValue={['news']} name="topics" error="Choose a topic" disabled className="w-60" />
  {/* @ts-expect-error A checkbox needs its label. */}
  <Checkbox />
  {/* @ts-expect-error The label is plain text. */}
  <Checkbox label={<strong>Terms</strong>} />
  {/* @ts-expect-error The label names the box; aria-label would replace it. */}
  <Checkbox {...box} aria-label="Terms" />
  {/* @ts-expect-error The label names the box; aria-labelledby would replace it. */}
  <Checkbox {...box} aria-labelledby="terms-heading" />
  {/* @ts-expect-error Only one owner can hold the state. */}
  <Checkbox {...box} checked={false} defaultChecked />
  {/* @ts-expect-error A group needs its label. */}
  <CheckboxGroup options={group.options} />
  {/* @ts-expect-error The group label is plain text. */}
  <CheckboxGroup {...group} label={<strong>Email me about</strong>} />
  {/* @ts-expect-error The label names the group; aria-label would replace it. */}
  <CheckboxGroup {...group} aria-label="Topics" />
  {/* @ts-expect-error The label names the group; aria-labelledby would replace it. */}
  <CheckboxGroup {...group} aria-labelledby="topics-heading" />
  {/* @ts-expect-error Only one owner can hold the value. */}
  <CheckboxGroup {...group} value={['news']} defaultValue={['news']} />
  {/* @ts-expect-error An option needs its label. */}
  <CheckboxGroup label="Topics" options={[{ value: 'news' }]} />
  {/* @ts-expect-error An option's label is plain text. */}
  <CheckboxGroup label="Topics" options={[{ value: 'news', label: <strong>News</strong> }]} />
  {/* @ts-expect-error A group's boxes take their state from the group's value, so an option has no indeterminate. */}
  <CheckboxGroup label="Topics" options={[{ value: 'news', label: 'News', indeterminate: true }]} />
</>
