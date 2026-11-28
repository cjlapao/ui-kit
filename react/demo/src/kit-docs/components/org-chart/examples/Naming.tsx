import { useState } from "react";
import { Button, OrganizationChart } from "@cjlapao/ui-kit";
import type { OrgChartNode } from "@cjlapao/ui-kit";

/** The container is named once, from `ariaLabel`, and keeps that name when the org goes
 *  away: the empty state is the same role="tree" box with a centred line of text inside it,
 *  so a screen reader still announces which chart it is looking at. With no
 *  emptyMessage the box renders with nothing inside — no row, no placeholder, no word
 *  from the kit — and nothing is announced politely either, because there is no live
 *  region: whatever emptied the chart has to say so itself. */
const NODES: OrgChartNode[] = [
  {
    id: "head",
    label: "Practice lead",
    description: "Nadia Haddad",
    icon: "Users",
    children: [
      { id: "sam", label: "Sam Okafor", description: "Clinics", icon: "User" },
      { id: "noah", label: "Noah Berg", description: "Finance", icon: "User" },
    ],
  },
];

export default function Naming() {
  const [filled, setFilled] = useState(true);
  const nodes = filled ? NODES : [];

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Button size="sm" variant="outline" onClick={() => setFilled((value) => !value)}>
        {filled ? "Empty the org" : "Hand the org back"}
      </Button>
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800">
        <OrganizationChart
          nodes={nodes}
          ariaLabel="Practice chart"
          emptyMessage="No one is listed yet"
        />
      </div>
      <div className="rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700">
        <OrganizationChart nodes={[]} ariaLabel="Practice chart, with no message to offer" />
      </div>
    </div>
  );
}
