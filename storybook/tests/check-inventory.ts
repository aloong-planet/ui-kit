import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readCsf } from 'storybook/internal/csf-tools'
import { expect, it, vi } from 'vitest'
import { compareComponents, compareMembers, componentKey, readmeComponents, specColumn } from '../../packages/ui/scripts/component-inventory'
import { publicComponents, type ComponentInventory } from '../../packages/ui/scripts/public-components'

// Render the Sizes story with recording stand-ins at the public component boundary. This runs
// loops, conditions and story wrappers as written, without counting unrelated children or labels.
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
const storyModules = import.meta.glob<{ Sizes?: { render?: () => ReactNode } }>('../stories/**/*.stories.{ts,tsx}')

function storySizes(name: string, inventory: ComponentInventory, render?: () => ReactNode) {
  samples.clear()
  if (render) renderToStaticMarkup(createElement(render))
  const seen = samples.get(name) ?? []
  if (name === 'Button') {
    const combinations = [...inventory.buttonVariants].flatMap(([variant, sizes]) =>
      [...sizes].map(size => `${variant}/${size}`))
    const shown = seen.map(({ variant = 'default', size = 'default' }) => `${variant}/${size}`)
    return compareMembers(combinations, [...new Set(shown)])
  }
  return compareMembers(inventory.sizes, [...new Set(seen.map(({ size = 'default' }) => size))])
}

it('matches the component and size inventories to the public kit', async () => {
  const api = publicComponents(root)
  const names = [...api.keys()]
  const issues: string[] = []
  function report(source: string, problems: string[]) {
    for (const problem of problems) issues.push(`${source}: ${problem}`)
  }
  const doc = (path: string) => readFile(resolve(root, path), 'utf8')
  report('README.md', compareComponents(names, readmeComponents(await doc('README.md'))))
  const spec = await doc('docs/specs/components.md')
  report('docs/specs/components.md (Kit component)', compareComponents(names, specColumn(spec, 'Kit component')))

  const storyNames: string[] = []
  for (const path of Object.keys(storyModules)) {
    const file = resolve(import.meta.dirname, path)
    const csf = (await readCsf(file, { makeTitle: title => title })).parse()
    const title = csf.meta.title
    if (!title) throw new Error(`${path}: expected a CSF title`)
    if (!title.startsWith('Components/')) continue
    const indexed = csf.indexInputs.filter(input => input.type === 'story')
    if (!indexed.length) issues.push(`${path}: no indexed component stories`)
    const storyName = title.slice('Components/'.length)
    storyNames.push(storyName)
    const name = names.find(candidate => componentKey(candidate) === componentKey(storyName))
    if (!name) continue
    const inventory = api.get(name)!
    if (!inventory.sizes.length) continue
    if (!indexed.some(input => input.exportName === 'Sizes')) {
      issues.push(`${path}: missing indexed Sizes story`)
      continue
    }
    const { Sizes } = await storyModules[path]()
    report(`${path} Sizes`, storySizes(name, inventory, Sizes?.render))
  }
  report('Storybook Components titles', compareComponents(names, storyNames))
  for (const [name, inventory] of api) {
    report(`docs/specs/components.md (${name} Size)`, compareMembers(inventory.sizes, specColumn(spec, 'Size', name)))
  }
  const variants = api.get('Button')?.buttonVariants
  if (variants) {
    report('docs/specs/components.md (Button Variant)', compareMembers([...variants.keys()], specColumn(spec, 'Variant', 'Button')))
    const text = await doc('packages/ui/README.md')
    const variantsForLarge = text.match(/Use `size="lg"` on a ([^.]+?) text button/)?.[1] ?? ''
    const listed = variantsForLarge.split(/,\s*(?:or\s+)?|\s+or\s+/).map(name => name.trim().replace(/^`([^`]+)`$/, '$1'))
    report('packages/ui/README.md (Button lg)', compareMembers([...variants].filter(([, sizes]) => sizes.has('lg')).map(([variant]) => variant), listed))
  }
  expect(issues, issues.join('\n')).toEqual([])
}, 30_000)
