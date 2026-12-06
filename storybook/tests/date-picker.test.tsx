// The DatePicker under a real pointer and keyboard: Playwright's, which the browser treats as the user's, so it applies
// `:hover` and `:focus-visible` as it would for a person. Each test renders a date picker of its own, as an app would,
// styled by Storybook's stylesheet, which is written as a consumer app's; the scroll and resize tests render the
// InScrollingArea story.
// Gap: a dropdown whose list is open while the pointer is elsewhere (selection-look, the boundary on a dropdown while
// its list is open): the tests open the list with a click, and while it is open a pointer move does not reach the page,
// so the dropdown stays under the pointer. A test that opens the list from the keyboard would reach it.
// Gap: what a screen reader actually says, and when, needs a live VoiceOver trial; these tests check the semantics a
// screen reader announces from (the dialog's name, each day's name, `aria-selected`, `aria-current`).
// Gap: that the month's number behind the days (date-picker::REQ-006/AC-11) is painted above the popup's ground rather
// than hidden under it is seen on the screenshots, not tested; a test of it would read the screenshot's pixels.
import { DatePicker } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import '../src/styles.css'
import { afterEach, expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-date-picker.stories'
import { boxLook, cast, inEachLook, triggerIn } from '../stories/support/choice'
import { computed } from '../stories/support/computed'
import { calendar, days, isOpen, monthButton, shownMonth } from '../stories/support/date-picker'
import { frames } from '../stories/support/frames'
import { keyboardFocus, shownFocus } from './support/focus'
import { mount, rerender, unmount } from './support/mount'

const { InScrollingArea } = composeStories(stories, preview)

const viewport = { width: window.innerWidth, height: window.innerHeight }

afterEach(async () => {
  unmount()
  window.scrollTo(0, 0)
  await page.viewport(viewport.width, viewport.height)
})

const labels = { popup: 'Choose a day', previousMonth: 'Previous month', nextMonth: 'Next month', year: 'Year', month: 'Month', today: 'Today' }
// What every picker here is given unless a test says otherwise
const base = { label: 'Pick a day', locale: 'en-US', labels, fromYear: 2020, toYear: 2027 }

function opener(canvas: HTMLElement): HTMLElement {
  return within(canvas).getByRole('button', { name: 'Pick a day' })
}

async function open(canvas: HTMLElement): Promise<HTMLElement> {
  await userEvent.click(opener(canvas))
  return calendar()
}

// A day's button by its accessible name
function day(surface: HTMLElement, name: string): HTMLButtonElement {
  return within(surface).getByRole('button', { name })
}

// The button of day `n` of the month shown, not of the months before and after
function ownDay(surface: HTMLElement, n: number): HTMLButtonElement {
  const found = [...surface.querySelectorAll<HTMLElement>('[role="gridcell"]:not([data-outside]) button')].filter(
    (button) => button.textContent === String(n),
  )
  if (found.length !== 1) throw new Error(`${found.length} buttons for day ${n}`)
  return found[0] as HTMLButtonElement
}

// The names of the days marked selected
function selectedDays(surface: HTMLElement): (string | null)[] {
  return [...surface.querySelectorAll('[role="gridcell"][aria-selected="true"] button')].map((button) => button.getAttribute('aria-label'))
}

const focusedName = () => document.activeElement?.getAttribute('aria-label') ?? null

// The year, month (1 to 12), day, and the time of day of a `Date` in the browser's time zone
const parts = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds()]
const reported = (spy: ReturnType<typeof vi.fn<(day: Date) => void>>) => spy.mock.calls.map(([chosen]) => parts(chosen))

// date-picker::REQ-002/AC-01: a press on the trigger opens the popup and a second press closes it; Enter and Space on
// the trigger open it. date-picker::REQ-004/AC-01, AC-07: a press on a day reports it at its local midnight, closes the
// popup and moves the focus to the trigger.
test('a press on the trigger opens and closes the popup, the keys open it, and a press on a day chooses it', async () => {
  const onValueChange = vi.fn<(day: Date) => void>()
  const canvas = mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 10)} onValueChange={onValueChange} />)
  const trigger = opener(canvas)
  await open(canvas)
  await userEvent.click(trigger)
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  for (const key of ['{Enter}', ' ']) {
    trigger.focus()
    await userEvent.keyboard(key)
    await calendar()
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(isOpen()).toBe(false))
  }
  const surface = await open(canvas)
  await userEvent.click(day(surface, 'Wednesday, December 16, 2026'))
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect({ reported: reported(onValueChange), focused: document.activeElement === trigger }).toEqual({
    reported: [[2026, 12, 16, 0, 0, 0, 0]],
    focused: true,
  })
})

// date-picker::REQ-004/AC-01, Failure modes "a press on the selected day": the current day, selected because the app
// gave no day, is reported when pressed, and the popup closes
test('a press on the selected day reports it again and closes the popup', async () => {
  const onValueChange = vi.fn<(day: Date) => void>()
  const today = new Date()
  const canvas = mount(<DatePicker {...base} toYear={today.getFullYear()} onValueChange={onValueChange} />)
  await userEvent.click(ownDay(await open(canvas), today.getDate()))
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect(reported(onValueChange)).toEqual([[today.getFullYear(), today.getMonth() + 1, today.getDate(), 0, 0, 0, 0]])
})

// date-picker::REQ-004/AC-01 by keyboard: Enter and Space on the focused day choose it
test.each([
  ['Enter', '{Enter}'],
  ['Space', ' '],
])('%s on the focused day chooses it', async (_, key) => {
  const onValueChange = vi.fn<(day: Date) => void>()
  const canvas = mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} onValueChange={onValueChange} />)
  opener(canvas).focus()
  await userEvent.keyboard('{Enter}')
  await calendar()
  await userEvent.keyboard(`{ArrowRight}${key}`)
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect({ reported: reported(onValueChange), focused: document.activeElement === opener(canvas) }).toEqual({
    reported: [[2026, 12, 17, 0, 0, 0, 0]],
    focused: true,
  })
})

// date-picker::REQ-004/AC-08, AC-07: the clock passes midnight between the opening and the press; by the pointer while
// another month is shown, and by Enter or Space after Shift+Tab twice from the grid's day, past the next-month button,
// while the current day is the selected one
test.each([
  ['the pointer, January shown', 'pointer', new Date(2026, 0, 5)],
  ['Shift+Tab and Enter, the current day selected', '{Enter}', new Date(2026, 11, 16)],
  ['Shift+Tab and Space, the current day selected', ' ', new Date(2026, 11, 16)],
] as const)('the today button chooses the current day by %s', async (_, by, selected) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(2026, 11, 16, 23, 59))
    const onValueChange = vi.fn<(day: Date) => void>()
    const canvas = mount(<DatePicker {...base} defaultValue={selected} onValueChange={onValueChange} />)
    const surface = await open(canvas)
    vi.setSystemTime(new Date(2026, 11, 17, 0, 1))
    const button = within(surface).getByRole('button', { name: 'Today' })
    if (by === 'pointer') {
      await userEvent.click(button)
    } else {
      await userEvent.keyboard('{Shift>}{Tab}{Tab}{/Shift}')
      if (document.activeElement !== button) throw new Error('Shift+Tab from the grid did not reach the today button')
      await userEvent.keyboard(by)
    }
    await vi.waitFor(() => expect(isOpen()).toBe(false))
    expect({ reported: reported(onValueChange), focused: document.activeElement === opener(canvas) }).toEqual({
      reported: [[2026, 12, 16, 0, 0, 0, 0]],
      focused: true,
    })
  } finally {
    vi.useRealTimers()
  }
})

// date-picker::REQ-004/AC-08 and the failure mode "The current day outside `fromYear` to `toYear`", wired to the
// button: years that end before the current day's. The rule's cases are in packages/ui/tests/date-picker-today.test.ts.
test('the today button is disabled when the years given end before the current day', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(2026, 11, 16, 12))
    const surface = await open(mount(<DatePicker {...base} fromYear={2020} toYear={2025} />))
    expect(within(surface).getByRole<HTMLButtonElement>('button', { name: 'Today' }).disabled).toBe(true)
  } finally {
    vi.useRealTimers()
  }
})

// date-picker::REQ-002/AC-04 and REQ-006/AC-05: six rows of seven 28px days in December of `toYear`, whose last row
// holds only days after it, which the popup does not show (date-picker::REQ-003/AC-04)
test('the grid keeps six rows of days in the last month of the years given', async () => {
  const surface = await open(mount(<DatePicker {...base} fromYear={2000} toYear={2010} defaultValue={new Date(2010, 11, 31)} />))
  const rows = [...surface.querySelectorAll('tr')].filter((row) => row.querySelector('[role="gridcell"]'))
  expect(rows.map((row) => [row.querySelectorAll('[role="gridcell"]').length, row.getBoundingClientRect().height])).toEqual(
    Array(6).fill([7, 28]),
  )
})

// date-picker::REQ-002/AC-06: Esc closes the popup with the focus back on the trigger; a click outside closes it and
// reaches what it lands on, once
test('Esc closes the popup onto the trigger, and a click outside closes it and acts on what it lands on', async () => {
  const onClick = vi.fn()
  const onValueChange = vi.fn<(day: Date) => void>()
  const canvas = mount(
    <div className="flex gap-3">
      <DatePicker {...base} defaultValue={new Date(2026, 11, 16)} onValueChange={onValueChange} />
      <button type="button" onClick={onClick}>
        Count
      </button>
    </div>,
  )
  await open(canvas)
  await userEvent.keyboard('{Escape}')
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect(document.activeElement).toBe(opener(canvas))
  await open(canvas)
  await userEvent.click(within(canvas).getByRole('button', { name: 'Count' }))
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect({ clicks: onClick.mock.calls.length, reported: onValueChange.mock.calls.length }).toEqual({ clicks: 1, reported: 0 })
})

// date-picker::REQ-002/AC-07: Tab and Shift+Tab, pressed more times than the popup has controls, keep the focus among
// its six: the two month buttons, the two dropdowns, the grid's focused day and the today button. The clock is set
// within the years given, where the today button can be pressed (date-picker::REQ-004/AC-08).
test.each([
  ['Tab', '{Tab}'],
  ['Shift+Tab', '{Shift>}{Tab}{/Shift}'],
])('%s keeps the focus inside the open popup', async (_, key) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(2026, 11, 16, 12))
    const canvas = mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} />)
    const surface = await open(canvas)
    const reached = new Set<Element>()
    for (let press = 0; press < 8; press++) {
      await userEvent.keyboard(key)
      const focused = document.activeElement
      if (!focused || !surface.contains(focused)) throw new Error(`the focus left the popup on press ${press + 1}`)
      reached.add(focused)
    }
    expect([...reached].map((element) => element.getAttribute('aria-label') ?? element.textContent).sort()).toEqual(
      ['Month', 'Next month', 'Previous month', 'Today', 'Wednesday, December 16, 2026', 'Year'].sort(),
    )
  } finally {
    vi.useRealTimers()
  }
})

// date-picker::REQ-003/AC-02, AC-06: the next- and previous-month buttons show the month after and before; in the
// grid, PageDown and PageUp, and Shift+→ and Shift+←, move a month, and Shift+PageDown and Shift+PageUp, and Shift+↓
// and Shift+↑, a year
test('the month buttons and the page keys show the months and years before and after', async () => {
  const canvas = mount(<DatePicker {...base} toYear={2030} defaultValue={new Date(2026, 11, 16)} />)
  // The popup opens with the focus on the selected day, in the grid
  const surface = await open(canvas)
  const months = [shownMonth(surface)]
  const keys = [
    '{PageDown}',
    '{Shift>}{PageDown}{/Shift}',
    '{PageUp}',
    '{Shift>}{PageUp}{/Shift}',
    '{Shift>}{ArrowRight}{/Shift}',
    '{Shift>}{ArrowDown}{/Shift}',
    '{Shift>}{ArrowLeft}{/Shift}',
    '{Shift>}{ArrowUp}{/Shift}',
  ]
  for (const key of keys) {
    await userEvent.keyboard(key)
    months.push(shownMonth(surface))
  }
  await userEvent.click(monthButton(surface, 'Next month'))
  months.push(shownMonth(surface))
  await userEvent.click(monthButton(surface, 'Previous month'))
  months.push(shownMonth(surface))
  expect(months).toEqual([
    'December 2026',
    'January 2027',
    'January 2028',
    'December 2027',
    'December 2026',
    'January 2027',
    'January 2028',
    'December 2027',
    'December 2026',
    'January 2027',
    'December 2026',
  ])
})

// date-picker::REQ-003/AC-03, AC-04: the year dropdown lists the years given, earliest first, and the month dropdown the
// twelve months; choosing either shows that month and leaves the popup open; the previous-month button does nothing on
// January of the first year and the next-month button nothing on December of the last, both announced as disabled and,
// by components::REQ-001/AC-02, faded to 45% with no wash under the pointer
test('the dropdowns jump to a year and a month within the years given, where the month buttons stop', async () => {
  const canvas = mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} />)
  const surface = await open(canvas)
  const year = within(surface).getByRole<HTMLSelectElement>('combobox', { name: 'Year' })
  const month = within(surface).getByRole<HTMLSelectElement>('combobox', { name: 'Month' })
  expect({
    years: [...year.options].map((option) => option.textContent),
    months: [...month.options].map((option) => option.textContent),
  }).toEqual({
    years: ['2020', '2021', '2022', '2023', '2024', '2025', '2026', '2027'],
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  })
  await userEvent.selectOptions(year, '2021')
  expect({ open: isOpen(), shown: shownMonth(surface) }).toEqual({ open: true, shown: 'December 2021' })
  await userEvent.selectOptions(year, '2020')
  await userEvent.selectOptions(month, '0')
  // A month button at the end of the years: what a press shows, how it is announced, and its look under the pointer
  const stopped = async (button: HTMLElement) => {
    await userEvent.click(button, { force: true })
    await userEvent.hover(button, { force: true })
    const style = getComputedStyle(button)
    return { shown: shownMonth(surface), disabled: button.getAttribute('aria-disabled'), look: [style.opacity, style.backgroundColor] }
  }
  const first = await stopped(monthButton(surface, 'Previous month'))
  await userEvent.selectOptions(year, '2027')
  await userEvent.selectOptions(month, '11')
  const last = await stopped(monthButton(surface, 'Next month'))
  const faded = ['0.45', computed('color', 'transparent')]
  expect({ first, last, open: isOpen() }).toEqual({
    first: { shown: 'January 2020', disabled: 'true', look: faded },
    last: { shown: 'December 2027', disabled: 'true', look: faded },
    open: true,
  })
})

// date-picker::REQ-003/AC-07: Enter on the previous-month button on February of the first year shows January and
// disables the button under the focus, which keeps the focus, is announced as disabled, and stays where Tab and
// Shift+Tab reach it. The clock is set within the years given, where the today button, next in the Tab order, can be
// pressed (date-picker::REQ-004/AC-08).
test('a month button that becomes disabled under the focus keeps it and stays in the Tab order', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(2026, 11, 16, 12))
    const canvas = mount(<DatePicker {...base} defaultMonth={new Date(2020, 1, 1)} defaultValue={null} />)
    const surface = await open(canvas)
    const previous = monthButton(surface, 'Previous month')
    previous.focus()
    await userEvent.keyboard('{Enter}')
    const after = { shown: shownMonth(surface), focused: focusedName(), disabled: previous.getAttribute('aria-disabled') }
    await userEvent.keyboard('{Tab}')
    const next = document.activeElement?.textContent
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect({ after, next, back: focusedName() }).toEqual({
      after: { shown: 'January 2020', focused: 'Previous month', disabled: 'true' },
      next: 'Today',
      back: 'Previous month',
    })
  } finally {
    vi.useRealTimers()
  }
})

// date-picker::REQ-003/AC-01, AC-05 as the popup opens: `defaultMonth` comes before the selected day, and May 2019,
// before the first year, opens January 2020
test('the popup opens on defaultMonth, brought within the years given', async () => {
  const canvas = mount(<DatePicker {...base} defaultMonth={new Date(2019, 4, 1)} defaultValue={new Date(2023, 2, 8)} />)
  expect(shownMonth(await open(canvas))).toBe('January 2020')
})

// date-picker::REQ-004/AC-02: with `value`, the app's day is selected, none with `null`, and the picker keeps showing
// the app's day after reporting another until the app passes it
test('a picker given a value shows the app\'s day selected until the app passes another', async () => {
  const onValueChange = vi.fn<(day: Date) => void>()
  const picker = (value: Date | null) => <DatePicker {...base} defaultMonth={new Date(2026, 11, 1)} value={value} onValueChange={onValueChange} />
  const canvas = mount(picker(null))
  const selected = [selectedDays(await open(canvas))]
  await userEvent.keyboard('{Escape}')
  rerender(picker(new Date(2026, 11, 16)))
  const surface = await open(canvas)
  selected.push(selectedDays(surface))
  await userEvent.click(day(surface, 'Friday, December 18, 2026'))
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  selected.push(selectedDays(await open(canvas)))
  await userEvent.keyboard('{Escape}')
  rerender(picker(new Date(2026, 11, 18)))
  selected.push(selectedDays(await open(canvas)))
  expect({ selected, reported: reported(onValueChange) }).toEqual({
    selected: [[], ['Wednesday, December 16, 2026'], ['Wednesday, December 16, 2026'], ['Friday, December 18, 2026']],
    reported: [[2026, 12, 18, 0, 0, 0, 0]],
  })
})

// date-picker::REQ-004/AC-03: without `value`, the picker starts at the current day when given no `defaultValue`, at
// none with `defaultValue` `null`, and keeps the day chosen
test('a picker without a value starts at the current day or at none, and keeps the day chosen', async () => {
  const today = new Date()
  // A day of the current month other than the current day
  const other = today.getDate() === 1 ? 2 : 1
  const canvas = mount(<DatePicker {...base} toYear={today.getFullYear()} />)
  let surface = await open(canvas)
  const atFirst = selectedDays(surface).map(() => ownDay(surface, today.getDate()).closest('[aria-selected="true"]') !== null)
  await userEvent.click(ownDay(surface, other))
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  surface = await open(canvas)
  const chosen = { count: selectedDays(surface).length, isOther: ownDay(surface, other).closest('[aria-selected="true"]') !== null }
  await userEvent.keyboard('{Escape}')
  unmount()
  const none = selectedDays(await open(mount(<DatePicker {...base} toYear={today.getFullYear()} defaultValue={null} />)))
  expect({ atFirst, chosen, none }).toEqual({ atFirst: [true], chosen: { count: 1, isOther: true }, none: [] })
})

// date-picker::REQ-004/AC-07: the current day is the browser's date when the popup opens, not when the picker was put on
// the page or last opened: a picker left on the page past midnight marks and focuses the new day
test('the current day is the date when the popup opens', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(2026, 11, 16, 23, 59))
    const canvas = mount(<DatePicker {...base} defaultValue={null} />)
    const current = (surface: HTMLElement) => [surface.querySelector('[aria-current="date"]')?.getAttribute('aria-label'), focusedName()]
    const before = current(await open(canvas))
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(isOpen()).toBe(false))
    vi.setSystemTime(new Date(2026, 11, 17, 0, 1))
    const after = current(await open(canvas))
    expect({ before, after }).toEqual({
      before: ['Wednesday, December 16, 2026', 'Wednesday, December 16, 2026'],
      after: ['Thursday, December 17, 2026', 'Thursday, December 17, 2026'],
    })
  } finally {
    vi.useRealTimers()
  }
})

// date-picker::REQ-004/AC-04: on opening, the focus goes to the selected day in the month shown, otherwise the current
// day, otherwise the first day of the month
test('on opening, the focus goes to the selected day, else the current day, else the first of the month', async () => {
  const today = new Date()
  const other = today.getDate() === 1 ? 2 : 1
  const selected = new Date(today.getFullYear(), today.getMonth(), other)
  // Each picker, and the day of its month shown that should take the focus
  const cases = [
    [<DatePicker {...base} toYear={today.getFullYear()} defaultValue={selected} />, other],
    [<DatePicker {...base} toYear={today.getFullYear()} defaultValue={null} />, today.getDate()],
    [<DatePicker {...base} defaultMonth={new Date(2023, 2, 1)} defaultValue={null} />, 1],
  ] as const
  const focused: boolean[] = []
  for (const [picker, expected] of cases) {
    const surface = await open(mount(picker))
    focused.push(document.activeElement === ownDay(surface, expected))
    unmount()
  }
  expect(focused).toEqual([true, true, true])
})

// date-picker::REQ-004/AC-05 and Failure modes "the arrow keys past the first or last day": the arrows move a day and
// a week, Home and End to the week's Monday and Sunday, across into the next month; on the last and on the first day
// the popup can show, the focus stays. date-picker::REQ-003/AC-04 by the keyboard: the page keys show no month after
// December of `toYear` or before January of `fromYear`, and the days of the year after or before, in the last and first
// rows, are not offered.
test('the arrow keys, Home and End move the focus across the days and stop at the last and the first day', async () => {
  const canvas = mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} />)
  const surface = await open(canvas)
  const moves: (string | null)[] = []
  for (const key of ['{ArrowRight}', '{ArrowDown}', '{Home}', '{End}', '{ArrowLeft}', '{ArrowUp}']) {
    await userEvent.keyboard(key)
    moves.push(focusedName())
  }
  await userEvent.click(day(surface, 'Thursday, December 31, 2026'))
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  const across = await open(canvas)
  await userEvent.keyboard('{ArrowRight}')
  moves.push(focusedName(), shownMonth(across))
  await userEvent.keyboard('{Escape}')
  unmount()
  // The days offered that fall in `year`
  const offered = (surface: HTMLElement, year: number) => days(surface).filter((button) => button.getAttribute('aria-label')?.endsWith(`, ${year}`)).length
  const last = await open(mount(<DatePicker {...base} defaultValue={new Date(2027, 11, 31)} />))
  await userEvent.keyboard('{ArrowRight}{ArrowDown}{PageDown}{Shift>}{PageDown}{/Shift}')
  moves.push(focusedName(), shownMonth(last), `${offered(last, 2028)} days of 2028`)
  await userEvent.keyboard('{Escape}')
  unmount()
  const first = await open(mount(<DatePicker {...base} defaultValue={new Date(2020, 0, 1)} />))
  await userEvent.keyboard('{ArrowLeft}{ArrowUp}{PageUp}{Shift>}{PageUp}{/Shift}')
  moves.push(focusedName(), shownMonth(first), `${offered(first, 2019)} days of 2019`)
  expect(moves).toEqual([
    'Thursday, December 17, 2026',
    'Thursday, December 24, 2026',
    'Monday, December 21, 2026',
    'Sunday, December 27, 2026',
    'Saturday, December 26, 2026',
    'Saturday, December 19, 2026',
    'Friday, January 1, 2027',
    'January 2027',
    'Friday, December 31, 2027',
    'December 2027',
    '0 days of 2028',
    'Wednesday, January 1, 2020',
    'January 2020',
    '0 days of 2019',
  ])
})

// date-picker::REQ-004/AC-06: December 2026, weeks from Monday, opens with Monday 30 November, which is chosen like
// the month's own days
test('a day of the month before, in the first row, can be chosen', async () => {
  const onValueChange = vi.fn<(day: Date) => void>()
  const canvas = mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} onValueChange={onValueChange} />)
  const first = days(await open(canvas))[0]
  expect(first.getAttribute('aria-label')).toBe('Monday, November 30, 2026')
  await userEvent.click(first)
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect(reported(onValueChange)).toEqual([[2026, 11, 30, 0, 0, 0, 0]])
})

// date-picker::REQ-005/AC-01, AC-03, AC-04 and REQ-002/AC-05 in Chinese: the narrow weekday names, the year before the
// month, the dropdowns' values, each day named by its full date with its weekday, the selected day's cell selected
test('a picker in Chinese writes the weekdays, the caption and the days\' names in Chinese', async () => {
  const chinese = { popup: '选择日期', previousMonth: '上个月', nextMonth: '下个月', year: '年份', month: '月份', today: '今天' }
  const canvas = mount(
    <DatePicker label="选一天" locale="zh-CN" labels={chinese} fromYear={2020} toYear={2027} defaultValue={new Date(2026, 11, 16)} />,
  )
  await userEvent.click(within(canvas).getByRole('button', { name: '选一天' }))
  const surface = await calendar()
  const dropdown = (name: string) => {
    const element = within(surface).getByRole<HTMLSelectElement>('combobox', { name })
    return element.selectedOptions[0]?.textContent
  }
  const caption = [...surface.querySelectorAll('button, select')]
    .slice(0, 5)
    .map((element) => element.getAttribute('aria-label') ?? element.textContent)
  expect({
    weekdays: [...surface.querySelectorAll('th')].map((cell) => cell.textContent),
    caption,
    values: [dropdown('年份'), dropdown('月份')],
    grid: shownMonth(surface),
    selected: selectedDays(surface),
  }).toEqual({
    weekdays: ['一', '二', '三', '四', '五', '六', '日'],
    caption: ['年份', '月份', '上个月', '今天', '下个月'],
    values: ['2026年', '12月'],
    grid: '2026年12月',
    selected: ['2026年12月16日星期三'],
  })
})

// date-picker::REQ-005/AC-01: `Intl` writes the day numbers too, in the language's digits, as it writes the year: in
// Egyptian Arabic, Arabic-Indic digits; and the month's number behind the days (date-picker::REQ-006/AC-11)
test('a picker in Egyptian Arabic writes the day and month numbers in the digits it writes the year in', async () => {
  const canvas = mount(<DatePicker {...base} locale="ar-EG" defaultValue={new Date(2026, 11, 16)} />)
  const surface = await open(canvas)
  expect({
    day: surface.querySelector('[role="gridcell"][aria-selected="true"] button')?.textContent,
    year: within(surface).getByRole<HTMLSelectElement>('combobox', { name: 'Year' }).selectedOptions[0]?.textContent,
    month: watermark(surface).textContent,
  }).toEqual({ day: '١٦', year: '٢٠٢٦', month: '١٢' })
})

// date-picker::REQ-005/AC-06: the month shown is in a polite live region, which holds the new month once it changes
test('a change of the month shown is announced', async () => {
  const surface = await open(mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} />))
  const status = within(surface).getByRole('status')
  const before = status.textContent
  await userEvent.click(monthButton(surface, 'Next month'))
  expect({ live: status.getAttribute('aria-live'), before, after: status.textContent }).toEqual({
    live: 'polite',
    before: 'December 2026',
    after: 'January 2027',
  })
})

// date-picker::REQ-005/AC-03: the current day's button is announced as the current date, and only it
test('the current day is announced as the current date', async () => {
  const today = new Date()
  const surface = await open(mount(<DatePicker {...base} toYear={today.getFullYear()} defaultValue={null} />))
  const current = [...surface.querySelectorAll('[aria-current="date"]')]
  expect({ count: current.length, isToday: current[0] === ownDay(surface, today.getDate()) }).toEqual({ count: 1, isToday: true })
})

// date-picker::REQ-005/AC-02: the labels name the popup, the two month buttons, the two dropdowns and the today button
test('the labels name the popup, the month buttons, the dropdowns and the today button', async () => {
  const named = { popup: 'Pick the day of the visit', previousMonth: 'Earlier', nextMonth: 'Later', year: 'Which year', month: 'Which month', today: 'Back to today' }
  const canvas = mount(<DatePicker {...base} labels={named} defaultValue={new Date(2026, 11, 16)} />)
  await userEvent.click(opener(canvas))
  await calendar()
  const screen = within(document.body)
  expect({
    popup: screen.queryAllByRole('dialog', { name: 'Pick the day of the visit' }).length,
    buttons: [screen.queryAllByRole('button', { name: 'Earlier' }).length, screen.queryAllByRole('button', { name: 'Later' }).length],
    dropdowns: [screen.queryAllByRole('combobox', { name: 'Which year' }).length, screen.queryAllByRole('combobox', { name: 'Which month' }).length],
    today: screen.queryAllByRole('button', { name: 'Back to today' }).length,
  }).toEqual({ popup: 1, buttons: [1, 1], dropdowns: [1, 1], today: 1 })
})

// date-picker::REQ-005/AC-05: the week starts on Monday unless the app passes another first day
test.each([
  [undefined, '一'],
  [0, '日'],
] as const)('a week given %s as its first day starts with %s', async (weekStartsOn, first) => {
  const canvas = mount(
    <DatePicker label="选一天" locale="zh-CN" labels={labels} fromYear={2020} toYear={2027} weekStartsOn={weekStartsOn} defaultValue={new Date(2026, 11, 16)} />,
  )
  await userEvent.click(within(canvas).getByRole('button', { name: '选一天' }))
  expect((await calendar()).querySelector('th')?.textContent).toBe(first)
})

// date-picker::REQ-001/AC-03: the trigger is announced as a button that opens a dialog, and as expanded while it is open
test('the trigger is announced as opening a dialog, expanded while open', async () => {
  const canvas = mount(<DatePicker {...base} />)
  const trigger = opener(canvas)
  const states = [[trigger.getAttribute('aria-haspopup'), trigger.getAttribute('aria-expanded')]]
  await open(canvas)
  states.push([trigger.getAttribute('aria-haspopup'), trigger.getAttribute('aria-expanded')])
  expect(states).toEqual([
    ['dialog', 'false'],
    ['dialog', 'true'],
  ])
})

// date-picker::REQ-001/AC-02 and selection-look::REQ-005, in either look: the trigger at rest, and while the popup is
// open, its chevron turned 180°
test('the trigger shows its look at rest and while the popup is open, its chevron turned', async () => {
  const canvas = mount(
    <div className="flex gap-3">
      <DatePicker {...base} defaultValue={new Date(2026, 11, 16)} />
      <button type="button">Elsewhere</button>
    </div>,
  )
  const trigger = opener(canvas)
  const chevron = () => {
    const icon = trigger.querySelector('svg')
    if (!icon) throw new Error('no chevron')
    return getComputedStyle(icon).rotate
  }
  const atRest = { looks: inEachLook(() => boxLook(trigger)), chevron: chevron() }
  await open(canvas)
  // The pointer is moved off the trigger, so the look is the open one and not the hovered one
  await userEvent.hover(within(canvas).getByRole('button', { name: 'Elsewhere' }))
  expect({ atRest, open: { looks: inEachLook(() => boxLook(trigger)), chevron: chevron() } }).toEqual({
    atRest: { looks: inEachLook(() => triggerIn('rest')), chevron: 'none' },
    open: { looks: inEachLook(() => triggerIn('open')), chevron: '180deg' },
  })
})

// date-picker::REQ-006/AC-03 and selection-look::REQ-005, in either look: a dropdown is drawn as a trigger at rest and
// under the pointer, and keeps its look under the pointer while a click has its list open, not the open look of the
// select's and the date picker's triggers (selection-look, the boundary on a dropdown while its list is open). Its one
// shadow then is the glow of its focus, shown exactly when the browser counts the focus as keyboard focus
// (`:focus-visible`).
test('a dropdown is drawn as a trigger at rest and under the pointer, and keeps that look while its list is open', async () => {
  const surface = await open(mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} />))
  const year = within(surface).getByRole('combobox', { name: 'Year' })
  const atRest = inEachLook(() => boxLook(year))
  await userEvent.hover(year)
  const hovered = inEachLook(() => boxLook(year))
  await userEvent.click(year)
  const focusShown = year.matches(':focus-visible')
  const listOpen = { open: year.matches(':open'), looks: inEachLook(() => boxLook(year)) }
  expect({ atRest, hovered, listOpen }).toEqual({
    atRest: inEachLook(() => triggerIn('rest')),
    hovered: inEachLook(() => triggerIn('hover')),
    listOpen: {
      open: true,
      looks: inEachLook(() => ({ ...triggerIn('hover'), shadow: focusShown ? cast(computed('box-shadow', 'var(--shadow-focus)')) : [] })),
    },
  })
})

// date-picker::REQ-001/AC-05: a disabled picker keeps its look under the pointer, and neither a click nor the keyboard
// opens it. The pointer is moved onto it whatever lies there, since a disabled trigger lets the pointer through.
test('a disabled picker ignores the pointer and cannot be opened', async () => {
  const onValueChange = vi.fn<(day: Date) => void>()
  const canvas = mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} onValueChange={onValueChange} disabled />)
  const trigger = opener(canvas)
  const ground = getComputedStyle(trigger).backgroundColor
  await userEvent.hover(trigger, { force: true })
  const hovered = getComputedStyle(trigger).backgroundColor
  await userEvent.click(trigger, { force: true })
  await userEvent.tab()
  await userEvent.keyboard('{Enter} ')
  await frames(3)
  expect({ hovered: hovered === ground, open: isOpen(), reported: onValueChange.mock.calls.length }).toEqual({
    hovered: true,
    open: false,
    reported: 0,
  })
})

// date-picker::REQ-002/AC-03 with components::REQ-014/AC-01: a scroll outside the open popup, of an area or of the page,
// closes it
test('a scroll outside the open popup closes it', async () => {
  const canvas = mount(<InScrollingArea />)
  const area = canvas.querySelector<HTMLElement>('[data-area]')
  if (!area) throw new Error('no scrolling area')
  const trigger = within(canvas).getByRole('button', { name: 'December 16, 2026' })
  await userEvent.click(trigger)
  await calendar()
  area.scrollTop = 80
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  await userEvent.click(trigger)
  await calendar()
  window.scrollTo(0, 60)
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect(window.scrollY).toBe(60)
})

// date-picker::REQ-002/AC-03 with components::REQ-014/AC-02: a resize of the window keeps the popup open and moves it
// with its trigger, 6px below it on its left edge. The window grows wider, so the centred trigger moves and the popup
// still fits on its left edge, and taller, which shrinks the scrolled area's range, so the browser clamps its scroll
// and fires a scroll, which is the resize's.
test('a resize of the window moves the open popup with its trigger and leaves it open', async () => {
  const canvas = mount(<InScrollingArea />)
  const area = canvas.querySelector<HTMLElement>('[data-area]')
  if (!area) throw new Error('no scrolling area')
  area.scrollTop = area.scrollHeight
  await frames(2)
  const scrolled = area.scrollTop
  const trigger = within(canvas).getByRole('button', { name: 'December 16, 2026' })
  await userEvent.click(trigger)
  const before = (await calendar()).getBoundingClientRect()
  await page.viewport(viewport.width + 60, viewport.height + 200)
  await frames(3)
  const anchor = trigger.getBoundingClientRect()
  expect({ clamped: area.scrollTop < scrolled, moved: anchor.left !== before.left }).toEqual({ clamped: true, moved: true })
  await vi.waitFor(async () => {
    const box = (await calendar()).getBoundingClientRect()
    expect({ open: isOpen(), top: box.top - anchor.bottom, left: box.left - anchor.left }).toEqual({ open: true, top: 6, left: 0 })
  })
})

// date-picker::REQ-002/AC-09: in a window 240px tall the popup fits neither below nor above a trigger 60px or 150px
// down. It opens 6px from the trigger on the side with more room and ends 5px inside the window; the selected day, in
// its fifth row, is scrolled into view inside it, not by scrolling the page, which would close it; and a scroll inside
// the popup leaves it open.
test.each([
  { top: 60, side: 'below' },
  { top: 150, side: 'above' },
])('a popup taller than the room opens on the side with more, scrolling inside (trigger $top px down)', async ({ top, side }) => {
  await page.viewport(viewport.width, 240)
  const canvas = mount(
    <div style={{ paddingTop: top }}>
      <DatePicker {...base} defaultValue={new Date(2026, 11, 28)} />
    </div>,
  )
  const surface = await open(canvas)
  const trigger = opener(canvas).getBoundingClientRect()
  const box = surface.getBoundingClientRect()
  const chosen = day(surface, 'Monday, December 28, 2026').getBoundingClientRect()
  const below = box.top >= trigger.bottom
  const placed = {
    side: below ? 'below' : 'above',
    gap: below ? box.top - trigger.bottom : trigger.top - box.bottom,
    edge: below ? window.innerHeight - box.bottom : box.top,
    scrollY: window.scrollY,
    focused: focusedName(),
    inView: chosen.top >= box.top && chosen.bottom <= box.bottom,
    scrolledInside: surface.scrollTop > 0,
  }
  surface.scrollTop = 0
  await frames(3)
  expect({ ...placed, openAfterInsideScroll: isOpen() }).toEqual({
    side,
    gap: 6,
    edge: 5,
    scrollY: 0,
    focused: 'Monday, December 28, 2026',
    inView: true,
    scrolledInside: true,
    openAfterInsideScroll: true,
  })
})

// date-picker::REQ-002/AC-08: a popup that would cross the window's right edge with its left edge on the trigger's
// stands with its right edge on the trigger's (a 160px trigger 20px from the right of a 400px window); where that would
// cross the left edge (a 96px trigger in the middle of a 320px window), it stands within the window, on one of its
// edges. Neither scrolls the page sideways. Base UI puts the popup on a whole pixel while its width, set by the today
// button's text, need not be whole, so its edges are measured to the nearest pixel; adding 0 makes the -0 that a
// fraction below 0 rounds to (as on CI's Linux Chromium) the 0 that toEqual expects.
test('a popup that would cross the window\'s right edge lines up with the trigger\'s right edge, or keeps within the window', async () => {
  const px = (length: number) => Math.round(length) + 0
  const place = async (width: number, justifyContent: string, triggerWidth: number) => {
    await page.viewport(width, viewport.height)
    const canvas = mount(
      <div style={{ display: 'flex', justifyContent, padding: '0 20px' }}>
        <div style={{ width: triggerWidth }}>
          <DatePicker {...base} className="w-full" defaultValue={new Date(2026, 11, 16)} />
        </div>
      </div>,
    )
    const surface = await open(canvas)
    const trigger = opener(canvas).getBoundingClientRect()
    const box = surface.getBoundingClientRect()
    const placed = {
      crossesFromLeftEdge: trigger.left + box.width > window.innerWidth,
      fromTriggerRight: px(trigger.right - box.right),
      fromWindow: px(Math.min(box.left, window.innerWidth - box.right)),
      scrollX: window.scrollX,
      open: isOpen(),
    }
    unmount()
    return placed
  }
  const atEdge = await place(400, 'flex-end', 160)
  const narrow = await place(320, 'center', 96)
  expect({
    atEdge: { crosses: atEdge.crossesFromLeftEdge, fromTriggerRight: atEdge.fromTriggerRight, scrollX: atEdge.scrollX, open: atEdge.open },
    narrow: { crosses: narrow.crossesFromLeftEdge, fromWindow: narrow.fromWindow, scrollX: narrow.scrollX, open: narrow.open },
  }).toEqual({
    atEdge: { crosses: true, fromTriggerRight: 0, scrollX: 0, open: true },
    narrow: { crosses: true, fromWindow: 0, scrollX: 0, open: true },
  })
})

// date-picker::REQ-002/AC-10: in a window 280px wide, a picker in French, whose caption row needs 298px on one line,
// opens a popup as wide as the window, with the month buttons and the today button on a second line 4px under the
// dropdowns, at its end; the page does not scroll sideways
test('a popup wider than the window is as wide as it, with the buttons on a second line of the caption row', async () => {
  await page.viewport(280, viewport.height)
  const french = { ...labels, today: 'Aujourd’hui' }
  const surface = await open(mount(<DatePicker {...base} locale="fr-FR" labels={french} defaultValue={new Date(2026, 11, 16)} />))
  const box = surface.getBoundingClientRect()
  const rect = (element: HTMLElement) => element.getBoundingClientRect()
  const dropdowns = [...surface.querySelectorAll('select')].map((select) => select.getBoundingClientRect())
  const buttons = [monthButton(surface, 'Previous month'), within(surface).getByRole('button', { name: 'Aujourd’hui' }), monthButton(surface, 'Next month')]
  expect({
    edges: [box.left, box.right],
    rows: new Set(dropdowns.map((dropdown) => dropdown.bottom)).size,
    secondLine: buttons.map((button) => rect(button).top - dropdowns[0].bottom),
    fromEnd: box.right - 11 - rect(buttons[2]).right,
    scrollX: window.scrollX,
  }).toEqual({
    edges: [0, document.documentElement.clientWidth],
    rows: 1,
    secondLine: [4, 4, 4],
    fromEnd: 0,
    scrollX: 0,
  })
})

// date-picker::REQ-006/AC-06: a day under the pointer shows the wash; the selected day keeps its `--primary` ground and
// `--primary-foreground` heavier text under the pointer; the current day, not selected, has its number in `--primary` in
// the heavier weight. On Wednesday 16 December 2026, with Tuesday 1 selected and Monday 28 plain, none of them a
// weekend day (date-picker::REQ-006/AC-10).
test('a day under the pointer shows the wash, the selected day keeps its fill, the current day its colour', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(2026, 11, 16, 12))
    const surface = await open(mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 1)} />))
    const look = (element: HTMLElement) => {
      const style = getComputedStyle(element)
      return [style.backgroundColor, style.color, style.fontWeight]
    }
    const selected = ownDay(surface, 1)
    const current = ownDay(surface, 16)
    const plain = ownDay(surface, 28)
    const atRest = { current: look(current), plain: look(plain) }
    await userEvent.hover(plain)
    const hovered = look(plain)
    await userEvent.hover(selected)
    const fill = computed('color', 'var(--primary)')
    const transparent = computed('color', 'transparent')
    // selection-look::REQ-006: the selected day casts its shadow, in either look
    const selectedShadow = inEachLook(() => cast(getComputedStyle(selected).boxShadow))
    expect(selectedShadow).toEqual(inEachLook(() => cast(computed('box-shadow', 'var(--shadow-selected-day)'))))
    expect({ atRest, hovered, selected: look(selected) }).toEqual({
      atRest: {
        current: [transparent, computed('color', 'var(--primary)'), '600'],
        plain: [transparent, computed('color', 'var(--foreground)'), '400'],
      },
      hovered: [computed('color', 'var(--accent)'), computed('color', 'var(--foreground)'), '400'],
      selected: [fill, computed('color', 'var(--primary-foreground)'), '600'],
    })
  } finally {
    vi.useRealTimers()
  }
})

// date-picker::REQ-006/AC-10 with REQ-005/AC-05, wired to the grid, in a week from Sunday with the clock on Saturday 19
// December 2026: the weekday names of each column, the current day on a weekend (19), a weekend day and a weekday of
// the month (Sunday 20, Friday 18), and a weekend day of the month before (Sunday 29 November). Which column each
// weekend day falls in, and which look wins on a weekend day, are checked in
// packages/ui/tests/date-picker-weekend.test.ts.
test('in a week from Sunday, the weekend columns\' names and weekend days are in the weekend colours', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(2026, 11, 19, 12))
    const surface = await open(mount(<DatePicker {...base} weekStartsOn={0} defaultValue={new Date(2026, 11, 1)} />))
    const look = (element: HTMLElement) => [getComputedStyle(element).color, getComputedStyle(element).fontWeight]
    const weekend = computed('color', 'var(--weekend)')
    const muted = computed('color', 'var(--muted-foreground)')
    expect({
      names: [...surface.querySelectorAll<HTMLElement>('th')].map((cell) => [cell.textContent, getComputedStyle(cell).color]),
      current: look(ownDay(surface, 19)),
      sunday: look(ownDay(surface, 20)),
      friday: look(ownDay(surface, 18)),
      before: look(day(surface, 'Sunday, November 29, 2026')),
    }).toEqual({
      names: [['S', weekend], ['M', muted], ['T', muted], ['W', muted], ['T', muted], ['F', muted], ['S', weekend]],
      current: [weekend, '600'],
      sunday: [weekend, '400'],
      friday: [computed('color', 'var(--foreground)'), '400'],
      before: [computed('color', 'var(--weekend-muted)'), '400'],
    })
  } finally {
    vi.useRealTimers()
  }
})

// The month's number behind the days, the SVG text the popup draws (date-picker::REQ-006/AC-11)
function watermark(surface: HTMLElement): SVGTextElement {
  const text = surface.querySelector<SVGTextElement>('svg text')
  if (!text) throw new Error('no watermark')
  return text
}

// date-picker::REQ-006/AC-11: the month shown's number follows the month shown; its drawing covers the six rows of
// days, the number centred on them (its text's box, to half a pixel) and of the size AC-11 gives it, in
// `--accent-strong` and the heavier weight, not cut at the rows' edges; it is under the days, so a day over it is on
// top, and takes no pointer, so it is not among what the pointer reaches there; and it is hidden from screen readers.
// Its digits are checked with the day numbers' in Egyptian Arabic.
test('the month shown\'s number stands behind the six rows of days, under them and hidden from screen readers', async () => {
  const surface = await open(mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} />))
  const text = watermark(surface)
  const drawing = text.ownerSVGElement
  if (!drawing) throw new Error('no drawing')
  const cells = [...surface.querySelectorAll<HTMLElement>('[role="gridcell"]')].map((cell) => cell.getBoundingClientRect())
  const rows = {
    left: Math.min(...cells.map((cell) => cell.left)),
    top: Math.min(...cells.map((cell) => cell.top)),
    right: Math.max(...cells.map((cell) => cell.right)),
    bottom: Math.max(...cells.map((cell) => cell.bottom)),
  }
  const box = drawing.getBoundingClientRect()
  const style = getComputedStyle(text)
  const number = text.getBoundingClientRect()
  const centred =
    Math.abs(number.left + number.width / 2 - (rows.left + rows.right) / 2) < 0.5 &&
    Math.abs(number.top + number.height / 2 - (rows.top + rows.bottom) / 2) < 0.5
  // A day over the number: what is on top at its centre, and whether the drawing is among what the pointer reaches
  const over = day(surface, 'Thursday, December 17, 2026')
  const centre = over.getBoundingClientRect()
  const point = [centre.left + centre.width / 2, centre.top + centre.height / 2] as const
  const overNumber = point[0] > number.left && point[0] < number.right && point[1] > number.top && point[1] < number.bottom
  const onTop = document.elementFromPoint(...point)
  const takesPointer = document.elementsFromPoint(...point).some((element) => drawing.contains(element))
  const december = text.textContent
  await userEvent.click(monthButton(surface, 'Next month'))
  expect({
    numbers: [december, watermark(surface).textContent],
    box: { left: box.left, top: box.top, right: box.right, bottom: box.bottom },
    centred,
    fontSize: style.fontSize,
    look: [style.fill, style.fontWeight],
    overflow: getComputedStyle(drawing).overflow,
    overNumber,
    onTop: onTop === over,
    takesPointer,
    hidden: drawing.getAttribute('aria-hidden'),
  }).toEqual({
    numbers: ['12', '1'],
    box: rows,
    centred: true,
    fontSize: '125.333px',
    look: [computed('color', 'var(--accent-strong)'), '600'],
    overflow: 'visible',
    overNumber: true,
    onTop: true,
    takesPointer: false,
    hidden: 'true',
  })
})

// date-picker::REQ-006/AC-07: keyboard focus on a day, on the selected day (in its text's colour, on its fill) and on a
// dropdown; the day focused as the popup opens from a press on the trigger shows none
test('keyboard focus outlines a day, the selected day and a dropdown, and focus from the pointer does not', async () => {
  const canvas = mount(<DatePicker {...base} defaultValue={new Date(2026, 11, 16)} />)
  await open(canvas)
  const focused = () => {
    if (!document.activeElement) throw new Error('nothing focused')
    return document.activeElement
  }
  const fromPointer = getComputedStyle(focused()).outlineStyle
  await userEvent.keyboard('{ArrowRight}')
  const day = keyboardFocus(focused())
  await userEvent.keyboard('{ArrowLeft}')
  const selected = focused()
  const selectedFocus = keyboardFocus(selected)
  // The day is the popup's last control, so Tab moves on to its first, a dropdown (date-picker::REQ-002/AC-05, AC-07)
  await userEvent.keyboard('{Tab}')
  const dropdown = { tag: focused().tagName, focus: keyboardFocus(focused()) }
  const isSelected = selected.closest('[role="gridcell"]')?.getAttribute('aria-selected')
  expect({ fromPointer, day, selected: [selected.getAttribute('aria-label'), isSelected, selectedFocus], dropdown }).toEqual({
    fromPointer: 'none',
    day: shownFocus(),
    selected: ['Wednesday, December 16, 2026', 'true', shownFocus(getComputedStyle(selected).color)],
    dropdown: { tag: 'SELECT', focus: shownFocus() },
  })
})
