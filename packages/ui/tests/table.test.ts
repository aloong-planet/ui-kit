import { expect, it } from 'vitest'
import { columnLayout, visibleRows, type TableColumn } from '../src/lib/table-rows'

const records = [
  { name: 'Birch', team: 'East', status: 'Open', count: 10 },
  { name: 'Alder', team: 'East', status: 'Open later', count: 2 },
  { name: 'Cedar', team: 'West', status: 'Open', count: 2 },
  { name: 'Eastern ash', team: 'West', status: 'Open', count: 3 },
]
const filter = (values: string[]) => ({ label: 'Filter', allLabel: 'All', options: values.map(value => ({ value, label: value })) })
const columns: TableColumn<(typeof records)[number]>[] = [
  { id: 'name', header: 'Name', value: row => row.name, sortable: true },
  { id: 'team', header: 'Team', value: row => row.team, filter: filter(['East', 'West']) },
  { id: 'status', header: 'Status', value: row => row.status, searchable: false, filter: filter(['Open', 'Open later']) },
  { id: 'count', header: 'Count', value: row => row.count, sortable: true },
]

it('lays out uneven groups in leaf order and ignores branches with no leaves', () => {
  const { leaves, tiers } = columnLayout([columns[0], { id: 'details', header: 'Details', children: [
    columns[1], { id: 'empty', header: 'Empty', children: [{ id: 'also-empty', header: '', children: [] }] },
    { id: 'work', header: 'Work', children: columns.slice(2) },
  ] }])
  expect(leaves.map(column => column.id)).toEqual(['name', 'team', 'status', 'count'])
  expect(tiers.map(tier => tier.map(({ column, colSpan, rowSpan }) => [column.id, colSpan, rowSpan]))).toEqual([
    [['name', 1, 3], ['details', 3, 1]], [['team', 1, 2], ['work', 2, 1]], [['status', 1, 1], ['count', 1, 1]],
  ])
})

it.each([
  ['eAsT', [['status', 'string:Open']], ['Birch', 'Eastern ash']],
  ['', [['status', 'string:Open'], ['team', 'string:West']], ['Cedar', 'Eastern ash']],
  ['open later', [], []],
] as const)('matches search %j and column constraints %j', (query, filters, expected) => {
  expect(visibleRows(records, columns, query, new Map(filters), null).map(row => row.name)).toEqual(expected)
})

it.each([
  ['ascending', ['small', 'large', 'text', 'missing A', 'missing B']],
  ['descending', ['text', 'large', 'small', 'missing A', 'missing B']],
] as const)('orders numbers and text %s while keeping missing values stable', (direction, expected) => {
  const values = [{ id: 'large', value: 10 }, { id: 'missing A', value: NaN }, { id: 'text', value: '2' },
    { id: 'small', value: 2 }, { id: 'missing B', value: NaN }]
  const sorted = visibleRows(values, [{ id: 'n', header: 'N', value: row => row.value, sortable: true }], '', new Map(), { id: 'n', direction })
  expect(sorted.map(row => row.id)).toEqual(expected)
})

it.each([
  ['count', 'ascending', ['Alder', 'Cedar', 'Eastern ash', 'Birch']],
  ['count', 'descending', ['Birch', 'Eastern ash', 'Alder', 'Cedar']],
  ['name', 'ascending', ['Alder', 'Birch', 'Cedar', 'Eastern ash']],
] as const)('orders %s %s without disturbing ties or input', (id, direction, expected) => {
  expect(visibleRows(records, columns, '', new Map(), { id, direction }).map(row => row.name)).toEqual(expected)
  expect(records.map(row => row.name)).toEqual(['Birch', 'Alder', 'Cedar', 'Eastern ash'])
})
