// checkbox::REQ-002, checkbox::REQ-003 and components::CON-002 on the CheckboxGroup, in a consumer of the kit. Pointer,
// keyboard, form submission and the look in each theme are checked in tests/checkbox.test.tsx.
import { CheckboxGroup } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

export default { title: 'Components/Checkbox group', component: CheckboxGroup } satisfies Meta<typeof CheckboxGroup>

type Story = StoryObj<typeof CheckboxGroup>

const topics = [
  { value: 'releases', label: 'Product releases' },
  { value: 'tips', label: 'Tips and tutorials' },
  { value: 'events', label: 'Events near me' },
]

export const Default: Story = {
  render: () => <CheckboxGroup label="Email me about" options={topics} defaultValue={['tips']} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Email me about' })).toBeVisible()
    await expect(canvas.getByRole('checkbox', { name: 'Tips and tutorials', checked: true })).toBeVisible()
  },
}

export const WithError: Story = {
  render: () => <CheckboxGroup label="Email me about" options={topics} defaultValue={['tips']} error="Choose at most one topic for now" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Email me about' })).toHaveAccessibleDescription('Choose at most one topic for now')
  },
}

export const WithDisabledOption: Story = {
  render: () => <CheckboxGroup
    label="Email me about"
    options={[...topics.slice(0, 2), { ...topics[2], disabled: true }]}
    defaultValue={['releases']}
  />,
}

export const Disabled: Story = {
  render: () => <CheckboxGroup label="Email me about" options={topics} defaultValue={['releases']} error="Sign in to change your choices" disabled />,
}

export const LongText = {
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
