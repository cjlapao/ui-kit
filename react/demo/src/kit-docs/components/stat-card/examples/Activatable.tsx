import { useState } from "react";
import { StatCard } from "@cjlapao/ui-kit";

/**
 * A card is a plain div until something gives it a job. Hand it `onClick`, or a
 * `drilldown` whose list it will open, and the same element grows a button
 * role, a tab stop and a handler for Enter and Space — with nothing left over
 * for a reader who finds a control they cannot use.
 *
 * A drilldown also takes the click for itself: it writes the overlay's own
 * ARIA onto the card, and `onClick` is dropped while it is set, so one press
 * cannot both navigate and open. Try tabbing: only the second and third cards
 * are reachable, and the third opens a list instead of firing.
 */
export default function Activatable() {
  const [log, setLog] = useState("press Enter or Space on a card below");

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Read only"
          value="128"
          subtitle="no click, no role, not a tab stop"
        />
        <StatCard
          label="Clickable"
          value="86"
          subtitle="role, tab stop, Enter and Space"
          onClick={() => setLog("the clickable card")}
        />
        <StatCard
          label="With a list"
          value="41"
          subtitle="the card is the overlay's trigger"
          onClick={() => setLog("this should never happen")}
          drilldown={{
            fetchItems: async ({ page, pageSize }) => ({
              items: Array.from({ length: pageSize }, (_, i) => ({
                id: page * pageSize + i,
                title: `Region ${page * pageSize + i + 1}`,
                count: ((page * pageSize + i) % 7) + 1,
              })),
              hasMore: page < 1,
              total: pageSize * 2,
            }),
            pageSize: 6,
            onItemClick: (item) => setLog(`row ${String(item.title)}`),
          }}
        />
      </div>
      <p className="text-xs text-neutral-500">Last activation: {log}</p>
    </div>
  );
}
