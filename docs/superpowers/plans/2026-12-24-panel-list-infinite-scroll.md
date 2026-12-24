# PanelList infiniteScroll plan

[Approved design](../specs/2026-12-24-panel-list-infinite-scroll-design.md) · `e20af017`

- [ ] Shared layer: `ListInfiniteScrollState` beside `TableInfiniteScrollState` in
  `common/types/InfiniteScroll.ts` (Table's type untouched), and `common/devWarn.ts` with
  `devWarnOnce` / `resetDevWarned` on the existing `isDev()`.
- [ ] React `PanelList.tsx`: the `infiniteScroll` prop; sentinel + tail as siblings after the
  `role="list"` stack; `useInfiniteScroll` + `useScrollOverflow` rooted on `scrollElRef`;
  `observeKey` flipped on drag state; `minItems` forced to `0` while dragging; the prefix
  cancel check replacing the whole-key compare at :428-435; the `maxHeight` dev warning.
- [ ] Barrel: `ListInfiniteScrollState` re-exported from `PanelList.tsx` and
  `react/src/components/index.ts`.
- [ ] React tests: the nine cases from the spec, on the recording-IntersectionObserver stub
  from `InfiniteScrollPanel.test.tsx:7-31`.
- [ ] Vue port `PanelList.vue` + barrel + the same nine cases under VTU: same object prop,
  `getScrollEl()` as root, `Spinner`/`Button` tail, `aria-busy`, both drag rules.
- [ ] Demo docs: `infiniteScroll` PropDoc row, the *Paging* group knob and its stage/snippet
  emit, `examples/PagedReorder.tsx`, the registry/example registration, snippet + preview tests.
- [ ] Verify: `TMPDIR=$PWD/.tmp npx vitest run PanelList InfiniteScroll --coverage.enabled=false`
  in `react/` and `vue/`; `npm --prefix react run lint`; `npm --prefix vue run lint`.

Deviations, if any, get written here rather than silently absorbed.
