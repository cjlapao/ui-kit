# PanelList — append pages as the bottom nears (`infiniteScroll`)

**Date:** 2026-12-24
**Status:** approved by caller in session
**Component:** `PanelList` (React source of truth) + Vue port
**Builds on:** `docs/superpowers/specs/2026-12-11-panel-list-design.md`

## Summary

`PanelList` today is an all-or-nothing list: every row the caller holds is mounted, and the
spec of 2026-12-11 lists virtualization as a non-goal. That is still true — no row leaves the
DOM — but the list can now grow instead of starting complete. One new prop,
`infiniteScroll`, drops a zero-height sentinel after the row stack inside the list's own
`ScrollArea` and watches it with the kit's existing `useInfiniteScroll`; a full house tail
(spinner → retry → end marker) reports the three states the caller is in. The list keeps its
reorder gesture intact through a page arrival, which is the part that makes this a `PanelList`
feature rather than a wrapper around one.

Hundreds to ~2k rows is the target: append-only, everything loaded stays mounted.

## Decisions (from brainstorming)

| Question | Decision |
| --- | --- |
| Scale | Hundreds to ~2k rows, append-only. **Not** windowed — virtualization stays out (the 2026-12-11 non-goal stands) |
| API shape | One object prop `infiniteScroll?: ListInfiniteScrollState` — Table parity, shared type in `common/` |
| Tail | Full house: spinner + retry + overflow-gated end marker. No `endMessage`/`endComponent` overrides. The marker is **opt-in** (`showEndMarker: true`) — the list's own reversal of the table's default |
| Mid-drag fetch | Deferred while a drag is live, fired after the drop |
| Mid-drag append | A tail append is the *same order* — it must not cancel the drag |
| Who owns the scroller | `PanelList` keeps its `ScrollArea` and is the observer root (approach A) |

Rejected, with the reason it was rejected:

- **A wrapper component owning the scroller.** `PanelList` always renders its own `ScrollArea`,
  so that is a scroller inside a scroller: the inner viewport never scrolls, and the drag
  auto-scroll parks itself at `PanelList.tsx:382` (`scrollHeight <= clientHeight`). The
  sentinel would also sit in a box that cannot scroll, so it is always intersecting.
- **Lifting the viewport out of `PanelList`** (`scrollable={false}` + exposed `viewportRef`)
  so callers wrap it in `InfiniteScrollPanel`. Moves an invariant the shipped component
  guarantees — "the list owns its viewport, so the drag maths are always valid" — to buy a
  flexibility nobody asked for, and every caller repeats the same wiring.
- **A hook only**, with the caller putting the sentinel in the last row's body. The observed
  node then lives inside a row that goes `hidden` mid-drag, so the load fires or not depending
  on drag phase; it also leaves the three tail states to every caller.
- **Widening `TableInfiniteScrollState` with `minItems`.** Both Tables spread that object
  straight into the hook (`react/src/components/Table.tsx:1130-1135`,
  `vue/src/components/Table.vue:788-793`), so a new field there would silently start
  auto-paging Table. A sibling interface keeps Table's behaviour untouched.

## Public API

```ts
// common/types/InfiniteScroll.ts — additive; TableInfiniteScrollState is not touched
/** A reorderable list's incremental-loading contract: the table's fields plus an under-fill floor. */
export interface ListInfiniteScrollState extends TableInfiniteScrollState {
  /**
   * Keep fetching until at least this many rows are loaded, so a short first
   * page still fills the `maxHeight` viewport. @default 0
   */
  minItems?: number;
}
```

```ts
// react/src/components/PanelList.tsx — PanelListProps, beside maxHeight
/**
 * Append pages as the bottom of the list nears. Unset — the common case — the
 * list is a plain stack: no sentinel, no observer, no tail.
 */
infiniteScroll?: ListInfiniteScrollState;
```

That is the entire surface. `hasMore`, `onLoadMore`, `rootMargin`, `onError`, `resetKey` come
from the shared type; `minItems` and a **reversed `showEndMarker`** are the list's own two
fields. A table is a window onto a collection whose total the reader never sees, so its
end-of-results line answers "is that all of them?" and shows unless refused; a reorderable list
is a stack the reader arranged, and telling them they reached the bottom of their own list is
noise — so it shows only when asked. Refusing is still legal, and identical to the default.
Deliberately absent:

- **`endMessage` / `endComponent`** — a second vocabulary of copy props on a component that
  has no built-in empty state at all.
- **`isLoading`** (first page) — the caller owns "is there a list yet", unchanged from the
  2026-12-11 stance. With `items.length === 0` and `hasMore` true, the tail is the spinner.

**Vue parity:** the same object prop, `infiniteScroll?: ListInfiniteScrollState`. `onLoadMore`
stays a promise-returning callback rather than a `load-more` emit, matching Table's contract in
both kits (`Table.vue:176`) rather than `ActivityFeed`'s emit — the shared type is the contract,
and splitting its shape per framework would fork it.

## Structure

```
<ScrollArea variant mask horizontal={false} viewportRef={scrollElRef} style={maxHeight} aria-busy={busy}>
  <div role="list" …>{ghost + rows}</div>            {/* unchanged */}
  {infiniteScroll ? (
    <>
      {(hasMore || error) && <div ref={sentinelRef} aria-hidden="true" data-pl-sentinel="true" />}
      {tail}   {/* the end-marker branch owns ref={tailRef} — the box useScrollOverflow excludes */}
    </>
  ) : null}
</ScrollArea>
```

Three consequences of putting them there:

1. **Siblings, never children of the stack.** A `role="list"` may own only `listitem`s; a
   spinner inside it is announced as a row.
2. **The observer root is the viewport the list already owns** — `scrollElRef` on React
   (`PanelList.tsx:250`, threaded into `viewportRef` at :716), `getScrollEl()` on Vue
   (`PanelList.vue:386-397`). The IntersectionObserver and the drag auto-scroll read the same
   element, so "the bottom" means one thing. No new ref plumbing in either kit.
3. **The tail sits outside the stack's `space-y-*`**, so it carries its own `p-6`/`p-8` inset
   exactly as `InfiniteScrollPanel`'s footer does (:385-442). The sentinel is zero-height and
   `aria-hidden`, likewise (:475). No wrapper is introduced around either: `tailRef` is the
   end-marker branch's own element, as at :429, so an empty state adds no box to measure.

The end marker is gated by `useScrollOverflow(scroller, { excludeRef: tailRef, deps:
[items, hasMore, error, busy] })` — the same call `InfiniteScrollPanel` makes at :226-229 —
and the scroller is handed over only while `showEndMarker === true`: an un-asked-for marker
should not cost a `ResizeObserver` on the scroller. A list that fits on one page simply ends,
and the marker's own box is excluded from the measurement so it can never trigger itself into
visibility.

With `infiniteScroll` unset the rendered tree is byte-identical to today's, class list for
class list. That is a test, not a hope.

## The two drag rules

Both live in the component; `useInfiniteScroll` is not modified.

**1 — No fetch while dragging, one after the drop.** While `drag` is non-null the sentinel is
not rendered (so the observer never attaches) and `minItems` is passed as `0` (so the under-fill
effect stays quiet). On drag end the sentinel mounts, and `IntersectionObserver` fires its
initial callback for a newly observed target — that callback *is* the deferred request. React
needs one nudge to get there: the hook's effects take a dep array and a ref's identity never
changes, so the `observeKey` parameter (`useInfiniteScroll.ts:11,:78`) is passed
`drag === null ? "idle" : "dragging"` to re-run the effect. Vue needs nothing — its composable
is a `watchEffect` that tracks `sentinelRef.value` (`vue/src/composables/useInfiniteScroll.ts:70`),
so unmounting the sentinel detaches the observer and re-mounting it attaches a fresh one by
itself. No parked-request flag, no new hook input in either kit. The existing `attemptedCount`
guard (React :44,:74; Vue :40,:73) keeps it to a single call.

**2 — A tail append is the same order.** Today a drag dies the moment the joined id key changes
(`PanelList.tsx:436-443`, key captured at :474). The check becomes a prefix test: capture the id
array at `dragstart`, and cancel only when `items.slice(0, captured.length)` no longer maps to
those same ids in the same order. An append preserves the prefix, so the drag survives; a
caller-side reorder, reload or shrink mid-drag still cancels exactly as it does now. Rows land
below the fold and nothing above them moves; the ghost's slot is candidate-indexed and is
clamped by `clampSlot` on the next pointer or arrow frame and again at commit (:539), so an
appended page can never strand the ghost.

## Tail states and copy

Priority order is `InfiniteScrollPanel`'s (:385-442), unchanged:

| State | Renders |
| --- | --- |
| `error` | muted rose line + `<Button size="sm" variant="outline" leadingIcon="Refresh">` calling `loadMore()` |
| `hasMore` | `<Spinner color={tone} size="lg" variant="segments" thickness="thick">` + the loading line |
| `!hasMore`, rows loaded, `overflow`, `showEndMarker === true` | the end-of-results line, `p-6 text-xs` muted |
| anything else | nothing — including an empty list, which keeps no built-in empty state |

All four strings already exist as `kit.table.*` in all five locales — `loadingMore`,
`loadMoreError`, `retryLoadMore`, `endOfResults` — so no new i18n keys and no new locale work;
the catalog-parity test stays green by not moving. Reusing Table's keys rather than minting
`kit.panellist.*` duplicates is the shared-source rule applied to vocabularies: one string, one
key. Note what is deliberately **not** copied: `InfiniteScrollPanel` hardcodes these four
strings in English (:390,:414,:437) while `TableInfiniteScroll.tsx:32-53` uses the keys.
`PanelList` follows Table.

## Accessibility

`aria-busy={busy}` goes on the `ScrollArea` frame — the `InfiniteScrollPanel:470` precedent.
The sentinel is `aria-hidden`. The tail is plain static text: neither `role="status"` nor a
live region, on purpose. The list already owns the `aria-live="polite"` region that narrates
pick-up, drop and position (`PanelList.tsx:828-830`); a second region shouting "Loading more…"
on every page would drown the position announcements a screen-reader user needs mid-gesture.
Machine-readable state is `aria-busy`; a reader who scrolls to the tail reads it.

Appended rows need no numbering work: `position` is `indexOf(item.id) + 1` over the full array
(:752), so appending extends the counts the live region speaks.

## The height constraint, and the rest of the edges

- **`infiniteScroll` without `maxHeight`** is the one way to misuse this. The internal viewport
  is then its natural height, the sentinel is always intersecting, and the hook pages until
  `hasMore` goes false. Legal, almost certainly unintended. Warn once in dev rather than throw:
  `[ui-kit] <PanelList> has infiniteScroll but no maxHeight — the list never scrolls, so the
  sentinel is always in view and every page will load.` `minItems` exists to pair with a
  `maxHeight`; say so in the prop's JSDoc and the docs row.
- **`resetKey`** resets scroll through `rootRef.current.scrollTop = 0`
  (`useInfiniteScroll.ts:35`) — the same element the drag reads, and a reset mid-drag also
  trips the prefix rule (a reload changes the leading ids), so it cancels cleanly.
- **A page that repeats an id** hits the existing `panellist-dup-*` dev warning (:276-280).
  Duplicate ids remain unresolvable for reordering; nothing new to decide.
- **`sortable={false}`** renders the tail with no grips — a plain paged list.
- **The ghost can never reach an unloaded row**: slots count candidates, and candidates come
  from `items`.
- **`mask`** fades the end marker like any other row at the bottom edge. No special case.
- **A fetch already in flight when a drag starts** keeps its `.then` — the append lands
  mid-drag and rule 2 keeps the drag alive.

## Shared addition: `common/devWarn.ts`

`PanelList` needs a developer-guidance warning that is neither a11y nor i18n, and neither
existing module fits: `common/i18n/warn.ts:23` warns in production too and prints
`[ui-kit i18n]`; `common/a11y/warn.ts:22` prints `[ui-kit a11y]`. Mislabelling the prefix is
worse than a third module. New file, same contract as its siblings:

```ts
// common/devWarn.ts
/** Warn at most once per `id`, dev only — developer guidance, not user-facing. */
export function devWarnOnce(id: string, message: string): void; // `[ui-kit] ${message}`
/** Test helper: clear the dedupe set between tests. */
export function resetDevWarned(): void;
```

Built on the existing `isDev()` from `common/i18n/warn.ts:9`. The two current modules keep
their own prefixes and their own dedupe sets; nothing migrates.

## Repo integration

| Where | Change |
| --- | --- |
| `common/types/InfiniteScroll.ts` | `ListInfiniteScrollState extends TableInfiniteScrollState` (+ `minItems`). `TableInfiniteScrollState` untouched |
| `common/devWarn.ts` | New: `devWarnOnce` / `resetDevWarned`, `[ui-kit]` prefix, `isDev()`-gated |
| `react/src/components/PanelList.tsx` | `infiniteScroll` prop; sentinel + tail after the stack; the two drag rules; the height warning |
| `react/src/components/index.ts` | Barrel: `ListInfiniteScrollState` (re-export from the shared module, the way `TableInfiniteScrollState` already travels) |
| `vue/src/components/PanelList.vue` | Port per `vue/CONVENTIONS.md`: same prop object, `getScrollEl()` as root, tail rendered with `Spinner`/`Button`, both drag rules |
| `vue/src/components/index.ts` | Barrel: `ListInfiniteScrollState` |
| `react/src/components/PanelList.test.tsx` | New `describe("PanelList — infinite scroll")`, 9 cases |
| `vue/src/components/PanelList.test.ts` | Same 9 cases under VTU |
| `react/demo/src/kit-docs/components/panel-list/PanelListPage.tsx` | `infiniteScroll` PropDoc row, read out of the source; example registered |
| `…/panel-list/panelListPlayground.ts` + `panelListStage.ts` + `PanelListPlayground.tsx` | A *Paging* group knob that emits the `infiniteScroll={{…}}` object |
| `…/panel-list/examples/PagedReorder.tsx` | New example: cycles `TASK_SPECS` with page-suffixed ids, three pages, then the end marker |
| `…/panel-list/panelListSnippet.test.ts` + `panelListPreview.test.tsx` | Snippet cases and preview assertions extended |

No new Tailwind classes beyond the tail's, and every one of them (`p-6`, `p-8`, `text-xs`,
`text-sm`, `text-rose-600 dark:text-rose-400`, `flex items-center justify-center gap-3`) is
already emitted by the `InfiniteScrollPanel` footer — so `scripts/generate-safelist.mjs` needs
no change.

## Testing

React: `TMPDIR=$PWD/.tmp npx vitest run PanelList --coverage.enabled=false`; Vue: same from
`vue/`. Lint gates: `npm --prefix react run lint`, `npm --prefix vue run lint`.

The nine cases, mirrored in both kits. The React ones drive a recording
`IntersectionObserver` stub — the `InfiniteScrollPanel.test.tsx:7-31` idiom, which keeps every
instance and a `trigger()`; Vue uses `TableInfiniteScroll.test.ts:10-16`.

1. **Unset is invisible.** `infiniteScroll` omitted renders byte-identical markup against an
   unpinned twin — the house idiom, class-list equality.
2. **Sentinel contract.** Present iff `hasMore || error`; the observer's `root` is the list's
   own viewport element; `rootMargin: 120` reaches it as `0px 0px 120px 0px`.
3. **One intersection, one call.** `trigger()` twice on the same page → `onLoadMore` once
   (the `attemptedCount` guard), and again after `itemCount` changes.
4. **Rejection.** `onLoadMore` rejects → the error line and a `Try again` that retries;
   `onError` also called.
5. **End marker gated by overflow.** `hasMore: false` with overflowing content → marker;
   content that fits → no marker (`useScrollOverflow` reports fits); unset → never, because the
   list's default is the line not appearing; `showEndMarker: true` → the line; `false` → never.
6. **No fetch while dragging; one after the drop.** Arm a pointer drag, `trigger()` the
   sentinel → `onLoadMore` not called; end the drag → called exactly once.
7. **An append mid-drag does not cancel.** Grow `items` by a page while the ghost is live, keep
   dragging, drop → `onReorder` carries the expected order.
8. **A non-append change mid-drag still cancels.** Reorder (or shrink) `items` while the ghost
   is live → no `onReorder` on drop, ghost gone.
9. **The height warning.** `infiniteScroll` without `maxHeight` → one `console.warn`
   (`resetDevWarned()` in `beforeEach`); with `maxHeight` → none.

Demo-docs tests: the snippet table grows a `paging on` row asserting the printed tag carries
`infiniteScroll={{ … }}`; the preview test asserts the example's tail reaches "You have reached
the end" after the third page (with no `IntersectionObserver` in that environment — the paged
button path, per `infiniteScrollPanelPreview.test.tsx:407`).

## Out of scope

Virtualization / windowing (the 2026-12-11 non-goal, restated); `isLoading` for the first page;
`endMessage` / `endComponent` overrides; loading items *above* the viewport (prepend,
pull-to-top); group headers as scrollable rows; drag across lists; touch drag (HTML5 DnD
limitation, unchanged).
