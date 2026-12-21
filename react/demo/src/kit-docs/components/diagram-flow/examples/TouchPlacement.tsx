import { useState } from 'react';
import { DiagramFlow, type DiagramFlowGraph } from '@cjlapao/ui-kit';

const start: DiagramFlowGraph = {
  nodes: [{ id: 'start', title: 'Start', position: { x: 0, y: 0 }, tone: 'blue' }],
  connections: [],
};

export default function TouchPlacement() {
  const [graph, setGraph] = useState(start);
  return <div className="mx-auto w-full max-w-sm">
    <DiagramFlow aria-label="Touch placement" graph={graph} onChange={setGraph}
      format="mobile" readOnly={false} height={440} />
    <div className="mt-2 flex items-center justify-between text-xs">
      <span aria-live="polite">{graph.nodes.length} steps · {graph.connections.length} connections</span>
      <button type="button" className="min-h-11 px-2 underline" onClick={() => setGraph(start)}>Start over</button>
    </div>
  </div>;
}
