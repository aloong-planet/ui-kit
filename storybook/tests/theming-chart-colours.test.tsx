// What the charts spec's Implementation Decisions ask of the five chart colours (theming::REQ-004): 3:1 against every
// ground a chart stands on, in every theme and in light and dark, and any two apart from each other, also for a reader
// who cannot tell red from green. Their values are written out in stories/theming-token-values.ts; a theme's grounds can
// change without them.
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

// Colour vision without the long or the medium cones: Machado, Oliveira and Fernandes 2009, severity 1, in linear RGB
const protanopia = [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]
const deuteranopia = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]]
const fullVision = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]

// Björn Ottosson's OKLab, from linear RGB
const toCones = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]]
const toLab = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]]

const times = (matrix: number[][], vector: number[]) => matrix.map((row) => row.reduce((sum, one, i) => sum + one * vector[i], 0))

// How far apart two colours look, as a distance in OKLab, ×100
function distance(vision: number[][], first: RGB, second: RGB): number {
  const [one, other] = [first, second].map((colour) => {
    const linear = colour.map((channel) => channel / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    const seen = times(vision, linear).map((channel) => Math.min(1, Math.max(0, channel)))
    return times(toLab, times(toCones, seen).map(Math.cbrt))
  })
  return 100 * Math.hypot(...one.map((value, i) => value - other[i]))
}

test('any two chart colours can be told apart, also without red or green', () => {
  // The measure itself: black and white are 1 apart in lightness, and a red and a green that differ for most readers
  // come close together without green
  expect(distance(fullVision, [0, 0, 0], [255, 255, 255])).toBeCloseTo(100, 1)
  expect(distance(fullVision, [200, 80, 60], [110, 130, 50])).toBeGreaterThan(15)
  expect(distance(deuteranopia, [200, 80, 60], [110, 130, 50])).toBeLessThan(8)

  const close: string[] = []
  for (const dark of [false, true]) {
    root.classList.toggle('dark', dark)
    const colours = [1, 2, 3, 4, 5].map((colour) => drawn(`--chart-${colour}`))
    expect(new Set(colours.map(String)).size).toBe(5)
    colours.forEach((first, i) => colours.slice(i + 1).forEach((second, j) => {
      for (const [least, vision] of [[8, protanopia], [8, deuteranopia], [15, fullVision]] as const) {
        const apart = distance(vision, first, second)
        if (!(apart >= least)) close.push(`${dark ? 'dark' : 'light'} ${i + 1} and ${i + j + 2}: ${apart}`)
      }
    }))
  }
  expect(close).toEqual([])
})
