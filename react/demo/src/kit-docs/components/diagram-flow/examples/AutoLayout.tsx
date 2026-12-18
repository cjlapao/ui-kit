import { useState } from 'react';
import { autoLayoutDiagramFlow, DiagramFlow, type DiagramFlowInputGraph } from '@cjlapao/ui-kit';

// Generated input needs ids and connections; positions are optional.
const initial: DiagramFlowInputGraph = {
  nodes: [
    { id: 'request', title: 'Request' },
    { id: 'validate', title: 'Validate' },
    { id: 'cache', title: 'Cache' },
    { id: 'service', title: 'Service', shape: 'component' },
    { id: 'store', title: 'Database', shape: 'cylinder' },
  ],
  connections: [
    { id: 'request-validate', sourceId: 'request', targetId: 'validate', outcome: 'success' },
    { id: 'validate-cache', sourceId: 'validate', targetId: 'cache', outcome: 'success' },
    { id: 'validate-service', sourceId: 'validate', targetId: 'service', outcome: 'success' },
    { id: 'cache-store', sourceId: 'cache', targetId: 'store', outcome: 'success' },
    { id: 'service-store', sourceId: 'service', targetId: 'store', outcome: 'success' },
    { id: 'retry', sourceId: 'store', targetId: 'service', outcome: 'loop' },
  ],
  groups: [
    { id: 'ingress', title: 'Ingress', nodeIds: ['request', 'validate'], tone: 'blue' },
    { id: 'backend', title: 'Backend', nodeIds: ['cache', 'service', 'store'], tone: 'violet' },
  ],
};

export default function AutoLayout() {
  const [graph, setGraph] = useState<DiagramFlowInputGraph>(initial);
  return <div className="space-y-3">
    <div className="flex gap-2">
      <button type="button" className="rounded border px-3 py-1 text-sm" onClick={() => setGraph(autoLayoutDiagramFlow(graph, { mode: 'all', direction: 'horizontal' }))}>Arrange horizontally</button>
      <button type="button" className="rounded border px-3 py-1 text-sm" onClick={() => setGraph(autoLayoutDiagramFlow(graph, { mode: 'all', direction: 'vertical' }))}>Arrange vertically</button>
    </div>
    <DiagramFlow graph={graph} onChange={setGraph} readOnly={false} fitOnLoad height={420} />
  </div>;
}
