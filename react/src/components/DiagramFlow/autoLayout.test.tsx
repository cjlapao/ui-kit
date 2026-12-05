import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlow from './DiagramFlow';
import { autoLayoutDiagramFlow } from './autoLayout';
import type { DiagramFlowInputGraph } from './model';

const graph: DiagramFlowInputGraph = {
  nodes: [{ id: 'a', title: 'Start' }, { id: 'b', title: 'Branch' }, { id: 'c', title: 'Join' }, { id: 'd', title: 'Other' }],
  connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }, { id: 'bc', sourceId: 'b', targetId: 'c', outcome: 'success' }, { id: 'bd', sourceId: 'b', targetId: 'd', outcome: 'success' }, { id: 'dc', sourceId: 'd', targetId: 'c', outcome: 'success' }, { id: 'cb', sourceId: 'c', targetId: 'b', outcome: 'failure' }],
};

describe('DiagramFlow automatic layout', () => {
  it('places branches and joins without collisions while preserving feedback edges and input', () => {
    const before = JSON.stringify(graph), result = autoLayoutDiagramFlow(graph);
    expect(JSON.stringify(graph)).toBe(before);
    const [a, b, c, d] = result.nodes;
    expect(a.position.x).toBeLessThan(b.position.x);
    expect(b.position.x).toBeLessThan(d.position.x);
    expect(d.position.x).toBeLessThan(c.position.x);
    expect(result.connections).toEqual(graph.connections);
    for (const [i, first] of result.nodes.entries()) for (const second of result.nodes.slice(i + 1)) {
      expect(first.position.x + (first.width ?? 180) <= second.position.x || second.position.x + (second.width ?? 180) <= first.position.x || first.position.y + (first.height ?? 76) <= second.position.y || second.position.y + (second.height ?? 76) <= first.position.y).toBe(true);
    }
    expect(autoLayoutDiagramFlow(graph)).toEqual(result);
  });
  it('supports vertical layout, fixed positions, disconnected nodes and variable sizes', () => {
    const input: DiagramFlowInputGraph = { nodes: [{ id: 'fixed', title: 'Fixed', position: { x: 0, y: 0 }, width: 260, height: 200 }, { id: 'a', title: 'A', width: 360, height: 180 }, { id: 'b', title: 'B', width: 200, height: 260 }, { id: 'c', title: 'C', width: 200, height: 100 }], connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }] };
    const result = autoLayoutDiagramFlow(input, { direction: 'vertical', gridSize: 10 });
    expect(result.nodes[0].position).toEqual({ x: 0, y: 0 });
    expect(result.nodes[2].position.y).toBeGreaterThan(result.nodes[1].position.y);
    for (const [i, first] of result.nodes.entries()) for (const second of result.nodes.slice(i + 1)) {
      expect(first.position.x + first.width! <= second.position.x || second.position.x + second.width! <= first.position.x || first.position.y + first.height! <= second.position.y || second.position.y + second.height! <= first.position.y).toBe(true);
    }
  });
  it('keeps generated successors after a fixed node that is far from the origin', () => {
    const input: DiagramFlowInputGraph = { nodes: [{ id: 'a', title: 'A', position: { x: 1000, y: 0 } }, { id: 'b', title: 'B' }], connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }] };
    const result = autoLayoutDiagramFlow(input);
    expect(result.nodes[1].position.x).toBeGreaterThanOrEqual(1180);
  });
  it.each(['horizontal', 'vertical'] as const)('keeps group regions and nonmembers separate in %s layout', direction => {
    const grouped: DiagramFlowInputGraph = {
      nodes: ['a', 'b', 'c', 'd', 'outside'].map(id => ({ id, title: id, width: 180, height: 80 })),
      connections: [{ id: 'ac', sourceId: 'a', targetId: 'c', outcome: 'success' }, { id: 'bd', sourceId: 'b', targetId: 'd', outcome: 'success' }],
      groups: [{ id: 'first', title: 'First', nodeIds: ['a', 'c'] }, { id: 'second', title: 'Second', nodeIds: ['b', 'd'] }],
    };
    const { container } = render(<DiagramFlow graph={grouped} autoLayout={{ direction }} onChange={vi.fn()} />);
    const box = (selector: string) => { const el = container.querySelector<HTMLElement>(selector)!; return { x: parseFloat(el.style.left), y: parseFloat(el.style.top), width: parseFloat(el.style.width), height: parseFloat(el.style.height) }; };
    const first = box('[data-diagram-group="first"]'), second = box('[data-diagram-group="second"]'), outside = box('[data-diagram-node="outside"]');
    const overlap = (a: typeof first, b: typeof first) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    expect(overlap(first, second)).toBe(false);
    expect(overlap(first, outside)).toBe(false);
    expect(overlap(second, outside)).toBe(false);
  });
  it('keeps nested sibling groups separate inside their parent and retains fixed members', () => {
    const input: DiagramFlowInputGraph = {
      nodes: [{ id: 'p', title: 'P' }, { id: 'a', title: 'A', position: { x: 0, y: 400 } }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }, { id: 'd', title: 'D' }],
      connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }, { id: 'cd', sourceId: 'c', targetId: 'd', outcome: 'success' }],
      groups: [{ id: 'parent', title: 'Parent', nodeIds: ['p'] }, { id: 'one', parentId: 'parent', title: 'One', nodeIds: ['a', 'b'] }, { id: 'two', parentId: 'parent', title: 'Two', nodeIds: ['c', 'd'] }],
    };
    const result = autoLayoutDiagramFlow(input);
    expect(result.nodes[1].position).toEqual({ x: 0, y: 400 });
    const { container } = render(<DiagramFlow graph={input} onChange={vi.fn()} />);
    const bounds = (id: string) => { const el = container.querySelector<HTMLElement>(`[data-diagram-group="${id}"]`)!; const x = parseFloat(el.style.left), y = parseFloat(el.style.top); return { x, y, right: x + parseFloat(el.style.width), bottom: y + parseFloat(el.style.height) }; };
    const parent = bounds('parent'), one = bounds('one'), two = bounds('two');
    expect(one.bottom <= two.y || two.bottom <= one.y || one.right <= two.x || two.right <= one.x).toBe(true);
    for (const child of [one, two]) expect(parent.x <= child.x && parent.y <= child.y && parent.right >= child.right && parent.bottom >= child.bottom).toBe(true);
  });
  it.each(['horizontal', 'vertical'] as const)('keeps contained groups distinct inside an implicit parent in %s layout', direction => {
    const input: DiagramFlowInputGraph = {
      nodes: ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, title: id, width: 180, height: 80 })),
      connections: [],
      groups: [
        { id: 'all', title: 'All modules', nodeIds: ['a', 'b', 'c', 'd'] },
        { id: 'first', title: 'First', nodeIds: ['a', 'b'] },
        { id: 'second', title: 'Second', nodeIds: ['c', 'd'] },
        { id: 'separate', title: 'Separate', nodeIds: ['e'] },
      ],
    };
    const { container } = render(<DiagramFlow graph={input} autoLayout={{ direction }} onChange={vi.fn()} />);
    const bounds = (id: string) => { const el = container.querySelector<HTMLElement>(`[data-diagram-group="${id}"]`)!; const x = parseFloat(el.style.left), y = parseFloat(el.style.top); return { x, y, right: x + parseFloat(el.style.width), bottom: y + parseFloat(el.style.height) }; };
    const parent = bounds('all'), first = bounds('first'), second = bounds('second'), separate = bounds('separate');
    expect(first.bottom <= second.y || second.bottom <= first.y || first.right <= second.x || second.right <= first.x).toBe(true);
    for (const child of [first, second]) expect(parent.x < child.x && parent.y < child.y && parent.right > child.right && parent.bottom > child.bottom).toBe(true);
    expect(parent.bottom <= separate.y || separate.bottom <= parent.y || parent.right <= separate.x || separate.right <= parent.x).toBe(true);
    expect(input.groups![1].parentId).toBeUndefined();
  });
  it('can opt out of group-aware arrangement', () => {
    const input: DiagramFlowInputGraph = { nodes: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], connections: [], groups: [{ id: 'g', title: 'Group', nodeIds: ['a'] }] };
    expect(autoLayoutDiagramFlow(input, { groupAware: false }).nodes).toEqual(autoLayoutDiagramFlow({ ...input, groups: [] }).nodes);
  });
  it('re-arranges existing groups when mode is all', () => {
    const input: DiagramFlowInputGraph = { nodes: ['a', 'b'].map(id => ({ id, title: id, position: { x: 0, y: 0 } })), connections: [], groups: [{ id: 'one', title: 'One', nodeIds: ['a'] }, { id: 'two', title: 'Two', nodeIds: ['b'] }] };
    const result = autoLayoutDiagramFlow(input, { mode: 'all' });
    expect(result.nodes[1].position.y - result.nodes[0].position.y).toBeGreaterThanOrEqual(76 + 48 + 28);
  });
  it('includes descendants in deeply nested group regions', () => {
    const groups = Array.from({ length: 7 }, (_, i) => ({ id: `g${i}`, title: `Group ${i}`, nodeIds: i === 6 ? ['a'] : [], ...(i ? { parentId: `g${i - 1}` } : {}) }));
    const graph: DiagramFlowInputGraph = { nodes: [{ id: 'a', title: 'A' }], connections: [], groups };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    expect(container.querySelector('[data-diagram-group="g0"]')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-diagram-group]')).toHaveLength(7);
  });
  it.each([false, true])('separates full-width bands from other groups in vertical layouts (fixed: %s)', fixed => {
    const graph: DiagramFlowInputGraph = { nodes: ['a', 'b', 'c', 'd'].map(id => ({ id, title: id, ...(fixed && id === 'a' ? { position: { x: 0, y: 200 } } : {}) })), connections: [], groups: [{ id: 'band', title: 'Band', kind: 'band', nodeIds: ['a', 'b'] }, { id: 'region', title: 'Region', nodeIds: ['c', 'd'] }] };
    const { container } = render(<DiagramFlow graph={graph} autoLayout={{ direction: 'vertical' }} onChange={vi.fn()} />);
    const span = (id: string) => { const el = container.querySelector<HTMLElement>(`[data-diagram-group="${id}"]`)!; const top = parseFloat(el.style.top); return { top, bottom: top + parseFloat(el.style.height) }; };
    const a = span('band'), b = span('region');
    expect(a.bottom <= b.top || b.bottom <= a.top).toBe(true);
  });
  it('renders position-free input and returns positioned nodes when edited', () => {
    const changed = vi.fn();
    const { container } = render(<DiagramFlow graph={graph} onChange={changed} readOnly={false} />);
    const a = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
    const b = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    expect(parseFloat(b.style.left)).toBeGreaterThan(parseFloat(a.style.left));
    expect(screen.queryByText(/invalid position/i)).toBeNull();
    fireEvent.keyDown(a, { key: 'ArrowDown' });
    expect(changed).toHaveBeenCalled();
    expect(changed.mock.lastCall![0].nodes.every((node: { position?: unknown }) => !!node.position)).toBe(true);
  });
  it('reserves the rendered size of tall content, steppers and shapes', () => {
    const input: DiagramFlowInputGraph = { nodes: [
      { id: 'a', title: 'A', shape: 'cloud', subtitle: 'details', items: [{ id: 'one', title: 'First' }, { id: 'two', title: 'Second' }] },
      { id: 'b', title: 'B', dotStepper: { steps: [{ id: 'one', title: 'One' }, { id: 'two', title: 'Two' }] } },
      { id: 'c', title: 'C', shape: 'circle' },
    ], connections: [] };
    const { container } = render(<DiagramFlow graph={input} onChange={vi.fn()} />);
    const boxes = Array.from(container.querySelectorAll<HTMLElement>('[data-diagram-node]')).map(node => ({ x: parseFloat(node.style.left), y: parseFloat(node.style.top), width: parseFloat(node.style.width), height: parseFloat(node.style.height) }));
    expect(boxes).toHaveLength(3);
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
  });
  it('does not move explicitly positioned nodes or replace a fully positioned graph', () => {
    const positioned = autoLayoutDiagramFlow(graph);
    expect(autoLayoutDiagramFlow(positioned)).toBe(positioned);
    const moved = autoLayoutDiagramFlow(positioned, { mode: 'all', direction: 'vertical' });
    expect(moved.nodes[1].position.y).toBeGreaterThan(moved.nodes[0].position.y);
    expect(moved.nodes[1].position).not.toEqual(positioned.nodes[1].position);
  });
});
