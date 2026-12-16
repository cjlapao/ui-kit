# Picker family — the format ladder: `Picker`, `TagPicker`, `VariablePicker`

Date: 2026-12-16 · Components: `react/src/components/Picker.tsx`,
`TagPicker.tsx`, `VariablePicker.tsx` (+ `VariableMenu.tsx`)
Predecessors: `2026-12-15-component-format-design.md` (the ladder),
`2026-12-15-statcard-mobile-format-design.md` (the worked example),
`2026-12-15-gantt-mobile-format-design.md` (a big component taking a rung).
Companion plan: `docs/superpowers/plans/2026-12-16-picker-formats.md`.

## Summary

The three dropdown pickers — `Picker`, `TagPicker`, `VariablePicker` — share one
skeleton: a field trigger, a portaled `Panel` card, a search row, a listbox. None
of them renders another, and none of them has a `format` prop. This gives all
three the theme engine's ladder, `format?: ComponentFormat`, `@default "desktop"`,
never a private union.

The driver is **a form on a phone** — the pickers are the full-width fields of a
create/edit screen, so `mobile` has to make both halves thumb-sized. The three
rungs, decided in the playground and drawn per component:

| rung      | trigger                                                        | popup                                                                                       |
| --------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `desktop` | today                                                          | today — the anchored `Panel` card, byte-identical                                            |
| `tablet`  | today                                                          | same anchored card, dressed tighter: search row `px-3 py-1.5`, rows keep their scale, pills collapse at `maxPillsShown ?? 2` |
| `mobile`  | `min-h-11` thumb floor                                         | a **bottom sheet**: full-bleed, `max-h-[72vh]`, grabber, sticky search, 44px rows, `text-base` search input, 12px filter chip, pills at `maxPillsShown ?? 1`, sticky `Clear · N selected · Done` footer when `multi` |

No rung drops a feature. Search, the filter chip, group headers, `groupSelectable`'s
tri-state, the `allowCreate` row, loading and empty states all ride into the sheet;
`VariablePicker` keeps its card title in the sheet header and its source tabs as a
segmented row under it. What the mobile rung *ignores* is geometry only:
`dropdownWidth`, and `panelCorner` (the sheet's radius is top-only and the wrapper
owns it). Explicit props still win everywhere else — every rung moves a **default**,
through the same `??` chains `StatCard` uses.

That last clause has a mechanism attached, and it is the one place a rung can
accidentally win a fight it should not. `maxPillsShown` is destructured today as
`maxPillsShown = 3`, so by the time the render runs, "the caller said 3" and "nobody
said anything" are the same value and the rung can never see the difference. Each
component drops the destructuring default and resolves in one place instead:

```ts
const pillCap = maxPillsShown ?? rung.pillCap ?? 3; // caller ▸ rung ▸ today
```

Desktop keeps `3` because the rung table leaves `pillCap` empty there — widening the
ladder must not move the desktop rung.

## Decisions (from brainstorming)

1. **The sheet is the existing popup with swapped geometry** (chosen) — over
   reusing `Modal`, and over extracting a shared `PickerPopup`.
   - *Rejected: `Modal position="bottom"`.* Its `responsive` prop defaults to
     `true` and below 640px **ignores `position`** and fills the screen — that is
     the full-screen overlay wearing a disguise; `title` is required, so a title
     bar sits where a grabber wants to be; and its surface props are Modal's, not
     the picker's `panelVariant` / `panelTone` / `panelCorner`, so "a glass field
     opens a glass popup" would quietly stop being true on the phone rung.
   - *Rejected: a shared `PickerPopup`.* The proper long-term shape, but it means
     first unifying three popups that have drifted, which rewrites the desktop
     render — the one thing the house rule forbids. Polish-pass material.
   - *Chosen:* under `isMobile` the portal wrapper the components already have
     (`fixed` + `style` from `useAnchoredPopupPosition`) takes a sheet style, the
     anchored hook's `style` is not read, and a scrim joins as a **sibling** of the
     popup root. Sibling, not child: all three already dismiss on a `pointerdown`
     outside `popupRef`, so a scrim outside the popup root dismisses through the
     handler that exists — no new listener, and no risk of the scrim swallowing a
     click that should have reached the field.
2. **`Done` dismisses; it never commits** (chosen) — over a staged selection.
   Multi selection stays live and controlled: `onMultiChange` fires on every tap,
   exactly as it does today. A draft state would fork the controlled contract of
   all three components for the sake of a button. In single-select there is no
   footer at all — a tap already commits and closes, so `Done` would be a lie.
3. **`VariablePicker` gets the sheet too, not the overlay** — one rung story for
   the family; its `w-[26rem]` / `max-w-[calc(100vw-2rem)]` are simply not read on
   this rung. (Open for review: its tabbed card is the one candidate for the
   full-screen overlay.) Its footer is a header **Close** — the control inserts one
   value and closes, so there is nothing to `Done`.
4. **One rung table, three aliases.** `PICKER_FORMATS`, `TAG_PICKER_FORMATS` and
   `VARIABLE_PICKER_FORMATS` are aliases of `COMPONENT_FORMATS` (the `STAT_CARD_FORMATS`
   / `GANTT_FORMATS` precedent), and a new internal
   `react/src/components/pickerFormat.ts` holds the rung *dressing* — row/search/pill
   classes, the sheet heights. The ladder itself stays in `common/theme`; only its
   meaning travels. One table is what stops three components drifting into three
   dialects of "thumb-sized".
5. **React only, Vue vocabulary-only** — the scope rule StatCard and Gantt followed.
   `vue/src/components/Picker.vue` is untouched.
6. **`SideMenu` needs no change.** `SideMenuSelectPicker` is
   `Omit<PickerProps, "className" | "fullWidth" | "fullHeight">`, so `format` reaches
   the embedded picker through the type it already publishes.

## Public API

```ts
// react/src/components/pickerFormat.ts  (internal, not exported from the barrel)
import { COMPONENT_FORMATS, type ComponentFormat } from "../theme";
export type PickerRung = {
  isMobile: boolean;
  isTablet: boolean;
  /** The option/group/create row. Mobile adds the thumb floor. */
  rowClass: string;
  searchRowClass: string;
  searchInputClass: string;
  /** Pills in the trigger before "+N", rung default only — see the chain below. */
  pillCap: number | undefined;
  /** Trigger floor; undefined on the two anchored rungs. */
  triggerFloor: string | undefined;
  /** Sheet-only. */
  sheet: { wrapperClass: string; listMaxHeight: string } | undefined;
};
export function pickPickerRung(format: ComponentFormat | undefined): PickerRung;
```

```ts
// react/src/components/Picker.tsx
import { COMPONENT_FORMATS, type ComponentFormat } from "../theme";
export const PICKER_FORMATS = COMPONENT_FORMATS;
export type PickerFormat = ComponentFormat;

interface PickerProps {
  /**
   * The view the control draws. `desktop` is today's field and anchored card;
   * `tablet` is the same card dressed tighter; `mobile` keeps the field with a
   * thumb-height floor and opens the card as a bottom sheet — full-bleed,
   * thumb-tall rows, sticky search. On that rung `dropdownWidth` and
   * `panelCorner` are ignored; everything else a caller pins still wins.
   * @default "desktop"
   */
  format?: PickerFormat;
}
```

`TagPicker.tsx` and `VariablePicker.tsx` gain the identical pair under their own
names (`TAG_PICKER_FORMATS` / `TagPickerFormat`, `VARIABLE_PICKER_FORMATS` /
`VariablePickerFormat`), and all three join `components/index.ts` beside their
existing unions. The `format` JSDoc names what each rung renders and what the
mobile rung ignores — the contract the ladder module asks a component to sign.

## The sheet

One shape, drawn by all three, from the rung table:

- **Wrapper** — `fixed inset-x-0 bottom-0 max-h-[72vh] overflow-hidden rounded-t-2xl`.
  The anchor hook is still called, and still gates the first paint (`!style &&
  "invisible opacity-0"`), but on this rung only one thing is read out of its
  `style`: `zIndex`. Position and width come from the sheet classes. Keeping the
  hook's z is what stops the sheet disagreeing with the rest of the kit's stack —
  the SideMenu popup floor included. The `data-slot="…-popup"` marker stays, so the
  docs fixtures keep their selectors.
- **Scrim** — a sibling inside the same portal: `fixed inset-0` at `zIndex - 1`,
  `bg-neutral-900/40` — `Modal`'s own overlay colour, so a sheet and a dialog dim the
  page behind them the same way. Clicking it is an outside click, which every component
  already treats as a dismiss — including `VariablePicker`, whose outside click
  *commits like a blur* while Escape reverts. The scrim is an outside click, so it
  commits; a phone user tapping away from a sheet means what a desktop user clicking
  away means.
- **Card** — `Panel` with the component's own `variant` / `tone` / `raisedSurface`,
  `padding="none"` and `corner="square"`: the wrapper clips the top radius, and
  bottom rounding on a sheet pinned to the edge of the screen only shows a gap.
- **Anatomy, top to bottom** — grabber (`h-1 w-9 rounded-full bg-black/15`,
  `aria-hidden`) → the card title row where the component has one (`VariablePicker`)
  → search + filter row (sticky, `text-base` input) → the list → the footer.
- **List** — the component's existing `ScrollArea`, capped at `56vh` from the rung
  table instead of the anchor hook's `computedMaxHeight`. Under the cap the sheet
  shrinks to its content: three items is a short sheet, not a 72vh box.
- **Rows** — the mobile floor is `min-h-11` added to the existing row class, so a
  subtitle row grows past it and a bare row still clears 44px. Group headers and the
  `allowCreate` row take the same floor.
- **Footer** — multi only: `Clear` (the existing `handleClearMulti`), the existing
  `kit.picker.selectedCount` line, and `Done`. Sticky, with
  `padding-bottom: env(safe-area-inset-bottom)` so the home indicator does not eat
  the button.
- **Copy** — five new keys, in all five built-ins (`en`/`es`/`fr`/`de`/`pt`), each in
  its own component's namespace so a component never reads another's bag:
  `kit.picker.done`, `kit.picker.sheet` ("Choose options" — the dialog's accessible
  name), `kit.tagpicker.done`, `kit.tagpicker.sheet`, `kit.variablepicker.sheet`. `Clear` and
  `selectedCount` already exist and are reused; `VariablePicker`'s header Close is the
  existing `variablepicker.close`. **Shared-file caution:** the five
  `common/i18n/builtIn/*.ts` files are dirty from the Gantt i18n work in flight, so
  these lines land inside the `picker` / `tagpicker` / `variablepicker` blocks and
  nowhere else.
- **Chrome** — `role="dialog"`, `aria-modal="true"`, `aria-label` from
  the `sheet` key above. Focus already lands in the search input on open in all
  three, Escape already closes, and the arrow ring is untouched. Background scroll is
  locked while the sheet is open by a new shared
  `react/src/hooks/useSheetScrollLock.ts` — one hook, three callers, so the phone
  page behind the scrim cannot be scrolled by a swipe that begins on the scrim.

## `VariableMenu` stays shared

`VariableMenu` is the card `VariablePicker`, `SmartInput` **and** `MarkdownEditor`
all mount. The rung reaches it as one additive prop, `sheet?: boolean`
`@default false`, which only `VariablePicker` ever sets: it swaps the card's radius
for the sheet's, caps the list at the rung's height, and lets the wrapper carry the
full-bleed width. `SmartInput` and `MarkdownEditor` never pass it and their cards
are byte-identical — the same guard the picker suites run for `format="desktop"`.

## Playground

Each of `pickerPlayground.ts`, `tagPickerPlayground.ts`,
`variablePickerPlayground.ts` gains the `Format` choice the StatCard playground
has — `Desktop` / `Tablet` / `Mobile` in the *surface* group — forwarded verbatim by
the props builder and omitted from the snippet at its default. `hintFor` gains one
note per rung, in the components' own voice: what the tablet rung tightens, and that
the sheet is the same list with new geometry rather than a poorer list.

Because a sheet is `fixed` to the viewport, on the `mobile` rung it opens at the
bottom of the *page*, not of the stage — which is how `Modal` already behaves in
these docs, and the fixtures already account for a popup that is a `document.body`
child rather than a stage child.

## Testing & docs

Per component (`Picker.test.tsx`, `TagPicker.test.tsx`, `VariablePicker.test.tsx`),
each rung gets its own `describe` — a rung nothing asserts does not exist:

- **mobile** — the popup carries the sheet classes and `role="dialog"`, the scrim is
  a sibling of the popup root, a scrim `pointerdown` closes; rows clear 44px
  (`min-h-11` on the row element); the search input is `text-base`; multi shows the
  `Clear · N selected · Done` footer and tapping `Done` closes **without** a second
  `onMultiChange` call (the commit-stays-live assertion); single shows no footer; the
  trigger carries the `min-h-11` floor.
- **tablet** — the anchored card keeps its position style, the search row wears the
  tighter class, and with five selected ids and no `maxPillsShown` the trigger shows
  two pills and `+3`.
- **desktop guard** — the same tree rendered with and without `format="desktop"`
  produces identical markup, and the mobile/tablet classes appear nowhere in it. The
  unpinned twin is the house idiom.
- `componentFormat.test.ts` gains `expect(PICKER_FORMATS).toBe(COMPONENT_FORMATS)`
  and its two siblings — identity, so a component cannot quietly fork the ladder.
- `VariableMenu` gets one case: `sheet` unset renders byte-identical to today
  (`SmartInput`'s card is the thing that must not move).
- Fixture docs: the `PropDoc` row for `format` on each of the three pages says what
  each rung draws, in the same words as the prop's JSDoc; preview tests gain a
  mobile case each.
