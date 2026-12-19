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
