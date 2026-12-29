// The value of every general token in each theme, light/dark and look (theming::REQ-001, theming::REQ-004,
// selection-look::REQ-001 to selection-look::REQ-013), written out over literal colours, so that a test can compare
// what the browser computes against it. A deliberate change to a value in theme.css changes it here too.
export const themes = ['purple', 'blue', 'amber', 'green'] as const
export const modes = ['light', 'dark'] as const
export const looks = ['glass', 'lifted'] as const
type Theme = (typeof themes)[number]
type Mode = (typeof modes)[number]
type Look = (typeof looks)[number]

const mix = (colour: string, share: number, into: string) => `color-mix(in srgb, ${colour} ${share}%, ${into})`
const tint = (colour: string, share: number) => mix(colour, share, 'transparent')
const white = (alpha: number) => `rgba(255, 255, 255, ${alpha})`
const black = (alpha: number) => `rgba(0, 0, 0, ${alpha})`
const none = '0 0 #0000'

// What changes with the theme. The last ones are the looks' own colours (selection-look::REQ-012).
const themed = [
  'background', 'foreground', 'card', 'popover', 'primary', 'primary-strong', 'muted', 'muted-foreground',
  'faint-foreground', 'accent', 'accent-foreground', 'accent-strong', 'mark', 'tint', 'shade', 'ink',
] as const
// ... and what changes with it in the glass look alone, and in the lifted look alone
const glassOnly = ['neutral', 'neutral-foreground'] as const
const liftedOnly = ['flat', 'raised', 'standing'] as const
type Palette = Record<(typeof themed)[number], string> &
  Partial<Record<(typeof glassOnly)[number] | (typeof liftedOnly)[number], string>>

const palette = (names: readonly string[], values: string): Palette =>
  Object.fromEntries(values.trim().split(/\s+/).map((value, i) => [names[i], value])) as Palette
const glass = (values: string) => palette([...themed, ...glassOnly], values)
const lifted = (values: string) => palette([...themed, ...liftedOnly], values)

const palettes: Record<Look, Record<`${Theme}-${Mode}`, Palette>> = {
  glass: {
    'purple-light': glass(`#f2f2f7 #1b1726 #ffffff #ffffff #7c56be #684891 #f1f1f4 #5e5b69
      #827f8e #f5f1fa #684891 #e5def3 #8a63b8 #8b67c9 #3c384c #432a68 #ededf1 #4b4f5e`),
    'purple-dark': glass(`#17171b #f3f2f7 #222228 #2a2a31 #c6a8ee #d9c6f7 #2b2b32 #afacba
      #8b8897 #373147 #c6a8ee #4d4167 #b49ae0 #a07de1 #000000 #f7f2fe rgba(255,255,255,0.09) #c3c5d0`),
    'blue-light': glass(`#f5f3f0 #2a2826 #fffdfb #fffdfb #4a6fa5 #365785 #f3f1ed #625e5a
      #918c86 #eff1f5 #365785 #d8e0ec #4a6fa5 #4c78b8 #3f3930 #274164 #efece8 #55524d`),
    'blue-dark': glass(`#16191d #e9e7e3 #20242a #282d34 #a3c0e0 #c3d6ee #292e35 #aeaba6
      #7d7b78 #2d3846 #adc7e6 #3b4c62 #7a9dc4 #6f9bd0 #000000 #dbe9fa rgba(255,255,255,0.09) #c6c4c0`),
    'amber-light': glass(`#f7f1e8 #362f26 #fffcf7 #fffcf7 #6b5220 #604a1c #f5efe5 #665d51
      #968c7e #f5efe5 #604a1c #e7ddcb #6b5220 #94712e #47391f #4a3812 #f0e9dd #5a5144`),
    'amber-dark': glass(`#1a1713 #ede6da #26221c #2f2a23 #dcc186 #ecd8a8 #2f2a23 #b8af9f
      #837b6e #423827 #e2c991 #5d4e31 #c4a46a #c9a25a #000000 #f9efd8 rgba(255,255,255,0.09) #cfc6b8`),
    'green-light': glass(`#f4f5f5 #262626 #ffffff #ffffff #007a47 #00663b #f4f5f5 #585a5a
      #8a8f8d #eff0f0 #00663b #e7e9e8 #00b96b #00b96b #585a5a #003d23 #eff0f0 #585a5a`),
    'green-dark': glass(`#141414 #e2e2e2 #1f1f1f #292929 #6bd1a6 #97d8bc #292929 #b3b3b3
      #848484 #333333 #97d8bc #424242 #2ed790 #2ed790 #000000 #bce6d5 rgba(255,255,255,0.09) #b3b3b3`),
  },
  lifted: {
    'purple-light': lifted(`#f5f5f5 #18181b #ffffff #ffffff #8a63b8 #7446a5 #f6f6f6 #60606a
      #8a8a94 #f1ecf6 #7446a5 #e5ddef #8a63b8 #8b67c9 #3c384c #432a68 #ebebec #ffffff #ffffff`),
    'purple-dark': lifted(`#18181b #f4f4f5 #222228 #2a2a31 #a98cdc #d3bef8 #2f2f33 #a9a9b3
      #7c7c86 #34303e #d3bef8 #453f54 #b49ae0 #a07de1 #000000 #f7f2fe #2e2e33 #3d3d44 #35353b`),
    'blue-light': lifted(`#f6f5f3 #2a2826 #fffdfb #fffdfb #4a6fa5 #365785 #f6f4f2 #625e5a
      #918c86 #f1f2f4 #365785 #d7dee8 #4a6fa5 #4c78b8 #3f3930 #274164 #ebe9e6 #fffdfb #fffdfb`),
    'blue-dark': lifted(`#17191d #e9e7e3 #20242a #282d34 #7a9dc4 #adc7e6 #2d3137 #b3b0ab
      #7d7b78 #2b333c #adc7e6 #36414f #7a9dc4 #6f9bd0 #000000 #dbe9fa #2c3138 #3b4149 #333940`),
    'amber-light': lifted(`#f7f3ec #362f26 #fffcf7 #fffcf7 #6b5220 #604a1c #f7f4ef #665d51
      #968c7e #ede8dd #604a1c #ded7c8 #6b5220 #94712e #47391f #4a3812 #ede7dd #fffcf7 #fffcf7`),
    'amber-dark': lifted(`#1b1813 #ede6da #26221c #2f2a23 #c4a46a #e2c991 #332f2a #bbb2a3
      #837b6e #42392a #e2c991 #4c412f #c4a46a #c9a25a #000000 #f9efd8 #332f28 #443f37 #3b362e`),
    'green-light': lifted(`#f4f5f5 #262626 #ffffff #ffffff #007a47 #00663b #f4f5f5 #585a5a
      #8a8f8d #eff0f0 #00663b #e7e9e8 #00b96b #00b96b #585a5a #003d23 #e7e9e8 #ffffff #ffffff`),
    'green-dark': lifted(`#141414 #e2e2e2 #1f1f1f #292929 #51b88d #97d8bc #292929 #b3b3b3
      #848484 #333333 #97d8bc #424242 #2ed790 #2ed790 #000000 #bce6d5 #2b2b2b #3d3d3d #333333`),
  },
}

// What `green` sets for itself, in both looks, where the other themes take the look's own colours and shares
// (selection-look::REQ-013)
type Own = {
  wash: string
  badge: string
  light: string
  chosenEdge: string
  main: string
  mainHover: string
  mainText: string
  dangerHover: number
  smoke: string
}
const greens: Record<Mode, Own> = {
  light: {
    wash: '#a6a9a8', badge: black(0.06), light: '#ffffff', chosenEdge: '#00b96b', main: '#00874e', mainHover: '#007a46',
    mainText: '#ffffff', dangerHover: 8, smoke: '#262626',
  },
  dark: {
    wash: '#848484', badge: white(0.12), light: '#848484', chosenEdge: '#29ad76', main: '#2ed790', mainHover: '#29c282',
    mainText: '#141414', dangerHover: 14, smoke: '#e7e9e8',
  },
}
const ownOf = (theme: Theme, dark: boolean): Own | undefined => (theme === 'green' ? greens[dark ? 'dark' : 'light'] : undefined)

// The same in every theme and look, in light and in dark
const shared: Record<Mode, Record<string, string>> = {
  light: {
    '--primary-foreground': '#ffffff',
    '--destructive-foreground': '#ffffff',
    '--mark-foreground': '#ffffff',
    '--note': '#fff6b8',
    '--note-foreground': '#5c5100',
    '--risk': '#d79a5b',
    '--risk-foreground': '#87562d',
    '--tooltip-warning': '#f0bd8c',
    '--scrollbar-thumb': black(0.25),
    '--scrollbar-thumb-hover': black(0.4),
    '--chart-1': '#08c18d',
    '--chart-2': '#ccac15',
    '--chart-3': '#0083e0',
    '--chart-4': '#e16c10',
    '--chart-5': '#c59bf3',
  },
  dark: {
    '--primary-foreground': '#1b1922',
    '--destructive-foreground': '#ffffff',
    '--mark-foreground': '#1f2124',
    '--note': '#3a3316',
    '--note-foreground': '#f0dd8a',
    '--risk': '#8a5f34',
    '--risk-foreground': '#f0bd8c',
    '--tooltip-warning': '#88450e',
    '--scrollbar-thumb': white(0.22),
    '--scrollbar-thumb-hover': white(0.36),
    '--chart-1': '#0bc18d',
    '--chart-2': '#f4ce23',
    '--chart-3': '#0083e0',
    '--chart-4': '#e16c10',
    '--chart-5': '#cba1fa',
  },
}

// The same in every theme, in each look
const ofLook: Record<Look, Record<Mode, Record<string, string>>> = {
  glass: {
    light: {
      '--destructive': '#be2a21',
      '--success': 'rgba(30, 142, 85, 0.13)',
      '--success-foreground': '#136339',
      '--success-mark': '#1e8e55',
      '--warning': 'rgba(204, 92, 12, 0.13)',
      '--warning-foreground': '#8f3f06',
      '--error': 'rgba(217, 69, 61, 0.13)',
      '--error-foreground': '#a02821',
      '--error-mark': '#d9453d',
      '--error-border': '#be2a21',
      '--weekend': '#a8322d',
      '--weekend-muted': '#794c4a',
      '--tooltip': tint('#2b2735', 82),
      '--tooltip-foreground': '#f6f4fa',
      '--overlay': tint('#181622', 26),
    },
    dark: {
      '--destructive': '#be2a21',
      '--success': 'rgba(42, 154, 98, 0.24)',
      '--success-foreground': '#8fe0b4',
      '--success-mark': '#46c17c',
      '--warning': 'rgba(217, 112, 31, 0.24)',
      '--warning-foreground': '#ffbf8f',
      '--error': 'rgba(224, 87, 79, 0.22)',
      '--error-foreground': '#ffb6b0',
      '--error-mark': '#ff8a81',
      '--error-border': '#ff8a81',
      '--weekend': '#ffa8a1',
      '--weekend-muted': '#dab0ac',
      '--tooltip': tint('#ebe8f2', 88),
      '--tooltip-foreground': '#211f27',
      '--overlay': tint('#000000', 50),
    },
  },
  lifted: {
    light: {
      '--destructive': '#b91c1c',
      '--success': '#e1f5e8',
      '--success-foreground': '#1d613b',
      '--success-mark': '#22a263',
      '--warning': '#fcefd9',
      '--warning-foreground': '#7d4c1c',
      '--error': '#fdeae8',
      '--error-foreground': '#9f2b27',
      '--error-mark': '#dc4a45',
      '--error-border': '#b91c1c',
      '--weekend': '#a8322d',
      '--weekend-muted': '#96625f',
      '--tooltip': '#27272a',
      '--tooltip-foreground': '#fafafa',
      '--overlay': black(0.5),
    },
    dark: {
      '--destructive': '#b91c1c',
      '--success': '#1b3626',
      '--success-foreground': '#9adfb1',
      '--success-mark': '#46c17c',
      '--warning': '#3f2d18',
      '--warning-foreground': '#efc48a',
      '--error': '#46242a',
      '--error-foreground': '#ffb3ae',
      '--error-mark': '#f0716a',
      '--error-border': '#f0716a',
      '--weekend': '#ff9f98',
      '--weekend-muted': '#b59290',
      '--tooltip': '#ececee',
      '--tooltip-foreground': '#18181b',
      '--overlay': black(0.6),
    },
  },
}

// The lines a pane has along its edge in glass (selection-look::REQ-009/AC-03)
const rim = (shade: string, dark: boolean) =>
  dark
    ? `0 0 0 0.5px ${black(0.5)}, inset 1px 1px 0 ${white(0.17)}, inset -1px -1px 0 ${white(0.07)}`
    : `0 0 0 0.5px ${tint(shade, 13)}, inset 1px 1px 0 ${white(0.95)}, inset -1px -1px 0 ${white(0.55)}`

/** Every general token but the look tokens, with its value in a theme, light or dark, in a look */
export function tokenValues(theme: Theme, mode: Mode, look: Look): Record<string, string> {
  const p = palettes[look][`${theme}-${mode}`]
  const dark = mode === 'dark'
  const isGlass = look === 'glass'
  const own = ownOf(theme, dark)
  const strong = mix(p.foreground, dark ? 19 : 17, p.card)
  return {
    '--background': p.background,
    '--foreground': p.foreground,
    '--card': p.card,
    '--card-foreground': p.foreground,
    '--popover': p.popover,
    '--popover-foreground': p.foreground,
    '--primary': p.primary,
    '--primary-strong': p['primary-strong'],
    '--muted': p.muted,
    '--muted-foreground': p['muted-foreground'],
    '--faint-foreground': p['faint-foreground'],
    '--accent': p.accent,
    '--accent-foreground': p['accent-foreground'],
    '--accent-strong': p['accent-strong'],
    '--border': mix(p.foreground, dark ? 11 : 10, p.card),
    '--border-strong': strong,
    '--border-dashed': dark ? tint('#ffffff', 24) : tint(isGlass ? p.shade : p.foreground, 26),
    '--input': strong,
    '--ring': p.primary,
    '--line': isGlass ? (dark ? white(0.11) : tint(p.shade, 13)) : tint(p.foreground, dark ? 10 : 9),
    '--mark': p.mark,
    '--neutral': p.neutral ?? mix(p.foreground, dark ? 9 : 7, p.card),
    '--neutral-foreground': p['neutral-foreground'] ?? p['muted-foreground'],
    '--shadow-pop': isGlass
      ? `${rim(p.shade, dark)}, ${dark ? `0 2px 6px ${black(0.35)}, 0 18px 44px ${black(0.5)}` : `0 2px 6px ${tint(p.shade, 8)}, 0 18px 44px ${tint(p.shade, 15)}`}`
      : liftedPane(dark),
    ...shared[mode],
    ...ofLook[look][mode],
    // selection-look::REQ-013/AC-07
    ...(isGlass && own ? { '--tooltip': tint(own.smoke, dark ? 88 : 82), '--overlay': tint('#000000', dark ? 50 : 26) } : {}),
  }
}

// selection-look::REQ-009/AC-04
const liftedPane = (dark: boolean) =>
  dark
    ? `inset 0 0 0 1px ${white(0.1)}, 0 14px 36px ${black(0.6)}`
    : `0 0 0 1px ${black(0.05)}, 0 2px 8px ${black(0.06)}, 0 -6px 12px ${black(0.03)}, 0 14px 28px ${black(0.08)}`

/**
 * The ground of a pane, from its top to its foot (selection-look::REQ-009/AC-03, selection-look::REQ-009/AC-04): a
 * popup's or a toast's, or a drawer's or a dialog's
 */
export function paneGround(kind: 'popup' | 'panel', theme: Theme, mode: Mode, look: Look): string {
  const { popover, card, tint: vivid } = palettes[look][`${theme}-${mode}`]
  if (look === 'lifted') return `linear-gradient(${popover}, ${popover})`
  const dark = mode === 'dark'
  const hue = ownOf(theme, dark)?.light ?? vivid
  const [top, foot] = {
    popup: dark ? [tint(mix(hue, 10, popover), 90), tint(mix(hue, 5, popover), 90)] : [tint(mix(hue, 3, popover), 90), tint(mix(hue, 9, popover), 88)],
    panel: dark ? [tint(mix(hue, 6, popover), 90), tint(mix(hue, 3, card), 90)] : [tint(mix(hue, 2, card), 92), tint(mix(hue, 7, card), 88)],
  }[kind]
  return `linear-gradient(${top}, ${foot})`
}

/** Every look token with its value in a theme, light or dark, in a look */
export function lookValues(theme: Theme, mode: Mode, look: Look): Record<string, string> {
  const p = palettes[look][`${theme}-${mode}`]
  const values = { ...p, destructive: ofLook[look][mode]['--destructive'], error: ofLook[look][mode]['--error'], errorBorder: ofLook[look][mode]['--error-border'] }
  return look === 'glass' ? glassValues(values, theme, mode === 'dark') : liftedValues(values, theme, mode === 'dark')
}

type Values = Palette & { destructive: string; error: string; errorBorder: string }

function glassValues(p: Values, theme: Theme, dark: boolean): Record<string, string> {
  // Clear glass and tinted glass, with their edges and the line of light inside their top edge
  // (selection-look::REQ-009/AC-02); the ground and border under the pointer (selection-look::REQ-002/AC-02,
  // selection-look::REQ-011)
  const own = ownOf(theme, dark)
  const wash = own?.wash ?? p.tint
  const light = own?.light ?? p.tint
  const clear = white(dark ? 0.065 : 0.55)
  const over = (colour: string, share: number, darkShare: number) => (dark ? tint(colour, darkShare) : mix(colour, share, clear))
  const edge = dark ? white(0.1) : tint(p.shade, 14)
  const shine = `inset 0 1px 0 ${white(dark ? 0.07 : 0.9)}`
  const chosenShare = theme === 'purple' ? 28 : 24
  const chosen = over(light, 16, chosenShare)
  const tinted = over(wash, 16, chosenShare)
  const tintEdge = tint(p.tint, dark ? 50 : 32)
  const filledEdge = own ? 'transparent' : tintEdge
  const tintedShine = `inset 0 1px 0 ${own ? 'transparent' : white(dark ? 0.13 : 0.7)}`
  const cast = (colour: string, share: number) => tint(own ? 'transparent' : colour, share)
  const hover = over(light, 10, 18)
  const hoverEdge = tint(p.tint, dark ? 55 : 45)
  const button = `${shine}, ${dark ? `0 1px 3px ${black(0.35)}` : `0 1px 2px ${tint(p.shade, 9)}`}`
  const danger = (share: number, darkShare: number) => (dark ? tint(p.destructive, darkShare) : mix(p.destructive, share, clear))
  const ghost = tint(wash, dark ? 17 : 9)
  const field = dark ? black(0.24) : clear
  const sunk = `inset 0 1px 2px ${dark ? black(0.3) : tint(p.shade, 8)}`
  const focus = `0 0 0 1px ${tint(p.mark, 22)}, 0 0 18px 2px ${tint(p.mark, own ? 20 : dark ? 40 : 30)}`
  const knob = `0 1px 4px ${dark ? black(0.5) : tint(p.shade, 24)}`
  const current = `${tintedShine}, 0 3px 10px -5px ${cast(p.mark, 50)}`
  return {
    '--shadow-card': none,
    '--control': clear,
    '--control-border': edge,
    '--control-hover': hover,
    '--control-hover-border': hoverEdge,
    '--control-active': tinted,
    '--shadow-control': button,
    // selection-look::REQ-008/AC-03, selection-look::REQ-008/AC-04
    '--tonal-primary': own?.main ?? over(p.tint, 24, 40),
    '--tonal-primary-border': own ? 'transparent' : tint(p.tint, dark ? 55 : 45),
    '--tonal-primary-hover': own?.mainHover ?? over(p.tint, 32, 50),
    '--tonal-primary-hover-border': own ? 'transparent' : tint(p.tint, dark ? 65 : 55),
    '--tonal-primary-foreground': own?.mainText ?? p.ink,
    '--shadow-tonal-primary': `0 4px 12px -3px ${cast(p.mark, dark ? 80 : 60)}`,
    '--shadow-tonal-primary-hover': `0 5px 14px -3px ${cast(p.mark, dark ? 91 : 78)}`,
    '--tonal-danger': own ? danger(0, 0) : danger(20, 30),
    '--tonal-danger-border': tint(p.destructive, dark ? 60 : 45),
    '--tonal-danger-hover': own ? danger(own.dangerHover, own.dangerHover) : danger(27, 38),
    '--tonal-danger-hover-border': tint(p.destructive, dark ? 72 : 55),
    '--tonal-danger-foreground': dark ? '#ffa49d' : '#991b1b',
    '--shadow-tonal-danger': `0 4px 12px -3px ${cast(p.destructive, dark ? 80 : 57)}`,
    '--shadow-tonal-danger-hover': `0 5px 14px -3px ${cast(p.destructive, dark ? 91 : 74)}`,
    '--ghost-hover': ghost,
    '--item-hover': tint(wash, dark ? 20 : 12),
    // selection-look::REQ-002
    '--choice': clear,
    '--choice-border': edge,
    '--choice-hover': hover,
    '--choice-hover-border': tintEdge,
    '--shadow-choice': shine,
    '--chosen': chosen,
    '--chosen-border': own?.chosenEdge ?? tintEdge,
    '--shadow-chosen': `${tintedShine}, 0 10px 24px -10px ${cast(p.mark, dark ? 80 : 60)}`,
    '--segment-chosen': chosen,
    '--segment-hover': ghost,
    '--tab-hover': ghost,
    // selection-look::REQ-005/AC-02
    '--trigger': clear,
    '--trigger-border': edge,
    '--trigger-hover': hover,
    '--trigger-hover-border': hoverEdge,
    '--trigger-open': hover,
    '--trigger-open-border': hoverEdge,
    '--shadow-trigger': button,
    '--shadow-trigger-open': shine,
    // selection-look::REQ-010
    '--field': field,
    '--field-border': edge,
    '--field-hover': dark ? mix(wash, 12, field) : mix(light, 6, white(0.75)),
    '--field-hover-border': hoverEdge,
    '--field-invalid-hover': dark ? mix(p.errorBorder, 9, black(0.2)) : mix(p.errorBorder, 5, white(0.75)),
    '--shadow-field': sunk,
    '--shadow-field-focus': focus,
    '--shadow-field-invalid': `0 0 0 1px ${tint(p.errorBorder, 22)}, 0 0 18px 2px ${tint(p.errorBorder, 24)}`,
    // selection-look::REQ-011
    '--mark-empty': white(dark ? 0.05 : 0.7),
    '--mark-empty-border': dark ? white(0.32) : tint(p.shade, 34),
    '--shadow-mark': `0 3px 8px -2px ${cast(p.mark, 60)}`,
    '--track': dark ? white(0.2) : tint(p.shade, 22),
    '--track-hover': dark ? white(0.28) : tint(p.shade, 31),
    '--shadow-track': `inset 0 1px 2px ${dark ? black(0.3) : tint(p.shade, 16)}`,
    '--knob': '#ffffff',
    '--knob-border': dark ? 'transparent' : tint(p.shade, 14),
    '--shadow-knob': knob,
    '--shadow-knob-hover': `${knob}, 0 0 0 5px ${tint(p.tint, dark ? 28 : 16)}`,
    '--chip': white(dark ? 0.13 : 0.8),
    '--shadow-chip': `0 0 0 0.5px ${dark ? white(0.2) : tint(p.shade, 24)}, ${shine}, 0 1px 2px ${dark ? black(0.35) : tint(p.shade, 8)}`,
    '--option-selected': over(wash, 16, 22),
    '--option-selected-border': filledEdge,
    '--option-selected-foreground': dark ? mix('#ffffff', 35, p['primary-strong']) : p['primary-strong'],
    '--option-selected-hover': over(wash, 22, 30),
    '--shadow-option-selected': current,
    // selection-look::REQ-006
    '--selected-day-border': tint(p.tint, dark ? 90 : 60),
    '--selected-day-foreground': dark ? '#ffffff' : p.ink,
    '--shadow-selected-day': `inset 0 1px 1px ${white(dark ? 0.45 : 0.85)}, inset 0 -3px 5px -2px ${white(dark ? 0.18 : 0.4)}, 0 2px 6px -1px ${tint(dark ? p.tint : p.mark, 60)}`,
    '--sidebar-current': tinted,
    '--sidebar-current-border': filledEdge,
    '--sidebar-current-foreground': p['primary-strong'],
    '--shadow-sidebar-current': current,
    '--badge': own?.badge ?? tint(p.tint, dark ? 26 : 15),
    '--badge-outline': tintEdge,
    '--notice': tint(p.errorBorder, dark ? 15 : 10),
    '--table-head': p.card,
    '--table-divider': 'transparent',
    '--row-hover': mix(wash, dark ? 12 : 7, p.card),
    '--sorted': mix(wash, dark ? 14 : 9, p.card),
    // selection-look::REQ-009/AC-06
    '--shadow-tooltip': dark
      ? `inset 0 1px 0 ${white(0.7)}, 0 10px 26px ${black(0.5)}`
      : `inset 0 0 0 0.5px ${white(0.16)}, inset 0 1px 0 ${white(0.16)}, 0 10px 26px ${tint(p.shade, 15)}`,
    // selection-look::REQ-007
    '--shadow-focus': focus,
  }
}

function liftedValues(p: Values, theme: Theme, dark: boolean): Record<string, string> {
  const own = ownOf(theme, dark)
  const washed = own?.wash ?? p.mark
  const clear = 'transparent'
  const { flat = '', raised = '', standing = '' } = p
  // selection-look::REQ-001
  const recess = dark ? black(0.28) : tint(p.foreground, 6)
  const recessHover = dark ? black(0.14) : tint(p.foreground, 3)
  const risen = dark
    ? `0 0 0 1px ${white(0.07)}, 0 1px 2px ${black(0.5)}, 0 8px 18px -6px ${black(0.7)}`
    : `0 0 0 1px ${tint(p.foreground, 7)}, 0 1px 2px ${black(0.06)}, 0 6px 16px -6px ${black(0.18)}`
  // selection-look::REQ-008/AC-01, selection-look::REQ-008/AC-02
  const tonal = (name: string, tone: string, label: string) => ({
    [`--tonal-${name}`]: mix(tone, dark ? 20 : 14, p.card),
    [`--tonal-${name}-border`]: mix(tone, 45, p.card),
    [`--tonal-${name}-hover`]: mix(tone, dark ? 30 : 22, p.card),
    [`--tonal-${name}-hover-border`]: mix(tone, 55, p.card),
    [`--tonal-${name}-foreground`]: label,
    [`--shadow-tonal-${name}`]: dark
      ? `0 1px 2px ${black(0.5)}, 0 5px 12px -5px ${black(0.7)}`
      : `0 1px 2px ${black(0.06)}, 0 4px 10px -4px ${black(0.18)}`,
    [`--shadow-tonal-${name}-hover`]: dark
      ? `0 2px 4px ${black(0.55)}, 0 8px 18px -6px ${black(0.8)}`
      : `0 2px 4px ${black(0.08)}, 0 7px 16px -5px ${black(0.24)}`,
  })
  const wash = tint(washed, dark ? 18 : 12)
  const fieldHover = dark ? mix('#ffffff', 3, p.card) : mix(p.foreground, 2, p.card)
  const knob = `0 1px 2px ${black(dark ? 0.4 : 0.12)}`
  return {
    '--shadow-card': dark
      ? `0 0 0 1px ${white(0.07)}, 0 1px 2px ${black(0.25)}, 0 4px 10px -5px ${black(0.35)}`
      : `0 0 0 1px ${black(0.04)}, 0 1px 2px ${black(0.04)}, 0 4px 10px -5px ${black(0.07)}`,
    '--control': flat,
    '--control-border': clear,
    '--control-hover': mix(washed, dark ? 18 : 15, p.card),
    '--control-hover-border': mix(p.mark, 45, p.card),
    '--control-active': mix(washed, dark ? 26 : 22, p.card),
    '--shadow-control': none,
    ...tonal('primary', p.mark, p['primary-strong']),
    ...tonal('danger', p.destructive, dark ? '#fca5a5' : '#991b1b'),
    // selection-look::REQ-013/AC-04, selection-look::REQ-013/AC-05
    ...(own
      ? {
          '--tonal-primary': own.main,
          '--tonal-primary-border': clear,
          '--tonal-primary-hover': own.mainHover,
          '--tonal-primary-hover-border': clear,
          '--tonal-primary-foreground': own.mainText,
          '--tonal-danger': mix(p.destructive, 0, p.card),
          '--tonal-danger-hover': mix(p.destructive, own.dangerHover, p.card),
        }
      : {}),
    '--ghost-hover': wash,
    '--item-hover': wash,
    '--choice': recess,
    '--choice-border': clear,
    '--choice-hover': recessHover,
    '--choice-hover-border': clear,
    '--shadow-choice': none,
    '--chosen': standing,
    '--chosen-border': clear,
    '--shadow-chosen': risen,
    // selection-look::REQ-004
    '--segment-chosen': raised,
    '--segment-hover': white(dark ? 0.045 : 0.5),
    '--tab-hover': clear,
    // selection-look::REQ-005/AC-01
    '--trigger': recess,
    '--trigger-border': clear,
    '--trigger-hover': recessHover,
    '--trigger-hover-border': clear,
    '--trigger-open': raised,
    '--trigger-open-border': clear,
    '--shadow-trigger': none,
    '--shadow-trigger-open': risen,
    // selection-look::REQ-010
    '--field': p.card,
    '--field-border': clear,
    '--field-hover': fieldHover,
    '--field-hover-border': clear,
    '--field-invalid-hover': fieldHover,
    '--shadow-field': dark
      ? `0 0 0 1px ${white(0.1)}, 0 1px 2px ${black(0.4)}`
      : `0 0 0 1px ${black(0.04)}, 0 1px 2px ${black(0.04)}`,
    '--shadow-field-focus': `0 0 0 1px ${p.primary}`,
    '--shadow-field-invalid': `0 0 0 1px ${p.errorBorder}`,
    // selection-look::REQ-011
    '--mark-empty': dark ? clear : p.card,
    '--mark-empty-border': dark ? white(0.3) : tint(p.foreground, 24),
    '--shadow-mark': none,
    '--track': dark ? white(0.2) : tint(p.foreground, 15),
    '--track-hover': dark ? white(0.28) : tint(p.foreground, 24),
    '--shadow-track': none,
    '--knob': '#ffffff',
    '--knob-border': p.mark,
    '--shadow-knob': knob,
    '--shadow-knob-hover': `${knob}, 0 0 0 5px ${tint(p.mark, dark ? 26 : 16)}`,
    '--chip': dark ? white(0.13) : tint(p.foreground, 8),
    '--shadow-chip': none,
    '--option-selected': clear,
    '--option-selected-border': clear,
    '--option-selected-foreground': p['primary-strong'],
    '--option-selected-hover': wash,
    '--shadow-option-selected': none,
    // selection-look::REQ-006
    '--selected-day-border': tint(p.tint, dark ? 90 : 60),
    '--selected-day-foreground': dark ? '#ffffff' : p.ink,
    '--shadow-selected-day': `0 2px 6px -1px ${tint(dark ? p.tint : p.mark, 60)}`,
    '--sidebar-current': mix(washed, dark ? 28 : 24, p.background),
    '--sidebar-current-border': clear,
    '--sidebar-current-foreground': p.foreground,
    '--shadow-sidebar-current': none,
    '--badge': own?.badge ?? mix(p.mark, dark ? 16 : 15, p.card),
    '--badge-outline': p.mark,
    '--notice': p.error,
    '--table-head': mix(p.foreground, 3.5, p.card),
    '--table-divider': dark ? white(0.1) : tint(p.foreground, 10),
    '--row-hover': mix(washed, dark ? 12 : 7, p.card),
    '--sorted': mix(washed, 12, p.card),
    '--shadow-tooltip': liftedPane(dark),
    '--shadow-focus': none,
  }
}
