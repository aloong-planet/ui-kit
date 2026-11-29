import { Alert, Button, type AlertProps } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useRef, useState } from 'react'
import { expect } from 'storybook/test'

export default { title: 'Components/Alert', component: Alert } satisfies Meta<typeof Alert>
type Story = StoryObj<typeof Alert>

export const Default = {
  args: { 'aria-label': 'Save errors', messages: [{ id: 'offline', text: 'Could not save changes. Check your connection and try again.' }] },
} satisfies Story

export const Empty: Story = {
  args: { ...Default.args, messages: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('log', { name: 'Save errors' })).toBeEmptyDOMElement()
  },
}

export const Narrow = {
  args: {
    ...Default.args,
    className: 'w-48',
    messages: [
      { id: 'upload', text: 'Upload failed.\nattachment_89cd71af28bc14ee650199fafe147ab3' },
      { id: 'retry', text: 'Could not retry the upload.' },
    ],
  },
} satisfies Story

function SaveExample(props: AlertProps) {
  const [messages, setMessages] = useState(props.messages)
  const sequence = useRef(0)
  const pending = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(pending.current), [])

  function save() {
    window.clearTimeout(pending.current)
    pending.current = window.setTimeout(() => {
      const id = ++sequence.current
      const text = `Save attempt ${id} failed. Your changes are still on this page.`
      setMessages(history => [...history, { id: String(id), text }])
    }, 5000)
  }

  return <div className="grid max-w-lg gap-4">
    <div className="flex gap-2">
      <Button onClick={save}>Save draft</Button>
      <Button onClick={() => { window.clearTimeout(pending.current); setMessages([]) }}>Clear errors</Button>
    </div>
    <p>Review the draft while it saves. Start with the recipient and the subject line. Read the opening paragraph aloud to check that the purpose is clear. Then review the dates in the body and compare each one with the schedule. Finally, check the closing paragraph and the list of attachments before you send the draft.</p>
    <Alert {...props} messages={messages} />
  </div>
}

export const DuringReading: Story = {
  args: { ...Default.args, messages: [{ id: 'history', text: 'An earlier save failed.' }] },
  render: args => <SaveExample {...args} />,
}
