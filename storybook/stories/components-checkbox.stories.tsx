// checkbox::REQ-001 to checkbox::REQ-003, and components::CON-002 on the Checkbox and the CheckboxGroup, in a consumer of
// the kit. Pointer, keyboard, form submission and the look in each theme are checked in tests/checkbox.test.tsx.
import { Checkbox, CheckboxGroup } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

export default { title: 'Components/Checkbox', component: Checkbox } satisfies Meta<typeof Checkbox>

type Story = StoryObj<typeof Checkbox>

const topics = [
  { value: 'releases', label: 'Product releases' },
  { value: 'tips', label: 'Tips and tutorials' },
  { value: 'events', label: 'Events near me' },
]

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

export const Group: Story = {
  render: () => <CheckboxGroup label="Email me about" options={topics} defaultValue={['tips']} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Email me about' })).toBeVisible()
    await expect(canvas.getByRole('checkbox', { name: 'Tips and tutorials', checked: true })).toBeVisible()
  },
}

export const GroupWithError: Story = {
  render: () => <CheckboxGroup label="Email me about" options={topics} defaultValue={['tips']} error="Choose at most one topic for now" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Email me about' })).toHaveAccessibleDescription('Choose at most one topic for now')
  },
}

export const GroupWithDisabledOption: Story = {
  render: () => <CheckboxGroup
    label="Email me about"
    options={[...topics.slice(0, 2), { ...topics[2], disabled: true }]}
    defaultValue={['releases']}
  />,
}

export const GroupDisabled: Story = {
  render: () => <CheckboxGroup label="Email me about" options={topics} defaultValue={['releases']} error="Sign in to change your choices" disabled />,
}

export const GroupLongText = {
  render: () => <CheckboxGroup
    className="w-40"
    label="Folders to include in the nightly backup"
    options={[
      { value: 'reports', label: '/var/lib/backups/projects/2026/quarterly-reports-final' },
      { value: 'photos', label: 'Photos' },
    ]}
    error="The folder /var/lib/backups/projects/2026/quarterly-reports-final is not reachable"
  />,
} satisfies Story
