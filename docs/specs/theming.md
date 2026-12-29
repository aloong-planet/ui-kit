# Theming

> Related: [package](package.md), [components](components.md)

## Problem Statement

Every app that uses the kit needs the same choices — four themes, each in light and dark, and two looks — and needs
light/dark either to follow the system appearance or to be locked by the user. Without the kit, each app re-implements
the token values, the switching rules and the handling of the first frame on its own.

## Solution

The kit defines the colour tokens for four themes × light/dark under shadcn/ui's token names, so the
components taken from shadcn/ui read them unchanged. The theme, the effective light/dark and the look in force are
written onto the document root — inside React by a ThemeProvider, and before React starts by a synchronous
apply function. The app decides which theme, mode and look are in force, and stores that choice itself. An app
that needs colours of its own defines them on the same contract, in the app. The kit's text stays readable on the
grounds it is drawn on, to the contrast for text that theming::QR-001 sets.

## Terms

- **Theme**: one of four palettes — <!-- members: Theme -->`purple` (the default), `blue` (mist blue), `amber` (amber brown)
  and `green` (bright green on white and grey).
  _Avoid_: colour scheme (in CSS, `prefers-color-scheme` means light/dark).
- **Mode**: the light/dark preference — <!-- members: Mode -->`system`, `light` or `dark`. `system` is a policy, not a snapshot:
  while it is selected, light/dark follows the system appearance.
- **Effective light/dark**: `light` or `dark`, derived from the mode and the current system appearance. It is
  never stored.
- **Look**: what the page, the panes and the controls are made of, and how a chosen item, an item under the pointer and
  keyboard focus are drawn — <!-- members: Look -->`glass` (the default) or `lifted` ([looks](selection-look.md)).
- **Token**: a CSS custom property a component reads a colour or a size from. Components read only tokens.
- **General tokens**: the tokens every consumer gets from `@aloong-planet/ui/theme.css`.
- **App token**: a token an app defines for its own elements on the root contract (theming::REQ-009). The kit
  defines none.

## Functional Requirements

### theming::REQ-001 Four themes (direct acceptance)

The kit provides the themes <!-- members: Theme -->`purple`, `blue`, `amber` and `green`, each with a light and a dark set of values
for the general tokens; `purple` is the default.

### theming::REQ-002 Mode

- theming::REQ-002/AC-01: With mode `system`, the effective light/dark follows the system appearance,
  including a change of the system appearance while the page is open, without a reload.
- theming::REQ-002/AC-02: With mode `light` or `dark`, the effective light/dark is that value whatever the
  system appearance, and a later change of the system appearance has no effect.
- theming::REQ-002/AC-03: Selecting `system` again after `light` or `dark` resumes following the system
  appearance from that moment.

### theming::REQ-003 Document root contract

The theme, the effective light/dark and the look are written on the document's root element: the attribute
`data-theme` holds the theme, the class `dark` is present exactly when the effective light/dark is dark, and the
attribute `data-look` holds the look. The general tokens are defined for the root element as purple light in the
`glass` look, and overridden per `data-theme` value, under `dark` and under `data-look` `lifted`.

- theming::REQ-003/AC-01: A root element without `data-theme` gets the purple values.
- theming::REQ-003/AC-02: With `dark` on the root element, every general token takes the dark value of the
  theme in force.
- theming::REQ-003/AC-03: A change of the theme, the effective light/dark or the look by the ThemeProvider or the apply
  function redraws everything on the page at once: no CSS transition runs for it, the kit's or the app's own.
- theming::REQ-003/AC-04: A root element without `data-look` gets the `glass` values.

### theming::REQ-004 General tokens

The general tokens use shadcn/ui's token names for every token the kit reads. A colour shadcn/ui has no
token for is added the shadcn/ui way, as a `--<name>` / `--<name>-foreground` pair, or as a step of an existing token
named after it, such as `--primary-strong` or `--error-mark`. The look tokens, the rows from `--shadow-card` on, have no
shadcn/ui counterpart: each is named for what it draws, takes its value from the colours of the theme in force, and has
a value for each look in light and in dark ([looks](selection-look.md)).

| Kit token | What it colours |
|---|---|
| `--background` | The page's ground |
| `--foreground` | Body text |
| `--card` | Cards, tables and a field that has the focus |
| `--card-foreground` | Text on cards |
| `--popover` | Floating surfaces: select popups, combobox popups, date picker popups, toasts, drawers, dialogs |
| `--popover-foreground` | Text on floating surfaces |
| `--primary` | The brand colour, in text and thin lines: the outline of a chart's current bar, the icon of a table filter that is set |
| `--primary-foreground` | Text and icons on a `--primary` fill |
| `--primary-strong` | The deeper brand text: the label of a chosen item, a card's title, the date picker's current day, the current page of a pagination, a ghost button's label under the pointer, the mark of a sorted column, the text of a table cell's action |
| `--muted` | Quiet grounds |
| `--muted-foreground` | Secondary text: placeholders, the labels above fields, table headers, group headings, the text of what is not chosen |
| `--faint-foreground` | Small marks beside a text, never text: chevrons, the search icon, the breadcrumb's separators, the carets of a sortable column, the separator between a one-time code field's groups |
| `--accent` | An opaque wash of the brand colour, in `green` a grey: a table cell's action under the pointer |
| `--accent-foreground` | Text on the `--accent` wash and on the `primary`, `primary-outline` and `count` badges |
| `--accent-strong` | The same wash, one step deeper |
| `--destructive` | The danger colour |
| `--destructive-foreground` | Text on a `--destructive` fill |
| `--border` | An opaque line: the rule beside a table's pinned column |
| `--border-strong` | An opaque line one step stronger: the border of a `neutral` badge, the line under a link |
| `--border-dashed` | The dashed border of a `dashed` badge and a dashed card |
| `--input` | The border shadcn/ui's own form controls take; the kit's fields take `--field-border` |
| `--ring` | The keyboard focus outline and a focused field's border |
| `--line` | Thin rules: between a table's rows, between groups of options, a chart's grid |
| `--mark` / `--mark-foreground` | A solid mark and what stands on it: a ticked checkbox, a chosen radio button's ring and dot, the track of an on switch, a slider's filled track |
| `--neutral` / `--neutral-foreground` | The muted badge |
| `--success` / `--success-foreground` / `--success-mark` | Success badges; `--success-mark` the icon of a success toast |
| `--warning` / `--warning-foreground` | Warning badges |
| `--error` / `--error-foreground` | An error's ground and its text; `--error-foreground` the message under a field or a group |
| `--error-mark` / `--error-border` | The icon of an error toast and of an [in-page alert](inline-alert.md); the border of an invalid field and of an invalid group's empty checkboxes and radio buttons |
| `--weekend` / `--weekend-muted` | The date picker's Saturdays and Sundays and their weekday names; `--weekend-muted` its Saturdays and Sundays of the months before and after; the same in every theme |
| `--note` / `--note-foreground` | Note badges |
| `--risk` / `--risk-foreground` | The dashed border and the text of a risk badge |
| `--tooltip` / `--tooltip-foreground` | Tooltips, an inverse surface: dark with light text in light, light with dark text in dark, the same in every theme but `green` (selection-look::REQ-013/AC-07) |
| `--tooltip-warning` | A warning line inside a tooltip, readable on its ground in light and in dark |
| `--overlay` | The scrim behind drawers and dialogs, the same in every theme but `green` (selection-look::REQ-013/AC-07) |
| `--shadow-pop` | The shadow and the edge of every floating surface |
| `--scrollbar-thumb` / `--scrollbar-thumb-hover` | The scrollbar thumb at rest and under the pointer, the same in every theme |
| `--chart-1` / `--chart-2` / `--chart-3` / `--chart-4` / `--chart-5` | The colours an app gives a chart's series ([charts](charts.md)), the same in every theme, some a little deeper in light than in dark |
| `--shadow-card` | The edge and shadow of a card and a table |
| `--control` / `--control-border` / `--control-hover` / `--control-hover-border` / `--control-active` / `--shadow-control` | A regular button's ground and border at rest and under the pointer, its ground while pressed, and its shadow |
| `--tonal-primary` / `--tonal-primary-border` / `--tonal-primary-hover` / `--tonal-primary-hover-border` / `--tonal-primary-foreground` | The primary button's ground and border at rest and under the pointer, and its label |
| `--shadow-tonal-primary` / `--shadow-tonal-primary-hover` | The primary button's shadow at rest and under the pointer |
| `--tonal-danger` / `--tonal-danger-border` / `--tonal-danger-hover` / `--tonal-danger-hover-border` / `--tonal-danger-foreground` | The danger button's ground and border at rest and under the pointer, and its label |
| `--shadow-tonal-danger` / `--shadow-tonal-danger-hover` | The danger button's shadow at rest and under the pointer |
| `--ghost-hover` / `--item-hover` | The wash under the pointer on what has no ground of its own: a ghost button, a collapsible's button, a page number, a link of the sidebar; an option of a list and a day of the date picker |
| `--choice` / `--choice-border` / `--choice-hover` / `--choice-hover-border` / `--shadow-choice` | A choice's ground and border at rest and under the pointer, and its shadow |
| `--chosen` / `--chosen-border` / `--shadow-chosen` | A chosen choice's ground, border and shadow |
| `--segment-chosen` / `--segment-hover` / `--tab-hover` | The ground of a segment or a page tab that is chosen; a segment's and a page tab's ground under the pointer |
| `--trigger` / `--trigger-border` / `--trigger-hover` / `--trigger-hover-border` / `--shadow-trigger` | A trigger's ground and border at rest and under the pointer, and its shadow |
| `--trigger-open` / `--trigger-open-border` / `--shadow-trigger-open` | A trigger's ground, border and shadow while its popup is open |
| `--field` / `--field-border` / `--field-hover` / `--field-hover-border` / `--field-invalid-hover` | A field's ground and border at rest and under the pointer, and an invalid field's ground under the pointer |
| `--shadow-field` / `--shadow-field-focus` / `--shadow-field-invalid` | A field's shadow at rest, with the focus, and with the focus while invalid |
| `--mark-empty` / `--mark-empty-border` / `--shadow-mark` | The ground and border of an empty checkbox and radio button, and the shadow of a ticked checkbox, a chosen radio button and an on switch |
| `--track` / `--track-hover` / `--shadow-track` | The track of an off switch, at rest and under the pointer, and of a slider; the two depths of a skeleton block |
| `--knob` / `--knob-border` / `--shadow-knob` / `--shadow-knob-hover` | A switch's knob and a slider's thumb: ground, border, and shadow at rest and under the pointer |
| `--chip` / `--shadow-chip` | A combobox's chip |
| `--option-selected` / `--option-selected-border` / `--option-selected-foreground` / `--option-selected-hover` / `--shadow-option-selected` | The selected option of a list: ground, border, label, ground under the pointer, shadow |
| `--selected-day-border` / `--selected-day-foreground` / `--shadow-selected-day` | The date picker's selected day: border, number, shadow |
| `--sidebar-current` / `--sidebar-current-border` / `--sidebar-current-foreground` / `--shadow-sidebar-current` | The sidebar's current page: ground, border, label, shadow |
| `--badge` / `--badge-outline` | The ground of the `primary` and `count` badges, and the border of a `primary-outline` badge |
| `--notice` | The ground of an entry of an in-page alert |
| `--table-head` / `--table-divider` / `--row-hover` / `--sorted` | A table's header row, the short line between two headers, a row under the pointer, the header of the sorted column |
| `--shadow-tooltip` | A tooltip's shadow and edge |
| `--shadow-focus` | The glow around keyboard focus: none in `lifted` |

`@aloong-planet/ui/theme.css` also maps each general token into Tailwind's theme, so that a consumer can use
it in utility classes (`bg-primary`, `text-muted-foreground`, `border-border-strong`), and colours the page
itself with `--background` and `--foreground`.

- theming::REQ-004/AC-01: Every row of the table is defined for every theme and for light and dark, and a look
  token's row for each look as well.
- theming::REQ-004/AC-02: In a consumer, the utility classes of every general token (background, text and
  border colour) compile and render that token.
- theming::REQ-004/AC-03: In a consumer, the page's body has `--background` as its background colour and
  `--foreground` as its text colour, in every theme and light/dark.

### theming::REQ-006 ThemeProvider

The ThemeProvider takes the theme and the mode as required props, and the look as the optional prop `look`
(`glass` when not given), and writes them on the root element by theming::REQ-003, under theming::CON-001.

- theming::REQ-006/AC-01: On mount, the root element reflects the props.
- theming::REQ-006/AC-02: When a prop changes, the root element reflects the new value.
- theming::REQ-006/AC-03: While the mode is `system`, a change of the system appearance updates `dark` on
  the root element; once the mode is `light` or `dark`, or the ThemeProvider unmounts, it no longer reacts
  to the system appearance.
- theming::REQ-006/AC-04: Given an unknown theme, mode or look, the ThemeProvider leaves the root element as it
  would for `purple` / `system` / `glass`.

### theming::REQ-007 Synchronous apply function

`@aloong-planet/ui/apply-theme` exports a function that takes a theme, a mode and, optionally, a look (`glass`
when not given) and writes them on the root element by theming::REQ-003, synchronously, resolving `system` against
the system appearance at the moment of the call. Called before the document has a root element, as an Electron
preload script is, it writes them as soon as the root element is created, before the page runs any script of its
own. The ThemeProvider writes the root element through the same function. It loads no React
([package](package.md) `package::REQ-001/AC-02`).

- theming::REQ-007/AC-01: Called before the first render — from an Electron preload script, or from a
  script in a page's `<head>` — it makes the first painted frame show the final theme, light/dark and look.
- theming::REQ-007/AC-02: For the same theme, mode and look, the function and the ThemeProvider leave the root
  element in the same state.
- theming::REQ-007/AC-03: Given an unknown theme, mode or look, the apply function leaves the root element as it
  would for `purple` / `system` / `glass`, and does not throw.

### theming::REQ-008 Type and radius scale

`@aloong-planet/ui/theme.css` sets the one type and radius scale the components are drawn with:

| Step | Value |
|---|---|
| `font-sans` | `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif` |
| `font-mono` | `ui-monospace, Menlo, monospace` |
| `text-xs` | 11px |
| `text-sm` | 12.5px |
| `text-base` | 13px, the body text |
| `text-md` | 14px |
| `text-lg` | 15px |
| `rounded-xs` | 5px |
| `rounded-sm` | 9px |
| `rounded-md` | 11px |
| `rounded-lg` | 12px |
| `rounded-xl` | 14px |
| `rounded-2xl` | 16px |
| `rounded-3xl` | 18px |

The type steps have a line height of 1.5, and every step is the same in both looks. `--radius`, which shadcn/ui's own
components read, is 12px. The page's body text is in the sans-serif stack at 13px.

Each step but `text-md`, which Tailwind does not have, takes the name of Tailwind's utility of that size, so a consumer
that imports the stylesheet gets these values for its own `text-xs` … `text-lg`, `rounded-xs` … `rounded-3xl`,
`font-sans` and `font-mono` as well. Tailwind's other steps (`text-xl` and up; `rounded`, `rounded-4xl`) keep Tailwind's
values and are not part of the scale.

- theming::REQ-008/AC-01: Kit components set their font family, font sizes and radii only from this scale.
- theming::REQ-008/AC-02: The scale's sans-serif and monospace stacks and its body text size are the ones
  this requirement lists.
- theming::REQ-008/AC-03: In a consumer, each step's utility renders the value the table lists for it.

### theming::REQ-009 App tokens

An app defines a token for its own elements on the same contract as the general tokens: a value for the root
element, a value per `data-theme` value where it changes with the theme, and a value under `dark` where it
changes with light/dark. It may map the token into Tailwind's theme the way `@aloong-planet/ui/theme.css`
does. The kit defines no app token.

- theming::REQ-009/AC-01: An app token declared this way changes with the theme and with light/dark exactly
  as the general tokens do, whether the root element was written by the ThemeProvider or by the apply
  function.

### theming::REQ-010 Scrollbars

`@aloong-planet/ui/theme.css` draws the scrollbar of every scrolling area on a page that imports it,
vertical and horizontal, in place of the platform's.

- theming::REQ-010/AC-01: The scrollbar is 6px wide (6px tall for a horizontal one), and its thumb has
  rounded ends (a 3px radius).
- theming::REQ-010/AC-02: There is no track: beside the thumb, and in the corner where a vertical and a
  horizontal scrollbar meet, the surface beneath shows through.
- theming::REQ-010/AC-03: The thumb shows whenever the area's content overflows, also while nothing
  scrolls; an area whose content fits shows no scrollbar.
- theming::REQ-010/AC-04: The thumb, `--scrollbar-thumb`, is a neutral grey that follows the effective
  light/dark and not the theme: in light, black at 25% opacity; in dark, white at 22%.
- theming::REQ-010/AC-05: Under the pointer the thumb darkens to `--scrollbar-thumb-hover`: in light, black at
  40%; in dark, white at 36%.
- theming::REQ-010/AC-06: The stylesheet sets neither the standard `scrollbar-width` nor `scrollbar-color` on
  any element that Chromium-based browsers style, since either makes them drop the drawn scrollbar.
- theming::REQ-010/AC-07: A browser without WebKit's scrollbar pseudo-elements (Firefox) draws its own thin
  scrollbar in the `--scrollbar-thumb` colour, at the width it chooses and with no hover shade.

## Quality Requirements

### theming::QR-001 Text contrast

Applies to: every text the kit's components draw, and every text token on the grounds listed below, in every theme,
in light and dark, and in each look. The bar is WCAG 2.x level AA for text (SC 1.4.3): a contrast ratio of at least
4.5:1, or 3:1 for large-scale text as WCAG defines it. A translucent ground counts as composited over the surface it
stands on: the page with its light, a card, or a floating surface. Over a gradient, the bar holds at the end that gives
the text less contrast.

- theming::QR-001/AC-01: Each text a component draws meets the bar against the ground behind it, placeholders
  included, in each state the component draws it in: at rest, under the pointer, chosen or selected, open, and with
  keyboard focus. Text of a disabled control (components::REQ-001/AC-02) is exempt.
- theming::QR-001/AC-02: Each `-foreground` token meets the bar on its own ground: `--foreground` on `--background`,
  and `--<name>-foreground` on `--<name>` for `card`, `popover`, `primary`, `accent`, `destructive`, `success`,
  `warning`, `error`, `note` and `tooltip`; `--tooltip-warning` meets it on `--tooltip`.
- theming::QR-001/AC-03: `--muted-foreground`, and `--primary` and `--primary-strong` as text, meet the bar on
  `--background`, `--card`, `--popover`, `--muted` and `--accent`.
- theming::QR-001/AC-04: In purple light, text in `--primary` is exempt from theming::QR-001/AC-01 and
  theming::QR-001/AC-03 on `--background`, `--muted` and `--accent` in the `lifted` look; on every other ground it is
  held to them.

## Constraints

### theming::CON-001 The kit stores nothing (direct acceptance)

Applies to: the ThemeProvider and the apply function. Neither reads nor writes any storage — browser
storage, cookies, files or settings. The app reads the preference, stores it, and passes it in.

### theming::CON-002 One ThemeProvider per document (direct acceptance)

Applies to: every consumer. A document has at most one ThemeProvider, since every ThemeProvider writes the
same root element.

## Failure modes and boundaries

- **An invalid theme, mode or look** (for example a value read from damaged storage): see
  theming::REQ-006/AC-04 and theming::REQ-007/AC-03; there is no error, and the page renders normally.
- **The app renders before applying the theme**: the first frame shows the root defaults (theming::REQ-003/AC-01,
  AC-04, with light/dark from whatever the root carries), and the page changes once the ThemeProvider mounts. The kit
  cannot prevent this; calling the apply function before the first render does (theming::REQ-007/AC-01).
- **Several windows**: each window's document has its own root element. When the preference changes in
  one window, the app passes the new value to the ThemeProvider of every other window; the kit does not
  synchronise windows.
- **An Electron app locks light/dark through `nativeTheme.themeSource`**: the system appearance the renderer
  sees follows that setting, so with mode `system` the kit follows the app's lock rather than the operating
  system's.
- **macOS's overlay scrollbars and its "Show scroll bars" setting**: neither changes the scrollbar the kit
  draws (theming::REQ-010/AC-03), with a mouse or a trackpad alike.
- **An element that sets the standard `scrollbar-width` or `scrollbar-color`** (an app's own CSS; for the kit's, see
  theming::REQ-010/AC-06): Chromium-based browsers then ignore the kit's scrollbar rules for that element and draw the
  platform's scrollbar.
- **A browser without WebKit's scrollbar pseudo-elements** (Firefox): see theming::REQ-010/AC-07.
- **A translucent ground over something the kit did not draw** (a choice an app sets on an image or on a colour of its
  own): theming::QR-001 does not hold there; the text's contrast is the app's to check.

## Implementation Decisions

Each decision carries its reason and the alternative it rejected (this repository keeps decisions in its
specs; see `AGENTS.md`).

- **Light/dark is a class on the root element.** A web page cannot override `prefers-color-scheme`, so
  locking light or dark in a browser needs a class; it is also the dark variant shadcn/ui's components
  are written against. Rejected: media queries alone, which can lock light or dark only inside Electron,
  through `nativeTheme`.
- **shadcn/ui's token names.** Components taken from shadcn/ui read them unchanged. Rejected: names of the
  kit's own, which would mean rewriting every shadcn/ui component's references.
- **The app stores the preference.** Each app already has its own settings store (an Electron app typically
  keeps its settings in a file owned by its main process), and keys owned by an app cannot collide with
  another app's or window's. Rejected: the kit storing it in browser storage, or the kit doing both.
- **One synchronous apply function behind both the ThemeProvider and the pre-render scripts.** The rules
  for the root element then exist once, so a change to them cannot miss an app's first-frame script.
  Rejected: each app writing its own first-frame script. An inline `<head>` script is not the route for an
  Electron app whose content security policy allows only `script-src 'self'`; such an app passes the
  preference from its main process and applies it in its preload script.
- **The look is set on the root element only, and the ThemeProvider's `look` is optional** (theming::REQ-003,
  theming::REQ-006). A look belongs to the app, as its theme does, and Base UI renders the kit's popups, tooltips and
  toasts at the end of the page, outside any part of the page that a look could be set on. The prop is optional so
  that an app that passes only a theme and a mode keeps compiling and gets the default look. Rejected: a look set on
  part of a page, as Radix Themes nests its `Theme`, which would have to be carried into every popup; a look chosen
  when the kit is installed, as shadcn/ui's style is, which an app could not switch and Storybook could not show side
  by side; and the names `style`, which every React element already takes as a prop, and `variant`, which the kit
  gives a component's forms for different purposes ([components](components.md)).
- **A look is a set of token values, and of the materials they cannot name** (theming::REQ-004). The components read the
  look tokens and do not branch on the look, as they do not branch on the theme or light/dark; Radix Themes switches its
  panel colour the same way, by a token under a data attribute. What is not one colour or one shadow — the light over a
  control, the ground of a floating surface, the side of the page — is a class of the stylesheet, which a component
  names without knowing the look. `pnpm check:tokens` takes the look tokens from the same table, and checks that each is
  declared for the root, under `dark`, and under `data-look` `lifted` in light and in dark. Rejected: each component
  carrying a class for each look, which every new component would have to repeat.
- **In `green` a success is told from the theme by its ground** (theming::REQ-001). `--success` and its pair are green
  in every theme, and near the green of this one. Since the theme keeps its colour out of the grounds
  (selection-look::REQ-013, [looks](selection-look.md)), a `primary` badge and a selected item stand on grey, and a pale
  green ground is a success. Rejected: success colours of another hue in this theme, with which a state's colour would
  change with the theme.
- **An app's own colours live in the app** (theming::REQ-009). The kit is shared by every app, and an app's
  domain colours — the badges of its own categories, the colours of its own data — mean nothing to the
  others. Rejected: a stylesheet in the kit holding one app's colours.
- **The scale's steps take the names of Tailwind's utilities** (theming::REQ-008). shadcn/ui's components and `cn`,
  the class merger they import, know these names, so the components keep their class names, and `cn` merges a
  caller's size class with theirs without being configured; an app that uses the kit gets the same scale for its own
  elements. Rejected: steps under names of the kit's own beside Tailwind's, which `cn` must be told about, since it
  drops an unknown size class that sits beside a text colour class.
- **The tooltip is an inverse surface** (theming::REQ-004): dark in light and light in dark, so it stands out from the
  page in both; shadcn/ui's tooltip is drawn the same way, with its foreground as ground and its background as text.
  Rejected: a tooltip dark in light and in dark, which in dark lies within a few levels of the page's ground and is set
  apart only by its shadow.
- **The kit draws the scrollbars** (theming::REQ-010). The owner's choice: every page that uses the kit gets
  the same slim scrollbar instead of the platform's, whose width, track and visibility vary by platform and
  by system setting. Rejected: leaving scrollbars to each app.
- **`pnpm check:tokens` takes the general tokens from the table of theming::REQ-004.** A row added to the table is
  then required in the two root blocks of the theme stylesheet and in its Tailwind mapping, and held to the same set in
  a theme's light and dark blocks, with nothing in the check to update; and a pull request that changes only this spec
  runs the kit's checks. The check reads the Kit token column of that one table, each cell one or more `` `--name` ``
  joined by ` / `, the rows starting with `|` and the table ending with a blank line; a table written any other way
  stops it, naming the line. Rejected: a list of the tokens kept in the check beside the table, which a row added to
  the table alone passed.
- **The text tokens carry theming::QR-001; a token that is only a ground does not move for it.** A text colour that
  falls under theming::QR-001's bar on a ground it is drawn on moves, in its theme, light/dark and look, along its
  own hue toward the theme's text (or, in dark, toward white) until it clears the bar on every such ground.
  `--muted-foreground` has one value per theme, light/dark and look, and on a floating surface in `glass` a step deeper
  one (selection-look::REQ-009/AC-03, [looks](selection-look.md)). In `glass` text in `--primary` clears the bar, and
  what is filled takes `--mark`, the lighter purple the theme is drawn in. In `lifted` purple light both take that
  purple, and text in it is the exemption (theming::QR-001/AC-04). Rejected: lightening the grounds, which weakens the
  hover wash and the chosen grounds every component draws state with; and one purple in `glass` deep enough to clear the
  bar as text, which draws every mark heavier than the theme's purple.

## Out of Scope

- **Themes beyond the four, and high-contrast variants.**
- **Non-text contrast (WCAG 2.x SC 1.4.11)** of control borders, icons and state indicators: the kit's control
  borders do not meet it, and meeting it takes visibly darker borders on every control, a look change of its own.
- **The contrast of an app's own colours**, its app tokens (theming::REQ-009) and text it draws on the kit's grounds
  in colours of its own: the app's to check.
- **shadcn/ui's sidebar tokens** (`--sidebar`, `--sidebar-primary`, `--sidebar-accent`, `--sidebar-ring` and their
  pairs): the [Sidebar](sidebar.md) reads the general tokens and the `--sidebar-current` rows of theming::REQ-004.
- **Colours for content the kit does not render**, such as headings of rendered markdown.
- **A thumb that shows only while scrolling**, as macOS's overlay scrollbars do: a drawn scrollbar cannot
  hide on its own, and showing it on scroll would take a script on every scrolling area.
- **Native form controls in dark** (the platform's own pickers and inputs): the kit declares no
  `color-scheme`.
