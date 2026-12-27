// components::REQ-003, the shared states of components::REQ-001 and components::CON-002 on the SearchBox, in a consumer
// of the kit. The absence of a clear button under a real pointer is checked in tests/components-search-box.test.tsx,
// since a play function's events do not reach the controls the browser draws inside a field; the focus checks stand
// beside it there. Focus given in a play function does make the browser apply `:focus`.
import { SearchBox } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { computed } from './support/computed'

const meta = {
  title: 'Components/Search box',
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

// The placeholder and the accessible name differ, so that the name read is the one passed as the name and not the
// placeholder, which a browser falls back to for a field without a name
export const Default: Story = {
  render: () => <SearchBox className="w-64" placeholder="Name or path" aria-label="Search projects" />,
  // components::REQ-003/AC-03, components::REQ-003/AC-04 and package::REQ-002/AC-01: the ground, border, placeholder
  // and height are read from the rendered SearchBox, which shows that the consumer has compiled its classes from the
  // package; the field is found as a search field under the name passed
  play: async ({ canvas }) => {
    const field = canvas.getByRole('searchbox', { name: 'Search projects' })
    const style = getComputedStyle(field)
    await expect({
      ground: style.backgroundColor,
      border: [style.borderTopWidth, style.borderTopColor],
      placeholder: field.getAttribute('placeholder'),
      height: field.getBoundingClientRect().height,
    }).toEqual({
      ground: computed('color', 'var(--field)'),
      border: ['1px', computed('color', 'var(--field-border)')],
      placeholder: 'Name or path',
      height: 28,
    })
    // components::REQ-003/AC-01: the icon's place is read against the field's box, and the text typed starts at the
    // field's content box
    const icon = canvas.getByRole('searchbox').parentElement?.querySelector('svg')
    if (!icon) throw new Error('no icon')
    const box = field.getBoundingClientRect()
    const iconRect = icon.getBoundingClientRect()
    await expect({
      icon: {
        left: iconRect.left - box.left,
        width: iconRect.width,
        height: iconRect.height,
        middle: iconRect.top + iconRect.height / 2 - (box.top + box.height / 2),
      },
      textStart: parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
    }).toEqual({ icon: { left: 9, width: 14, height: 14, middle: 0 }, textStart: 29 })
  },
}

// components::REQ-001/AC-02: a disabled search box, holding a value; the opacity is read on the box around the field
// and its icon
export const Disabled: Story = {
  render: () => (
    <SearchBox className="w-64" placeholder="Name or path" aria-label="Search projects" defaultValue="agent" disabled />
  ),
  play: async ({ canvas }) => {
    const field = canvas.getByRole('searchbox', { name: 'Search projects' })
    const box = field.parentElement
    if (!box?.contains(field.parentElement?.querySelector('svg') ?? null)) throw new Error('no box around the icon')
    await expect({ disabled: (field as HTMLInputElement).disabled, opacity: getComputedStyle(box).opacity }).toEqual({
      disabled: true,
      opacity: '0.45',
    })
  },
}
