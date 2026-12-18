import { TraceGraph } from "@cjlapao/ui-kit";
import type { TraceGraphProps } from "@cjlapao/ui-kit";

const BUTTONS: NonNullable<TraceGraphProps["labels"]> = {
  fit: "Frame the run",
  zoomIn: "Closer",
  zoomOut: "Further",
  search: "Find a step",
  follow: "Keep up",
  resume: "Catch up",
  pause: "Hold still",
  details: "Open the step",
  close: "Put it away",
  help: "Arrow keys walk the run; Enter opens the step the focus is on.",
  empty: "Nothing has run yet",
};

export default function NamedButtons() {
  return <div className="w-full space-y-3">
    <TraceGraph nodes={[]} edges={[]} height={180} labels={BUTTONS}
      ariaLabel="What the build agent did, and in what order"
      emptyState="This run has no recorded steps yet." />
    <p className="text-xs text-neutral-600 dark:text-neutral-400">
      Every sentence here is the app's, including the help text the region is described by. The one
      the region is named with had to come through ariaLabel, which is the only route to it.
    </p>
  </div>;
}
