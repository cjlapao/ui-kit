import { useEffect, useRef, useState } from "react";
import { TraceGraph } from "@cjlapao/ui-kit";
import type {
  TraceFollowMode,
  TraceGraphEdge,
  TraceGraphHandle,
  TraceGraphNode,
} from "@cjlapao/ui-kit";
import { createTraceFixture } from "../fixture";

const RUN = createTraceFixture(4);

export default function FollowRun() {
  const graph = useRef<TraceGraphHandle>(null);
  const [shown, setShown] = useState(1);
  const [follow, setFollow] = useState<TraceFollowMode>("following");
  const [last, setLast] = useState<TraceGraphNode | null>(null);

  // A run that has not finished arriving: one more point every nine hundred milliseconds.
  useEffect(() => {
    const timer = window.setInterval(
      () => setShown((value) => Math.min(RUN.nodes.length, value + 1)),
      900,
    );
    return () => window.clearInterval(timer);
  }, []);

  const shownNodes = RUN.nodes.slice(0, shown);
  const newest = shownNodes.length ? shownNodes[shownNodes.length - 1].id : "";
  const present = new Set(shownNodes.map((node) => node.id));
  const nodes: TraceGraphNode[] = shownNodes.map((node) => ({
    ...node,
    status: node.id === newest ? "running" : "done",
  }));
  const edges: TraceGraphEdge[] = RUN.edges
    .filter((edge) => present.has(edge.source) && present.has(edge.target))
    .map((edge) => ({ ...edge, status: edge.target === newest ? "running" : "done" }));

  return <div className="w-full space-y-3">
    <div className="flex flex-wrap gap-1.5">
      <button type="button" className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-neutral-700"
        onClick={() => graph.current?.fit()}>Frame what has arrived</button>
      <button type="button" className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-neutral-700"
        onClick={() => graph.current?.resumeFollowing()}>Catch up with it</button>
      <button type="button" className="rounded-md border border-neutral-200 px-2 py-1 text-xs dark:border-neutral-700"
        onClick={() => graph.current?.pauseFollowing()}>Hold the camera</button>
      <span className="self-center text-xs text-neutral-500 dark:text-neutral-400">
        The graph itself reports {follow}.
      </span>
    </div>
    <TraceGraph ref={graph} nodes={nodes} edges={edges} layout="timeline" height={300}
      followMode={follow} onFollowModeChange={setFollow} onNodeSelect={setLast}
      renderNodeTooltip={(node) => <span>{node.label ?? node.id}</span>} />
    <p className="text-xs text-neutral-600 dark:text-neutral-400">
      {last ? `The app was told about ${last.label ?? last.id}.` : "Nothing selected yet — a drag pauses the camera without help from this app."}
    </p>
  </div>;
}
