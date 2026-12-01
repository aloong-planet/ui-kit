import { defineConfig } from 'vitest/config'

// A separate command because this check reads the repository's live documentation.
export default defineConfig({ test: { include: ['tests/check-inventory.ts'] } })
