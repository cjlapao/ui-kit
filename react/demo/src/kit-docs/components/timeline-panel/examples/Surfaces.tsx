import { TimelinePanel } from "@cjlapao/ui-kit";
import type { TimelinePanelItem } from "@cjlapao/ui-kit";

const items: TimelinePanelItem[] = [
  { id: "one", title: "Card above the surface", subtitle: "Nothing set on purpose" },
  { id: "two", title: "Card on its own colour", subtitle: "Where raisedSurface earns its keep" },
];

export default function Surfaces() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="grid gap-4 rounded-xl bg-gradient-to-br from-indigo-200 via-neutral-100 to-rose-200 p-4 dark:from-slate-900 dark:via-neutral-950 dark:to-indigo-950 sm:grid-cols-2">
        <TimelinePanel
          title="Glass"
          items={items}
          tone="violet"
          variant="glass"
          corner="rounded-xl"
          padding="md"
          vibrancy="high"
          glassOpacity="light"
          specularMode="halo"
        />
        <TimelinePanel
          title="Liquid glass"
          items={items}
          tone="violet"
          variant="liquid-glass"
          corner="rounded-xl"
          padding="md"
          specularMode="none"
        />
      </div>

      <div className="grid gap-4 rounded-xl bg-teal-50 p-4 dark:bg-teal-950 sm:grid-cols-2">
        <TimelinePanel title="Tonal, no lift" items={items} tone="teal" variant="tonal" />
        <TimelinePanel
          title="Tonal, raised"
          items={items}
          tone="teal"
          variant="tonal"
          raisedSurface
        />
      </div>
    </div>
  );
}
