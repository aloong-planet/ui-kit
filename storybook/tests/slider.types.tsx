// slider::REQ-001/AC-01, slider::REQ-001/AC-02, slider::REQ-001/AC-07 and components::CON-001, type-checked by
// `pnpm typecheck`, never run: each use marked `@ts-expect-error` breaks one rule and fails the type check, and the
// first uses keep every rule while passing the props an app needs.
import { Slider, type SliderProps } from '@aloong-planet/ui'

declare const volume: number
declare const setVolume: (value: number) => void
declare const price: [number, number]
declare const setPrice: (value: [number, number]) => void
const percent = (value: number) => `${value}%`
const dollars = (value: number) => `$${value}`
const span = ([low, high]: [number, number]) => `$${low} to $${high}`

export const examples = <>
  <Slider label="Volume" formatValue={percent} defaultValue={40} />
  <Slider label="Volume" formatValue={percent} value={volume} onValueChange={(value) => setVolume(value)} onValueCommit={setVolume} />
  <Slider label="Volume" formatValue={percent} defaultValue={40} min={10} max={50} step={5} name="volume" disabled className="w-60" />
  <Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={['Lowest price', 'Highest price']} value={price} onValueChange={(value) => setPrice(value)} onValueCommit={setPrice} />
  <Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={['Lowest price', 'Highest price']} defaultValue={[20, 80]} />
  {/* @ts-expect-error A slider needs its label. */}
  <Slider formatValue={percent} defaultValue={40} />
  {/* @ts-expect-error The label is plain text. */}
  <Slider label={<strong>Volume</strong>} formatValue={percent} defaultValue={40} />
  {/* @ts-expect-error The label names the slider; aria-label would replace it. */}
  <Slider label="Volume" aria-label="Volume" formatValue={percent} defaultValue={40} />
  {/* @ts-expect-error The label names the slider; aria-labelledby would replace it. */}
  <Slider label="Volume" aria-labelledby="volume-heading" formatValue={percent} defaultValue={40} />
  {/* @ts-expect-error A slider needs a value or an initial value. */}
  <Slider label="Volume" formatValue={percent} />
  {/* @ts-expect-error Only one owner can hold the value. */}
  <Slider label="Volume" formatValue={percent} value={40} defaultValue={40} />
  {/* @ts-expect-error The value's text is the app's. */}
  <Slider label="Volume" defaultValue={40} />
  {/* @ts-expect-error A range's text is the app's. */}
  <Slider label="Price" formatValue={dollars} thumbLabels={['Lowest price', 'Highest price']} defaultValue={[20, 80]} />
  {/* @ts-expect-error A range's thumbs are named by the app. */}
  <Slider label="Price" formatValue={dollars} formatRange={span} defaultValue={[20, 80]} />
  {/* @ts-expect-error One thumb takes no range text. */}
  <Slider label="Volume" formatValue={percent} formatRange={span} defaultValue={40} />
  {/* @ts-expect-error One thumb takes no thumb names. */}
  <Slider label="Volume" formatValue={percent} thumbLabels={['Low', 'High']} defaultValue={40} />
  {/* @ts-expect-error One thumb reports a number. */}
  <Slider label="Volume" formatValue={percent} defaultValue={40} onValueChange={(value: [number, number]) => setPrice(value)} />
  {/* @ts-expect-error A range reports a pair. */}
  <Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={['Low', 'High']} defaultValue={[20, 80]} onValueChange={(value: number) => setVolume(value)} />
</>

export const props: SliderProps<number> = { label: 'Volume', formatValue: percent, defaultValue: 40 }
