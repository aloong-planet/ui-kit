// The SegmentedControl's stories (stories/components-segmented-control.stories.tsx) under a real pointer and keyboard:
// Playwright's, which the browser treats as the user's, so it applies `:hover` and `:focus-visible` as it would for a
// person. Each story is rendered as Storybook renders it, inside the toolbar's ThemeProvider. The last test renders a
// segmented control of its own, as an app would, for what no story shows: a segmented control named by a label on the
// page.
import { SegmentedControl } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-segmented-control.stories'
import { choiceIn, boxLook, inEachLook } from '../stories/support/choice'
import { computed } from '../stories/support/computed'
import { keyboardFocus, shownFocus } from './support/focus'
import { mount, rerender, unmount } from './support/mount'
import { checked, segment } from './support/segmented-control'

const { Default, Disabled } = composeStories(stories, preview)

afterEach(unmount)

// The `onValueChange` the Default story reports to, cleared of what earlier tests recorded on it
function reported() {
  const spy = Default.args.onValueChange
  if (!spy) throw new Error('no onValueChange')
  return vi.mocked(spy).mockClear()
}

const ranges = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const

// components::REQ-005/AC-01 and selection-look::REQ-004/AC-02 under the pointer, in either look: an unselected segment
// takes a choice's ground and border under the pointer and `--foreground` text, while the selected one stays chosen,
// under the pointer as well; at rest a segment has no ground or border, so no line stands between segments
test('an unselected segment under the pointer takes a choice\'s ground, the selected one stays chosen', async () => {
  const canvas = mount(<Default />)
  const day = segment(canvas, 'Day')
  const week = segment(canvas, 'Week')
  const month = segment(canvas, 'Month')
  const transparent = computed('color', 'transparent')
  expect(inEachLook(() => boxLook(month))).toEqual(inEachLook(() => ({ ground: transparent, border: ['1px', transparent], shadow: [] })))
  await userEvent.hover(day)
  expect(inEachLook(() => [boxLook(day), boxLook(week)])).toEqual(inEachLook(() => [choiceIn('hover'), choiceIn('chosen')]))
  expect(getComputedStyle(day).color).toBe(computed('color', 'var(--foreground)'))
  await userEvent.hover(week)
  expect(inEachLook(() => boxLook(week))).toEqual(inEachLook(() => choiceIn('chosen')))
})

// selection-look::REQ-003/AC-02 on a segment: keyboard focus on a segment that is not selected gives it its ground
// under the pointer. The arrow keys select the segment they reach, so the app moves the selection away from the
// focused segment. The pointer is moved off the segment, where an earlier test may have left it, so that the ground
// read is the one keyboard focus gives.
test('keyboard focus on an unselected segment gives it its ground under the pointer', async () => {
  const view = (value: 'day' | 'week' | 'month') => (
    <SegmentedControl aria-label="Range" options={ranges} value={value} onValueChange={() => {}} />
  )
  const canvas = mount(view('week'))
  await userEvent.tab()
  const week = segment(canvas, 'Week')
  expect(document.activeElement).toBe(week)
  rerender(view('day'))
  await userEvent.unhover(week)
  expect({ focused: document.activeElement === week, checked: week.getAttribute('aria-checked'), hovered: week.matches(':hover') }).toEqual({
    focused: true,
    checked: 'false',
    hovered: false,
  })
  expect(inEachLook(() => boxLook(week).ground)).toEqual(inEachLook(() => choiceIn('hover').ground))
})

// components::REQ-005/AC-02 and AC-03: Tab reaches the selected segment, the arrow keys move between segments and
// select the one they reach, and a click selects a segment and deselects the one selected before
test('arrow keys and clicks select a segment and deselect the one before', async () => {
  const onValueChange = reported()
  const canvas = mount(<Default />)
  await userEvent.tab()
  expect(document.activeElement).toBe(segment(canvas, 'Week'))
  await userEvent.keyboard('{ArrowRight}')
  expect({ focused: document.activeElement?.textContent, checked: checked(canvas) }).toEqual({
    focused: 'Month',
    checked: ['Month'],
  })
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
  expect({ focused: document.activeElement?.textContent, checked: checked(canvas) }).toEqual({
    focused: 'Day',
    checked: ['Day'],
  })
  await userEvent.click(segment(canvas, 'Month'))
  expect(checked(canvas)).toEqual(['Month'])
  expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['month', 'week', 'day', 'month'])
})

// components::REQ-005/AC-05: a click on the selected segment, or Space on it, leaves it selected, and the control
// reports no other value
test('activating the selected segment again leaves it selected', async () => {
  const onValueChange = reported()
  const canvas = mount(<Default />)
  const week = segment(canvas, 'Week')
  await userEvent.click(week)
  expect(checked(canvas)).toEqual(['Week'])
  await userEvent.keyboard(' ')
  expect(checked(canvas)).toEqual(['Week'])
  expect(onValueChange.mock.calls.filter(([value]) => value !== 'week')).toEqual([])
})

// components::REQ-001/AC-01 and selection-look::REQ-007: keyboard focus on the segment; focus from the pointer shows
// none
test('keyboard focus outlines the segment, and pointer focus does not', async () => {
  const canvas = mount(<Default />)
  const week = segment(canvas, 'Week')
  await userEvent.tab()
  expect(document.activeElement).toBe(week)
  expect(keyboardFocus(week)).toEqual(shownFocus())
  const day = segment(canvas, 'Day')
  await userEvent.click(day)
  expect(document.activeElement).toBe(day)
  expect(getComputedStyle(day).outlineStyle).toBe('none')
})

// components::REQ-001/AC-02: a disabled segmented control keeps its look under the pointer, and neither a click nor the
// keyboard selects a segment. The pointer is moved onto it whatever lies there, since a disabled control lets the
// pointer through. Tab still reaches its selected segment, announced as disabled: Base UI keeps a disabled radio group
// in the Tab order, so a screen reader user can find it.
test('a disabled segmented control ignores the pointer and cannot be changed by pointer or keyboard', async () => {
  const canvas = mount(<Disabled />)
  const { onValueChange } = Disabled.args
  const day = segment(canvas, 'Day')
  const look = (element: Element) => ({ ...boxLook(element), text: getComputedStyle(element).color })
  const atRest = look(day)
  await userEvent.hover(day, { force: true })
  expect(look(day)).toEqual(atRest)
  await userEvent.click(day, { force: true })
  await userEvent.tab()
  expect(document.activeElement).toBe(segment(canvas, 'Week'))
  await userEvent.keyboard('{ArrowRight}{ArrowLeft} ')
  expect(checked(canvas)).toEqual(['Week'])
  expect(onValueChange).not.toHaveBeenCalled()
})

// components::REQ-005/AC-02 and components::CON-001: a segmented control named by a label on the page, through
// `aria-labelledby`, is announced as a radio group under that label's text
test('a segmented control named with aria-labelledby is announced under the label it points at', () => {
  const canvas = mount(
    <>
      <h2 id="chart-range">Range</h2>
      <SegmentedControl
        aria-labelledby="chart-range"
        options={[
          { value: 'day', label: 'Day' },
          { value: 'week', label: 'Week' },
        ]}
        defaultValue="day"
      />
    </>,
  )
  expect(within(canvas).queryAllByRole('radiogroup', { name: 'Range' }).length).toBe(1)
})
