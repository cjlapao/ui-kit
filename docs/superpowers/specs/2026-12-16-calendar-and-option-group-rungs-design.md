# Calendar and option-group rungs — design

Date: 2026-12-16 · Status: awaiting review · Scope: `DatePicker`, `MultiSelectPanel`, `MultiSelectPills`

Second batch of thumb-sized rungs after [the Tier 1 quick wins](2026-12-16-thumb-rung-quick-wins-design.md)
(`MultiToggle`, `CodeBlock`, `SpeedDial`). Same ladder — `COMPONENT_FORMATS` from
`common/theme/ComponentFormat.ts:24` — same rule that a rung is a *default the
caller may pin over*, never an override, and same house idiom of keeping the
`desktop` render byte-identical by making the desktop rung ask for exactly what
the code already says.

## What this batch actually is

It was picked as "the popup family, because the picker sheet is proven
machinery". Reconnaissance says half of that is wrong and it is worth saying so
before the design, because the shape of the work follows:

- **`DatePicker` is a popup.** It anchors a card to the field through
  `useOverlayPosition` (`DatePicker/DatePicker.tsx:353`, portal at `:635`) and it
  has no sheet path anywhere. This is the component the picker sheet applies to.
- **`MultiSelectPanel` and `MultiSelectPills` have no popup at all.** Zero
  portal, zero `fixed`, zero `getBoundingClientRect`, zero mention of a sheet in
  either file — they are always-visible fieldsets: a grid of `Panel` cards each
  wrapping a `Checkbox` (`MultiSelectPanel.tsx:436-443, :467-515`), and a
  wrapping row of `Pill` buttons (`MultiSelectPills.tsx:247-250, :286-313`).
  Neither imports `Picker.tsx` or `pickerFormat.ts`, and neither mentions
  `format` or `ComponentFormat` today.

So this is not one design applied three times. It is **a sheet for the calendar**
and **a target floor for two option groups** — plus one naming decision the
calendar forces (Decision 1). The shared part is smaller than hoped and it is
real: the bottom sheet's shape, and the thumb floor.

## The two problems on a 390px screen

**`DatePicker`.** Every target in the calendar is under the 44px floor: day cells
`h-8 w-8` — 32px, in a 7-column table with no gap (`DayGrid.tsx:238`); the month
and year title buttons `px-2 py-1`, about 28px (`CalendarPanel.tsx:391, :411`);
the nav `IconButton size="sm"` at 32×32 (`:97` → `Theme.ts:453`); the month and
year picker cells `h-9`, 36px (`:365`); and in the *field*, the clear and
calendar-toggle buttons at `sizeToken.button` = `h-5 w-5` — 20px
(`DatePicker.tsx:550`). The input is `text-sm` at the default `md` size
(`Theme.ts:996`), and iOS zooms the viewport when a sub-16px field takes focus.

**The two option groups.** `MultiSelectPanel` defaults to `columns = 2`
(`:216`), so on 390px each card is roughly 180px wide, and the card has no floor
of its own — a one-word option is a `Panel` as tall as its content, with a 20px
checkbox box inside it (`Checkbox.tsx:122`). `MultiSelectPills` renders each
option as a `Pill` at `size="md"` → `text-xs h-6` (`Pill.tsx:54`): a 24px-tall,
12px-text button. Those pills *are* the controls (`Pill.tsx:300-316` renders a
`<button>` because `onClick` is set), so the 24px box is the tap target.

## Decisions

**1. `DatePicker` gets its view prop by moving the date token, not by naming
around the ladder.** `DatePickerProps.format?: string` already exists — it is the
date-fns token format, `"MMM d, yyyy"` (`DatePicker/types.ts:53`, consumed at
`DatePicker.tsx:73, 164, 167, 209, 222, 225, 253, 423`). AGENTS.md is explicit
that the view prop is `format?: ComponentFormat` and that a component does not
invent a name for a rung. So: **`dateFormat?: string` becomes the canonical
name; `format?: string` stays, marked `@deprecated`, and resolution is
`dateFormat ?? format ?? DEFAULT_DATE_FORMAT`** (documented: when both are
passed, `dateFormat` wins). Nothing breaks — callers passing `format="dd/MM/yyyy"`
keep working, which matters because that prop is PrimeVue parity
(`types.ts:20`). The kit already keeps deprecated aliases for exactly this
reason: `Combobox.tsx:161`, `InputGroup.tsx:159`, `SplitView.tsx:195`,
`AppDivider.tsx:83`.

*Rejected:* a second name for the ladder on one component. One off-ladder prop
name is a permanent tax on every future copycat, and the byte-identical rule
means the rename is mechanical, not risky.

**2. `mobile` turns the calendar card into a bottom sheet.** The picker sheet
already answers the hard parts: a sheet does not need the anchor hook, it needs
the hook's `zIndex` and its "don't paint before you're measured" gate
(`Picker.tsx:854-863`). A 44px day cell × 7 is 308px plus the panel's `px-3` —
332px, which fits 390px with room to spare, so the grid does not have to shrink
to stay reachable. Anchored, the card is 320px wide and floats wherever the flip
logic put it, over whatever was under it.

*Rejected:* **staying anchored with bigger cells.** The flip logic clamps the
card to the viewport (`useOverlayPosition.ts:114-127`) and repositions on every
scroll (`:156-157`); a calendar opened from a field near the bottom of a phone
ends up half over the keyboard region, and 6 rows at 44px plus header and footer
is roughly 420px of card to keep inside a 390px-wide, scrolling viewport. The
kit has already had this argument and settled it three times over.

*Rejected:* **a `sheet?: boolean` prop.** That is a private view switch, which is
what the ladder exists to prevent.

**3. The sheet's shape has one owner; the rung tables stay per-component.**
`pickerFormat.ts:99-100` hard-codes the wrapper string and the vh caps are two
more literals (`:26-27`). Hoist the *sheet geometry and the thumb floors* into
one new internal module, `react/src/components/thumbRung.ts`: `SHEET_WRAPPER_CLASS`
(that verbatim string), `SHEET_MAX_HEIGHT`, `SHEET_LIST_MAX_HEIGHT`,
`SHEET_SCRIM_CLASS`, `THUMB_FLOOR` (`min-h-11`) and `THUMB_FLOOR_TABLET`
(`min-h-10`), plus `pickThumbFloor(format)` which returns the right one or
`undefined` at desktop. `pickerFormat.ts` imports the constants instead of
holding its own copies; its `PickerRung` keeps every picker-specific field
(`pillCap`, `searchRowClass`, …) and its public shape does not change. Each of
this batch's components then gets its own small dressing table —
`DatePicker/datePickerFormat.ts` and `components/multiSelectFormat.ts` — the way
the three pickers share one table and StatCard has its own.

**Amended during implementation:** `pickSquareFloor(format)` joined
`pickThumbFloor(format)` — `min-h-11 min-w-11` and `min-h-10 min-w-10`. The calendar's
day cells, month navigation and field icons are square targets, and appending `min-w-11`
at each call site is how the height and the width of one target drift apart.

*Rejected:* the three new components importing `pickerFormat.ts` directly. Its
rung is a picker's rung; a `Pill` has no `searchInputClass`, and pretending
otherwise means `PickerRung` grows fields nothing in the picker family will ever
set. *Rejected:* copying the wrapper string a fourth time — the Tier 1 CodeBlock
header bug is what happens when two places describe one visual result.

Note `pickerFormat.ts` is not exported from the barrel (`components/index.ts` has
no entry for it) and is imported only by the three pickers and its own test, so
this is an internal refactor with no public surface.

**4. Rungs grow targets and re-flow; they delete nothing.** No rung here hides a
label, a description, the decorative label pills (`MultiSelectPanel.tsx:584-596`),
`showOtherMonths` days, the Today/Clear bar, or the weekday header. `mobile`
means "the minimal view", and for these three the minimal view is *the same
information, one column wide, at thumb size* — there is nothing in this batch
that earns deletion.

*Rejected:* a `+N` cap for `MultiSelectPills`. `Picker` has `pillCap` because its
pills live in a one-line trigger; here every pill is already its own control in a
wrapping list, and the audit found no measurement logic to hang a cap on (no
`ResizeObserver`, no `scrollWidth`). Inventing it would hide options on the
smallest screen to save a row a finger can reach.

*Rejected:* collapsing the calendar header or dropping the footer at `mobile`.
The footer is how you leave without picking, which is more important when the
target is a thumb.

**5. Resolution stays "the caller wins".** Same shape as the pickers'
`maxPillsShown ?? rung.pillCap ?? 3` (`Picker.tsx:477`). Concretely,
`MultiSelectPanel` must move `columns` out of its destructuring default (`:216`)
into a resolution: `columnsProp ?? (isMobile ? 1 : 2)`, then the existing
1..`MAX_COLUMNS` clamp (`:396-398`). Desktop stays byte-identical because
`undefined` still resolves to 2 — and the collapse cannot fight a caller who
pinned `columns={3}`.

**6. No new i18n strings.** The pickers label their sheets with a dedicated key
(`kit.picker.sheet`, `Picker.tsx:871`). `DatePicker` already has
`kit.datepicker.panelAriaLabel` — "Choose a date" (`en.ts:270`) — on the panel
that becomes the sheet, so the sheet is labelled by reusing it. The two option
groups use no `t()` at all; every string in them is caller-supplied. The
catalogs stay untouched, which also keeps this batch clear of the files other
agents are editing.

**7. The sheet's ARIA goes on the dialog that already exists.** `CalendarPanel`
already renders `role="dialog"` with its `aria-label` on the inner panel div
(`CalendarPanel.tsx:536-537`). The picker puts `role`/`aria-modal`/`aria-label`
on its popup *wrapper* (`Picker.tsx:869-871`) because its wrapper has no dialog
under it. Here the wrapper must stay role-less and the existing dialog gains
`aria-modal` — a dialog inside a dialog makes a screen reader announce a sheet
inside a sheet. `getByRole("dialog")` in the existing tests (`:66, :141, :151`)
keeps working untouched, and that is part of why this is the shape.
**Amended during implementation:** `aria-modal` lands only when the panel *is* the
sheet. The desktop card has always been a non-modal dialog under a field you can
still type into; declaring it modal would have been a behaviour change nobody asked
for, and the byte-identical-desktop rule rules it out. The sheet is the one that
puts the page behind a scrim, so it is the one that says so.

**8. Focus moves into the sheet, and back out.** Today `ArrowDown`-opening
focuses the first active cell via
`document.getElementById(panelId)?.querySelector("[data-dpk-active]")?.focus()`
(`DatePicker.tsx:304-307`) and Escape returns with `focusInput()` (`:384-387`).
On a sheet the field is behind a scrim, so focus must not stay there: opening a
sheet takes the same route into the grid, closing returns it to the input. Both
halves already exist; this wires them to the sheet instead of writing new ones.
**Amended during implementation:** that wiring is the one place "already exists" was
wrong. The field opens on focus (`showOnFocus`), so returning focus to it on close
re-opened the calendar the close had just dismissed — an endless close/open loop that
only exists on the sheet path, because the desktop card's blur handling never handed
focus back on purpose. The return now sets a `returningFocusRef` flag which the
input's `onFocus` consumes instead of re-opening, and no existing test covered it, so
`DatePicker.formats.test.tsx` does.

**9. Type scale is left alone except where a keyboard can appear.** The one
`text-base` in this batch is the date input at `mobile`, for the iOS-zoom reason
the pickers already document (`pickerFormat.ts:40-45`). Legends and descriptions
at 12px (`MultiSelectPanel.tsx:412-429`, `MultiSelectPills.tsx:230-240`) stay
where they are: nothing in those two components can be typed into, so nothing
zooms, and enlarging body copy on the narrowest screen costs vertical lines the
rung is trying to save.

## Public API

Each component gains the ladder's values under its own name, exported from
`react/src/components/index.ts` the way `STAT_CARD_FORMATS` and the pickers'
`X_FORMATS` are (`index.ts:306, 313, 887`):

| new export | value |
| --- | --- |
| `DATEPICKER_FORMATS` / `DatePickerFormat` | `COMPONENT_FORMATS` / `ComponentFormat`, by identity |
| `MULTI_SELECT_PANEL_FORMATS` / `MultiSelectPanelFormat` | same |
| `MULTI_SELECT_PILLS_FORMATS` / `MultiSelectPillsFormat` | same |

Props: `format?: DatePickerFormat` on `DatePickerProps` (with `@default "desktop"`,
and JSDoc naming what each rung renders), `format?: MultiSelectPanelFormat`,
`format?: MultiSelectPillsFormat`. Plus `DatePickerProps.dateFormat?: string`
with `format?: string` kept as a deprecated alias.
**Amended during implementation:** on `DatePicker` the prop is
`format?: ComponentFormat | string`, because the ladder and the deprecated date token
are the same key — a value in `COMPONENT_FORMATS` selects a rung, any other string is
the token, and `dateFormat` wins when a half-migrated caller passes both. The cost is
that a mistyped rung (`format="moblie"`) compiles and then makes date-fns throw at
render, where a plain `ComponentFormat` union would have caught it at the call site;
dropping the alias instead would have broken callers, which the rename promised not to
do. `DATEPICKER_FORMATS` is spelled without the middle underscore the table above
first promised, to match every sibling export. Every JSDoc row and every
`PropDoc` row must state what each rung renders and what it drops — here, the
honest answer is that nothing is dropped and the card changes anchoring; the
docs must say that in so many words, because "nothing" is the claim a reader
needs to be able to check.

## The rungs

### `DatePicker` (`DatePicker/datePickerFormat.ts`)

| | `desktop` | `tablet` | `mobile` |
| --- | --- | --- | --- |
| calendar | anchored card, today verbatim | same card | bottom sheet, scrim, grabber, `zIndex` from the hook |
| day cell | `h-8 w-8` (32px) | `min-h-10 min-w-10` | `min-h-11` tall; width from the sheet (`w-full`), not the rung |
| month/year cells | `h-9` (36px) | `min-h-10` | `min-h-11` |
| title buttons | `px-2 py-1` (~28px) | `min-h-10` | `min-h-11` |
| nav buttons | `size="sm"` (32px) | `min-h-10 min-w-10` | `min-h-11 min-w-11` |
| field buttons | `h-5 w-5` (20px) | `min-h-10 min-w-10` | `min-h-11 min-w-11` |
| field | as today, `text-sm` at `md`, `py-2` | `min-h-10` when standing alone, `py-0` | `min-h-11` floor when standing alone, `py-0`, input `text-base` |
| field glyphs | `sizeToken.icon` (20px at `md`) | one step up — `md`, 24px | one step up — `md`, 24px |
| trailing button gap | `ml-2` (8px) | `ml-0` | `ml-0` |
| footer, weekday header, other months | rendered | rendered | rendered — not dropped |

Desktop is the verbatim column: the rung contributes `undefined` and the class
strings that are in the file today. The 7×44 grid (308px + `px-3`) is what makes
the mobile cell size affordable; at 48px it would not be.

**Amended during implementation — the cell's width belongs to the sheet, not the
rung.** Seven cells at `min-w-11` are 308px, plus the grid's 24px of padding is
332px, which is wider than a 320px viewport, and the sheet wrapper clips with
`overflow-hidden`: the seventh column would simply not have existed. So the mobile
rung carries the height floor only, and the sheet adds `w-full` to each cell, making
every column as wide as the phone has — 53px at 400px, 44px from 332px up, ~42px at
320px, which is 2px under the floor on a screen that has nothing else to give. A
clipped column is worse than 2px. `appendTo="self"` keeps the rung's `w-8`, where a
percentage of a max-content card would be nothing at all, and the tablet rung keeps
`min-h-10 min-w-10` because 7×40+24 = 304 fits the card. The same arithmetic says
the field's floor applies only when the field stands alone: `min-h-11` loses to a
parent's `h-full` in an `InputAddon` row, so flooring it there buys nothing.

**Amended during implementation — the field's glyphs and gap are dressed with its
boxes.** The first pass floored the clear and toggle buttons and left the glyphs
inside them at `sizeToken.icon` — 20px — and left the `ml-2` in front of them in
place. At the default size the toggle is a 20px box around a 20px glyph, so the box
is filled; a 44px box around that same glyph has 12px of air each side, and with the
8px margin on top of it the gap between the text and the glyph goes from 8px to
about 20px. The result is a field that reads as though the rung had given it extra
padding inside it, which is what a reader notices and what they will blame on the rung.
So the rung now carries `fieldGlyph` (one step up the icon scale — `md`, 24px, which
is what an `lg` field already draws) and `fieldGapClass` (`ml-0`), applied to the
leading icon and both trailing glyphs alike, so the proportion a glyph has to its box
is the one desktop already has. Both are `undefined` at `desktop` and the desktop
class strings are untouched.

**Amended during implementation — the floor replaces the field's vertical padding,
it does not add to it.** Measured off the rendered field (same crop, same scale, so
the numbers are comparable): the desktop field is 37px tall with 13px of air above the
text, and the first pass put the `mobile` field at **61px with 24px of air** — 44px of
floor plus the size token's `py-2` on the outside of it. The trailing button the rung
floors to 44px sits *inside* the field's padding, so it pushed the box past the
field's own `min-h-11` and that floor never got to be the answer. A rung that makes the
control a third taller than desktop is not a thumb floor, it is a padded box, and the
horizontal inset — 12px at `md`, identical on all three rungs, which is why the text's
left edge lines up — was never the problem. So the rung carries `fieldPadClass`
(`py-0`) and *replaces* `sizeToken.py`, which is a replacement and not an append: two
`py-*` classes on one element are a same-specificity fight the stylesheet's order
decides, and appending loses. The underline variant's `pt-2 pb-3` is replaced the same
way, the rule still sitting on the box's bottom edge. `undefined` at `desktop`. The
field is then 44px tall with the text 10px from its top, against desktop's 36px and
12px — and the floored button fills the field's height, so the whole right-hand band
is the tap target, which is what a floor is for in the first place.

### `MultiSelectPanel` (`components/multiSelectFormat.ts`)

| | `desktop` | `tablet` | `mobile` |
| --- | --- | --- | --- |
| grid tracks | `columns ?? 2` | `columns ?? 2` | `columns ?? 1` |
| card floor | none | `min-h-10` | `min-h-11` |
| checkbox box, pills, legend, description | as today | as today | as today |

The card is the control — `Panel` carries `role="checkbox"`/`"radio"` and the
`onClick` (`MultiSelectPanel.tsx:467-515`) — so flooring the card at 44px floors
the target. The 20px box inside it (`Checkbox.tsx:122`) is what the rung is
*not* obliged to grow, for the reason CodeBlock learned: the rung is the target,
not the icon. Growing the box via `size="lg"` would drag the label to `text-lg`
(`Checkbox.tsx:133`) to buy reach the card already provides.

### `MultiSelectPills` (`components/multiSelectFormat.ts`)

| | `desktop` | `tablet` | `mobile` |
| --- | --- | --- | --- |
| pill | `h-6 text-xs` | `min-h-10` | `min-h-11` |
| gap, corner, variants, descriptions | as today | as today | as today |

Applied through `Pill`'s own `className` (`Pill.tsx:233`), which the component
already threads through.

## Invariants that must not break

The `DatePicker` sheet walks through landmines the reconnaissance found; each is
a test in the plan, not a hope.

1. `.dp-date-picker-overlay { max-width: 320px }` (`styles.css:855-857`) caps any
   full-bleed sheet. It is there on purpose — the comment above it (`:852-854`)
   says it stops wide fields floating the calendar in a sparse table — so it is
   scoped, not deleted: a `--sheet` modifier alongside the existing ones.
2. The open/close phase machine only unmounts when `event.target ===
   event.currentTarget` **and** `animationName` is `date-picker-overlay-enter`
   or `-leave` (`DatePicker.tsx:325-344`). A sheet that slides instead of
   scaling needs its own keyframes and the accepted-name set widened to match,
   or `phase` sticks and the panel never unmounts. It must stay a real animation
   under reduced motion, the way `styles.css:890-898` keeps these at 1ms rather
   than `none`.
3. `useOverlayPosition` must still be called and still gate first paint on the
   sheet — only `zIndex` is read, exactly as `Picker.tsx:854-863` does, and the
   `visibility: hidden` / `invisible opacity-0` gates stay (`:861, :867`). Its
   scroll and resize listeners (`:156-165`) become churn on a sheet; they are
   cheap and removing them is a separate question from shipping the rung.
4. The scrim is a **sibling** of the overlay, not its child (`Picker.tsx:837-851`
   for the reasoning): dismissal is a document `pointerdown` listener that
   exempts `overlayRef` (`DatePicker.tsx:372-382`), so a scrim inside the overlay
   would be exempted and would stop closing the sheet.
5. `.dp-date-picker-overlay`'s `firstElementChild` must stay the `Panel` card —
   the test at `DatePicker.test.tsx:653` assumes it. So the grabber lives inside
   `CalendarPanel`, gated `isSheet && !inline`, because `inline` renders that same
   panel directly (`:621-623`) and pins its button count to 46 (`:509-512`).
6. `appendTo="self"` (`:649-658`) and `inline` (`:621-623`) are desktop behaviours
   with tests of their own (`:503, :507`); the sheet is reached only through the
   portal branch, and both stay byte-identical.
7. `useSheetScrollLock` (`react/src/hooks/useSheetScrollLock.ts`, used by all three
   pickers at `Picker.tsx:482`) is what stops a swipe on the scrim scrolling the
   page behind it. The sheet uses it; the card does not.
8. The rename in Decision 1 touches 26 references across the 7 datepicker docs
   files (`demo/src/kit-docs/components/datepicker/`) — fixture, playground,
   page, stage, both test files and the examples — and `I18nPlayground.tsx`
   passes `format` to a DatePicker. All are call sites of the *date* prop, and
   each must move to `dateFormat` or stay behind the deprecated alias; the
   playground control must not silently start driving the ladder.

## Testing

Per AGENTS.md, a drawn rung without a test does not exist. One `describe` per
component, one `it` per rung, plus the byte-identity twin in the house idiom
(`Picker.formats.test.tsx:187-200` — capture the class list from an unpinned
render, re-render with `format="desktop"`, assert `toBe`, then assert the sheet
markers are *absent* at desktop). Ladder identity in `thumbRung.test.ts`, the way
`pickerFormat.test.ts:17-19` asserts `toBe(COMPONENT_FORMATS)`.

The Tier 1 lesson applies: class-list equality proves which classes, not what
the browser paints, and jsdom has no layout. Where a rung's whole point is a
height, the test asserts the *padding-and-floor pair* that produces it and says
in a comment that this is the proxy — which is how the CodeBlock 60px header
should have been caught before a maintainer's eye caught it.

Docs pages get a `format` control in a `views` group, the way
`pickerPlayground.ts:266-277` exposes the rungs, and each page's existing
prop-coverage guard (`datePickerSnippet.test.ts` et al.) will fail if a control
prints a prop the `PropDoc` does not document.

## Out of scope, recorded

- **Drag-to-dismiss.** The pickers' grabber is `aria-hidden` and deliberately not
  a control (`Picker.tsx:892-898`); an affordance that promises a gesture it does
  not perform is worse than none. Same rule here.
- **Removing the anchor hook's listeners on the sheet path**, and any rework of
  the flip logic.
- **`numberOfMonths`, week numbers, time picking** — absent from the component
  today, and a rung is not an occasion to add features.
- **Vue parity.** The React kit leads; the Vue `DatePicker` and both
  multi-selects need the same props, and that is a separate pass with its own
  spec, not a silent follow-on.
- **The rest of the P1 queue** — `Table`, `BacklogTable`, `AccessMatrix`,
  `SplitView`, `SidePanel`, and the form-family `text-base` rule.
