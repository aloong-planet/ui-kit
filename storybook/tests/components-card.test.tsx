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
import { card, hoveredLook, look, part, pressedLook, restLook } from '../stories/support/card'
import { computed } from '../stories/support/computed'
import { choiceIn, choiceLook, inEachLook } from '../stories/support/choice'
import { keyboardFocus, shownFocus } from './support/focus'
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
  expect(inEachLook(() => look(element))).toEqual(inEachLook(pressedLook))
  expect(element.style.fontWeight).toBe('700')
  await userEvent.tab()
  expect(document.activeElement).toBe(element)
  expect(keyboardFocus(element)).toEqual(shownFocus())
  // Keyboard focus on a chosen choice: it keeps its chosen look, and in the glass look the glow shows with its shadow
  expect(inEachLook(() => choiceLook(element))).toEqual(inEachLook(() => choiceIn('chosen', true)))
  await userEvent.click(element)
  expect(requests).toEqual([false])
  expect(element).toHaveAttribute('aria-pressed', 'true')
  await userEvent.unhover(element)
  rerender(view(false))
  expect(card(canvas, 'archive')).toBe(element)
  expect(element).toHaveAttribute('aria-pressed', 'false')
  // Still focused from the keyboard: unpressed, it shows its ground under the pointer (selection-look::REQ-003/AC-02)
  expect(look(element)).toEqual(hoveredLook())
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

// components::REQ-006/AC-01 `selectable` under the pointer, in either look: an unpressed card shows a choice's ground
// under the pointer, while the pressed one beside it stays chosen, under the pointer too. AC-02: a click presses a card
// and another releases it, and the card reports each change.
test('a selectable card under the pointer shows its ground under the pointer, and a click presses and releases it', async () => {
  const onPressedChange = reported()
  const canvas = mount(<Selectable />)
  const plain = card(canvas, 'plain')
  const pressed = card(canvas, 'pressed')
  await userEvent.hover(plain)
  expect(inEachLook(() => [look(plain), look(pressed)])).toEqual(inEachLook(() => [hoveredLook(), pressedLook()]))
  await userEvent.hover(pressed)
  expect(inEachLook(() => look(pressed))).toEqual(inEachLook(pressedLook))
  await userEvent.click(plain)
  expect(pressedStates(canvas)).toEqual(['true', 'true'])
  await userEvent.click(plain)
  expect(pressedStates(canvas)).toEqual(['false', 'true'])
  await userEvent.unhover(plain)
  expect(inEachLook(() => look(plain))).toEqual(inEachLook(restLook))
  expect(onPressedChange.mock.calls.map(([value]) => value)).toEqual([true, false])
})

// components::REQ-006/AC-02 and components::REQ-001/AC-01: Tab reaches a selectable card, which shows keyboard focus;
// Space and Enter press and release it as they do a button; focus from the pointer shows no outline
test('keyboard focus outlines a selectable card, and Space and Enter press it', async () => {
  const onPressedChange = reported()
  const canvas = mount(<Selectable />)
  const plain = card(canvas, 'plain')
  await userEvent.tab()
  expect(document.activeElement).toBe(plain)
  expect(keyboardFocus(plain)).toEqual(shownFocus())
  // selection-look::REQ-003/AC-02: keyboard focus gives the unpressed card its ground under the pointer
  expect(inEachLook(() => look(plain).ground)).toEqual(inEachLook(() => hoveredLook().ground))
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
// middle, or from its left edge, `down` pixels below its top. The screenshot starts on the device pixel the element's
// edge falls in, and the element's box is drawn from the device pixel its edge rounds to: where the edge falls inside
// a pixel (a card 354.5px down), the screenshot's first pixel lies outside the element, on the page or on the
// element's own shadow, and is skipped.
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
  const edge = element.getBoundingClientRect()[from] * window.devicePixelRatio
  const first = Math.round(edge) - Math.floor(edge)
  return Array.from({ length: count }, (_, pixel) => colour(first + Math.floor((pixel + 0.5) * scale)))
}

// selection-look, a selectable card whose image runs to its edge: the outline of keyboard focus
// (components::REQ-001/AC-01) is drawn over the image, along the card's top edge and along its sides beside the image,
// which shows just inside it. Read from a screenshot: which of two layers the browser paints on top is in no computed
// value. That the chosen border lies outside the box the image fills, the Image story checks.
test('keyboard focus on a pressed selectable card draws its outline over an image that runs to its edges', async () => {
  const canvas = mount(<Image />)
  const element = card(canvas, 'pressed')
  await (part(element, 'image') as HTMLImageElement).decode()
  await userEvent.tab()
  expect(document.activeElement).toBe(element)
  const ring = computed('color', 'var(--ring)')
  const image = computed('color', '#a3a3a3')
  expect({ top: await inwards(element, 'top', 3), left: await inwards(element, 'left', 3, 40) }).toEqual({
    top: [ring, ring, image],
    left: [ring, ring, image],
  })
})
