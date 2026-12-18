import { CustomIcon, TimelinePanel } from "@cjlapao/ui-kit";
import type { TimelinePanelItem } from "@cjlapao/ui-kit";

const withMenu: TimelinePanelItem[] = [
  {
    id: "note",
    icon: <CustomIcon icon="Search" customSize={16} />,
    iconBackground: true,
    title: "A row with nothing but a menu",
    subtitle: "The ⋮ button is the only control on this card",
    isRoot: true,
    overflowActions: [
      { label: "Open", value: "open" },
      { label: "Pin", value: "pin" },
      { label: "Archive", value: "archive", disabled: true },
    ],
  },
];

export default function Words() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      <TimelinePanel title="No words given" items={[]} tone="blue" />
      <TimelinePanel
        title="Words the page wrote"
        items={[]}
        tone="blue"
        emptyState="No snapshots yet — create one."
      />
      <TimelinePanel title="The kit names the menu" items={withMenu} tone="blue" />
    </div>
  );
}
