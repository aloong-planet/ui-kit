// The Pagination's stories (stories/components-pagination.stories.tsx) under a real pointer and keyboard, rendered as
// Storybook renders them. The page rules themselves are unit-tested in packages/ui/tests/pagination.test.ts; these tests
// check that the control shows and reports what those rules give. Not tested: components::CON-003 (the control comes from
// shadcn/ui's `pagination`), a fact about where its source comes from that the rendered control does not show.
import { Pagination } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { StrictMode } from 'react'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-pagination.stories'
import { boxLook, choiceIn, inEachLook } from '../stories/support/choice'
import { computed } from '../stories/support/computed'
import { mount, rerender, unmount } from './support/mount'

const { Default, FirstPage, LastPage, SinglePage, PagesOnly, Narrow } = composeStories(stories, preview)

const viewport = { width: window.innerWidth, height: window.innerHeight }

afterEach(async () => {
  unmount()
  await page.viewport(viewport.width, viewport.height)
})

function spies(story: { args: { onPageChange?: unknown; onPageSizeChange?: unknown } }) {
  return {
    page: vi.mocked(story.args.onPageChange as (page: number) => void).mockClear(),
    size: vi.mocked(story.args.onPageSizeChange as (size: number) => void).mockClear(),
  }
}

// What the navigation shows, in order: each page button's number with `*` on the current one, `…` for a gap
function shown(nav: HTMLElement) {
  return [...nav.querySelectorAll('li')].slice(1, -1).map(item => {
    const button = item.querySelector('button')
    if (!button) return item.getAttribute('aria-hidden') === 'true' ? '…' : '?'
    return `${button.textContent}${button.getAttribute('aria-current') === 'page' ? '*' : ''}`
  })
}

// pagination::REQ-001/AC-01, pagination::REQ-001/AC-03, pagination::REQ-001/AC-05
test('moves to the previous, the next and a numbered page and marks the current page', async () => {
  const reported = spies(Default)
  const canvas = within(mount(<Default />))
  const nav = canvas.getByRole('navigation', { name: 'Pages of users' })
  expect(shown(nav)).toEqual(['1', '…', '4', '5*', '6', '…', '10'])
  const gaps = nav.querySelectorAll('li[aria-hidden="true"]')
  expect(gaps).toHaveLength(2)
  for (const gap of gaps) expect(gap.querySelector('svg')).toBeVisible()
  await userEvent.click(canvas.getByRole('button', { name: 'Next page' }))
  expect(shown(nav)).toEqual(['1', '…', '5', '6*', '7', '…', '10'])
  await userEvent.click(canvas.getByRole('button', { name: 'Previous page' }))
  await userEvent.click(canvas.getByRole('button', { name: 'Previous page' }))
  expect(shown(nav)).toEqual(['1', '2', '3', '4*', '5', '…', '10'])
  await userEvent.click(canvas.getByRole('button', { name: 'Page 10' }))
  expect(shown(nav)).toEqual(['1', '…', '6', '7', '8', '9', '10*'])
  await userEvent.click(canvas.getByRole('button', { name: 'Page 10' }))
  expect(reported.page.mock.calls).toEqual([[6], [5], [4], [10]])
})

// pagination::REQ-001/AC-02 and components::REQ-001/AC-02 on the unavailable step at either end
test.each([
  ['first', FirstPage, 'Previous page', 'Page 2'],
  ['last', LastPage, 'Next page', 'Page 9'],
] as const)('keeps the unavailable step on the %s page in place and reachable, and it reports nothing', async (_, Story, step, neighbour) => {
  const reported = spies(Story)
  const canvas = within(mount(<Story />))
  const button = canvas.getByRole('button', { name: step })
  expect(button).toHaveAttribute('aria-disabled', 'true')
  expect(button).toBeVisible()
  expect(getComputedStyle(button).opacity).toBe('0.45')
  const look = () => ({ background: getComputedStyle(button).backgroundColor, color: getComputedStyle(button).color })
  const atRest = look()
  await userEvent.hover(button, { force: true })
  expect(look()).toEqual(atRest)
  button.focus()
  expect(button).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await userEvent.click(button, { force: true })
  expect(reported.page).not.toHaveBeenCalled()
  expect(canvas.getByRole('button', { name: neighbour })).toBeVisible()
})

// pagination::REQ-001/AC-02: reaching the last page with the keyboard leaves the focus on next
test('keeps the focus on next when it reaches the last page', async () => {
  const canvas = within(mount(<LastPage />))
  await userEvent.click(canvas.getByRole('button', { name: 'Page 9' }))
  const next = canvas.getByRole('button', { name: 'Next page' })
  next.focus()
  await userEvent.keyboard('{Enter}')
  expect(canvas.getByRole('button', { name: 'Page 10' })).toHaveAttribute('aria-current', 'page')
  expect(next).toHaveAttribute('aria-disabled', 'true')
  expect(next).toHaveFocus()
})

// pagination::REQ-001/AC-04, pagination::REQ-002, pagination::REQ-003/AC-01
test('shows only the range and the page size for a single page', () => {
  const canvas = within(mount(<SinglePage />))
  expect(canvas.queryByRole('navigation')).toBeNull()
  expect(canvas.queryByRole('button', { name: 'Page 1' })).toBeNull()
  expect(canvas.getByText('1–12 of 12 users')).toBeVisible()
  const size = canvas.getByRole('combobox', { name: 'Users per page' })
  expect(size).toHaveTextContent('20 per page')
})

// pagination::REQ-002, pagination::REQ-003/AC-03
test('shows the range of the current page, and neither range nor select when the caller gives none', async () => {
  const canvas = within(mount(<Default />))
  expect(canvas.getByText('81–100 of 200 users')).toBeVisible()
  await userEvent.click(canvas.getByRole('button', { name: 'Page 10' }))
  expect(canvas.getByText('181–200 of 200 users')).toBeVisible()
  unmount()
  const bare = within(mount(<PagesOnly />))
  expect(bare.queryByRole('combobox')).toBeNull()
  expect(bare.queryByText(/users$/)).toBeNull()
  expect(bare.getByRole('button', { name: 'Page 5' })).toHaveAttribute('aria-current', 'page')
})

// pagination::REQ-003/AC-01, pagination::REQ-003/AC-02, from a later page and from page 1 itself
test.each([
  ['page 5', Default],
  ['page 1', FirstPage],
])('reports a chosen page size together with page 1 on %s', async (_, Story) => {
  const reported = spies(Story)
  const canvas = within(mount(<Story />))
  await userEvent.click(canvas.getByRole('combobox', { name: 'Users per page' }))
  const options = within(document.body).getAllByRole('option')
  expect(options.map(option => option.textContent)).toEqual(['10 per page', '20 per page', '50 per page'])
  await userEvent.click(within(document.body).getByRole('option', { name: '50 per page' }))
  expect(reported.size.mock.calls).toEqual([[50]])
  expect(reported.page.mock.calls).toEqual([[1]])
  expect(shown(canvas.getByRole('navigation'))).toEqual(['1*', '2', '3', '4'])
  expect(canvas.getByText('1–50 of 200 users')).toBeVisible()
})

// pagination Failure modes and boundaries: a page outside the list, in Strict Mode, which runs each effect twice on
// mounting, as apps do in development
test.each([
  [12, 10],
  [0, 1],
])('reports page %i of a 10-page list once as page %i and shows that page as current', (page, nearest) => {
  const onPageChange = vi.fn()
  const view = (total: number) => <StrictMode><Pagination aria-label="Pages" previousLabel="Previous" nextLabel="Next"
    pageLabel={n => `Page ${n}`} page={page} pageSize={10} total={total} onPageChange={onPageChange} /></StrictMode>
  const canvas = within(mount(view(100)))
  expect(canvas.getByRole('button', { name: `Page ${nearest}` })).toHaveAttribute('aria-current', 'page')
  rerender(view(100))
  expect(onPageChange.mock.calls).toEqual([[nearest]])
})

// Which way a step's chevron points: from where its stroke starts toward its middle, the tip
function pointsTo(button: HTMLElement) {
  const stroke = button.querySelector('svg path') as SVGPathElement
  const tip = stroke.getPointAtLength(stroke.getTotalLength() / 2).x
  return tip < stroke.getPointAtLength(0).x ? 'left' : 'right'
}

// pagination::REQ-004 and selection-look on the current page, at rest and under the pointer, on a line wide enough for
// every part
test('lays out one line of 28px controls and draws the current page as a chosen choice', async () => {
  await page.viewport(1024, 768)
  const canvas = within(mount(<Default />))
  const range = canvas.getByText('81–100 of 200 users')
  const select = canvas.getByRole('combobox', { name: 'Users per page' })
  const nav = canvas.getByRole('navigation')
  const line = range.parentElement!
  expect(Math.abs(range.getBoundingClientRect().left - line.getBoundingClientRect().left)).toBeLessThan(1)
  expect(Math.abs(nav.getBoundingClientRect().right - line.getBoundingClientRect().right)).toBeLessThan(1)
  expect(select.getBoundingClientRect().right).toBeLessThanOrEqual(nav.getBoundingClientRect().left)
  expect(nav.getBoundingClientRect().top).toBeLessThan(range.getBoundingClientRect().bottom)
  expect(pointsTo(canvas.getByRole('button', { name: 'Previous page' }))).toBe('left')
  expect(pointsTo(canvas.getByRole('button', { name: 'Next page' }))).toBe('right')
  const muted = computed('color', 'var(--muted-foreground)')
  expect(getComputedStyle(range).color).toBe(muted)
  const gap = nav.querySelector('li[aria-hidden="true"]')!
  expect(getComputedStyle(gap).color).toBe(muted)
  for (const button of within(nav).getAllByRole('button')) {
    const box = button.getBoundingClientRect()
    expect(box.height).toBe(28)
    expect(box.width).toBeGreaterThanOrEqual(28)
    expect(Math.abs(box.top - nav.getBoundingClientRect().top)).toBeLessThan(1)
  }
  const current = canvas.getByRole('button', { name: 'Page 5' })
  const neighbour = canvas.getByRole('button', { name: 'Page 6' })
  expect(getComputedStyle(current).color).toBe(computed('color', 'var(--primary-strong)'))
  expect(inEachLook(() => boxLook(current))).toEqual(inEachLook(() => choiceIn('chosen')))
  await userEvent.hover(neighbour)
  expect(getComputedStyle(neighbour).backgroundColor).toBe(computed('color', 'var(--ghost-hover)'))
  expect(neighbour.getBoundingClientRect().left).toBeGreaterThan(current.getBoundingClientRect().right)
  await userEvent.hover(current)
  expect(inEachLook(() => boxLook(current))).toEqual(inEachLook(() => choiceIn('chosen')))
  expect(getComputedStyle(current).color).toBe(computed('color', 'var(--primary-strong)'))
})

// pagination::REQ-004: the trailing group wraps below the range on a narrow line
test('wraps the page controls below the range on a narrow line', () => {
  const canvas = within(mount(<Narrow />))
  const range = canvas.getByText('81–100 of 200 users')
  const nav = canvas.getByRole('navigation')
  expect(nav.getBoundingClientRect().top).toBeGreaterThanOrEqual(range.getBoundingClientRect().bottom)
  expect(nav.getBoundingClientRect().right).toBeLessThanOrEqual(range.parentElement!.getBoundingClientRect().right + 0.5)
})
