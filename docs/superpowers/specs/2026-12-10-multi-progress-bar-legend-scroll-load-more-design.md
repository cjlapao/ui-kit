# MultiProgressBar: a scrolling legend with Load more

**Date:** 2026-12-10 · **Component:** `@cjlapao/ui-kit` MultiProgressBar (React only)
**Status:** approved by the caller, implementation follows this spec

## The problem

The legend renders every series, always. [`MultiProgressBar.tsx:235-294`](../../react/src/components/MultiProgressBar.tsx)
maps `resolvedSeries` in full into an `<ol>` that is either a wrapping row or a column, with no
cap of any kind — so a 40-way breakdown pushes 40 rows of chips under the bar, and on a vertical
bar ([`:404-416`](../../react/src/components/MultiProgressBar.tsx)) the 40-row column stands
beside a 200px track. There is no way to say "open with four rows and let me read into the rest".

What is wanted is a legend that **opens at four rows**, keeps the bar and its four rows exactly
where they are, and hands the rest to a **Load more** that reveals it **four at a time** inside a
scroll area — the button's own height never eating one of the four.

The kit already has this exact shape, twice over, in WorkflowTracker's nested sub-step box:
[`WorkflowTimeline.tsx:112-441`](../../react/src/components/WorkflowTracker/WorkflowTimeline.tsx)
freezes the box at the measured height of the first page (`frozenMaxPx`, `:138` and
`:163-167`) and reveals `+maxVisible` per click with a `Button size="xs" variant="link"`,
Show less folding back to the first page (`:379-411`). This spec mirrors that mechanism rather
than inventing one; where it deliberately differs, the difference is called out.

## Behaviour wanted

Opt-in, and invisible when off. `maxVisibleLabels={4}` on a bar with 4 series or fewer is
**exactly today's markup**: no wrapper, no scroll area, no button, no measurement.

On a legend with more rows than the cap:

1. Only the first `maxVisibleLabels` rows render, **in series order** — the head, not the tail.
   (The sub-step box defaults to the tail because a live run's newest rows are the point; a
   breakdown's first slice is the biggest and the point, so this one opens at the head.)
2. The list sits inside the kit's `ScrollArea`, whose frame is capped at the height **those first
   four rows measured when they were the whole list**. Frozen once, from layout, before the cap
   is applied.
3. **Load more** sits *below the frame, outside it* — a sibling, not a row — so the four-item
   height is the four items' alone, and the button is free to be its own height. One click adds
   `min(maxVisibleLabels, remaining)` rows.
4. The click moves **nothing**: the frame's height is already the frozen one, so revealing rows
   neither grows the box nor touches `scrollTop`. The reader keeps the position they were reading
   at, and the thumb growing is the confirmation. (Chosen over auto-scrolling the new page into
   view: nothing should jump under a pointer that just clicked.)
5. Once every row is in, the same control reads **Show less** and returns to the first page,
   `scrollTop` back to `0` — the rows under it vanished, so a stale offset would land the reader
   on the tail of four rows they can already see.
6. Hover dimming, the cursor tooltip, `showPercent`, per-series icons, `labelPosition`,
   `labelOrientation` and the vertical track all keep working: this wraps the `<ol>`, it does not
   change a row.

The cap is "the space the first four chips took", which is also how it behaves when the legend
wraps horizontally (`labelOrientation="horizontal"`, the default): four chips that fit on one
line make a one-row window, and expanding fills that window with however many chips wrap into it.
No row counting, no JS measuring per row — the collapsed block *is* the measure.

## API

```ts
export interface MultiProgressBarProps {
  /** Legend rows rendered before Load more. Off unless a positive number below
   * `series.length`; also the page the button reveals at a time. */
  maxVisibleLabels?: number;
  /** @default "Load more" */
  loadMoreLabel?: string;
  /** @default "Show less" */
  showLessLabel?: string;
}
```

Three props, no object, no page-size knob: the page **is** the cap, so one number says both
"how many are open" and "how many each click brings" — the same rule the sub-step box runs
(`WorkflowTimeline.tsx:390`). A `labelPageSize` is deferred until someone needs a page that is
not the cap.

The two labels are **hard-coded English defaults, not i18n keys**, because this component has no
catalog namespace and the docs page proves it (`"no translation module"`, and the snippet test
asserts `kit.multiProgressBar` is `NEVER_TRANSLATED`). Adding a namespace for one button would
contradict the page that documents its absence; a caller who needs another language passes the
two props. They join `ENGLISH_ONLY` in the fixture, which is where the docs test learns what the
source is allowed to print.

The sub-step box counts what its button will add ("Show 10 more"); this one does not. On a
hundred-row run the count is the only clue to the size of the fold; on a legend the page is four
chips and the number answers a question nobody is asking. Plain labels, and `aria-expanded` +
`aria-controls` on the button carry the state to a screen reader — the standard mechanism, no
invented sentence.

## Mechanism

Inside `MultiProgressBar`, next to the existing legend block — no new file, the component is 508
lines and the block is one `useState`, two refs, two layout effects and a wrapper.

```
capped        = maxVisibleLabels is a positive number && series.length > maxVisibleLabels
shownCount    = capped ? min(visibleCount, series.length) : series.length
visibleSeries = resolvedSeries.slice(0, shownCount)       // useState(maxVisibleLabels ?? 0)
hasMore       = capped && shownCount < series.length
```

`capped` decides whether the slice applies at all, so an **uncapped** legend — the default — can
never be clipped by a stale `visibleCount`: a bar that grows from 10 series to 40 after mount
renders all 40, exactly as it does today. The number in state is only consulted once there is a
cap to honour.

- **Freeze.** `useLayoutEffect`, guarded by `!capped || frozenMaxPx != null`: read
  `listRef.current?.offsetHeight`, store it only when `> 0` — an element with no layout has no
  height worth caching. Same contract, same guard, same timing as `frozenMaxPx`.
- **Apply.** `frozenMaxPx != null ? { maxHeight: frozenMaxPx } : undefined` on the `ScrollArea`
  frame. In jsdom `offsetHeight` is always `0`, so the cap simply never applies and the tests
  exercise the slice, the button and the structure; one test stubs `offsetHeight` to prove the
  cap lands on the **frame** and not on the `<ol>`.
- **Re-cap when the caller moves the number** (a playground knob): a `capRef` compares
  `maxVisibleLabels` to what it last saw and, on change, resets `visibleCount` to the new first
  page and clears `frozenMaxPx` so the new page is measured. Dependencies `[maxVisibleLabels,
  series.length]`, exactly the sub-step box's `:146-156`.
- **Series shrink** below `shownCount` clamps through `min()`; growth never re-folds what the
  reader already asked to see.
- **Scroll.** No effect writes `scrollTop` on reveal — the deliberate absence, and a test that
  pins it. Collapse (Show less) writes `scrollTop = 0` through `ScrollArea`'s forwarded
  `viewportRef`.
- **ScrollArea** as the sub-step box uses it: `variant="hover"`, `horizontal={false}` (the legend
  wraps, it never overflows sideways, so no horizontal bar is ever honest), and
  `viewportClassName="overscroll-contain"` so a wheel at the end of a long legend does not chain
  into the page. `gutter` stays on: the thumb must not sit on a chip. No `mask` — the box has a
  thumb, and the precedent has no fade.
- **Structure**, only while capped; uncapped renders the current `<ol>` untouched:

  ```
  <div class="flex flex-col gap-1.5">           ← one child of the bar/legend flex, so
    <ScrollArea … style={{ maxHeight }}>        ←   labelPosition's flex-col-reverse flips
      <ol aria-label="Breakdown" id=…>…rows…</ol>   the pair as a unit, as it flips today
    </ScrollArea>
    <div class="mt-1.5 flex">                   ← start-aligned: a legend under a bar has a
      <Button size="xs" variant="link"          ←   left edge to answer to, unlike the centred
        aria-expanded aria-controls>            ←   control inside a narrow step row
        {hasMore ? loadMoreLabel : showLessLabel}
      </Button>
    </div>
  </div>
  ```

- `loadMoreLabel` / `showLessLabel` fall back **only** on `undefined`: `""` is honoured as "print
  nothing", which is how `emptyMessage` and friends already read a cleared field.
- `loading` / `error` / `empty` are untouched: the skeleton is not a data list, so it keeps
  painting one chip per series.

## Files

| File | Change |
| --- | --- |
| `react/src/components/MultiProgressBar.tsx` | the three props, `capped`, `visibleCount`/`shownCount`, `frozenMaxPx`, `capRef`, the `ScrollArea` + button wrapper |
| `react/src/components/MultiProgressBar.test.tsx` | the cap's behaviour (below) |
| `.../multi-progress-bar/examples/LongLegend.tsx` | new — ~12 series at `maxVisibleLabels={4}`, the card's Code view |
| `.../multi-progress-bar/MultiProgressBarPage.tsx` | the example card; the translation section says six strings, not four |
| `.../multi-progress-bar/multiProgressBarFixture.tsx` | `maxVisibleLabels`, `loadMoreLabel`, `showLessLabel` rows in `METER_TABLES`; two `KIT_COPY` strings + `ENGLISH_ONLY` entries; excerpts for the new source lines |
| `.../multi-progress-bar/multiProgressBarPlayground.ts` | `maxVisibleLabels` number field in the `legend` group, printed by the Code view |
| `.../multi-progress-bar/MultiProgressBarPlayground.tsx` | passes the knob through |
| `.../multi-progress-bar/multiProgressBarPreview.test.tsx` | `MeterFacts` gains the cap (`capped`, visible rows, button label) + `sameFacts` |
| `.../multi-progress-bar/multiProgressBarSnippet.test.ts` | excerpts and English strings the new source must still print |

`vue/src/components/MultiProgressBar.vue` is **not** touched. It has no `labelOrientation`, no
`showLabels`, no states and no `ScrollArea` counterpart — a 314-line simpler sibling used by
`StatGraphTile.vue` — so the parity gap stays a component gap, the way the ActivityFeed accent
bar's stayed a `Panel` gap. The playground's five-series capsules already beat a cap of four, so
the knob has something to bite without extending `SERIES_POOL`; the long breakdown lives in the
example card.

## Acceptance

- **Off by default:** no `maxVisibleLabels` → all rows, no `role="scrollbar"` element, no button.
  `maxVisibleLabels={4}` over 4 series (and over `{0}`, `{-1}`, `undefined`) → the same.
- **Capped:** 10 series at `{4}` → 4 `<li>`, a "Load more" button, `aria-expanded="false"`, and
  the button is **not** inside the `ScrollArea` frame nor inside the `<ol>`.
- **Paging:** click → 8 rows; click → 10 rows, the label flips to "Show less",
  `aria-expanded="true"`; click → back to 4.
- **Frozen box:** with `offsetHeight` stubbed to 64, the frame carries `max-height: 64px` and the
  `<ol>` does not; the height is unchanged by a reveal.
- **Scroll kept:** `scrollTop = 30` before a reveal → `30` after it; Show less → `0`.
- **Re-cap:** rerender `{4}` → `{2}` → back to 2 rows and the label reads "Load more".
- **Growth:** 10 series at `{4}` fully revealed, rerendered with 12 → the 10 the reader asked for
  stay on screen and the button offers the remaining 2; the same growth with **no** cap renders
  all 12.
- **Untouched:** `showLabels={false}` / `hideLegend` → no legend, no button; `loading`, `error`
  and `empty` render as today; the existing 21 component tests, the docs snippet/preview tests,
  `tsc` and `eslint src` stay green.
