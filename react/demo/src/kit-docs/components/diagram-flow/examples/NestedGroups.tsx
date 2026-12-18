import { useState } from 'react';
import { Button, DiagramFlow, applyDiagramFlowOperation, type DiagramFlowGraph } from '@cjlapao/ui-kit';

const base: DiagramFlowGraph = {
  nodes: [
    { id: 'ui', title: 'ui', subtitle: 'package', position: { x: 0, y: 40 }, tone: 'blue', shape: 'pill' },
    { id: 'forms', title: 'forms', subtitle: 'package', position: { x: 0, y: 200 }, tone: 'blue', shape: 'pill' },
    { id: 'kit', title: 'kit', subtitle: 'package', position: { x: 320, y: 40 }, tone: 'blue', shape: 'pill' },
    { id: 'core', title: 'core', subtitle: 'package', position: { x: 640, y: 40 }, tone: 'blue', shape: 'pill' },
    { id: 'api', title: 'api', subtitle: 'package', position: { x: 640, y: 200 }, tone: 'emerald', shape: 'pill' },
  ],
  connections: [
    { id: 'ui-core', sourceId: 'ui', targetId: 'core', outcome: 'success', label: '6 deps', count: 6 },
    { id: 'forms-core', sourceId: 'forms', targetId: 'core', outcome: 'success', label: '3 deps', count: 3 },
    { id: 'kit-core', sourceId: 'kit', targetId: 'core', outcome: 'success' },
    { id: 'kit-api', sourceId: 'kit', targetId: 'api', outcome: 'unknown', route: 'curved', sourceCap: 'none', targetCap: 'diamond', label: 'implements' },
  ],
  groups: [
    { id: 'apps', title: 'apps', subtitle: 'consumer tier', nodeIds: ['ui', 'forms'], tone: 'blue', kind: 'band' },
    { id: 'packages', title: 'packages', badge: '3 pkgs', nodeIds: ['kit'], tone: 'emerald' },
    { id: 'libs', title: 'libs', subtitle: 'shared core', nodeIds: ['core', 'api'], tone: 'amber', parentId: 'packages', fill: 'hatched' },
  ],
};

export default function NestedGroups() {
  const [graph, setGraph] = useState<DiagramFlowGraph>(base);
  const collapsed = !!graph.groups?.find(group => group.id === 'libs')?.collapsed;
  return <div className="grid gap-2">
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => setGraph(prev => applyDiagramFlowOperation(prev, { type: 'toggle-group', id: 'libs', collapsed: !collapsed }) ?? prev)}>{collapsed ? 'Expand libs' : 'Collapse libs'}</Button>
      <span className="text-xs text-neutral-500">Collapsed groups draw as one card with the member count; edges onto their members bundle onto the card with a count badge. Click the card to expand it again.</span>
    </div>
    <DiagramFlow graph={graph} onChange={next => setGraph(next)} readOnly={false} height={440} />
  </div>;
}
