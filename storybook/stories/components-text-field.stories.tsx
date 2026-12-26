// text-field::REQ-001, text-field::REQ-002, text-field::REQ-003 and components::CON-002 on the TextField, in a consumer
// of the kit. Focus, clicks, typing and the message's region are checked in tests/text-field.test.tsx, with
// Playwright's pointer and keyboard.
import { TextField, type TextFieldProps } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect } from 'storybook/test'
import { cast } from './support/choice'
import { computed } from './support/computed'

const meta = {
  title: 'Components/Text field',
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

// A field whose value the story holds, as an app holds it
function HeldField({ initial, ...props }: Omit<TextFieldProps, 'value' | 'onValueChange'> & { initial: string }) {
  const [value, setValue] = useState(initial)
  return <TextField {...props} value={value} onValueChange={setValue} />
}

function parts(canvasElement: HTMLElement) {
  const input = canvasElement.querySelector('input')
  const label = canvasElement.querySelector('label')
  if (!input || !label) throw new Error('no field')
  return { input, label, message: canvasElement.querySelector('p') }
}

// As Chromium writes the stack back: it gives `BlinkMacSystemFont` as `system-ui`
const sans = '-apple-system, "system-ui", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'
const mono = 'ui-monospace, Menlo, monospace'

export const Empty: Story = {
  render: () => <TextField className="w-64" label="Name" placeholder="e.g. api-server" />,
  // text-field::REQ-001/AC-01, text-field::REQ-003/AC-01, text-field::REQ-003/AC-04 and package::REQ-002/AC-01: the
  // field is found by its label and read for an invalid mark, a description and a message; its box, placeholder and
  // label are read, which shows that the consumer has compiled the TextField's classes from the package
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' })
    const { input, label, message } = parts(canvasElement)
    await expect(field).toBe(input)
    await expect({
      invalid: input.getAttribute('aria-invalid'),
      description: input.getAttribute('aria-describedby'),
      message,
    }).toEqual({ invalid: null, description: null, message: null })
    const style = getComputedStyle(input)
    const box = input.getBoundingClientRect()
    await expect({
      height: box.height,
      ground: style.backgroundColor,
      border: [style.borderTopWidth, style.borderTopColor],
      text: [style.fontSize, style.color, style.fontFamily],
      radius: style.borderTopLeftRadius,
      sides: [style.paddingLeft, style.paddingRight],
      placeholder: getComputedStyle(input, '::placeholder').color,
    }).toEqual({
      height: 28,
      ground: computed('color', 'var(--field)'),
      border: ['1px', computed('color', 'var(--field-border)')],
      text: ['12.5px', computed('color', 'var(--foreground)'), sans],
      radius: '9px',
      sides: ['10px', '10px'],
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
  // The value the story holds, typed over in Storybook; text-field::REQ-001/AC-03 is checked in tests/text-field.test.tsx
  render: () => <HeldField className="w-64" label="Name" initial="agent-shed" />,
}

export const Password: Story = {
  render: () => <HeldField className="w-64" label="API key" initial="not-a-real-key" type="password" autoComplete="off" />,
  // text-field::REQ-001/AC-06: the browser's own masking is read, and the box against text-field::REQ-003/AC-01
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByLabelText('API key')
    const style = getComputedStyle(field)
    await expect(field).toBe(parts(canvasElement).input)
    await expect(field).toHaveValue('not-a-real-key')
    await expect({
      role: canvas.queryByRole('textbox'),
      type: field.getAttribute('type'),
      masked: style.getPropertyValue('-webkit-text-security'),
      height: field.getBoundingClientRect().height,
      border: style.borderTopColor,
    }).toEqual({ role: null, type: 'password', masked: 'disc', height: 28, border: computed('color', 'var(--field-border)') })
  },
}

export const WithError: Story = {
  name: 'With error',
  render: () => <TextField className="w-64" label="Name" placeholder="e.g. api-server" error="Enter a name." />,
  // text-field::REQ-002/AC-01, text-field::REQ-003/AC-03 and text-field::REQ-003/AC-04: a field given an error, read at
  // rest
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' })
    const { label, message } = parts(canvasElement)
    if (!message) throw new Error('no message')
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toHaveAccessibleDescription('Enter a name.')
    const error = computed('color', 'var(--error-foreground)')
    const messageStyle = getComputedStyle(message)
    await expect({
      border: [getComputedStyle(field).borderTopWidth, getComputedStyle(field).borderTopColor],
      shadow: cast(getComputedStyle(field).boxShadow),
      message: [message.textContent, messageStyle.fontSize, messageStyle.color, messageStyle.fontFamily],
      gap: message.getBoundingClientRect().top - field.getBoundingClientRect().bottom,
      label: getComputedStyle(label).color,
    }).toEqual({
      border: ['1px', computed('color', 'var(--error-border)')],
      shadow: cast(computed('box-shadow', 'var(--shadow-field)')),
      message: ['Enter a name.', '11px', error, sans],
      gap: 4,
      label: computed('color', 'var(--muted-foreground)'),
    })
  },
}

export const Disabled: Story = {
  render: () => <TextField className="w-64" label="Name" defaultValue="agent-shed" error="Enter a name." disabled />,
  // text-field::REQ-003/AC-07: the opacity is read on the element that holds the box, the label and the message
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' })
    const { label, message } = parts(canvasElement)
    const root = field.parentElement
    await expect(field).toBeDisabled()
    await expect({
      holdsAll: Boolean(root?.contains(label) && message && root.contains(message)),
      opacity: root && getComputedStyle(root).opacity,
    }).toEqual({ holdsAll: true, opacity: '0.45' })
  },
}

export const Monospace: Story = {
  render: () => (
    <HeldField className="w-64" label="Branch" placeholder="feat/name" initial="feat/text-field" error="Taken." monospace />
  ),
  // text-field::REQ-003/AC-06: the font family of the typed text, the placeholder, the label and the message are read,
  // and the box's height and text size
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole('textbox', { name: 'Branch' })
    const { label, message } = parts(canvasElement)
    if (!message) throw new Error('no message')
    await expect({
      field: getComputedStyle(field).fontFamily,
      placeholder: getComputedStyle(field, '::placeholder').fontFamily,
      label: getComputedStyle(label).fontFamily,
      message: getComputedStyle(message).fontFamily,
      height: field.getBoundingClientRect().height,
      size: getComputedStyle(field).fontSize,
    }).toEqual({ field: mono, placeholder: mono, label: sans, message: sans, height: 28, size: '12.5px' })
  },
}

export const LongText: Story = {
  name: 'Long text',
  render: () => (
    <TextField
      className="w-48"
      label="Name in WORKSPACE_DISPATCHER_SESSION_LABELS"
      defaultValue="session-workspace"
      error="A worktree already exists at /Users/someone/worktrees/session-workspace/feat-a-very-long-branch-name"
    />
  ),
  // text-field::REQ-003/AC-05: in a 192px field, a label and a message with long words in them
  play: async ({ canvasElement }) => {
    const { input, label, message } = parts(canvasElement)
    if (!message) throw new Error('no message')
    const width = input.getBoundingClientRect().width
    const lines = (element: HTMLElement) =>
      Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight))
    await expect({
      width,
      labelLines: lines(label) > 1,
      messageLines: lines(message) > 1,
      labelFits: label.scrollWidth <= label.clientWidth && label.getBoundingClientRect().width <= width,
      messageFits: message.scrollWidth <= message.clientWidth && message.getBoundingClientRect().width <= width,
    }).toEqual({ width: 192, labelLines: true, messageLines: true, labelFits: true, messageFits: true })
  },
}
