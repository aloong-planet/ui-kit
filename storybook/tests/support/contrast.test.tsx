// The contrast measurement the text-contrast tests stand on (support/contrast.ts), against values worked out by hand
// from WCAG 2.x's formula: the ratio, the level AA asks of a size and weight, and the texts and grounds it reads off
// a page.
import { afterEach, expect, test } from 'vitest'
import { contrast, requiredRatio, textContrasts, type RGB } from './contrast'

const black: RGB = [0, 0, 0]
const white: RGB = [255, 255, 255]

test.each([
  { first: black, second: white, ratio: 21 },
  { first: white, second: black, ratio: 21 },
  { first: white, second: white, ratio: 1 },
])('the contrast of $first against $second is $ratio', ({ first, second, ratio }) => {
  expect(contrast(first, second)).toBeCloseTo(ratio, 5)
})

// WCAG 2.x large-scale text: at least 18pt (24px), or 14pt (18.66px) and bold
test.each([
  { size: 24, weight: 400, required: 3 },
  { size: 23.9, weight: 400, required: 4.5 },
  { size: 18.66, weight: 700, required: 3 },
  { size: 18.66, weight: 600, required: 4.5 },
  { size: 18, weight: 700, required: 4.5 },
])('text of $size px in weight $weight needs $required:1', ({ size, weight, required }) => {
  expect(requiredRatio(size, weight)).toBe(required)
})

let fixture: HTMLElement | undefined

afterEach(() => fixture?.remove())

test('texts are read with the colour they are drawn in, on the ground behind them, and the ratio their size asks', () => {
  fixture = document.body.appendChild(document.createElement('div'))
  fixture.style.background = '#ffffff'
  fixture.innerHTML = `
    <style>.placeholder::placeholder { color: #767676 }</style>
    <span style="color: #000000">Black</span>
    <div style="background: linear-gradient(transparent, rgba(0, 0, 0, 0.5)), rgba(0, 0, 0, 0.5)"><span style="color: #ffffff">White on half black</span></div>
    <span style="color: #000000; opacity: 0.5">Half black</span>
    <span style="color: #949494; font-size: 24px">Large</span>
    <input class="placeholder" placeholder="Search" style="background: #ffffff" />
    <select style="color: #000000; background: #ffffff"><option>March</option></select>
    <button disabled style="color: #cccccc; background: #ffffff">Off</button>
    <div style="opacity: 0.45"><span style="color: #000000">Label of a disabled field</span><input disabled /></div>
    <div style="opacity: 0.45"><span style="color: #000000">Faded, nothing disabled</span></div>
    <span style="position: absolute; width: 1px; height: 1px; overflow: hidden">For screen readers</span>
    <span style="position: absolute; top: -2000px">Above the page</span>
    <svg style="color: #000000"><text y="20" fill="#767676">In a drawing</text></svg>
    <div style="background-image: url(data:,)"><span style="color: #000000">On an image</span></div>
  `
  const read = textContrasts(fixture).map(({ text, ratio, required, disabled }) => ({
    text,
    ratio: ratio === null ? null : Math.round(ratio * 10) / 10,
    required,
    disabled,
  }))
  // Worked by hand: 50% black over white, the lighter end of the gradient over it, and black at half opacity on white, are mid grey (127.5), 3.98:1 against
  // white or black; #767676 on white is 4.54:1; #949494 on white is 3.03:1; black at 45% on white (140.25) is 3.35:1
  expect(read).toEqual([
    { text: 'Black', ratio: 21, required: 4.5, disabled: false },
    { text: 'White on half black', ratio: 4, required: 4.5, disabled: false },
    { text: 'Half black', ratio: 4, required: 4.5, disabled: false },
    { text: 'Large', ratio: 3, required: 3, disabled: false },
    { text: 'Search', ratio: 4.5, required: 4.5, disabled: false },
    { text: 'March', ratio: 21, required: 4.5, disabled: false },
    { text: 'Off', ratio: 1.6, required: 4.5, disabled: true },
    { text: 'Label of a disabled field', ratio: 3.4, required: 4.5, disabled: true },
    { text: 'Faded, nothing disabled', ratio: 3.4, required: 4.5, disabled: false },
    { text: 'In a drawing', ratio: 4.5, required: 4.5, disabled: false },
    { text: 'On an image', ratio: null, required: 4.5, disabled: false },
  ])
})
