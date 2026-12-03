// text-field::REQ-001 to REQ-003 on the TextField, in a consumer of the kit. The owner confirms the TextField's look on
// these stories, switching the theme and light/dark with the toolbar (components::CON-002). Focus, the pointer and the
// keyboard are checked in tests/text-field.test.tsx, since a play function's events do not make the browser apply
// `:focus` the way a person's do.
import { TextField, type TextFieldProps } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect } from 'storybook/test'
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

const sans = '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif'
const mono = 'ui-monospace, Menlo, monospace'

export const Empty: Story = {
  render: () => <TextField className="w-64" label="Name" placeholder="e.g. api-server" />,
  // text-field::REQ-001/AC-01, REQ-003/AC-01 and AC-04, and package::REQ-002/AC-01: named by its visible label, not
  // invalid and undescribed; the box, its placeholder and the label as the spec draws them, so the consumer has
  // compiled the TextField's classes from the package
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
      ground: computed('color', 'var(--card)'),
      border: ['1px', computed('color', 'var(--input)')],
      text: ['12.5px', computed('color', 'var(--foreground)'), sans],
      radius: '7px',
      sides: ['11px', '11px'],
      placeholder: computed('color', 'var(--muted-foreground)'),
    })
    const labelStyle = getComputedStyle(label)
    await expect({
      text: [labelStyle.fontSize, labelStyle.fontWeight, labelStyle.color],
      gap: box.top - label.getBoundingClientRect().bottom,
    }).toEqual({ text: ['12.5px', '600', computed('color', 'var(--foreground)')], gap: 4 })
  },
}

export const WithValue: Story = {
  name: 'With value',
  render: () => <HeldField className="w-64" label="Name" initial="agent-shed" />,
  // text-field::REQ-001/AC-03: the field shows the value the app holds, in the sans-serif stack by default
  play: async ({ canvas }) => {
    const field = canvas.getByRole('textbox', { name: 'Name' })
    await expect({ value: (field as HTMLInputElement).value, font: getComputedStyle(field).fontFamily }).toEqual({
      value: 'agent-shed',
      font: sans,
    })
  },
}

export const WithError: Story = {
  name: 'With error',
  render: () => <TextField className="w-64" label="Name" placeholder="e.g. api-server" error="Enter a name." />,
  // text-field::REQ-002/AC-01, REQ-003/AC-03 and AC-04: marked invalid and described by its message, an
  // `--error-foreground` border at rest, the message under the box in `text-xs` and `--error-foreground`, the label
  // keeping its colour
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
      shadow: getComputedStyle(field).boxShadow,
      message: [message.textContent, messageStyle.fontSize, messageStyle.color, messageStyle.fontFamily],
      gap: message.getBoundingClientRect().top - field.getBoundingClientRect().bottom,
      label: getComputedStyle(label).color,
    }).toEqual({
      border: ['1px', error],
      shadow: 'none',
      message: ['Enter a name.', '11px', error, sans],
      gap: 4,
      label: computed('color', 'var(--foreground)'),
    })
  },
}

export const Disabled: Story = {
  render: () => <TextField className="w-64" label="Name" defaultValue="agent-shed" error="Enter a name." disabled />,
  // text-field::REQ-003/AC-07: the whole field, its label and message included, at the muted look's opacity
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
  // text-field::REQ-003/AC-06: the typed text and the placeholder in the monospace stack, the label and the message in
  // the sans-serif one, the box at its height and text size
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
  // text-field::REQ-003/AC-05: in a 192px field the label and the message wrap onto further lines, their long words
  // breaking, and neither runs past the field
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
