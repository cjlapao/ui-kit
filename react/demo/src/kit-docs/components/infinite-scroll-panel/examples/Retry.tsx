import { useCallback, useRef, useState } from "react";
import { InfiniteScrollPanel } from "@cjlapao/ui-kit";

const ROWS = Array.from({ length: 40 }, (_, index) => `row-${index + 1}`);

/**
 * The one state the component will not let you reword.
 *
 * After a rejected page the footer says "Could not load more items." and offers its
 * single button. Nothing carries the reason to the screen — the error goes to
 * `onError` and stops there, which is why this example keeps a log of what the
 * callback actually received. Paging stays frozen until someone clicks: the observer
 * is not attached while an error is held, so scrolling is not a way out.
 */
export default function Retry() {
  const [loaded, setLoaded] = useState(8);
  const [broken, setBroken] = useState(true);
  const [seen, setSeen] = useState<string[]>([]);
  const attempt = useRef(0);

  const loadMore = useCallback(async () => {
    attempt.current += 1;
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (broken) throw new Error(`upstream 503 on attempt ${attempt.current}`);
    setLoaded((count) => Math.min(ROWS.length, count + 8));
  }, [broken]);

  const last = seen.length > 0 ? seen[seen.length - 1] : "nothing yet";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={broken}
            onChange={(event) => setBroken(event.target.checked)}
          />
          the endpoint is down
        </label>
        <span className="text-neutral-500">onError received: {last}</span>
      </div>
      <InfiniteScrollPanel<string>
        items={ROWS.slice(0, loaded)}
        hasMore={loaded < ROWS.length}
        onLoadMore={loadMore}
        onError={(reason) => setSeen((prev) => [...prev.slice(-3), String(reason)])}
        layout="list"
        height={240}
        gap="sm"
        variant="outlined"
        emptyMessage="Nothing fetched yet"
        loadingComponent={
          <div className="py-6 text-center text-xs text-muted-foreground">
            Reaching the shelf…
          </div>
        }
        getItemKey={(row) => row}
        renderItem={(row) => (
          <div className="flex items-center justify-between rounded-md border border-black/10 bg-white/60 px-3 py-2 text-sm dark:border-white/10 dark:bg-neutral-900/60">
            <span>{row}</span>
            <span className="text-[10px] uppercase tracking-wider text-neutral-400">
              row
            </span>
          </div>
        )}
      />
    </div>
  );
}
