// The contrast the charts spec's Implementation Decisions ask of the five chart colours (theming::REQ-004): 3:1 against
// every ground a chart stands on, in every theme and in light and dark. Their values are written out in
// stories/theming-token-values.ts; a theme's grounds can change without them.
import { afterEach, expect, test } from 'vitest'
import { computed } from '../stories/support/computed'
import '../src/styles.css'
import { contrast, paint, type RGB } from './support/contrast'

const root = document.documentElement

afterEach(() => {
  root.removeAttribute('data-theme')
  root.classList.remove('dark')
})

const drawn = (token: string) => paint(computed('color', `var(${token})`)).slice(0, 3) as RGB

test.each(['purple', 'blue', 'amber'])('the chart colours stand out from the grounds of %s', (theme) => {
  const ratios = [false, true].flatMap((dark) => {
    root.setAttribute('data-theme', theme)
    root.classList.toggle('dark', dark)
    return ['--card', '--background'].flatMap((ground) =>
      [1, 2, 3, 4, 5].map((colour) => ({ dark, ground, colour, ratio: contrast(drawn(`--chart-${colour}`), drawn(ground)) })),
    )
  })
  expect(ratios).toHaveLength(20)
  expect(ratios.filter(({ ratio }) => !(ratio >= 3))).toEqual([])
})
