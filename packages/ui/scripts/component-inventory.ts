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

export function readmeComponents(text: string) {
  const list = text.match(/It provides the following components\s*\(([^)]+)\)/)?.[1]
  if (!list) throw new Error('README.md: missing component list')
  return list.split(/,\s*(?:and\s+)?|\s+and\s+/).map(name => name.trim())
}

// Read only the first column of a table, within its requirement section for sizes and variants.
export function specColumn(text: string, column: string, component?: string) {
  let section = ''
  const values: string[] = []
  const lines = text.split(/\r?\n/)
  let found = false
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('#')) section = lines[i].match(/^### components::REQ-\d+ (.+)$/)?.[1] ?? ''
    if (component && componentKey(section) !== componentKey(component)) continue
    if (lines[i].split('|')[1]?.trim() !== column || !lines[i].startsWith('|')) continue
    if (found) throw new Error(`components.md:${i + 1}: duplicate ${component ?? ''} ${column} table`)
    found = true
    if (!/^\|\s*:?-+:?\s*\|/.test(lines[++i] ?? '')) throw new Error(`components.md:${i + 1}: missing table delimiter`)
    while (lines[i + 1]?.startsWith('|')) {
      values.push(lines[++i].split('|')[1].trim().replace(/^`([^`]+)`$/, '$1'))
    }
  }
  return values
}
