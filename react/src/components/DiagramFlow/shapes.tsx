import type { TrueColor } from '../../theme/Theme';
import type { SurfaceVariant } from '../../theme/Theme';
import { DIAGRAM_FLOW_SHAPES, type DiagramFlowFill, type DiagramFlowShape } from './model';

/**
 * Geometry for one non-card node outline, computed in node-local coordinates
 * (0,0)..(width,height). Every outline passes through the bounding box at
 * each side's midpoint, and `diagramFlowShapeOutlinePoint` below resolves ANY
 * (side, t) attachment to the exact point on the drawn outline, so a
 * connector touching a port also visually touches the shape's border.
 */
export interface DiagramFlowShapeGeometry {
  /** Outline path in node-local coordinates. */
  d: string;
  /** Extra content padding so text stays inside the outline's inner box. */
  inset: { top: number; right: number; bottom: number; left: number };
  /** Whether the node's own surface is clipped to this outline. False for
   * the card, whose rounded Panel already is its own surface. */
  clips: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(min, value), max);
const round = (value: number) => Math.round(value * 100) / 100;
const at = (value: number) => round(value);

/* One source of truth per shape parameter: the outline paths and the port
 * anchors below must never drift apart, so both read these. */
const hexB = (w: number) => clamp(w * 0.22, 10, Math.min(40, w / 3));
const cylinderRy = (h: number) => clamp(h * 0.16, 5, 14);
const queueRr = (w: number, h: number) => Math.min(10, h / 4, w / 2);
const actorR = (w: number, h: number) => clamp(Math.min(w, h) * 0.16, 6, Math.max(6, h / 4 - 2));

type Point = { x: number; y: number };
/** Polygonal outlines share their vertices with the port intersection logic. */
function architecturePolygon(shape: DiagramFlowShape, w: number, h: number): Point[] | undefined {
  const fold = Math.min(w * .16, h * .24, 24), tab = Math.min(w * .35, 68), lip = Math.min(h * .16, 16);
  const pts = (...coords: number[]) => Array.from({ length: coords.length / 2 }, (_, i) => ({ x: coords[i * 2], y: coords[i * 2 + 1] }));
  switch (shape) {
    case 'diamond': return pts(w / 2, 0, w, h / 2, w / 2, h, 0, h / 2);
    case 'document': return pts(0, 0, w - fold, 0, w, fold, w, h, 0, h);
    case 'folder': return pts(0, 0, tab, 0, tab + lip, lip, w, lip, w, h, 0, h);
    case 'package': return pts(0, 0, tab, 0, tab + lip, lip, w, lip, w, h, 0, h);
    case 'component': return pts(0, 0, w, 0, w, h, 0, h);
    case 'deployment': return pts(0, lip, lip, 0, w, 0, w, h - lip, w - lip, h, 0, h);
    case 'parallelogram': { const slant = Math.min(w * .18, 40); return pts(slant, 0, w, 0, w - slant, h, 0, h); }
    case 'stack': return pts(0, lip, lip, lip, lip, 0, w, 0, w, h - lip, w - lip, h - lip, w - lip, h, 0, h);
    default: return undefined;
  }
}
function polygonAnchor(points: Point[], side: 'top' | 'right' | 'bottom' | 'left', t: number, w: number, h: number): Point {
  const horizontal = side === 'top' || side === 'bottom', axis = horizontal ? 'x' : 'y', other = horizontal ? 'y' : 'x';
  const coordinate = t * (horizontal ? w : h), hits: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], delta = b[axis] - a[axis];
    if (Math.abs(delta) < 1e-9) { if (Math.abs(coordinate - a[axis]) < 1e-9) hits.push(a[other], b[other]); continue; }
    const f = (coordinate - a[axis]) / delta;
    if (f >= -1e-9 && f <= 1 + 1e-9) hits.push(a[other] + f * (b[other] - a[other]));
  }
  const value = (side === 'top' || side === 'left') ? Math.min(...hits) : Math.max(...hits);
  return horizontal ? { x: coordinate, y: value } : { x: value, y: coordinate };
}

// The cloud is a chain of quadratic Béziers. Intersect the same curves used
// by its path with the requested horizontal or vertical line.
const cloudCurves: readonly [number, number, number, number, number, number][] = [
  [.14, 1, 0, 1, 0, .5], [0, .5, 0, .24, .16, .28],
  [.16, .28, .2, .02, .38, .12], [.38, .12, .43, .005, .5, 0],
  [.5, 0, .57, .005, .62, .12], [.62, .12, .8, .02, .84, .28],
  [.84, .28, 1, .24, 1, .5], [1, .5, 1, 1, .86, 1],
];
function cloudIntersections(axis: 'x' | 'y', value: number): number[] {
  const results: number[] = [];
  for (const [x0, y0, x1, y1, x2, y2] of cloudCurves) {
    const [a0, a1, a2] = axis === 'x' ? [x0, x1, x2] : [y0, y1, y2];
    const [b0, b1, b2] = axis === 'x' ? [y0, y1, y2] : [x0, x1, x2];
    const a = a0 - 2 * a1 + a2, b = 2 * (a1 - a0), c = a0 - value;
    const disc = b * b - 4 * a * c;
    const roots = Math.abs(a) < 1e-10 ? (Math.abs(b) < 1e-10 ? [] : [-c / b]) : disc < -1e-10 ? [] : [(-b - Math.sqrt(Math.max(0, disc))) / (2 * a), (-b + Math.sqrt(Math.max(0, disc))) / (2 * a)];
    for (const t of roots) if (t >= -1e-8 && t <= 1 + 1e-8) results.push((1 - t) ** 2 * b0 + 2 * (1 - t) * t * b1 + t * t * b2);
  }
  if (axis === 'x' && value >= .14 && value <= .86) results.push(1);
  if (axis === 'y' && Math.abs(value - 1) < 1e-8) results.push(.14, .86);
  return results;
}

/** Rounded rectangle as a path; shared by the card, queue and pill. */
function roundedRect(w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h / 2);
  return `M ${at(rr)} 0 H ${at(w - rr)} A ${at(rr)} ${at(rr)} 0 0 1 ${at(w)} ${at(rr)} V ${at(h - rr)} A ${at(rr)} ${at(rr)} 0 0 1 ${at(w - rr)} ${at(h)} H ${at(rr)} A ${at(rr)} ${at(rr)} 0 0 1 0 ${at(h - rr)} V ${at(rr)} A ${at(rr)} ${at(rr)} 0 0 1 ${at(rr)} 0 Z`;
}

/** Queue dividers, drawn as decorative lines next to the outline. */
export function diagramFlowQueueDividers(width: number): number[] {
  const w = Math.max(1, width);
  const first = clamp(w * 0.16, 10, Math.max(12, w / 4));
  const second = first + clamp(w * 0.1, 8, 16);
  return second < w - 8 ? [first, second] : [first].filter(x => x < w - 8);
}

/** The lower half of a cylinder's top ellipse, drawn inside the outline. */
export function diagramFlowCylinderLid(width: number, height: number): string {
  const w = Math.max(1, width), h = Math.max(1, height);
  const ry = clamp(h * 0.16, 5, 14);
  return `M 0 ${at(ry)} A ${at(w / 2)} ${at(ry)} 0 0 0 ${at(w)} ${at(ry)}`;
}

/** One function per outline, as required by the S96 design. */
export function diagramFlowShapeGeometry(shape: DiagramFlowShape, width: number, height: number): DiagramFlowShapeGeometry {
  const w = Math.max(1, width), h = Math.max(1, height);
  const polygon = architecturePolygon(shape, w, h);
  if (polygon) {
    const inset = shape === 'diamond' ? { top: h * .26, right: w * .26, bottom: h * .26, left: w * .26 }
      : shape === 'parallelogram' ? { top: 4, right: w * .18, bottom: 4, left: w * .18 }
      : { top: shape === 'folder' || shape === 'package' || shape === 'deployment' || shape === 'stack' ? Math.min(h * .16, 16) : 4, right: shape === 'document' ? Math.min(w * .16, h * .24, 24) : 4, bottom: 4, left: shape === 'stack' ? Math.min(h * .16, 16) : 4 };
    return { d: `M ${polygon.map(point => `${at(point.x)} ${at(point.y)}`).join(' L ')} Z`, inset, clips: true };
  }
  switch (shape) {
    case 'circle': return { d: `M ${at(w / 2)} 0 A ${at(w / 2)} ${at(h / 2)} 0 1 1 ${at(w / 2)} ${at(h)} A ${at(w / 2)} ${at(h / 2)} 0 1 1 ${at(w / 2)} 0 Z`, inset: { top: h * .15, right: w * .15, bottom: h * .15, left: w * .15 }, clips: true };
    case 'hexagon': {
      const b = hexB(w);
      return { d: `M ${at(b)} 0 H ${at(w - b)} L ${at(w)} ${at(h / 2)} L ${at(w - b)} ${at(h)} H ${at(b)} L 0 ${at(h / 2)} Z`, inset: { top: 4, right: b, bottom: 4, left: b }, clips: true };
    }
    case 'cylinder': {
      const ry = cylinderRy(h);
      return { d: `M 0 ${at(ry)} A ${at(w / 2)} ${at(ry)} 0 0 1 ${at(w)} ${at(ry)} V ${at(h - ry)} A ${at(w / 2)} ${at(ry)} 0 0 1 0 ${at(h - ry)} Z`, inset: { top: 2 * ry + 2, right: 4, bottom: ry + 4, left: 4 }, clips: true };
    }
    case 'queue': {
      const dividers = diagramFlowQueueDividers(w);
      return { d: roundedRect(w, h, queueRr(w, h)), inset: { top: 4, right: 4, bottom: 4, left: (dividers[dividers.length - 1] ?? 0) + 8 }, clips: true };
    }
    case 'cloud': {
      const d = [
        `M ${at(w * 0.14)} ${at(h)}`,
        `Q 0 ${at(h)} 0 ${at(h / 2)}`,
        `Q 0 ${at(h * 0.24)} ${at(w * 0.16)} ${at(h * 0.28)}`,
        `Q ${at(w * 0.2)} ${at(h * 0.02)} ${at(w * 0.38)} ${at(h * 0.12)}`,
        `Q ${at(w * 0.43)} ${at(h * 0.005)} ${at(w / 2)} 0`,
        `Q ${at(w * 0.57)} ${at(h * 0.005)} ${at(w * 0.62)} ${at(h * 0.12)}`,
        `Q ${at(w * 0.8)} ${at(h * 0.02)} ${at(w * 0.84)} ${at(h * 0.28)}`,
        `Q ${at(w)} ${at(h * 0.24)} ${at(w)} ${at(h / 2)}`,
        `Q ${at(w)} ${at(h)} ${at(w * 0.86)} ${at(h)}`,
        'Z',
      ].join(' ');
      return { d, inset: { top: h * 0.3, right: w * 0.14, bottom: h * 0.16, left: w * 0.14 }, clips: true };
    }
    case 'actor': {
      const r = actorR(w, h);
      // The head circle sits at (w/2, r) so its apex touches the bounding box
      // at the top side's midpoint — the same contract every shape honours.
      const neck = r;
      const rx = Math.min(8, w / 4);
      const d = [
        `M 0 ${at(neck)}`,
        `H ${at(w / 2 - r)}`,
        `A ${at(r)} ${at(r)} 0 1 1 ${at(w / 2 + r)} ${at(neck)}`,
        `H ${at(w)}`,
        `V ${at(h - rx)}`,
        `A ${at(rx)} ${at(rx)} 0 0 1 ${at(w - rx)} ${at(h)}`,
        `H ${at(rx)}`,
        `A ${at(rx)} ${at(rx)} 0 0 1 0 ${at(h - rx)}`,
        'Z',
      ].join(' ');
      return { d, inset: { top: neck + r + 3, right: 4, bottom: 4, left: 4 }, clips: true };
    }
    case 'pill':
      return { d: roundedRect(w, h, h / 2), inset: { top: 4, right: h * 0.28, bottom: 4, left: h * 0.28 }, clips: true };
    case 'card':
    default:
      return { d: roundedRect(w, h, 6), inset: { top: 0, right: 0, bottom: 0, left: 0 }, clips: false };
  }
}

/** True when a node asks for anything beyond today's card-plus-solid draw. */
export function diagramFlowNodeDecoration(node: { shape?: DiagramFlowShape; fill?: DiagramFlowFill }): DiagramFlowShape | null {
  if (node.shape === undefined || node.shape === 'card') return node.fill !== undefined && node.fill !== 'solid' ? 'card' : null;
  return DIAGRAM_SHAPE_SET.has(node.shape) ? node.shape : 'card';
}
const DIAGRAM_SHAPE_SET = new Set<string>(DIAGRAM_FLOW_SHAPES);

/**
 * The point where a port on (side, t) actually meets the drawn outline, in
 * node-local coordinates. `t` slides along the side from its start, exactly
 * like the bounding-box parameter, but the returned point follows the shape:
 * the hexagon's slants, the cylinder's ellipse, the pill's caps, the actor's
 * head and shoulders, the cloud's bulges. Every side's midpoint lands on the
 * bounding box, so card behaviour and centred ports are unchanged. For the
 * cloud the outline is a chain of quadratic bulges, intersected exactly.
 */
export function diagramFlowShapeOutlinePoint(shape: DiagramFlowShape, width: number, height: number, side: 'top' | 'right' | 'bottom' | 'left', t: number): { x: number; y: number } {
  const w = Math.max(1, width), h = Math.max(1, height);
  const u = Math.min(1, Math.max(0, t));
  const polygon = architecturePolygon(shape, w, h);
  if (polygon) return polygonAnchor(polygon, side, u, w, h);
  switch (shape) {
    case 'circle': {
      const extent = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
      if (side === 'top' || side === 'bottom') return { x: w * u, y: h / 2 * (side === 'top' ? 1 - extent : 1 + extent) };
      return { x: w / 2 * (side === 'left' ? 1 - extent : 1 + extent), y: h * u };
    }
    case 'hexagon': {
      const b = hexB(w);
      if (side === 'top') return { x: b + u * (w - 2 * b), y: 0 };
      if (side === 'bottom') return { x: b + u * (w - 2 * b), y: h };
      const inset = b * Math.abs(u * 2 - 1);
      return side === 'left' ? { x: inset, y: u * h } : { x: w - inset, y: u * h };
    }
    case 'cylinder': {
      const ry = cylinderRy(h);
      const dip = ry * (1 - Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)));
      if (side === 'top') return { x: w * u, y: dip };
      if (side === 'bottom') return { x: w * u, y: h - dip };
      return { x: side === 'left' ? 0 : w, y: ry + u * (h - 2 * ry) };
    }
    case 'queue': {
      const rr = queueRr(w, h);
      if (side === 'top') return { x: rr + u * (w - 2 * rr), y: 0 };
      if (side === 'bottom') return { x: rr + u * (w - 2 * rr), y: h };
      return { x: side === 'left' ? 0 : w, y: rr + u * (h - 2 * rr) };
    }
    case 'cloud': {
      if (side === 'top') {
        const x = .16 + .68 * u, hits = cloudIntersections('x', x);
        return { x: w * x, y: h * Math.min(...hits) };
      }
      if (side === 'bottom') return { x: w * (0.14 + 0.72 * u), y: h };
      const hits = cloudIntersections('y', u);
      return { x: w * (side === 'left' ? Math.min(...hits) : Math.max(...hits)), y: h * u };
    }
    case 'actor': {
      const r = actorR(w, h);
      const corner = Math.min(8, w / 4);
      if (side === 'top') {
        const x = w * u;
        const dx = x - w / 2;
        return { x, y: Math.abs(dx) <= r ? r - Math.sqrt(Math.max(0, r * r - dx * dx)) : r };
      }
      if (side === 'bottom') return { x: corner + u * (w - 2 * corner), y: h };
      return { x: side === 'left' ? 0 : w, y: r + u * (h - corner - r) };
    }
    case 'pill': {
      const cap = Math.min(w / 2, h / 2);
      if (side === 'top') return { x: cap + u * (w - 2 * cap), y: 0 };
      if (side === 'bottom') return { x: cap + u * (w - 2 * cap), y: h };
      const y = u * h;
      const dy = y < cap ? y - cap : y > h - cap ? y - (h - cap) : 0;
      const dx = dy ? cap - Math.sqrt(Math.max(0, cap * cap - dy * dy)) : 0;
      return side === 'left' ? { x: dx, y: u * h } : { x: w - dx, y: u * h };
    }
    case 'card':
    default:
      return side === 'top' ? { x: w * u, y: 0 } : side === 'bottom' ? { x: w * u, y: h } : { x: side === 'left' ? 0 : w, y: h * u };
  }
}

export interface DiagramFlowShapeLayerProps {
  node: string;
  shape: DiagramFlowShape;
  fill: DiagramFlowFill;
  tone: TrueColor;
  variant?: SurfaceVariant;
  backgroundColor?: TrueColor;
  borderColor?: TrueColor;
  width: number;
  height: number;
  geometry: DiagramFlowShapeGeometry;
  /** Stable ids for the clip path and hatch pattern, unique per rendered node. */
  clipId: string;
  hatchId: string;
  /** Selection or drop-targeting: an outline that survives the surface clip. */
  highlighted: boolean;
  x: number;
  y: number;
  ports?: readonly { x: number; y: number }[];
}

/**
 * The drawn outline for one decorated node. It sits behind the node's Panel
 * at the full node bounds, with `pointer-events: none` so gestures reach
 * the clipped content surface. Colours are theme CSS variables, not classes, so
 * no safelist entry is needed (the same pattern groups already use).
 */
export function DiagramFlowShapeLayer({ node, shape, fill, tone, variant = 'outlined', backgroundColor, borderColor, width, height, geometry, clipId, hatchId, highlighted, x, y, ports = [] }: DiagramFlowShapeLayerProps) {
  const stroke = `var(--color-${borderColor ?? tone}-500)`;
  const wash = `color-mix(in srgb, var(--color-${tone}-500) 14%, transparent)`;
  const tint = backgroundColor ?? tone;
  const intensity: Record<SurfaceVariant, number> = { none: 0, elevated: 4, outlined: 8, subtle: 12, tonal: 28, default: 6, glass: 18, simple: 3, 'liquid-glass': 22 };
  const paint = fill === 'solid' ? `color-mix(in srgb, var(--color-${tint}-500) ${intensity[variant]}%, var(--diagram-shape-base))` : fill === 'hatched' ? `url(#${hatchId})` : 'none';
  return <svg data-diagram-shape={node} data-diagram-shape-kind={shape} data-diagram-shape-fill={fill} data-diagram-shape-variant={variant} aria-hidden="true" width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', left: x, top: y, pointerEvents: 'none', overflow: 'visible' }}>
    <defs>
      <clipPath id={clipId}><path data-diagram-shape-clip d={geometry.d} /></clipPath>
      {fill === 'hatched' && <pattern id={hatchId} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="none" /><line x1="0" y1="0" x2="0" y2="8" stroke={wash} strokeWidth="3" /></pattern>}
      {ports.length > 0 && <mask id={`${clipId}-ports`} maskUnits="userSpaceOnUse" x={-10} y={-10} width={width + 20} height={height + 20}><rect x={-10} y={-10} width={width + 20} height={height + 20} fill="white" />{ports.map((port, i) => <circle key={i} cx={port.x - x} cy={port.y - y} r={5} fill="black" />)}</mask>}
    </defs>
    <path data-diagram-shape-outline d={geometry.d} fill={paint} stroke={stroke} strokeWidth={1.5} mask={ports.length ? `url(#${clipId}-ports)` : undefined} />
    {shape === 'cylinder' && <path data-diagram-shape-detail d={diagramFlowCylinderLid(width, height)} fill="none" stroke={stroke} strokeWidth={1.5} />}
    {shape === 'queue' && diagramFlowQueueDividers(width).map(x => <path key={x} data-diagram-shape-detail={`queue-${x}`} d={`M ${at(x)} 2 V ${at(height - 2)}`} fill="none" stroke={stroke} strokeWidth={1.5} />)}
    {shape === 'document' && (() => { const f = Math.min(width * .16, height * .24, 24); return <path data-diagram-shape-detail="fold" d={`M ${at(width - f)} 0 V ${at(f)} H ${at(width)}`} fill="none" stroke={stroke} strokeWidth={1.5} />; })()}
    {shape === 'package' && <path data-diagram-shape-detail="package" d={`M 0 ${at(Math.min(height * .16, 16))} H ${at(width)}`} fill="none" stroke={stroke} strokeWidth={1.5} />}
    {shape === 'component' && <path data-diagram-shape-detail="component" d={`M ${at(width - 25)} 8 H ${at(width - 8)} V 29 H ${at(width - 25)} Z M ${at(width - 29)} 12 H ${at(width - 21)} V 16 H ${at(width - 29)} Z M ${at(width - 29)} 21 H ${at(width - 21)} V 25 H ${at(width - 29)} Z`} fill="none" stroke={stroke} strokeWidth={1.5} />}
    {shape === 'deployment' && (() => { const l = Math.min(height * .16, 16); return <path data-diagram-shape-detail="deployment" d={`M 0 ${at(l)} H ${at(width - l)} L ${at(width)} 0 M ${at(width - l)} ${at(l)} V ${at(height)} M ${at(width - l)} ${at(l)} L ${at(width)} 0`} fill="none" stroke={stroke} strokeWidth={1.5} />; })()}
    {shape === 'stack' && (() => { const l = Math.min(height * .16, 16); return <path data-diagram-shape-detail="stack" d={`M ${at(l)} ${at(l)} H ${at(width - l)} V ${at(height - l)} M ${at(l)} ${at(l)} V ${at(height - l)}`} fill="none" stroke={stroke} strokeWidth={1.5} />; })()}
    {highlighted && <path data-diagram-shape-highlight d={geometry.d} fill="none" stroke="#3b82f6" strokeWidth={3} mask={ports.length ? `url(#${clipId}-ports)` : undefined} />}
  </svg>;
}
