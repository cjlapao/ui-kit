import type { Box, PortSide } from './router';
import type { DiagramFlowPort, DiagramFlowShape } from './model';
import { diagramFlowShapeOutlinePoint } from './shapes';

export interface DiagramPort { side: PortSide; t: number; x: number; y: number }
export const DIAGRAM_SIDES: PortSide[] = ['top', 'right', 'bottom', 'left'];

/** Pick the nearest free attachment point with room for both connector rings. */
export function freeDiagramPort(box: Box, side: PortSide, occupied: readonly DiagramPort[], shape?: DiagramFlowShape): DiagramPort | null {
  const horizontal = side === 'top' || side === 'bottom';
  const length = horizontal ? box.width : box.height;
  const candidates: number[] = [];
  for (let offset = 0; offset <= length / 2 - 12; offset += 20) {
    candidates.push(length / 2 - offset);
    if (offset) candidates.push(length / 2 + offset);
  }
  const at = candidates.find(candidate => occupied.every(port => port.side !== side || Math.abs(port.t * length - candidate) >= 18));
  if (at === undefined) return null;
  return sidePoint(box, side, at / length, shape);
}

export function nearestDiagramSide(box: Box, x: number, y: number): PortSide {
  const distances = { top: Math.abs(y - box.y), right: Math.abs(x - box.x - box.width), bottom: Math.abs(y - box.y - box.height), left: Math.abs(x - box.x) };
  return DIAGRAM_SIDES.reduce((a, b) => distances[b] < distances[a] ? b : a);
}

/** A point on the side at parameter t (0–1 from the side's start). */
export function sidePoint(box: Box, side: PortSide, t: number, shape?: DiagramFlowShape): DiagramPort {
  const horizontal = side === 'top' || side === 'bottom';
  const at = t * (horizontal ? box.width : box.height);
  if (shape && shape !== 'card') {
    const point = diagramFlowShapeOutlinePoint(shape, box.width, box.height, side, t);
    return { side, t, x: box.x + point.x, y: box.y + point.y };
  }
  return { side, t, x: horizontal ? box.x + at : box.x + (side === 'right' ? box.width : 0), y: horizontal ? box.y + (side === 'bottom' ? box.height : 0) : box.y + at };
}

/** Resolve a node's declared ports to world points. Ports without an offset
 * auto-spread evenly along their side in declaration order and never overlap.
 * A `shape` lands every point on the drawn outline instead of the box. */
export function diagramFlowPortPoints(ports: readonly DiagramFlowPort[] | undefined, box: Box, shape?: DiagramFlowShape): Map<string, DiagramPort> {
  const map = new Map<string, DiagramPort>();
  if (!ports || ports.length === 0) return map;
  for (const side of DIAGRAM_SIDES) {
    const group = ports.filter(nodePort => nodePort.side === side);
    const spreadCount = group.filter(nodePort => nodePort.offset === undefined).length;
    let slot = 0;
    for (const nodePort of group) {
      const t = nodePort.offset === undefined ? ++slot / (spreadCount + 1) : Math.min(1, Math.max(0, nodePort.offset));
      map.set(nodePort.id, sidePoint(box, side, t, shape));
    }
  }
  return map;
}

/** Align facing ports when both sides have room at the same coordinate. */
export function alignedDiagramPorts(
  a: Box, aSide: PortSide, aUsed: readonly DiagramPort[],
  b: Box, bSide: PortSide, bUsed: readonly DiagramPort[],
  aShape?: DiagramFlowShape, bShape?: DiagramFlowShape,
): [DiagramPort, DiagramPort] | null {
  const horizontal = (aSide === 'right' && bSide === 'left' && a.x + a.width <= b.x) || (aSide === 'left' && bSide === 'right' && b.x + b.width <= a.x);
  const vertical = (aSide === 'bottom' && bSide === 'top' && a.y + a.height <= b.y) || (aSide === 'top' && bSide === 'bottom' && b.y + b.height <= a.y);
  if (!horizontal && !vertical) return null;
  const aStart = horizontal ? a.y : a.x, bStart = horizontal ? b.y : b.x;
  const aLength = horizontal ? a.height : a.width, bLength = horizontal ? b.height : b.width;
  const min = Math.max(aStart + 12, bStart + 12), max = Math.min(aStart + aLength - 12, bStart + bLength - 12);
  if (min > max) return null;
  const preferred = Math.min(max, Math.max(min, (aStart + aLength / 2 + bStart + bLength / 2) / 2));
  const used = [...aUsed.filter(p => p.side === aSide).map(p => aStart + p.t * aLength), ...bUsed.filter(p => p.side === bSide).map(p => bStart + p.t * bLength)];
  const candidates = [preferred, min, max, ...used.flatMap(point => [point - 18, point + 18])]
    .filter(point => point >= min && point <= max && used.every(other => Math.abs(point - other) >= 18 - 1e-7))
    .sort((x, y) => Math.abs(x - preferred) - Math.abs(y - preferred));
  const coordinate = candidates[0];
  if (coordinate === undefined) return null;
  const makePort = (box: Box, side: PortSide, start: number, length: number): DiagramPort => ({
    side, t: (coordinate - start) / length,
    x: horizontal ? box.x + (side === 'right' ? box.width : 0) : coordinate,
    y: horizontal ? coordinate : box.y + (side === 'bottom' ? box.height : 0),
  });
  const anchored = (box: Box, side: PortSide, start: number, length: number, shape?: DiagramFlowShape): DiagramPort =>
    shape && shape !== 'card' ? sidePoint(box, side, (coordinate - start) / length, shape) : makePort(box, side, start, length);
  return [anchored(a, aSide, aStart, aLength, aShape), anchored(b, bSide, bStart, bLength, bShape)];
}
