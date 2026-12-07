import { Sidebar } from '@aloong-planet/ui'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import '../src/styles.css'
import { Default } from '../stories/components-sidebar.stories'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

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
