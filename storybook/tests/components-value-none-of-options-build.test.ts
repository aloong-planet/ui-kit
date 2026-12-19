// components::REQ-016/AC-04, the charts spec's failure modes and the slider's held value (slider, Failure modes and
// boundaries) for an app's production build. The kit is bundled from support/value-warning-entry.ts. The same app built
// in development mode, which holds the warnings, shows that the search reads the code the warnings would be in.
import { expect, test } from 'vitest'
import { bundleApp } from './support/bundle-app'

// The text of the warnings
const warnings = [
  'is none of its',
  'so no option shows as selected',
  'so no segment shows as selected',
  'so no tab shows as selected and no panel shows',
  'which counts as 0',
  'so it is neither drawn nor counted',
  'so it is drawn held within them',
]

test("an app's production build holds none of the warnings' text, which its development build holds", async () => {
  const [production, development] = await Promise.all([
    bundleApp('value-warning-entry.ts', 'production'),
    bundleApp('value-warning-entry.ts', 'development'),
  ])
  const found = (code: string) => warnings.filter((warning) => code.includes(warning))
  expect({ production: found(production.code), development: found(development.code) }).toEqual({
    production: [],
    development: warnings,
  })
})
