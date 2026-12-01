// The Card's stories (stories/components-card.stories.tsx) under a real pointer and keyboard: Playwright's, which the
// browser treats as the user's, so it applies `:hover` and `:focus-visible` as it would for a person. Each story is
// rendered as Storybook renders it, inside the toolbar's ThemeProvider.
import { Card, CardDescription, CardTitle } from '@aloong-planet/ui'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { composeStories } from '@storybook/react-vite'
import { afterEach, expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-card.stories'
import { card, defaultLook, hoveredLook, look, part, pressedLook } from '../stories/support/card'
import { computed } from '../stories/support/computed'
import { mount, rerender, unmount } from './support/mount'

const { Selectable, Disabled, Image } = composeStories(stories, preview)

afterEach(unmount)

test('a selectable card inside a toggle group follows its caller for both its pressed state and its appearance', async () => {
  const requests: boolean[] = []
  const groupChange = vi.fn()
  const view = (pressed: boolean, disabled = false) => <ToggleGroup value={[]} disabled={disabled} onValueChange={groupChange}>
    <Card variant="selectable" data-card="archive" pressed={pressed}
      style={(state) => ({ fontWeight: state.pressed && !state.disabled ? 700 : 400 })}
      onPressedChange={(next, details) => {
        expect(details.isCanceled).toBe(false)
        requests.push(next)
      }}>
      <CardTitle data-part="title">Archive</CardTitle>
      <CardDescription data-part="description">Older files</CardDescription>
    </Card>
  </ToggleGroup>
  const canvas = mount(view(true))
  const element = card(canvas, 'archive')
  expect(element).toHaveAttribute('aria-pressed', 'true')
  expect(look(element)).toEqual(pressedLook())
  expect(element.style.fontWeight).toBe('700')
  await userEvent.tab()
  expect(document.activeElement).toBe(element)
  const focus = getComputedStyle(element)
  expect([focus.outlineStyle, focus.outlineWidth, focus.outlineOffset, focus.outlineColor]).toEqual([
    'solid', '2px', '2px', computed('color', 'var(--ring)'),
  ])
  await userEvent.click(element)
  expect(requests).toEqual([false])
  expect(element).toHaveAttribute('aria-pressed', 'true')
  await userEvent.unhover(element)
  rerender(view(false))
  expect(card(canvas, 'archive')).toBe(element)
  expect(element).toHaveAttribute('aria-pressed', 'false')
  expect(look(element)).toEqual(defaultLook())
  expect(document.activeElement).toBe(element)
  await userEvent.keyboard('{Enter}')
  expect(requests).toEqual([false, true])
  expect(element).toHaveAttribute('aria-pressed', 'false')
  expect(element.style.fontWeight).toBe('400')
  rerender(view(true, true))
  expect(element).toHaveAttribute('aria-disabled', 'true')
  expect(element.style.fontWeight).toBe('400')
  await userEvent.keyboard(' ')
  expect(requests).toEqual([false, true])
  expect(groupChange).not.toHaveBeenCalled()
})

test('a single-select group moves selection between cards without an explicit pressed state', async () => {
  const groupChange = vi.fn<(values: string[]) => void>()
  const canvas = mount(<ToggleGroup onValueChange={groupChange}>
    <Card variant="selectable" data-card="archive">Archive</Card>
    <Card variant="selectable" data-card="inbox">Inbox</Card>
  </ToggleGroup>)
  const archive = card(canvas, 'archive')
  const inbox = card(canvas, 'inbox')
  await userEvent.click(archive)
  expect(archive).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(inbox)
  expect(archive).toHaveAttribute('aria-pressed', 'false')
  expect(inbox).toHaveAttribute('aria-pressed', 'true')
  const selections = groupChange.mock.calls.map(([values]) => values)
  expect(selections).toEqual([[expect.any(String)], [expect.any(String)]])
  expect(selections[0]).not.toEqual(selections[1])
})

test('a standalone card stays selected when its caller cancels a release', async () => {
  const requests: boolean[] = []
  const canvas = mount(<Card variant="selectable" defaultPressed data-card="archive" onPressedChange={(next, details) => {
    requests.push(next)
    if (requests.length === 1) details.cancel()
  }}>Archive</Card>)
  const archive = card(canvas, 'archive')
  expect(archive).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(archive)
  expect(requests).toEqual([false])
  expect(archive).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(archive)
  expect(requests).toEqual([false, false])
  expect(archive).toHaveAttribute('aria-pressed', 'false')
})

// The `onPressedChange` the Selectable story reports to, cleared of what earlier tests recorded on it
function reported() {
  const spy = Selectable.args.onPressedChange
  if (!spy) throw new Error('no onPressedChange')
  return vi.mocked(spy).mockClear()
}

const pressedStates = (canvas: HTMLElement) =>
  ['plain', 'pressed'].map((name) => card(canvas, name).getAttribute('aria-pressed'))

// components::REQ-006/AC-01 `selectable` under the pointer: an unpressed card shows a `--primary` border and the wash,
// while the pressed one beside it keeps its ring and its `--primary` title, which the hovered one does not have, so
// the two are told apart; the pressed card keeps its look under the pointer too. AC-02: a click presses a card and
// another releases it, and the card reports each change.
test('a selectable card under the pointer shows a --primary border and the wash, and a click presses and releases it', async () => {
  const onPressedChange = reported()
  const canvas = mount(<Selectable />)
  const plain = card(canvas, 'plain')
  const pressed = card(canvas, 'pressed')
  await userEvent.hover(plain)
  expect([look(plain), look(pressed)]).toEqual([hoveredLook(), pressedLook()])
  await userEvent.hover(pressed)
  expect(look(pressed)).toEqual(pressedLook())
  await userEvent.click(plain)
  expect(pressedStates(canvas)).toEqual(['true', 'true'])
  await userEvent.click(plain)
  expect(pressedStates(canvas)).toEqual(['false', 'true'])
  await userEvent.unhover(plain)
  expect(look(plain)).toEqual(defaultLook())
  expect(onPressedChange.mock.calls.map(([value]) => value)).toEqual([true, false])
})

// components::REQ-006/AC-02 and components::REQ-001/AC-01: Tab reaches a selectable card, where keyboard focus shows a
// 2px `--ring` outline 2px outside the card; Space and Enter press and release it as they do a button; focus from the
// pointer shows no outline
test('keyboard focus outlines a selectable card in --ring 2px outside it, and Space and Enter press it', async () => {
  const onPressedChange = reported()
  const canvas = mount(<Selectable />)
  const plain = card(canvas, 'plain')
  await userEvent.tab()
  expect(document.activeElement).toBe(plain)
  const style = getComputedStyle(plain)
  expect({ style: style.outlineStyle, width: style.outlineWidth, colour: style.outlineColor, offset: style.outlineOffset }).toEqual({
    style: 'solid',
    width: '2px',
    colour: computed('color', 'var(--ring)'),
    offset: '2px',
  })
  await userEvent.keyboard(' ')
  expect(pressedStates(canvas)).toEqual(['true', 'true'])
  await userEvent.keyboard('{Enter}')
  expect(pressedStates(canvas)).toEqual(['false', 'true'])
  expect(onPressedChange.mock.calls.map(([value]) => value)).toEqual([true, false])
  const pressed = card(canvas, 'pressed')
  await userEvent.click(pressed)
  expect(document.activeElement).toBe(pressed)
  expect(getComputedStyle(pressed).outlineStyle).toBe('none')
})

// components::REQ-001/AC-02: disabled selectable cards keep their look under the pointer, and neither a click, Space nor
// Enter changes them. The pointer is moved onto a card whatever lies there, since a disabled card lets the pointer
// through.
test('a disabled selectable card ignores the pointer and cannot be pressed by pointer or keyboard', async () => {
  const canvas = mount(<Disabled />)
  const { onPressedChange } = Disabled.args
  const plain = card(canvas, 'plain')
  const atRest = look(plain)
  await userEvent.hover(plain, { force: true })
  expect(look(plain)).toEqual(atRest)
  await userEvent.click(plain, { force: true })
  plain.focus()
  expect(document.activeElement).toBe(plain)
  await userEvent.keyboard(' {Enter}')
  expect(pressedStates(canvas)).toEqual(['false', 'true'])
  expect(onPressedChange).not.toHaveBeenCalled()
})

// The colours of the first `count` CSS pixels a screenshot of `element` shows inwards from its top edge, down the
// middle, or from its left edge, `down` pixels below its top. The screenshot can start a device pixel outside the
// element, on the page's `--background` ground, which is skipped.
async function inwards(element: HTMLElement, from: 'top' | 'left', count: number, down = 0) {
  const shot = document.createElement('img')
  shot.src = `data:image/png;base64,${await page.screenshot({ element, save: false })}`
  await shot.decode()
  const canvas = document.createElement('canvas')
  canvas.width = shot.naturalWidth
  canvas.height = shot.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no canvas')
  context.drawImage(shot, 0, 0)
  const scale = shot.naturalWidth / element.getBoundingClientRect().width
  const colour = (step: number) => {
    const [x, y] = from === 'top' ? [Math.floor(shot.naturalWidth / 2), step] : [step, Math.floor(down * scale)]
    const [red, green, blue] = context.getImageData(x, y, 1, 1).data
    return `rgb(${red}, ${green}, ${blue})`
  }
  const ground = computed('color', 'var(--background)')
  let first = 0
  while (colour(first) === ground) first++
  return Array.from({ length: count }, (_, pixel) => colour(first + Math.floor((pixel + 0.5) * scale)))
}

// components::REQ-006 `selectable` row with AC-05: a pressed selectable card whose first child is an image keeps its 1px
// `--primary` ring inside its 1px `--primary` border, over the image, along its top edge and along its sides beside the
// image, which shows just inside the ring. Read from a screenshot: which of two layers the browser paints on top is in
// no computed value.
test('a pressed selectable card shows its ring over an image that runs to its edges', async () => {
  const canvas = mount(<Image />)
  const element = card(canvas, 'pressed')
  await (part(element, 'image') as HTMLImageElement).decode()
  const primary = computed('color', 'var(--primary)')
  const image = computed('color', '#a3a3a3')
  expect({ top: await inwards(element, 'top', 3), left: await inwards(element, 'left', 3, 40) }).toEqual({
    top: [primary, primary, image],
    left: [primary, primary, image],
  })
})
