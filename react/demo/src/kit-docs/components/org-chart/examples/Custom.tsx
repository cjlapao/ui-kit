import { OrganizationChart } from "@cjlapao/ui-kit";
import type { OrgChartNode, OrgChartRenderContext } from "@cjlapao/ui-kit";

/** `renderNode` is handed the node, its 1-based level (the same number the card carries in
 *  aria-level), whether it reads as chosen, whether it is open and whether it has
 *  children — and it replaces the icon, the label and the second line, and only those.
 *  The card, its roles, its states, the corner checkbox and the round toggle are still the
 *  component's, which is the point: a page can draw a different card without
 *  accidentally drawing a less accessible one. */
const NODES: OrgChartNode[] = [
  {
    id: "lead",
    label: "Head of Studio",
    description: "Amara Diallo",
    children: [
      {
        id: "research",
        label: "Research",
        description: "Three contracts",
        children: [
          { id: "ben", label: "Ben Ortiz", description: "Strategy" },
          { id: "chen", label: "Chen Wei", description: "Data" },
        ],
      },
      { id: "support", label: "Support", description: "On call, two people" },
    ],
  },
];

function cardContent({ node, level, selected, expanded, hasChildren }: OrgChartRenderContext) {
  return (
    <>
      <span className="flex w-full items-center justify-between gap-3">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
          Level {level}
        </span>
        {hasChildren ? (
          <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
            {expanded ? "open" : "closed"}
          </span>
        ) : null}
      </span>
      <span className="max-w-44 truncate text-sm font-semibold text-neutral-900 dark:text-neutral-50">
        {node.label}
      </span>
      {node.description ? (
        <span className="max-w-44 truncate text-xs text-neutral-500 dark:text-neutral-400">
          {node.description}
        </span>
      ) : null}
      {selected ? (
        <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">
          chosen
        </span>
      ) : null}
    </>
  );
}

export default function Custom() {
  return (
    <OrganizationChart
      nodes={NODES}
      renderNode={cardContent}
      selectionMode="multiple"
      tone="violet"
      ariaLabel="Studio chart with the page's own card content"
    />
  );
}
