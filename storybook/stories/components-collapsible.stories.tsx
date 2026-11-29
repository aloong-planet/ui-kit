import { Collapsible } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

export default { title: 'Components/Collapsible', component: Collapsible } satisfies Meta<typeof Collapsible>

type Story = StoryObj<typeof Collapsible>

export const Default = {
  args: { label: 'Build details', children: 'Compiled for the production environment.' },
} satisfies Story

export const Open = {
  args: { ...Default.args, defaultOpen: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Build details', expanded: true })).toBeEnabled()
    await expect(canvas.getByText(Default.args.children)).toBeVisible()
  },
} satisfies Story

export const Disabled: Story = {
  args: { ...Open.args, disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Build details', expanded: true })).toBeDisabled()
    await expect(canvas.getByText(Default.args.children)).toBeVisible()
  },
}

export const Narrow: Story = {
  args: {
    className: 'w-36',
    label: 'Build details for the production environment',
    defaultOpen: true,
    children: <p>release_20261129_production_9e98750273c48b0a2be2bb58588dd91b</p>,
  },
}
