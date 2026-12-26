// components::REQ-012 and components::CON-002 on the Skeleton, in a consumer of the kit. Its pulse, and its stillness
// when the system asks for reduced motion, are checked in tests/components-skeleton.test.tsx, which tells the browser
// what the system asks for; a play function cannot.
import { Skeleton, type SkeletonProps } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { computed } from './support/computed'

const meta = {
  title: 'Components/Skeleton',
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

// The placeholder of a list row as an app draws one while it loads: a title line and a shorter line under it, each
// sized by the caller's classes
function Row({ variant }: Pick<SkeletonProps, 'variant'>) {
  return (
    <div className="flex w-72 flex-col gap-2">
      <Skeleton data-block="title" variant={variant} className="h-3.5 w-48" />
      <Skeleton data-block="line" variant={variant} className="h-3 w-full" />
    </div>
  )
}

// components::REQ-012/AC-02, components::REQ-012/AC-04 and the ground of components::REQ-012/AC-03 on one variant
async function checkBlocks(canvasElement: HTMLElement, ground: string) {
  const sizes = { title: { width: 192, height: 14 }, line: { width: 288, height: 12 } }
  for (const [name, size] of Object.entries(sizes)) {
    const block = canvasElement.querySelector<HTMLElement>(`[data-block="${name}"]`)
    if (!block) throw new Error(`no ${name} block`)
    const style = getComputedStyle(block)
    const rect = block.getBoundingClientRect()
    await expect({
      name,
      hidden: block.getAttribute('aria-hidden'),
      pointer: style.pointerEvents,
      ground: style.backgroundColor,
      radius: style.borderTopLeftRadius,
      size: { width: rect.width, height: rect.height },
    }).toEqual({
      name,
      hidden: 'true',
      pointer: 'none',
      ground,
      radius: '5px',
      size,
    })
  }
}

// The default block, in `--track`: a skeleton given no variant
export const Default: Story = {
  render: () => <Row />,
  play: async ({ canvasElement }) => {
    await checkBlocks(canvasElement, computed('color', 'var(--track)'))
  },
}

// The `deep` block, in `--track-hover`
export const Deep: Story = {
  render: () => <Row variant="deep" />,
  play: async ({ canvasElement }) => {
    await checkBlocks(canvasElement, computed('color', 'var(--track-hover)'))
  },
}
