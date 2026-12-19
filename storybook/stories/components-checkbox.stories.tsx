// checkbox::REQ-001, checkbox::REQ-003 and components::CON-002 on the Checkbox, in a consumer of the kit; the group's
// stories are in components-checkbox-group.stories.tsx. Pointer, keyboard, form submission and the look in each theme
// are checked in tests/checkbox.test.tsx.
import { Checkbox } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

export default { title: 'Components/Checkbox', component: Checkbox } satisfies Meta<typeof Checkbox>

type Story = StoryObj<typeof Checkbox>

export const Unticked: Story = {
  args: { label: 'I agree to the terms' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: 'I agree to the terms', checked: false })).toBeVisible()
  },
}

export const Ticked: Story = {
  args: { label: 'I agree to the terms', defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: 'I agree to the terms', checked: true })).toBeVisible()
  },
}

export const Indeterminate: Story = {
  args: { label: 'Select all files', indeterminate: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: 'Select all files' })).toHaveAttribute('aria-checked', 'mixed')
  },
}

export const Disabled: Story = {
  render: () => <div className="flex flex-col gap-3">
    <Checkbox label="Archive old messages" disabled />
    <Checkbox label="Keep a copy on the server" disabled defaultChecked />
  </div>,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('checkbox', { name: 'Archive old messages', checked: false })).toHaveAttribute('aria-disabled', 'true')
    await expect(canvas.getByRole('checkbox', { name: 'Keep a copy on the server', checked: true })).toHaveAttribute('aria-disabled', 'true')
  },
}

export const LongLabel = {
  args: { label: 'Include /var/lib/backups/projects/2026/quarterly-reports-final in the export', className: 'w-40' },
} satisfies Story
