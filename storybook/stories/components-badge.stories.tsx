// components::REQ-007 and components::CON-002 on the Badge, in a consumer of the kit.
import { Badge, type BadgeProps } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Check } from 'lucide-react'
import { expect } from 'storybook/test'
import { computed } from './support/computed'
import './theming-app-tokens.css'

const meta = {
  title: 'Components/Badge',
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

type Variant = NonNullable<BadgeProps['variant']>

// What each variant's row describes: its ground, its border's style and colour, its text colour and its weight
const looks: Record<Variant, { ground: string; border: [string, string]; text: string; weight: string }> = {
  neutral: { ground: 'transparent', border: ['solid', 'var(--border-strong)'], text: 'var(--muted-foreground)', weight: '500' },
  dashed: { ground: 'transparent', border: ['dashed', 'var(--border-dashed)'], text: 'var(--muted-foreground)', weight: '500' },
  muted: { ground: 'var(--neutral)', border: ['solid', 'transparent'], text: 'var(--neutral-foreground)', weight: '500' },
  primary: { ground: 'var(--badge)', border: ['solid', 'transparent'], text: 'var(--accent-foreground)', weight: '500' },
  'primary-outline': { ground: 'transparent', border: ['solid', 'var(--badge-outline)'], text: 'var(--accent-foreground)', weight: '500' },
  success: { ground: 'var(--success)', border: ['solid', 'transparent'], text: 'var(--success-foreground)', weight: '500' },
  warning: { ground: 'var(--warning)', border: ['solid', 'transparent'], text: 'var(--warning-foreground)', weight: '500' },
  note: { ground: 'var(--note)', border: ['solid', 'transparent'], text: 'var(--note-foreground)', weight: '500' },
  risk: { ground: 'transparent', border: ['dashed', 'var(--risk)'], text: 'var(--risk-foreground)', weight: '500' },
  count: { ground: 'var(--badge)', border: ['solid', 'transparent'], text: 'var(--accent-foreground)', weight: '600' },
}

const labels: Record<Variant, string> = {
  neutral: 'Draft',
  dashed: 'Optional',
  muted: 'Archived',
  primary: 'Default',
  'primary-outline': 'Beta',
  success: 'Passed',
  warning: 'Stale',
  note: 'Pinned',
  risk: 'Unverified',
  count: '3',
}

function look(element: HTMLElement) {
  const style = getComputedStyle(element)
  return {
    ground: style.backgroundColor,
    border: [style.borderTopStyle, style.borderTopColor],
    text: style.color,
    weight: style.fontWeight,
  }
}

// The box every badge shares: 18px tall with a 1px border, its text in `text-xs` (11px), 6px from its sides
function box(element: HTMLElement) {
  const style = getComputedStyle(element)
  return {
    height: element.getBoundingClientRect().height,
    borderWidth: style.borderTopWidth,
    fontSize: style.fontSize,
    padding: [style.paddingLeft, style.paddingRight],
  }
}
const sharedBox = { height: 18, borderWidth: '1px', fontSize: '11px', padding: ['6px', '6px'] }

function badge(canvasElement: HTMLElement, variant: string): HTMLElement {
  const element = canvasElement.querySelector<HTMLElement>(`[data-variant="${variant}"]`)
  if (!element) throw new Error(`no ${variant} badge`)
  return element
}

// components::REQ-007/AC-01, components::REQ-007/AC-04: every variant in a row. The `neutral` badge is given no
// variant.
export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(labels) as Variant[]).map((variant) => (
        <Badge key={variant} data-variant={variant} {...(variant === 'neutral' ? {} : { variant })}>
          {labels[variant]}
        </Badge>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const variants = Object.keys(looks) as Variant[]
    await expect(variants.length).toBe(10)
    for (const variant of variants) {
      const element = badge(canvasElement, variant)
      const expected = looks[variant]
      await expect({ variant, text: element.textContent, look: look(element), box: box(element) }).toEqual({
        variant,
        text: labels[variant],
        look: {
          ground: computed('color', expected.ground),
          border: [expected.border[0], computed('color', expected.border[1])],
          text: computed('color', expected.text),
          weight: expected.weight,
        },
        box: sharedBox,
      })
      const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius)
      const { width, height } = element.getBoundingClientRect()
      if (variant === 'count')
        await expect({ variant, fullyRounded: radius >= height / 2, wideEnough: width >= height }).toEqual({
          variant,
          fullyRounded: true,
          wideEnough: true,
        })
      else await expect({ variant, radius }).toEqual({ variant, radius: 9 })
    }
  },
}

// components::REQ-007/AC-02, components::REQ-007/AC-04: a badge with a leading icon. The icon is the story's own; the
// kit draws whatever icon the caller passes.
export const WithIcon: Story = {
  render: () => (
    <Badge data-variant="success" variant="success">
      <Check />
      Passed
    </Badge>
  ),
  play: async ({ canvasElement }) => {
    const element = badge(canvasElement, 'success')
    const icon = element.querySelector('svg')
    const text = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)
    if (!icon || !text) throw new Error('no icon or text in the badge')
    const range = document.createRange()
    range.selectNodeContents(text)
    const iconRect = icon.getBoundingClientRect()
    await expect({
      icon: { width: iconRect.width, height: iconRect.height },
      gap: Math.round((range.getBoundingClientRect().left - iconRect.right) * 100) / 100,
      box: box(element),
    }).toEqual({ icon: { width: 10, height: 10 }, gap: 3, box: sharedBox })
  },
}

// components::REQ-007/AC-03: a badge coloured with an app token through its classes; its box and border style are kept.
// The `risk` badge has colours of its own for all three and a dashed border; the app token is a fixture
// (theming-app-tokens.css).
export const AppColours: Story = {
  render: () => (
    <Badge
      data-variant="risk"
      variant="risk"
      className="border-(--fixture-app-token) bg-(--fixture-app-token) text-(--fixture-app-token)"
    >
      Skill
    </Badge>
  ),
  play: async ({ canvasElement }) => {
    const element = badge(canvasElement, 'risk')
    const app = computed('color', 'var(--fixture-app-token)')
    await expect({ look: look(element), box: box(element) }).toEqual({
      look: { ground: app, border: ['dashed', app], text: app, weight: '500' },
      box: sharedBox,
    })
  },
}

// components::REQ-001/AC-05: a label longer than the space; the badge's height and its place inside its column are
// measured as well
export const LongLabel: Story = {
  render: () => (
    <div data-column className="w-32 border border-dashed border-border-strong p-2">
      <Badge data-variant="primary" variant="primary">
        Every conversation in this project
      </Badge>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const column = canvasElement.querySelector('[data-column]')?.getBoundingClientRect()
    if (!column) throw new Error('no column')
    const element = badge(canvasElement, 'primary')
    const style = getComputedStyle(element)
    const rect = element.getBoundingClientRect()
    await expect({
      cut: style.textOverflow === 'ellipsis' && style.whiteSpace === 'nowrap' && element.scrollWidth > element.clientWidth,
      height: rect.height,
      inside: rect.right <= column.right,
    }).toEqual({ cut: true, height: 18, inside: true })
  },
}
