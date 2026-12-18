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
