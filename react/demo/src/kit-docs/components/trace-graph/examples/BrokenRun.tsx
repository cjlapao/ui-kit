import { useState } from "react";
import { TraceGraph } from "@cjlapao/ui-kit";
import type { TraceDiagnostic, TraceGraphEdge, TraceGraphNode } from "@cjlapao/ui-kit";

const NODES: TraceGraphNode[] = [
  { id: "intake", label: "Intake", lane: "front", tone: "violet", status: "done" },
  { id: "intake", label: "Intake, twice", lane: "front", tone: "violet", status: "done" },
  { id: "plan", label: "Plan", lane: "planner", tone: "cyan", status: "done" },
  { id: "build", label: "Build", lane: "coder", tone: "amber", status: "done" },
];
const EDGES: TraceGraphEdge[] = [
  { id: "intake:plan", source: "intake", target: "plan", tone: "violet", status: "done" },
  { id: "plan:build", source: "plan", target: "build", tone: "cyan", status: "done" },
  { id: "build:plan", source: "build", target: "plan", tone: "amber", status: "done" },
  { id: "plan:ghost", source: "plan", target: "never-arrived", tone: "rose", status: "done" },
];

export default function BrokenRun() {
  const [warnings, setWarnings] = useState<readonly TraceDiagnostic[]>([]);
  return <div className="w-full space-y-2">
    <TraceGraph nodes={NODES} edges={EDGES} layout="dependency" height={220} renderer="canvas"
      animation={false} onDiagnostics={setWarnings} />
    <ul className="space-y-0.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
      {warnings.length === 0 ? <li>Nothing reported yet.</li> : null}
      {warnings.map((warning) => (
        <li key={`${warning.kind}-${warning.id}`}>{warning.kind} — {warning.id}</li>
      ))}
    </ul>
    <p className="text-xs text-neutral-600 dark:text-neutral-400">
      The duplicated id, the connection with a target that was never in the array and the two points
      that only feed each other are all still drawn, or quietly not drawn, while this list says what
      was wrong with the data.
    </p>
  </div>;
}
