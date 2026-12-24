/** Parent-owned incremental data loading shared by tables in both frameworks. */
export interface TableInfiniteScrollState {
  hasMore: boolean;
  /** Append the next page to data before this promise resolves. */
  onLoadMore: () => Promise<void>;
  /** Bottom preload distance in pixels. Defaults to 320. */
  rootMargin?: number;
  onError?: (error: unknown) => void;
  /** Change when replacing the dataset, such as after server sorting or filtering. */
  resetKey?: string | number;
  /**
   * Render the "end of results" marker at all — `false` lets the list simply
   * stop. @default true
   */
  showEndMarker?: boolean;
}

/**
 * The contract a reorderable list loads by — the table's fields plus the one
 * knob a height-capped list needs and a table does not.
 *
 * Deliberately a sibling rather than extra fields on
 * {@link TableInfiniteScrollState}: both `Table`s spread that object straight
 * into the shared hook (`react/src/components/Table.tsx`,
 * `vue/src/components/Table.vue`), so a field added there would silently start
 * auto-paging tables that never asked to.
 */
export interface ListInfiniteScrollState extends TableInfiniteScrollState {
  /**
   * Keep fetching until at least this many rows are loaded, so a short first
   * page still fills the list's `maxHeight` viewport. Pair it with
   * `maxHeight` — with nothing to scroll, the sentinel is always in view.
   * @default 0
   */
  minItems?: number;
  /**
   * Render the kit's end-of-results line once `hasMore` says there is no more
   * (and the rows genuinely overflow the viewport).
   *
   * Reversed from the table's, on purpose: a table is a window onto a
   * collection whose total the reader never sees, so the line is the answer to
   * "is that all of them?". A reorderable list is a stack the reader arranged —
   * telling them they reached the bottom of their own list is noise, so it asks
   * first. The tables keep their `true` default; only this surface asks to be
   * shown the marker.
   * @default false
   */
  showEndMarker?: boolean;
}
