// text-field::REQ-004, with the label, message and look of text-field::REQ-002 and text-field::REQ-003, and
// components::CON-002 on the TextArea, in a consumer of the kit. Focus, typing, Return, resizing and scrolling are
// checked in tests/text-field-text-area.test.tsx, with Playwright's pointer and keyboard.
import { TextArea, type TextAreaProps } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect } from 'storybook/test'
import { cast } from './support/choice'
import { computed } from './support/computed'

const meta = {
  title: 'Components/Text area',
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

// A text area whose value the story holds, as an app holds it
function HeldArea({ initial, ...props }: Omit<TextAreaProps, 'value' | 'onValueChange'> & { initial: string }) {
  const [value, setValue] = useState(initial)
  return <TextArea {...props} value={value} onValueChange={setValue} />
}

function parts(canvasElement: HTMLElement) {
  const area = canvasElement.querySelector('textarea')
  const label = canvasElement.querySelector('label')
  if (!area || !label) throw new Error('no text area')
  return { area, label, message: canvasElement.querySelector('p') }
}

// As Chromium writes the stack back: it gives `BlinkMacSystemFont` as `system-ui`
const sans = '-apple-system, "system-ui", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'
const mono = 'ui-monospace, Menlo, monospace'

export const Empty: Story = {
  render: () => <TextArea className="w-80" label="Summary" placeholder="What changed and why" />,
  // text-field::REQ-004/AC-01, text-field::REQ-004/AC-02, text-field::REQ-003/AC-01 and text-field::REQ-003/AC-04: the
  // text area is found by its label; its box, three lines tall, its placeholder and its label are read
  play: async ({ canvas, canvasElement }) => {
    const textbox = canvas.getByRole('textbox', { name: 'Summary' })
    const { area, label, message } = parts(canvasElement)
    await expect(textbox).toBe(area)
    await expect({
      invalid: area.getAttribute('aria-invalid'),
      description: area.getAttribute('aria-describedby'),
      message,
    }).toEqual({ invalid: null, description: null, message: null })
    const style = getComputedStyle(area)
    const box = area.getBoundingClientRect()
    await expect({
      // three lines of 12.5px × 1.5, 6px above and below them, and the 1px border
      height: box.height,
      ground: style.backgroundColor,
      border: [style.borderTopWidth, style.borderTopColor],
      text: [style.fontSize, style.color, style.fontFamily],
      radius: style.borderTopLeftRadius,
      padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft],
      placeholder: getComputedStyle(area, '::placeholder').color,
    }).toEqual({
      height: 70.25,
      ground: computed('color', 'var(--field)'),
      border: ['1px', computed('color', 'var(--field-border)')],
      text: ['12.5px', computed('color', 'var(--foreground)'), sans],
      radius: '9px',
      padding: ['6px', '10px', '6px', '10px'],
      placeholder: computed('color', 'var(--muted-foreground)'),
    })
    const labelStyle = getComputedStyle(label)
    await expect({
      text: [labelStyle.fontSize, labelStyle.fontWeight, labelStyle.color],
      gap: box.top - label.getBoundingClientRect().bottom,
    }).toEqual({ text: ['12.5px', '500', computed('color', 'var(--muted-foreground)')], gap: 4 })
  },
}

export const WithValue: Story = {
  name: 'With value',
  // The value the story holds, typed over in Storybook; text-field::REQ-004/AC-01 is checked in
  // tests/text-field-text-area.test.tsx
  render: () => (
    <HeldArea
      className="w-80"
      label="Summary"
      initial={'Split the text field\'s label and message out\nso that the text area draws them alike.'}
    />
  ),
}

export const Rows: Story = {
  // text-field::REQ-004/AC-02, shown with five lines; the heights rows give are checked in
  // tests/text-field-text-area.test.tsx
  render: () => <TextArea className="w-80" label="Release notes" rows={5} />,
}

export const WithError: Story = {
  name: 'With error',
  render: () => <TextArea className="w-80" label="Summary" placeholder="What changed and why" error="Enter a summary." />,
  // text-field::REQ-004/AC-01 with text-field::REQ-002/AC-01, text-field::REQ-003/AC-03 and text-field::REQ-003/AC-04:
  // a text area given an error, read at rest
  play: async ({ canvas, canvasElement }) => {
    const area = canvas.getByRole('textbox', { name: 'Summary' })
    const { label, message } = parts(canvasElement)
    if (!message) throw new Error('no message')
    await expect(area).toHaveAttribute('aria-invalid', 'true')
    await expect(area).toHaveAccessibleDescription('Enter a summary.')
    const error = computed('color', 'var(--error-foreground)')
    const messageStyle = getComputedStyle(message)
    await expect({
      border: [getComputedStyle(area).borderTopWidth, getComputedStyle(area).borderTopColor],
      shadow: cast(getComputedStyle(area).boxShadow),
      message: [message.textContent, messageStyle.fontSize, messageStyle.color, messageStyle.fontFamily],
      gap: message.getBoundingClientRect().top - area.getBoundingClientRect().bottom,
      label: getComputedStyle(label).color,
    }).toEqual({
      border: ['1px', computed('color', 'var(--error-border)')],
      shadow: cast(computed('box-shadow', 'var(--shadow-field)')),
      message: ['Enter a summary.', '11px', error, sans],
      gap: 4,
      label: computed('color', 'var(--muted-foreground)'),
    })
  },
}

export const Disabled: Story = {
  render: () => <TextArea className="w-80" label="Summary" defaultValue="Draft" error="Enter a summary." disabled />,
  // text-field::REQ-003/AC-07: the opacity is read on the element that holds the box, the label and the message
  play: async ({ canvas, canvasElement }) => {
    const area = canvas.getByRole('textbox', { name: 'Summary' })
    const { label, message } = parts(canvasElement)
    const root = area.parentElement
    await expect(area).toBeDisabled()
    await expect({
      holdsAll: Boolean(root?.contains(label) && message && root.contains(message)),
      opacity: root && getComputedStyle(root).opacity,
    }).toEqual({ holdsAll: true, opacity: '0.45' })
  },
}

export const Monospace: Story = {
  render: () => (
    <HeldArea className="w-80" label="Command" placeholder="pnpm test" initial={'pnpm build\npnpm test'} error="Unknown command." monospace />
  ),
  // text-field::REQ-003/AC-06: the font family of the typed text, the placeholder, the label and the message are read,
  // and the box's height and text size
  play: async ({ canvas, canvasElement }) => {
    const area = canvas.getByRole('textbox', { name: 'Command' })
    const { label, message } = parts(canvasElement)
    if (!message) throw new Error('no message')
    await expect({
      area: getComputedStyle(area).fontFamily,
      placeholder: getComputedStyle(area, '::placeholder').fontFamily,
      label: getComputedStyle(label).fontFamily,
      message: getComputedStyle(message).fontFamily,
      height: area.getBoundingClientRect().height,
      size: getComputedStyle(area).fontSize,
    }).toEqual({ area: mono, placeholder: mono, label: sans, message: sans, height: 70.25, size: '12.5px' })
  },
}

export const LongText: Story = {
  name: 'Long text',
  render: () => (
    <TextArea
      className="w-48"
      label="Notes in WORKSPACE_DISPATCHER_SESSION_LABELS"
      defaultValue={Array.from({ length: 8 }, (_, line) => `Line ${line + 1} of the notes`).join('\n')}
      error="A worktree already exists at /Users/someone/worktrees/session-workspace/feat-a-very-long-branch-name"
    />
  ),
  // text-field::REQ-003/AC-05 and text-field::REQ-004/AC-04: in a 192px text area, a label and a message with long
  // words in them, and more lines than the box shows
  play: async ({ canvasElement }) => {
    const { area, label, message } = parts(canvasElement)
    if (!message) throw new Error('no message')
    const width = area.getBoundingClientRect().width
    const lines = (element: HTMLElement) =>
      Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight))
    await expect({
      width,
      labelLines: lines(label) > 1,
      messageLines: lines(message) > 1,
      labelFits: label.scrollWidth <= label.clientWidth && label.getBoundingClientRect().width <= width,
      messageFits: message.scrollWidth <= message.clientWidth && message.getBoundingClientRect().width <= width,
      scrolls: area.scrollHeight > area.clientHeight,
    }).toEqual({ width: 192, labelLines: true, messageLines: true, labelFits: true, messageFits: true, scrolls: true })
  },
}
