# Plan — StatCard: the mobile row's word on its own line

Spec: `docs/superpowers/specs/2026-12-20-statcard-mobile-label-stacking-design.md`

## Task 1 — the prop and the row

`react/src/components/StatCard.tsx`

- Add `STAT_CARD_LABEL_LAYOUTS = ["inline", "stacked"]` + `StatCardLabelLayout`
  next to `STAT_CARD_ICON_PLACEMENTS`, with the JSDoc the spec carries.
- Add `labelLayout?: StatCardLabelLayout` to `StatCardProps`, documented with
  what each value draws and that the stack ignores it; destructure it at
  `"inline"`.
- Pull the row's value and label spans out as `valueNode` / `labelNode` consts;
  `mobileRow` composes either the single line (today's markup, unchanged) or the
  `flex-col gap-1` column whose first line is glyph + figure and whose second is
  the word.
- `mobileSkeleton` takes the same shape when stacked: the word bar drops to the
  second line. The error branch keeps the single line.

Verify: `npx tsc --noEmit` clean on the package (via lint, Task 6).

## Task 2 — the barrel

`react/src/components/index.ts` — export `STAT_CARD_LABEL_LAYOUTS` and
`StatCardLabelLayout` beside the card's other unions.

Verify: `statCardSnippet.test.ts`'s "prints only props the component declares"
and the union assertions still pass.

## Task 3 — component tests

`react/src/components/StatCard.test.tsx`, mobile describe:

- stacked puts the word on its own line, first line holds glyph + figure only;
- omitted `labelLayout` is byte-identical to `"inline"`, and `"inline"` is
  byte-identical to today's row;
- `desktop` and `tablet` render byte-identically with the prop set;
- the stacked skeleton is two lines, three pulses;
- the error row stays one line.

Verify: `TMPDIR=$PWD/.tmp npx vitest run StatCard.test --coverage.enabled=false`.

## Task 4 — the playground

`react/demo/src/kit-docs/components/stat-card/statCardPlayground.ts`

- `mobileOf` predicate; a `labelLayout` choice in `SURFACE_FIELDS` after
  `format`, `when: mobileOf`, options labelled for what they draw.
- `statPropsOf` passes `labelLayout` only to the row (undefined off the row, so
  the snippet never prints a prop that does nothing).
- The mobile hint gains the sentence about what the second line buys.

Verify: `TMPDIR=$PWD/.tmp npx vitest run statCard --coverage.enabled=false`.

## Task 5 — the docs page

- `statCardFixture.tsx`: a `labelLayout` row in the surface table, after
  `format`.
- `examples/MobileStacked.tsx`: two narrow cards, labels long enough to have
  truncated inline, one toned.
- `StatCardPage.tsx`: import + `ExampleCard` for the new example.
- `statCardSnippet.test.ts`: the new example in `EXAMPLES` (18 → 19), a `MATRIX`
  entry `{ format: "mobile", labelLayout: "stacked" }`, and an assertion that the
  control offers exactly `STAT_CARD_LABEL_LAYOUTS`.

Verify: the focused `statCard` run above, plus `statCardPreview.test.tsx`.

## Task 6 — gates

- `TMPDIR=$PWD/.tmp npx vitest run StatCard statCard --coverage.enabled=false`
  from `react/`.
- `npm --prefix react run lint` (tsc + eslint).
- Commit by explicit pathspec: the spec, this plan, the component, the barrel,
  both test files, the playground schema, the fixture, the page, the example.

## Deviations

- **The row's class list is spelled out per shape, not layered.** The base is
  `"flex min-w-0"` and each branch carries its own tail, so the row that was
  always drawn here still renders from the identical string —
  `flex min-w-0 items-center gap-2 leading-none` — and the byte-identical test
  holds. The same applies to the skeleton, which never had `leading-none` and
  still does not.
- **The stacked test's selector names the row, not just any column.** Panel's own
  body is a `flex-col` too, so `stackedRowOf` matches
  `[class*="flex min-w-0"][class*="flex-col"]` — `min-w-0` being the row's own
  contribution, the thing that lets its word truncate at all.
- **The stacked skeleton's word bar *is* the second line**, so its pulse is
  asserted on the element rather than counted among descendants.
- The example draws on the `HandUp` and `Blocked` glyphs, so the pair reads as the
  two rows a review queue actually shows.
