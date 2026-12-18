import { useState } from "react";
import { StatCard } from "@cjlapao/ui-kit";

type Row = {
  id: string;
  title: string;
  subtitle: string;
  icon: "Check" | "Send" | "Target";
  tone: "emerald" | "blue" | "amber";
  count: number;
};

const ROWS: Row[] = Array.from({ length: 42 }, (_, index) => ({
  id: `e${index}`,
  title: `Capsule ${String(index + 1).padStart(3, "0")}`,
  subtitle: (["running", "queued", "retrying"] as const)[index % 3],
  icon: (["Check", "Send", "Target"] as const)[index % 3],
  tone: (["emerald", "blue", "amber"] as const)[index % 3],
  count: ((index * 5) % 19) + 1,
}));

/**
 * The list behind the number is the kit's problem, not the app's: hand the card
 * a `fetchItems` that takes a 0-based page and returns `items`, `hasMore` and
 * optionally `total`, and page state, the lazy first load, the skeleton,
 * load-more and the retry all live in the card. Nothing is requested until the
 * card is opened for the first time — so a grid of twelve of these costs
 * nothing until someone asks.
 *
 * Rows are only real buttons when `onItemClick` is given; the footer, the
 * header `title` and where the menu sits (`align`, `minHeight`) are yours, and
 * `onOpenChange` hears every open and close intent, keyboard included.
 */
export default function Drilldown() {
  const [chosen, setChosen] = useState("no row yet");
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Capsules"
          value="42"
          tone="blue"
          icon="Rocket"
          drilldown={{
            fetchItems: async ({ page, pageSize }) => {
              await new Promise((resolve) => setTimeout(resolve, 260));
              const start = page * pageSize;
              const items = ROWS.slice(start, start + pageSize);
              return { items, hasMore: start + pageSize < ROWS.length, total: ROWS.length };
            },
            pageSize: 8,
            title: "Everything behind this number",
            footer: <span className="text-xs opacity-60">Keep scrolling — the next page loads itself.</span>,
            align: "start",
            minHeight: 200,
            onItemClick: (item) => setChosen(item.title),
            onOpenChange: setOpen,
          }}
        />
        <StatCard
          label="Capsules, matching the card"
          value="42"
          tone="violet"
          icon="Rocket"
          drilldown={{
            fetchItems: async ({ page, pageSize }) => {
              const start = page * pageSize;
              return {
                items: ROWS.slice(start, start + pageSize),
                hasMore: start + pageSize < ROWS.length,
              };
            },
            pageSize: 6,
            matchTileWidth: true,
            placement: "bottom",
          }}
        />
      </div>
      <p className="text-xs text-neutral-500">
        {open ? "The list is open." : "The list is closed."} Last row pressed: {chosen}
      </p>
    </div>
  );
}
