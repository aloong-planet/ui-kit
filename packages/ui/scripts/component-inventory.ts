import { parser, Table } from '@lezer/markdown'

const markdown = parser.configure(Table)
type MarkdownNode = ReturnType<typeof parser.parse>['topNode']

// Prose uses spaced names and calls Alert an in-page alert. Size and variant values are case-sensitive.
export function componentKey(name: string) {
  const key = name.toLowerCase().replaceAll(/\s/g, '')
  return key === 'in-pagealert' ? 'alert' : key
}

export function compareMembers(expected: string[], actual: string[], key = (name: string) => name) {
  const problems: string[] = []
  const members = new Set(expected.map(key))
  const seen = new Set<string>()
  for (const name of actual) {
    if (seen.has(key(name))) problems.push(`duplicate ${name}`)
    if (!members.has(key(name))) problems.push(`unexpected ${name}`)
    seen.add(key(name))
  }
  for (const name of expected) if (!seen.has(key(name))) problems.push(`missing ${name}`)
  return problems
}

export function compareComponents(expected: string[], actual: string[]) {
  return compareMembers(expected, actual, componentKey)
}

function inlineText(text: string, node: MarkdownNode): string {
  if (['Comment', 'HTMLTag', 'ProcessingInstruction', 'URL', 'LinkTitle'].includes(node.name)) return ''
  let result = ''
  let start = node.from
  for (let child = node.firstChild; child; child = child.nextSibling) {
    result += text.slice(start, child.from) + inlineText(text, child)
    start = child.to
  }
  return result + text.slice(start, node.to)
}

function paragraphList(text: string, pattern: RegExp, source: string) {
  const matches = markdown.parse(text).topNode.getChildren('Paragraph')
    .flatMap(node => Array.from(inlineText(text, node).matchAll(pattern), match => match[1]))
  if (matches.length > 1) throw new Error(`${source}: duplicate inventory declaration`)
  return matches[0]
}

export function readmeComponents(text: string) {
  const list = paragraphList(text, /It provides the following components\s*\(([^)]+)\)/g, 'README.md')
  if (!list) throw new Error('README.md: missing component list')
  return list.split(/,\s*(?:and\s+)?|\s+and\s+/).map(name => name.trim())
}

export function largeButtonVariants(text: string) {
  const list = paragraphList(text, /Use\s+`size="lg"`\s+on\s+a\s+([^.]+?)\s+text\s+button/g, 'packages/ui/README.md')
  return list?.split(/,\s*(?:or\s+)?|\s+or\s+/).map(name => name.trim().replace(/^`([^`]+)`$/, '$1')) ?? []
}

export function specTables(text: string) {
  const tables: { section: string, column: string, members: string[], line: number }[] = []
  let section = ''
  function firstColumn(row: MarkdownNode) {
    let cell = row.firstChild
    if (cell?.name === 'TableDelimiter') cell = cell.nextSibling
    return cell?.name === 'TableCell' ? inlineText(text, cell).trim().replace(/^`([^`]+)`$/, '$1') : ''
  }
  for (let node = markdown.parse(text).topNode.firstChild; node; node = node.nextSibling) {
    if (node.name.includes('Heading')) {
      section = inlineText(text, node).match(/^###\s+components::REQ-\d+\s+(.+?)\s*#*$/)?.[1] ?? ''
    }
    if (node.name !== 'Table') continue
    const header = node.getChild('TableHeader')!
    tables.push({ section, column: firstColumn(header), members: node.getChildren('TableRow').map(firstColumn),
      line: text.slice(0, node.from).split('\n').length })
  }
  return tables
}

export function specColumn(tables: ReturnType<typeof specTables>, column: string, component?: string) {
  const matches = tables.filter(table => table.column === column && (!component || componentKey(table.section) === componentKey(component)))
  if (matches.length > 1) throw new Error(`components.md:${matches[1].line}: duplicate ${[component, column].filter(Boolean).join(' ')} table`)
  return matches[0]?.members ?? []
}
