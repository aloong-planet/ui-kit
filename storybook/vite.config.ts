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

// The bounds of the text box named `label`, in the page's own coordinates, where Playwright's pointer moves
async function textBox(context: Parameters<BrowserCommand>[0], label: string) {
  const bounds = await (await context.frame()).getByRole('textbox', { name: label, exact: true }).boundingBox()
  if (bounds === null) throw new Error(`No text box named ${label} is shown`)
  return bounds
}

// Drags the resize handle in the bottom right corner of the text box named `label` by (dx, dy), as a person does
const dragResizeHandle: BrowserCommand<[label: string, dx: number, dy: number]> = async (context, label, dx, dy) => {
  const { page } = context
  const bounds = await textBox(context, label)
  const x = bounds.x + bounds.width - 3
  const y = bounds.y + bounds.height - 3
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 10 })
  await page.mouse.up()
}

// Turns the pointer's wheel by `dy` over the middle of the text box named `label`
const wheelOver: BrowserCommand<[label: string, dy: number]> = async (context, label, dy) => {
  const { page } = context
  const bounds = await textBox(context, label)
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await page.mouse.wheel(0, dy)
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
            commands: { openLinkInNewTab, dragResizeHandle, wheelOver },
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
