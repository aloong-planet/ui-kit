// checkbox::REQ-001 to checkbox::REQ-003 and the boundaries of checkbox, with the shared focus, disabled and motion rules
// of components::REQ-001 and the glass glow of selection-look::REQ-007, on the Checkbox and the CheckboxGroup rendered
// from the kit's entry. The order of a group's reported value is a rule of its own, tested on its function in
// packages/ui/tests/checkbox-group.test.ts; the cases here show that the group reports through it.
import { Checkbox, CheckboxGroup, ThemeProvider, type Mode, type Theme } from '@aloong-planet/ui'
import { composeStories } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as groupStories from '../stories/components-checkbox-group.stories'
import * as stories from '../stories/components-checkbox.stories'
import { computed } from '../stories/support/computed'
import { castShadows } from '../stories/support/floating'
import { keyboardFocus, shownFocus } from './support/focus'
import { nameOf, submitted } from './support/form'
import { mount, rerender, unmount } from './support/mount'

afterEach(unmount)

const { LongLabel } = composeStories(stories, preview)
const { LongText } = composeStories(groupStories, preview)

function parts(container: HTMLElement, name = 'Terms') {
  const box = within(container).getByRole('checkbox', { name })
  const text = within(container).getByText(name)
  return { box, text }
}

// The path the box draws: a dash is a level line, so its height is 0; a check rises and falls
function iconHeight(box: Element): number {
  const path = box.querySelector('svg path')
  if (!(path instanceof SVGGraphicsElement)) throw new Error('the box draws no icon')
  return path.getBBox().height
}

const topics = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
]

// The labels of the ticked boxes, in the order they stand
const ticked = (container: HTMLElement) =>
  within(container).getAllByRole('checkbox').filter((box) => box.getAttribute('aria-checked') === 'true').map(nameOf)

test('defaultChecked sets the first state only, and a box without it starts unticked', async () => {
  const requests: boolean[] = []
  const view = (initial: boolean | undefined) => <>
    <Checkbox label="Terms" defaultChecked={initial} onCheckedChange={(checked) => requests.push(checked)} />
    <Checkbox label="Newsletter" />
  </>
  const container = mount(view(true))
  const { box } = parts(container)
  expect(parts(container, 'Newsletter').box).toHaveAttribute('aria-checked', 'false')
  expect(box).toHaveAttribute('aria-checked', 'true')
  rerender(view(false))
  expect(box).toHaveAttribute('aria-checked', 'true')
  await userEvent.click(box)
  expect(requests).toEqual([false])
  expect(box).toHaveAttribute('aria-checked', 'false')
})

test('a controlled box shows the state the app passes and reports nothing when only the prop changes', async () => {
  const requests: boolean[] = []
  const view = (checked: boolean) => <Checkbox label="Terms" checked={checked} onCheckedChange={(next) => requests.push(next)} />
  const { box } = parts(mount(view(false)))
  await userEvent.click(box)
  expect(requests).toEqual([true])
  expect(box).toHaveAttribute('aria-checked', 'false')
  rerender(view(true))
  expect(box).toHaveAttribute('aria-checked', 'true')
  rerender(view(false))
  expect(box).toHaveAttribute('aria-checked', 'false')
  expect(requests).toEqual([true])
})

test.each(['the box', 'the label', ' '])('%s requests the opposite state once, without submitting the form', async (input) => {
  const requests: boolean[][] = []
  let submits = 0
  const view = (checked: boolean) => <form onSubmit={(event) => { event.preventDefault(); submits++ }}>
    <Checkbox label="Terms" checked={checked} onCheckedChange={(...args) => requests.push(args)} />
  </form>
  const { box, text } = parts(mount(view(false)))
  const activate = async () => {
    if (input === 'the box') await userEvent.click(box)
    else if (input === 'the label') await userEvent.click(text)
    else await userEvent.keyboard(input)
  }
  if (input === ' ') {
    await userEvent.tab()
    expect(document.activeElement).toBe(box)
  }
  await activate()
  expect(requests).toEqual([[true]])
  rerender(view(true))
  await activate()
  expect(requests).toEqual([[true], [false]])
  expect(submits).toBe(0)
})

test('Enter on a focused box does nothing and does not submit the form', async () => {
  const requests: boolean[] = []
  let submits = 0
  const { box } = parts(mount(<form onSubmit={(event) => { event.preventDefault(); submits++ }}>
    <Checkbox label="Terms" onCheckedChange={(checked) => requests.push(checked)} />
  </form>))
  await userEvent.tab()
  expect(document.activeElement).toBe(box)
  await userEvent.keyboard('{Enter}')
  expect(requests).toEqual([])
  expect(box).toHaveAttribute('aria-checked', 'false')
  expect(submits).toBe(0)
})

test.each([false, true])('an indeterminate box (checked: %s) shows a dash, is partly checked and requests the opposite of checked', async (checked) => {
  const requests: boolean[] = []
  const view = <Checkbox label="Terms" checked={checked} indeterminate onCheckedChange={(next) => requests.push(next)} />
  const { box } = parts(mount(view))
  expect(box).toHaveAttribute('aria-checked', 'mixed')
  expect(iconHeight(box)).toBe(0)
  await userEvent.click(box)
  expect(requests).toEqual([!checked])
  rerender(view)
  expect(box).toHaveAttribute('aria-checked', 'mixed')
  expect(iconHeight(box)).toBe(0)
  // the check a ticked box shows is not a dash
  rerender(<Checkbox label="Terms" checked />)
  expect(iconHeight(box)).toBeGreaterThan(0)
})

test.each([[undefined, 'on'], ['yes', 'yes']])('a named box with value %s submits %s while ticked and nothing while not', async (value, sent) => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<Checkbox label="Terms" name="terms" value={value} />))
  const { box } = parts(container)
  await save()
  await userEvent.click(box)
  await save()
  await userEvent.click(box)
  await save()
  expect(entries).toEqual([[], [['terms', sent]], []])
})

test('a named box submits nothing while it is disabled, though ticked', async () => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<Checkbox label="Terms" name="terms" disabled defaultChecked />))
  expect(parts(container).box).toHaveAttribute('aria-checked', 'true')
  await save()
  expect(entries).toEqual([[]])
})

test.each([false, true])('a disabled box (ticked: %s) is muted and neither changes nor reports', async (initial) => {
  const requests: boolean[] = []
  const container = mount(<>
    <Checkbox label="Terms" disabled defaultChecked={initial} onCheckedChange={(checked) => requests.push(checked)} />
    <button>Next</button>
  </>)
  const { box, text } = parts(container)
  const row = text.parentElement
  if (!row) throw new Error('the label has no row')
  const rest = getComputedStyle(box).borderTopColor
  expect(getComputedStyle(row).opacity).toBe('0.45')
  expect(row.contains(box)).toBe(true)
  for (const target of [box, text]) {
    await userEvent.hover(target, { force: true })
    expect(getComputedStyle(box).borderTopColor).toBe(rest)
  }
  await userEvent.click(box, { force: true })
  await userEvent.click(text, { force: true })
  await userEvent.tab()
  expect(document.activeElement).toBe(within(container).getByRole('button', { name: 'Next' }))
  box.focus()
  await userEvent.keyboard(' ')
  expect(requests).toEqual([])
  expect(box).toHaveAttribute('aria-checked', String(initial))
})

// The boundary "a label or a message longer than the width given", on a single box
test('a long label wraps within the width given, a long word broken, and the box keeps its size', () => {
  const container = mount(<LongLabel />)
  const { box, text } = parts(container, 'Include /var/lib/backups/projects/2026/quarterly-reports-final in the export')
  const row = text.parentElement
  if (!row) throw new Error('the label has no row')
  expect(row.getBoundingClientRect().width).toBe(160)
  expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(row.getBoundingClientRect().right)
  expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth)
  expect([box.getBoundingClientRect().width, box.getBoundingClientRect().height]).toEqual([16, 16])
})

test('a group is announced under its label, with one named box per option in the order given', () => {
  const container = mount(<CheckboxGroup label="Topics" options={topics} />)
  const group = within(container).getByRole('group', { name: 'Topics' })
  const boxes = within(group).getAllByRole('checkbox')
  expect(boxes.map(nameOf)).toEqual(['Alpha', 'Beta', 'Gamma'])
  expect(['Alpha', 'Beta', 'Gamma'].map((name) => within(group).getByRole('checkbox', { name }))).toEqual(boxes)
  expect(boxes.every((box) => box.getAttribute('aria-checked') === 'false')).toBe(true)
  const tops = boxes.map((box) => box.getBoundingClientRect().top)
  expect(tops).toEqual([...tops].sort((a, b) => a - b))
  expect(within(group).getByText('Topics').getBoundingClientRect().bottom).toBeLessThan(tops[0])
})

test('defaultValue sets the first value only, and ticking reports the new value in the order of the options', async () => {
  const reports: string[][] = []
  const view = (initial: string[]) => <CheckboxGroup label="Topics" options={topics} defaultValue={initial} onValueChange={(value) => reports.push(value)} />
  const container = mount(view(['c']))
  rerender(view(['b']))
  expect(ticked(container)).toEqual(['Gamma'])
  await userEvent.click(parts(container, 'Alpha').box)
  expect(reports).toEqual([['a', 'c']])
  await userEvent.click(parts(container, 'Gamma').box)
  expect(reports).toEqual([['a', 'c'], ['a']])
  expect(ticked(container)).toEqual(['Alpha'])
})

// With the boundary "a group value holding a value none of the options has"
test('a controlled group shows the value the app passes, reports a change without making it, and reports nothing when only the prop changes', async () => {
  const reports: string[][] = []
  const view = (value: string[]) => <CheckboxGroup label="Topics" options={topics} value={value} onValueChange={(next) => reports.push(next)} />
  const container = mount(view(['x', 'b']))
  expect(ticked(container)).toEqual(['Beta'])
  await userEvent.click(parts(container, 'Gamma').box)
  expect(reports).toEqual([['x', 'b', 'c']])
  expect(ticked(container)).toEqual(['Beta'])
  rerender(view(['x', 'b', 'c']))
  expect(ticked(container)).toEqual(['Beta', 'Gamma'])
  rerender(view([]))
  expect(ticked(container)).toEqual([])
  expect(reports).toEqual([['x', 'b', 'c']])
})

test('a named group submits the value of each ticked option, and nothing when none is ticked', async () => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<CheckboxGroup label="Topics" name="topics" options={topics} />))
  await save()
  await userEvent.click(parts(container, 'Gamma').box)
  await userEvent.click(parts(container, 'Alpha').box)
  await save()
  expect(entries).toEqual([[], [['topics', 'a'], ['topics', 'c']]])
})

test.each([
  ['a ticked option is disabled', { options: [topics[0], { ...topics[1], disabled: true }, topics[2]] }, [['topics', 'a']]],
  ['the group is disabled', { options: topics, disabled: true }, []],
])('a named group leaves out what is disabled: %s', async (_, props, sent) => {
  const container = mount(<></>)
  const { entries, form, save } = submitted(container)
  rerender(form(<CheckboxGroup label="Topics" name="topics" defaultValue={['a', 'b']} {...props} />))
  expect(ticked(container)).toEqual(['Alpha', 'Beta'])
  await save()
  expect(entries).toEqual([sent])
})

test.each([undefined, ''])('a group with error %j shows no message and is not invalid', (error) => {
  const container = mount(<CheckboxGroup label="Topics" options={topics} error={error} />)
  const group = within(container).getByRole('group', { name: 'Topics' })
  expect(group).not.toHaveAttribute('aria-invalid')
  expect(group).not.toHaveAccessibleDescription()
  expect(group.querySelector('p')).toBeNull()
})

test('an error shows under the boxes, marks the group invalid, describes it, and is announced when it appears', () => {
  const view = (error?: string) => <CheckboxGroup label="Topics" options={topics} error={error} />
  const container = mount(view())
  const group = within(container).getByRole('group', { name: 'Topics' })
  const region = group.querySelector('[aria-live="polite"]')
  expect(region).not.toBeNull()
  rerender(view('Choose a topic'))
  const message = within(group).getByText('Choose a topic')
  expect(region?.contains(message)).toBe(true)
  expect(region).toHaveAttribute('aria-atomic', 'true')
  expect(group).toHaveAttribute('aria-invalid', 'true')
  expect(group).toHaveAccessibleDescription('Choose a topic')
  const boxes = within(group).getAllByRole('checkbox')
  expect(message.getBoundingClientRect().top).toBeGreaterThan(boxes[boxes.length - 1].getBoundingClientRect().bottom)
})

test('a disabled group mutes its label, boxes and message, and nothing in it changes or reports', async () => {
  const reports: string[][] = []
  const container = mount(<>
    <CheckboxGroup label="Topics" options={topics} defaultValue={['a']} error="Choose a topic" disabled onValueChange={(value) => reports.push(value)} />
    <button>Next</button>
  </>)
  const group = within(container).getByRole('group', { name: 'Topics' })
  const boxes = within(group).getAllByRole('checkbox')
  expect(boxes.map((box) => box.getAttribute('aria-disabled'))).toEqual(['true', 'true', 'true'])
  expect(getComputedStyle(group).opacity).toBe('0.45')
  // muted once, not once more on each box
  for (const box of boxes) expect(getComputedStyle(box.closest('label') ?? box).opacity).toBe('1')
  // components::REQ-001/AC-02: no reaction to the pointer, on an unticked box or on its label
  const beta = parts(container, 'Beta')
  const rest = [getComputedStyle(beta.box).borderTopColor, getComputedStyle(beta.box).boxShadow]
  for (const target of [beta.box, beta.text]) {
    await userEvent.hover(target, { force: true })
    expect([getComputedStyle(beta.box).borderTopColor, getComputedStyle(beta.box).boxShadow]).toEqual(rest)
  }
  for (const box of boxes) await userEvent.click(box, { force: true })
  await userEvent.click(within(group).getByText('Beta'), { force: true })
  await userEvent.tab()
  expect(document.activeElement).toBe(within(container).getByRole('button', { name: 'Next' }))
  boxes[1].focus()
  await userEvent.keyboard(' ')
  expect(reports).toEqual([])
  expect(ticked(container)).toEqual(['Alpha'])
})

test('a disabled option mutes and disables its box only', async () => {
  const reports: string[][] = []
  const container = mount(<CheckboxGroup label="Topics" options={[topics[0], { ...topics[1], disabled: true }, topics[2]]} onValueChange={(value) => reports.push(value)} />)
  const group = within(container).getByRole('group', { name: 'Topics' })
  const beta = parts(container, 'Beta')
  expect(within(group).getAllByRole('checkbox').map((box) => box.getAttribute('aria-disabled'))).toEqual([null, 'true', null])
  expect(getComputedStyle(group).opacity).toBe('1')
  expect(getComputedStyle(beta.text.parentElement ?? beta.text).opacity).toBe('0.45')
  await userEvent.click(beta.box, { force: true })
  await userEvent.click(parts(container, 'Gamma').box)
  expect(reports).toEqual([['c']])
})

// The boundary "a label or a message longer than the width given", in a group
test('a group label, an option label and a message longer than the width wrap within it', () => {
  const container = mount(<LongText />)
  const group = within(container).getByRole('group', { name: 'Folders to include in the nightly backup' })
  const right = group.getBoundingClientRect().right
  expect(group.getBoundingClientRect().width).toBe(160)
  for (const text of [
    within(group).getByText('Folders to include in the nightly backup'),
    within(group).getByText('/var/lib/backups/projects/2026/quarterly-reports-final'),
    within(group).getByText('The folder /var/lib/backups/projects/2026/quarterly-reports-final is not reachable'),
  ]) {
    expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(right)
    expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth)
  }
})

// The boundary "a group with no options"
test('a group with no options shows its label and message, with no boxes', () => {
  const container = mount(<CheckboxGroup label="Topics" options={[]} error="No topics are open" />)
  const group = within(container).getByRole('group', { name: 'Topics' })
  expect(within(group).queryAllByRole('checkbox')).toEqual([])
  expect(within(group).getByText('Topics')).toBeVisible()
  expect(within(group).getByText('No topics are open')).toBeVisible()
})

test('box, check, dash, hover, focus, labels, group spacing and the error follow the active theme in light and dark', async () => {
  const view = (theme: Theme, mode: Mode) => <ThemeProvider theme={theme} mode={mode}>
    <div className="flex flex-col gap-3">
      <button>Before</button>
      <Checkbox label="Terms" />
      <Checkbox label="Newsletter" defaultChecked />
      <Checkbox label="Everything" indeterminate />
      <CheckboxGroup label="Topics" options={topics} defaultValue={['a']} />
      <CheckboxGroup label="Required" options={[{ value: 'x', label: 'Yes' }, { value: 'y', label: 'No' }]} defaultValue={['y']} error="Pick one" />
    </div>
  </ThemeProvider>
  const container = mount(view('purple', 'light'))
  const off = parts(container)
  const on = parts(container, 'Newsletter')
  const mixed = parts(container, 'Everything')
  const topicsGroup = within(container).getByRole('group', { name: 'Topics' })
  const required = within(container).getByRole('group', { name: 'Required' })
  const invalidOff = parts(container, 'Yes')
  const invalidOn = parts(container, 'No')
  const colour = (token: string) => computed('color', `var(${token})`)
  const border = (element: Element) => getComputedStyle(element).borderTopColor
  for (const theme of ['purple', 'blue', 'amber'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      rerender(view(theme, mode))
      within(container).getByRole('button', { name: 'Before' }).focus()
      await userEvent.unhover(off.box)
      for (const { box, text } of [off, on, mixed]) {
        const rect = box.getBoundingClientRect()
        const label = text.getBoundingClientRect()
        const style = getComputedStyle(box)
        // checkbox::REQ-003/AC-01
        expect([rect.width, rect.height, style.borderTopWidth, style.borderTopLeftRadius]).toEqual([16, 16, '1px', '5.25px'])
        // checkbox::REQ-003/AC-04
        expect([getComputedStyle(text).fontSize, getComputedStyle(text).color]).toEqual(['12.5px', colour('--foreground')])
        expect(label.left - rect.right).toBe(8)
        expect(Math.abs(rect.top + 8 - (label.top + parseFloat(getComputedStyle(text).lineHeight) / 2))).toBeLessThan(0.5)
        // components::REQ-001/AC-04
        expect(style.transitionDuration).toBe('0s')
      }
      expect([getComputedStyle(off.box).backgroundColor, border(off.box)]).toEqual([colour('--card'), colour('--input')])
      expect(off.box.querySelector('svg')).toBeNull()
      // checkbox::REQ-003/AC-02
      for (const { box } of [on, mixed]) {
        expect([getComputedStyle(box).backgroundColor, border(box)]).toEqual([colour('--primary'), colour('--primary')])
        const icon = box.querySelector('svg')
        if (!icon) throw new Error('the box draws no icon')
        expect([icon.getBoundingClientRect().width, icon.getBoundingClientRect().height]).toEqual([12, 12])
        expect(getComputedStyle(icon).color).toBe(colour('--primary-foreground'))
      }
      // checkbox::REQ-003/AC-03, components::REQ-001/AC-01, selection-look::REQ-007
      await userEvent.tab()
      expect(document.activeElement).toBe(off.box)
      expect(keyboardFocus(off.box)).toEqual(shownFocus())
      await userEvent.tab()
      expect(document.activeElement).toBe(on.box)
      expect(keyboardFocus(on.box)).toEqual(shownFocus(colour('--primary-foreground')))
      await userEvent.tab()
      expect(document.activeElement).toBe(mixed.box)
      expect(keyboardFocus(mixed.box)).toEqual(shownFocus(colour('--primary-foreground')))
      within(container).getByRole('button', { name: 'Before' }).focus()
      // checkbox::REQ-003/AC-01: under the pointer, on the box or on its label
      for (const target of [off.box, off.text]) {
        await userEvent.hover(target)
        expect(border(off.box)).toBe(colour('--primary'))
      }
      await userEvent.unhover(off.text)
      // checkbox::REQ-003/AC-05, with text-field::REQ-003/AC-04's label and message
      const groupLabel = within(topicsGroup).getByText('Topics')
      const boxes = within(topicsGroup).getAllByRole('checkbox')
      expect([getComputedStyle(groupLabel).fontSize, getComputedStyle(groupLabel).fontWeight, getComputedStyle(groupLabel).color])
        .toEqual(['12.5px', '600', colour('--foreground')])
      const firstRow = boxes[0].closest('label')
      if (!firstRow) throw new Error('the box has no row')
      expect(firstRow.getBoundingClientRect().top - groupLabel.getBoundingClientRect().bottom).toBe(6)
      const rows = boxes.map((box) => box.closest('label')?.getBoundingClientRect())
      for (let i = 1; i < rows.length; i++) expect((rows[i]?.top ?? 0) - (rows[i - 1]?.bottom ?? 0)).toBe(8)
      const message = within(required).getByText('Pick one')
      const lastRow = within(required).getAllByRole('checkbox').at(-1)?.closest('label')
      expect(message.getBoundingClientRect().top - (lastRow?.getBoundingClientRect().bottom ?? 0)).toBe(6)
      expect([getComputedStyle(message).fontSize, getComputedStyle(message).color]).toEqual(['11px', colour('--error-foreground')])
      expect(getComputedStyle(within(required).getByText('Required')).color).toBe(colour('--foreground'))
      // checkbox::REQ-003/AC-06: under the pointer, on the box or on its label, the error border thickens inside the box
      const shadows = (element: Element) => {
        const value = getComputedStyle(element).boxShadow
        return value === 'none' ? [] : castShadows(value)
      }
      const thick = (element: Element) => [border(element), shadows(element), element.getBoundingClientRect().width]
      expect(thick(invalidOff.box)).toEqual([colour('--error-foreground'), [], 16])
      for (const target of [invalidOff.box, invalidOff.text]) {
        await userEvent.hover(target)
        expect(thick(invalidOff.box)).toEqual([colour('--error-foreground'), [computed('box-shadow', 'inset 0 0 0 1px var(--error-foreground)')], 16])
      }
      await userEvent.hover(invalidOn.text)
      expect(thick(invalidOn.box)).toEqual([colour('--primary'), [], 16])
      expect(getComputedStyle(within(topicsGroup).getByRole('checkbox', { name: 'Beta' })).borderTopColor).toBe(colour('--input'))
    }
  }
})

// components::REQ-001/AC-01: pointer focus shows no outline
test('a click on the box or on its label focuses it without an outline', async () => {
  const container = mount(<>
    <Checkbox label="Terms" />
    <Checkbox label="Newsletter" defaultChecked />
  </>)
  const off = parts(container)
  const on = parts(container, 'Newsletter')
  await userEvent.click(off.box)
  expect(document.activeElement).toBe(off.box)
  expect(getComputedStyle(off.box).outlineStyle).toBe('none')
  await userEvent.click(on.text)
  expect(document.activeElement).toBe(on.box)
  expect(getComputedStyle(on.box).outlineStyle).toBe('none')
})
