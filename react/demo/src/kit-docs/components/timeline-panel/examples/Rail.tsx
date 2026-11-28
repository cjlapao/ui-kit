import { CustomIcon, TimelinePanel } from "@cjlapao/ui-kit";
import type { TimelinePanelItem } from "@cjlapao/ui-kit";

/**
 * The same four rows twice. On the left the rail keeps the tone's own colours, draws
 * itself in and lets the rows arrive staggered; on the right one colour is asked for
 * everywhere, dots are put on the solid stretch of the trunk, and the animation is off.
 */
const items: TimelinePanelItem[] = [
  {
    id: "start",
    icon: <CustomIcon icon="Box" customSize={16} />,
    iconBackground: true,
    title: "Artifact built",
    isRoot: true,
  },
  { id: "scan", icon: <CustomIcon icon="Shield" customSize={16} />, title: "Scanned", depth: 1 },
  { id: "sign", icon: <CustomIcon icon="CheckCircle" customSize={16} />, title: "Signed" },
  {
    id: "ship",
    icon: <CustomIcon icon="Rocket" customSize={16} />,
    title: "Shipped",
    subtitle: "The trunk turns dashed below here",
    isCurrent: true,
  },
];

export default function Rail() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-2">
      <TimelinePanel title="The tone's own rail" items={items} tone="indigo" variant="outlined" />
      <TimelinePanel
        title="One stroke, dots, no animation"
        items={items}
        tone="indigo"
        variant="outlined"
        lineColor="#8b5cf6"
        showTrunkDots
        animate={false}
      />
    </div>
  );
}
