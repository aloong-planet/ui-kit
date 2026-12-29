import { ThemeProvider, type Look, type Mode, type Theme } from '@aloong-planet/ui'
import type { Preview } from '@storybook/react-vite'

import '../src/styles.css'

const preview: Preview = {
  // components::REQ-015/AC-02: every story renders inside the ThemeProvider the toolbar sets, as the pages of an app do
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: {
        title: 'Theme',
        dynamicTitle: true,
        items: [
          { value: 'purple', title: 'Purple' },
          { value: 'blue', title: 'Blue' },
          { value: 'amber', title: 'Amber' },
          { value: 'green', title: 'Green' },
        ],
      },
    },
    mode: {
      description: 'Light or dark',
      toolbar: {
        title: 'Mode',
        dynamicTitle: true,
        items: [
          { value: 'system', title: 'System' },
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
    look: {
      description: 'Look',
      toolbar: {
        title: 'Look',
        dynamicTitle: true,
        items: [
          { value: 'glass', title: 'Glass' },
          { value: 'lifted', title: 'Lifted' },
        ],
      },
    },
  },
  initialGlobals: { theme: 'purple', mode: 'system', look: 'glass' },
  decorators: [
    (Story, { globals }) => (
      <ThemeProvider theme={globals.theme as Theme} mode={globals.mode as Mode} look={globals.look as Look}>
        <Story />
      </ThemeProvider>
    ),
  ],
}

export default preview
