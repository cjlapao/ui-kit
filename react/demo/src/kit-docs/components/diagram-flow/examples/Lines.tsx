import { DiagramFlow, type DiagramFlowGraph } from '@cjlapao/ui-kit';

const graph: DiagramFlowGraph = {
  nodes: [
    { id: 'core', title: 'Core', subtitle: 'depends →', position: { x: 0, y: 0 }, tone: 'blue' },
    { id: 'store', title: 'Store', subtitle: 'solid · thick · straight', position: { x: 340, y: -80 }, shape: 'cylinder', tone: 'emerald' },
    { id: 'cache', title: 'Cache', subtitle: 'dashed · open arrows', position: { x: 340, y: 40 }, tone: 'amber' },
    { id: 'legacy', title: 'Legacy', subtitle: 'dotted · diamond', position: { x: 340, y: 160 }, tone: 'rose' },
    { id: 'vendor', title: 'Vendor', subtitle: 'curved · implements', position: { x: 340, y: 280 }, shape: 'cloud' },
  ],
  connections: [
    { id: 'core-store', sourceId: 'core', targetId: 'store', outcome: 'success', lineStyle: 'solid', weight: 'thick', route: 'straight', sourceCap: 'arrow', targetCap: 'arrow', count: 6, label: '6 tables' },
    { id: 'core-cache', sourceId: 'core', targetId: 'cache', outcome: 'unknown', lineStyle: 'dashed', route: 'straight', sourceCap: 'open-arrow', targetCap: 'open-arrow', label: 'inferred' },
    { id: 'core-legacy', sourceId: 'core', targetId: 'legacy', outcome: 'failure', lineStyle: 'dotted', weight: 'thin', route: 'orthogonal', sourceCap: 'diamond', targetCap: 'diamond', label: 'deprecated' },
    { id: 'core-vendor', sourceId: 'core', targetId: 'vendor', outcome: 'unknown', route: 'curved', sourceCap: 'none', targetCap: 'diamond', label: 'implements', animated: true },
  ],
};

export default function Lines() {
  return <DiagramFlow graph={graph} onChange={() => undefined} readOnly height={460} />;
}
