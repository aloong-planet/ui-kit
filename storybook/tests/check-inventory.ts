import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { parser, Table } from '@lezer/markdown'
import { composeStory, type Meta, type StoryObj } from '@storybook/react-vite'
import { cache } from 'storybook/internal/common'
import { buildIndex } from 'storybook/internal/core-server'
import { beforeAll, expect, it, vi } from 'vitest'
import { compareComponents, compareMembers, componentKey, readmeComponents, specColumn } from '../../packages/ui/scripts/component-inventory'
import { publicComponents, type ComponentInventory } from '../../packages/ui/scripts/public-components'
import preview from '../.storybook/preview'

// Record props at the public component boundary while Storybook supplies args and decorators.
const { samples } = vi.hoisted(() => ({ samples: new Map<string, { variant?: string, size?: string }[]>() }))
vi.mock('@aloong-planet/ui', async importOriginal => {
  const kit = await importOriginal<typeof import('@aloong-planet/ui')>()
  return Object.fromEntries(Object.entries(kit).map(([name, value]) => [name,
    /^[A-Z]/.test(name) ? (props: { variant?: string, size?: string, children?: ReactNode }) => {
      const seen = samples.get(name) ?? []
      seen.push(props)
      samples.set(name, seen)
      return props.children ?? null
    } : value,
  ]))
})

const root = resolve(import.meta.dirname, '../..')
let api: Map<string, ComponentInventory>
beforeAll(() => { api = publicComponents(root) })

function storySizes(name: string, inventory: ComponentInventory, story: ReactNode) {
  samples.clear()
  renderToStaticMarkup(story)
  const seen = samples.get(name) ?? []
  if (name === 'Button') {
    const combinations = [...inventory.buttonVariants].flatMap(([variant, sizes]) =>
      [...sizes].map(size => `${variant}/${size}`))
    const shown = seen.map(({ variant = 'default', size = 'default' }) => `${variant}/${size}`)
    return compareMembers(combinations, [...new Set(shown)])
  }
  return compareMembers(inventory.sizes, [...new Set(seen.map(({ size = 'default' }) => size))])
}

it('checks the component titles and Sizes stories in the configured Storybook index', async () => {
  const index = await buildIndex({ configDir: resolve(root, 'storybook/.storybook'), ignorePreview: true, cache })
  const stories = Object.values(index.entries).filter(entry => entry.type === 'story')
    .filter(entry => entry.subtype === 'story' && entry.title.startsWith('Components/'))
  const names = [...api.keys()]
  const storyName = (title: string) => title.slice('Components/'.length)
  const titlesByFile = new Map(stories.map(entry => [entry.importPath, storyName(entry.title)]))
  const issues = compareComponents(names, [...titlesByFile.values()]).map(problem => `Storybook Components titles: ${problem}`)
  for (const [name, inventory] of api) {
    if (!inventory.sizes.length) continue
    const sizes = stories.filter(entry => componentKey(storyName(entry.title)) === componentKey(name) && entry.exportName === 'Sizes')
    if (sizes.length !== 1) {
      issues.push(`${name}: expected one indexed Sizes story, found ${sizes.length}`)
      continue
    }
    const { importPath, title } = sizes[0]
    const path = resolve(root, 'storybook', importPath)
    const module = await import(/* @vite-ignore */ path) as { default: Meta, Sizes: StoryObj }
    const Sizes = composeStory(module.Sizes, { ...module.default, title }, preview, 'Sizes')
    for (const problem of storySizes(name, inventory, createElement(Sizes))) issues.push(`${importPath} Sizes: ${problem}`)
  }
  expect(issues, issues.join('\n')).toEqual([])
}, 30_000)

const markdownParser = parser.configure(Table)

function inventoryText(markdown: string, source: 'readme' | 'spec') {
  let result = ''
  let start = 0
  markdownParser.parse(markdown).iterate({
    enter({ node, name, from, to }) {
      if (node.parent?.name === 'Document') {
        // Spec headings delimit the scope of each size or variant table.
        if (source === 'readme' && name === 'Paragraph') return
        if (source === 'spec' && (name === 'Table' || name.startsWith('ATXHeading'))) return
      } else if (!['Comment', 'HTMLTag', 'ProcessingInstruction', 'URL', 'LinkTitle'].includes(name)) return
      // Keep source line numbers for table diagnostics.
      result += markdown.slice(start, from) + markdown.slice(from, to).replace(/[^\n]/g, '')
      start = to
      return false
    },
  })
  return result + markdown.slice(start)
}

// Exercise the same document reads and comparisons with a small public API and three stale lists.
const fixture = {
  'README.md': [
    '<!-- It provides the following components (button and alert). -->', '',
    '<div>', '<!-- It provides the following components (button and alert). -->', '</div>', '',
    '```md', 'It provides the following components (button and alert).', '```', '',
    '<?x', 'It provides the following components (button and alert).', '?>', '',
    '# It provides the following components (button and alert).', '',
    'It provides the following components (button).',
  ].join('\n'),
  'docs/specs/components.md': [
    '<!--', '| Kit component | Counterpart |', '|---|---|', '| Alert | Alert |', '| Button | Button |', '-->', '',
    '<div>', '<!--', '| Kit component | Counterpart |', '|---|---|', '| Button | Button |', '-->', '</div>', '',
    '~~~~md', '| Kit component | Counterpart |', '|---|---|', '| Button | Button |', '~~~~', '',
    '<?x', '| Kit component | Counterpart |', '|---|---|', '| Button | Button |', '?>', '',
    '| Kit component | Counterpart |', '|---|oops|', '| Button | Button |', '',
    '| Kit component | Counterpart |', '|---|---|', '| Alert | Alert |', '',
    '### components::REQ-002 Button', '| Size | Box |', '|---|---|', '| `lg` | 44px |', '',
    '| Variant | Look |', '|---|---|', '| `primary` | Primary |',
  ].join('\n'),
  'packages/ui/README.md': [
    '<!-- Use `size="lg"` on a `primary` text button. -->', '',
    '<div>', '<!-- Use `size="lg"` on a `primary` text button. -->', '</div>', '',
    '    Use `size="lg"` on a `primary` text button.', '',
    '<?x', 'Use `size="lg"` on a `primary` text button.', '?>', '',
    '# Use `size="lg"` on a `primary` text button.', '',
    'Use `size="lg"` on a `ghost` text button.',
  ].join('\n'),
}

it.each(['repository', 'fixture'] as const)('checks the three document inventories (%s)', async input => {
  const components = input === 'repository' ? api : new Map<string, ComponentInventory>([
    ['Alert', { sizes: [], buttonVariants: new Map() }],
    ['Button', { sizes: ['lg'], buttonVariants: new Map([['primary', new Set(['lg'])]]) }],
  ])
  async function doc(path: keyof typeof fixture) {
    const text = input === 'repository' ? await readFile(resolve(root, path), 'utf8') : fixture[path]
    return inventoryText(text, path === 'docs/specs/components.md' ? 'spec' : 'readme')
  }
  const names = [...components.keys()]
  const issues: string[] = []
  function report(source: string, problems: string[]) {
    for (const problem of problems) issues.push(`${source}: ${problem}`)
  }
  report('README.md', compareComponents(names, readmeComponents(await doc('README.md'))))
  const spec = await doc('docs/specs/components.md')
  report('docs/specs/components.md (Kit component)', compareComponents(names, specColumn(spec, 'Kit component')))
  for (const [name, inventory] of components) {
    report(`docs/specs/components.md (${name} Size)`, compareMembers(inventory.sizes, specColumn(spec, 'Size', name)))
  }
  const variants = components.get('Button')?.buttonVariants
  if (variants) {
    report('docs/specs/components.md (Button Variant)', compareMembers([...variants.keys()], specColumn(spec, 'Variant', 'Button')))
    const text = await doc('packages/ui/README.md')
    const variantsForLarge = text.match(/Use `size="lg"` on a ([^.]+?) text button/)?.[1] ?? ''
    const listed = variantsForLarge.split(/,\s*(?:or\s+)?|\s+or\s+/).map(name => name.trim().replace(/^`([^`]+)`$/, '$1'))
    report('packages/ui/README.md (Button lg)', compareMembers([...variants].filter(([, sizes]) => sizes.has('lg')).map(([variant]) => variant), listed))
  }
  const expected = input === 'repository' ? [] : [
    'README.md: missing Alert', 'docs/specs/components.md (Kit component): missing Button',
    'packages/ui/README.md (Button lg): unexpected ghost', 'packages/ui/README.md (Button lg): missing primary',
  ]
  expect(issues, issues.join('\n')).toEqual(expected)
})
