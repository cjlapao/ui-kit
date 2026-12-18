import type { MouseEvent as ReactMouseEvent } from 'react';
import type { TrueColor } from '../../theme/Theme';

export interface DiagramFlowMinimapNode { id: string; x: number; y: number; width: number; height: number; tone?: TrueColor; dimmed?: boolean }
export interface DiagramFlowMinimapGroup { id: string; x: number; y: number; width: number; height: number; tone?: TrueColor }
export interface DiagramFlowMinimapProps {
  world: { width: number; height: number };
  nodes: readonly DiagramFlowMinimapNode[];
  groups: readonly DiagramFlowMinimapGroup[];
  /** The visible rectangle in world coordinates. */
  view: { x: number; y: number; width: number; height: number };
  /** World coordinate of a click; the diagram centres its viewport there. */
  onJump?: (x: number, y: number) => void;
  /** Accessible name from the application's locale. */
  label: string;
}

/** A schematic overview: group regions wash behind node dots, dimmed nodes stay faded, and the viewport rectangle shows where the picture is. Coordinates are the canvas's own, scaled by the viewBox. */
export function DiagramFlowMinimap({ world, nodes, groups, view, onJump, label }: DiagramFlowMinimapProps) {
  const width = 176;
  const worldWidth = Math.max(1, world.width), worldHeight = Math.max(1, world.height);
  const height = Math.max(64, Math.min(140, Math.round(width * worldHeight / worldWidth)));
  const onClick = (event: ReactMouseEvent<SVGSVGElement>) => {
    if (!onJump) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    onJump(((event.clientX - rect.left) / rect.width) * worldWidth, ((event.clientY - rect.top) / rect.height) * worldHeight);
  };
  return <svg data-diagram-minimap role="img" aria-label={label} width={width} height={height} viewBox={`0 0 ${worldWidth} ${worldHeight}`} preserveAspectRatio="none" onClick={onClick} style={{ display: 'block', borderRadius: 8, border: '1px solid var(--color-neutral-300, #d4d4d4)', background: 'color-mix(in srgb, var(--color-white, #fff) 88%, transparent)', boxShadow: '0 1px 2px rgb(0 0 0 / .06)', cursor: onJump ? 'pointer' : undefined }}>
    {groups.map(group => <rect key={group.id} data-diagram-minimap-group={group.id} x={group.x} y={group.y} width={Math.max(0, group.width)} height={Math.max(0, group.height)} rx={10} fill={`var(--color-${group.tone ?? 'blue'}-500)`} fillOpacity=".14" stroke={`var(--color-${group.tone ?? 'blue'}-500)`} strokeOpacity=".5" />)}
    {nodes.map(node => <rect key={node.id} data-diagram-minimap-node={node.id} x={node.x} y={node.y} width={Math.max(2, node.width)} height={Math.max(2, node.height)} rx={4} fill={`var(--color-${node.tone ?? 'blue'}-500)`} fillOpacity=".85" opacity={node.dimmed ? .45 : undefined} />)}
    <rect data-diagram-minimap-viewport x={view.x} y={view.y} width={Math.max(0, view.width)} height={Math.max(0, view.height)} fill="none" stroke="var(--color-blue-600, #2563eb)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
  </svg>;
}
