// Paging in the Table (table::REQ-009, table::REQ-010) under a real pointer and keyboard. The user stories hold 45 users
// named User 01 to User 45, every third one an Admin from User 01 and an Editor from User 02, with (index × 7) mod 23
// logins, index counted from 0. The pagination control's own behaviour is in tests/pagination.test.tsx.
import { Table, type TableColumn, type TableQuery } from '@aloong-planet/ui'
import { StrictMode } from 'react'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-table.stories'
import { mount, rerender, unmount } from './support/mount'

const { PagedRows } = composeStories(stories, preview)

afterEach(unmount)

const names = (canvas: HTMLElement) => [...canvas.querySelectorAll('tbody tr')].map(row => row.querySelector('td')?.textContent)
const range = (canvas: HTMLElement) => within(canvas).getByText(/ of \d+ users$/).textContent
const page = (canvas: HTMLElement, number: number) => userEvent.click(within(canvas).getByRole('button', { name: `Page ${number}` }))
async function choose(canvas: HTMLElement, label: string, option: string) {
  await userEvent.click(within(canvas).getByRole('combobox', { name: label }))
  await userEvent.click(await within(document.body).findByRole('option', { name: option }))
}
const user = (n: number) => `User ${String(n).padStart(2, '0')}`

// table::REQ-009/AC-01: search, filters and sort run over every record before paging
test('pages the matching records in their order, with the matching count as the total', async () => {
  const canvas = mount(<PagedRows />)
  expect(names(canvas)).toEqual(Array.from({ length: 20 }, (_, index) => user(index + 1)))
  expect(range(canvas)).toBe('1–20 of 45 users')
  await page(canvas, 3)
  expect(names(canvas)).toEqual([41, 42, 43, 44, 45].map(user))
  await userEvent.click(within(canvas).getByRole('button', { name: 'Name' }))
  await userEvent.click(within(canvas).getByRole('button', { name: 'Name' }))
  expect(names(canvas)[0]).toBe(user(45))
  await page(canvas, 3)
  expect(names(canvas).at(-1)).toBe(user(1))
  await choose(canvas, 'Filter by role', 'Admin')
  expect(range(canvas)).toBe('1–15 of 15 users')
  expect(names(canvas)).toEqual([43, 40, 37, 34, 31, 28, 25, 22, 19, 16, 13, 10, 7, 4, 1].map(user))
  expect(within(canvas).queryByRole('navigation', { name: 'Pages of users' })).toBeNull()
})

// table::REQ-009/AC-02: from page 2 of pages of 10, each change shows page 1 although page 2 would still exist
test.each([
  ['the search text', (canvas: HTMLElement) => userEvent.fill(within(canvas).getByRole('searchbox', { name: 'Search users' }), 'user')],
  ['a column filter', (canvas: HTMLElement) => choose(canvas, 'Filter by role', 'Editor')],
  ['the sort', (canvas: HTMLElement) => userEvent.click(within(canvas).getByRole('button', { name: 'Logins' }))],
  ['the page size', (canvas: HTMLElement) => choose(canvas, 'Users per page', '20 per page')],
])('shows page 1 after a change of %s', async (_, change) => {
  const canvas = mount(<PagedRows />)
  await choose(canvas, 'Users per page', '10 per page')
  await page(canvas, 2)
  expect(range(canvas)).toMatch(/^11–20 of/)
  await change(canvas)
  expect(range(canvas)).toMatch(/^1–/)
  expect(within(canvas).getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')
})

const columns: TableColumn<{ name: string }>[] = [{ id: 'name', header: 'Name', value: row => row.name }]
const paging = { 'aria-label': 'Pages of users', previousLabel: 'Previous', nextLabel: 'Next', pageLabel: (n: number) => `Page ${n}`,
  rangeLabel: ({ from, to, total }: { from: number; to: number; total: number }) => `${from}–${to} of ${total} users` }

const rows = (count: number) => Array.from({ length: count }, (_, index) => ({ name: user(index + 1) }))

// table::REQ-009/AC-01 when the caller turns paging on after the table has shown its records
test("starts at the caller's page size when paging is turned on after the first render", () => {
  const view = (paged: boolean) => <Table aria-label="Users" rows={rows(45)} columns={columns} rowKey={row => row.name}
    emptyMessage="None" pagination={paged ? { ...paging, pageSize: 20 } : undefined} />
  const canvas = mount(view(false))
  expect(names(canvas)).toHaveLength(45)
  rerender(view(true))
  expect(range(canvas)).toBe('1–20 of 45 users')
  expect(names(canvas)).toEqual(Array.from({ length: 20 }, (_, index) => user(index + 1)))
})

// table::REQ-009/AC-03
test('shows the last page when the records shrink past the current page, and otherwise keeps it', async () => {
  const view = (count: number) => <Table aria-label="Users" rows={rows(count)} columns={columns} rowKey={row => row.name}
    emptyMessage="None" pagination={{ ...paging, pageSize: 20 }} />
  const canvas = mount(view(45))
  await page(canvas, 3)
  rerender(view(30))
  expect(range(canvas)).toBe('21–30 of 30 users')
  rerender(view(45))
  expect(range(canvas)).toBe('21–40 of 45 users')
  rerender(view(44))
  expect(range(canvas)).toBe('21–40 of 44 users')
})

// table::REQ-009/AC-04, with the sums worked out by hand from the logins rule
test('gives the summary the current page and every matching record', async () => {
  const canvas = mount(<PagedRows />)
  const summary = () => within(canvas).getByRole('table').querySelector('tfoot')!.textContent
  expect(summary()).toContain('226 on this page, 490 in all')
  await choose(canvas, 'Filter by role', 'Admin')
  // Admins have indexes 0, 3, …, 42: logins 0, 21, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1, 22, 20, 18, sum 181
  expect(summary()).toContain('181 on this page, 181 in all')
})

type Person = { name: string; role: string }
const people: Person[] = [{ name: 'Ann', role: 'Editor' }, { name: 'Bo', role: 'Editor' }, { name: 'Cy', role: 'Editor' }]
const personColumns: TableColumn<Person>[] = [
  { id: 'name', header: 'Name', sortable: true, value: row => row.name },
  { id: 'role', header: 'Role', value: row => row.role,
    filter: { label: 'Filter by role', allLabel: 'All roles', options: ['Admin', 'Editor'].map(value => ({ value, label: value })) } },
]
const state: TableQuery = { search: 'An', filters: { role: 'Editor' }, sort: { column: 'name', direction: 'descending' }, page: 3, pageSize: 20 }
function remoteTable(onChange: (next: TableQuery) => void, given: Partial<TableQuery> = {}, total = 100,
  summary?: (rows: readonly Person[], matching?: readonly Person[]) => Record<string, string>) {
  return <Table aria-label="People" rows={people} columns={personColumns} rowKey={row => row.name} emptyMessage="None"
    search={{ label: 'Search people', placeholder: 'Search' }} summary={summary}
    pagination={{ ...paging, pageSizes: { label: 'People per page', options: [20, 50], optionLabel: size => `${size} per page` } }}
    remote={{ state: { ...state, ...given }, total, onChange }} />
}

// table::REQ-010/AC-01, table::REQ-010/AC-02, table::REQ-010/AC-03, table::REQ-010/AC-04
test('shows the supplied page as it is and reports the whole new state on each change', async () => {
  const onChange = vi.fn()
  const canvas = mount(remoteTable(onChange))
  const screen = within(canvas)
  expect(names(canvas)).toEqual(['Ann', 'Bo', 'Cy'])
  expect(screen.getByRole('searchbox', { name: 'Search people' })).toHaveValue('An')
  expect(screen.getByRole('button', { name: 'Name' }).closest('th')).toHaveAttribute('aria-sort', 'descending')
  expect(screen.getByRole('combobox', { name: 'Filter by role' })).toHaveAccessibleDescription('Editor')
  expect(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page')
  expect(range(canvas)).toBe('41–60 of 100 users')
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search people' }), 'n')
  await choose(canvas, 'Filter by role', 'Admin')
  await choose(canvas, 'Filter by role', 'All roles')
  await userEvent.click(screen.getByRole('button', { name: 'Name' }))
  await page(canvas, 4)
  await choose(canvas, 'People per page', '50 per page')
  expect(onChange.mock.calls).toEqual([
    [{ ...state, search: 'Ann', page: 1 }],
    [{ ...state, filters: { role: 'Admin' }, page: 1 }],
    [{ ...state, filters: {}, page: 1 }],
    [{ ...state, sort: null, page: 1 }],
    [{ ...state, page: 4 }],
    [{ ...state, pageSize: 50, page: 1 }],
  ])
  expect(screen.getByRole('searchbox', { name: 'Search people' })).toHaveValue('An')
})

// table::REQ-010/AC-02 from page 1, where the control's page 1 is no move: the chosen size goes out once, and a later
// page goes out with the caller's size
test('reports a page size chosen on page 1, and the next page with the size the caller holds', async () => {
  const onChange = vi.fn()
  const canvas = mount(remoteTable(onChange, { page: 1 }))
  await choose(canvas, 'People per page', '50 per page')
  await page(canvas, 2)
  expect(onChange.mock.calls).toEqual([[{ ...state, pageSize: 50, page: 1 }], [{ ...state, page: 2 }]])
})

// table::REQ-010/AC-03: the sort cycle starts ascending on another column
test('reports an ascending sort when the caller has none', async () => {
  const onChange = vi.fn()
  const canvas = mount(remoteTable(onChange, { sort: null }))
  await userEvent.click(within(canvas).getByRole('button', { name: 'Name' }))
  expect(onChange.mock.calls).toEqual([[{ ...state, sort: { column: 'name', direction: 'ascending' }, page: 1 }]])
})

// table::REQ-010/AC-05
test('gives the summary only the supplied records', () => {
  const summary = vi.fn((rows: readonly Person[]) => ({ name: `${rows.length} shown` }))
  const canvas = mount(remoteTable(vi.fn(), {}, 100, summary))
  expect(summary).toHaveBeenLastCalledWith(people, undefined)
  expect(within(canvas).getByText('3 shown')).toBeVisible()
})

// table Failure modes and boundaries under table::REQ-010, in Strict Mode, which runs each effect twice on mounting, as
// apps do in development
test('reports the last page for a page past the total and shows an unknown filter value as all values', () => {
  const onChange = vi.fn()
  const canvas = mount(<StrictMode>{remoteTable(onChange, { page: 9, filters: { role: 'Owner' } }, 45)}</StrictMode>)
  expect(onChange.mock.calls).toEqual([[{ ...state, filters: { role: 'Owner' }, page: 3 }]])
  expect(within(canvas).getByRole('combobox', { name: 'Filter by role' })).toHaveAccessibleDescription('All roles')
})
