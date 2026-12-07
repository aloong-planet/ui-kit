import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-table.stories'
import { mount, unmount } from './support/mount'

const { Default } = composeStories(stories, preview)
const originalUrl = window.location.href
afterEach(() => {
  unmount()
  window.history.replaceState(null, '', originalUrl)
})

function projectNames(canvas: HTMLElement) {
  return [...canvas.querySelectorAll('tbody tr')].map(row => row.querySelector('td')?.textContent)
}

it('keeps header filters, cross-column search and sort active together and lets the reader recover from no matches', async () => {
  const canvas = mount(<Default />)
  const screen = within(canvas)
  const issues = screen.getByRole('button', { name: 'Issues' })
  await userEvent.click(issues)
  expect(issues.closest('th')?.getAttribute('aria-sort')).toBe('ascending')
  const status = screen.getByRole('combobox', { name: 'Filter by status' })
  await userEvent.click(status)
  await userEvent.click(await within(document.body).findByRole('option', { name: 'Active' }))
  const search = screen.getByRole('searchbox', { name: 'Search projects' })
  await userEvent.fill(search, 'aTLAs')
  expect(projectNames(canvas)).toEqual(['Cedar', 'Atlas'])
  await userEvent.fill(search, 'missing project')
  expect(screen.getByText('No matching projects')).toBeVisible()
  await userEvent.clear(search)
  expect(projectNames(canvas)).toEqual(['Cedar', 'Maple', 'Atlas'])
  await userEvent.click(status)
  await userEvent.click(await within(document.body).findByRole('option', { name: 'All statuses' }))
  expect(projectNames(canvas)).toEqual(['Delta', 'Birch', 'Cedar', 'Maple', 'Atlas'])
  await userEvent.click(issues)
  expect(issues.closest('th')?.getAttribute('aria-sort')).toBe('descending')
  expect(projectNames(canvas)).toEqual(['Atlas', 'Maple', 'Birch', 'Cedar', 'Delta'])
  await userEvent.click(issues)
  expect(projectNames(canvas)).toEqual(['Atlas', 'Birch', 'Cedar', 'Delta', 'Maple'])
  expect(issues.closest('th')?.hasAttribute('aria-sort')).toBe(false)
  await userEvent.click(issues)
  const name = screen.getByRole('button', { name: 'Project' })
  await userEvent.click(name)
  expect(name.closest('th')?.getAttribute('aria-sort')).toBe('ascending')
  expect(issues.closest('th')?.hasAttribute('aria-sort')).toBe(false)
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
