// otp-field::REQ-001, otp-field::REQ-002 and components::CON-002 on the OtpField, in a consumer of the kit, one story
// for each state the confirmed design draws. Typing, pasting, form submission and the look in each theme are checked in
// tests/otp-field.test.tsx.
import { OtpField } from '@aloong-planet/ui'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent } from 'storybook/test'

export default { title: 'Components/OTP field', component: OtpField } satisfies Meta<typeof OtpField>

type Story = StoryObj<typeof OtpField>

const digit = (position: number, length: number) => `Digit ${position} of ${length}`
const character = (position: number, length: number) => `Character ${position} of ${length}`
const code = { label: 'Verification code', slotLabel: digit, length: 6, groups: [3, 3] } as const
const expired = 'This code has expired. Ask for a new one.'

const slots = (canvas: HTMLElement) => [...canvas.querySelectorAll<HTMLInputElement>('input:not([aria-hidden])')]
const shown = (canvas: HTMLElement) => slots(canvas).map((slot) => slot.value).join('')

export const Empty: Story = {
  render: () => <OtpField {...code} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole('textbox', { name: 'Verification code' })).toBeVisible()
    await expect(slots(canvasElement)).toHaveLength(6)
  },
}

// Three digits in, the fourth slot focused
export const Typing: Story = {
  render: () => <OtpField {...code} defaultValue="481" />,
  play: async ({ canvas }) => {
    canvas.getByRole('textbox', { name: 'Digit 4 of 6' }).focus()
    await expect(canvas.getByRole('textbox', { name: 'Digit 4 of 6' })).toHaveFocus()
  },
}

// "481-920" pasted: the dash skipped, every slot filled
export const Pasted: Story = {
  render: () => <OtpField {...code} />,
  play: async ({ canvas, canvasElement }) => {
    canvas.getByRole('textbox', { name: 'Verification code' }).focus()
    await userEvent.paste('481-920')
    await expect(shown(canvasElement)).toBe('481920')
  },
}

export const Invalid: Story = {
  render: () => <OtpField {...code} defaultValue="481920" error={expired} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(expired)).toBeVisible()
  },
}

export const InvalidFocused: Story = {
  render: () => <OtpField {...code} defaultValue="481920" error={expired} />,
  play: async ({ canvas }) => {
    canvas.getByRole('textbox', { name: 'Digit 6 of 6' }).focus()
    await expect(canvas.getByRole('textbox', { name: 'Digit 6 of 6' })).toHaveFocus()
  },
}

export const Disabled: Story = {
  render: () => <OtpField {...code} defaultValue="481" disabled />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Verification code' })).toBeDisabled()
  },
}

// Letters and digits, 4 + 4, shown as typed
export const LettersAndDigits: Story = {
  render: () => <OtpField label="Recovery code" slotLabel={character} length={8} groups={[4, 4]} characters="letters-and-digits" defaultValue="k7Qd2M9" />,
  play: async ({ canvas, canvasElement }) => {
    canvas.getByRole('textbox', { name: 'Character 8 of 8' }).focus()
    await expect(shown(canvasElement)).toBe('k7Qd2M9')
  },
}

export const FourDigits: Story = {
  render: () => <OtpField label="PIN from the app" slotLabel={digit} length={4} defaultValue="2075" />,
  play: async ({ canvasElement }) => {
    await expect(shown(canvasElement)).toBe('2075')
  },
}
