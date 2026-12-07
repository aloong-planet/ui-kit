import { Sidebar } from '@aloong-planet/ui'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import '../src/styles.css'
import { Default } from '../stories/components-sidebar.stories'
import { computed } from '../stories/support/computed'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

test('spaces navigation rows apart and keeps the current wash when hovered', async () => {
  const canvas = mount(<Sidebar {...Default.args} />)
  const nav = within(canvas).getByRole('navigation')
  const ordinary = within(nav).getByRole('link', { name: 'Overview' })
  const current = within(nav).getByRole('link', { current: 'page' })
  const row = getComputedStyle(ordinary)
  expect([getComputedStyle(nav).paddingBlockStart, getComputedStyle(nav).paddingInlineStart]).toEqual(['2px', '8px'])
  expect([row.paddingBlockStart, row.paddingInlineStart, row.borderRadius]).toEqual(['7px', '8px', '7px'])
  expect(current.getBoundingClientRect().top - ordinary.getBoundingClientRect().bottom).toBe(1)
  const hoverColor = computed('color', 'var(--accent)')
  const currentColor = computed('color', 'var(--accent-strong)')
  expect(hoverColor).not.toBe(currentColor)
  await userEvent.hover(ordinary)
  expect(getComputedStyle(ordinary).backgroundColor).toBe(hoverColor)
  expect(getComputedStyle(current).backgroundColor).toBe(currentColor)
  await userEvent.hover(current)
  expect(getComputedStyle(current).backgroundColor).toBe(currentColor)
  expect(getComputedStyle(current).borderTopWidth).toBe('0px')
  expect(getComputedStyle(current).boxShadow).toBe('none')
})

test('groups keep their order and moving focus leaves the active destination alone', async () => {
  const canvas = within(mount(<Sidebar {...Default.args} />))
  const nav = within(canvas.getByRole('navigation', { name: 'Workspace navigation' }))
  const [workspace, settings] = nav.getAllByRole('list')
  expect(workspace).toHaveAccessibleName('Workspace')
  expect(settings).toHaveAccessibleName('Settings')
  expect(nav.getByText('Settings')).toBeVisible()
  expect(nav.getAllByRole('link').map(link => link.textContent)).toEqual(['Overview', 'Projects', 'Activity', 'Members', 'Billing'])
  const active = nav.getByRole('link', { current: 'page' })
  expect(active).toHaveAccessibleName('Projects')
  expect(active).toHaveAttribute('href', '#projects')
  const overview = nav.getByRole('link', { name: 'Overview' })
  await userEvent.tab()
  expect(document.activeElement).toBe(overview)
  expect(active).toHaveAttribute('aria-current', 'page')
  expect(getComputedStyle(active).backgroundColor).not.toBe(getComputedStyle(overview).backgroundColor)
  const originalUrl = location.href
  try {
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => location.hash).toBe('#overview')
    await userEvent.click(nav.getByRole('link', { name: 'Billing' }))
    await expect.poll(() => location.hash).toBe('#billing')
  } finally {
    history.replaceState(history.state, '', originalUrl)
  }
  rerender(<Sidebar {...Default.args} currentHref="#other" />)
  expect(nav.queryByRole('link', { current: 'page' })).toBeNull()
  expect(getComputedStyle(active).backgroundColor).toBe(getComputedStyle(overview).backgroundColor)
})
