import { InfiniteScrollPanel } from "@cjlapao/ui-kit";
import type { InfiniteScrollLayout } from "@cjlapao/ui-kit";

const NINE = Array.from({ length: 9 }, (_, index) => index + 1);

interface Pane {
  layout: InfiniteScrollLayout;
  title: string;
  note: string;
  rtl?: boolean;
}

const PANES: Pane[] = [
  {
    layout: "grid",
    title: "grid",
    note: "One, two, three across the top row. The order you read is the order you get.",
  },
  {
    layout: "columns",
    title: "columns",
    note: "One, two, three down the left column. The buckets are filled top to bottom, so the order you read is not the order the array is in.",
  },
  {
    layout: "columns",
    title: "columns, right to left",
    note: "The same buckets under dir=\"rtl\": the columns themselves flip, and the first one starts at the right.",
    rtl: true,
  },
];

/**
 * The layout whose reading order the component itself warns about.
 *
 * `columns` buckets items by `index % columnCount`, so tile 2 sits under tile 1
 * rather than beside it. Nothing is wrong — the DOM order matches the array — but a
 * reader scanning left to right meets the numbers out of order, and a screen reader
 * walking the divs meets them in *array* order, which is a third order again.
 */
export default function ReadingOrder() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {PANES.map((pane) => (
        <div key={pane.title} className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide opacity-70">
            {pane.title}
          </p>
          <div dir={pane.rtl ? "rtl" : "ltr"}>
            <InfiniteScrollPanel<number>
              items={NINE}
              hasMore={false}
              onLoadMore={async () => {}}
              variant="outlined"
              layout={pane.layout}
              minColumnWidth={70}
              maxColumns={3}
              gap="sm"
              height={230}
              endMessage="Nine of nine"
              getItemKey={(item) => item}
              renderItem={(item) => (
                <div className="rounded-md border border-black/10 bg-white/70 px-2 py-3 text-center dark:border-white/10 dark:bg-neutral-900/60">
                  <span className="text-lg font-semibold tabular-nums">{item}</span>
                </div>
              )}
            />
          </div>
          <p className="text-[11px] leading-relaxed opacity-70">{pane.note}</p>
        </div>
      ))}
    </div>
  );
}
