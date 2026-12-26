import { Table } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import { computed } from '../stories/support/computed'
import * as stories from '../stories/components-table.stories'
import { mount, unmount } from './support/mount'

const { Default, Middle, Spacious, Bordered, ReleaseReport } = composeStories(stories, preview)
const viewport = { width: window.innerWidth, height: window.innerHeight }
const originalUrl = window.location.href

afterEach(async () => {
  unmount()
  window.history.replaceState(null, '', originalUrl)
  await page.viewport(viewport.width, viewport.height)
})

function tableIn(canvas: HTMLElement) {
  return within(canvas).getByRole<HTMLTableElement>('table')
}

function scrollArea(table: HTMLTableElement) {
  for (let area = table.parentElement; area; area = area.parentElement) {
    if (['auto', 'scroll'].includes(getComputedStyle(area).overflowX) && area.scrollWidth > area.clientWidth) return area
  }
  throw new Error('The wide table has no horizontal scroll area')
}

// A cell's padding on its top, right, bottom and left
function paddings(cell: Element) {
  const style = getComputedStyle(cell)
  return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(parseFloat)
}

function texts(row: HTMLTableRowElement) {
  return [...row.cells].map(cell => cell.textContent)
}

it.each([
  { name: 'compact', Story: Default, padding: [8, 8], bordered: false },
  { name: 'middle', Story: Middle, padding: [12, 8], bordered: false },
  { name: 'bordered middle', Story: Bordered, padding: [12, 8], bordered: true },
  { name: 'spacious', Story: Spacious, padding: [16, 16], bordered: false },
])('uses $name spacing and borders across the header, records and summary', ({ Story, padding, bordered }) => {
  const table = tableIn(mount(<Story />))
  const rows = [table.tHead!.rows[0], table.tBodies[0].rows[0], table.tFoot!.rows[0]]
  for (const row of rows) {
    expect(row.cells).toHaveLength(5)
    // The outer columns stand 16px from the table's edges (table::REQ-004)
    const [block, inline] = padding
    expect([...row.cells].map(paddings)).toEqual([0, 1, 2, 3, 4].map((index) => [block, index === 4 ? 16 : inline, block, index === 0 ? 16 : inline]))
    const verticalRule = Math.max(parseFloat(getComputedStyle(row.cells[1]).borderRightWidth),
      parseFloat(getComputedStyle(row.cells[2]).borderLeftWidth))
    expect(verticalRule > 0).toBe(bordered)
  }
  if (bordered) {
    const adjacent = [rows[0], ...table.tBodies[0].rows, rows[2]]
    for (let index = 1; index < adjacent.length; index++) {
      const above = adjacent[index - 1]
      const below = adjacent[index]
      const ends: HTMLElement[] = [above.cells[1], above]
      const starts: HTMLElement[] = [below.cells[1], below]
      if (above.parentElement !== below.parentElement) {
        ends.push(above.parentElement!)
        starts.push(below.parentElement!)
      }
      const rule = Math.max(...ends.map(el => parseFloat(getComputedStyle(el).borderBottomWidth)),
        ...starts.map(el => parseFloat(getComputedStyle(el).borderTopWidth)))
      expect(rule).toBeGreaterThan(0)
    }
  }
})

it('lays out uneven header groups over their leaves and uses nested leaves for filtering, sorting and searching', async () => {
  await page.viewport(900, 700)
  const table = tableIn(mount(<ReleaseReport />))
  const header = table.tHead!
  expect([...header.rows].map(row => [...row.cells].map(cell => [cell.textContent, cell.colSpan, cell.rowSpan]))).toEqual([
    [['Project', 1, 3], ['Delivery', 3, 1], ['Actions', 1, 3]],
    [['Owner', 1, 2], ['Tracking', 2, 1]],
    [['Status', 1, 1], ['Issues', 1, 1]],
  ])
  for (const name of ['Delivery', 'Tracking']) {
    const groupHeader = within(header).getByRole('columnheader', { name })
    expect(getComputedStyle(groupHeader).backgroundColor).toBe(computed('color', 'var(--table-head)'))
    const group = within(groupHeader)
    expect(group.queryByRole('button')).toBeNull()
    expect(group.queryByRole('combobox')).toBeNull()
  }
  expect(texts(table.tBodies[0].rows[0])).toEqual(['Atlas R1', 'River', 'Active', '10', 'Pin'])
  expect(texts(table.tFoot!.rows[0])).toEqual(['Total issues', '', '', '152', ''])
  const sort = within(header).getByRole('button', { name: 'Issues' })
  const filter = within(header).getByRole('combobox', { name: 'Filter by status' })
  sort.scrollIntoView({ inline: 'center', block: 'nearest' })
  await userEvent.click(sort)
  filter.scrollIntoView({ inline: 'center', block: 'nearest' })
  await userEvent.click(filter)
  await userEvent.click(await within(document.body).findByRole('option', { name: 'Active' }))
  const search = within(document.body).getByRole('searchbox', { name: 'Search projects' })
  await userEvent.fill(search, 'R1')
  expect([...table.tBodies[0].rows].map(row => row.cells[0].textContent)).toEqual(['Cedar R1', 'Maple R1', 'Atlas R1'])
  await userEvent.fill(search, 'River')
  expect(table.tBodies[0].rows).toHaveLength(8)
  expect(texts(table.tBodies[0].rows[0])).toEqual(['Atlas R1', 'River', 'Active', '10', 'Pin'])
})

it('omits empty groups and gives the summary the displayed order, including an empty result', async () => {
  const canvas = mount(<Table aria-label="Projects" rows={['Cedar', 'Ash', 'Elm']} columns={[
    { id: 'delivery', header: 'Delivery', children: [
      { id: 'name', header: 'Project', sortable: true, value: name => name },
      { id: 'unused', header: 'Unused', children: [] },
    ] },
  ]} rowKey={name => name} search={{ label: 'Search', placeholder: 'Search' }} emptyMessage="No projects"
    summary={rows => ({ name: <strong>{rows.length ? rows.join(', ') : 'No entries'}</strong> })} />)
  const table = tableIn(canvas)
  expect([...table.tHead!.rows].map(texts)).toEqual([['Delivery'], ['Project']])
  expect(table.tHead!.rows[0].cells[0].colSpan).toBe(1)
  expect(texts(table.tBodies[0].rows[0])).toEqual(['Cedar'])
  const summary = () => texts(table.tFoot!.rows[0])
  expect(summary()).toEqual(['Cedar, Ash, Elm'])
  await userEvent.click(within(canvas).getByRole('button', { name: 'Project' }))
  expect(summary()).toEqual(['Ash, Cedar, Elm'])
  await userEvent.fill(within(canvas).getByRole('searchbox', { name: 'Search' }), 'absent')
  expect(summary()).toEqual(['No entries'])
})

function expectNear(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThan(1.5)
}

it('keeps all header tiers and both leaf edges in place during combined scrolling', async () => {
  await page.viewport(900, 700)
  const table = tableIn(mount(<ReleaseReport />))
  const area = scrollArea(table)
  const firstTier = table.tHead!.rows[0]
  const body = table.tBodies[0].rows
  const lastRow = body[body.length - 1]
  const footer = table.tFoot!.rows[0]
  const headers = [...table.tHead!.querySelectorAll('th')]
  const headerTops = headers.map(cell => cell.getBoundingClientRect().top)
  const middleCells = [table.tHead!.rows[2].cells[0], lastRow.cells[2], footer.cells[2]]
  const middleLefts = middleCells.map(cell => cell.getBoundingClientRect().left)
  const recordTop = lastRow.getBoundingClientRect().top
  const areaBox = area.getBoundingClientRect()
  const left = areaBox.left + area.clientLeft
  const right = left + area.clientWidth
  area.scrollLeft = 160
  area.scrollTop = area.scrollHeight
  expect(area.scrollLeft).toBe(160)
  expect(area.scrollTop).toBeGreaterThan(area.clientHeight)
  expectNear(lastRow.getBoundingClientRect().top, recordTop - area.scrollTop)
  expect(footer.getBoundingClientRect().bottom).toBeLessThanOrEqual(areaBox.bottom + 1)
  expect(headers).toHaveLength(7)
  headers.forEach((cell, index) => expectNear(cell.getBoundingClientRect().top, headerTops[index]))
  for (const row of [firstTier, lastRow, footer]) {
    expectNear(row.cells[0].getBoundingClientRect().left, left)
    const trailing = row.cells[row.cells.length - 1]
    expectNear(trailing.getBoundingClientRect().right, right)
    const rule = getComputedStyle(trailing, '::before')
    expect(rule.width).toBe('1px')
    expect(rule.insetInlineStart).toBe('-1px')
    // Opaque, over the clear line at the end of the cell beside it
    expect(rule.backgroundColor).toBe(computed('color', 'var(--border)'))
  }
  middleCells.forEach((cell, index) => expectNear(cell.getBoundingClientRect().left, middleLefts[index] - 160))
})

it.each(['first', 'last'] as const)('pins only the %s leaf and grows with the records without a vertical limit', fixedColumns => {
  const table = tableIn(mount(<div style={{ width: 420 }}><Table aria-label="Releases" rows={Array.from({ length: 35 }, (_, i) => i)}
    columns={['Release', 'Owner', 'Issues'].map(header => ({ id: header, header, value: (n: number) => `${header} ${n}` }))}
    rowKey={n => n} emptyMessage="No releases" summary={() => ({ Release: 'Total', Issues: 35 })}
    scroll={{ x: 720 }} fixedColumns={fixedColumns} /></div>))
  const area = scrollArea(table)
  const rows = [table.tHead!.rows[0], table.tBodies[0].rows[0], table.tFoot!.rows[0]]
  const before = rows.map(row => [...row.cells].map(cell => cell.getBoundingClientRect().left))
  expect(area.clientHeight).toBeGreaterThan(600)
  expect(area.scrollHeight - area.clientHeight).toBeLessThanOrEqual(1)
  area.scrollLeft = 100
  expect(area.scrollLeft).toBe(100)
  rows.forEach((row, index) => {
    const [first, middle, last] = before[index]
    expectNear(row.cells[0].getBoundingClientRect().left, first - (fixedColumns === 'first' ? 0 : 100))
    expectNear(row.cells[1].getBoundingClientRect().left, middle - 100)
    expectNear(row.cells[2].getBoundingClientRect().left, last - (fixedColumns === 'last' ? 0 : 100))
  })
})

it('keeps the filter reachable in a narrow report and pins again when space returns', async () => {
  await page.viewport(360, 640)
  const table = tableIn(mount(<ReleaseReport />))
  const filter = within(table).getByRole('combobox')
  filter.scrollIntoView({ inline: 'center', block: 'nearest' })
  const box = filter.getBoundingClientRect()
  expect(filter.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBe(true)
  await userEvent.click(filter)
  await userEvent.click(await within(document.body).findByRole('option', { name: 'Active' }))
  expect(table.tBodies[0].rows).toHaveLength(24)
  await page.viewport(900, 640)
  const area = scrollArea(table)
  area.scrollLeft = 120
  await expect.poll(() => table.tBodies[0].rows[0].cells[0].getBoundingClientRect().left).toBeCloseTo(area.getBoundingClientRect().left + area.clientLeft)
})

it('scrolls tall header tiers out of the way when the height limit leaves no room to read a record', () => {
  const rows = Array.from({ length: 25 }, (_, index) => index)
  const table = tableIn(mount(<Table aria-label="Items" rows={rows} rowKey={String} emptyMessage="Empty"
    scroll={{ y: 80 }} columns={[{ id: 'report', header: 'Report', children: [{ id: 'group', header: 'Group',
      children: [{ id: 'count', header: 'Count', value: n => n }] }] }]} />))
  const area = table.parentElement!
  area.scrollTop = area.scrollHeight
  const box = area.getBoundingClientRect()
  expect(document.elementFromPoint(box.left + 20, box.bottom - 8)?.closest('td')?.textContent).toBe('24')
})

it('pins with exactly one line of space remaining and releases each axis one pixel below it', async () => {
  const table = tableIn(mount(<Table aria-label="Items" rows={Array.from({ length: 20 }, (_, n) => n)}
    columns={['First', 'Middle', 'Last'].map(header => ({ id: header, header, value: (n: number) => n }))}
    fixedColumns="first" scroll={{ x: 600, y: 200 }} rowKey={String} emptyMessage="Empty" />))
  const area = table.parentElement!
  // Use integral column widths and line height so both sides of the boundary are attainable.
  table.style.tableLayout = 'fixed'
  table.style.lineHeight = '20px'
  area.style.width = '300px'
  table.tHead!.rows[0].style.height = '40px'
  const header = table.tHead!
  const cell = table.tBodies[0].rows[0].cells[0]
  const exactWidth = cell.offsetWidth + 20 + area.offsetWidth - area.clientWidth
  const exactHeight = header.offsetHeight + 20 + area.offsetHeight - area.clientHeight
  for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1]]) {
    area.style.width = `${exactWidth + dx}px`
    area.style.maxHeight = `${exactHeight + dy}px`
    area.scrollLeft = 30
    area.scrollTop = 30
    expect(area.clientWidth - cell.getBoundingClientRect().width).toBe(20 + dx)
    expect(area.clientHeight - header.getBoundingClientRect().height).toBe(20 + dy)
    const bounds = area.getBoundingClientRect()
    await expect.poll(() => cell.getBoundingClientRect().left).toBeCloseTo(bounds.left + area.clientLeft - (dx ? 30 : 0))
    await expect.poll(() => header.getBoundingClientRect().top).toBeCloseTo(bounds.top + area.clientTop - (dy ? 30 : 0))
  }
})

it('opens a horizontally scrolled record from its pinned cell and keeps its pinned action independent', async () => {
  await page.viewport(900, 700)
  const canvas = mount(<ReleaseReport />)
  const table = tableIn(canvas)
  const area = scrollArea(table)
  area.scrollLeft = 160
  expect(area.scrollLeft).toBe(160)
  const action = within(table).getByRole('button', { name: 'Pin Atlas R1' })
  await userEvent.click(action)
  expect(action).toHaveAttribute('aria-pressed', 'true')
  expect(window.location.href).toBe(originalUrl)
  const row = table.tBodies[0].rows[0]
  area.scrollLeft = 217
  const middle = row.cells[2]
  const middleBox = middle.getBoundingClientRect()
  const visibleX = Math.max(row.cells[0].getBoundingClientRect().right + 2, middleBox.left + 2)
  expect(document.elementFromPoint(visibleX, middleBox.top + 3)?.closest('a')?.getAttribute('href')).toBe('#atlas-r1')
  for (const cell of [row.cells[0], row.cells[row.cells.length - 1]]) {
    await userEvent.click(cell, { position: { x: 3, y: 4 } })
    await expect.poll(() => window.location.hash).toBe('#atlas-r1')
    window.history.replaceState(null, '', originalUrl)
  }
})
