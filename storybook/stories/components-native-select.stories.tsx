// native-select::REQ-001, native-select::REQ-002 and components::CON-002 on the NativeSelect, in a consumer of the kit.
// Choosing, typing, the message's region and the look in every theme are checked in tests/native-select.test.tsx. The
// list the field opens is the system's own and shows in no story.
import { NativeSelect } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent } from 'storybook/test'

export const countries = [
  {
    heading: 'Europe',
    options: [
      { value: 'fi', label: 'Finland' },
      { value: 'is', label: 'Iceland' },
      { value: 'ie', label: 'Ireland' },
      { value: 'nl', label: 'Netherlands' },
    ],
  },
  {
    heading: 'Asia-Pacific',
    options: [
      { value: 'nz', label: 'New Zealand' },
      { value: 'th', label: 'Thailand' },
    ],
  },
  {
    heading: 'Americas',
    options: [{ value: 'vc', label: 'Saint Vincent and the Grenadines' }],
  },
] as const

const meta = {
  title: 'Components/Native select',
  component: NativeSelect,
  args: { label: 'Country', groups: countries, defaultValue: 'ie', className: 'w-60' },
  // The countries are the stories' data, which the tests take as well, not a story
  excludeStories: ['countries'],
} satisfies Meta<typeof NativeSelect>

export default meta

type Story = StoryObj<typeof meta>

export const AtRest: Story = {}

export const KeyboardFocus: Story = {
  play: async () => {
    await userEvent.tab()
  },
}

export const Invalid: Story = {
  args: { defaultValue: 'is', error: 'We do not ship to Iceland yet.' },
}

export const InvalidKeyboardFocus: Story = {
  args: { defaultValue: 'is', error: 'We do not ship to Iceland yet.' },
  play: async () => {
    await userEvent.tab()
  },
}

export const Disabled: Story = {
  args: { disabled: true },
}

export const LongLabel: Story = {
  args: { defaultValue: 'vc', className: 'w-50' },
}

// The native-select boundary "A value none of the options holds" (components::REQ-016/AC-02): the field shows no option's
// label, beside a field with a selected option. The groups are typed only as `string`, as options built from data
// fetched at run time are, which lets such a value through the type check.
export const ValueNoneOfOptions: Story = {
  render: () => {
    const groups: readonly { heading: string; options: readonly { value: string; label: string }[] }[] = countries
    return (
      <div className="flex items-center gap-3">
        <NativeSelect className="w-60" label="Country" groups={groups} defaultValue="zz" />
        <NativeSelect className="w-60" label="Country, with a selected option" groups={groups} defaultValue="ie" />
      </div>
    )
  },
}
