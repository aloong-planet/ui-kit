import { Breadcrumb } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'

export default { title: 'Components/Breadcrumb', component: Breadcrumb } satisfies Meta<typeof Breadcrumb>

type Story = StoryObj<typeof Breadcrumb>

export const Default = {
  args: {
    'aria-label': 'Page hierarchy',
    ancestors: [{ href: '#workspace', label: 'Workspace' }, { href: '#projects', label: 'Projects' }],
    current: 'Spring release',
  },
} satisfies Story

export const CurrentPageOnly: Story = {
  args: { ...Default.args, ancestors: [], current: 'Workspace' },
}
