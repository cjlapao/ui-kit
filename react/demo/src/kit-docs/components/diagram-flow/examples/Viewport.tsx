import { useRef, useState } from 'react';
import { Button, DiagramFlow, type DiagramFlowGraph, type DiagramFlowHandle, type DiagramFlowViewport } from '@cjlapao/ui-kit';

const nodes = Array.from({ length: 24 }, (_, i) => ({
  id: `n${i}`,
  title: `Service ${i}`,
  subtitle: i % 4 === 0 ? 'edge tier' : undefined,
  position: { x: (i % 8) * 240, y: Math.floor(i / 8) * 160 },
  tone: (i < 8 ? 'blue' : i < 16 ? 'emerald' : 'amber') as 'blue' | 'emerald' | 'amber',
  state: i % 7 === 0 ? ('dimmed' as const) : undefined,
  badges: i % 5 === 0 ? [{ label: 'computed', tone: 'amber' as const }] : undefined,
}));

const graph: DiagramFlowGraph = {
  groups: [{ id: 'front', title: 'Frontend tier', tone: 'blue', nodeIds: nodes.slice(0, 8).map(n => n.id) }],
  nodes,
  connections: nodes.slice(1).map((node, i) => ({ id: `e${i}`, sourceId: nodes[i]!.id, targetId: node.id, outcome: 'success' as const })),
};

export default function Viewport() {
  const ref = useRef<DiagramFlowHandle>(null);
  const [minimap, setMinimap] = useState(true);
  const [viewport, setViewport] = useState<DiagramFlowViewport>({ x: 0, y: 0, zoom: 1 });
  const download = async (format: 'png' | 'svg') => {
    const blob = await ref.current?.exportImage(format);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `architecture.${format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  return <div className="flex flex-col gap-2">
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" onClick={() => ref.current?.fitTo(nodes.map(node => node.id), { padding: 48 })}>Fit all</Button>
      <Button variant="outline" onClick={() => ref.current?.focus('n10')}>Focus Service 10</Button>
      <Button variant="outline" onClick={() => ref.current?.setViewport({ x: 0, y: 0, zoom: 1 })}>Reset view</Button>
      <Button variant={minimap ? 'solid' : 'outline'} onClick={() => setMinimap(value => !value)}>Minimap</Button>
      <Button variant="outline" onClick={() => void download('svg')}>Export SVG</Button>
      <Button variant="outline" onClick={() => void download('png')}>Export PNG</Button>
      <span className="text-xs text-neutral-500">x {Math.round(viewport.x)} · y {Math.round(viewport.y)} · zoom {viewport.zoom.toFixed(2)}</span>
    </div>
    <DiagramFlow ref={ref} graph={graph} onChange={() => undefined} readOnly minimap={minimap} onViewportChange={setViewport} height={430} />
  </div>;
}
