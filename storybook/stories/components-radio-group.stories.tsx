// radio-group::REQ-001, radio-group::REQ-002 and components::CON-002 on the RadioGroup, in a consumer of the kit.
// Pointer, keyboard, form submission and the look in each theme are checked in tests/radio-group.test.tsx.
import { RadioGroup } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

export default { title: 'Components/Radio group', component: RadioGroup } satisfies Meta<typeof RadioGroup>

type Story = StoryObj<typeof RadioGroup>

const plans = [
  { value: 'starter', label: 'Starter' },
  { value: 'team', label: 'Team' },
  { value: 'business', label: 'Business' },
]

export const Default: Story = {
  render: () => <RadioGroup label="Plan" options={plans} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radiogroup', { name: 'Plan' })).toBeVisible()
    await expect(canvas.queryByRole('radio', { checked: true })).toBeNull()
  },
}

export const Chosen: Story = {
  render: () => <RadioGroup label="Plan" options={plans} defaultValue="team" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: 'Team', checked: true })).toBeVisible()
  },
}

export const Horizontal: Story = {
  render: () => <RadioGroup label="Plan" options={plans} defaultValue="starter" orientation="horizontal" />,
}

export const WithError: Story = {
  render: () => <RadioGroup label="Plan" options={plans} defaultValue="business" error="Business needs a company address" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radiogroup', { name: 'Plan' })).toHaveAccessibleDescription('Business needs a company address')
  },
}

export const WithDisabledOption: Story = {
  render: () => <RadioGroup label="Plan" options={[...plans.slice(0, 2), { ...plans[2], disabled: true }]} defaultValue="starter" />,
}

export const Disabled: Story = {
  render: () => <RadioGroup label="Plan" options={plans} defaultValue="team" error="Plans can be changed by the owner only" disabled />,
}

export const LongText = {
  render: () => <RadioGroup
    className="w-40"
    label="Where should the nightly backup be stored"
    options={[
      { value: 'archive', label: '/var/lib/backups/projects/2026/quarterly-reports-final' },
      { value: 'cloud', label: 'Cloud' },
    ]}
    error="The folder /var/lib/backups/projects/2026/quarterly-reports-final is not reachable"
  />,
} satisfies Story
