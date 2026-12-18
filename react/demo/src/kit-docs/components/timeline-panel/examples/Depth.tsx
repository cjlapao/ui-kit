import { CustomIcon, TimelinePanel } from "@cjlapao/ui-kit";
import type { TimelinePanelItem } from "@cjlapao/ui-kit";

/**
 * Five rows asking for five indent columns. The component hands out three, so the
 * last two land in the same column — and the row with no icon still has its elbow
 * drawn to the middle of the 32px slot it does not have.
 */
const items: TimelinePanelItem[] = [
  {
    id: "train",
    icon: <CustomIcon icon="Folder" customSize={16} />,
    iconBackground: true,
    title: "Release train",
    subtitle: "The trunk every row hangs off",
    isRoot: true,
  },
  {
    id: "build",
    icon: <CustomIcon icon="Clock" customSize={16} />,
    title: "Build",
    subtitle: "44 minutes",
    depth: 1,
  },
  {
    id: "test",
    icon: <CustomIcon icon="Refresh" customSize={16} />,
    title: "Test",
    subtitle: "12 minutes",
    depth: 2,
  },
  {
    id: "package",
    icon: <CustomIcon icon="Download" customSize={16} />,
    title: "Package",
    subtitle: "3 minutes",
    depth: 3,
  },
  {
    id: "retire",
    title: "Retire the old image",
    subtitle: "Asked for a fourth column, got a third",
    depth: 4,
    isCurrent: true,
  },
];

export default function Depth() {
  return (
    <div className="w-full">
      <TimelinePanel title="Release pipeline" items={items} tone="teal" fullWidth />
    </div>
  );
}
