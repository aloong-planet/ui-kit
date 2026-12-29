// components::REQ-015/AC-02: the toolbar's values, read from the root element that the ThemeProvider every story
// renders in writes. A story's `globals` set the toolbar values it opens with. The tests run with a dark system
// appearance (vite.config.ts), so `light` and `system` give different roots. These stories show no kit component, so
// they are hidden from the sidebar (`!dev`) and run only as tests.
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import preview from '../.storybook/preview'

const meta = {
  title: 'Storybook/Toolbar',
  tags: ['!dev'],
  render: () => <div />,
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

const root = document.documentElement
const systemIsDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

export const OffersEveryThemeModeAndLook: Story = {
  play: async () => {
    const values = (name: string) =>
      (preview.globalTypes?.[name]?.toolbar?.items as { value: string }[] | undefined)?.map((item) => item.value)
    await expect(values('theme')).toEqual(['purple', 'blue', 'amber', 'green'])
    await expect(values('mode')).toEqual(['system', 'light', 'dark'])
    await expect(values('look')).toEqual(['glass', 'lifted'])
  },
}

export const BlueAndDark: Story = {
  globals: { theme: 'blue', mode: 'dark' },
  play: async () => {
    await expect(root.getAttribute('data-theme')).toBe('blue')
    await expect(root.classList.contains('dark')).toBe(true)
  },
}

export const AmberAndLight: Story = {
  globals: { theme: 'amber', mode: 'light' },
  play: async () => {
    await expect(systemIsDark()).toBe(true)
    await expect(root.getAttribute('data-theme')).toBe('amber')
    await expect(root.classList.contains('dark')).toBe(false)
  },
}

export const PurpleAndSystem: Story = {
  globals: { theme: 'purple', mode: 'system' },
  play: async () => {
    await expect(systemIsDark()).toBe(true)
    await expect(root.getAttribute('data-theme')).toBe('purple')
    await expect(root.classList.contains('dark')).toBe(true)
    // The toolbar's look opens on glass
    await expect(root.getAttribute('data-look')).toBe('glass')
  },
}

export const LiftedLook: Story = {
  globals: { theme: 'blue', mode: 'light', look: 'lifted' },
  play: async () => {
    await expect(root.getAttribute('data-look')).toBe('lifted')
    await expect(root.getAttribute('data-theme')).toBe('blue')
  },
}
