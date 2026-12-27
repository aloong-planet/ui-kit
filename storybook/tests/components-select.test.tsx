// The Select's stories (stories/components-select.stories.tsx) under a real pointer and keyboard: Playwright's, which
// the browser treats as the user's, so it applies `:hover` and `:focus-visible` as it would for a person. Each story is
// rendered as Storybook renders it, inside the toolbar's ThemeProvider. The last tests render a select of their own, as an
// app would, for what no story shows: a select named by a label on the page, and a select in a form.
import { Select } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-select.stories'
import { boxLook, inEachLook, triggerIn } from '../stories/support/choice'
import { computed } from '../stories/support/computed'
import { frames } from '../stories/support/frames'
import { isOpen, optionLabel, popup } from '../stories/support/select'
import { keyboardFocus, shownFocus } from './support/focus'
import { submitted } from './support/form'
import { mount, rerender, unmount } from './support/mount'
import { trigger } from './support/select'

const { Default, InScrollingArea, Disabled, GroupHeadings } = composeStories(stories, preview)

const viewport = { width: window.innerWidth, height: window.innerHeight }

afterEach(async () => {
  unmount()
  window.scrollTo(0, 0)
  await page.viewport(viewport.width, viewport.height)
})

// The Default story's spies, cleared of what earlier tests recorded on them
function spies() {
  const { onValueChange, onClick } = Default.args
  if (!onValueChange || !onClick) throw new Error('no spies')
  return { onValueChange: vi.mocked(onValueChange).mockClear(), onClick: vi.mocked(onClick).mockClear() }
}

function look(element: Element) {
  const style = getComputedStyle(element)
  const chevron = element.querySelector('svg')
  return {
    ground: style.backgroundColor,
    border: style.borderTopColor,
    chevron: chevron ? getComputedStyle(chevron).rotate : undefined,
  }
}

// components::REQ-004/AC-01 and selection-look::REQ-005, in either look
test('the trigger shows its look at rest, under the pointer and while open, its chevron turned while open', async () => {
  const canvas = mount(<Default />)
  const element = trigger(canvas)
  const shown = () => ({ looks: inEachLook(() => boxLook(element)), chevron: look(element).chevron })
  expect(shown()).toEqual({ looks: inEachLook(() => triggerIn('rest')), chevron: 'none' })
  await userEvent.hover(element)
  expect(shown()).toEqual({ looks: inEachLook(() => triggerIn('hover')), chevron: 'none' })
  await userEvent.click(element)
  await popup()
  // The pointer is moved off the trigger, so the look is the open one and not the hovered one
  await userEvent.hover(canvas.querySelector('button:not([role])') ?? document.body)
  expect(shown()).toEqual({ looks: inEachLook(() => triggerIn('open')), chevron: '180deg' })
})

// components::REQ-004/AC-03, with each option under the pointer in turn, the selected one included
test('an option under the pointer shows the wash', async () => {
  const canvas = mount(<Default />)
  await userEvent.click(trigger(canvas))
  const surface = await popup()
  const options = [...surface.querySelectorAll<HTMLElement>('[role="option"]')]
  expect(options.length).toBe(3)
  // The selected option, the first, has a ground of its own, deeper under the pointer
  const [plain, wash, selected, selectedWash] = ['transparent', 'var(--item-hover)', 'var(--option-selected)', 'var(--option-selected-hover)']
    .map((value) => computed('color', value, surface))
  for (const [index, option] of options.entries()) {
    await userEvent.hover(option)
    expect({
      index,
      grounds: options.map((other) => getComputedStyle(other).backgroundColor),
      selectedLabel: getComputedStyle(optionLabel(options[0])).color,
      check: options[0].querySelector('svg') !== null,
    }).toEqual({
      index,
      grounds: options.map((other, at) => (at === 0 ? [selected, selectedWash] : [plain, wash])[other === option ? 1 : 0]),
      selectedLabel: computed('color', 'var(--option-selected-foreground)', surface),
      check: true,
    })
  }
})

// components::REQ-004/AC-05 and components::REQ-004/AC-03, the wash on one option at a time
test('the keyboard opens the popup, moves the highlight, selects, and closes it with focus back on the trigger', async () => {
  const { onValueChange } = spies()
  const canvas = mount(<Default />)
  const element = trigger(canvas)
  await userEvent.tab()
  expect(document.activeElement).toBe(element)
  await userEvent.keyboard('{Enter}')
  const surface = await popup()
  const washes = ['var(--item-hover)', 'var(--option-selected-hover)'].map((value) => computed('color', value, surface))
  const washed = () =>
    [...surface.querySelectorAll<HTMLElement>('[role="option"]')]
      .filter((option) => washes.includes(getComputedStyle(option).backgroundColor))
      .map((option) => option.textContent)
  expect(washed()).toEqual(['Last updated'])
  await userEvent.keyboard('{ArrowDown}{ArrowDown}')
  expect(washed()).toEqual(['Date created'])
  await userEvent.keyboard('{ArrowUp}')
  expect(washed()).toEqual(['Name'])
  await userEvent.keyboard('{Enter}')
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect({ label: element.textContent, reported: onValueChange.mock.calls.map(([value]) => value) }).toEqual({
    label: 'Name',
    reported: ['name'],
  })
  await userEvent.keyboard('{Enter}')
  await popup()
  await userEvent.keyboard('{Escape}')
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect({ focused: document.activeElement === element, label: element.textContent }).toEqual({
    focused: true,
    label: 'Name',
  })
})

// components::REQ-004/AC-05 and components::REQ-004/AC-08: the click reaches what it lands on once
test('a click outside the open popup closes it and reaches what it lands on', async () => {
  const { onClick, onValueChange } = spies()
  const canvas = mount(<Default />)
  await userEvent.click(trigger(canvas))
  await popup()
  const refresh = [...canvas.querySelectorAll('button')].find((button) => button.textContent === 'Refresh')
  if (!refresh) throw new Error('no button beside the select')
  await userEvent.click(refresh)
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect({ clicks: onClick.mock.calls.length, reported: onValueChange.mock.calls.length }).toEqual({ clicks: 1, reported: 0 })
})

// components::REQ-014/AC-01: the popup's own list, an area outside it, and the page are each scrolled
test('a scroll outside the open popup closes it, a scroll of its own list does not', async () => {
  const canvas = mount(<InScrollingArea />)
  const area = canvas.querySelector<HTMLElement>('[data-area]')
  if (!area) throw new Error('no scrolling area')
  const open = async () => {
    await userEvent.click(trigger(canvas))
    return popup()
  }
  const surface = await open()
  const place = () => {
    const { top, left, width, height } = surface.getBoundingClientRect()
    return { top, left, width, height }
  }
  const before = place()
  expect(surface.scrollHeight).toBeGreaterThan(surface.clientHeight)
  surface.scrollTop = 120
  await frames(3)
  expect({ open: isOpen(), scrolled: surface.scrollTop, place: place() }).toEqual({
    open: true,
    scrolled: 120,
    place: before,
  })
  area.scrollTop = 80
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  await open()
  window.scrollTo(0, 60)
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect(window.scrollY).toBe(60)
})

// components::REQ-014/AC-02, with a resize that also shrinks the scrolled area's range, so the browser clamps its
// scroll and fires a scroll, which is the resize's and leaves the popup open.
test('a resize of the window moves the open popup with its trigger and leaves it open', async () => {
  const canvas = mount(<InScrollingArea />)
  const area = canvas.querySelector<HTMLElement>('[data-area]')
  if (!area) throw new Error('no scrolling area')
  area.scrollTop = area.scrollHeight
  await frames(2)
  const scrolled = area.scrollTop
  const element = trigger(canvas)
  await userEvent.click(element)
  const before = (await popup()).getBoundingClientRect()
  await page.viewport(viewport.width - 60, viewport.height + 200)
  await frames(3)
  const anchor = element.getBoundingClientRect()
  expect({ clamped: area.scrollTop < scrolled, moved: anchor.left !== before.left }).toEqual({ clamped: true, moved: true })
  await vi.waitFor(() => {
    const box = document.querySelector('[role="listbox"]')?.parentElement?.getBoundingClientRect()
    expect({ open: isOpen(), top: box && box.top - anchor.bottom, left: box && box.left - anchor.left }).toEqual({
      open: true,
      top: 6,
      left: 0,
    })
  })
})

// components::REQ-001/AC-01 and selection-look::REQ-007 on the trigger, and on the focus that comes back to it after
// the pointer picked an option
test('keyboard focus outlines the trigger, and pointer focus does not', async () => {
  const canvas = mount(<Default />)
  const element = trigger(canvas)
  await userEvent.tab()
  expect(document.activeElement).toBe(element)
  expect(keyboardFocus(element)).toEqual(shownFocus())
  element.blur()
  await userEvent.click(element)
  const surface = await popup()
  const name = [...surface.querySelectorAll<HTMLElement>('[role="option"]')].find((option) => option.textContent === 'Name')
  if (!name) throw new Error('no option Name')
  await userEvent.click(name)
  await vi.waitFor(() => expect(isOpen()).toBe(false))
  expect({ focused: document.activeElement === element, outline: getComputedStyle(element).outlineStyle }).toEqual({
    focused: true,
    outline: 'none',
  })
})

// components::REQ-001/AC-02 on a disabled select: the pointer is moved onto it whatever lies there, since a disabled
// select lets the pointer through.
test('a disabled select ignores the pointer and cannot be opened by pointer or keyboard', async () => {
  const canvas = mount(<Disabled />)
  const element = trigger(canvas)
  const atRest = look(element)
  await userEvent.hover(element, { force: true })
  expect(look(element)).toEqual(atRest)
  await userEvent.click(element, { force: true })
  await userEvent.tab()
  await userEvent.keyboard('{Enter}{ArrowDown} ')
  await frames(3)
  expect({ open: isOpen(), label: element.textContent }).toEqual({ open: false, label: 'Last updated' })
  expect(Disabled.args.onValueChange).not.toHaveBeenCalled()
})

// components::REQ-004/AC-10: ArrowDown from the last option of one group highlights the first of the next, the heading
// under the pointer shows no wash, and a click on it leaves the popup open and the value as it was
test('the highlight and the pointer pass over a group heading', async () => {
  const canvas = mount(<GroupHeadings />)
  const element = trigger(canvas)
  await userEvent.tab()
  await userEvent.keyboard('{Enter}')
  const surface = await popup()
  const wash = computed('color', 'var(--item-hover)', surface)
  const washed = () =>
    [...surface.querySelectorAll<HTMLElement>('*')]
      .filter((node) => getComputedStyle(node).backgroundColor === wash)
      .map((node) => node.textContent)
  await userEvent.keyboard('{ArrowDown}{ArrowDown}')
  const highlighted = washed()
  const heading = within(surface).getByRole('group', { name: 'Archived' }).firstElementChild
  if (!(heading instanceof HTMLElement)) throw new Error('no heading')
  await userEvent.hover(heading)
  const headingWashed = getComputedStyle(heading).backgroundColor === wash
  await userEvent.click(heading)
  await frames(2)
  expect({ highlighted, headingWashed, open: isOpen(), label: element.textContent }).toEqual({
    highlighted: ['Comet'],
    headingWashed: false,
    open: true,
    label: 'Atlas',
  })
})

// components::REQ-004/AC-07: a heading longer than the trigger and every option, with room for it before the window's
// right edge
test('a group heading longer than every option widens the popup', async () => {
  const canvas = mount(
    <Select
      className="w-24"
      aria-label="Project"
      groups={[{ heading: 'Projects opened this month', options: [{ value: 'atlas', label: 'Atlas' }] }]}
      defaultValue="atlas"
    />,
  )
  const element = trigger(canvas)
  await userEvent.click(element)
  const surface = await popup()
  const heading = within(surface).getByRole('group', { name: 'Projects opened this month' }).firstElementChild
  if (!(heading instanceof HTMLElement)) throw new Error('no heading')
  const box = surface.getBoundingClientRect()
  const anchor = element.getBoundingClientRect()
  expect({
    cut: heading.scrollWidth > heading.clientWidth,
    widerThanTrigger: box.width > anchor.width,
    left: box.left,
    inWindow: box.right <= window.innerWidth,
  }).toEqual({ cut: false, widerThanTrigger: true, left: anchor.left, inWindow: true })
})

// components::REQ-004/AC-10, components::REQ-001/AC-05: a heading longer than the window
test('a group heading longer than the window is cut with an ellipsis', async () => {
  const long = `Every project on this machine, ${'and on every other machine signed in to this account, '.repeat(6)}newest first`
  const canvas = mount(
    <Select aria-label="Project" groups={[{ heading: long, options: [{ value: 'atlas', label: 'Atlas' }] }]} defaultValue="atlas" />,
  )
  await userEvent.click(trigger(canvas))
  const surface = await popup()
  const heading = within(surface).getByRole('group', { name: long }).firstElementChild
  if (!(heading instanceof HTMLElement)) throw new Error('no heading')
  expect({
    ellipsis: getComputedStyle(heading).textOverflow,
    cut: heading.scrollWidth > heading.clientWidth,
    height: heading.getBoundingClientRect().height,
    inWindow: surface.getBoundingClientRect().right <= window.innerWidth,
  }).toEqual({ ellipsis: 'ellipsis', cut: true, height: 24, inWindow: true })
})

// components::CON-001, the name taken from a label on the page through `aria-labelledby`
test('a select named with aria-labelledby is announced under the label it points at', () => {
  const canvas = mount(
    <>
      <h2 id="project-order">Order</h2>
      <Select
        aria-labelledby="project-order"
        options={[
          { value: 'name', label: 'Name' },
          { value: 'updated', label: 'Last updated' },
        ]}
        defaultValue="name"
      />
    </>,
  )
  expect(within(canvas).queryAllByRole('combobox', { name: 'Order' }).length).toBe(1)
})

const greek = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
]

// components::REQ-004/AC-11, with a form reset (components, Failure modes and boundaries): a select left to itself goes
// back to its `defaultValue`, by the reset button or the form's `reset()`, at once, as the browser's own inputs do, and
// stays there when it renders again; a select holding the app's value keeps it; neither reports the reset
test.each([
  ['left to itself submits its value and goes back to its start', 'b', 'button', 'Beta', 'c', 'b'],
  ['left to itself goes back to its start on the form\'s reset()', 'b', 'script', 'Beta', 'c', 'b'],
  ['holding the app\'s value submits it and keeps it', undefined, 'script', 'Alpha', 'b', 'a'],
] as const)('on a form reset, a named select %s, unreported', async (_, start, by, shown, before, after) => {
  const reports: string[] = []
  const canvas = mount(<></>)
  const { entries, form, save } = submitted(canvas)
  // A select holding the app's value is given 'b', which the app moves on to 'a' before the reset
  const view = (held: string) => form(<>
    <Select aria-label="Letter" name="letter" options={greek} {...(start ? { defaultValue: start } : { value: held })} onValueChange={(next) => reports.push(next)} />
    <button type="reset">Reset</button>
  </>)
  rerender(view('b'))
  await userEvent.click(trigger(canvas))
  await userEvent.click(within(await popup()).getByRole('option', { name: 'Gamma' }))
  await save()
  rerender(view('a'))
  if (by === 'button') await userEvent.click(within(canvas).getByRole('button', { name: 'Reset' }))
  else canvas.querySelector('form')?.reset()
  // What the select shows and what its form holds as soon as the reset has run
  const sent = [...new FormData(canvas.querySelector('form') ?? undefined)]
  expect({ shown: trigger(canvas).textContent, sent }).toEqual({ shown, sent: [['letter', after]] })
  rerender(view('a'))
  await save()
  expect({ rendered: trigger(canvas).textContent, entries, reports })
    .toEqual({ rendered: shown, entries: [[['letter', before]], [['letter', after]]], reports: ['c'] })
})

// components, Failure modes and boundaries: a reset the app cancels leaves the select as it is, as it leaves the
// browser's own inputs
test('a form reset the app cancels leaves a select left to itself on the option chosen', async () => {
  const entries: [string, FormDataEntryValue][][] = []
  const canvas = mount(<form onReset={(event) => event.preventDefault()} onSubmit={(event) => { event.preventDefault(); entries.push([...new FormData(event.currentTarget)]) }}>
    <Select aria-label="Letter" name="letter" options={greek} defaultValue="b" />
    <button type="reset">Reset</button>
    <button type="submit">Save</button>
  </form>)
  await userEvent.click(trigger(canvas))
  await userEvent.click(within(await popup()).getByRole('option', { name: 'Gamma' }))
  await userEvent.click(within(canvas).getByRole('button', { name: 'Reset' }))
  await userEvent.click(within(canvas).getByRole('button', { name: 'Save' }))
  expect({ shown: trigger(canvas).textContent, entries }).toEqual({ shown: 'Gamma', entries: [[['letter', 'c']]] })
})

// components, Failure modes and boundaries: a reset the app keeps from going further up the page, without cancelling
// it, still takes a select left to itself back to its `defaultValue`
test('a form reset the app stops from bubbling takes a select left to itself back to its start', async () => {
  const canvas = mount(<form onReset={(event) => event.stopPropagation()}>
    <Select aria-label="Letter" name="letter" options={greek} defaultValue="b" />
    <button type="reset">Reset</button>
  </form>)
  await userEvent.click(trigger(canvas))
  await userEvent.click(within(await popup()).getByRole('option', { name: 'Gamma' }))
  await userEvent.click(within(canvas).getByRole('button', { name: 'Reset' }))
  await expect.poll(() => ({ shown: trigger(canvas).textContent, sent: [...new FormData(canvas.querySelector('form') ?? undefined)] }))
    .toEqual({ shown: 'Beta', sent: [['letter', 'b']] })
})

// components, Failure modes and boundaries: a reset of another form on the page leaves a select as it is
test('a reset of another form leaves a select left to itself on the option chosen', async () => {
  const canvas = mount(<>
    <form><Select aria-label="Letter" name="letter" options={greek} defaultValue="b" /></form>
    <form />
  </>)
  await userEvent.click(trigger(canvas))
  await userEvent.click(within(await popup()).getByRole('option', { name: 'Gamma' }))
  const [letters, other] = canvas.querySelectorAll('form')
  other.reset()
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect({ shown: trigger(canvas).textContent, sent: [...new FormData(letters)] }).toEqual({ shown: 'Gamma', sent: [['letter', 'c']] })
})
