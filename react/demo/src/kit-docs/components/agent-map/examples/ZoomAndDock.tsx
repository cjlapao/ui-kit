import { useState } from "react";
import { AgentMap } from "@cjlapao/ui-kit";
import type { AgentMapProject } from "@cjlapao/ui-kit";

const FLEET: AgentMapProject[] = [
  {
    id: "atlas",
    name: "Atlas",
    agents: [
      { id: "atlas-1", name: "Builder", status: "working", activity: "Implementing checkout" },
      { id: "atlas-2", name: "Reviewer", status: "attention", activity: "Waiting for approval" },
      { id: "atlas-3", name: "Tester", status: "blocked", activity: "Blocked on failing CI" },
      { id: "atlas-4", name: "Planner", status: "working", activity: "Planning the release" },
    ],
  },
  {
    id: "orbit",
    name: "Orbit",
    agents: [
      { id: "orbit-1", name: "Builder", status: "completed", activity: "Implementation complete" },
    ],
  },
];

/**
 * Everything about how the map fits its container is measured, not guessed, so the only way
 * to read these two rules is to change the width and watch.
 *
 * The inspector docks beside the map while the map column keeps `inspectorMinMainWidth`
 * pixels for itself once the inspector's own column is taken out; below that floor it stacks
 * underneath. `narrowBelow` is the harder break: under it the map gives up the canvas
 * entirely and becomes a list of projects. Only width triggers that break — a short container
 * keeps the map and scrolls.
 *
 * `zoomable` adds the pill (fit, out, percentage, in) over the map and honours ctrl / ⌘ with
 * the wheel. Zoom scales the canvas inside a fixed frame, so the map keeps its horizontal
 * scroll and gains vertical panning while zoomed.
 */
export default function ZoomAndDock() {
  const [width, setWidth] = useState(720);

  return (
    <div className="w-full space-y-3">
      <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
        card width
        <input
          type="range"
          min={320}
          max={960}
          value={width}
          onChange={(event) => setWidth(Number(event.target.value))}
        />
        <code>{width}px</code>
      </label>

      <div className="mx-auto" style={{ width }}>
        <AgentMap
          projects={FLEET}
          defaultExpandedProjectId="atlas"
          live
          ariaLabel="Release fleet"
          zoomable
          narrowBelow={420}
          inspectorMinMainWidth={380}
        />
      </div>
    </div>
  );
}
