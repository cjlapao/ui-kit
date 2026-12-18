import { useState } from 'react';
import { DIAGRAM_FLOW_FILLS, DiagramFlow, type DiagramFlowFill, type DiagramFlowGraph } from '@cjlapao/ui-kit';

const initial: DiagramFlowGraph = {
  nodes: [
    { id: 'core', title: 'Core', subtitle: 'hexagon', position: { x: 0, y: 0 }, shape: 'hexagon', tone: 'blue' },
    { id: 'store', title: 'Store', subtitle: 'cylinder', position: { x: 280, y: 0 }, shape: 'cylinder', tone: 'emerald' },
    { id: 'topic', title: 'Events', subtitle: 'queue', position: { x: 560, y: 0 }, shape: 'queue', tone: 'amber' },
    { id: 'vendor', title: 'Vendor', subtitle: 'cloud', position: { x: 0, y: 200 }, shape: 'cloud', tone: 'violet' },
    { id: 'operator', title: 'Operator', subtitle: 'actor', position: { x: 280, y: 200 }, shape: 'actor', tone: 'rose' },
    { id: 'flag', title: 'Feature', subtitle: 'pill', position: { x: 560, y: 200 }, shape: 'pill' },
    { id: 'decision', title: 'Approve?', subtitle: 'diamond', position: { x: 0, y: 400 }, shape: 'diamond', tone: 'amber' },
    { id: 'document', title: 'Spec', subtitle: 'document', position: { x: 280, y: 400 }, shape: 'document', tone: 'blue' },
    { id: 'folder', title: 'Sources', subtitle: 'folder', position: { x: 560, y: 400 }, shape: 'folder', tone: 'emerald' },
    { id: 'package', title: 'Package', subtitle: 'package', position: { x: 0, y: 650 }, shape: 'package', tone: 'violet' },
    { id: 'component', title: 'API', subtitle: 'component', position: { x: 280, y: 650 }, shape: 'component', tone: 'blue' },
    { id: 'deployment', title: 'Server', subtitle: 'deployment', position: { x: 560, y: 650 }, shape: 'deployment', tone: 'emerald' },
    { id: 'event', title: 'Event', subtitle: 'circle', position: { x: 0, y: 900 }, shape: 'circle', tone: 'rose' },
    { id: 'input', title: 'Input', subtitle: 'parallelogram', position: { x: 280, y: 900 }, shape: 'parallelogram', tone: 'amber' },
    { id: 'stack', title: 'Workers', subtitle: 'stack', position: { x: 560, y: 900 }, shape: 'stack', tone: 'violet' },
  ],
  connections: [
    { id: 'core-store', sourceId: 'core', targetId: 'store', outcome: 'success' },
    { id: 'store-topic', sourceId: 'store', targetId: 'topic', outcome: 'success' },
    { id: 'operator-core', sourceId: 'operator', targetId: 'core', outcome: 'unknown' },
    { id: 'vendor-topic', sourceId: 'vendor', targetId: 'topic', outcome: 'failure' },
  ],
};

export default function Shapes() {
  const [graph, setGraph] = useState(initial);
  const [fill, setFill] = useState<DiagramFlowFill | ''>('');
  return <div className="flex flex-col gap-3">
    <label className="flex items-center gap-2 text-sm">
      Fill
      <select value={fill} onChange={event => { const next = event.target.value as DiagramFlowFill | ''; setFill(next); setGraph(current => ({ ...current, nodes: current.nodes.map(node => ({ ...node, ...(next ? { fill: next } : { fill: undefined }) })) })); }} className="rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700">
        <option value="">Default (solid)</option>
        {DIAGRAM_FLOW_FILLS.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
    </label>
    <DiagramFlow graph={graph} onChange={setGraph} readOnly={false} fitOnLoad height={620} />
  </div>;
}
