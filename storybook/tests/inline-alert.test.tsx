// Speech timing and the words spoken during reading require a live Safari/VoiceOver trial.
import { Alert, ThemeProvider, type AlertProps, type Mode, type Theme } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { act } from 'react'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-alert.stories'
import { computed } from '../stories/support/computed'
import { mount, rerender, unmount } from './support/mount'

const { Narrow } = composeStories(stories, preview)

afterEach(() => {
  unmount()
  vi.useRealTimers()
})

// The entry that holds a message's text: its ground, with the mark before the text (inline-alert::REQ-003/AC-04)
function entryOf(text: HTMLElement): HTMLElement {
  if (!text.parentElement) throw new Error('the message has no entry')
  return text.parentElement
}

test('an empty styled log leaves the retry button clickable and receives the first message in place', async () => {
  const retry = vi.fn()
  const view = (messages: AlertProps['messages']) => <>
    <Alert aria-label="Errors" className="w-48 border bg-error p-4" messages={messages} />
    <button onClick={retry}>Retry</button>
  </>
  const canvas = within(mount(view([])))
  const log = canvas.getByRole('log', { name: 'Errors' })
  const button = canvas.getByRole('button', { name: 'Retry' })
  const { x, y, width, height } = button.getBoundingClientRect()
  expect(document.elementFromPoint(x + width / 2, y + height / 2)).toBe(button)
  await userEvent.click(button)
  expect(retry).toHaveBeenCalledOnce()
  expect(log.getBoundingClientRect().height).toBe(0)
  rerender(view([{ id: 'save', text: 'Could not save.' }]))
  expect(log.getBoundingClientRect().width).toBe(192)
  expect(canvas.getByRole('log', { name: 'Errors' })).toBe(log)
  expect(within(log).getByText('Could not save.')).toBeVisible()
})

test('an addition preserves earlier entries and equal texts keep their individual identity', () => {
  const view = (messages: AlertProps['messages']) => <>
    <h2 id="save-errors">Failed operations</h2>
    <Alert aria-labelledby="save-errors" messages={messages} />
  </>
  const first = { id: 'a', text: '<b>Retry</b>' }
  const second = { id: 'b', text: 'Offline' }
  const repeat = { ...first, id: 'c' }
  const canvas = within(mount(view([first, second])))
  const log = canvas.getByRole('log', { name: 'Failed operations' })
  expect(log.getAttribute('aria-live')).toBe('polite')
  expect(log.getAttribute('aria-relevant')).toBe('additions')
  expect(log.getAttribute('aria-atomic')).toBe('false')
  const original = within(log).getByText('<b>Retry</b>')
  const offline = within(log).getByText('Offline')
  const observer = new MutationObserver(() => {})
  observer.observe(log, { childList: true, subtree: true, characterData: true })
  rerender(view([first, second, repeat]))
  const changes = observer.takeRecords()
  observer.disconnect()
  const copies = within(log).getAllByText('<b>Retry</b>')
  expect(copies).toHaveLength(2)
  expect(copies[0]).toBe(original)
  expect(original).toBeVisible()
  expect(offline).toBeVisible()
  expect(copies[1]).toBeVisible()
  expect(log.textContent).toBe('<b>Retry</b>Offline<b>Retry</b>')
  expect(log.querySelector('b')).toBeNull()
  expect(changes.flatMap(change => Array.from(change.removedNodes))).toEqual([])
  expect(changes.flatMap(change => Array.from(change.addedNodes)).map(node => node.textContent)).toEqual(['<b>Retry</b>'])
  rerender(view([repeat, second]))
  expect(within(log).getByText('<b>Retry</b>')).toBe(copies[1])
  expect(within(log).getByText('Offline')).toBe(offline)
  expect(log.textContent).toBe('<b>Retry</b>Offline')
})

test('the page keeps its focus and messages stay in flow until cleared, including after a retry', async () => {
  const retry = vi.fn()
  const view = (messages: AlertProps['messages']) => <div className="grid gap-2">
    <p>Draft</p>
    <Alert aria-label="Errors" messages={messages} />
    <button onClick={retry}>Retry</button>
  </div>
  const canvas = within(mount(view([])))
  const button = canvas.getByRole('button', { name: 'Retry' })
  const log = canvas.getByRole('log', { name: 'Errors' })
  const top = button.getBoundingClientRect().top
  expect(top - canvas.getByText('Draft').getBoundingClientRect().bottom).toBe(8)
  await userEvent.tab()
  expect(document.activeElement).toBe(button)
  vi.useFakeTimers()
  rerender(view([{ id: 'fail', text: 'Save failed.' }]))
  await act(async () => { await vi.advanceTimersByTimeAsync(60000) })
  vi.useRealTimers()
  expect(within(log).getByText('Save failed.')).toBeVisible()
  expect(button.getBoundingClientRect().top).toBeGreaterThan(top)
  expect(document.activeElement).toBe(button)
  await userEvent.keyboard('{Enter}')
  expect(retry).toHaveBeenCalledTimes(1)
  rerender(view([]))
  expect(button.getBoundingClientRect().top).toBe(top)
  expect(log.textContent).toBe('')
  rerender(view([{ id: 'again', text: 'Retry failed.' }]))
  expect(within(log).getByText('Retry failed.')).toBeVisible()
  expect(document.activeElement).toBe(button)
})

test('messages in the narrow story preserve line breaks, wrap long words and stay eight pixels apart', () => {
  const canvas = within(mount(<Narrow />))
  const log = canvas.getByRole('log', { name: 'Save errors' })
  const text = within(log).getByText(/^Upload failed/)
  const first = entryOf(text)
  const second = entryOf(within(log).getByText('Could not retry the upload.'))
  const bounds = log.getBoundingClientRect()
  expect(bounds.width).toBe(192)
  expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBe(8)
  const style = getComputedStyle(first)
  expect([style.fontSize, style.borderRadius, style.borderWidth, style.borderStyle, style.padding, style.boxShadow])
    .toEqual(['12.5px', '14px', '0px', 'solid', '9px 13px', 'none'])
  expect(log.querySelector('button, [role="button"]')).toBeNull()
  // The mark before the text, on its first line
  const mark = first.querySelector('svg')
  if (!mark) throw new Error('no mark before the message')
  const markBox = mark.getBoundingClientRect()
  expect([mark.getAttribute('aria-hidden'), markBox.width, markBox.height, text.getBoundingClientRect().left - markBox.right]).toEqual(['true', 16, 16, 8])
  expect(Math.abs(markBox.top + 8 - (text.getBoundingClientRect().top + parseFloat(getComputedStyle(text).lineHeight) / 2))).toBeLessThan(1)
  const range = document.createRange()
  range.selectNodeContents(text)
  const lines = Array.from(range.getClientRects())
  expect(new Set(lines.map(line => line.top)).size).toBeGreaterThanOrEqual(3)
  expect(style.whiteSpace).toBe('pre-wrap')
  for (const line of lines) expect(line.right).toBeLessThanOrEqual(bounds.right - 13)
})

test('existing messages take the active theme\'s colours immediately when the theme changes', () => {
  const view = (theme: Theme, mode: Mode) => <ThemeProvider theme={theme} mode={mode}>
    <Alert aria-label="Errors" messages={[{ id: 'save', text: 'Offline' }]} />
  </ThemeProvider>
  const canvas = within(mount(view('purple', 'light')))
  const entry = entryOf(canvas.getByText('Offline'))
  for (const theme of ['purple', 'blue', 'amber', 'green'] as const) {
    for (const mode of ['light', 'dark', 'system'] as const) {
      rerender(view(theme, mode))
      const style = getComputedStyle(entry)
      const mark = entry.querySelector('svg')
      if (!mark) throw new Error('no mark before the message')
      expect(style.backgroundColor).toBe(computed('color', 'var(--notice)'))
      expect(style.color).toBe(computed('color', 'var(--foreground)'))
      expect(getComputedStyle(mark).color).toBe(computed('color', 'var(--error-mark)'))
      expect(style.transitionDuration).toBe('0s')
    }
  }
})
