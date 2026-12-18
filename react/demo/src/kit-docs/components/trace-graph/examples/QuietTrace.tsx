import { TraceGraph } from "@cjlapao/ui-kit";
import type { TraceGraphEdge, TraceGraphNode } from "@cjlapao/ui-kit";
import { createTraceFixture } from "../fixture";

const RUN = createTraceFixture(2);
const nodes: TraceGraphNode[] = RUN.nodes.map((node) => ({ ...node, status: "done" }));
const edges: TraceGraphEdge[] = RUN.edges.map((edge) => ({ ...edge, status: "done" }));

export default function QuietTrace() {
  return <div className="w-full space-y-2">
    <TraceGraph nodes={nodes} edges={edges} layout="dependency" height={280} renderer="canvas"
      animation={false} glow="none" sparkles={false} showLabels={false} hoverHighlight={false}
      grid={false} tone="none" variant="simple" />
    <p className="text-xs text-neutral-600 dark:text-neutral-400">
      Nothing moves, nothing glows, and there is no lattice: a picture of the run for a page that is
      already loud. It is still one focusable region, so the arrow keys still walk it.
    </p>
  </div>;
}
