import { Badge, Button, Drawer, Table, type TableColumn, type TableColumnGroup, type TableProps } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

const meta = { title: 'Components/Table' } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

type Project = { id: string; name: string; owner: string; status: string; issues: number; description: string }
const projects: Project[] = [
  { id: 'atlas', name: 'Atlas', owner: 'River', status: 'Active', issues: 10, description: 'Build a searchable map of the trail network.' },
  { id: 'birch', name: 'Birch', owner: 'Atlas team', status: 'Planned', issues: 2, description: 'Plan the first offline edition of the trail guide.' },
  { id: 'cedar', name: 'Cedar', owner: 'Atlas team', status: 'Active', issues: 2, description: 'Survey trail crossings before the spring reopening.' },
  { id: 'delta', name: 'Delta', owner: 'Sam', status: 'Archived', issues: 0, description: 'Preserve the field notes from the river survey.' },
  { id: 'maple', name: 'Maple', owner: 'Sol', status: 'Active', issues: 5, description: 'Update signage along the northern trail.' },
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

const [project, owner, status, issues] = columns
const delivery: TableColumnGroup<Project> = {
  id: 'delivery', header: 'Delivery', children: [owner, {
    id: 'tracking', header: 'Tracking', children: [status, issues],
  }],
}
const releases = Array.from({ length: 8 }, (_, index) => projects.map(row => ({
  ...row, id: `${row.id}-r${index + 1}`, name: `${row.name} R${index + 1}`,
}))).flat()

function projectSummary(rows: readonly Project[]) {
  return { name: 'Total issues', issues: rows.reduce((sum, row) => sum + row.issues, 0) }
}

function ProjectTable({ density, bordered, report = false }: Pick<TableProps<Project>, 'density' | 'bordered'> & { report?: boolean }) {
  const [pinned, setPinned] = useState<string[]>([])
  const actions: TableColumn<Project> = { id: 'actions', header: 'Actions', cell: row => (
    <Button size="sm" aria-label={`Pin ${row.name}`} aria-pressed={pinned.includes(row.id)}
      onClick={() => setPinned(ids => ids.includes(row.id) ? ids.filter(id => id !== row.id) : [...ids, row.id])}>
      {pinned.includes(row.id) ? 'Pinned' : 'Pin'}
    </Button>
  ) }
  return <Table className="w-full max-w-3xl" aria-label={report ? 'Release report' : 'Projects'} rows={report ? releases : projects}
    columns={report ? [project, delivery, actions] : [...columns, actions]} density={density} bordered={bordered}
    scroll={report ? { x: 1200, y: 320 } : undefined} fixedColumns={report ? 'both' : undefined} summary={projectSummary}
    rowKey={row => row.id} rowLink={row => row.status === 'Archived' ? null : { href: `#${row.id}`, label: `Open ${row.name}` }}
    search={{ label: 'Search projects', placeholder: 'Search projects…' }} emptyMessage="No matching projects" />
}

export const Default: Story = { render: () => <ProjectTable /> }
export const Middle: Story = { render: () => <ProjectTable density="middle" /> }
export const Bordered: Story = { render: () => <ProjectTable density="middle" bordered /> }
export const Spacious: Story = { render: () => <ProjectTable density="spacious" /> }
export const ReleaseReport: Story = { render: () => <ProjectTable report bordered /> }
export const Empty: Story = { render: () => (
  <Table aria-label="Projects" rows={[]} columns={columns} rowKey={row => row.id} emptyMessage="No projects yet" />
) }

function ProjectsByName({ cellAction }: Pick<TableColumn<Project>, 'cellAction'>) {
  return <Table className="w-full max-w-3xl" aria-label="Projects" rows={projects}
    columns={[{ ...project, header: 'Name', cellAction }, owner, status, issues]}
    rowKey={row => row.id} emptyMessage="No projects" />
}

function ProjectDetails({ row }: { row: Project }) {
  return <div className="space-y-3 text-sm">
    <p>{row.description}</p>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      <dt>Owner</dt><dd>{row.owner}</dd>
      <dt>Status</dt><dd>{row.status}</dd>
      <dt>Open issues</dt><dd>{row.issues}</dd>
    </dl>
  </div>
}

export const CellLink: Story = { render: () => (
  <div className="w-full max-w-3xl space-y-3">
    <h2 className="text-lg font-semibold">Projects</h2>
    <ProjectsByName cellAction={row => ({ href: `#project-${row.id}`, label: `View ${row.name} details` })} />
    {projects.map(row => <section key={row.id} id={`project-${row.id}`} aria-labelledby={`title-${row.id}`}
      className="hidden space-y-2 rounded-lg border border-border bg-card p-4 text-card-foreground target:block">
      <h3 className="font-semibold" id={`title-${row.id}`}>{row.name} details</h3>
      <ProjectDetails row={row} />
    </section>)}
  </div>
) }

function ProjectDetailsDrawer() {
  const [selected, setSelected] = useState<Project | null>(null)
  return <div className="w-full max-w-3xl space-y-3">
    <h2 className="text-lg font-semibold">Projects</h2>
    <ProjectsByName cellAction={row => ({ onClick: () => setSelected(row), label: `View ${row.name} details` })} />
    <Drawer open={selected !== null} onOpenChange={open => { if (!open) setSelected(null) }}
      title={selected && `${selected.name} details`} closeLabel="Close details">
      {selected && <ProjectDetails row={selected} />}
    </Drawer>
  </div>
}

export const CellDetails: Story = { render: () => <ProjectDetailsDrawer /> }
