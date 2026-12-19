// switch::REQ-001 and switch::REQ-002, and components::CON-002 on the Switch, in a consumer of the kit. Pointer, keyboard,
// form submission and the look in each theme are checked in tests/switch.test.tsx.
import { Switch } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

export default { title: 'Components/Switch', component: Switch } satisfies Meta<typeof Switch>

type Story = StoryObj<typeof Switch>

export const Off: Story = {
  args: { label: 'Email notifications' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', { name: 'Email notifications', checked: false })).toBeVisible()
  },
}

export const On: Story = {
  args: { label: 'Email notifications', defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', { name: 'Email notifications', checked: true })).toBeVisible()
  },
}

export const Settings: Story = {
  render: () => <div className="flex flex-col gap-3">
    <Switch label="Email notifications" defaultChecked />
    <Switch label="Weekly summary" />
    <Switch label="Show previews" defaultChecked />
  </div>,
}

export const Disabled: Story = {
  render: () => <div className="flex flex-col gap-3">
    <Switch label="Sync over mobile data" disabled />
    <Switch label="Back up automatically" disabled defaultChecked />
  </div>,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('switch', { name: 'Sync over mobile data', checked: false })).toHaveAttribute('aria-disabled', 'true')
    await expect(canvas.getByRole('switch', { name: 'Back up automatically', checked: true })).toHaveAttribute('aria-disabled', 'true')
  },
}

export const LongLabel = {
  args: { label: 'Notify me when someone mentions me in a comment on any shared document', className: 'w-40' },
} satisfies Story
