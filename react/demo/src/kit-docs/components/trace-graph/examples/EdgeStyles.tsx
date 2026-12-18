import { TraceGraph } from "@cjlapao/ui-kit";
import type { TraceGraphEdge, TraceLineStyle, TraceGraphNode } from "@cjlapao/ui-kit";

const NODES: TraceGraphNode[] = [
  { id: "intake", label: "Intake", lane: "front", tone: "violet", status: "done" },
  { id: "plan", label: "Plan", lane: "planner", tone: "cyan", status: "done" },
  { id: "review", label: "Human review", lane: "front", tone: "sky", status: "done" },
  { id: "build", label: "Build", lane: "coder", tone: "amber", status: "done" },
  { id: "telemetry", label: "Telemetry", lane: "observer", tone: "slate", status: "done" },
  { id: "test", label: "Test", lane: "coder", tone: "emerald", status: "running" },
];
const EDGES: TraceGraphEdge[] = [
  { id: "intake:plan", source: "intake", target: "plan", tone: "violet", status: "done" },
  { id: "plan:review", source: "plan", target: "review", tone: "sky", status: "done", style: "dashed" },
  { id: "plan:build", source: "plan", target: "build", tone: "cyan", status: "done" },
  { id: "build:telemetry", source: "build", target: "telemetry", tone: "slate", status: "done", style: "dotted" },
  { id: "build:test", source: "build", target: "test", tone: "amber", status: "running" },
  { id: "test:build", source: "test", target: "build", tone: "rose", status: "done", style: "dash-dot" },
];

const LEGEND: [TraceLineStyle, string][] = [
  ["solid", "the run's spine"],
  ["dashed", "the human detour"],
  ["dotted", "what telemetry overhears"],
  ["dash-dot", "a retry, looping back"],
];

export default function EdgeStyles() {
  return <div className="w-full space-y-2">
    <TraceGraph nodes={NODES} edges={EDGES} layout="dependency" height={240}
      renderNodeTooltip={(node) => <span>{node.label}</span>} />
    <p className="text-xs text-neutral-600 dark:text-neutral-400">
      {LEGEND.map(([style, meaning], index) => <span key={style}>{index > 0 ? " · " : ""}
        <code className="font-mono">{style}</code> — {meaning}</span>)}
      . The retry really does run backwards; its explicit style outranks the dashed
      back-edge default, so the loop still reads as a retry.
    </p>
  </div>;
}
