// Starts every browser test with the pointer off the page, so that an element read at rest is not under it: the
// pointer otherwise stays where it was from one test, and one test file, to the next, and Chromium applies `:hover` to
// what is drawn there without the pointer moving. Storybook's Vitest plug-in brings the same reset but installs it only
// where the root configuration turns the browser on; here each project does (vite.config.ts).
import { beforeEach } from 'vitest'
import { commands } from 'vitest/browser'

declare module 'vitest/browser' {
  interface BrowserCommands {
    movePointerAway(): Promise<void>
  }
}

beforeEach(() => commands.movePointerAway())
