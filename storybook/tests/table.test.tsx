import { Table } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { commands, userEvent } from 'vitest/browser'

declare module 'vitest/browser' {
  interface BrowserCommands {
    openLinkInNewTab(label: string): Promise<string>
  }
}
import preview from '../.storybook/preview'
import { computed } from '../stories/support/computed'
import * as stories from '../stories/components-table.stories'
import { mount, unmount } from './support/mount'

const { Default, Empty } = composeStories(stories, preview)
const originalUrl = window.location.href
afterEach(() => {
  unmount()
  window.history.replaceState(null, '', originalUrl)
})

function expectInactiveFunnel(trigger: HTMLElement) {
  const icon = trigger.querySelector('svg')!
  expect(icon).toBeVisible()
  expect(getComputedStyle(icon).fill).toBe('none')
  expect(getComputedStyle(icon).stroke).toBe(computed('color', 'var(--muted-foreground)'))
}

function projectNames(canvas: HTMLElement) {
  return [...canvas.querySelectorAll('tbody tr')].map(row => row.querySelector('td')?.textContent)
}

it('places independent sort and filter controls on one header line and describes the selected filter', async () => {
  const canvas = mount(<Default />)
  const screen = within(canvas)
  const sort = screen.getByRole('button', { name: 'Status' })
  const filter = screen.getByRole('combobox', { name: 'Filter by status' })
  const sortBox = sort.getBoundingClientRect()
  const filterBox = filter.getBoundingClientRect()
  expect(Math.abs(sortBox.top + sortBox.height / 2 - filterBox.top - filterBox.height / 2)).toBeLessThan(1)
  expect(sortBox.right).toBeLessThanOrEqual(filterBox.left)
  const carets = sort.querySelectorAll('svg')
  expect(carets).toHaveLength(2)
  const [up, down] = carets
  expect(up).toBeVisible()
  expect(down).toBeVisible()
  expect(getComputedStyle(up).rotate).toBe('none')
  expect(getComputedStyle(down).rotate).toBe('180deg')
  expect(Math.abs(up.getBoundingClientRect().right - sortBox.right)).toBeLessThan(1)
  expect(up.getBoundingClientRect().bottom).toBeLessThanOrEqual(down.getBoundingClientRect().top)
  const active = computed('color', 'var(--primary-strong)')
  const neutral = computed('color', 'var(--faint-foreground)')
  expect([getComputedStyle(up).fill, getComputedStyle(down).fill]).toEqual([neutral, neutral])
  expect(filter).toHaveAccessibleDescription('All statuses')
  expect(filter).toHaveAttribute('title', 'All statuses')
  expectInactiveFunnel(filter)
  await userEvent.click(sort)
  await userEvent.tab()
  expect(filter).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(await within(document.body).findByRole('option', { name: 'Active' })).toBeVisible()
  const popup = within(document.body).getByRole('listbox').parentElement!
  await expect.poll(() => Math.abs(popup.getBoundingClientRect().right - filter.getBoundingClientRect().right)).toBeLessThan(1)
  expect([getComputedStyle(up).fill, getComputedStyle(down).fill]).toEqual([active, neutral])
  await userEvent.keyboard('{Escape}')
  expect(filter).toHaveFocus()
  expect(sort.closest('th')).toHaveAttribute('aria-sort', 'ascending')
  await userEvent.click(filter)
  await userEvent.click(await within(document.body).findByRole('option', { name: 'Active' }))
  expect(filter).toHaveAccessibleDescription('Active')
  expect(sort.closest('th')).toHaveAttribute('aria-sort', 'ascending')
  await userEvent.click(sort)
  expect(sort.closest('th')).toHaveAttribute('aria-sort', 'descending')
  expect([getComputedStyle(up).fill, getComputedStyle(down).fill]).toEqual([neutral, active])
  expect(filter).toHaveAccessibleDescription('Active')
  expect(filter).toHaveAttribute('title', 'Active')
  expect(getComputedStyle(filter.querySelector('svg')!).fill).toBe(computed('color', 'var(--primary)'))
})

it('shifts the filter list into the viewport when its trailing alignment would clip it', async () => {
  const canvas = mount(<div style={{ width: 110, position: 'fixed', left: 0 }}>
    <Table aria-label="Items" rows={[1]} columns={[{ id: 'id', header: 'ID', value: n => n,
      filter: { label: 'Filter IDs', allLabel: 'All IDs', options: [{ value: 1, label: 'First item with a long label for this narrow column' }] } }]}
      rowKey={n => n} emptyMessage="Empty" />
  </div>)
  const trigger = within(canvas).getByRole('combobox', { name: 'Filter IDs' })
  await userEvent.click(trigger)
  const popup = (await within(document.body).findByRole('listbox')).parentElement!
  const rect = popup.getBoundingClientRect()
  expect(rect.width).toBeGreaterThan(trigger.getBoundingClientRect().right)
  expect(rect.left).toBeGreaterThanOrEqual(0)
  expect(rect.right).toBeLessThanOrEqual(document.documentElement.clientWidth)
})

it('draws compact record cells and separates adjacent columns and rows', () => {
  const screen = within(mount(<Default />))
  const table = screen.getByRole<HTMLTableElement>('table', { name: 'Projects' })
  const headers = table.tHead!.rows[0].cells
  const rows = table.tBodies[0].rows
  expect(headers.length).toBeGreaterThan(1)
  expect(rows.length).toBeGreaterThan(1)
  for (const [first] of [headers, rows[0].cells]) expect(getComputedStyle(first).padding).toBe('8px 8px 8px 16px')
  for (const cell of headers) expect(getComputedStyle(cell).backgroundColor).toBe(computed('color', 'var(--table-head)'))
  const rule = getComputedStyle(headers[0], '::after')
  expect(getComputedStyle(headers[0]).position).toBe('relative')
  expect(rule.position).toBe('absolute')
  expect(rule.insetInlineEnd).toBe('0px')
  expect(Math.abs(parseFloat(rule.top) - headers[0].clientHeight / 2)).toBeLessThan(1)
  expect(rule.translate).toBe('0px -50%')
  expect(rule.width).toBe('1px')
  expect(parseFloat(rule.height)).toBeGreaterThan(0)
  expect(parseFloat(rule.height)).toBeLessThan(headers[0].getBoundingClientRect().height)
  expect(rule.backgroundColor).toBe(computed('color', 'var(--table-divider)'))
  expect(getComputedStyle(headers[headers.length - 1], '::after').content).toBe('none')
  expect(getComputedStyle(rows[0]).borderBottomWidth).toBe('1px')
  expect(getComputedStyle(rows[0]).borderBottomColor).toBe(computed('color', 'var(--line)'))
})

it('keeps header filters, cross-column search and sort active together and lets the reader recover from no matches', async () => {
  const canvas = mount(<Default />)
  const screen = within(canvas)
  const projects = screen.getByRole<HTMLTableElement>('table', { name: 'Projects' })
  const summary = () => [...projects.tFoot!.rows[0].cells].map(cell => cell.textContent)
  expect(summary()).toEqual(['Total issues', '', '', '19', ''])
  const issues = screen.getByRole('button', { name: 'Issues' })
  await userEvent.click(issues)
  expect(issues.closest('th')?.getAttribute('aria-sort')).toBe('ascending')
  const status = screen.getByRole('combobox', { name: 'Filter by status' })
  await userEvent.click(status)
  await userEvent.click(await within(document.body).findByRole('option', { name: 'Active' }))
  expect(summary()).toEqual(['Total issues', '', '', '17', ''])
  const search = screen.getByRole('searchbox', { name: 'Search projects' })
  await userEvent.fill(search, 'aTLAs')
  expect(projectNames(canvas)).toEqual(['Cedar', 'Atlas'])
  await userEvent.fill(search, 'missing project')
  const empty = screen.getByRole('cell', { name: 'No matching projects' })
  expect(empty).toBeVisible()
  expect(getComputedStyle(empty).padding).toBe('8px')
  await userEvent.clear(search)
  expect(projectNames(canvas)).toEqual(['Cedar', 'Maple', 'Atlas'])
  await userEvent.click(status)
  await userEvent.click(await within(document.body).findByRole('option', { name: 'All statuses' }))
  expectInactiveFunnel(status)
  expect(projectNames(canvas)).toEqual(['Delta', 'Birch', 'Cedar', 'Maple', 'Atlas'])
  await userEvent.click(issues)
  expect(issues.closest('th')?.getAttribute('aria-sort')).toBe('descending')
  expect(projectNames(canvas)).toEqual(['Atlas', 'Maple', 'Birch', 'Cedar', 'Delta'])
  await userEvent.click(issues)
  expect(projectNames(canvas)).toEqual(['Atlas', 'Birch', 'Cedar', 'Delta', 'Maple'])
  expect(issues.closest('th')?.hasAttribute('aria-sort')).toBe(false)
  await userEvent.click(issues)
  await userEvent.click(issues)
  expect(issues.closest('th')?.getAttribute('aria-sort')).toBe('descending')
  const name = screen.getByRole('button', { name: 'Project' })
  await userEvent.click(name)
  expect(name.closest('th')?.getAttribute('aria-sort')).toBe('ascending')
  expect(issues.closest('th')?.hasAttribute('aria-sort')).toBe(false)
  const wash = computed('color', 'var(--sorted)')
  expect(getComputedStyle(name.closest('th')!).backgroundColor).toBe(wash)
  expect(getComputedStyle(issues.closest('th')!).backgroundColor).not.toBe(wash)
})

it('keeps column headers and the caller’s message visible for an initially empty table', () => {
  const screen = within(mount(<Empty />))
  expect(screen.getByRole('columnheader', { name: 'Project' })).toBeVisible()
  const empty = screen.getByRole('cell', { name: 'No projects yet' })
  expect(empty).toBeVisible()
  expect(getComputedStyle(empty).padding).toBe('8px')
})

it('clears one column while keeping the other column filtered', async () => {
  const rows = [{ name: 'Birch', area: 'East' }, { name: 'Ash', area: 'East' }, { name: 'Elm', area: 'West' }]
  const columns = (['name', 'area'] as const).map(id => ({ id, header: id, value: (row: typeof rows[number]) => row[id],
    filter: { label: id, allLabel: 'All', options: [...new Set(rows.map(row => row[id]))].map(value => ({ value, label: value })) } }))
  const canvas = mount(<Table aria-label="Trees" rows={rows} columns={columns} rowKey={row => row.name} emptyMessage="No trees" />)
  async function select(label: string, value: string) {
    await userEvent.click(within(canvas).getByRole('combobox', { name: label }))
    await userEvent.click(await within(document.body).findByRole('option', { name: value }))
  }
  await select('area', 'East')
  await select('name', 'Ash')
  expect(projectNames(canvas)).toEqual(['Ash'])
  await select('name', 'All')
  expect(projectNames(canvas)).toEqual(['Birch', 'Ash'])
})

it('keeps a long sortable heading on one line in a narrow table', () => {
  const header = 'Open issues reported during current quarter'
  const canvas = mount(<div style={{ width: 150 }}><Table rows={[2]} columns={[{ id: 'count', header, sortable: true, value: n => n }]}
    aria-label="Issues" rowKey={n => n} emptyMessage="Empty" /></div>)
  const label = within(canvas).getByText(header)
  expect(getComputedStyle(label).textOverflow).toBe('ellipsis')
  expect(getComputedStyle(label).whiteSpace).toBe('nowrap')
  expect(label.scrollWidth).toBeGreaterThan(label.clientWidth)
  expect(label.clientWidth).toBeGreaterThan(0)
})

it('lets native media and disclosure controls in a linked row receive the pointer', async () => {
  const canvas = mount(<Table rows={[1]} columns={[
    { id: 'player', header: 'Audio', cell: () => <audio controls /> },
    { id: 'notes', header: 'Notes', cell: () => <details>Transcript</details> },
  ]} aria-label="Recordings" rowKey={n => n} rowLink={() => ({ href: '#record', label: 'Open record' })} emptyMessage="Empty" />)
  for (const tag of ['audio', 'details'] as const) {
    const control = canvas.querySelector(tag)!
    control.scrollIntoView({ block: 'center', inline: 'center' })
    const rect = control.getBoundingClientRect()
    expect(document.elementFromPoint(rect.left + 10, rect.top + rect.height / 2)).toBe(control)
    await userEvent.click(control, { position: { x: 10, y: rect.height / 2 } })
    expect(window.location.href).toBe(originalUrl)
  }
  expect(canvas.querySelector('details')).toHaveAttribute('open')
})

it.each([false, true])('opens a row destination in another tab on a modified click (pinned: %s)', async pinned => {
  const canvas = mount(<div style={{ width: 500 }}><Table rows={[1]} columns={[
    { id: 'name', header: 'Name', value: () => 'Atlas' },
    { id: 'owner', header: 'Owner', value: () => 'River' },
    { id: 'issues', header: 'Issues', value: () => 10 },
  ]} aria-label="Projects" scroll={pinned ? { x: 800 } : undefined} fixedColumns={pinned ? 'both' : undefined}
    rowKey={n => n} rowLink={() => ({ href: 'about:blank#atlas', label: 'Open Atlas' })} emptyMessage="Empty" /></div>)
  if (pinned) {
    const area = within(canvas).getByRole('table').parentElement!
    area.scrollLeft = 140
    expect(area.scrollLeft).toBe(140)
  }
  expect(await commands.openLinkInNewTab('Open Atlas')).toBe('about:blank#atlas')
  expect(window.location.href).toBe(originalUrl)
})

it('opens the native row link from cell padding and the keyboard while the action keeps its own click', async () => {
  const canvas = mount(<Default />)
  const screen = within(canvas)
  const link = screen.getByRole('link', { name: 'Open Atlas' })
  const cell = screen.getByRole('cell', { name: 'River' })
  const rect = cell.getBoundingClientRect()
  const x = rect.right - 2
  const y = rect.bottom - 2
  expect(document.elementFromPoint(x, y)).toBe(link)
  const linkRect = link.getBoundingClientRect()
  await userEvent.click(link, { position: { x: x - linkRect.left, y: y - linkRect.top } })
  await expect.poll(() => window.location.hash).toBe('#atlas')
  window.history.replaceState(null, '', originalUrl)
  const action = screen.getByRole('button', { name: 'Pin Atlas' })
  await userEvent.click(action)
  expect(action).toHaveAttribute('aria-pressed', 'true')
  expect(window.location.href).toBe(originalUrl)
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
  expect(link).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.poll(() => window.location.hash).toBe('#atlas')
  expect(screen.queryByRole('link', { name: 'Open Delta' })).toBeNull()
})
