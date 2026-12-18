import { CustomIcon, TimelinePanel } from "@cjlapao/ui-kit";
import type { TimelinePanelItem } from "@cjlapao/ui-kit";

const items: TimelinePanelItem[] = [
  {
    id: "initial",
    icon: <CustomIcon icon="Save" customSize={16} />,
    iconBackground: true,
    title: "Initial snapshot",
    subtitle: "2 days ago · 128 MB",
    isRoot: true,
    actions: [
      { label: "Revert", variant: "outline", color: "blue" },
      { label: "Delete", variant: "ghost", color: "rose", disabled: true },
    ],
    overflowActions: [
      { label: "Export", value: "export" },
      { label: "Rename", value: "rename" },
      { label: "Delete", value: "delete", danger: true },
    ],
  },
  {
    id: "post-migration",
    icon: <CustomIcon icon="Database" customSize={16} />,
    iconBackground: true,
    title: "Post-migration",
    subtitle: "28 hours ago · 134 MB",
    depth: 1,
  },
  {
    id: "baseline",
    icon: <CustomIcon icon="Docker" customSize={16} />,
    iconBackground: true,
    title: "Container baseline",
    subtitle: "27 hours ago · 96 MB",
    depth: 2,
    actions: [{ label: "Restore", variant: "outline", color: "blue" }],
  },
  {
    id: "live",
    icon: <CustomIcon icon="Rocket" customSize={16} />,
    title: "Live environment",
    subtitle: "Running · v2.4.1",
    isCurrent: true,
    actions: [{ label: "Snapshot", variant: "solid", color: "blue" }],
  },
];

export default function Anatomy() {
  return (
    <div className="w-full">
      <TimelinePanel
        title="Snapshots"
        headerAction={{
          label: "New snapshot",
          variant: "solid",
          color: "blue",
          size: "sm",
        }}
        items={items}
        tone="blue"
        variant="elevated"
        corner="rounded-lg"
      />
    </div>
  );
}
