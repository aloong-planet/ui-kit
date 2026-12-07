import { Badge, Button, Table, type TableColumn } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

const meta = { title: 'Components/Table' } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

type Project = { id: string; name: string; owner: string; status: string; issues: number }
const projects: Project[] = [
  { id: 'atlas', name: 'Atlas', owner: 'River', status: 'Active', issues: 10 },
  { id: 'birch', name: 'Birch', owner: 'Atlas team', status: 'Planned', issues: 2 },
  { id: 'cedar', name: 'Cedar', owner: 'Atlas team', status: 'Active', issues: 2 },
  { id: 'delta', name: 'Delta', owner: 'Sam', status: 'Archived', issues: 0 },
  { id: 'maple', name: 'Maple', owner: 'Sol', status: 'Active', issues: 5 },
]
const columns: TableColumn<Project>[] = [
  { id: 'name', header: 'Project', sortable: true, value: row => row.name },
  { id: 'owner', header: 'Owner', value: row => row.owner },
  { id: 'status', header: 'Status', sortable: true, value: row => row.status,
    cell: row => <Badge variant={row.status === 'Active' ? 'success' : 'neutral'}>{row.status}</Badge>,
    filter: { label: 'Filter by status', allLabel: 'All statuses',
      options: ['Active', 'Planned', 'Archived'].map(value => ({ value, label: value })) } },
  { id: 'issues', header: 'Issues', sortable: true, value: row => row.issues },
]

function ProjectTable() {
  const [pinned, setPinned] = useState<string[]>([])
  const actions: TableColumn<Project> = { id: 'actions', header: 'Actions', cell: row => (
    <Button size="sm" aria-label={`Pin ${row.name}`} aria-pressed={pinned.includes(row.id)}
      onClick={() => setPinned(ids => ids.includes(row.id) ? ids.filter(id => id !== row.id) : [...ids, row.id])}>
      {pinned.includes(row.id) ? 'Pinned' : 'Pin'}
    </Button>
  ) }
  return <Table className="w-full max-w-3xl" aria-label="Projects" rows={projects} columns={[...columns, actions]}
    rowKey={row => row.id} rowLink={row => row.status === 'Archived' ? null : { href: `#${row.id}`, label: `Open ${row.name}` }}
    search={{ label: 'Search projects', placeholder: 'Search projects…' }} emptyMessage="No matching projects" />
}

export const Default: Story = { render: () => <ProjectTable /> }
export const Empty: Story = { render: () => (
  <Table aria-label="Projects" rows={[]} columns={columns} rowKey={row => row.id} emptyMessage="No projects yet" />
) }
