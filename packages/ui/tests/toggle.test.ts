import { Toggle } from '@aloong-planet/ui'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

test('a controlled command stays pressed inside a group with no selected values', () => {
  const group = createElement(ToggleGroup, { value: [] }, createElement(Toggle, { pressed: true, children: 'Pin' }))
  expect(renderToStaticMarkup(group)).toMatch(/<button\b[^>]*aria-pressed="true"[^>]*>Pin<\/button>/)
})
