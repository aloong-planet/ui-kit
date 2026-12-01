import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { publicComponents } from '../scripts/public-components.ts'
import { compareComponents, compareMembers, readmeComponents, specColumn, specTables } from '../scripts/component-inventory.ts'

it('reports a missing component and the member repeated in its place', () => {
  const list = readmeComponents('It provides the following components (button, search box,\nbutton and in-page alert).')
  expect(compareComponents(['Button', 'SearchBox', 'Card', 'Alert'], list)).toEqual([
    'duplicate button', 'missing Card',
  ])
})

it('accepts a new public member and the component spellings used in prose', () => {
  const list = readmeComponents('It provides the following components (search box, in-page\nalert and calendar).')
  expect(compareComponents(['SearchBox', 'Alert', 'Calendar'], list)).toEqual([])
})

it('requires the README declaration and its members in the same paragraph', () => {
  expect(() => readmeComponents('It provides the following components\n\n(button and alert).')).toThrow('missing component list')
})

it('reads Markdown tables with optional outer pipes and rejects a second inventory', () => {
  const table = 'Kit component | Counterpart\n---|---\nButton | Button'
  expect(specColumn(specTables(table), 'Kit component')).toEqual(['Button'])
  const other = '| Kit component | Counterpart |\n|---|---|\n| Obsolete | Button |'
  expect(() => specColumn(specTables(`${other}\n\n${table}`), 'Kit component')).toThrow('duplicate')
})

it('includes the sizes and variants from every public overload', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ui-public-api-'))
  try {
    const dir = join(root, 'packages/ui')
    await mkdir(join(dir, 'src'), { recursive: true })
    await writeFile(join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { strict: true, types: [], noLib: true } }))
    await writeFile(join(dir, 'src/index.ts'), [
      "export declare function Button(props: { variant: 'primary', size: 'sm' }): unknown",
      "export declare function Button(props: { size: 'lg' }): unknown",
    ].join('\n'))
    const button = publicComponents(root).get('Button')
    expect(button?.sizes).toEqual(['sm', 'lg'])
    expect(button?.buttonVariants).toEqual(new Map([['primary', new Set(['sm'])], ['default', new Set(['lg'])]]))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

it.each([
  ['| `default` | 14px |', ['missing sm']],
  ['| `default` | 14px |\n| `SM` | 10px |', ['unexpected SM', 'missing sm']],
  ['', ['missing default', 'missing sm']],
])('compares only the named sizes in the component section (%j)', (rows, problems) => {
  const spec = [
    '### components::REQ-002 Button', '| Size | Box |', '|---|---|', '| `sm` | 22px |', '',
    '### components::REQ-006 Card', ...(rows ? ['| Size | Spacing |', '|---|---|', rows] : []), '',
    '| Variant | Look |', '|---|---|', '| `dashed` | Dashed border |',
  ].join('\n')
  expect(compareMembers(['default', 'sm'], specColumn(specTables(spec), 'Size', 'Card'))).toEqual(problems)
})
