import { expect, it } from 'vitest'
import { visibleRows, type TableColumn } from '../src/lib/table-rows'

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
