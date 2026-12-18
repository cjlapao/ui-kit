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

export default function Loaders() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      <TimelinePanel
        title="Nothing yet"
        items={[]}
        tone="blue"
        loading
        loaderType="skeleton"
        skeletonRows={3}
        headerAction={{ label: "New", variant: "solid", color: "blue" }}
      />
      <TimelinePanel
        title="Refreshing"
        items={items}
        tone="blue"
        loading
        headerAction={{ label: "New", variant: "solid", color: "blue" }}
      />
      <TimelinePanel
        title="Fetching"
        items={items}
        tone="blue"
        loading
        loaderType="progress"
        loaderProps={{ title: "Syncing the registry" }}
      />
    </div>
  );
}
