import { PORT_NORMALS, type PortSide } from './router';
import type { DiagramFlowCap } from './model';

export interface DiagramFlowCapPlacement { end: 'source' | 'target'; cap: DiagramFlowCap; x: number; y: number; angle: number }

/** Cap geometry pointing along +x with the tip anchored at the endpoint.
 * `arrow` uses the shared SVG marker; `none` draws nothing. */
const CAP_SHAPES: Partial<Record<DiagramFlowCap, { d: string; filled: boolean }>> = {
  'open-arrow': { d: 'M -9 -6 L 1 0 L -9 6', filled: false },
  'bulb': { d: 'M 0 -4 A 4 4 0 1 1 0 4 A 4 4 0 1 1 0 -4 Z', filled: true },
  'diamond': { d: 'M 0 -6 L 11 0 L 0 6 L -11 0 Z', filled: true },
};

/** Rotation that aims a cap out of the node through its port side. */
export function diagramFlowCapAngle(side: PortSide): number {
  const normal = PORT_NORMALS[side];
  return Math.atan2(normal.dy, normal.dx) * 180 / Math.PI;
}

export function DiagramFlowCapLayer({ caps, color }: { caps: DiagramFlowCapPlacement[]; color: string }) {
  return <>
    {caps.map(({ end, cap, x, y, angle }) => {
      const shape = CAP_SHAPES[cap];
      if (!shape) return null;
      return <path key={`${end}-${cap}`} data-diagram-cap={cap} data-diagram-cap-end={end} d={shape.d}
        transform={`translate(${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}) rotate(${Math.round(angle * 100) / 100})`}
        fill={shape.filled ? color : 'none'} stroke={shape.filled ? undefined : color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />;
    })}
  </>;
}
