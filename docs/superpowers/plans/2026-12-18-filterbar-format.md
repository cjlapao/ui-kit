# FilterBar — the format ladder: implementation plan

Date: 2026-12-18 · Spec: `docs/superpowers/specs/2026-12-18-filterbar-format-design.md`
Mode: targeted tests only (`npx vitest run <pattern>` from `react/`), never the full suite.

Build order is inside-out: the rung table and the resolution chain first, because the
tests assert against it; then the rung's two consumers (the control scale, the summary);
then the docs, which the ladder contract says must expose every rung.

## 1. The prop and the rung table — `react/src/components/FilterBar.tsx`

- Import `COMPONENT_FORMATS` / `ComponentFormat` from `../theme`.
- `export const FILTER_BAR_FORMATS = COMPONENT_FORMATS; export type FilterBarFormat = ComponentFormat;`
- `const FILTER_BAR_RUNGS: Record<ComponentFormat, { size: ControlSize; resultCount: boolean; skeletonBar: string }>`
  with `desktop`/`tablet` → `{ sm, true, "h-7" }`, `mobile` → `{ xs, false, "h-6" }`.
- `format?: FilterBarFormat` on the props, JSDoc naming each rung, what `mobile` leaves
  out, and what the rung does not reach (the popup).
- Destructure `format = "desktop"`, and **drop** the `= "md"` / `= size` / `= true`
  defaults from `size`, `buttonSize`, `showResultCount`.

*Verify:* `npx vitest run src/components/FilterBar.test.tsx -t "format"` (red until task 3).

## 2. The resolution chain, in one place

`const rung = FILTER_BAR_RUNGS[format];` then `controlSize`, `actionSize`, `menuSize`,
`resultCount` per the spec. Every downstream reader switches to the resolved value:
`actionStyle`, `SearchBar`, `FilterChips`, `FilterTextField`, `FilterMenuInput`, `Menu`.

*Verify:* existing suite still green except the two baselines named in task 4.

## 3. The two things the rung actually moves

- `resultCount` guards the summary span (and its divider, which lives inside it).
- `menuSize` is what `Menu` gets — `size ?? "md"`, so the rung never shrinks the popup
  and a pinned `size` still does.
- `data-fb-format={format}` on the root, beside `data-fb-overflow` / `data-fb-width`.
- `FilterBarSkeleton` takes the rung's `skeletonBar` height for its control-shaped bars.

*Verify:* `npx vitest run src/components/FilterBar.test.tsx`.

## 4. Component tests

`describe("format")` — one case per drawn rung, per the spec: `desktop` asserts the `sm`
tokens and the summary; `tablet` asserts class-list equality against `desktop`; `mobile`
asserts the `xs` tokens, the summary gone, `showResultCount={true}` bringing it back, a
pinned `size` outranking the rung on bar and popup, and the popup staying `md` at `xs`.
Move the two stale baselines: the search trigger's `p-2.5` → `p-2`, and any assertion that
reads the bar as `md`.

*Verify:* `npx vitest run src/components/FilterBar.test.tsx` and
`npx vitest run src/theme/componentFormat.test.ts -t "filterbar"` (the alias assertion).

## 5. Docs and playground — the ladder contract

- `filterBarPlayground.ts`: `format` choice (three rungs, labelled with what each draws,
  first in the `strip` group); `size` gains `Auto` and defaults to it with an `emit` that
  omits the prop; `showResultCount` becomes `Auto / Shown / Hidden`.
- `filterBarFixture.ts`: `formatOf`, `sizeOf` returning `ControlSize | undefined`,
  `showResultCountOf` returning `boolean | undefined`; `FilterBarPlayground.tsx` omits
  what is `undefined`.
- `filterBarStage.ts`: the caption names the view and the effective control scale; drop
  the "at the *size* rung" phrasing.
- `FilterBarPage.tsx`: the `PropDoc` row for `format` + the three default-owning rows.

*Verify:* `npx vitest run demo/src/kit-docs/components/filter-bar`.

## 6. Gate

`npm --prefix react run lint`, then the two suites together. Deviations get written back
into this plan, not silently.

## 7. What deviated, and why

- **`FilterBarSkeleton` grew a second prop.** The plan handed it the rung's `bar` height only; a
  rung that hides the summary must not paint the summary's placeholder either, or the loading
  strip is a bar-width taller than the finished one — the very jump the height exists to prevent.
  So `React.FC<{ bar: string; summary: boolean }>`, the trailing bar behind `{summary && …}`:
  seven bars on `desktop`/`tablet`, six on `mobile`.
- **The fixture gained `resultCountShownOf` and `effectiveSizeOf`** beside the planned
  `formatOf` / `sizeOf` / `showResultCountOf`. The caption has to say *which* half of the state
  silenced the summary — the caller or the view — and it cannot interrogate the component, so two
  readers answer that question separately.
- **`showResultCount` prints nothing at `auto`,** including on the one rung whose own answer is
  off: a reader who never touched the control pastes no prop. `Shown` prints `showResultCount`,
  `Hidden` prints `showResultCount={false}`. `size` behaves the same way behind its `Auto` head
  option, which is what lets the rung answer at all.
- **The tablet test compares two renders rather than one markup.** "Identical" is a claim about
  both rungs, so the test renders `desktop` and `tablet` from the same props and compares
  `innerHTML`, normalising only the two things that must differ — the `data-fb-format` value and
  the ids React mints per render (`_r_…`). Every other class, the summary, the chip badges have
  to match or the test is red.
- **A pinned `size` moves the chips too,** asserted at Badge's own `lg` box (`min-h-6`/`px-2`):
  `size` is the bar's single knob, so turning it turns everything the bar owns. `buttonSize`
  alone leaves the chips at the rung, which is the other half of the same claim.
- **Task 4's second baseline never appeared.** The search trigger's `p-2.5` → `p-2` was the only
  stale assertion; nothing else in the suite read the bar as `md`.
- **No other kit component moved with the new default** — checked, not assumed. `BacklogTable`
  passes `size="sm"` and `showResultCount={false}` outright (`BacklogTable.tsx:305-306`) and
  `MemoryFilterBar` defaults its own `size` to `"sm"` (`MemoryFilterBar.tsx:55`), so both draw
  what they drew before; the new default reaches only callers that never pinned. The
  `BacklogTable` and `knowledge` suites are green.
- **`FilterBarPage`'s older citations are stale and were left alone.** Verified against `HEAD`,
  they point at lines from an earlier revision of `FilterBar.tsx` — my insertion shifted the rest,
  but they were already adrift. Repairing all of them is its own task with its own review; every
  citation *this* task added (`269-281` the rung table, `327-334` the resolution, `678-689` the
  skeleton) was read off the file as it now stands.
- **`tsc -p demo/tsconfig.json` is dirty at baseline** — ten errors in the gantt, multi-toggle,
  radio and stat-tile pages, none in `filter-bar`. The gate for this task is
  `npm --prefix react run lint` clean plus no new demo errors in these files.
