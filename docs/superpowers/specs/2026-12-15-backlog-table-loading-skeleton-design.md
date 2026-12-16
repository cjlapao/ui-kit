# BacklogTable — a loading state that claims the whole card

Date: 2026-12-15 · Component: `react/src/components/BacklogTable/`

## Summary

`BacklogTable` has no `loading` prop. The only loading affordance it has is
`filterBarProps.loading`, which spins a loader *inside the filter bar* while
the previous, now-stale rows stay on screen. Every other surface in its family
can say it is fetching: `Table` takes `loading` / `loaderType` / `skeletonRows`
and draws a `TableSkeleton` shaped like its own columns; `TaskBoard` takes
`loading` / `loaderType` and swaps in a co-located `TaskBoardSkeleton`; `Panel`
owns the `SkeletonBar` primitive that `Popover`, `AgentMap` and `DiagramFlow`
all pulse in. BacklogTable is the odd one out.

This adds **`loading`**, **`loaderType`** (`"spinner" | "progress" |
"skeleton"`, `@default "skeleton"`), **`loaderProgress`**, **`loadingMessage`**
and **`skeletonRows`** (`@default 6`), named as `Table` names them, and a
co-located `BacklogTableSkeleton` that replaces the *entire* interior: header
band, column header row and rows.

## Decisions (from brainstorming)

1. **The skeleton covers the whole interior — toolbar, column headers and
   rows.** The filter bar's chips, facets and result count are all derived from
   the data that is in flight. Leaving them live means offering controls whose
   numbers are about to be wrong, and a card that advertises `3 of 12 work
   items` while fetching neither of those.
2. **Full kit convention, not a bare boolean.** `Table` already exposes
   `skeletonRows`; the spinner and progress modes are one line of pass-through
   to `Panel`, which draws both overlays. A consumer refreshing a backlog keeps
   a spinner over rows they can still read instead of losing them — that is
   what those two modes exist for, and a skeleton-only prop would deny it.
3. **Co-located `BacklogTableSkeleton`, mirroring the real table including the
   hierarchy.** The rejected alternatives: export `Table`'s `TableSkeleton`
   (flat, no indent rail, no pills, no avatars — it would be forked within a
   commit and then drift) and hand `loading` to `Panel` so `PanelSkeleton`
   draws it (a *card* placeholder: media, title, subtitle, action buttons, text
   lines — nothing column-shaped survives, so the card changes shape under the
   reader the moment data lands, which is the exact jump a skeleton exists to
   prevent).
4. **A fixed row pattern cut to `skeletonRows`, not a mirror of `items`.**
   `TaskBoardSkeleton`'s `CARD_HEIGHTS` precedent. Deriving from `items` is
   empty on a cold start — the case that matters most — and makes the
   placeholder's shape a function of consumer data, so it differs per machine
   and per fixture. A module-level pattern indexed by row number is
   deterministic and testable.
5. **The skeleton swaps *inside* the existing containers, not beside them.**
   The viewport keeps its `data-backlog-viewport` wrapper and `fullHeight` flex
   classes; the `<table>` inside it is what is replaced. That is what keeps the
   scroll containment the existing test guards true while loading.
6. **No interaction guard, deliberately.** In skeleton mode there is no
   focusable content to guard. In spinner and progress modes the rows on screen
   are still the reader's data, and reaching for one while a refresh runs is
   legitimate. `TaskBoard` takes the same line. The contract is on the
   consumer: freeze `items` while `loading` is true.

## Public API

`BacklogTableProps` gains five props, documented in place because their
`why` is backlog-specific and would not survive a `Pick` from `TableProps`:

| prop | type | default |
|---|---|---|
| `loading` | `boolean` | `false` |
| `loaderType` | `TableLoaderType` (reused, not re-minted) | `"skeleton"` |
| `loaderProgress` | `number` | — |
| `loadingMessage` | `string` | — |
| `skeletonRows` | `number` | `6` |

Wiring follows `TaskBoard`'s split — `Panel` gets the loader only when it is
the one who should draw it:

```
const showSkeleton = loading && loaderType === "skeleton";
<Panel … loading={loading && !showSkeleton} loaderType={loaderType}
       loaderProgress={loaderProgress} loaderMessage={loadingMessage}>
  {(showSkeleton || bandHasContent) && <div className="…band wrapper…">
    {showSkeleton ? <BacklogTableSkeletonBand … /> : <>{title}{spacer}<FilterBar /></>}
  </div>}
  <div data-backlog-viewport className="…">
    {showSkeleton ? <BacklogTableSkeletonTable … /> : <table>…</table>}
  </div>
```

`columns` is already the visible list from `useBacklogColumns` and `widths`
already folds in resized widths, so the skeleton inherits hidden-column state
and column resizing with no new plumbing.

`filterBarProps.loading` stays what it means — "the facets themselves are
fetching". Set both and the skeleton wins, because the filter bar is not
rendered at all. Documented, not coded.

## `BacklogTableSkeleton`

Presentational only, sibling of `TaskBoardSkeleton`, and like it takes
pre-resolved classes rather than re-deriving them. Two exports, because the
band's wrapper and the `data-backlog-viewport` scroller stay in `BacklogTable`
and are shared with the real content — a wrapper of the skeleton's own would
push the `fullHeight` flex maths (`min-h-0 flex-1`, `shrink-0`) into the
placeholder, giving it layout rules of its own to get wrong:

```ts
{ columns: BacklogColumn[];            // already the visible ones
  widths: Partial<Record<BacklogColumnId, number>>;
  cellClass: string;                   // densityTokens.cell, so row heights match
  headerClass: string;                 // sticky header surface, verbatim
  stickyHeader?: boolean; grid?: boolean; rows: number;
  indent: number;                      // the value the real rows indent by
  movable: boolean }                   // onItemsChange owns the drag handle
// and, for the band:
{ showTitle: boolean; showSubtitle: boolean;
  showSearch: boolean; showFilters: boolean; showColumnSelector: boolean }
```

It renders the two blocks the real component renders, in the same order.

**The header band** keeps the real `flex min-w-0 items-center gap-4 border-b
px-6 py-3` wrapper — its height is what the table sits under. The title block
gets `h-7 w-40` where `text-xl` was — 28px, the height of the line box it
replaces — plus `mt-1 h-4 w-24` for a `text-xs` subtitle; the filter-bar end
gets pill bars (`h-6 w-24`, `h-6 w-20`) and square bars for the search field
and the eye button. It follows
`showTitle`/`showSubtitle` so a backlog with no title grows no phantom one.

**The table** is a real `<table>` with `table-fixed border-collapse` and the
same `<colgroup>` entries, because `<colgroup>` is how column widths are
expressed here — a div version needs its own width model, and two owners of
column widths is how a skeleton starts disagreeing with the table it stands in
for. Its header row keeps `sticky top-0 z-10` under `stickyHeader`: a
placeholder tall enough to scroll that loses its header reads as broken.

The width formula is currently written twice (main table, drag-clone table) and
would become a third. It collapses into one exported helper:

```ts
export const backlogColumnWidth = (column, widths) =>
  widths[column.id] ?? `${column.width / 980 * 100}%`;
```

**Rows** come from one module-level pattern indexed by row number, cut to
`rows`: depths `[0, 1, 1, 0, 1, 0]` — a parent, two children, a parent, a
child, a parent. Six rows shows the hierarchy without scrolling, and cycling
keeps `skeletonRows` of 3 or 12 deterministic.

Each row renders one `<td>` per *visible* column, with the real footprint
classes so the indent rail cannot disagree with the tree:

| column | drawn |
|---|---|
| `item` | handle slot `h-5 w-4`, chevron slot `h-5 w-5` (empty span: it reserves the rail), type square `h-5 w-5 rounded-sm`, title bar `h-3` varying `w-full, w-5/6, w-4/5, w-3/4` |
| `state` | pill `h-4 w-16 rounded-full` |
| `priority` | pill `h-4 w-12 rounded-full` |
| `assignee` | avatar circle `h-6 w-6 rounded-full` + name bar `h-3 w-16` |
| `iteration` | bar `h-3 w-12` |

Every bar is `Panel`'s `SkeletonBar`, so it pulses in the same ink as the rest
of the kit (`bg-black/10 dark:bg-white/10`, which reads on a solid card and on
glass alike); `animate-pulse motion-reduce:animate-none` sits on the table
once. Two shapes — the type square and the search field — are not pills, and
`SkeletonBar` bakes `rounded-full` into its base, which its own doc says a
competing utility beside it cannot reliably beat; they take that ink directly.
Indentation uses the real `TREE_INDENT`, passed in as `indent` the way the
board skeleton takes its resolved widths — importing it from `BacklogTable`
would make the two files import each other.

Absent by design: resize handles, hover reveals, the quick-actions cluster,
drag behaviour, i18n strings. The skeleton is what the reader sees before any of
that exists, and `aria-hidden` means none of it is ever reachable.

## Behaviour and a11y

- **`loading` outranks the empty state.** With the real `<tbody>` gone,
  `No work items found` cannot appear. A card saying "nothing here" while it is
  still fetching is worse than a card saying nothing.
- **`aria-busy` goes on the root div.** `Panel` sets it on its `<section>`, but
  only when handed `loading` — and in skeleton mode we withhold it, since
  passing it would fire `PanelSkeleton` inside our own skeleton. The root
  carries `aria-busy={loading || undefined}` and covers both modes, which is
  what `TaskBoard` does on its container.
- **`loadingMessage` forwards to `Panel`'s `loaderMessage`.** Spinner and
  progress announce through the `Loader`'s label; skeleton mode has nothing to
  announce — it is `aria-hidden` decoration and the busy flag is the
  announcement.

## Out of scope

The Vue port, `loaderColor`/`loaderTitle`, a shimmer animation, per-cell custom
skeletons, and anything virtualisation-related (there is none here).

## Verification

- `BacklogTable.test.tsx`, in the existing `describe("backlog hierarchy")`:
  skeleton renders `[data-backlog-skeleton]` with `aria-busy="true"` and no
  `data-backlog-row` and no empty-state text; `skeletonRows={3}` yields three
  rows; the default-hidden columns draw no bars while a visible one does;
  `loaderType="spinner"` keeps the real rows and brings the `Panel` overlay;
  the skeleton holds no focusable element.
- `npx vitest run src/components/BacklogTable`, the playground tests, `tsc
  --noEmit`, `eslint src`.
- The demo pulls kit CSS from `react/dist/index.css`, so
  `npx @tailwindcss/cli -i ./src/styles.css -o ./dist/index.css` runs before
  anything is eyeballed at `http://localhost:5174/backlog-table` — new
  utilities are invisible otherwise.
- A Playwright probe asserts `aria-busy`, the row count and the
  no-focusable-content claim, with a screenshot.
