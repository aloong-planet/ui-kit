// The Tabs' stories (stories/components-tabs.stories.tsx) under a real pointer and keyboard: Playwright's, which the
// browser treats as the user's, so it applies `:hover` and `:focus-visible` as it would for a person. Each story is
// rendered as Storybook renders it, inside the toolbar's ThemeProvider. The last tests render tabs of their own, as an
// app would, for what no story shows: tabs named by a label on the page, and tabs whose tabs the app disables.
import { Tabs } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { useState } from 'react'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-tabs.stories'
import { choiceIn, boxLook, inEachLook } from '../stories/support/choice'
import { computed } from '../stories/support/computed'
import { keyboardFocus, shownFocus } from './support/focus'
import { mount, rerender, unmount } from './support/mount'
import { shown, tab } from './support/tabs'

const { Page, Pill, Disabled } = composeStories(stories, preview)

afterEach(unmount)

// The `onValueChange` the Page story reports to, cleared of what earlier tests recorded on it
function reported() {
  const spy = Page.args.onValueChange
  if (!spy) throw new Error('no onValueChange')
  return vi.mocked(spy).mockClear()
}

function look(element: Element) {
  const style = getComputedStyle(element)
  return { ground: style.backgroundColor, border: style.borderTopColor, text: style.color, weight: style.fontWeight }
}

// components::REQ-013/AC-01 `page` row under the pointer: an unselected tab shows `--foreground` text and keeps its
// ground and border, while the selected one keeps its look
test('an unselected page tab under the pointer shows --foreground text, the selected one keeps its look', async () => {
  const canvas = mount(<Page />)
  const selectedTab = tab(canvas, 'Overview')
  const otherTab = tab(canvas, 'Activity')
  const selectedLook = look(selectedTab)
  await userEvent.hover(otherTab)
  expect(look(otherTab)).toEqual({
    ground: computed('color', 'transparent'),
    border: computed('color', 'transparent'),
    text: computed('color', 'var(--foreground)'),
    weight: '400',
  })
  expect(look(selectedTab)).toEqual(selectedLook)
  await userEvent.hover(selectedTab)
  expect(look(selectedTab)).toEqual(selectedLook)
})

// components::REQ-013/AC-01 `pill` row under the pointer, in either look: an unselected pill is a choice under the
// pointer in `--foreground` text, and the selected one stays chosen, under the pointer as well (selection-look::REQ-001,
// REQ-002)
test('an unselected pill under the pointer takes a choice\'s ground and --foreground text, the selected one stays chosen', async () => {
  const canvas = mount(<Pill />)
  const all = tab(canvas, 'All')
  const open = tab(canvas, 'Open')
  await userEvent.hover(open)
  expect(inEachLook(() => [boxLook(open), boxLook(all)])).toEqual(inEachLook(() => [choiceIn('hover'), choiceIn('chosen')]))
  expect(getComputedStyle(open).color).toBe(computed('color', 'var(--foreground)'))
  await userEvent.hover(all)
  expect(inEachLook(() => boxLook(all))).toEqual(inEachLook(() => choiceIn('chosen')))
})

// selection-look::REQ-003/AC-02 on a pill: keyboard focus on a pill that is not selected gives it its ground under the
// pointer. The arrow keys select the tab they reach, so the app moves the selection away from the focused pill. The
// pointer is moved off the pill, where an earlier test may have left it, so that the look read is the one keyboard
// focus gives.
test('keyboard focus on an unselected pill gives it its ground under the pointer', async () => {
  const pills = [
    { value: 'all', label: 'All', panel: <p>Every conversation.</p> },
    { value: 'open', label: 'Open', panel: <p>The conversations still open.</p> },
  ] as const
  const view = (value: 'all' | 'open') => <Tabs aria-label="Conversations" variant="pill" tabs={pills} value={value} onValueChange={() => {}} />
  const canvas = mount(view('all'))
  await userEvent.tab()
  const all = tab(canvas, 'All')
  expect(document.activeElement).toBe(all)
  rerender(view('open'))
  await userEvent.unhover(all)
  expect({ focused: document.activeElement === all, selected: all.getAttribute('aria-selected'), hovered: all.matches(':hover') }).toEqual({
    focused: true,
    selected: 'false',
    hovered: false,
  })
  expect(inEachLook(() => boxLook(all))).toEqual(inEachLook(() => choiceIn('hover', true)))
})

// components::REQ-013/AC-02 and AC-03: Tab reaches the selected tab, the arrow keys move between the tabs and select
// each one they reach, and the panel below follows; a click selects a tab too, and the tabs report each change
test('the arrow keys and clicks select a tab and show its panel', async () => {
  const onValueChange = reported()
  const canvas = mount(<Page />)
  await userEvent.tab()
  expect(document.activeElement).toBe(tab(canvas, 'Overview'))
  await userEvent.keyboard('{ArrowRight}')
  expect({ focused: document.activeElement?.textContent, ...shown(canvas) }).toEqual({
    focused: 'Activity12',
    selected: ['Activity12'],
    panels: ['Three of them are still open.'],
  })
  await userEvent.keyboard('{ArrowRight}{ArrowLeft}{ArrowLeft}')
  expect({ focused: document.activeElement?.textContent, ...shown(canvas) }).toEqual({
    focused: 'Overview',
    selected: ['Overview'],
    panels: ['Twelve conversations this week.'],
  })
  await userEvent.click(tab(canvas, 'Settings'))
  expect(shown(canvas)).toEqual({ selected: ['Settings'], panels: ['The project is shared with two members.'] })
  expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['activity', 'settings', 'activity', 'overview', 'settings'])
})

// components::REQ-013/AC-03 on tabs that hold their own selection, given no `onValueChange`: a click selects a tab and
// its panel shows below the row
test('a click selects a tab of uncontrolled tabs and shows its panel', async () => {
  const canvas = mount(<Pill />)
  await userEvent.click(tab(canvas, 'Open'))
  expect(shown(canvas)).toEqual({ selected: ['Open3'], panels: ['The conversations still open.'] })
})

// components::REQ-001/AC-01 and selection-look::REQ-007: keyboard focus on the tab, and on the panel when Tab moves on
// to it; focus from the pointer shows none
test('keyboard focus outlines a tab and the panel, and pointer focus does not', async () => {
  const canvas = mount(<Page />)
  await userEvent.tab()
  expect(keyboardFocus(tab(canvas, 'Overview'))).toEqual(shownFocus())
  await userEvent.tab()
  const panel = canvas.querySelector('[role="tabpanel"]')
  expect(document.activeElement).toBe(panel)
  expect(panel && keyboardFocus(panel)).toEqual(shownFocus())
  const activity = tab(canvas, 'Activity')
  await userEvent.click(activity)
  expect(document.activeElement).toBe(activity)
  expect(getComputedStyle(activity).outlineStyle).toBe('none')
})

// components::REQ-013/AC-04 and components::REQ-001/AC-02: the arrow keys reach a disabled tab without selecting it,
// and it keeps its look under the pointer and takes no click. The pointer is moved onto it whatever lies there, since
// a disabled tab lets the pointer through.
test('a disabled tab is reached by the arrow keys without being selected, and ignores the pointer', async () => {
  const canvas = mount(<Disabled />)
  const { onValueChange } = Disabled.args
  if (!onValueChange) throw new Error('no onValueChange')
  const settings = tab(canvas, 'Settings')
  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}{ArrowRight}')
  expect({ focused: document.activeElement, ...shown(canvas) }).toEqual({
    focused: settings,
    selected: ['Activity12'],
    panels: ['Three of them are still open.'],
  })
  const atRest = look(settings)
  await userEvent.hover(settings, { force: true })
  expect(look(settings)).toEqual(atRest)
  await userEvent.click(settings, { force: true })
  expect(shown(canvas).selected).toEqual(['Activity12'])
  expect(vi.mocked(onValueChange).mock.calls.map(([value]) => value)).toEqual(['activity'])
})

const project = [
  { value: 'overview', label: 'Overview', panel: 'Overview panel' },
  { value: 'activity', label: 'Activity', panel: 'Activity panel' },
]

// components::REQ-013/AC-02 and components::CON-001: tabs named by a label on the page, through `aria-labelledby`, are
// announced as a tab list under that label's text
test('tabs named with aria-labelledby are announced under the label it points at', () => {
  const canvas = mount(
    <>
      <h2 id="project-sections">Sections</h2>
      <Tabs aria-labelledby="project-sections" tabs={project} defaultValue="overview" />
    </>,
  )
  expect(within(canvas).queryAllByRole('tablist', { name: 'Sections' }).length).toBe(1)
})

// Uncontrolled tabs, opening on Activity, whose app disables and enables again either every tab or only the selected
// one with a button of its own
function Disabling({ which, onValueChange }: { which: 'every' | 'selected'; onValueChange: (value: string) => void }) {
  const [disabled, setDisabled] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setDisabled(!disabled)}>
        Switch
      </button>
      <Tabs
        aria-label="Project"
        tabs={project.map((each) => ({ ...each, disabled: disabled && (which === 'every' || each.value === 'activity') }))}
        defaultValue="activity"
        onValueChange={onValueChange}
      />
    </>
  )
}

// components::REQ-013: tabs always have a selected value. A disabled selected tab stays selected with its panel showing,
// whether the other tabs are disabled with it or not, and once the tabs are enabled again; the tabs report no change,
// since neither the user nor the app made one
test.each([
  { disabling: 'every tab', which: 'every' as const },
  { disabling: 'only the selected tab', which: 'selected' as const },
])('uncontrolled tabs keep their selected tab and its panel while $disabling is disabled, and after', async ({ which }) => {
  const onValueChange = vi.fn()
  const canvas = mount(<Disabling which={which} onValueChange={onValueChange} />)
  const button = within(canvas).getByRole('button', { name: 'Switch' })
  const before = shown(canvas)
  await userEvent.click(button)
  const whileDisabled = shown(canvas)
  await userEvent.click(button)
  const activity = { selected: ['Activity'], panels: ['Activity panel'] }
  expect({ before, whileDisabled, after: shown(canvas), reported: onValueChange.mock.calls }).toEqual({
    before: activity,
    whileDisabled: activity,
    after: activity,
    reported: [],
  })
})
