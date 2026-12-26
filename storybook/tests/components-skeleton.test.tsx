// The Skeleton's stories (stories/components-skeleton.stories.tsx) without and with the system asking for reduced motion,
// which the browser is told through the Chrome DevTools Protocol, as it would read the setting of a user's system. Each
// story is rendered as Storybook renders it, inside the toolbar's ThemeProvider.
import { composeStories } from '@storybook/react-vite'
import { afterEach, expect, test } from 'vitest'
import { cdp } from 'vitest/browser'
import preview from '../.storybook/preview'
import * as stories from '../stories/components-skeleton.stories'
import { mount, unmount } from './support/mount'

const { Default, Deep } = composeStories(stories, preview)

const reducedMotion = (value: 'reduce' | 'no-preference') =>
  cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] })

// As the other tests run (vite.config.ts)
afterEach(async () => {
  unmount()
  await reducedMotion('reduce')
})

// components::REQ-012/AC-01. The blocks are first seen pulsing in the same page, as components::REQ-012/AC-03 says, so
// the stillness comes from the setting and not from a pulse that never ran.
test('no block pulses when the system asks for reduced motion', async () => {
  await reducedMotion('no-preference')
  const canvas = mount(
    <>
      <Default />
      <Deep />
    </>,
  )
  const blocks = [...canvas.querySelectorAll<HTMLElement>('[data-block]')]
  expect(blocks.length).toBe(4)
  const pulses = blocks.map((block) => {
    const style = getComputedStyle(block)
    const keyframes = block.getAnimations().map(({ effect }) => (effect instanceof KeyframeEffect ? effect.getKeyframes() : []))
    return {
      timing: [style.animationDuration, style.animationTimingFunction, style.animationIterationCount],
      keyframes: keyframes.map((steps) => steps.map(({ offset, opacity }) => [offset, opacity])),
    }
  })
  const pulse = { timing: ['1.6s', 'ease-in-out', 'infinite'], keyframes: [[[0, '0.55'], [0.5, '1'], [1, '0.55']]] }
  expect(pulses).toEqual([pulse, pulse, pulse, pulse])
  await reducedMotion('reduce')
  expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true)
  expect(blocks.map((block) => [block.getAnimations().length, getComputedStyle(block).animationName])).toEqual([
    [0, 'none'],
    [0, 'none'],
    [0, 'none'],
    [0, 'none'],
  ])
})
