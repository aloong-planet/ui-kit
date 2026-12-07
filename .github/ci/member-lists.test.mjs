// The documents' lists of the members of Theme, Mode and Look, checked against their declarations in
// packages/ui/src/theming.ts. When a member is added, renamed or removed, every sentence that lists the members is
// untrue from that moment, and no change touches it.
//
// What is read: every Markdown file git tracks, except under docs/postmortems/, which record what was true when they
// were written. Fenced code blocks and HTML comments are left out, apart from the markers below.
//
// A list is two or more items joined by ", ", ", and ", ", or ", " and ", " or " or "/", where a line break may stand
// for a space. An item is one word, either in code (`blue`) or plain (blue), and a list keeps to one of the two: a
// list in code ends at the first plain word. An item in code may be followed by a gloss in parentheses with no code in
// it: `blue` (mist blue). It may also be followed by a relative clause, ", where …" or ", which …", up to the separator
// before the next item. The clause has no code, full stop or semicolon in it, and does not run across a blank line.
//
// The rules:
// 1. Write <!-- members: Theme --> (or Mode, or Look) directly before the first item of a list of that type's
//    members. The list must then name each member once and nothing else.
// 2. A list that is not marked and names every member of a type fails: mark it, so that the next change to the type
//    checks it. A list that names only some of the members, such as `light` or `dark`, is not checked.
// 3. A count written directly before "themes", "modes" or "looks" (in figures, as a word up to ten, or "both") must be
//    the type's number of members.
//
// Not recognised: a list written as bullet items or table rows, members named apart in a sentence ("in the `lifted`
// look …, in the `glass` look …") and a count written any other way ("two ways of drawing").
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const types = ['Theme', 'Mode', 'Look']
const nouns = { themes: 'Theme', modes: 'Mode', looks: 'Look' }
const numbers = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, both: 2 }

// Spaces, with at most one line break among them: a list does not run on across a blank line
const gap = String.raw`(?:[ \t]*\n[ \t]*|[ \t]+)`
const maybeGap = String.raw`[ \t]*\n?[ \t]*`
// ", and" before ", " so that "and" is never read as an item
const separator = String.raw`(?:,${gap}(?:and|or)${gap}|,${gap}|${gap}(?:and|or)${gap}|${maybeGap}/${maybeGap})`
// A relative clause that follows an item in code, read lazily up to the separator before the next item
const aside = String.raw`(?:,${gap}(?:where|which)\b(?:[^\x60.;\n]|\n(?![ \t]*\n))*?)?`
const codeItem = String.raw`\x60([a-z][a-z0-9-]*)\x60(?:${gap}\([^()\x60]*\))?`
const plainItem = String.raw`\b([A-Za-z][a-z0-9-]*)\b`
const marker = /<!--[ \t]*members:[ \t]*([A-Za-z]+)[ \t]*-->/g
const count = new RegExp(String.raw`\b(${Object.keys(numbers).join('|')}|\d+)${gap}(themes|modes|looks)\b`, 'gi')

function readMembers(source) {
  return Object.fromEntries(types.map(type => {
    const union = source.match(new RegExp(String.raw`^export type ${type} = ('[^'\n]+'(?: \| '[^'\n]+')*)$`, 'm'))?.[1]
    if (!union) throw new Error(`packages/ui/src/theming.ts: no declaration of ${type} as a union of string literals`)
    return [type, union.split(' | ').map(member => member.slice(1, -1))]
  }))
}

// Spaces in place of every character but line breaks, so that offsets and line numbers stay
function blank(text) {
  return text.replace(/[^\n]/g, ' ')
}

function withoutFencedCode(text) {
  let fence = null
  return text.split('\n').map(line => {
    const opening = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1]
    if (fence) {
      if (opening?.[0] === fence[0] && opening.length >= fence.length && /^ {0,3}[`~]+[ \t]*$/.test(line)) fence = null
      return blank(line)
    }
    if (opening) fence = opening
    return opening ? blank(line) : line
  }).join('\n')
}

// The list whose first item starts at `start`, or null
function readList(text, start) {
  const code = text[start] === '`'
  const item = code ? codeItem : plainItem
  const first = new RegExp(item, 'y')
  const next = new RegExp((code ? aside : '') + separator + item, 'y')
  first.lastIndex = start
  let match = first.exec(text)
  if (!match) return null
  const items = []
  let end = start
  for (let pattern = first; match; pattern = next, next.lastIndex = end, match = next.exec(text)) {
    items.push(code ? match[1] : match[1].toLowerCase())
    end = pattern.lastIndex
  }
  return { items, end }
}

function checkDocuments(members, documents) {
  const problems = []
  const lists = []
  for (const { path, text: source } of documents) {
    let text = withoutFencedCode(source)
    const reports = []
    const report = (offset, problem) => reports.push({ line: text.slice(0, offset).split('\n').length, problem })
    const markers = [...text.matchAll(marker)]
    text = text.replace(/<!--[\s\S]*?-->/g, blank)
    for (const found of markers) {
      const [written, type] = found
      if (!types.includes(type)) {
        report(found.index, `${written} names no type: write Theme, Mode or Look`)
        continue
      }
      const start = found.index + written.length + text.slice(found.index + written.length).match(/^[ \t]*/)[0].length
      const list = readList(text, start)
      if (!list || list.items.length < 2) {
        report(found.index, `${written} is not followed by a list`)
        continue
      }
      lists.push({ path, type })
      const seen = new Set()
      for (const item of list.items) {
        if (seen.has(item)) report(start, `the ${type} list names ${item} twice`)
        else if (!members[type].includes(item)) report(start, `the ${type} list names ${item}, which is not a member`)
        seen.add(item)
      }
      for (const member of members[type]) if (!seen.has(member)) report(start, `the ${type} list is missing ${member}`)
      text = text.slice(0, start) + blank(text.slice(start, list.end)) + text.slice(list.end)
    }
    const starts = /`[a-z]|\b[A-Za-z]/g
    for (let found = starts.exec(text); found; found = starts.exec(text)) {
      const list = readList(text, found.index)
      if (!list || list.items.length < 2) continue
      for (const type of types) {
        if (members[type].every(member => list.items.includes(member))) {
          report(found.index, `a list of every ${type} member is not marked: write <!-- members: ${type} --> before it`)
        }
      }
      starts.lastIndex = list.end
    }
    for (const phrase of text.matchAll(count)) {
      const [written, number, noun] = phrase
      const type = nouns[noun.toLowerCase()]
      const said = numbers[number.toLowerCase()] ?? Number(number)
      if (said !== members[type].length) {
        report(phrase.index, `"${written.replace(/\s+/g, ' ')}" says ${said}, but ${type} has ${members[type].length} members`)
      }
    }
    // In the order of the document's lines (the sort is stable)
    for (const { line, problem } of reports.sort((a, b) => a.line - b.line)) problems.push(`${path}:${line}: ${problem}`)
  }
  return { problems, lists }
}

function trackedDocuments() {
  const paths = execFileSync('git', ['ls-files', '-z', '--', '*.md', ':(exclude)docs/postmortems/'], { cwd: root, encoding: 'utf8' })
  return paths.split('\0').filter(Boolean).map(path => ({ path, text: readFileSync(`${root}${path}`, 'utf8') }))
}

test('the documents list the members of Theme, Mode and Look as theming.ts declares them', () => {
  const members = readMembers(readFileSync(`${root}packages/ui/src/theming.ts`, 'utf8'))
  const { problems, lists } = checkDocuments(members, trackedDocuments())
  assert.deepEqual(problems, [])
  // The documents do list each type's members, so a pass cannot come from reading nothing
  assert.deepEqual([...new Set(lists.map(list => list.type))].sort(), ['Look', 'Mode', 'Theme'])
})

// The members as theming.ts declares them now, written out so that the cases below do not depend on it
const kit = { Theme: ['purple', 'blue', 'amber'], Mode: ['system', 'light', 'dark'], Look: ['lifted', 'glass'] }

function check(text, members = kit) {
  return checkDocuments(members, [{ path: 'doc.md', text }]).problems
}

test('a marked list that leaves out a member fails', () => {
  assert.deepEqual(check('# Theming\n\n- `theme` is <!-- members: Theme -->`purple` (the default) or `blue`.\n'),
    ['doc.md:3: the Theme list is missing amber'])
})

test('a marked list that names something other than a member fails', () => {
  assert.deepEqual(check('- `look` is <!-- members: Look -->`lifted` (the default) or\n  `glass`.', { ...kit, Look: ['lifted', 'frosted'] }),
    ['doc.md:1: the Look list names glass, which is not a member', 'doc.md:1: the Look list is missing frosted'])
})

for (const [text, type] of [
  ['It has three themes (purple, blue and amber).', 'Theme'],
  ['The `theme` prop is `purple`, `blue` or `amber`.', 'Theme'],
  ['- `mode` is `system` (the default), `light` or `dark`.', 'Mode'],
  ['Two looks: `lifted`, where a choice sits recessed, and `glass`, where it is translucent.', 'Look'],
]) {
  test(`a list that names every member of a type fails until it is marked: ${JSON.stringify(text)}`, () => {
    assert.deepEqual(check(text), [`doc.md:1: a list of every ${type} member is not marked: write <!-- members: ${type} --> before it`])
  })
}

test('a marked list that names a member twice fails', () => {
  assert.deepEqual(check('The themes are <!-- members: Theme -->`purple`, `blue`, `amber` and `blue`.'),
    ['doc.md:1: the Theme list names blue twice'])
})

test('a relative clause after an item belongs to the list, and a member missing from it is reported', () => {
  assert.deepEqual(check('The themes: <!-- members: Theme -->`purple`, which is the default, and `blue`, where it is cool.'),
    ['doc.md:1: the Theme list is missing amber'])
})

for (const [stop, text] of [
  ['a full stop', 'Sets <!-- members: Look -->`lifted`, where a choice sits recessed. and `glass`.'],
  ['a semicolon', 'Sets <!-- members: Look -->`lifted`, where a choice sits recessed; and `glass`.'],
  ['a code span', 'Sets <!-- members: Look -->`lifted`, where `x` is used, and `glass`.'],
  ['a blank line', 'Sets <!-- members: Look -->`lifted`, where a choice sits recessed\n\nand `glass`.'],
]) {
  test(`a relative clause ends at ${stop}`, () => {
    assert.deepEqual(check(text), ['doc.md:1: <!-- members: Look --> is not followed by a list'])
  })
}

test('naming only some of the members is not a list of them', () => {
  assert.deepEqual(check('Each theme comes in light and dark. With mode `light` or `dark`, the system appearance has\n' +
    'no effect, and selecting `system` again after `light` or `dark` resumes following it.'), [])
})

for (const [text, problems] of [
  ['The kit has two themes.', ['doc.md:1: "two themes" says 2, but Theme has 3 members']],
  ['It has 4 themes.', ['doc.md:1: "4 themes" says 4, but Theme has 3 members']],
  ['It has two modes.', ['doc.md:1: "two modes" says 2, but Mode has 3 members']],
  ['Three\nlooks ship with it.', ['doc.md:1: "Three looks" says 3, but Look has 2 members']],
  ['Two themes ship with the kit.', ['doc.md:1: "Two themes" says 2, but Theme has 3 members']],
  ['The tint is drawn in both\nlooks.', []],
  ['Three themes, each in light and dark.', []],
]) {
  test(`a count of members is checked: ${JSON.stringify(text)}`, () => assert.deepEqual(check(text), problems))
}

for (const [text, problems] of [
  ['The default theme is <!-- members: Theme -->purple.', ['doc.md:1: <!-- members: Theme --> is not followed by a list']],
  ['<!-- members: Colour -->`purple` or `blue`', ['doc.md:1: <!-- members: Colour --> names no type: write Theme, Mode or Look']],
]) {
  test(`a marker that marks no list of a type fails: ${JSON.stringify(text)}`, () => assert.deepEqual(check(text), problems))
}

test('fenced code and HTML comments are not read', () => {
  assert.deepEqual(check('```md\nIt has two themes (purple, blue and amber).\n```\n\n<!-- purple, blue and amber -->\n\n' +
    '~~~~\nIt has two themes.\n```\n~~~~\n'), [])
})

for (const [name, text] of [
  ['a backtick fence', '```md\nIt has two themes.\n```\n\nIt has two themes.'],
  ['a tilde fence that holds a backtick fence line', '~~~~\n```\n~~~~\n\nIt has two themes.'],
]) {
  test(`reading goes on after ${name}`, () => {
    assert.deepEqual(check(text), ['doc.md:5: "two themes" says 2, but Theme has 3 members'])
  })
}

// Shaped after the lists in the repository's documents
for (const text of [
  'It provides the following components (button and card) and three themes (<!-- members: Theme -->purple, blue and\namber), each in light and dark.',
  'The few terms — theme (<!-- members: Theme -->purple / blue / amber) versus mode (<!-- members: Mode -->system / light / dark) — fit in the specs.',
  '- **Theme**: one of three palettes — <!-- members: Theme -->`purple` (the default), `blue` (mist blue) and `amber` (amber\n  brown).',
  '- `look` is <!-- members: Look -->`lifted` (the default) or `glass`, and sets how chosen items are drawn.',
  '- **Look**: how chosen items are drawn — <!-- members: Look -->`lifted` (the default) or\n  `glass` ([selection look](selection-look.md)).',
  '| [Selection look](selection-look.md) | How chosen items are drawn in the two looks, <!-- members: Look -->lifted and glass |',
  'The kit draws chosen items in one of two looks: <!-- members: Look -->`lifted`, where a choice sits recessed and the\nchosen one rises as a card, and `glass`, where a choice is translucent.',
]) {
  test(`a marked list is read whole: ${JSON.stringify(text.slice(0, 60))}`, () => assert.deepEqual(check(text), []))
}

test('several marked lists in one sentence are each read whole', () => {
  assert.deepEqual(check('The toolbar switches the theme (<!-- members: Theme -->`purple`, `blue`, `amber`), the mode (<!-- members: Mode -->`system`,\n' +
    '`light`, `dark`) and the look (<!-- members: Look -->`lifted`, `glass`), and every story follows the switch.'), [])
})

test('a type that is not declared as a union of string literals cannot be read', () => {
  assert.throws(() => readMembers("export type Theme = 'purple' | 'blue'\nexport type Mode = 'light'\nexport type Look = string\n"),
    /no declaration of Look as a union of string literals/)
})
