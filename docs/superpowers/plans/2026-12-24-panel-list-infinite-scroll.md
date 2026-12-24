# PanelList infiniteScroll plan

[Approved design](../specs/2026-12-24-panel-list-infinite-scroll-design.md) · `e20af017`

- [x] Shared layer: `ListInfiniteScrollState` beside `TableInfiniteScrollState` in
  `common/types/InfiniteScroll.ts` (Table's type untouched), and `common/devWarn.ts` with
  `devWarnOnce` / `resetDevWarned` on the existing `isDev()`.
- [x] React `PanelList.tsx`: the `infiniteScroll` prop; sentinel + tail as siblings after the
  `role="list"` stack; `useInfiniteScroll` + `useScrollOverflow` rooted on `scrollElRef`;
  `observeKey` flipped on drag state; `minItems` forced to `0` while dragging; the prefix
  cancel check replacing the whole-key compare at :436-443; the `maxHeight` dev warning.
- [x] Barrel: `ListInfiniteScrollState` re-exported from `PanelList.tsx` and
  `react/src/components/index.ts`.
- [x] React tests: the nine cases from the spec, on the recording-IntersectionObserver stub
  from `InfiniteScrollPanel.test.tsx:7-31`.
- [x] Vue port `PanelList.vue` + barrel + the same nine cases under VTU: same object prop,
  `getScrollEl()` as root, `Spinner`/`Button` tail, `aria-busy`, both drag rules.
- [x] Demo docs: `infiniteScroll` PropDoc row, the *Paging* group knob and its stage/snippet
  emit, `examples/PagedReorder.tsx`, the registry/example registration, snippet + preview tests.
- [x] Verify: `TMPDIR=$PWD/.tmp npx vitest run PanelList InfiniteScroll --coverage.enabled=false`
  in `react/` and `vue/`; `npm --prefix react run lint`; `npm --prefix vue run lint`.

## Deviations, written here rather than silently absorbed

1. **The deferred page needs no parked-request flag.** Unmounting the sentinel for the
   duration of a drag takes the observer with it; re-mounting it on the drop attaches a fresh
   one, and a fresh observer fires its callback immediately — that initial callback *is* the
   deferred page, once, without a flag that could go stale. React needs the `observeKey` flip
   to notice the drag at all; **Vue needs no key**, because its `useInfiniteScroll` is a
   `watchEffect` that already tracks `sentinelRef`.
2. **Byte-identical rendering needs one allowance.** `ScrollArea` mints `useId`s, so two
   renders of the same list can only ever differ by `_r_\d+` (React) / `v-\d+` plus `id`/
   `aria-controls` (Vue). The class-list comparison itself is untouched.
3. **Vue `getScrollEl()` narrowed** to `HTMLDivElement | null`: the composable takes
   `Ref<HTMLDivElement | null>` and `Ref` is invariant. Same element, same query, and it
   matches React's `useRef<HTMLDivElement | null>`.
4. **`aria-busy` is covered on both sides.** The spec's Accessibility section names it as the
   machine-readable loading signal (the tail is static text, deliberately outside the live
   region); the React test gained the assertion the Vue tests already made.
5. **`minItems` is wired but not exercised** by a case — in either kit. It is passed through
   (`0` while dragging), and no test drives the under-fill door specifically; the preview
   leans on it because jsdom has no `IntersectionObserver`.
6. **One pre-existing failure left alone:** `infinite-scroll-panel/infiniteScrollPanelSnippet.test.ts`
   → "documents every declared prop and only declared props" fails at baseline (35 declared
   props vs 33 documented — `gutter` and `scrollbarVariant` have no rows). That component and
   its page are outside this task; it was not quietly fixed.
7. **Citations re-anchored by hand-assisted map, not by `scripts/recite-doc-citations.mjs`.**
   That script maps HEAD → working tree and its own header says to run it *before* the source
   is committed; the source was committed first, so the map was rebuilt against `e20af017^`
   and applied only to lines the docs commit did not author (those were written against the
   final file). 256 citations moved; four were checked by hand — three ranges whose endpoint
   landed on an insertion boundary and swallowed the new block, and one `Theme.ts` citation
   continued across a line break that would otherwise have been shifted as if it were PanelList.
8. **`INVENTORY.md` row hand-edited** (Fields 17→18, Examples 5→6). The `Fields` column counts
   playground knobs (`scripts/audit-inventory.mjs:130`), and re-running the audit sweeps in
   unrelated drift from other pages, so it waits for a quiet tree.

9. **The playground's paging demo did not page, and the knob was why.** It shipped as a toggle
   whose "on" state inherited the page's default `maxHeight` of *full height*: no cap, so the
   sentinel never left view, and `minItems: 12` — above the ten rows the demo ever has — pulled
   every page in before anyone could scroll. The caption explained the misuse instead of fixing
   it. Now the knob is a three-way choice (`off` / `capped` / `uncapped`): **capped** hands the
   list a 240px viewport — a member of the Scrolling knob's own ladder, printed by that knob so
   the snippet can never grow two `maxHeight`s — and **uncapped** keeps the misuse reachable,
   caption and console warning included. `rootMargin` and `minItems` became knobs in their own
   right, the `InfiniteScrollPanel` idiom, with the floor at the hook's default `0` and the
   margin at 24px rather than the kit's 320: a 320px ask against a 240px viewport is "in view"
   before anything moves, which is the mistake, not the demonstration. `PagedReorder` keeps its
   full-set `minItems` deliberately — the example is the under-fill door, the playground is the
   sentinel door. Fields 18→20 in `INVENTORY.md`.

10. **The first citation re-anchor left work behind.** Its map rewrote bare `:NNN` references,
   but skipped a named `PanelList.tsx:NNN` outright and every bare reference stranded after one
    — eight places, which were then corrected by hand against the code they describe rather than
   against a diff. Reading the target, not the number, is the only check that counts.

11. **The end marker went opt-in, against the shared type's default.** `TableInfiniteScrollState`
    shows its end-of-results line unless someone refuses it, and both `Table`s keep that
    behaviour. `ListInfiniteScrollState` now re-declares the field with `@default false` and the
    component tests `=== true`, because a stack the reader is arranging does not need telling it
    has a bottom. Rejected: flipping the default in `common/` — that would unmark the end of both
    tables and put a list's opinion in a table's contract. Rejected too: a copy prop, when the
    field already carries the decision. The overflow measurement is gated on the same flag, so an
    un-asked-for marker no longer costs a `ResizeObserver` on the scroller. The playground gained
    an "End-of-results line" knob, off, so the line stays seeable and the difference from the
    table feelable; `PagedReorder` asks for it by name, being the case where a finite set earns
    the sentence. Fields 20→21 in `INVENTORY.md`.
