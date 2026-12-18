import { useState } from 'react';
import { DiagramFlow, type DiagramFlowGraph } from '@cjlapao/ui-kit';

const initial: DiagramFlowGraph = {
  nodes: [
    { id: 'gateway', title: 'Gateway', subtitle: 'entry', position: { x: 0, y: 0 }, tone: 'blue', ports: [{ id: 'in', side: 'left', kind: 'in', label: 'Edge traffic', offset: 0.3 }, { id: 'out', side: 'right', kind: 'out', label: 'Routed calls' }] },
    { id: 'service', title: 'Orders', subtitle: 'service', position: { x: 300, y: 0 }, shape: 'hexagon', tone: 'emerald', ports: [{ id: 'api', side: 'left', kind: 'in', label: 'Orders API' }, { id: 'db', side: 'right', kind: 'out', label: 'Repository' }, { id: 'events', side: 'bottom', kind: 'out', tone: 'amber', label: 'Domain events' }] },
    { id: 'db', title: 'Store', subtitle: 'postgres', position: { x: 600, y: 0 }, shape: 'cylinder', tone: 'violet', ports: [{ id: 'sql', side: 'left', kind: 'in', label: 'SQL' }] },
    { id: 'bus', title: 'Events', subtitle: 'bus', position: { x: 300, y: 220 }, shape: 'queue', ports: [{ id: 'topic', side: 'top', kind: 'in', label: 'orders.*', offset: 0.5 }] },
  ],
  connections: [
    { id: 'gw-svc', sourceId: 'gateway', targetId: 'service', outcome: 'success', fromPort: 'out', toPort: 'api' },
    { id: 'svc-db', sourceId: 'service', targetId: 'db', outcome: 'success', fromPort: 'db', toPort: 'sql' },
    { id: 'svc-bus', sourceId: 'service', targetId: 'bus', outcome: 'unknown', fromPort: 'events', toPort: 'topic', animated: true },
  ],
};

export default function Ports() {
  const [graph] = useState(initial);
  const [lastPort, setLastPort] = useState('');
  return <div className="flex flex-col gap-2">
    <DiagramFlow graph={graph} onChange={() => undefined} readOnly height={420} onPortClick={(nodeId, portId) => setLastPort(`${nodeId} · ${portId}`)} />
    <p className="text-xs text-neutral-500" aria-live="polite">{lastPort ? `Last port activated: ${lastPort}` : 'Hover or tab to a port chip to read its label; click or press Enter to report it.'}</p>
  </div>;
}
