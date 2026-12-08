import { Button, Table } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { createElement, useState } from 'react'
import { within } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-table.stories'
import { mount, unmount } from './support/mount'

const { CellLink, CellDetails } = composeStories(stories, preview)
const originalUrl = window.location.href

afterEach(() => {
  unmount()
  window.history.replaceState(null, '', originalUrl)
})

// Locate the printed text independently of the element that receives the pointer.
function textPoint(cell: HTMLElement, text: string) {
  const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.textContent !== text) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    const box = range.getBoundingClientRect()
    expect(box.width).toBeGreaterThan(0)
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }
  throw new Error(`No text '${text}' in the cell`)
}

function paddingPoint(cell: HTMLElement) {
  const box = cell.getBoundingClientRect()
  return { x: box.right - 3, y: box.bottom - 3 }
}

async function clickAt({ x, y }: { x: number; y: number }) {
  const hit = document.elementFromPoint(x, y)
  if (!(hit instanceof HTMLElement)) throw new Error(`No HTML element at (${x}, ${y})`)
  const box = hit.getBoundingClientRect()
  await userEvent.click(hit, { position: { x: x - box.left - hit.clientLeft, y: y - box.top - hit.clientTop } })
}

it.each(['text', 'padding', 'Enter'] as const)('opens the matching project details from the Name link via %s', async activation => {
  const screen = within(mount(<CellLink />))
  const table = screen.getByRole<HTMLTableElement>('table', { name: 'Projects' })
  const [name, owner] = table.tBodies[0].rows[0].cells
  const link = within(name).getByRole('link', { name: 'View Atlas details' })
  await clickAt(paddingPoint(owner))
  expect(window.location.href).toBe(originalUrl)
  if (activation === 'Enter') {
    screen.getByRole('button', { name: 'Issues' }).focus()
    await userEvent.tab()
    expect(link).toHaveFocus()
    await userEvent.keyboard('{Enter}')
  } else {
    await clickAt(activation === 'text' ? textPoint(name, 'Atlas') : paddingPoint(name))
  }
  await expect.poll(() => window.location.hash).toBe('#project-atlas')
  const details = screen.getByRole('region', { name: 'Atlas details' })
  expect(within(details).getByText('Build a searchable map of the trail network.')).toBeVisible()
})

it('opens the cell destination in a new tab on a modified click', async () => {
  const canvas = mount(<Table aria-label="Projects" rows={['Atlas']} rowKey={String} emptyMessage="Empty"
    rowLink={() => ({ href: '#row', label: 'Open row' })} columns={[
    { id: 'name', header: 'Name', value: name => name,
      cellAction: name => ({ href: 'about:blank#atlas-details', label: `View ${name} details` }) },
  ]} />)
  expect(within(canvas).getAllByRole('link')).toHaveLength(1)
  expect(await commands.openLinkInNewTab('View Atlas details')).toBe('about:blank#atlas-details')
  expect(window.location.href).toBe(originalUrl)
})

it.each(['text', 'padding', 'Enter', 'Space'] as const)('opens the project Drawer via %s and restores focus to that Name button', async activation => {
  const screen = within(mount(<CellDetails />))
  const table = screen.getByRole<HTMLTableElement>('table', { name: 'Projects' })
  const [name, owner] = table.tBodies[0].rows[1].cells
  const opener = within(name).getByRole('button', { name: 'View Birch details' })
  const body = within(document.body)
  await clickAt(paddingPoint(owner))
  expect(body.queryByRole('dialog')).toBeNull()
  if (activation === 'Enter' || activation === 'Space') {
    screen.getByRole('button', { name: 'View Atlas details' }).focus()
    await userEvent.tab()
    expect(opener).toHaveFocus()
    await userEvent.keyboard(activation === 'Enter' ? '{Enter}' : '[Space]')
  } else {
    await clickAt(activation === 'text' ? textPoint(name, 'Birch') : paddingPoint(name))
  }
  const drawer = await body.findByRole('dialog', { name: 'Birch details' })
  expect(within(drawer).getByText('Plan the first offline edition of the trail guide.')).toBeVisible()
  await userEvent.keyboard('{Escape}')
  await expect.poll(() => body.queryByRole('dialog')).toBeNull()
  await expect.poll(() => document.activeElement).toBe(opener)
  expect(window.location.href).toBe(originalUrl)
})

function ProjectsWithPin() {
  const [pinned, setPinned] = useState(false)
  const [opened, setOpened] = useState('')
  return <>
    <Table aria-label="Projects" rows={['Atlas', 'Birch', 'Cedar']} rowKey={String} emptyMessage="Empty"
      rowLink={name => name === 'Cedar' ? undefined : { href: `#row-${name}`, label: `Open row ${name}` }} columns={[
        { id: 'name', header: 'Name', cell: name => <>{name}{name === 'Atlas' && <Button aria-pressed={pinned}
          onClick={() => setPinned(value => !value)}>Pin</Button>}</>,
          cellAction: name => {
            if (name === 'Birch') return null
            if (name === 'Cedar') return undefined
            return { onClick: () => setOpened(name), label: `View ${name} details` }
          } },
        { id: 'owner', header: 'Owner', value: () => 'River' },
      ]} summary={() => ({ name: 'Total projects', owner: 3 })} />
    <output>{opened}</output>
  </>
}

it('keeps a control in custom cell content independent and falls back to the row destination only when supplied', async () => {
  const screen = within(mount(<ProjectsWithPin />))
  const table = screen.getByRole<HTMLTableElement>('table')
  const [atlas, birch, cedar] = table.tBodies[0].rows
  const pin = within(atlas.cells[0]).getByRole('button', { name: 'Pin' })
  await userEvent.click(pin)
  expect(pin).toHaveAttribute('aria-pressed', 'true')
  const result = screen.getByRole('status')
  expect(result).toBeEmptyDOMElement()
  expect(window.location.href).toBe(originalUrl)
  await clickAt(paddingPoint(table.tHead!.rows[0].cells[0]))
  await clickAt(paddingPoint(table.tFoot!.rows[0].cells[0]))
  expect(within(cedar).queryByRole('button')).toBeNull()
  expect(within(cedar).queryByRole('link')).toBeNull()
  await clickAt(textPoint(cedar.cells[0], 'Cedar'))
  expect(result).toBeEmptyDOMElement()
  expect(window.location.href).toBe(originalUrl)
  await clickAt(textPoint(atlas.cells[0], 'Atlas'))
  expect(result).toHaveTextContent('Atlas')
  expect(pin).toHaveAttribute('aria-pressed', 'true')
  expect(window.location.href).toBe(originalUrl)
  await clickAt(paddingPoint(birch.cells[0]))
  await expect.poll(() => window.location.hash).toBe('#row-Birch')
})

it.each([false, true])('lets an embedded shadow button receive the pointer (customized built-in: %s)', async builtIn => {
  const tag = builtIn ? 'test-table-pin-span' : 'test-table-pin'
  const Host = builtIn ? HTMLSpanElement : HTMLElement
  if (!customElements.get(tag)) customElements.define(tag, class extends Host {
    constructor() {
      super()
      const pin = document.createElement('button')
      pin.textContent = 'Pin'
      pin.onclick = () => { pin.textContent = 'Pinned' }
      this.attachShadow({ mode: 'open' }).append(pin)
    }
  }, builtIn ? { extends: 'span' } : undefined)
  function PinControl() {
    const [ready, setReady] = useState(false)
    return ready ? createElement(builtIn ? 'span' : tag, { is: builtIn ? tag : undefined, id: tag }) : <button onClick={() => setReady(true)}>Load control</button>
  }
  const screen = within(mount(<Table aria-label="Items" rows={[1]} rowKey={String} emptyMessage="Empty" columns={[
    { id: 'name', header: 'Name', cell: () => <PinControl />, cellAction: () => ({ label: 'Details', href: '#details' }) },
  ]} />))
  await userEvent.click(screen.getByRole('button', { name: 'Load control' }))
  const host = screen.getByRole('table').querySelector(`#${tag}`)!
  const pin = host.shadowRoot!.querySelector('button')!
  const box = pin.getBoundingClientRect()
  await clickAt({ x: box.left + box.width / 2, y: box.top + box.height / 2 })
  expect(pin).toHaveTextContent('Pinned')
  expect(window.location.href).toBe(originalUrl)
})

it.each([false, true])('keeps distinct cell and row destinations after sorting (pinned: %s)', async pinned => {
  const screen = within(mount(<div style={{ width: 'min(420px, 90vw)' }}>
    <Table aria-label="Projects" rows={['Maple', 'Atlas']} rowKey={String} emptyMessage="Empty"
      fixedColumns={pinned ? 'first' : undefined} scroll={pinned ? { x: 840 } : undefined}
      rowLink={name => ({ href: `#row-${name}`, label: `Open row ${name}` })} columns={[
        { id: 'name', header: 'Name', sortable: true, value: name => name,
          cellAction: name => ({ href: `#details-${name}`, label: `View ${name} details` }) },
        { id: 'owner', header: 'Owner', value: () => 'River' },
        { id: 'status', header: 'Status', value: () => 'Active' },
      ]} />
  </div>))
  const table = screen.getByRole<HTMLTableElement>('table')
  await userEvent.click(screen.getByRole('button', { name: 'Name' }))
  const [name, , status] = table.tBodies[0].rows[0].cells
  expect(name).toHaveTextContent('Atlas')
  if (pinned) {
    const area = table.parentElement!
    const left = name.getBoundingClientRect().left
    area.scrollLeft = area.scrollWidth
    expect(area.scrollLeft).toBeGreaterThan(0)
    expect(name.getBoundingClientRect().left).toBeCloseTo(left, 0)
  }
  await clickAt(paddingPoint(name))
  await expect.poll(() => window.location.hash).toBe('#details-Atlas')
  await clickAt(paddingPoint(status))
  await expect.poll(() => window.location.hash).toBe('#row-Atlas')
  window.history.replaceState(null, '', originalUrl)
  within(name).getByRole('link', { name: 'View Atlas details' }).focus()
  await userEvent.tab()
  expect(screen.getByRole('link', { name: 'Open row Atlas' })).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.poll(() => window.location.hash).toBe('#row-Atlas')
})
