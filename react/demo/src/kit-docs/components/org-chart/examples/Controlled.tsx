import { useState } from "react";
import { Button, OrganizationChart } from "@cjlapao/ui-kit";
import type { OrgChartNode } from "@cjlapao/ui-kit";

/** Hand the chart `expandedIds` and it stops opening and shutting anything of its own
 *  accord: the toggle only reports, through onExpandedChange for the whole list and
 *  onToggle for the one card that moved, and nothing moves until the page writes the list
 *  back. That is also why `collapsible={false}` is safe here — with the page holding the
 *  list, the buttons below are the way in. The kit keeps its own branch collector
 *  private, so a page that wants "open everything" writes its own. */
const NODES: OrgChartNode[] = [
  {
    id: "ceo",
    label: "Dana Whitfield",
    description: "Chief Executive",
    icon: "Users",
    children: [
      {
        id: "eng",
        label: "Engineering",
        description: "18 people",
        icon: "Code",
        children: [
          { id: "platform", label: "Platform", description: "6 people", icon: "Shield" },
          { id: "apps", label: "Applications", description: "7 people", icon: "Globe" },
        ],
      },
      {
        id: "design",
        label: "Design",
        description: "5 people",
        icon: "Star",
        children: [{ id: "dieter", label: "Dieter Rams", description: "Product", icon: "User" }],
      },
    ],
  },
];

const branchIds = (nodes: OrgChartNode[]): string[] =>
  nodes.flatMap((node) =>
    node.children?.length ? [node.id, ...branchIds(node.children)] : [],
  );

const ALL = branchIds(NODES);

export default function Controlled() {
  const [expanded, setExpanded] = useState<string[]>(["ceo"]);
  const [last, setLast] = useState("nothing toggled yet");

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setExpanded(ALL)}>
          Open everything
        </Button>
        <Button size="sm" variant="outline" onClick={() => setExpanded([])}>
          Shut everything
        </Button>
      </div>
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-800">
        <OrganizationChart
          nodes={NODES}
          expandedIds={expanded}
          onExpandedChange={setExpanded}
          onToggle={(node, isOpen) => setLast(`“${node.label}” ${isOpen ? "opened" : "shut"}`)}
          ariaLabel="Company chart, held by the page"
        />
      </div>
      <p className="text-xs text-neutral-500">
        {expanded.length ? `open: ${expanded.join(", ")}` : "the open list is empty"} · {last}
      </p>
    </div>
  );
}
