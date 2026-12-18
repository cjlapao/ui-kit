import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowProps } from './DiagramFlow';
import { validateDiagramFlow, type DiagramFlowGraph, type DiagramFlowNode, type DiagramFlowPort } from './model';

function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const normalize = (html: string) => html.replace(/_r_[0-9a-z]+_/g, 'rN').replace(/\br_[0-9a-z]+_/g, 'rN');
const px = (value: string) => parseFloat(value);
const chip = (container: HTMLElement, nodeId: string, portId: string) => container.querySelector<HTMLElement>(`[data-diagram-port="${nodeId}:${portId}"]`);
const nodeOf = (container: HTMLElement, id: string) => container.querySelector<HTMLElement>(`[data-diagram-node="${id}"]`)!;
const nodeOrigin = (container: HTMLElement, id: string) => {
  const el = nodeOf(container, id);
  return { x: px(el.style.left), y: px(el.style.top), width: px(el.style.width), height: px(el.style.height) };
};
const chipCenter = (el: HTMLElement) => ({ x: px(el.style.left) + px(el.style.width) / 2, y: px(el.style.top) + px(el.style.height) / 2 });

const port = (id: string, side: DiagramFlowPort['side'], extra?: Partial<DiagramFlowPort>): DiagramFlowPort => ({ id, side, ...extra });
const single = (node: DiagramFlowNode): DiagramFlowGraph => ({ nodes: [node], connections: [] });

describe('DiagramFlow border ports (K2)', () => {
  it('renders ports on all four sides and on every shape', () => {
    for (const shape of [undefined, 'hexagon', 'cylinder', 'queue', 'cloud', 'actor', 'pill'] as const) {
      const graph = single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, width: 160, height: 96, shape, ports: [port('t', 'top'), port('r', 'right'), port('b', 'bottom'), port('l', 'left')] });
      const { container, unmount } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
      const origin = nodeOrigin(container, 'x');
      const expectOnSide = (id: string, side: DiagramFlowPort['side']) => {
        const el = chip(container, 'x', id);
        expect(el, `${shape ?? 'card'} ${side}`).toBeTruthy();
        const center = chipCenter(el!);
        if (side === 'top') expect(center.y, `${shape} top`).toBeCloseTo(origin.y, 1);
        if (side === 'bottom') expect(center.y, `${shape} bottom`).toBeCloseTo(origin.y + origin.height, 1);
        if (side === 'left') expect(center.x, `${shape} left`).toBeCloseTo(origin.x, 1);
        if (side === 'right') expect(center.x, `${shape} right`).toBeCloseTo(origin.x + origin.width, 1);
        expect(el!.getAttribute('data-diagram-port-side')).toBe(side);
      };
      expectOnSide('t', 'top'); expectOnSide('r', 'right'); expectOnSide('b', 'bottom'); expectOnSide('l', 'left');
      unmount();
    }
  });

  it('auto-spreads ports without an offset along their side without overlap', () => {
    const graph = single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, width: 120, height: 100, ports: [port('a', 'right'), port('b', 'right'), port('c', 'right')] });
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const centers = ['a', 'b', 'c'].map(id => chipCenter(chip(container, 'x', id)!)).sort((p, q) => p.y - q.y);
    for (let i = 1; i < centers.length; i++) {
      expect(centers[i].y - centers[i - 1].y).toBeGreaterThanOrEqual(12);
      expect(centers[i].x).toBeCloseTo(centers[0].x, 1);
    }
    expect(centers[1].y - centers[0].y).toBeCloseTo(centers[2].y - centers[1].y, 1);
  });

  it('honours an explicit offset along the side', () => {
    const graph = single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, width: 120, height: 100, ports: [port('a', 'right', { offset: 0.25 })] });
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const origin = nodeOrigin(container, 'x');
    expect(chipCenter(chip(container, 'x', 'a')!).y).toBeCloseTo(origin.y + 25, 1);
  });

  it('anchors a connection at the named ports', () => {
    const graph: DiagramFlowGraph = {
      nodes: [
        { id: 'a', title: 'A', position: { x: 0, y: 0 }, width: 120, height: 60, ports: [port('out', 'right', { offset: 0.25 })] },
        { id: 'b', title: 'B', position: { x: 400, y: 0 }, width: 120, height: 60, ports: [port('in', 'left', { offset: 0.75 })] },
      ],
      connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success', fromPort: 'out', toPort: 'in' }],
    };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const path = container.querySelector<SVGPathElement>('path[stroke="#059669"]');
    expect(path).toBeTruthy();
    const start = path!.getAttribute('d')!.match(/^M ([\d.]+) ([\d.]+)/)!;
    const from = chipCenter(chip(container, 'a', 'out')!);
    expect(px(start[1])).toBeCloseTo(from.x, 0);
    expect(px(start[2])).toBeCloseTo(from.y, 0);
    const end = path!.getAttribute('d')!.match(/L ([\d.]+) ([\d.]+) *$/)!;
    const to = chipCenter(chip(container, 'b', 'in')!);
    expect(px(end[1])).toBeCloseTo(to.x, 0);
    expect(px(end[2])).toBeCloseTo(to.y, 0);
  });

  it('reports unknown port ids without throwing and still draws the connection', () => {
    const graph: DiagramFlowGraph = {
      nodes: [
        { id: 'a', title: 'A', position: { x: 0, y: 0 } },
        { id: 'b', title: 'B', position: { x: 400, y: 0 } },
      ],
      connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success', fromPort: 'ghost' }],
    };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    expect(container.querySelector('path[stroke="#059669"]')).toBeTruthy();
    expect(validateDiagramFlow(graph).some(error => error.includes('ghost'))).toBe(true);
  });

  it('makes every port focusable with an accessible name', () => {
    const graph = single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, ports: [port('api', 'right', { label: 'Sales API' })] });
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const el = chip(container, 'x', 'api')!;
    expect(el).toBeTruthy();
    expect(el.tagName).toBe('BUTTON');
    expect(el).toHaveAttribute('aria-label', 'Sales API');
    el.focus();
    expect(document.activeElement).toBe(el);
    expect(el.textContent).toContain('Sales API');
  });

  it('fires onPortClick without selecting the node', () => {
    const onPortClick = vi.fn();
    const onNodeClick = vi.fn();
    const graph = single({ id: 'x', title: 'X', position: { x: 0, y: 0 }, ports: [port('api', 'right', { label: 'API' })] });
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} onPortClick={onPortClick} onNodeClick={onNodeClick} />);
    fireEvent.click(chip(container, 'x', 'api')!);
    expect(onPortClick).toHaveBeenCalledWith('x', 'api');
    expect(onNodeClick).not.toHaveBeenCalled();
  });

  it('renders and routes identically when no node declares ports', () => {
    const plain: DiagramFlowGraph = {
      nodes: [
        { id: 'a', title: 'A', position: { x: 0, y: 0 } },
        { id: 'b', title: 'B', position: { x: 300, y: 0 } },
      ],
      connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }],
    };
    const declared: DiagramFlowGraph = { nodes: plain.nodes.map(node => ({ ...node, ports: [] })), connections: plain.connections };
    const { container: one } = render(<DiagramFlow graph={plain} onChange={vi.fn()} />);
    const { container: two } = render(<DiagramFlow graph={declared} onChange={vi.fn()} />);
    expect(normalize(two.innerHTML)).toBe(normalize(one.innerHTML));
  });
});
