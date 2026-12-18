import { useState } from "react";
import { OrganizationChart } from "@cjlapao/ui-kit";
import type { OrgChartNode, OrgChartSelectionMode } from "@cjlapao/ui-kit";

/** The four modes differ more than their drawings. In "none" a card click is handled and
 *  does nothing; "single" replaces rather than toggles, so clicking the same card twice
 *  cannot clear it; "multiple" adds and removes and publishes aria-selected; "checkbox"
 *  publishes aria-checked instead, draws a box in the corner, and cascades — one click on
 *  a branch writes that branch and every card under it in a single pass, and the branch
 *  reads as filled once all of them are in. */
const NODES: OrgChartNode[] = [
  {
    id: "studio",
    label: "Studio",
    description: "Six people",
    icon: "Users",
    children: [
      {
        id: "craft",
        label: "Craft",
        description: "Three people",
        icon: "Star",
        children: [
          { id: "iris", label: "Iris Lindqvist", description: "Lead", icon: "User" },
          { id: "kai", label: "Kai Meyer", description: "Senior", icon: "User" },
        ],
      },
      {
        id: "account",
        label: "Account",
        description: "Two people",
        icon: "Globe",
        children: [{ id: "ines", label: "Ines Marchetti", description: "People", icon: "User" }],
      },
    ],
  },
];

const Chart = ({ mode }: { mode: OrgChartSelectionMode }) => {
  const [ids, setIds] = useState<string[]>([]);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{mode}</p>
      <OrganizationChart
        nodes={NODES}
        selectionMode={mode}
        tone={mode === "checkbox" ? "emerald" : "blue"}
        onSelectionChange={setIds}
        ariaLabel={`Studio chart, ${mode} selection`}
      />
      <p className="text-xs text-neutral-500">
        {ids.length ? ids.map((id) => `“${id}”`).join(", ") : "nothing chosen yet"}
      </p>
    </div>
  );
};

export default function Choosing() {
  return (
    <div className="flex w-full flex-col gap-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <Chart mode="single" />
        <Chart mode="multiple" />
        <Chart mode="checkbox" />
      </div>
      <p className="text-xs text-neutral-500">
        Click a branch in the third column and watch its own id arrive with all of its
        reports&rsquo; — the cascade is one selection change, not a click per card.
      </p>
    </div>
  );
}
