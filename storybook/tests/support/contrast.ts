// Text contrast as WCAG 2.x reckons it (theming::QR-001): the contrast ratio of a text's colour against the ground
// behind it, and the ratio level AA asks of text of that size and weight (SC 1.4.3). The colours are read off the page
// as the browser paints them, so a colour written in any CSS syntax, `color-mix` included, is compared as drawn.

/** A colour in sRGB channels from 0 to 255 */
export type RGB = [number, number, number]
/** A colour in sRGB channels from 0 to 255 and its alpha from 0 to 1 */
export type RGBA = [number, number, number, number]

let context: CanvasRenderingContext2D | undefined
const painted = new Map<string, RGBA>()

/** `colour`, any CSS colour but `currentcolor`, as the browser paints it on a canvas, in sRGB */
export function paint(colour: string): RGBA {
  const known = painted.get(colour)
  if (known) return known
  if (!CSS.supports('color', colour)) throw new Error(`not a colour: ${colour}`)
  if (!context) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const created = canvas.getContext('2d', { willReadFrequently: true })
    if (!created) throw new Error('no canvas')
    context = created
  }
  context.clearRect(0, 0, 1, 1)
  context.fillStyle = colour
  context.fillRect(0, 0, 1, 1)
  const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data
  const result: RGBA = [red, green, blue, alpha / 255]
  painted.set(colour, result)
  return result
}

/** `top` drawn over the opaque `bottom` */
export function over(top: RGBA, bottom: RGB): RGB {
  const [, , , alpha] = top
  return [0, 1, 2].map((i) => top[i] * alpha + bottom[i] * (1 - alpha)) as RGB
}

// WCAG 2.x relative luminance
function luminance(colour: RGB): number {
  const [red, green, blue] = colour.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** The WCAG 2.x contrast ratio of two opaque colours, from 1 to 21 */
export function contrast(first: RGB, second: RGB): number {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * The ratio WCAG 2.x level AA asks of text (SC 1.4.3): 3 for large-scale text, at least 18pt (24px) or 14pt (18.66px,
 * as WCAG writes it in CSS pixels) and bold, and 4.5 for any other text
 */
export function requiredRatio(fontSize: number, fontWeight: number): number {
  const large = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700)
  return large ? 3 : 4.5
}

// The colours of a CSS gradient's stops, or `null` for any other image
function stopsOf(image: string): RGBA[] | null {
  const inside = /^(?:linear|radial)-gradient\((.*)\)$/.exec(image)
  if (!inside) return null
  const colours = inside[1]
    .split(/,(?![^(]*\))/)
    .map((part) => /^\s*([a-z-]+\(.*?\)|#?\w+)/i.exec(part)?.[1] ?? '')
    .filter((part) => CSS.supports('color', part))
  return colours.map(paint)
}

// The layers `style` paints its box with, the uppermost first, each as the colours it takes from one end to the other;
// `null` where one of them is neither a colour nor a gradient. The page's lights, radial gradients in corners of their
// own (selection-look::REQ-009/AC-01), are one layer: where one is at its brightest the others are out.
function layersOf(style: CSSStyleDeclaration): RGBA[][] | null {
  const images = style.backgroundImage.split(/,\s*(?=[a-z-]+-gradient\(|url\(|none)/).filter((image) => image !== 'none')
  const stops = images.map(stopsOf)
  const lights = images.length > 0 && images.every((image) => image.startsWith('radial-gradient(')) && !stops.includes(null)
  const layers = [...(lights ? [(stops as RGBA[][]).flat()] : stops), [paint(style.backgroundColor)]]
  return layers.includes(null) ? null : (layers as RGBA[][])
}

/**
 * The grounds behind `element`: the backgrounds of the element and its ancestors, from the nearest opaque one down,
 * drawn over one another, so that a translucent ground shows what is behind it (white where nothing is opaque, as a
 * browser paints the page). A gradient gives a ground for the colour at each of its ends (theming::QR-001), so there are
 * as many as its ends combine to. A drawer and a dialog paint their ground on a layer behind their content, their
 * `::before`. What a pane blurs behind it is taken unblurred. `null` where the ground cannot be worked out this way: an
 * image, a filter or a blend on the way. `known` holds the grounds already worked out.
 */
export function groundsOf(element: Element, known = new Map<Element, RGB[] | null>()): RGB[] | null {
  const found = known.get(element)
  if (found !== undefined) return found
  const style = getComputedStyle(element)
  const behind = getComputedStyle(element, '::before')
  const layers = [behind.content !== 'none' && behind.zIndex === '-1' ? layersOf(behind) : [], layersOf(style)]
  let grounds: RGB[] | null = null
  if (style.filter === 'none' && style.mixBlendMode === 'normal' && !layers.includes(null)) {
    const own = (layers as RGBA[][][]).flat()
    const covered = own.some((colours) => colours.length > 0 && colours.every(([, , , alpha]) => alpha === 1))
    const under = covered || !element.parentElement ? [[255, 255, 255] as RGB] : groundsOf(element.parentElement, known)
    grounds = under && own.reduceRight<RGB[]>((below, colours) => distinct(below.flatMap((ground) => colours.map((colour) => over(colour, ground)))), under)
  }
  known.set(element, grounds)
  return grounds
}

const distinct = (colours: RGB[]) => [...new Map(colours.map((colour) => [colour.join(), colour])).values()]

// The opacity an element is drawn with: its own and its ancestors'
function opacityOf(element: Element): number {
  let opacity = 1
  for (let node: Element | null = element; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity)
  return opacity
}

const textFieldTypes = ['text', 'search', 'email', 'url', 'tel', 'password', 'number']

// The texts `element` draws itself, each with the colour it is drawn in: its own text nodes; a text field's value, or
// its placeholder while it has none; the option a native dropdown shows. Text in an SVG is painted with its fill.
function ownTexts(element: Element): { text: string; colour: string }[] {
  const style = getComputedStyle(element)
  const colour = element instanceof SVGTextContentElement ? style.fill : style.color
  if (element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && textFieldTypes.includes(element.type))) {
    if (element.value) return [{ text: element.value, colour }]
    if (element.placeholder) return [{ text: element.placeholder, colour: getComputedStyle(element, '::placeholder').color }]
    return []
  }
  if (element instanceof HTMLSelectElement) {
    const shown = element.selectedOptions[0]?.label
    return shown ? [{ text: shown, colour }] : []
  }
  const text = [...element.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent?.trim() ?? '')
    .filter(Boolean)
    .join(' ')
  return text ? [{ text, colour }] : []
}

/** A text on the page and how it stands against its ground */
export type TextContrast = {
  element: Element
  text: string
  /**
   * The contrast ratio of the text's colour against its ground, the lowest where the ground is a gradient; `null` where
   * the ground cannot be worked out. The opacity the text is drawn with fades its colour over the ground; where a faded ancestor also draws the ground,
   * the ground fades with it in the browser and not here.
   */
  ratio: number | null
  /** The ratio WCAG 2.x AA asks of it */
  required: number
  /** The text's colour and its ground as drawn, as hex, where the ratio is lowest */
  colour: string
  ground: string
  /** Whether it is drawn as part of a disabled control, whose text WCAG exempts */
  disabled: boolean
}

const disabledControl = '[disabled], [data-disabled], [aria-disabled="true"]'

// Whether `element` is drawn as part of a disabled control in its muted look (components::REQ-001/AC-02): inside the
// disabled control, or inside an element faded because it holds one, as a text field fades its label and message
// with its disabled field
function inDisabledControl(element: Element): boolean {
  if (element.closest(disabledControl)) return true
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (Number(getComputedStyle(node).opacity) < 1 && node.querySelector(disabledControl)) return true
  }
  return false
}

/** `colour` as a lowercase hex code, as `TextContrast` gives a text's colour and ground */
export const hex = (colour: RGB) => '#' + colour.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')

/**
 * Every text drawn in `scope` and its descendants, with its contrast. A text counts as drawn when its element is shown
 * at a size larger than a pixel and is not wholly transparent: text kept for screen readers only (Tailwind's
 * `sr-only`, 1px wide) is not drawn, nor is text above or left of the page, where no scroll reaches (the text a chart's
 * library measures).
 */
export function textContrasts(scope: Element): TextContrast[] {
  const found: TextContrast[] = []
  const known = new Map<Element, RGB[] | null>()
  for (const element of [scope, ...scope.querySelectorAll('*')]) {
    const texts = ownTexts(element)
    if (texts.length === 0) continue
    const box = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    const opacity = opacityOf(element)
    if (box.width <= 1 || box.height <= 1 || style.visibility !== 'visible' || opacity === 0) continue
    if (box.bottom + window.scrollY <= 0 || box.right + window.scrollX <= 0) continue
    const grounds = groundsOf(element, known)
    const required = requiredRatio(parseFloat(style.fontSize), Number(style.fontWeight))
    const disabled = inDisabledControl(element)
    for (const { text, colour } of texts) {
      const [red, green, blue, alpha] = paint(colour)
      const [worst] = (grounds ?? [])
        .map((ground) => ({ ground, drawn: over([red, green, blue, alpha * opacity], ground) }))
        .map((pair) => ({ ...pair, ratio: contrast(pair.drawn, pair.ground) }))
        .sort((a, b) => a.ratio - b.ratio)
      found.push({
        element,
        text,
        ratio: worst?.ratio ?? null,
        required,
        colour: worst ? hex(worst.drawn) : colour,
        ground: worst ? hex(worst.ground) : 'not worked out',
        disabled,
      })
    }
  }
  return found
}
