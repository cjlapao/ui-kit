import { useState } from "react";
import { OrganizationChart } from "@cjlapao/ui-kit";
import type { OrgChartNode } from "@cjlapao/ui-kit";

/** Tab walks every enabled card — each card is its own tab stop, there is no roving
 *  tabindex to concentrate the caret — and the component reads exactly two keys: Enter
 *  and Space, which choose the card under focus when the mode allows it. Everything else
 *  reaches the page untouched: this example listens on the wrapper and reports what it
 *  hears, which is the honest way to see that ArrowDown moves nothing here. A disabled
 *  card is out of the tab order entirely, so Tab never offers it. */
const NODES: OrgChartNode[] = [
  {
    id: "lead",
    label: "Head of Studio",
    description: "Amara Diallo",
    icon: "Users",
    children: [
      {
        id: "research",
        label: "Research",
        description: "Three contracts",
        icon: "Shield",
        children: [
          { id: "ben", label: "Ben Ortiz", description: "Strategy", icon: "User" },
          { id: "chen", label: "Chen Wei", description: "Data", icon: "User" },
        ],
      },
      { id: "support", label: "Support", description: "On call", icon: "Star", disabled: true },
    ],
  },
];

const HANDLED = new Set(["Enter", " "]);

export default function Keyboard() {
  const [heard, setHeard] = useState("nothing pressed yet");
  const [chosen, setChosen] = useState<string[]>([]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div
        className="rounded-lg border border-neutral-200 dark:border-neutral-800"
        onKeyDown={(event) => {
          const key = event.key === " " ? "Space" : event.key;
          setHeard(
            HANDLED.has(event.key)
              ? `${key} — the chart chose the card under focus`
              : `${key} — heard by the page, ignored by the chart`,
          );
        }}
      >
        <OrganizationChart
          nodes={NODES}
          selectionMode="multiple"
          onSelectionChange={setChosen}
          ariaLabel="Studio chart, keyboard tour"
        />
      </div>
      <p className="text-xs text-neutral-500">{heard}</p>
      <p className="text-xs text-neutral-500">
        {chosen.length ? `chosen: ${chosen.join(", ")}` : "nothing chosen yet"}
      </p>
      <p className="flex flex-wrap gap-2 text-xs text-neutral-500">
        <kbd className="rounded border border-neutral-300 px-1.5 py-0.5 font-mono text-[11px]">
          Tab
        </kbd>
        every enabled card in turn
        <kbd className="rounded border border-neutral-300 px-1.5 py-0.5 font-mono text-[11px]">
          Enter
        </kbd>
        <kbd className="rounded border border-neutral-300 px-1.5 py-0.5 font-mono text-[11px]">
          Space
        </kbd>
        choose the focused card
      </p>
    </div>
  );
}
