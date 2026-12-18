# Implementation plan — MultiProgressBar: a scrolling legend with Load more

Spec: `docs/superpowers/specs/2026-12-10-multi-progress-bar-legend-scroll-load-more-design.md` (committed `2cd51ed5`)
Branch: `main` (`ui-kit`). Package: `react/` + `react/demo/` (additive only). Vue untouched.

## Ground rules

- `maxVisibleLabels` off means **byte-identical markup** to today: no wrapper `<div>`, no
  `ScrollArea`, no button, no measurement. That is the contract the existing 21 tests guard.
- The mechanism is the kit's own, not a new one: `frozenMaxPx` measured once from the first
  page's natural height, `ScrollArea` `variant="hover" horizontal={false}` with the cap on the
  frame, `Button size="xs" variant="link"` — all as
  `react/src/components/WorkflowTracker/WorkflowTimeline.tsx:112-441` already does.
- No new Tailwind classes beyond what the kit already emits (`gap-1.5`, `flex flex-col`,
  `overscroll-contain`); no safelist work, verified by running the theme/safelist tests.
- No i18n keys. The two button labels are prop defaults, hard-coded, joining `ENGLISH_ONLY`.
- Commit by explicit pathspec only — never `git add -A`.

## Deviations from the spec, and why

- The button row is `flex` inside a `flex flex-col gap-1.5` wrapper, not `mt-1.5 flex` —
  the wrapper's gap already separates frame from button, and `mt-1.5` on top of it would
  double the spacing.

## Task 1 — `react/src/components/MultiProgressBar.tsx`

- [x] `useId`/`useLayoutEffect` added to the React import; `ScrollArea` and `Button` imported
      beside `EmptyState` (both default exports; `Button` already reaches this file through
      `EmptyState`, so no new cycle).
- [x] Props: `maxVisibleLabels?: number`, `loadMoreLabel = "Load more"`,
      `showLessLabel = "Show less"` — destructured defaults so `undefined` takes the default and
      `""` prints nothing.
- [x] State/refs beside the existing `hoveredKey`/`tooltip`: `visibleCount`
      (`useState(maxVisibleLabels ?? 0)`), `frozenMaxPx`, `listRef`, `viewportRef`, `capRef`,
      `listId = useId()`.
- [x] `capped = maxVisibleLabels != null && maxVisibleLabels > 0 && totalRows > maxVisibleLabels`;
      `shownCount = capped ? min(visibleCount, totalRows) : totalRows`; `hasMore`.
- [x] Re-cap effect on `capRef` (`[maxVisibleLabels, totalRows]`) resets `visibleCount` to the
      new first page; the freeze effect reads `listRef.current.offsetHeight` while `capped`,
      only while the list is standing at exactly the first page, and only when the height is
      non-zero. (As shipped — see "What the tests found on the way" for why it is not the
      measure-once-and-clear version first written here.)
- [x] The `<ol>` gains `ref` + `id` (id only when capped) and renders
      `capped ? resolvedSeries.slice(0, shownCount) : resolvedSeries` — rows themselves unchanged.
- [x] `legend` = capped ? wrapper(`ScrollArea` + button row) : the bare `<ol>`. Button carries
      `aria-expanded={!hasMore}`, `aria-controls`, and either reveals
      `+maxVisibleLabels` (clamped) or folds to the first page with `viewportRef.scrollTop = 0`.

## Task 2 — `MultiProgressBar.test.tsx`: the cap's contract

- [x] Off by default: no cap → all rows, no `[data-slot="scrollarea"]`, no button; the same for
      a cap ≥ the row count and for `{0}` / `{-1}`.
- [x] Capped: 10 series at `{4}` → 4 `<li>`, "Load more", `aria-expanded="false"`, the button
      outside both the frame and the `<ol>`.
- [x] Paging: 4 → 8 → 10 → "Show less" (`aria-expanded="true"`) → 4.
- [x] Frozen box: `offsetHeight` stubbed to 64 → the frame carries `max-height: 64px`, the `<ol>`
      does not, and a reveal does not change it.
- [x] Scroll kept: `scrollTop = 30` survives a reveal; Show less returns it to `0`.
- [x] Re-cap `{4}` → `{2}`; growth 10 → 12 keeps the revealed rows and offers the rest, uncapped
      growth renders all 12.
- [x] `showLabels={false}` / `hideLegend` → no legend and no button; `loading` / `error` / `empty`
      unchanged.

## Task 3 — Docs page and playground (`react/demo/src/kit-docs/components/multi-progress-bar/`)

- [x] `examples/LongLegend.tsx` — a 12-series breakdown at `maxVisibleLabels={4}`; card in
      `MultiProgressBarPage.tsx` with `?raw` code.
- [x] `multiProgressBarFixture.tsx` — three `METER_TABLES` rows; `KIT_COPY.loadMore` /
      `.showLess` + two `ENGLISH_ONLY` entries; excerpts for the new source lines; the
      translation section counts six strings.
- [x] `multiProgressBarPlayground.ts` — `maxVisibleLabels` number field in the `legend` group,
      printed by `multiProgressBarCode` when set above 0; `MultiProgressBarPlayground.tsx`
      forwards it.
- [x] `multiProgressBarPreview.test.tsx` — `MeterFacts` gains `capped` / `visibleRows` /
      `buttonLabel`, in the end a single `cap: LegendCapFact` — `windowed`, `control`,
      `expanded`, `controls`, `maxHeight` — compared by `sameFacts`, read by `meterFactsOf`,
      named by `EMPTY_FACTS`, `captionOf` and `factRowsOf`.
- [x] `multiProgressBarSnippet.test.ts` — asserts the new source lines and labels are still there.

## What the tests found on the way

Two defects the design did not anticipate, both caught by tests written for this feature:

1. **The first page arrived a frame late.** `visibleCount` is state seeded at mount, so a cap
   that lands on a mounted bar (the playground knob) reached the render before the effect that
   seeds it — one painted frame of an empty `<ol>` under a Load more button. Fixed by owing the
   first page its rows in the render itself: `shownCount` reads
   `min(max(visibleCount, firstPage), totalRows)`. The docs stage is the test that sees it,
   because it reads the DOM from a parent effect in the same commit.
2. **The freeze could be cancelled, and could measure the wrong page.** Clearing `frozenMaxPx`
   in the re-cap effect raced the layout effect that had just set it, leaving the window
   uncapped for good; and a frame still holding the reader's wider page measured a window a
   row too tall. The freeze now keys off what is standing in the list — it only caches a
   height while `list.children.length === firstPage` — and re-runs when the cap or the page
   size moves instead of being reset to null.

## Verification

`vitest run` on `MultiProgressBar.test.tsx`, both multi-progress-bar docs suites, plus the
ScrollArea and theme/safelist suites the change leans on; `tsc --noEmit`; `eslint src`.
