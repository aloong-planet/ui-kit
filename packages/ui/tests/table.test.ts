import { expect, it } from 'vitest'
import { visibleRows, type TableColumn } from '../src/lib/table-rows'

const records = [
  { name: 'Birch', team: 'East', status: 'Open', count: 10 },
  { name: 'Alder', team: 'East', status: 'Closed', count: 2 },
  { name: 'Cedar', team: 'West', status: 'Open', count: 2 },
  { name: 'Eastern ash', team: 'West', status: 'Open', count: 3 },
]
const filter = (values: string[]) => ({ label: 'Filter', allLabel: 'All', options: values.map(value => ({ value, label: value })) })
const columns: TableColumn<(typeof records)[number]>[] = [
  { id: 'name', header: 'Name', value: row => row.name, sortable: true },
  { id: 'team', header: 'Team', value: row => row.team, filter: filter(['East', 'West']) },
  { id: 'status', header: 'Status', value: row => row.status, searchable: false, filter: filter(['Open', 'Closed']) },
  { id: 'count', header: 'Count', value: row => row.count, sortable: true },
]

it.each([
  ['eAsT', [['status', 'string:Open']], ['Birch', 'Eastern ash']],
  ['', [['status', 'string:Open'], ['team', 'string:West']], ['Cedar', 'Eastern ash']],
  ['closed', [], []],
] as const)('matches search %j and column constraints %j', (query, filters, expected) => {
  expect(visibleRows(records, columns, query, new Map(filters), null).map(row => row.name)).toEqual(expected)
})

it.each([
  ['count', 'ascending', ['Alder', 'Cedar', 'Eastern ash', 'Birch']],
  ['count', 'descending', ['Birch', 'Eastern ash', 'Alder', 'Cedar']],
  ['name', 'ascending', ['Alder', 'Birch', 'Cedar', 'Eastern ash']],
] as const)('orders %s %s without disturbing ties or input', (id, direction, expected) => {
  expect(visibleRows(records, columns, '', new Map(), { id, direction }).map(row => row.name)).toEqual(expected)
  expect(records.map(row => row.name)).toEqual(['Birch', 'Alder', 'Cedar', 'Eastern ash'])
})
