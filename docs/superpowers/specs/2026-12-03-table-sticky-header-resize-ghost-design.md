# Sticky header cell leaks the scrolled-under column's resize handle

Date: 2026-12-03
Area: `react/src/components/Table.tsx` — pinned column header cells with `resizableColumns`
Status: approved (containment on every header cell)

## Report

> if we have a sticky column and horizontal scroll and resizable columns we can see the
> resizable vertical line on the sticky header column, see screenshots

Screenshot: dark `tonal rose` *Service ledger*, grouped by region, `SERVICE` pinned. Inside
the pinned header cell — a ~305px box whose own tone is the header tone — sit two foreign
resize grips (rounded square + `...` dots) and three 1px vertical lines, at page x≈318, 403,
453, 470, 493. The pinned box runs ~195..500; `CHAN` starts ~543. Body rows are clean; the
header is not.

## Reproduction

`.qa/table-resize-ghost-pixel-qa.mjs` drives the playground exactly as a reader does —
Surface `tonal`, Tone `rose`, Group by none, `Offer the pin menu`, `Let columns be dragged
wider`, `Give Service a starting width`, then pins **Service** from the *Configure sticky
columns* popup — scrolls the ledger 420px, and sweeps the pinned header cell's box 4px at a
time.

It does not trust `elementsFromPoint` for the verdict. Hit-test order lists elements painted
*over* as well as elements painted *under*, so it cannot answer the only question that
matters — what the eye receives. Instead each foreign layer is hidden with
`visibility: hidden` (no reflow) and the pinned region is re-photographed; identical PNG
bytes mean the layer contributed nothing to the render. Four layers fail that test:

```
VISIBLE th#2 REGION   th   [bg-rose-50.dark:bg-rose-950.border-rose-200]   at x=4
VISIBLE th#2 REGION   div  [w-px.bg-neutral-300.dark:bg-neutral-600]       at x=108
VISIBLE th#3 CHANNEL  th   [bg-rose-50.dark:bg-rose-950.border-rose-200]   at x=116
VISIBLE th#3 CHANNEL  div  [w-px.bg-neutral-300.dark:bg-neutral-600]       at x=252
covered th#2/#3       button [w-7.bg-slate-50.dark:bg-slate-500/10]        (genuinely hidden)
```

The `w-px bg-neutral-300 dark:bg-neutral-600` divs are the handle's centred 1px line — the
lines in the report. `.qa/ghost-card-top.png` shows the reader's view, matches the screenshot.

## Root cause

The header cell is only positioned when its column is resizable:

```tsx
// Table.tsx:2660
isResizable && "relative",
```

Inside it lives the resize handle:

```tsx
// Table.tsx:2752
<div className="group/rh absolute inset-y-0 right-0 z-10 flex w-2 cursor-col-resize …">
  <div className="h-1/2 w-px bg-neutral-300 dark:bg-neutral-600 …" />
```

A `position: relative` element with `z-index: auto` does **not** create a stacking context.
So the handle's `z-10` does not compete inside its own cell: it joins the nearest ancestor
stacking context — `div.relative.z-10` above the table — where the pinned `<th>`'s own `z-10`
(Table.tsx:2656) also lives. Equal z-index, so tree order decides: the pinned cell is the
first child of the row, REGION and CHANNEL come later, and later paints on top. The columns
scrolled beneath therefore draw their handles over the pin.

Two measurements pin the mechanism down:

- Painting the pinned cell's background fuchsia leaves the ghost lines at `rgb(82,82,82)` —
  they are not sitting under its background, they are in a higher layer. The `...` grip, by
  contrast, *is* covered, which is why grips read fainter than lines in the report.
- Setting `isolation: isolate` on the header cells in the live page takes the harness from
  4 visible layers to 0.

Why the body is clean and why `stickyHeader` is immune: the handles exist only in the header
(the body renders none), and pinned data cells already carry `isolation: isolate` through
`.ui-table-sticky-cell` (styles.css:1626). With `stickyHeader` on, the pinned header cell is
`z-30`, which outranks the handle's `z-10`, so the tie never happens. The defect needs
pinned column + horizontal scroll + `resizableColumns` + no sticky header — precisely the
report.

## Options

**A. Contain the leak — `isolate` on every header cell.** The same containment
`.ui-table-sticky-cell` already gives data cells, applied where the leak is. A subtraction of
an escape route, in the shape of the two accepted fixes before it (`bg-transparent` defaults
in `5dc26130`, dropping `bg-inherit` in `118e96dd`). Costs nothing visually: header cells are
already `overflow-hidden`, so nothing could escape their box anyway; isolation only stops
their children from joining a *shared* paint layer.

**B. Out-paint it — raise pinned header cells to `z-20`/`z-40`.** Works until the next
positioned child appears in a neighbour cell, and the numbers are invisible to everyone who
touches this file later. It also crowds the `z-30` drag guide (Table.tsx:2507), which is
meant to stay above the header while dragging.

**C. Give pinned `<th>` the full `ui-table-sticky-cell` treatment** — isolation plus the
`::before`/`::after` backing. Symmetrical, but it bolts `background-color: inherit`
pseudo-layers onto header cells that today paint their tone directly. That is the exact
machinery that produced the group-band pill. Same benefit as A, more surface for the same
class of bug.

## Decision

**A.** `isolate` on every header cell, not only resizable ones: the class list is shared, and
confining the *cell* rather than the *handle* means a future absolutely-positioned header
child cannot reopen the hole. Right-pinned columns (`isStickyRight`) ride along for free —
same class list.

The change is one entry in the header `<th>` class list, beside `"overflow-hidden"`, where
the paint containment belongs.

## Test plan

- `Table.test.tsx`: a resizable, pinned header cell is painted alone — assert the cell that
  must cover its neighbours also contains them, i.e. every header cell isolates its own
  stacking context. jsdom paints nothing, so the assertion is on the class that carries the
  containment, named for what it prevents.
- `.qa/table-resize-ghost-pixel-qa.mjs` (gitignored): the paint proof, run before and after.
  Expected 4 visible layers → 0, verified against the built library rather than a patched page
  (`QA_FIX` was the exploratory patch-up; it stays for regressions).
- Suite: `npx vitest run src/components/Table.test.tsx src/components/TableInfiniteScroll.test.tsx
  src/components/AccessMatrix.test.tsx demo/src/kit-docs/components/table`, plus
  `npx tsc --noEmit -p tsconfig.json` and `npx eslint src/components/Table.tsx`.

## Non-goals

- No z-index changes; the drag guide keeps its layer.
- No change to the body's sticky model, already correct.
- The 1px column divider and the tone of the pinned header cell are correct as they stand.
