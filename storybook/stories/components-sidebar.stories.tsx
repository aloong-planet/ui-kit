import { Sidebar } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'

export default { title: 'Components/Sidebar', component: Sidebar } satisfies Meta<typeof Sidebar>

type Story = StoryObj<typeof Sidebar>

export const Default = {
  args: {
    'aria-label': 'Workspace navigation',
    className: 'w-52',
    currentHref: '#projects',
    groups: [
      { id: 'workspace', label: 'Workspace', items: [
        { href: '#overview', label: 'Overview' },
        { href: '#projects', label: 'Projects' },
        { href: '#activity', label: 'Activity' },
      ] },
      { id: 'settings', label: 'Settings', items: [
        { href: '#members', label: 'Members' },
        { href: '#billing', label: 'Billing' },
      ] },
    ],
  },
} satisfies Story

export const NoCurrentPage: Story = {
  args: { ...Default.args, currentHref: undefined },
}

export const WithoutHeadings: Story = {
  args: { ...Default.args, groups: [{ id: 'workspace', items: Default.args.groups[0].items }] },
}
