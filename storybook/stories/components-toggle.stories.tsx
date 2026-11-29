import { Toggle } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'

export default { title: 'Components/Toggle', component: Toggle } satisfies Meta<typeof Toggle>

type Story = StoryObj<typeof Toggle>

export const Default: Story = { args: { children: 'Bold' } }

export const Independent: Story = {
  render: () => <div className="flex gap-2">
    <Toggle>Bold</Toggle>
    <Toggle defaultPressed>Italic</Toggle>
  </div>,
}

export const Disabled: Story = {
  render: () => <div className="flex gap-2">
    <Toggle disabled>Bold</Toggle>
    <Toggle disabled defaultPressed>Italic</Toggle>
  </div>,
}

export const Narrow = {
  args: { children: 'Highlight matching words in the document', className: 'w-28' },
} satisfies Story
