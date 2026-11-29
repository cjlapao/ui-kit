import { useRef, useState } from "react";
import { TraceGraph } from "@cjlapao/ui-kit";
import type { TraceGraphEdge, TraceGraphHandle, TraceGraphNode, TraceGraphViewport } from "@cjlapao/ui-kit";
import { createTraceFixture } from "../fixture";

const RUN = createTraceFixture(1);
const nodes: TraceGraphNode[] = RUN.nodes.map((node) => ({ ...node, status: "done" }));
const edges: TraceGraphEdge[] = RUN.edges.map((edge) => ({ ...edge, status: "done" }));

export default function LockedViewer() {
  const graph = useRef<TraceGraphHandle>(null);
  const [viewport, setViewport] = useState<TraceGraphViewport>({ x: 0, y: 0, zoom: 1 });

  return <div className="w-full space-y-3">
    <div className="flex flex-wrap gap-1.5">
      <button type="button" className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-neutral-700"
        onClick={() => graph.current?.fit(false)}>Fit it</button>
      <button type="button" className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-neutral-700"
        onClick={() => graph.current?.zoomTo(3)}>Ask for the ceiling</button>
      <button type="button" className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-neutral-700"
        onClick={() => graph.current?.zoomTo(0.01)}>Ask for less than the floor</button>
    </div>
    <TraceGraph ref={graph} nodes={nodes} edges={edges} height={260} renderer="canvas"
      minZoom={0.2} maxZoom={3} disableZoomOutWhenFitted animation={false} showLabels="hover"
      onViewportChange={setViewport} />
    <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
      zoom {viewport.zoom.toFixed(2)} — every command is clamped, and once everything fits that is as
      far out as this viewer goes.
    </p>
  </div>;
}
