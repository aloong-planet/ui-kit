// combobox::REQ-001, combobox::REQ-002 and components::CON-002 on the Combobox, in a consumer of the kit. Typing,
// pointer and keyboard, form submission and the look in each theme are checked in tests/combobox.test.tsx.
import { Combobox } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

export default {
  title: 'Components/Combobox',
  component: Combobox,
  // The countries and the people are the stories' data, which the tests take as well, not stories
  excludeStories: ['countries', 'people'],
} satisfies Meta<typeof Combobox>

type Story = StoryObj<typeof Combobox>

export const countries = [
  {
    heading: 'Europe',
    options: [
      { value: 'fi', label: 'Finland' },
      { value: 'is', label: 'Iceland' },
      { value: 'ie', label: 'Ireland' },
      { value: 'nl', label: 'Netherlands' },
      { value: 'pl', label: 'Poland' },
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
    heading: 'Africa',
    options: [{ value: 're', label: 'Réunion' }],
  },
]

export const people = [
  { value: 'ana', label: 'Ana Silva' },
  { value: 'ben', label: 'Ben Okafor' },
  { value: 'dan', label: 'Dan Brooks' },
  { value: 'hannah', label: 'Hannah Lee' },
  { value: 'ivan', label: 'Ivan Petrov' },
  { value: 'joanna', label: 'Joanna Kowalska' },
]

const remove = (label: string) => `Remove ${label}`

export const Empty: Story = {
  render: () => <Combobox label="Country" placeholder="Search countries" emptyText="No country matches." groups={countries} className="w-72" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Country' })).toHaveAttribute('placeholder', 'Search countries')
  },
}

export const Open: Story = {
  render: () => <Combobox label="Country" emptyText="No country matches." groups={countries} defaultValue="ie" className="w-72" />,
  play: async ({ canvas }) => {
    const field = canvas.getByRole('combobox', { name: 'Country' })
    await userEvent.clear(field)
    await userEvent.type(field, 'lan')
    const option = await within(document.body).findByRole('option', { name: 'Iceland' })
    await waitFor(() => expect(option).toBeVisible())
  },
}

export const NothingMatches: Story = {
  render: () => <Combobox label="Country" emptyText="No country matches." groups={countries} className="w-72" />,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('combobox', { name: 'Country' }), 'zzq')
    await waitFor(() => expect(within(document.body).getByText('No country matches.')).toBeVisible())
  },
}

export const Chosen: Story = {
  render: () => <Combobox label="Country" emptyText="No country matches." groups={countries} defaultValue="ie" className="w-72" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Country' })).toHaveValue('Ireland')
  },
}

export const Invalid: Story = {
  render: () => <Combobox label="Country" emptyText="No country matches." groups={countries} defaultValue="is" error="We do not ship to Iceland yet." className="w-72" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Country' })).toHaveAccessibleDescription('We do not ship to Iceland yet.')
  },
}

export const Disabled: Story = {
  render: () => <Combobox label="Country" emptyText="No country matches." groups={countries} defaultValue="ie" disabled className="w-72" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Country' })).toBeDisabled()
  },
}

export const Several: Story = {
  render: () => <Combobox multiple label="Notify" emptyText="No one matches." removeLabel={remove} options={people} defaultValue={['ana', 'ben']} className="w-72" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Remove Ana Silva' })).toBeVisible()
  },
}

export const SeveralWrapping: Story = {
  render: () => <Combobox multiple label="Notify" emptyText="No one matches." removeLabel={remove} options={people} defaultValue={['ana', 'ben', 'hannah', 'ivan', 'joanna']} className="w-72" />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: /^Remove / })).toHaveLength(5)
  },
}

export const SeveralInvalid: Story = {
  render: () => <Combobox multiple label="Notify" emptyText="No one matches." removeLabel={remove} options={people} defaultValue={['ana', 'ben', 'hannah', 'ivan']} error="Notify three people at most." className="w-72" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Notify' })).toHaveAccessibleDescription('Notify three people at most.')
  },
}

export const SeveralDisabled: Story = {
  render: () => <Combobox multiple label="Notify" emptyText="No one matches." removeLabel={remove} options={people} defaultValue={['ana', 'ben']} disabled className="w-72" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Notify' })).toBeDisabled()
  },
}
