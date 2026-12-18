# FilterBar — the format ladder: a rung that decides how big the bar is

Date: 2026-12-18 · Component: `react/src/components/FilterBar.tsx`
Predecessors: `2026-12-15-component-format-design.md` (the ladder),
`2026-12-15-statcard-mobile-format-design.md` (the worked example),
`2026-12-16-picker-formats.md` (the `??` mechanism),
`2026-12-14-filter-bar-condensed-default-design.md` (the bar's last default move).
Companion plan: `docs/superpowers/plans/2026-12-18-filterbar-format.md`.

## Why

The bar has one scale knob, `size`, and it defaults to `md`: 44px-tall controls with a
14px label. On a desktop that is a bar shouting over the table it filters; on a phone it
is three controls and a summary that will not fit beside the chips. The same bar is
expected to serve both, and today it serves neither without the caller doing the
arithmetic — a consumer writing a phone screen has to know that `size="xs"` is also
supposed to drop the `3 of 11 devices` line, and passes both props.

The kit already has the vocabulary for "the same thing, wearing less": `ComponentFormat`,
the ladder in `common/theme/ComponentFormat.ts`, spoken by `StatCard`, the Gantt, the
TaskBoard, the pickers and `ContentHeader`. `FilterBar` is the bar in the app chrome that
has no rung at all. This gives it one.

## The rule

One prop, three rungs, and the rung only ever moves a **default**:

| rung      | the bar's controls | filtered/total summary | the Add-filter popup | skeleton bars |
| --------- | ------------------ | ---------------------- | -------------------- | ------------- |
| `desktop` | `sm`               | shown                  | `md` rows            | `h-7`         |
| `tablet`  | `sm`               | shown                  | `md` rows            | `h-7`         |
| `mobile`  | `xs`               | **hidden**             | `md` rows            | `h-6`         |

Nothing is dropped and no prop loses meaning. `desktop` and `tablet` draw the same view —
that is the rung's claim, and `tablet`'s test asserts it as class-list equality against
the `desktop` render rather than trusting the table. `mobile` is the same parts one rung
tighter, with the summary left out.

## Public API

```ts
// react/src/components/FilterBar.tsx
import { COMPONENT_FORMATS, type ComponentFormat } from "../theme";
export const FILTER_BAR_FORMATS = COMPONENT_FORMATS;
export type FilterBarFormat = ComponentFormat;

interface FilterBarProps {
  /**
   * The view the bar draws. `desktop` and `tablet` are one composition: every
   * control at `sm`, the summary shown. `mobile` keeps every part — search,
   * chips, inline fields, actions — at `xs`, and leaves the filtered/total
   * summary out. The Add-filter popup is not a bar control and keeps its
   * roomy `md` rows whatever the rung; pin `size` and it follows, as it does
   * today. An explicit `size`, `buttonSize` or `showResultCount` wins on
   * every rung.
   * @default "desktop"
   */
  format?: FilterBarFormat;
}
```

`FILTER_BAR_FORMATS` and `FilterBarFormat` join `react/src/components/index.ts` beside
the other `FilterBar*` exports, and the table is an alias of `COMPONENT_FORMATS` — the
`STAT_CARD_FORMATS` / `PICKER_FORMATS` precedent. No rung is invented, no private union.

## The mechanism

`size`, `buttonSize` and `showResultCount` lose their destructuring defaults. With
`size = "md"` in the parameter list, "the caller said `md`" and "nobody said anything"
are the same value by the time the render runs, and the rung can never see the
difference — the hazard `2026-12-16-picker-formats.md` names for `maxPillsShown`. Each
is resolved in one place instead:

```ts
const rung = FILTER_BAR_RUNGS[format];
const controlSize = size ?? rung.size;            // search, chips, inline fields, buttons
const actionSize = buttonSize ?? controlSize;     // today's `buttonSize = size`, same meaning
const menuSize = size ?? "md";                    // the popup: caller ▸ roomy, never the rung
const resultCount = showResultCount ?? rung.resultCount;
```

`FILTER_BAR_RUNGS` is a module-level `Record<ComponentFormat, {…}>` read once at the top
of the render — the `ContentHeader.FORMAT_CLASSES` idiom. A separate `filterBarFormat.ts`
(the picker idiom) stays unbuilt: that file exists because three components read one
table, and two fields do not earn a module of their own. It is the first thing to extract
if the rung grows.

`data-fb-format={format}` lands on the root beside `data-fb-overflow` and `data-fb-width`
— the `ContentHeader` `data-format` hook — so the tests and the `.qa` scripts read the
attribute instead of parsing class lists.

### The popup is not a bar control

The rung moves the bar, and stops at the popup's edge. `Menu`'s `size` drives its row
scale, so a naive `size={controlSize}` would hand a thumb-tapped checkbox list 24px rows
on the very rung where a thumb is doing the tapping. The pickers' `mobile` rung went the
other way for the same reason — thumb floors, not shrinks — so the ladder here reads
`size ?? "md"` for the popup: the rung alone cannot shrink it, and a caller who pins
`size="lg"` still gets an lg popup exactly as today.

### The skeleton follows the rung

`FilterBarSkeleton` draws its pieces at fixed `h-7` heights, chosen to sit inside a
44px `md` strip. The promise attached to that is "same shape either way, nothing jumps
when results land" — and a 28px bar standing in for 24px `xs` controls breaks it
upwards. The rung carries one more field, `skeletonBar`, `h-7` on the two roomy rungs
and `h-6` on `mobile`; the collapsed-search capsule keeps its `2.5rem` footprint, which
is the `.fb-search` min-width and is wider than an `xs` icon button anyway.

## What moves for existing consumers

Every bar that does not pin `size` gets smaller controls: search field, chips, inline
text fields, Add filter, Clear all, Back / Clear / Done and the search trigger all go
`md` → `sm` — 14px/44px to 12px/36px, glyphs 24px to 20px. The popup does not move, and
`format` is otherwise additive.

This is the one place the house's byte-identical rule is deliberately spent, and it was
approved as such: `sm` is the bar's default, not `desktop`'s costume. Two baselines in
`FilterBar.test.tsx` read the old scale and move with it — the search trigger's
`p-2.5` (md `iconOnly`) becomes `p-2` (sm), and the `size="md"` playground fields gain an
`Auto — the rung decides` head option, because a control pinned at `md` would leave the
rung's answer unreachable in the docs.

## Tests, docs, playground

A playground control exposes every rung; a test covers every drawn rung.

- **`FilterBar.test.tsx`** gains `describe("format")`, one case per rung. `desktop`
  asserts the `sm` tokens on the actions, the search trigger and the chip badge, and the
  summary present. `tablet` renders the same props as `desktop` and asserts the two class
  lists are equal — that is exactly what "same as desktop" claims. `mobile` asserts the
  `xs` tokens, the summary absent, and that `showResultCount` brings it back; plus that a
  pinned `size` outranks the rung on the bar *and* in the popup, and that the popup keeps
  `md` rows while the bar is `xs`. The root carries `data-fb-format` on all three.
- **The playground** (`filterBarPlayground.ts` / `filterBarFixture.ts` /
  `FilterBarPlayground.tsx`): a `format` choice with all three rungs, labelled with what
  each draws; `size` gains the house `Auto` head option (value `""`, omitted from the
  snippet through `emit`); `showResultCount` becomes a three-state `Auto / Shown / Hidden`
  choice, because `kind: "toggle"` cannot hold "unset" and the mobile default would
  otherwise be unsayable in the docs.
- **The stage caption** (`filterBarStage.ts`) names the view and the *effective* scale,
  and stops calling the control scale a "rung" in its own sentence — two ladders in one
  line is how a caption starts lying.
- **`FilterBarPage.tsx`** gains the `PropDoc` row for `format`, which says per rung what
  renders and what the rung does not reach (the popup), and the `size` / `buttonSize` /
  `showResultCount` rows say the rung owns their defaults now.

## Out of scope

- **Vue.** No `FilterBar` exists in `vue/src/components`, so there is nothing to give a
  rung — same scope rule as StatCard, the Gantt and the pickers.
- **A bottom sheet for the popup.** The pickers have one; a filter popup that stays an
  anchored card at `md` rows is usable on a phone, and a sheet is a second design.
- **`filtersOverflow` / `fullWidth` interacting with the rung.** Those are the caller's
  footprint decisions already, and orthogonal: a narrow bar is a narrow bar at any rung.
