import { OrganizationChart } from "@cjlapao/ui-kit";
import type { OrgChartNode } from "@cjlapao/ui-kit";

/** The nesting is the whole layout: no prop declares a level, a column or a width. Roots
 *  sit side by side in one centred row, each level under the last, joined by elbow lines
 *  that exist only while the branch above them is open — a shut branch renders no group,
 *  no connectors and no cards at all, so the chart shrinks rather than hides. The
 *  description is a second line of the same card, and a card without children gets no
 *  toggle, not even a disabled one. */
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
          { id: "ada", label: "Ada Lovelace", description: "APIs", icon: "User" },
          { id: "grace", label: "Grace Hopper", description: "Infrastructure", icon: "User" },
        ],
      },
      { id: "design", label: "Design", description: "5 people", icon: "Star" },
    ],
  },
  {
    id: "advisors",
    label: "Advisory board",
    description: "Meets quarterly",
    icon: "Shield",
    children: [{ id: "counsel", label: "Outside counsel", icon: "User" }],
  },
];

export default function Shape() {
  return <OrganizationChart nodes={NODES} ariaLabel="Company chart" />;
}
