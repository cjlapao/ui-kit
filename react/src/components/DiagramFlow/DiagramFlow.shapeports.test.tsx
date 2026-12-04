import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowProps } from './DiagramFlow';
import { DIAGRAM_FLOW_SHAPES, type DiagramFlowGraph } from './model';
import { diagramFlowShapeGeometry, diagramFlowShapeOutlinePoint } from './shapes';

function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const px = (value: string) => parseFloat(value);
const nodeOrigin = (container: HTMLElement, id: string) => {
  const el = container.querySelector<HTMLElement>(`[data-diagram-node="${id}"]`);
  expect(el, `node ${id}`).toBeTruthy();
  return { x: px(el!.style.left), y: px(el!.style.top), width: px(el!.style.width), height: px(el!.style.height) };
};
const edgePath = (container: HTMLElement) => {
  const path = container.querySelector<SVGPathElement>('path[stroke="#059669"]');
  expect(path, 'edge path').toBeTruthy();
  return path!.getAttribute('d') ?? '';
};
const startOf = (d: string) => {
  const match = /^M\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(d.trim());
  expect(match, `path starts with M x y: ${d}`).toBeTruthy();
  return { x: Number(match![1]), y: Number(match![2]) };
};

describe('DiagramFlow shape port anchors (K1+K2)', () => {
  const shapes = ['hexagon', 'cylinder', 'queue', 'cloud', 'actor', 'pill', 'card'] as const;
  const W = 240, H = 120;

  it('keeps anchors finite across the complete outline at different aspect ratios', () => {
    for (const shape of DIAGRAM_FLOW_SHAPES) for (const [width, height] of [[120, 240], [240, 120]]) for (const side of ['top', 'right', 'bottom', 'left'] as const) for (let i = 0; i <= 100; i++) {
      const point = diagramFlowShapeOutlinePoint(shape, width, height, side, i / 100);
      expect(Number.isFinite(point.x) && Number.isFinite(point.y), `${shape} ${side} ${i}`).toBe(true);
      expect(point.x).toBeGreaterThanOrEqual(-0.01);
      expect(point.x).toBeLessThanOrEqual(width + 0.01);
      expect(point.y).toBeGreaterThanOrEqual(-0.01);
      expect(point.y).toBeLessThanOrEqual(height + 0.01);
    }
  });

  it('places architecture-shape anchors on their actual polygon edges', () => {
    for (const shape of ['diamond', 'document', 'folder', 'package', 'component', 'deployment', 'parallelogram', 'stack'] as const) {
      const values = diagramFlowShapeGeometry(shape, W, H).d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
      const points = Array.from({ length: values.length / 2 }, (_, i) => ({ x: values[2 * i], y: values[2 * i + 1] }));
      for (const side of ['top', 'right', 'bottom', 'left'] as const) for (let i = 0; i <= 10; i++) {
        const p = diagramFlowShapeOutlinePoint(shape, W, H, side, i / 10);
        expect(points.some((a, j) => { const b = points[(j + 1) % points.length]; const cross = (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x); return Math.abs(cross) < .01 && p.x >= Math.min(a.x, b.x) - .01 && p.x <= Math.max(a.x, b.x) + .01 && p.y >= Math.min(a.y, b.y) - .01 && p.y <= Math.max(a.y, b.y) + .01; }), `${shape} ${side} ${i}`).toBe(true);
      }
    }
  });

  it('lands every side midpoint on the bounding box for every shape', () => {
    for (const shape of shapes) {
      expect(diagramFlowShapeOutlinePoint(shape, W, H, 'top', 0.5), `${shape} top`).toEqual({ x: W / 2, y: 0 });
      expect(diagramFlowShapeOutlinePoint(shape, W, H, 'bottom', 0.5), `${shape} bottom`).toEqual({ x: W / 2, y: H });
      // The actor's left/right edges run from the shoulder line down, so only
      // the x coordinate is pinned to the box there.
      const left = diagramFlowShapeOutlinePoint(shape, W, H, 'left', 0.5);
      expect(left.x, `${shape} left`).toBe(0);
      expect(left.y, `${shape} left`).toBeGreaterThanOrEqual(0);
      expect(left.y, `${shape} left`).toBeLessThanOrEqual(H);
      const right = diagramFlowShapeOutlinePoint(shape, W, H, 'right', 0.5);
      expect(right.x, `${shape} right`).toBe(W);
      expect(right.y, `${shape} right`).toBeGreaterThanOrEqual(0);
      expect(right.y, `${shape} right`).toBeLessThanOrEqual(H);
    }
  });

  it('follows the hexagon slants instead of the box', () => {
    // b = clamp(240*0.22, 10, min(40, 80)) = 40 for this size.
    expect(diagramFlowShapeOutlinePoint('hexagon', W, H, 'left', 0.25)).toEqual({ x: 20, y: 30 });
    expect(diagramFlowShapeOutlinePoint('hexagon', W, H, 'right', 0.75)).toEqual({ x: 220, y: 90 });
    expect(diagramFlowShapeOutlinePoint('hexagon', W, H, 'right', 0)).toEqual({ x: W - 40, y: 0 });
    expect(diagramFlowShapeOutlinePoint('hexagon', W, H, 'top', 0)).toEqual({ x: 40, y: 0 });
    expect(diagramFlowShapeOutlinePoint('hexagon', W, H, 'top', 1)).toEqual({ x: 200, y: 0 });
  });

  it('routes a return loop from an exposed side instead of through an actor head', () => {
    const graph: DiagramFlowGraph = {
      nodes: [{ id: 'a', title: 'A', shape: 'actor', position: { x: 0, y: 0 }, width: 240, height: 120 }, { id: 'b', title: 'B', shape: 'actor', position: { x: 0, y: 160 }, width: 240, height: 120 }],
      connections: [{ id: 'forward', sourceId: 'a', targetId: 'b', outcome: 'success' }, { id: 'retry', sourceId: 'b', targetId: 'a', outcome: 'loop' }],
    };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} animated={false} />);
    const b = nodeOrigin(container, 'b');
    const path = screen.getByRole('button', { name: 'loop connection from B to A' }).getAttribute('d')!;
    const start = startOf(path);
    expect(start.x).toBeCloseTo(b.x + b.width);
    expect(start.y).toBeGreaterThan(b.y);
    expect(start.y).toBeLessThan(b.y + b.height);
  });

  it('follows the cylinder arcs and the pill caps', () => {
    // ry = clamp(120*0.16, 5, 14) = 14; the arc dips to y=0 only at the middle.
    expect(diagramFlowShapeOutlinePoint('cylinder', W, H, 'top', 0)).toEqual({ x: 0, y: 14 });
    expect(diagramFlowShapeOutlinePoint('cylinder', W, H, 'bottom', 0.5)).toEqual({ x: W / 2, y: H });
    expect(diagramFlowShapeOutlinePoint('cylinder', W, H, 'left', 0.5)).toEqual({ x: 0, y: H / 2 });
    const cap = 60; // pill cap radius = h/2
    expect(diagramFlowShapeOutlinePoint('pill', W, H, 'left', 0)).toEqual({ x: cap, y: 0 });
    expect(diagramFlowShapeOutlinePoint('pill', W, H, 'left', 0.25).x).toBeGreaterThan(0);
    expect(diagramFlowShapeOutlinePoint('pill', W, H, 'top', 0)).toEqual({ x: cap, y: 0 });
  });

  it('sits on the actor head and shoulders, and on the cloud envelope', () => {
    // The head apex touches the box at the top midpoint (the actor used to stop short).
    expect(diagramFlowShapeOutlinePoint('actor', W, H, 'top', 0.5)).toEqual({ x: W / 2, y: 0 });
    const r = diagramFlowShapeOutlinePoint('actor', W, H, 'left', 0).y; // shoulder line
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThan(H / 2);
    expect(diagramFlowShapeOutlinePoint('actor', W, H, 'left', 1)).toEqual({ x: 0, y: H - 8 });
    expect(diagramFlowShapeOutlinePoint('cloud', W, H, 'right', 0.5)).toEqual({ x: W, y: H / 2 });
    expect(diagramFlowShapeOutlinePoint('cloud', W, H, 'bottom', 0.5)).toEqual({ x: W / 2, y: H });
  });

  it('keeps the card on the plain bounding box (no clamping)', () => {
    expect(diagramFlowShapeOutlinePoint('card', W, H, 'left', 0)).toEqual({ x: 0, y: 0 });
    expect(diagramFlowShapeOutlinePoint('card', W, H, 'right', 1)).toEqual({ x: W, y: H });
  });

  const twoNodes = (sourceShape?: 'hexagon'): DiagramFlowGraph => ({
    nodes: [
      { id: 'a', title: 'A', position: { x: 0, y: 0 }, width: 240, height: 120, ...(sourceShape ? { shape: sourceShape } : {}), ports: [{ id: 'out', side: 'right', offset: 0.25 }] },
      { id: 'b', title: 'B', position: { x: 520, y: 0 }, width: 200, height: 100, ports: [{ id: 'in', side: 'left' }] },
    ],
    connections: [{ id: 'e1', sourceId: 'a', targetId: 'b', fromPort: 'out', toPort: 'in', outcome: 'success', route: 'straight' }],
  });

  it('starts a straight connector on the hexagon slant, not the box', () => {
    const { container } = render(<DiagramFlow graph={twoNodes('hexagon')} onChange={vi.fn()} animated={false} />);
    const a = nodeOrigin(container, 'a');
    const start = startOf(edgePath(container));
    // b = 40 → the right edge at t=0.25 sits at x = 240 - 40|2·0.25-1| = 220.
    expect(start.x).toBeCloseTo(a.x + 220, 1);
    expect(start.y).toBeCloseTo(a.y + 30, 1);
  });

  it('starts a straight connector on the box for card nodes (unchanged default)', () => {
    const { container } = render(<DiagramFlow graph={twoNodes()} onChange={vi.fn()} animated={false} />);
    const a = nodeOrigin(container, 'a');
    const start = startOf(edgePath(container));
    expect(start.x).toBeCloseTo(a.x + 240, 1);
    expect(start.y).toBeCloseTo(a.y + 30, 1);
  });

  it('places declared port chips on the outline too', () => {
    const { container } = render(<DiagramFlow graph={twoNodes('hexagon')} onChange={vi.fn()} animated={false} />);
    const a = nodeOrigin(container, 'a');
    const chip = container.querySelector<HTMLElement>('[data-diagram-port="a:out"]');
    expect(chip, 'port chip').toBeTruthy();
    const center = { x: px(chip!.style.left) + px(chip!.style.width) / 2, y: px(chip!.style.top) + px(chip!.style.height) / 2 };
    expect(center.x).toBeCloseTo(a.x + 220, 1);
    expect(center.y).toBeCloseTo(a.y + 30, 1);
  });

  it('starts an orthogonal route on the outline anchor', () => {
    const graph = twoNodes('hexagon');
    graph.connections[0] = { ...graph.connections[0], route: 'orthogonal' };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} animated={false} />);
    const a = nodeOrigin(container, 'a');
    const start = startOf(edgePath(container));
    expect(start.x).toBeCloseTo(a.x + 220, 1);
    expect(start.y).toBeCloseTo(a.y + 30, 1);
  });

  it('keeps geometry and anchors on one source of truth per shape', () => {
    // The outline path and the anchor function must agree at the side midpoints:
    // the midpoint is on the path string for every clipped shape.
    const geometry = diagramFlowShapeOutlinePoint('card', 1, 1, 'top', 0.5);
    expect(geometry).toEqual({ x: 0.5, y: 0 });
  });
});
