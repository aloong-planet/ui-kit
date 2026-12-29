# Looks

> Related: [theming](theming.md), [components](components.md), [date picker](date-picker.md), [toggle](toggle.md),
> [text field](text-field.md)

## Problem Statement

A page looks like one thing only when everything on it is made of the same material: its ground, the surfaces that
float over it, the fields and the buttons. The items a person picks or turns on, and the triggers that open a list or a
month, have to show at a glance which one is chosen, and keyboard focus has to show wherever it is, in one way across
every component. A frame drawn around a chosen item, or outside a focused one, reads as heavy. Apps differ in the mood
they want: one a light glass tinted with the theme's colour, another plain sheets that stand off a grey ground. On a
page tinted with the theme's colour a main or danger action filled solid with its own outweighs everything around it.

## Solution

The kit draws the page and its components in one of two looks, which the app chooses for the whole page
([theming](theming.md) `theming::REQ-003`): <!-- members: Look -->`glass`, where controls are clear glass, a chosen item takes a tint of the
theme's colour, and what floats is frosted, and `lifted`, where cards and floating surfaces are opaque sheets on a grey
ground, a choice sits recessed, and the chosen one rises. Cards and tables, which hold what people read, are opaque in
both. Keyboard focus is a solid outline in both looks, with a glow around it in `glass`. The `primary` and `danger`
buttons take a tint of their colour, translucent in `glass` and raised in `lifted`, which deepens under the pointer.

The `green` theme keeps its colour out of the grounds, in both looks: they are white and grey, and the green is in
labels, lines and marks. Only the `primary` button and the date picker's selected day have a green ground.

## Terms

- **Choice**: an item a person picks or turns on and that stays chosen: a `selectable` card, a toggle, a segment of a
  segmented control, a tab.
- **Chosen**: a choice that is selected or pressed.
- **Trigger**: the select's trigger, the date picker's trigger, and the date picker's year and month dropdowns.
- **Tonal button**: the `primary` or the `danger` button.
- **Field**: a text field, a text area, the search box, a combobox's field, a slot of a one-time code field, a native
  select.
- **Pane**: a floating surface ([components](components.md)) other than a tooltip.
- **Tint**, **Shade**, **Ink**, **Flat**, **Raised**, **Standing**: the colours of selection-look::REQ-012.

A value in parentheses is the one in dark; without parentheses a value holds in light and in dark. A colour "at 10%" is
drawn at that opacity over what is behind it; a colour "10% into" another is mixed with it, and is opaque when the other
is. The values hold in every theme; selection-look::REQ-013 names what `green` draws otherwise, and its values take the
place of the others.

## Functional Requirements

### selection-look::REQ-001 Choices in the lifted look

Applies to: every `selectable` card, toggle and `pill` tab while the look is `lifted`.

- selection-look::REQ-001/AC-01: At rest a choice has a recessed ground, `--foreground` at 6% (black at 28%), and no
  visible border.
- selection-look::REQ-001/AC-02: Under the pointer the recess is half as deep: `--foreground` at 3% (black at 14%).
- selection-look::REQ-001/AC-03: Chosen, it rises, under the pointer as well: the Standing ground, no visible border,
  and a shadow of a 1px `--foreground` ring at 7% with `0 1px 2px` black at 6% and `0 6px 16px -6px` black at 18% (a 1px
  white ring at 7% with `0 1px 2px` black at 50% and `0 8px 18px -6px` black at 70%).

### selection-look::REQ-002 Choices in the glass look

Applies to: every `selectable` card, toggle and `pill` tab while the look is `glass`.

- selection-look::REQ-002/AC-01: At rest a choice is clear glass (selection-look::REQ-009/AC-02).
- selection-look::REQ-002/AC-02: Under the pointer its ground is the Tint 10% into white at 55% (the Tint at 18%), and
  its border the Tint at 32% (50%).
- selection-look::REQ-002/AC-03: Chosen, under the pointer as well, it is tinted glass (selection-look::REQ-009/AC-02)
  with a `--mark` shadow of `0 10px 24px -10px` at 60% (80%).

### selection-look::REQ-003 Shared by both looks

Applies to: every choice, in both looks.

- selection-look::REQ-003/AC-01: A chosen choice's label, or a card's title, is in `--primary-strong`; the label of a
  toggle, a segment and a tab is also in medium weight while chosen.
- selection-look::REQ-003/AC-02: Keyboard focus on a card, a toggle, a segment or a `pill` tab that is not chosen also
  gives it its ground under the pointer, and a segment's and a tab's label its colour there.

### selection-look::REQ-004 Segments and page tabs

- selection-look::REQ-004/AC-01: The segmented control is drawn as a choice at rest (selection-look::REQ-001/AC-01,
  selection-look::REQ-002/AC-01), with `rounded-xl` corners and 2px of room between its edge and its segments. The
  segments have `rounded-lg` corners and no line between them.
- selection-look::REQ-004/AC-02: A segment at rest has no ground or border of its own. Under the pointer its ground is
  in `glass` the Tint at 9% (17%), in `lifted` white at 50% (4.5%). Chosen, it takes in `glass` the look of
  selection-look::REQ-002/AC-03, in `lifted` the Raised ground with the shadow of selection-look::REQ-001/AC-03.
- selection-look::REQ-004/AC-03: The row of `page` tabs has in `lifted` the recessed ground of
  selection-look::REQ-001/AC-01 with `rounded-2xl` corners, 3px of room above and beside its tabs and 2px below, and in
  `glass` no ground and no room. Its tabs are 26px tall in `lifted` and 30px in `glass`, have `rounded-xl` corners, and
  are drawn as segments are, except that in `lifted` a tab under the pointer changes only its text.

### selection-look::REQ-005 Triggers

Applies to: every trigger.

- selection-look::REQ-005/AC-01: In the `lifted` look a trigger at rest has the ground of selection-look::REQ-001/AC-01
  and no visible border, and under the pointer the ground of selection-look::REQ-001/AC-02. While the select's or the
  date picker's popup is open, its trigger has the Raised ground and the shadow of selection-look::REQ-001/AC-03.
- selection-look::REQ-005/AC-02: In the `glass` look a trigger at rest is drawn as a regular button at rest
  (selection-look::REQ-011). Under the pointer, and while the select's or the date picker's popup is open, its trigger
  has the ground and border of a regular button under the pointer. The date picker's two dropdowns, and a trigger whose
  popup is open, cast no shadow.

### selection-look::REQ-006 The date picker's selected day

- selection-look::REQ-006/AC-01: The day's ground deepens from its top to its foot: the Tint from 28% to 58% in light,
  and in dark from 64% to 46% in purple, 52% to 38% in blue, 46% to 34% in amber and 48% to 35% in green; in `glass`
  into white at 55% (over what is behind it), in `lifted` into `--popover`. Its 1px border is the Tint at 60% (90%), and
  its number is in the Ink (white).
- selection-look::REQ-006/AC-02: It casts a shadow of `0 2px 6px -1px` at 60%, of `--mark` (of the Tint).
- selection-look::REQ-006/AC-03: In `glass` light also runs along the inside of its edge: white at 85% (45%) under its
  top edge, `0 1px 1px`, and at 40% (18%) over its foot, `0 -3px 5px -2px`.

### selection-look::REQ-007 Keyboard focus in the glass look (direct acceptance)

Applies to: every element that shows keyboard focus by [components::REQ-001/AC-01](components.md), and every field while
focused. In the `glass` look the element also casts a glow: a 1px `--mark` ring at 22% against its edge and an `18px`
blur spread `2px` of `--mark` at 30% (40%).

### selection-look::REQ-008 Tonal buttons

Applies to: every tonal button ([components::REQ-002](components.md)), at rest and under the pointer. While pressed it
keeps its ground and casts no shadow.

- selection-look::REQ-008/AC-01: In the `lifted` look, at rest, the `primary` button's ground is `--mark` 14% (20%)
  into `--card` and its 1px border `--mark` 45% into `--card`; the `danger` button's are `--destructive` in the same
  shares. Each casts a shadow of `0 1px 2px` black at 6% with `0 4px 10px -4px` black at 18% (`0 1px 2px` black at 50%
  with `0 5px 12px -5px` black at 70%).
- selection-look::REQ-008/AC-02: In the `lifted` look, under the pointer, the ground is 22% (30%), the border 55%, and
  the shadow `0 2px 4px` black at 8% with `0 7px 16px -5px` black at 24% (`0 2px 4px` black at 55% with
  `0 8px 18px -6px` black at 80%).
- selection-look::REQ-008/AC-03: In the `glass` look, at rest, the `primary` button's ground is the Tint 24% into white
  at 55% (the Tint at 40%), its 1px border the Tint at 45% (55%), and its shadow `0 4px 12px -3px` of `--mark` at 60%
  (80%); the `danger` button's ground is `--destructive` 20% into white at 55% (`--destructive` at 30%), its border
  `--destructive` at 45% (60%), and its shadow the same of `--destructive` at 57% (80%). Neither has a light inside its
  top edge.
- selection-look::REQ-008/AC-04: In the `glass` look, under the pointer, the `primary` button's ground is 32% (50%), its
  border 55% (65%), and its shadow `0 5px 14px -3px` at 78% (91%); the `danger` button's ground is 27% (38%), its border
  55% (72%), and its shadow the same at 74% (91%).
- selection-look::REQ-008/AC-05: The `primary` button's label is in the Ink in `glass` and in `--primary-strong` in
  `lifted`; the `danger` button's is in a red of its own, deep in light and pale in dark.

### selection-look::REQ-009 Materials

- selection-look::REQ-009/AC-01: In `glass` two lights in the Tint lie on the page's ground and stay in place while the
  page scrolls: one from the window's top left corner, at 16% there, reaching 520px across and 420px down; one from its
  bottom left corner, at 10%, reaching 420px across and 460px up. Each has faded to nothing at 72% of its reach. In
  `lifted` the page's ground is plain.
- selection-look::REQ-009/AC-02: Clear glass is white at 55% (6.5%); on a card, a table or a pane it is the Shade at 5%
  (white at 5.5%), as white glass would not show there. Its 1px edge is the Shade at 14% (white at 10%), a 1px white
  line runs inside its top edge at 90% (7%), and a white light falls on it from its top edge, 60% there and none at three
  quarters of its height (4%, and none at its foot). In dark, text in `--muted-foreground` on a choice, a trigger or a
  button this light falls on is a step lighter, white 20% into it, also while the choice is chosen. Tinted glass is the
  Tint 16% into white at 55% (the Tint at 28%, in blue, amber and green at 24%); its 1px edge is the Tint at 32% (50%),
  the line inside its top edge is at 70% (13%), and no light falls on it.
- selection-look::REQ-009/AC-03: In `glass` a pane blurs what is behind it by 28px and shows it at 180% saturation. The
  ground of a popup or a toast runs from the Tint 3% into `--popover` at its top to 9% at its foot, 90% opaque there and
  88% here (10% to 5%, 90% opaque); that of a drawer or a dialog from the Tint 2% into `--card`, 92% opaque, to 7%, 88%
  opaque (6% into `--popover` to 3% into `--card`, 90% opaque). A white line runs inside its top and left edges at 95%
  (17%) and inside its bottom and right edges at 55% (7%), and a 0.5px line of the Shade at 13% (black at 50%) around it;
  it casts `0 2px 6px` of the Shade at 8% and `0 18px 44px` at 15% (black at 35% and at 50%). Text in
  `--muted-foreground` is a step deeper on it: black 9% (white 20%) into it.
- selection-look::REQ-009/AC-04: In `lifted` a pane is opaque `--popover`, with a 1px black line around it at 5%, and
  casts `0 2px 8px` black at 6%, `0 -6px 12px` at 3% and `0 14px 28px` at 8% (a 1px white line inside its edge at 10%,
  and `0 14px 36px` black at 60%).
- selection-look::REQ-009/AC-05: In `glass` a drawer stands 8px clear of the window's top, right and bottom edges, with
  `rounded-3xl` corners; in `lifted` it runs along the window's right edge with square corners. The scrim is
  `rgba(24, 22, 34, 0.26)` (black at 50%) in `glass`, and black at 50% (60%) in `lifted`.
- selection-look::REQ-009/AC-06: A tooltip is in `glass` `rgba(43, 39, 53, 0.82)` (`rgba(235, 232, 242, 0.88)`), blurs
  what is behind it as a pane does, has a 0.5px white line inside its edge at 16% and a 1px one inside its top edge at 16%
  (inside its top edge alone, at 70%), and casts `0 10px 26px` of the Shade at 15% (black at 50%); in `lifted` it is
  opaque `#27272a` (`#ececee`) and casts a pane's shadow.
- selection-look::REQ-009/AC-07: The [sidebar](sidebar.md) is in `glass` a sheet of its own with `rounded-3xl` corners:
  `--card` at 82% at its top to 60% at its foot (white at 8% to 4%), with a pane's edge lines, casting `0 1px 2px` of the
  Shade at 8% and `0 10px 28px` at 9% (`0 10px 28px` black at 30%). In `lifted` it has no ground of its own and a 1px
  line of `--foreground` at 8% along its trailing edge.
- selection-look::REQ-009/AC-08: While the system asks for reduced transparency, panes, tooltips and the sidebar are
  opaque in `glass` and blur nothing.

### selection-look::REQ-010 Fields

Applies to: every field, except as selection-look::REQ-010/AC-04 says of the native select.

- selection-look::REQ-010/AC-01: In `glass` a field at rest is clear glass without its lights (black at 24%, and at 20%
  on a card, a table or a pane, with clear glass's edge), with a shadow inside its top edge, `0 1px 2px` of the Shade at
  8% (black at 30%). Under the pointer its ground is the Tint 6% into white at 75%, on a card, a table or a pane the Tint
  at 8% (the Tint 12% into its ground at rest), and its border the Tint at 45% (55%).
- selection-look::REQ-010/AC-02: In `lifted` a field at rest is a sheet on the page: the `--card` ground, no visible
  border, and a 1px black line around it at 4% with `0 1px 2px` black at 4% (white at 10%, black at 40%); under the
  pointer its ground is `--foreground` 2% (white 3%) into `--card`. On a card, a table or a pane it is sunk instead:
  `--foreground` 3.5% into `--card` (black at 20%), a 1px border of `--foreground` at 9% (white at 9%) and a shadow
  inside its top edge, `0 1px 2px` of `--foreground` at 8% (black at 35%); under the pointer its ground is 6% (black at
  30%).
- selection-look::REQ-010/AC-03: Focused, a field has the `--card` ground and a 1px `--ring` border, in `glass` with the
  glow of selection-look::REQ-007, in `lifted` with a 1px `--primary` ring around it. Marked invalid, its border is
  `--error-border`, focused or not. Focused while invalid, it has in `glass` a glow of `--error-border`, a 1px ring at
  22% and an `18px` blur spread `2px` at 24%, and in `lifted` a 1px `--error-border` ring around it. An invalid field
  under the pointer has in `glass` the ground of `--error-border` 5% into white at 75% (9% into black at 20%).
- selection-look::REQ-010/AC-04: In `glass` a native select is drawn as a trigger (selection-look::REQ-005/AC-02), also
  while it has the focus, with the border and the glow of selection-look::REQ-010/AC-03.

### selection-look::REQ-011 The other grounds (direct acceptance)

Each thing in the table is drawn as its row says, in the look in force. "None" is no ground, border or shadow of its own.

| What | `glass` | `lifted` |
|---|---|---|
| A `default` card, a table | No edge and no shadow | A 1px black line around it at 4%, `0 1px 2px` black at 4%, `0 4px 10px -5px` black at 7% (white at 7%, black at 25%, black at 35%) |
| A regular button, at rest | Clear glass, casting `0 1px 2px` of the Shade at 9% (`0 1px 3px` black at 35%) | The Flat ground, no border, no shadow |
| … under the pointer | The Tint 10% into white at 55% (the Tint at 18%), border the Tint at 45% (55%) | `--mark` 15% (18%) into `--card`, border `--mark` 45% into `--card` |
| … while pressed | The ground of tinted glass, no shadow | `--mark` 22% (26%) into `--card` |
| What has no ground of its own, under the pointer: a `ghost` button, a [collapsible](collapsible.md)'s button, a page number, a sidebar's link, a table header's filter button | The Tint at 9% (17%) | `--mark` at 12% (18%) |
| An option or a day, under the pointer or the highlight | The Tint at 12% (20%) | `--mark` at 12% (18%) |
| The selected option | Tinted glass (the Tint at 22%) casting `0 3px 10px -5px` of `--mark` at 50%, its label `--primary-strong` (white 35% into it); highlighted, the Tint 22% into white at 55% (at 30%) | None, its label `--primary-strong`; highlighted, as any option |
| An empty checkbox or radio button | White at 70% (5%), border the Shade at 34% (white at 32%), a field's shadow | `--card` (none), border `--foreground` at 24% (white at 30%), a field's shadow |
| A ticked checkbox, a chosen radio button, an on switch | A `--mark` shadow of `0 3px 8px -2px` at 60% | No shadow |
| The track of an off switch and of a slider; an off switch's under the pointer | The Shade at 22% (white at 20%), with a shadow inside its top edge, `0 1px 2px` of the Shade at 16% (black at 30%); 31% (28%) | `--foreground` at 15% (white at 20%); 24% (28%) |
| A slider's thumb | White, a 1px border of the Shade at 14% (none), casting `0 1px 4px` of the Shade at 24% (black at 50%); under the pointer and while dragged also a 5px ring of the Tint at 16% (28%) | White, a 1px `--mark` border, casting `0 1px 2px` black at 12% (40%); the same ring of `--mark` at 16% (26%) |
| A combobox's chip | White at 80% (13%), a 0.5px line of the Shade at 24% (white at 20%) around it, clear glass's lights, casting `0 1px 2px` of the Shade at 8% (black at 35%) | `--foreground` at 8% (white at 13%) |
| The sidebar's current page | Tinted glass casting `0 3px 10px -5px` of `--mark` at 50%, its label `--primary-strong` | `--mark` 24% (28%) into `--background`, its label `--foreground` |
| The `primary` and `count` badges; a `primary-outline` badge's border | The Tint at 15% (26%); the Tint at 32% (50%) | `--mark` 15% (16%) into `--card`; `--mark` |
| An entry of an [in-page alert](inline-alert.md) | `--error-border` at 10% (15%) | `--error` |
| A table's header row | `--card` | `--foreground` 3.5% into `--card`, and between two headers a short line of `--foreground` at 10% (white at 10%) |
| A table's row under the pointer; the header of its sorted column | The Tint 7% (12%) into `--card`; 9% (14%) | `--mark` 7% (12%) into `--card`; 12% |

### selection-look::REQ-012 The looks' own colours (direct acceptance)

Beside the general tokens a look draws with these colours, a value for each theme in light and in dark:

| Colour | Used by | Purple | Blue | Amber | Green |
|---|---|---|---|---|---|
| Tint, the theme's hue at its most vivid | `glass`, and the selected day in both | `#8b67c9` (`#a07de1`) | `#4c78b8` (`#6f9bd0`) | `#94712e` (`#c9a25a`) | `#00b96b` (`#2ed790`) |
| Shade, what lines and shadows are drawn in | `glass` | `#3c384c` (black) | `#3f3930` (black) | `#47391f` (black) | `#585a5a` (black) |
| Ink, the deepest text of the theme's hue | `glass`, and the selected day in both | `#432a68` (`#f7f2fe`) | `#274164` (`#dbe9fa`) | `#4a3812` (`#f9efd8`) | `#003d23` (`#bce6d5`) |
| Flat, a regular button's ground | `lifted` | `#ebebec` (`#2e2e33`) | `#ebe9e6` (`#2c3138`) | `#ede7dd` (`#332f28`) | `#e7e9e8` (`#2b2b2b`) |
| Raised, a chosen segment and an open trigger | `lifted` | `--card` (`#3d3d44`) | `--card` (`#3b4149`) | `--card` (`#443f37`) | `--card` (`#3d3d3d`) |
| Standing, any other chosen choice | `lifted` | `--card` (`#35353b`) | `--card` (`#333940`) | `--card` (`#3b362e`) | `--card` (`#333333`) |

### selection-look::REQ-013 The `green` theme's grounds

Applies to: both looks while the theme is `green`, except where a criterion names one.

- selection-look::REQ-013/AC-01: A grey, `#a6a9a8` (`#848484`), takes the place of the Tint in `glass` and of `--mark`
  in `lifted`, in the same shares, in the ground of what has none of its own while the pointer is on it (segments and
  `page` tabs in `glass` among them), of an option and a day under the pointer or the highlight, of a table's row under
  the pointer and its sorted header, of the sidebar's current page, and of a regular button while pressed; in `glass`
  also of the selected option, and of a field under the pointer (in light only on a card, a table or a pane); in
  `lifted` also of a regular button under the pointer.
- selection-look::REQ-013/AC-02: In `glass` white (`#848484`) takes the place of the Tint, in the same shares, in the
  page's lights, in a pane's ground, in the ground of a regular button, a choice and a trigger under the pointer and of
  a chosen choice, and in light in that of a field on the page under the pointer.
- selection-look::REQ-013/AC-03: In `glass` the border of a chosen choice is `--mark` (`#29ad76`), and the selected
  option and the sidebar's current page have none. In `glass`, too, no white line runs inside the top edge of these
  three, and none of them casts a shadow; nor does a tonal button, a ticked checkbox, a chosen radio button or an on
  switch.
- selection-look::REQ-013/AC-04: The `primary` button is filled: its ground is `#00874e` (`#2ed790`), under the pointer
  `#007a46` (`#29c282`), it has no border, and its label is white (`#141414`).
- selection-look::REQ-013/AC-05: The `danger` button has no red in its ground at rest: in `glass` it is white at 55% (it
  has none), in `lifted` `--card`. Under the pointer `--destructive` is 8% into that (at 14% in `glass`, 14% into
  `--card` in `lifted`).
- selection-look::REQ-013/AC-06: The `primary` and `count` badges' ground is black at 6% (white at 12%).
- selection-look::REQ-013/AC-07: In `glass` a tooltip is `#262626` at 82% (`#e7e9e8` at 88%), and the scrim is black at
  26% (50%).
- selection-look::REQ-013/AC-08: In `glass` the blur of the glow around keyboard focus is `--mark` at 20%.

## Failure modes and boundaries

- **A `selectable` card whose image runs to its edge** ([components::REQ-006/AC-05](components.md)): the focus outline
  of components::REQ-001/AC-01 is drawn over the image, and the image does not cover the chosen border.
- **Keyboard focus on a chosen choice**: the choice keeps its chosen look, and the focus outline is drawn over it; in
  the `glass` look its shadow and the glow of selection-look::REQ-007 both show.
- **A date picker dropdown while its list is open**: the list is the system's own, and the dropdown keeps its look at
  rest or under the pointer, with its keyboard focus; only the select's and the date picker's triggers take the open
  look of selection-look::REQ-005.
- **An app that paints a ground of its own over the page** (a full-height element with a `--background` ground): it
  covers the page's lights (selection-look::REQ-009/AC-01), and the page reads as plain.

## Implementation Decisions

- **`glass` is the default.** The owner's choice between the two, both drawn on the same pages. Rejected: `lifted` as the
  default.
- **`lifted` follows one published design as a whole, HeroUI v3's**: which things stand off the page and which lie flat,
  the sheets on a neutral ground, a field on the page raised and one on a card sunk. What the owner had already chosen
  for the kit stays: a chosen item that rises, tinted `primary` and `danger` buttons, a trigger that is recessed until it
  opens. Rejected: parts taken from several designs, which do not agree on what stands above what.
- **In `glass` only what floats or is pressed is glass; what is read stays opaque.** Cards and tables keep a solid
  `--card`: Apple's guidelines for its own glass keep it out of the content layer. Rejected: translucent cards, which put
  the page's lights and whatever scrolls behind them under the text.
- **Both looks share one list of corners** ([theming::REQ-008](theming.md)). Rejected: rounder corners in `glass`, which
  the owner tried and turned down.
- **Keyboard focus is a solid 2px `--ring` outline in both looks, and `glass` adds a glow** (components::REQ-001/AC-01,
  selection-look::REQ-007). WCAG 2.2 asks 3:1 of a focus indicator against what it touches (SC 1.4.11), counts no glow
  outside the element towards a focus indicator's area (SC 2.4.13), and names a solid 2px outline as the simplest
  indicator that meets both; Radix Themes draws its focus so. On the selected day and on a tonal button the outline
  takes the text's colour, since a `--ring` outline would not show on the day's ground, and so that the `danger` button's
  outline is in its own red. The outline runs inside the element's edge, except on a checkbox and a switch, where it
  stands 2px outside: inside, it would take most of a box that small. Rejected: a 1px `--primary` line at 60% opacity
  for `lifted` and a glow with a 22% ring alone for `glass`, which fall short of 3:1 against the grounds of the light
  themes; a 1px solid outline, which anti-aliasing renders fainter than its colour; and an outline outside every
  element, the frame the owner chose to drop.
- **Each choice is recessed or raised on its own** (selection-look::REQ-001). The kit has no component for a group of
  cards: an app lays out its selectable cards and wraps them in Base UI's toggle group itself, so a card cannot tell
  whether a ground stands behind it. Rejected: a kit component drawing one recessed track behind a group of cards,
  a component and layout rules no app has asked for; and an unselected card drawn as a `default` card, which on an
  app's own track would keep its ground and border.
- **A chosen label also changes colour, and a toggle's, a segment's and a tab's weight** (selection-look::REQ-003/AC-01),
  so the state is not told by grounds and shadows alone, which differ little from the rest ground in contrast.
- **The `primary` and `danger` buttons are tinted, not filled**, in every theme but `green` (selection-look::REQ-008;
  for `green` see below). In purple light a white label on a solid `--primary` fill clears theming::QR-001 by little, so
  the fill cannot get lighter; a tint lets the label take the deeper colour of its hue. Rejected: a brighter solid fill,
  whose white label would fall under the bar; the solid fill with a deeper step under the pointer, which keeps it the
  heaviest thing on the page; and a light inside a tonal button's top edge in `glass`, which does not meet its border
  cleanly.
- **The selected day is drawn alike in both looks** (selection-look::REQ-006): a deep glass of the theme's hue, which the
  owner chose over a solid `--mark` fill. Rejected: a day of its own for `lifted`.
- **`green` puts no colour in its grounds** (selection-look::REQ-013). The owner's choice: colours like those of Yuque,
  whose pages are white and grey with one bright green for what is chosen, marked or the main action, and no colour
  behind a component. The greys of the page, the sheets and the text, the Tint, `--mark` and the edge of what is chosen
  are Yuque's own; the materials stay the look's, so that the theme holds in both. The selected day keeps the deep glass
  of selection-look::REQ-006, a mark on one day rather than the ground of a component. Rejected: a green tint in every
  ground, as the other themes have theirs, which the owner turned down; and a third look, since what differs is colours
  alone.
- **The `primary` button of `green` is filled, and deeper in light than Yuque's** (selection-look::REQ-013/AC-04). White
  on Yuque's `#00b96b` is 2.58:1, under theming::QR-001, so the fill is that hue darkened until a white label clears the
  bar, at 4.59:1; in dark it is Yuque's own, with Yuque's dark label. The `danger` button is unfilled, as Yuque's
  regular one is, and its red label and border tell it apart. Rejected: `#00b96b` under a near-black label in light,
  which clears the bar but stands beside the white check the same green carries in a ticked checkbox; and a pale green
  ground, the tint the theme does without.
- **`green` sets what a look draws with, not what it draws** (selection-look::REQ-013). A look's formula reads the wash,
  the light, the edges and the fills from variables of the stylesheet's own, with the theme's colour as their fallback,
  so a formula stands once for every theme and `green` states each value once for both looks. Rejected: look tokens
  declared in a theme's block, which every new look token would have to be added to, and which the `lifted` block, of
  the same specificity and further down, would override.

## Out of Scope

- **A recessed track behind a group of cards**: see the decision above.
- **A third look**, and a look for a part of a page ([theming](theming.md), Implementation Decisions).
- **The room around the sidebar and the page's own layout**: the app's. In `glass` the sidebar reads as a sheet of its
  own only with some of the page showing around it.
