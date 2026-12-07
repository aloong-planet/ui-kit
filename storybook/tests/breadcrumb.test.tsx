import { Breadcrumb } from '@aloong-planet/ui'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { Default } from '../stories/components-breadcrumb.stories'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

test('only ancestors are links and only those links take keyboard focus', async () => {
  const view = (ancestors: typeof Default.args.ancestors) => <>
    <Breadcrumb {...Default.args} ancestors={ancestors} />
    <button>Continue</button>
  </>
  const canvas = within(mount(view(Default.args.ancestors)))
  const nav = within(canvas.getByRole('navigation', { name: 'Page hierarchy' }))
  const items = nav.getAllByRole('listitem')
  expect(items.map(item => item.textContent)).toEqual(['Workspace', 'Projects', 'Spring release'])
  expect(items[2]).toHaveAttribute('aria-current', 'page')
  const links = nav.getAllByRole('link')
  expect(links.map(link => link.getAttribute('href'))).toEqual(['#workspace', '#projects'])
  for (const link of links) {
    await userEvent.tab()
    expect(document.activeElement).toBe(link)
  }
  await userEvent.tab()
  expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Continue' }))
  const list = nav.getByRole('list')
  expect(list.tagName).toBe('OL')
  const separators = list.querySelectorAll('svg[aria-hidden="true"]')
  expect(separators).toHaveLength(2)
  for (const [index, separator] of Array.from(separators).entries()) {
    expect(separator).toBeVisible()
    expect(links[index].compareDocumentPosition(separator) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(separator.compareDocumentPosition(items[index + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  }
  const originalUrl = location.href
  try {
    await userEvent.click(links[0])
    await expect.poll(() => location.hash).toBe('#workspace')
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => location.hash).toBe('#projects')
  } finally {
    history.replaceState(history.state, '', originalUrl)
  }
  rerender(view([]))
  expect(nav.getAllByRole('listitem')).toHaveLength(1)
  expect(nav.queryByRole('link')).toBeNull()
  expect(list.querySelector('svg')).toBeNull()
  expect(nav.getByText('Spring release')).toHaveAttribute('aria-current', 'page')
})
