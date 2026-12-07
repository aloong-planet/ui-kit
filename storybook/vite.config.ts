import { defineConfig } from 'vitest/config'
import type { BrowserCommand } from 'vitest/node'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'

const openLinkInNewTab: BrowserCommand<[label: string]> = async (context, label) => {
  const { page } = context
  const link = (await context.frame()).getByRole('link', { name: label, exact: true })
  const [tab] = await Promise.all([
    page.context().waitForEvent('page', { timeout: 5000 }),
    link.click({ modifiers: ['ControlOrMeta'] }),
  ])
  try {
    await tab.waitForLoadState('domcontentloaded')
    return tab.url()
  } finally {
    await tab.close()
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    globalSetup: ['./tests/build-kit.ts'],
    projects: [
      {
        // Package checks that run in Node, against the built kit as a consumer installs it
        test: {
          name: 'consumer',
          environment: 'node',
          include: ['tests/**/*.test.ts'],
        },
      },
      {
        // Stories driven by a real pointer and keyboard (Playwright's), which a story's play function cannot do: the
        // browser applies `:hover` and `:focus-visible` only to input from the user
        extends: true,
        test: {
          name: 'interaction',
          include: ['tests/**/*.test.tsx'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ contextOptions: { colorScheme: 'dark' } }),
            commands: { openLinkInNewTab },
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      {
        // Every story runs as a test in a real browser
        extends: true,
        plugins: [storybookTest({ configDir: `${import.meta.dirname}/.storybook` })],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              // Playwright starts a headless Chromium with its scrollbars hidden; shown, they take their place in the
              // layout as in a user's browser, which the scrollbar stories measure (theming::REQ-010)
              launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
              // A dark system appearance, so that the mode `system` leaves a different root than `light` does
              contextOptions: { colorScheme: 'dark' },
            }),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
