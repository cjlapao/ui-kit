import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowProps } from './DiagramFlow';
import { applyDiagramFlowOperation, validateDiagramFlow, DIAGRAM_FLOW_FILLS, DIAGRAM_FLOW_SHAPES, type DiagramFlowGraph, type DiagramFlowNode } from './model';
import { diagramFlowShapeGeometry } from './shapes';

function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const single = (node: DiagramFlowNode): DiagramFlowGraph => ({ nodes: [node], connections: [] });
const sizes: readonly [number, number][] = [[120, 60], [360, 100]];

describe('DiagramFlow node shapes (K1)', () => {
  it('produces finite outlines and inner-box insets that fit every shape at both sizes', () => {
    for (const shape of DIAGRAM_FLOW_SHAPES) for (const [width, height] of sizes) {
      const geometry = diagramFlowShapeGeometry(shape, width, height);
      expect(geometry.d, shape).toMatch(/^M /);
      expect(geometry.d, shape).not.toMatch(/NaN|Infinity/);
      for (const side of ['top', 'right', 'bottom', 'left'] as const) expect(geometry.inset[side], `${shape} ${side}`).toBeGreaterThanOrEqual(0);
      expect(geometry.inset.left + geometry.inset.right, shape).toBeLessThan(width);
      expect(geometry.inset.top + geometry.inset.bottom, shape).toBeLessThan(height);
    }
  });

  it('curves the cylinder bottom outward to meet its bottom anchor', () => {
    const geometry = diagramFlowShapeGeometry('cylinder', 240, 120);
    expect(geometry.d).toContain('V 106 A 120 14 0 0 1 0 106');
  });

  for (const shape of DIAGRAM_FLOW_SHAPES) for (const [width, height] of sizes) it(`renders ${shape} at ${width}×${height}`, () => {
    const { container } = render(<DiagramFlow graph={single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, width, height, shape })} onChange={vi.fn()} />);
    const nodeElement = container.querySelector<HTMLElement>('[data-diagram-node="x"]')!;
    expect(nodeElement).toBeTruthy();
    const layer = container.querySelector<SVGSVGElement>(`[data-diagram-shape="x"]`);
    if (shape === 'card') { expect(layer).toBeNull(); return; }
    expect(layer, shape).toBeTruthy();
    expect(layer!.getAttribute('data-diagram-shape-kind')).toBe(shape);
    const actualWidth = shape === 'circle' ? Math.max(width, height) : width;
    const actualHeight = shape === 'circle' ? Math.max(width, height) : height;
    expect(layer!.getAttribute('viewBox')).toBe(`0 0 ${actualWidth} ${actualHeight}`);
    expect(layer!.style.left).toBe(nodeElement.style.left);
    expect(layer!.style.top).toBe(nodeElement.style.top);
    expect(nodeElement.style.clipPath).toContain('shape');
    const outline = layer!.querySelector('[data-diagram-shape-outline]')!;
    expect(outline.getAttribute('d')).toMatch(/^M /);
    // Title and content render inside the shape's inner box: the content
    // wrapper carries the shape's inset as padding.
    const content = nodeElement.querySelector<HTMLElement>('.overflow-y-auto')!;
    const geometry = diagramFlowShapeGeometry(shape, actualWidth, actualHeight);
    if (geometry.inset.left) expect(content.style.paddingLeft).toBe(`${geometry.inset.left}px`);
  });

  it('provides space for content in automatically sized shapes', () => {
    const plain = single({ id: 'x', title: 'X', subtitle: 'Longer details', position: { x: 0, y: 0 } });
    const { container, rerender } = render(<DiagramFlow graph={plain} onChange={vi.fn()} />);
    const height = () => parseFloat(container.querySelector<HTMLElement>('[data-diagram-node="x"]')!.style.height);
    const cardHeight = height();
    rerender(<DiagramFlow graph={{ ...plain, nodes: [{ ...plain.nodes[0], shape: 'cloud' }] }} onChange={vi.fn()} />);
    expect(height()).toBeGreaterThan(cardHeight);
  });

  it('resizes circles equally on both axes and stores the actual dimensions', () => {
    const graph = single({ id: 'x', title: 'X', shape: 'circle', width: 180, height: 180, position: { x: 0, y: 0 } });
    const change = vi.fn();
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={change} />);
    fireEvent.click(container.querySelector('[data-diagram-node="x"]')!);
    fireEvent.keyDown(container.querySelector('[data-diagram-resize="x"]')!, { key: 'ArrowLeft' });
    const updated = change.mock.lastCall![0] as DiagramFlowGraph;
    expect(updated.nodes[0].width).toBe(160);
    expect(updated.nodes[0].height).toBe(160);
    rerender(<DiagramFlow graph={updated} onChange={change} />);
    expect(container.querySelector<HTMLElement>('[data-diagram-node="x"]')!.style.width).toBe('160px');
    expect(container.querySelector<HTMLElement>('[data-diagram-node="x"]')!.style.height).toBe('160px');
  });

  it('cuts the drawn outline at connected bulbs', () => {
    const graph: DiagramFlowGraph = { nodes: [{ id: 'a', title: 'A', shape: 'hexagon', position: { x: 0, y: 0 } }, { id: 'b', title: 'B', position: { x: 280, y: 0 } }], connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }] };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const layer = container.querySelector<SVGSVGElement>('[data-diagram-shape="a"]')!;
    expect(layer.querySelector('[data-diagram-shape-outline]')?.getAttribute('mask')).toContain('-ports');
    expect(layer.querySelector('mask circle')).toBeTruthy();
  });

  it('uses an opaque themed base and responds to the node variant and tone', () => {
    const graph = single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, width: 200, height: 100, shape: 'hexagon' });
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} nodePanelProps={{ variant: 'outlined', tone: 'blue' }} />);
    const outline = () => container.querySelector('[data-diagram-shape-outline]')!;
    const before = outline().getAttribute('fill');
    expect(before).toContain('var(--diagram-shape-base)');
    expect(before).toContain('--color-blue-500');
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} nodePanelProps={{ variant: 'tonal', tone: 'violet' }} />);
    expect(outline().getAttribute('fill')).toContain('--color-violet-500');
    expect(outline().getAttribute('fill')).not.toBe(before);
  });

  it('clips the node surface to the outline so clicks outside it fall through, and clicks inside still select', () => {
    const { container } = render(<DiagramFlow graph={single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, width: 240, height: 100, shape: 'hexagon' })} onChange={vi.fn()} />);
    const nodeElement = container.querySelector<HTMLElement>('[data-diagram-node="x"]')!;
    const clip = nodeElement.style.clipPath || nodeElement.style.getPropertyValue('clip-path');
    expect(clip).toMatch(/^url\(["']?#.*shape.*["']?\)$/);
    const referenced = /#([^"')]+)/.exec(clip)![1];
    const clipPathElement = container.querySelector(`clipPath#${referenced}`);
    expect(clipPathElement!.id).toBe(referenced);
    expect(clipPathElement!.querySelector('[data-diagram-shape-clip]')!.getAttribute('d')).toBe(container.querySelector('[data-diagram-shape-outline]')!.getAttribute('d'));
    // A click inside the outline still selects, and the outline shows it.
    fireEvent.click(nodeElement);
    expect(container.querySelector('[data-diagram-shape-highlight]')).toBeTruthy();
  });

  for (const fill of DIAGRAM_FLOW_FILLS) for (const tone of ['neutral', 'emerald', 'rose'] as const) it(`composes the ${fill} fill with the ${tone} tone`, () => {
    const { container } = render(<DiagramFlow graph={single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, width: 200, height: 80, shape: 'cylinder', fill, tone })} onChange={vi.fn()} />);
    const outline = container.querySelector('[data-diagram-shape-outline]')!;
    expect(outline.getAttribute('stroke')).toBe(`var(--color-${tone}-500)`);
    if (fill === 'solid') expect(outline.getAttribute('fill')).toContain(`--color-${tone}-500`);
    else if (fill === 'outline') expect(outline.getAttribute('fill')).toBe('none');
    else { expect(outline.getAttribute('fill')).toMatch(/^url\(["']?#.*hatch/); expect(container.querySelector('pattern line')!.getAttribute('stroke')).toContain(`--color-${tone}-500`); }
  });

  it('renders an explicit card with a solid fill exactly as the default', () => {
    const plain: DiagramFlowGraph = {
      nodes: [{ id: 'a', title: 'A', position: { x: 0, y: 0 } }, { id: 'b', title: 'B', position: { x: 260, y: 0 } }],
      connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }],
    };
    const explicit: DiagramFlowGraph = { nodes: plain.nodes.map(n => ({ ...n, shape: 'card' as const, fill: 'solid' as const })), connections: plain.connections };
    // Per-instance useId ids embed a counter; normalize it so the two renders
    // compare structurally. Everything else must be byte-identical.
    const normalize = (html: string) => html.replace(/_r_[0-9a-z]+_/g, 'rN').replace(/\br_[0-9a-z]+_/g, 'rN');
    const { container: base } = render(<DiagramFlow graph={plain} onChange={vi.fn()} />);
    const { container: card } = render(<DiagramFlow graph={explicit} onChange={vi.fn()} />);
    const before = normalize(base.innerHTML), after = normalize(card.innerHTML);
    if (before !== after) { let i = 0; while (i < Math.min(before.length, after.length) && before[i] === after[i]) i++; throw new Error(`first diff at ${i}:\n base: ${before.slice(Math.max(0, i - 120), i + 160)}\n card: ${after.slice(Math.max(0, i - 120), i + 160)}`); }
    expect(base.querySelector('[data-diagram-shape]')).toBeNull();
    expect(base.querySelector<HTMLElement>('[data-diagram-node="a"]')!.style.clipPath).toBe('');
  });

  it('keeps the untouched-card DOM stable as a snapshot baseline', () => {
    const plain: DiagramFlowGraph = { nodes: [{ id: 'a', title: 'A', position: { x: 0, y: 0 } }], connections: [] };
    const { container } = render(<DiagramFlow graph={plain} onChange={vi.fn()} />);
    expect(container.querySelector('[data-diagram-node="a"]')!.outerHTML.replace(/_r_[0-9a-z]+_/g, 'rN').replace(/\br_[0-9a-z]+_/g, 'rN')).toMatchSnapshot();
  });

  it('routes connections between automatically sized shapes', () => {
    const two: DiagramFlowGraph = {
      nodes: [{ id: 'a', title: 'A', position: { x: 0, y: 0 } }, { id: 'b', title: 'B', position: { x: 260, y: 0 } }],
      connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }],
    };
    const shaped: DiagramFlowGraph = { nodes: two.nodes.map(n => ({ ...n, shape: 'cylinder' as const, fill: 'hatched' as const })), connections: two.connections };
    const { container: withShapes } = render(<DiagramFlow graph={shaped} onChange={vi.fn()} />);
    const strokes = (c: HTMLElement) => Array.from(c.querySelectorAll<SVGPathElement>('path[stroke="#059669"]')).map(p => p.getAttribute('d'));
    expect(strokes(withShapes).length).toBeGreaterThan(0);
    expect(strokes(withShapes)[0]).not.toMatch(/NaN|Infinity/);
  });

  it('reports invalid shape and fill values instead of throwing', () => {
    const bad = { id: 'x', title: 'X', position: { x: 0, y: 0 }, shape: 'octagon', fill: 'sparkle' } as unknown as DiagramFlowNode;
    const graph: DiagramFlowGraph = { nodes: [bad], connections: [] };
    expect(validateDiagramFlow(graph)).toContain('Invalid shape: x');
    expect(validateDiagramFlow(graph)).toContain('Invalid fill: x');
    expect(applyDiagramFlowOperation({ nodes: [], connections: [] }, { type: 'create', node: bad })).toBeNull();
  });
});
