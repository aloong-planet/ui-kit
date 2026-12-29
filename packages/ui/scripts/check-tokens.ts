// `pnpm check:tokens`: checks the token blocks of theme.css against the root contract (theming::REQ-003) and their
// Tailwind mapping, and the component source against the tokens and the scale, and fails listing every problem it
// finds. The general tokens, the look tokens among them, are read from the token table of theming::REQ-004 in
// docs/specs/theming.md.
// theme.css:
// - theming::REQ-004/AC-01: `:root` (purple light, glass) and `:root.dark` (purple dark, glass) each declare every
//   token. Every other block comes in light and in dark, and the two declare the same tokens, so a token that changes
//   in one cannot fall back to another block's value in the other. A look token takes its value from the other tokens
//   on the same root, so the theme blocks declare none, and the lifted blocks declare every one. A token that a
//   theme's block and the lifted block both set to a value of its own, one that reads no other token, is in the block
//   for that theme in the lifted look too, or the theme would show the lifted purple.
// - Every token declaration is a token of the table in one of those blocks, or `--radius` in `:root`, so a misspelt
//   or misplaced one, which would leave the real token on another block's value, is reported. A material
//   (selection-look::REQ-009), a `@utility` of the stylesheet, may set a token anew for what stands on it.
// - The stylesheet's own variables, `--_<name>`: each block that reads one finds it declared for its look in light and
//   in dark, each one declared is read, and what a material or the page reads is declared for both looks. One read with
//   a fallback is a theme's to set (selection-look::REQ-013), so a theme's block declares it, and no other does.
// - theming::REQ-004/AC-02: every token has its entry in Tailwind's theme, set to the token itself (`--color-<name>`,
//   or the token's own name for a `--shadow-` token).
// - theming::REQ-010/AC-06: `scrollbar-width` and `scrollbar-color` appear only inside the Firefox-only block.
// The component source, every file under src/components and src/lib (the classes shared between components): each
// class in it is judged by the CSS Tailwind compiles it to with this stylesheet, so it is caught whatever form it is
// written in; the strings it writes, its imports, its style objects and the colour attributes of its elements are read
// too.
// - components::CON-004: in any declaration, no colour literal, no named or system colour, no colour of Tailwind's own
//   theme, no general token changed by a modifier, and no variable but a general token, one of Tailwind's own or a
//   length or point Base UI sets, in the property it is for (a colour property set to anything else is reported too);
//   and no branch on the theme, on light/dark or on the look (a selector or condition on `.dark`, `data-theme`,
//   `data-look` or `prefers-color-scheme`, the class `dark`, `dataset.theme` or `dataset.look` in script, the theming
//   modules). A material is the stylesheet's, which draws the look, so its own CSS is left out.
// - components::REQ-001/AC-04: no transition of `all`, and none in a string without `motion-reduce:transition-none`.
// - theming::REQ-008/AC-01
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, type AtRule, type Node, type Rule } from 'postcss'
import { __unstable__loadDesignSystem } from 'tailwindcss'
import ts from 'typescript'
import { lookTokens, tableTokens, TokenTableError } from './token-table.ts'

// The tokens: the Kit token column of the token table under theming::REQ-004 in docs/specs/theming.md, one or more
// tokens to a row, the look tokens those of the rows from `--shadow-card` on. The check reads the spec itself, so a row
// added to the table is checked like the others; a table it cannot read stops it at once.
const specFile = fileURLToPath(new URL('../../../docs/specs/theming.md', import.meta.url))
const specLines = readFileSync(specFile, 'utf8').split(/\r?\n/)
const tokens = readTokens(tableTokens)
const looks = readTokens(lookTokens)

function readTokens(read: (lines: string[]) => string[]): string[] {
  try {
    return read(specLines)
  } catch (error) {
    if (!(error instanceof TokenTableError)) throw error
    console.error(`docs/specs/theming.md:${error.line}: ${error.message}`)
    process.exit(1)
  }
}

// The base of the radius steps (theming::REQ-008), declared once in `:root`
const scaleBase = '--radius'

// purple in the glass look is the root's own; a theme's blocks override it, a look's block both, and a theme's block in
// that look the look's. Each is a pair, light and dark.
type Pair = [light: string, dark: string]
const themes = ['blue', 'amber', 'green']
const pair = (attributes: string): Pair => [`:root${attributes}`, `:root.dark${attributes}`]
const rootBlocks = pair('')
const themeBlocks = new Map(themes.map((theme) => [theme, pair(`[data-theme="${theme}"]`)]))
const lookBlocks = pair('[data-look="lifted"]')
const lookThemeBlocks = new Map(themes.map((theme) => [theme, pair(`[data-look="lifted"][data-theme="${theme}"]`)]))
const blocks = [rootBlocks, ...themeBlocks.values(), lookBlocks, ...lookThemeBlocks.values()].flat()
// selection-look::REQ-009/AC-08: what changes for someone who asks for less transparency, in the look that has any
const opaque = '@media (prefers-reduced-transparency: reduce)'
const opaqueBlocks = rootBlocks.map((block) => `${opaque} ${block}`) as Pair
const firefoxOnly = 'not selector(::-webkit-scrollbar)'

const file = fileURLToPath(new URL('../src/theme.css', import.meta.url))
const sheet = parse(readFileSync(file, 'utf8'), { from: file })
const problems: string[] = []
const at = (node: Node) => `theme.css:${node.source?.start?.line ?? '?'}`
const isRule = (node: Node | undefined): node is Rule => node?.type === 'rule'
const isAtRule = (node: Node | undefined): node is AtRule => node?.type === 'atrule'

// The custom properties each block declares, with their values; a block written twice counts as one
const declared = new Map([...blocks, ...opaqueBlocks].map((block) => [block, new Map<string, string>()]))
const inBlock = (block: string) => declared.get(block) ?? new Map<string, string>()
// The stylesheet's own variables: the blocks and the rules each is read in
const ownVariable = /^--_/
const reads: { name: string; fallback: boolean; block: string | undefined; node: Node }[] = []
// What the `@theme` blocks define: the colour each general token maps to, and the steps of the scale
const themeNames = { color: new Set<string>(), text: new Set<string>(), radius: new Set<string>(), font: new Set<string>() }
// The colour and shadow entries of the `@theme` blocks, each with every place it is set
const mapping = new Map<string, { value: string; node: Node }[]>()
// The materials (selection-look::REQ-009): the utilities the stylesheet defines
const materials = new Set<string>()
sheet.walkAtRules('utility', (rule) => void materials.add(rule.params))
sheet.walkDecls(/^--/, (decl) => {
  const parent = decl.parent
  if (isAtRule(parent) && parent.name === 'theme') {
    const match = /^--(color|text|radius|font)-([a-z0-9-]+?)(--.*)?$/.exec(decl.prop)
    if (match && !match[3]) themeNames[match[1] as keyof typeof themeNames].add(match[2])
    if (/^--(color|shadow)-/.test(decl.prop))
      mapping.set(decl.prop, [...(mapping.get(decl.prop) ?? []), { value: decl.value, node: decl }])
    return
  }
  if (decl.prop === scaleBase) {
    if (blockOf(decl) !== ':root') problems.push(`${at(decl)}: ${scaleBase} is declared outside :root`)
    return
  }
  // A material sets a token anew for what stands on it
  if (inUtility(decl) && tokens.includes(decl.prop)) return
  const block = blockOf(decl)
  if (block === undefined) problems.push(`${at(decl)}: ${decl.prop} is declared outside the token blocks (${blocks.join(', ')})`)
  else if (!tokens.includes(decl.prop) && !ownVariable.test(decl.prop))
    problems.push(`${at(decl)}: ${decl.prop} in ${block} is not a token of the table`)
  else if ([...themeBlocks.values(), ...lookThemeBlocks.values()].flat().includes(block) && looks.includes(decl.prop))
    problems.push(`${at(decl)}: ${decl.prop} in ${block} is a look token, which takes its value from the other general tokens`)
  else inBlock(block).set(decl.prop, decl.value)
})

// The token block a declaration stands in
function blockOf(node: Node): string | undefined {
  const rule = node.parent as Node | undefined
  if (!isRule(rule)) return undefined
  const outer = rule.parent as Node | undefined
  const block = isAtRule(outer) ? `@${outer.name} ${outer.params} ${rule.selector}` : rule.selector
  return declared.has(block) ? block : undefined
}

function inUtility(node: Node): boolean {
  for (let outer = node.parent as Node | undefined; outer; outer = outer.parent as Node | undefined)
    if (isAtRule(outer) && outer.name === 'utility') return true
  return false
}

for (const [blockPair, needed] of [
  [rootBlocks, tokens],
  [lookBlocks, looks],
] as const)
  for (const block of blockPair) {
    const missing = needed.filter((token) => !inBlock(block).has(token))
    if (missing.length > 0) problems.push(`${block} does not declare ${missing.join(', ')}`)
  }
for (const [light, dark] of [rootBlocks, ...themeBlocks.values(), lookBlocks, ...lookThemeBlocks.values(), opaqueBlocks]) {
  if (inBlock(light).size === 0) problems.push(`${light} declares no token`)
  const onlyLight = [...inBlock(light).keys()].filter((token) => !inBlock(dark).has(token))
  const onlyDark = [...inBlock(dark).keys()].filter((token) => !inBlock(light).has(token))
  if (onlyLight.length > 0) problems.push(`${dark} does not declare ${onlyLight.join(', ')}, which ${light} declares`)
  if (onlyDark.length > 0) problems.push(`${light} does not declare ${onlyDark.join(', ')}, which ${dark} declares`)
}
// The lifted block stands after the themes' with the same weight, so where both set a value of their own its purple
// would win
for (const theme of themes) {
  const [ofTheme] = themeBlocks.get(theme) as Pair
  const [ofBoth] = lookThemeBlocks.get(theme) as Pair
  const missing = [...inBlock(ofTheme).keys()].filter((token) => {
    const lifted = lookBlocks.map((block) => inBlock(block).get(token))
    return lifted.some((value) => value !== undefined && !value.includes('var(')) && !inBlock(ofBoth).has(token)
  })
  if (missing.length > 0)
    problems.push(`${ofBoth} does not declare ${missing.join(', ')}, which ${ofTheme} and ${lookBlocks[0]} both set`)
}

// The stylesheet's own variables. A pair declares the same ones in light and in dark, so the light block stands for both.
sheet.walkDecls((decl) => {
  for (const [, name, comma] of decl.value.matchAll(/var\((--_[\w-]+)\s*(,?)/g))
    reads.push({ name, fallback: comma !== '', block: blockOf(decl), node: decl })
})
const inLifted = (block: string) => block.includes('[data-look="lifted"]')
for (const { name, fallback, block, node } of reads) {
  const inRoot = inBlock(rootBlocks[0]).has(name)
  const inLook = inBlock(lookBlocks[0]).has(name)
  if (fallback) {
    if (inRoot || inLook) problems.push(`${at(node)}: ${name} is read with a fallback, which its value for every theme leaves unused`)
    else if (![...themeBlocks.values()].some(([light]) => inBlock(light).has(name)))
      problems.push(`${at(node)}: ${name} is read with a fallback and no theme's block declares it`)
  } else if (block !== undefined && inLifted(block) ? !inRoot && !inLook : !inRoot)
    problems.push(`${at(node)}: ${name} is not declared in ${rootBlocks.join(' and ')}`)
  else if (block === undefined && !inLook)
    problems.push(`${at(node)}: ${name} is drawn by both looks and is not declared in ${lookBlocks.join(' and ')}`)
}
for (const [block, values] of declared)
  for (const name of values.keys())
    if (ownVariable.test(name) && !reads.some((read) => read.name === name)) problems.push(`${name} in ${block} is read nowhere`)

// theming::REQ-004/AC-02: each token has its entry in Tailwind's theme, set to the token itself: `--color-<name>` for a
// colour, and a shadow token under its own name
for (const token of tokens) {
  const entry = token.startsWith('--shadow-') ? token : `--color-${token.slice('--'.length)}`
  const entries = mapping.get(entry) ?? []
  if (entries.length === 0) problems.push(`${token} has no entry in Tailwind's theme (${entry}: var(${token}) in @theme)`)
  for (const { value, node } of entries)
    if (value.replace(/\s+/g, '') !== `var(${token})`) problems.push(`${at(node)}: ${entry} is ${value}, not var(${token})`)
}

let rootDeclaresBase = false
sheet.walkRules(':root', (rule) => rule.walkDecls(scaleBase, () => void (rootDeclaresBase = true)))
if (!rootDeclaresBase) problems.push(`:root does not declare ${scaleBase}`)

sheet.walkDecls(/^scrollbar-(width|color)$/, (decl) => {
  let node: Node | undefined = decl.parent
  while (node && !(isAtRule(node) && node.name === 'supports' && node.params === firefoxOnly)) node = node.parent
  if (!node) problems.push(`${at(decl)}: ${decl.prop} outside the Firefox-only block (@supports ${firefoxOnly})`)
})

// ---- The component source ----

// Tailwind's design system with the kit's stylesheet, as a consumer compiles it. A class of the component source is
// judged by the CSS Tailwind turns it into, so it is caught whatever form it is written in: a utility, an arbitrary
// value or property, any variant.
const tailwindDir = join(dirname(fileURLToPath(import.meta.resolve('tailwindcss'))), '..')
const designSystem = await __unstable__loadDesignSystem(
  `${readFileSync(join(tailwindDir, 'index.css'), 'utf8')}\n${readFileSync(file, 'utf8')}`,
  { base: tailwindDir },
)

type Declaration = { prop: string; value: string; context: string[] }

// The declarations of some CSS, each with the selectors and at-rule conditions it sits under; `@property`
// registrations are Tailwind's own and are left out
function declarations(css: string): Declaration[] {
  const found: Declaration[] = []
  parse(css).walkDecls((decl) => {
    const context: string[] = []
    for (let node: Node | undefined = decl.parent; node && node.type !== 'root'; node = node.parent) {
      if (isAtRule(node) && node.name === 'property') return
      context.push(isRule(node) ? node.selector : isAtRule(node) ? `@${node.name} ${node.params}` : '')
    }
    found.push({ prop: decl.prop, value: decl.value, context })
  })
  return found
}

// The values the scale's own classes compile to, which are the only ones a component may set
function valuesOf(classes: string[], prop: RegExp): Set<string> {
  const css = designSystem.candidatesToCss(classes).join('\n')
  return new Set(declarations(css).filter((decl) => prop.test(decl.prop)).map((decl) => decl.value))
}
const fontSizes = valuesOf([...themeNames.text].map((step) => `text-${step}`), /^font-size$/)
const fontFamilies = valuesOf([...themeNames.font].map((step) => `font-${step}`), /^font-family$/)
const radii = valuesOf([...themeNames.radius].map((step) => `rounded-${step}`), /radius$/)
const scaleList = (prefix: string, names: Set<string>) => [...names].map((name) => `${prefix}-${name}`).join(', ')
// The variables of Tailwind's theme, the kit's `@theme` blocks among them, each with its value
const themeValues = new Map([...designSystem.theme.entries()].map(([name, { value }]) => [name, value]))

const colourLiteral = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/i
// The colours CSS names (CSS Color 4: the named colours, the system colours and the deprecated system colours).
// `transparent` and `currentcolor` name no colour of the page's own and are allowed.
const namedColours = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood
  cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray
  darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue
  firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew
  hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray
  lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue
  mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred
  midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple
  rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue
  slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow
  yellowgreen
  accentcolor accentcolortext activetext buttonborder buttonface buttontext canvas canvastext field fieldtext graytext
  highlight highlighttext linktext mark marktext selecteditem selecteditemtext visitedtext
  activeborder activecaption appworkspace background buttonhighlight buttonshadow captiontext inactiveborder
  inactivecaption inactivecaptiontext infobackground infotext menu menutext scrollbar threeddarkshadow threedface
  threedhighlight threedlightshadow threedshadow window windowframe windowtext`.split(/\s+/),
)
// The named colours a value writes, outside its strings and URLs; a name inside a longer identifier, such as the
// variable `--tw-red`, is not one
const coloursNamedIn = (value: string) =>
  [...value.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|url\([^)]*\)/gi, '').matchAll(/(?<![\w-])[a-z]+(?![\w(-])/gi)]
    .map(([word]) => word)
    .filter((word) => namedColours.has(word.toLowerCase()))
const themeBranch = /\.dark\b|data-theme|data-look|prefers-color-scheme/
const colourProperty = /(^|-)colou?r$|^(fill|stroke|background)$/
const colourKeyword = /^(transparent|currentcolor|inherit|initial|unset|revert|none)$/i
const isTransition = ({ prop, value }: Declaration) => /^transition(-property)?$/.test(prop) && value !== 'none'
const themingModule = /(^|\/)(theming|apply-theme|theme-provider)$/
// The lengths Base UI sets on a popup's positioner, which size the popup by its anchor and by the space the window
// leaves it (components::REQ-004/AC-02, components::REQ-004/AC-07); the size properties may read them
const positionerLengths = new Set(['--anchor-width', '--available-width', '--available-height'])
const sizeProperty = /^(min-|max-)?(width|height)$/
// The lengths Base UI sets on a toast while it is swiped, which move the toast with the pointer
// (components::REQ-011/AC-07); the translate utilities may read them
const swipeLengths = new Set(['--toast-swipe-movement-x', '--toast-swipe-movement-y'])
const translateProperty = /^--tw-translate-[xy]$/
// The point Base UI sets on a popup, the one nearest its anchor, from which the popup grows (components::REQ-001/AC-04)
const popupOrigin = '--transform-origin'

// What Tailwind's `shadow-none` sets: nothing drawn
const noShadow = '0 0 #0000'

// What is wrong with one declaration a component sets, if anything
function declarationProblems({ prop, value, context }: Declaration): string[] {
  const found: string[] = []
  if (context.some((condition) => themeBranch.test(condition))) found.push('branches on the theme, light/dark or the look')
  if (value !== noShadow && colourLiteral.test(value)) found.push(`sets ${prop} to a colour literal, ${value}`)
  const named = coloursNamedIn(value)
  if (named.length > 0) found.push(`sets ${prop} to a named colour, ${named.join(', ')}`)
  // A variable is a token of the table, or one of Tailwind's own: its utilities' `--tw-*` and the variables of its theme.
  // Any other is read without knowing what it holds, so it fails whatever the property.
  for (const [, name] of value.matchAll(/var\((--[\w-]+)/g)) {
    const themeValue = themeValues.get(name)
    if (name.startsWith('--color-')) {
      if (!themeNames.color.has(name.slice('--color-'.length)))
        found.push(`sets ${prop} to ${name}, a colour of Tailwind's theme`)
    } else if (tokens.includes(name) || name === scaleBase || name.startsWith('--tw-')) {
      // a token of the table, the base of the radius steps, or a variable of a Tailwind utility
    } else if (positionerLengths.has(name) && sizeProperty.test(prop)) {
      // a length Base UI sets on a popup's positioner, sizing the popup
    } else if (swipeLengths.has(name) && translateProperty.test(prop)) {
      // a length Base UI sets on a toast while it is swiped, moving the toast
    } else if (name === popupOrigin && prop === 'transform-origin') {
      // the point a popup grows from
    } else if (themeValue === undefined)
      found.push(`sets ${prop} to ${name}, which is neither a token of the table nor a variable of Tailwind's`)
    else if (colourLiteral.test(themeValue) || coloursNamedIn(themeValue).length > 0)
      found.push(`sets ${prop} to ${name}, a variable of Tailwind's theme that holds a colour`)
  }
  if (
    colourProperty.test(prop) &&
    !/^var\(/.test(value) &&
    !colourKeyword.test(value) &&
    !colourLiteral.test(value) &&
    named.length === 0
  )
    found.push(`sets ${prop} to ${value}, which is not a token of the table`)
  if (prop === 'font-size' && !fontSizes.has(value))
    found.push(`sets a font size off the scale (${scaleList('text', themeNames.text)})`)
  if ((prop === 'font-family' && !fontFamilies.has(value)) || prop === 'font')
    found.push(`sets a font family off the scale (${scaleList('font', themeNames.font)})`)
  if (/radius$/.test(prop) && !radii.has(value))
    found.push(`sets a radius off the scale (${scaleList('rounded', themeNames.radius)})`)
  if (isTransition({ prop, value, context }) && /\ball\b/.test(value)) found.push(`transitions every property (${value})`)
  return found
}

// The material a class asks for, if it asks for one, whatever its variants
function materialOf(word: string): string | undefined {
  const [candidate] = designSystem.parseCandidate(word)
  return candidate && 'root' in candidate && materials.has(candidate.root) ? candidate.root : undefined
}

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
const literalText = (node: ts.Expression | undefined): string | undefined =>
  node && (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node)) ? node.text : undefined

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : []
  })
}

const sourceRoot = fileURLToPath(new URL('../', import.meta.url))
const componentFiles = ['src/components', 'src/lib'].flatMap((dir) => sourceFiles(join(sourceRoot, dir)))
for (const path of componentFiles) {
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const where = (node: ts.Node) =>
    `${path.slice(sourceRoot.length)}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`
  const report = (node: ts.Node, problem: string) => problems.push(`${where(node)}: ${problem}`)

  const visit = (node: ts.Node) => {
    // An import of the theming modules, whose only use in a component would be to branch on the theme
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      const specifier = (node.moduleSpecifier as ts.StringLiteral).text
      if (themingModule.test(specifier)) report(node, `imports ${specifier}, a branch on the theme, light/dark or the look`)
      return
    }
    // A string: a colour literal, a branch on the theme, light/dark or the look in script (`data-theme`, `data-look`,
    // the media query, the class `dark`), and each class in it, by the CSS Tailwind compiles it to
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const text = node.text
      const words = text.split(/\s+/).filter(Boolean)
      if (colourLiteral.test(text)) report(node, `"${text}" writes a colour literal`)
      if (/data-theme|data-look|prefers-color-scheme/.test(text) || words.includes('dark'))
        report(node, `"${text}" branches on the theme, light/dark or the look`)
      // A material is judged by its variants alone, on a class in its place that sets nothing the check looks at
      const compiled = designSystem.candidatesToCss(
        words.map((word) => {
          const material = materialOf(word)
          return material === undefined ? word : `${word.slice(0, word.lastIndexOf(material))}block`
        }),
      )
      let transitions = false
      words.forEach((word, i) => {
        const css = compiled[i]
        if (!css) return
        for (const decl of declarations(css)) {
          transitions ||= isTransition(decl)
          for (const problem of declarationProblems(decl)) report(node, `\`${word}\` ${problem}`)
        }
      })
      if (transitions && !words.includes('motion-reduce:transition-none'))
        report(node, `"${text}" writes a transition without motion-reduce:transition-none`)
    }
    // `dataset.theme` or `dataset.look` read in script
    if (
      ts.isPropertyAccessExpression(node) &&
      (node.name.text === 'theme' || node.name.text === 'look') &&
      /\bdataset$/.test(node.expression.getText(source))
    )
      report(node, `reads dataset.${node.name.text}, a branch on the ${node.name.text}`)
    // A style object: an object given to a `style` attribute or under a `style` key
    const styleObject =
      node.parent &&
      ts.isObjectLiteralExpression(node.parent) &&
      ((ts.isJsxExpression(node.parent.parent) &&
        ts.isJsxAttribute(node.parent.parent.parent) &&
        node.parent.parent.parent.name.getText(source) === 'style') ||
        (ts.isPropertyAssignment(node.parent.parent) && node.parent.parent.name.getText(source) === 'style'))
    if (styleObject && ts.isPropertyAssignment(node) && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))) {
      const prop = kebab(node.name.text)
      const value = literalText(node.initializer)
      if (value === undefined) {
        if (/^(font-size|font-family|font|transition|transition-property)$|radius$/.test(prop) || colourProperty.test(prop))
          report(node, `the style \`${node.name.text}\` takes a value that cannot be checked against the tokens and the scale`)
      } else
        for (const problem of declarationProblems({ prop, value, context: [] }))
          report(node, `the style \`${node.name.text}\` ${problem}`)
    }
    // A colour written as an attribute of an element (`fill`, `stroke`, `color`, `stopColor` …)
    if (ts.isJsxAttribute(node) && node.initializer) {
      const prop = kebab(node.name.getText(source))
      const initializer = node.initializer
      const value = ts.isStringLiteral(initializer)
        ? initializer.text
        : ts.isJsxExpression(initializer)
          ? literalText(initializer.expression)
          : undefined
      if (value !== undefined && colourProperty.test(prop))
        for (const problem of declarationProblems({ prop, value, context: [] }))
          report(node, `the attribute \`${node.name.getText(source)}\` ${problem}`)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem)
  process.exit(1)
}
console.log(
  `theme.css: the ${tokens.length} general tokens of the spec's token table, ${looks.length} of them look tokens, ` +
    `in ${blocks.length} blocks and each with its entry in Tailwind's theme; every variable of the stylesheet's own ` +
    'declared where it is read; no standard scrollbar property outside the Firefox-only block',
)
console.log(
  `src/components and src/lib: ${componentFiles.length} file(s) use only the tokens and the scale ` +
    `(${scaleList('text', themeNames.text)}; ${scaleList('rounded', themeNames.radius)}; ` +
    `${scaleList('font', themeNames.font)}), with every transition off under reduced motion and no branch on the theme, ` +
    'light/dark or the look',
)
