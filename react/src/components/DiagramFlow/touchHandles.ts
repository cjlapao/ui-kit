import type { CSSProperties } from 'react';
import type { DiagramPort } from './ports';
import { PORT_NORMALS, type Box } from './router';

type Point = { x: number; y: number };
export const isDirectPointer = (type: string) => type === 'touch' || type === 'pen';
export const dragThreshold = (type: string) => isDirectPointer(type) ? 8 : 4;

// Positions are canvas units. The button is transparent around the painted
// grip, so zooming out never shrinks the area a finger can pick up.
export function gripStyle(point: Point, zoom: number): CSSProperties {
  const size = 44 / zoom;
  return { width: size, height: size, left: point.x - size / 2, top: point.y - size / 2,
    '--grip-scale': 1 / zoom } as CSSProperties;
}

export function sideGripLayout(ports: DiagramPort[], zoom: number, resize: Point, obstacles: Box[], chips: Point[]) {
  const radius = 22 / zoom;
  const used = [resize];
  const result = new Map<string, CSSProperties>();
  // Start at the outline and move out along its normal when two targets
  // would compete. Leave an unplaceable side available on keyboard focus.
  for (const port of ports) {
    const normal = PORT_NORMALS[port.side];
    for (const pixels of [0, 22, 44]) {
      const x = port.x + normal.dx * pixels / zoom, y = port.y + normal.dy * pixels / zoom;
      if (used.some(p => Math.abs(p.x - x) < radius * 2 && Math.abs(p.y - y) < radius * 2)) continue;
      if (chips.some(p => Math.abs(p.x - x) < radius + 7 && Math.abs(p.y - y) < radius + 7)) continue;
      if (obstacles.some(b => x + radius > b.x && x - radius < b.x + b.width && y + radius > b.y && y - radius < b.y + b.height)) continue;
      used.push({ x, y });
      result.set(port.side, { ...gripStyle({ x, y }, zoom), '--grip-link': pixels / zoom + 'px' } as CSSProperties);
      break;
    }
  }
  return result;
}
