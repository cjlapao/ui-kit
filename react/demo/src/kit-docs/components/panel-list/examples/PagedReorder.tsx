import { useState } from "react";
import { PanelList, type PanelListItem } from "@cjlapao/ui-kit";
import { TASK_SPECS, taskRow } from "../panelListFixture";

/**
 * A list that grows instead of starting complete — and still reorders.
 *
 * `infiniteScroll` is one object and the caller keeps every half of it:
 * `hasMore` in, `onLoadMore` out, and the promise resolves only once the page is
 * genuinely appended (PanelList.tsx:209-219, common/types/InfiniteScroll.ts:2-16).
 * Here that caller is this file: three pages of three rows, a 220ms pretend
 * network, then `hasMore` goes false — which is the only way the tail gets
 * past its spinner to the end-of-results line (:804-837).
 *
 * Three things this is here to show, and nothing else:
 *
 * - **The tail is the component's.** Nothing below the rows is drawn here. The
 *   spinner while a page is in the air, the retry when one fails, the marker
 *   when the caller says there is no more are all `PanelList`'s, in the
 *   `kit.table.*` vocabulary, sitting after the stack as siblings of it rather
 *   than as rows inside it (:795-837,:965-975).
 * - **Appended rows are still rows.** They come from the same fixture, carry
 *   the same `label`, and join the same controlled array, so the grip, the
 *   ghost and `onReorder` treat them exactly like the first page. The ids are
 *   suffixed by page — `${spec.id}-p${page}` — because the eight specs cycle
 *   into nine rows and a duplicated id is the one thing reorder cannot
 *   recover from (:352-365).
 * - **A page is the same order, not a new one.** The list cancels a live drag
 *   when the leading ids stop matching what it captured, and an append keeps
 *   them, so rows landing below the fold never cancel a gesture
 *   (:512-536). The rows arriving here are always behind the ones on screen.
 *
 * `maxHeight` is not decoration: it is what makes this a viewport, and so what
 * makes the sentinel mean anything. Without it the list is its natural height,
 * the sentinel never leaves view and every page loads at once — legal, and
 * warned about once in dev (:337-345). `minItems` is its partner: it asks for
 * a full result set up front so the capped viewport is never half-empty
 * (common/types/InfiniteScroll.ts:28-35), which also means the pages arrive
 * without anyone scrolling. Drop `minItems` and the same three pages come in
 * through the sentinel instead, `rootMargin` starting the ask 240px early
 * (:316-323,:965-972).
 */

const PAGE_ROWS = 3;
const PAGES = 3;
const LATENCY_MS = 220;

/** One page: `PAGE_ROWS` specs cycled from the eight this page ships, keyed by page. */
const pageOf = (page: number): PanelListItem[] =>
  Array.from({ length: PAGE_ROWS }, (_, index) => {
    const spec = TASK_SPECS[((page - 1) * PAGE_ROWS + index) % TASK_SPECS.length];
    const label = `${spec.title} · page ${String(page)}`;
    return {
      id: `${spec.id}-p${String(page)}`,
      label,
      body: taskRow(label, spec.note, spec.badge, spec.tone),
    };
  });

export default function PagedReorder() {
  const [items, setItems] = useState<PanelListItem[]>(() => pageOf(1));
  const [pages, setPages] = useState(1);

  return (
    <div className="w-full max-w-xl">
      <PanelList
        items={items}
        onReorder={setItems}
        maxHeight={216}
        infiniteScroll={{
          hasMore: pages < PAGES,
          onLoadMore: () =>
            new Promise<void>((resolve) => {
              window.setTimeout(() => {
                const next = pages + 1;
                setPages(next);
                setItems((current) => [...current, ...pageOf(next)]);
                resolve();
              }, LATENCY_MS);
            }),
          rootMargin: 240,
          minItems: PAGES * PAGE_ROWS,
        }}
      />
    </div>
  );
}
