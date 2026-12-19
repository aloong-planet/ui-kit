// slider::REQ-001, slider::REQ-002 and components::CON-002 on the Slider, in a consumer of the kit. Pointer, keyboard,
// form submission and the look in each theme are checked in tests/slider.test.tsx. Base UI shows the thumbs once it has
// measured them, after the first render, so the plays wait for them.
import { Slider } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'

export default { title: 'Components/Slider', component: Slider } satisfies Meta<typeof Slider>

type Story = StoryObj<typeof Slider>

const percent = (value: number) => (value === 0 ? 'Muted' : `${value}%`)
const dollars = (value: number) => `$${value}`
const span = ([low, high]: [number, number]) => `$${low} to $${high}`
const priceThumbs: [string, string] = ['Lowest price', 'Highest price']

export const Default: Story = {
  render: () => <Slider label="Volume" formatValue={percent} defaultValue={40} />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuetext', '40%')
    await expect(canvas.getByText('40%')).toBeVisible()
  },
}

export const AtMin: Story = {
  render: () => <Slider label="Volume" formatValue={percent} defaultValue={0} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Muted')).toBeVisible()
  },
}

export const AtMax: Story = {
  render: () => <Slider label="Volume" formatValue={percent} defaultValue={100} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('100%')).toBeVisible()
  },
}

export const Range: Story = {
  render: () => <Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} min={0} max={1000} step={10} defaultValue={[120, 480]} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('$120 to $480')).toBeVisible()
    await expect(await canvas.findByRole('slider', { name: 'Lowest price' })).toHaveAttribute('aria-valuetext', '$120')
    await expect(await canvas.findByRole('slider', { name: 'Highest price' })).toHaveAttribute('aria-valuetext', '$480')
  },
}

export const RangeAtOneValue: Story = {
  render: () => <Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} min={0} max={1000} step={10} defaultValue={[300, 300]} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('$300 to $300')).toBeVisible()
  },
}

// slider::REQ-002/AC-04: the look of keyboard focus, for the owner to confirm. Focus moved by a script shows the
// keyboard's outline when no pointer has been used on the page.
export const KeyboardFocus: Story = {
  render: () => <Slider label="Volume" formatValue={percent} defaultValue={40} />,
  play: async ({ canvas }) => {
    const thumb = await canvas.findByRole('slider', { name: 'Volume' })
    thumb.focus()
  },
}

export const RangeKeyboardFocus: Story = {
  render: () => <Slider label="Price" formatValue={dollars} formatRange={span} thumbLabels={priceThumbs} min={0} max={1000} step={10} defaultValue={[120, 480]} />,
  play: async ({ canvas }) => {
    const thumb = await canvas.findByRole('slider', { name: 'Highest price' })
    thumb.focus()
  },
}

export const Disabled: Story = {
  render: () => <Slider label="Volume" formatValue={percent} defaultValue={40} disabled />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('slider', { name: 'Volume' })).toBeDisabled()
  },
}

export const LongLabel: Story = {
  render: () => <div className="w-64">
    <Slider label="Most the whole team may spend each month" formatValue={(value) => `$${value * 50} a month`} defaultValue={48} />
  </div>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('$2400 a month')).toBeVisible()
  },
}
