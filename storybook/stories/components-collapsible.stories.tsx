import { Collapsible } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'

export default { title: 'Components/Collapsible', component: Collapsible } satisfies Meta<typeof Collapsible>

type Story = StoryObj<typeof Collapsible>

export const Default = {
  args: { label: 'Build details', children: 'Compiled for the production environment.' },
} satisfies Story

export const Open = {
  args: { ...Default.args, defaultOpen: true },
} satisfies Story

export const Disabled: Story = {
  args: { ...Open.args, disabled: true },
}

export const Narrow: Story = {
  args: {
    className: 'w-36',
    label: 'Build details for the production environment',
    defaultOpen: true,
    children: <p>release_20261129_production_9e98750273c48b0a2be2bb58588dd91b</p>,
  },
}
