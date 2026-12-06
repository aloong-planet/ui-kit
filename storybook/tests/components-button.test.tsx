// The Button's stories (stories/components-button.stories.tsx) under a real pointer and keyboard: Playwright's, which
// the browser treats as the user's, so it applies `:hover` and `:focus-visible` as it would for a person. Each story is
// rendered as Storybook renders it, inside the toolbar's ThemeProvider.
import { applyTheme } from '@aloong-planet/ui/apply-theme'
import { composeStories } from '@storybook/react-vite'
import { afterEach, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-button.stories'
import { button } from '../stories/support/button'
import { computed } from '../stories/support/computed'
import { keyboardFocus, shownFocus } from './support/focus'
import { mount, unmount } from './support/mount'

const { Variants, Sizes, NarrowRow, Disabled } = composeStories(stories, preview)

afterEach(unmount)

// The colours a button shows; the border's and the underline's only where it has them (`link` has no border and is
// the only one underlined)
function look(element: Element) {
  const style = getComputedStyle(element)
  return {
    ground: style.backgroundColor,
    border: style.borderTopWidth === '0px' ? undefined : style.borderTopColor,
    text: style.color,
    underline: style.textDecorationLine === 'none' ? undefined : style.textDecorationColor,
  }
}

const variants = ['default', 'primary', 'danger', 'ghost', 'link']

// components::REQ-002/AC-01: under the pointer, `default` takes a `--primary` border and the wash, `ghost` the wash and
// `--primary` text, and `link` `--foreground` text with an underline in the text colour; `primary` and `danger`, whose
// rows describe no change, keep their look at rest
test('each variant under the pointer shows the look its row describes', async () => {
  const canvas = mount(<Variants />)
  const atRest = Object.fromEntries(variants.map((name) => [name, look(button(canvas, name))]))
  const underPointer = {
    default: { ...atRest.default, ground: computed('color', 'var(--accent)'), border: computed('color', 'var(--primary)') },
    primary: atRest.primary,
    danger: atRest.danger,
    ghost: { ...atRest.ghost, ground: computed('color', 'var(--accent)'), text: computed('color', 'var(--primary)') },
    link: {
      ...atRest.link,
      text: computed('color', 'var(--foreground)'),
      underline: computed('color', 'var(--foreground)'),
    },
  }
  expect(atRest.default.border).not.toBe(underPointer.default.border)
  for (const name of variants) {
    const element = button(canvas, name)
    await userEvent.hover(element)
    expect({ name, ...look(element) }).toEqual({ name, ...underPointer[name as keyof typeof underPointer] })
  }
})

test('large buttons follow their variant at rest and on hover across themes and modes', async () => {
  const canvas = mount(<Sizes />)
  await userEvent.hover(button(canvas, 'default icon'))
  for (const theme of ['purple', 'blue', 'amber'] as const) {
    for (const mode of ['light', 'dark', 'system'] as const) {
      applyTheme(theme, mode)
      expect(look(button(canvas, 'primary lg')).ground).toBe(computed('color', 'var(--primary)'))
      for (const variant of ['default', 'primary', 'danger', 'ghost']) {
        const large = button(canvas, `${variant} lg`)
        const regular = button(canvas, `${variant} default`)
        expect(look(large)).toEqual(look(regular))
        expect(getComputedStyle(large).transitionDuration).toBe('0s')
        await userEvent.hover(regular)
        const hovered = look(regular)
        await userEvent.hover(large)
        expect(look(large)).toEqual(hovered)
      }
    }
  }
})

test('a narrow row keeps the short target, full accessible label and separate hit areas', async () => {
  const canvas = mount(<NarrowRow />)
  const short = button(canvas, 'short')
  const long = button(canvas, 'long')
  const next = button(canvas, 'next')
  const shortBox = short.getBoundingClientRect()
  expect([shortBox.width, shortBox.height]).toEqual([44, 44])
  expect(long).toHaveAccessibleName('Open the next project in the list')
  expect(long.scrollWidth).toBeGreaterThan(long.clientWidth)
  const style = getComputedStyle(long)
  expect([style.whiteSpace, style.textOverflow, style.overflowX]).toEqual(['nowrap', 'ellipsis', 'hidden'])
  for (const element of [short, long, next]) {
    const rect = element.getBoundingClientRect()
    const hit = (x: number) => document.elementFromPoint(x, rect.top + rect.height / 2)?.closest('button')
    expect(hit(rect.left + 1)).toBe(element)
    expect(hit(rect.right - 1)).toBe(element)
    expect(hit(rect.left - 1)).toBeNull()
    expect(hit(rect.right + 1)).toBeNull()
  }
  await userEvent.tab()
  await userEvent.tab()
  expect(document.activeElement).toBe(long)
  // A `primary` button: the outline in its text's colour
  expect(keyboardFocus(long)).toEqual(shownFocus(getComputedStyle(long).color))
  await userEvent.click(next)
  await userEvent.click(long)
  expect(document.activeElement).toBe(long)
  expect(style.outlineStyle).toBe('none')
})

// components::REQ-001/AC-01 and selection-look::REQ-007: keyboard focus shows its outline on each variant, in the
// text's colour on the solid fills of `primary` and `danger`, and the glow in glass; focus from the pointer shows none
test('keyboard focus outlines every variant, in its text colour on a solid fill, and pointer focus does not', async () => {
  const canvas = mount(<Variants />)
  const onFill = ['primary', 'danger']
  for (const name of variants) {
    const element = button(canvas, name)
    await userEvent.tab()
    expect(document.activeElement).toBe(element)
    const colour = onFill.includes(name) ? getComputedStyle(element).color : undefined
    expect({ name, focus: keyboardFocus(element) }).toEqual({ name, focus: shownFocus(colour) })
  }
  for (const name of variants) {
    const element = button(canvas, name)
    await userEvent.click(element)
    expect(document.activeElement).toBe(element)
    expect({ name, style: getComputedStyle(element).outlineStyle }).toEqual({ name, style: 'none' })
  }
})

// components::REQ-001/AC-02: a disabled button keeps its look under the pointer, and neither a click nor the keyboard
// activates it. The pointer is moved onto it whatever lies there, since a disabled button lets the pointer through.
test('a disabled button ignores the pointer and cannot be activated by pointer or keyboard', async () => {
  const canvas = mount(<Disabled />)
  const { onClick } = Disabled.args
  const names = ['default', 'primary', 'danger', 'ghost', 'icon', 'link']
  for (const name of names) {
    const element = button(canvas, name)
    const atRest = look(element)
    await userEvent.hover(element, { force: true })
    expect({ name, ...look(element) }).toEqual({ name, ...atRest })
    await userEvent.click(element, { force: true })
  }
  await userEvent.tab()
  expect(names.map((name) => button(canvas, name)).includes(document.activeElement as HTMLButtonElement)).toBe(
    false,
  )
  await userEvent.keyboard('{Enter} ')
  expect(onClick).not.toHaveBeenCalled()
})
