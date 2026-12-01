import { resolve } from 'node:path'
import ts from 'typescript'

export interface ComponentInventory {
  sizes: string[]
  buttonVariants: Map<string, Set<string>>
}

function members(type: ts.Type) {
  return type.isUnion() ? type.types : [type]
}

// Resolve aliases, intersections, generic component parameters and discriminated unions through the public entry.
export function publicComponents(root: string) {
  const dir = resolve(root, 'packages/ui')
  const config = ts.readConfigFile(resolve(dir, 'tsconfig.json'), path => ts.sys.readFile(path))
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'))
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, dir)
  const entry = resolve(dir, 'src/index.ts')
  const program = ts.createProgram([entry], options)
  const checker = program.getTypeChecker()
  const source = program.getSourceFile(entry)
  const module = source && checker.getSymbolAtLocation(source)
  if (!module) throw new Error('packages/ui/src/index.ts: missing public entry')
  const exports = checker.getExportsOfModule(module).filter(symbol => {
    if (symbol.declarations?.some(decl => ts.isExportSpecifier(decl) && ts.isTypeOnlyExportDeclaration(decl))) return false
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
    return Boolean(target.flags & ts.SymbolFlags.Value)
  })
  const components = new Map<string, ComponentInventory>()
  const auxiliary = new Set(['ThemeProvider', 'CardAction', 'CardContent', 'CardDescription', 'CardFooter', 'CardHeader', 'CardTitle'])
  for (const symbol of exports) {
    const name = symbol.name
    if (auxiliary.has(name)) continue
    if (name === 'toast' || name === 'Toaster') {
      if (!exports.some(other => other.name === (name === 'toast' ? 'Toaster' : 'toast'))) throw new Error('packages/ui/src/index.ts: Toast requires toast and Toaster')
      components.set('Toast', { sizes: [], buttonVariants: new Map() })
      continue
    }
    const signatures = checker.getTypeOfSymbolAtLocation(symbol, source).getCallSignatures()
    if (!signatures.length) throw new Error(`packages/ui/src/index.ts: unrecognized public value ${name}`)
    const sizes = new Set<string>()
    const buttonVariants = new Map<string, Set<string>>()
    const branches = signatures.flatMap(({ parameters: [props] }) =>
      props ? members(checker.getTypeOfSymbolAtLocation(props, source)) : [])
    for (const branch of branches) {
      const literals = (property: string) => {
        const prop = checker.getPropertyOfType(branch, property)
        if (!prop) return []
        return members(checker.getTypeOfSymbolAtLocation(prop, source)).flatMap(value => {
          if (value.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Never)) return []
          // Native input size counts characters. Only named kit sizes have specification rows.
          if (property === 'size' && value.flags & ts.TypeFlags.NumberLike) return []
          if (!value.isStringLiteral()) throw new Error(`${name}.${property}: expected a finite string union, got ${checker.typeToString(value)}`)
          return [value.value]
        })
      }
      const branchSizes = literals('size')
      for (const size of branchSizes) sizes.add(size)
      if (name !== 'Button') continue
      const variants = literals('variant')
      for (const variant of variants.length ? variants : ['default']) {
        const allowed = buttonVariants.get(variant) ?? new Set<string>()
        for (const size of branchSizes) allowed.add(size)
        buttonVariants.set(variant, allowed)
      }
    }
    components.set(name, { sizes: [...sizes], buttonVariants })
  }
  return components
}
