import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowProps } from './DiagramFlow';
import { applyDiagramFlowOperation, validateDiagramFlow, type DiagramFlowGraph } from './model';

function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const px = (value: string) => parseFloat(value);
const el = (container: HTMLElement, selector: string) => container.querySelector<HTMLElement>(selector);
const boxOf = (container: HTMLElement, selector: string) => { const e = el(container, selector)!; return { x: px(e.style.left), y: px(e.style.top), width: px(e.style.width), height: px(e.style.height), right: px(e.style.left) + px(e.style.width), bottom: px(e.style.top) + px(e.style.height) }; };
const visiblePaths = (container: HTMLElement) => container.querySelectorAll('path[stroke="#059669"]').length;

const node = (id: string, x: number, y: number) => ({ id, title: id, position: { x, y } });

const nested: DiagramFlowGraph = {
  nodes: [node('nRoot', 0, 0), node('nMid', 400, 0), node('nLeaf', 800, 0)],
  connections: [],
  groups: [
    { id: 'root', title: 'Root', nodeIds: ['nRoot'] },
    { id: 'mid', title: 'Mid', nodeIds: ['nMid'], parentId: 'root' },
    { id: 'leaf', title: 'Leaf', nodeIds: ['nLeaf'], parentId: 'mid' },
  ],
};

describe('DiagramFlow nested collapsible banded groups (K4)', () => {
  it('TestThreeLevelsOfNesting: the root box contains every deeper member', () => {
    const { container } = render(<DiagramFlow graph={nested} onChange={vi.fn()} />);
    expect(el(container, '[data-diagram-group="root"]')).toBeTruthy();
    expect(el(container, '[data-diagram-group="mid"]')).toBeTruthy();
    expect(el(container, '[data-diagram-group="leaf"]')).toBeTruthy();
    const root = boxOf(container, '[data-diagram-group="root"]');
    const leafNode = boxOf(container, '[data-diagram-node="nLeaf"]');
    expect(root.x).toBeLessThanOrEqual(leafNode.x);
    expect(root.y).toBeLessThanOrEqual(leafNode.y);
    expect(root.right).toBeGreaterThanOrEqual(leafNode.right);
    expect(root.bottom).toBeGreaterThanOrEqual(leafNode.bottom);
  });

  it('TestMovingAParentMovesItsChildren: arrow-nudging the root handle moves all descendants', () => {
    const onChange = vi.fn();
    const { container } = render(<DiagramFlow graph={nested} onChange={onChange} />);
    fireEvent.keyDown(el(container, '[data-diagram-group-handle="root"]')!, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalled();
    const next = onChange.mock.calls[0]![0] as DiagramFlowGraph;
    const at = (graph: DiagramFlowGraph, id: string) => graph.nodes.find(n => n.id === id)!.position.x;
    expect(at(next, 'nRoot')).toBe(20);
    expect(at(next, 'nMid')).toBe(420);
    expect(at(next, 'nLeaf')).toBe(820);
  });

  it('TestCollapseReattachesAndBundlesEdges: members hide, edges bundle onto the card with a count', () => {
    const graph: DiagramFlowGraph = {
      nodes: [node('a', 0, 0), node('b', 0, 200), node('t', 500, 100)],
      connections: [
        { id: 'e1', sourceId: 'a', targetId: 't', outcome: 'success' },
        { id: 'e2', sourceId: 'b', targetId: 't', outcome: 'success' },
        { id: 'e3', sourceId: 'a', targetId: 'b', outcome: 'success' },
      ],
      groups: [{ id: 'g', title: 'Group', nodeIds: ['a', 'b'], collapsed: true }],
    };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    expect(el(container, '[data-diagram-node="a"]')).toBeNull();
    expect(el(container, '[data-diagram-node="b"]')).toBeNull();
    expect(el(container, '[data-diagram-node="t"]')).toBeTruthy();
    const card = el(container, '[data-diagram-node="collapsed:g"]');
    expect(card).toBeTruthy();
    expect(card!.textContent).toContain('Group');
    expect(card!.textContent).toContain('2 members');
    expect(visiblePaths(container)).toBe(1);
    expect(el(container, '[data-diagram-count="2"]')).toBeTruthy();
  });

  it('TestBandSpansWidthAndLetsPointerThrough', () => {
    const graph: DiagramFlowGraph = {
      nodes: [node('m', 100, 0), node('o', 600, 100)],
      connections: [],
      groups: [{ id: 'bnd', title: 'Tier', nodeIds: ['m'], kind: 'band' }],
    };
    const onNodeClick = vi.fn();
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} onNodeClick={onNodeClick} />);
    const band = boxOf(container, '[data-diagram-group="bnd"]');
    expect(band.x).toBeLessThanOrEqual(10);
    expect(band.width).toBeGreaterThanOrEqual(884);
    expect(el(container, '[data-diagram-group="bnd"]')!.style.pointerEvents).toBe('none');
    expect(el(container, '[data-diagram-group-kind="bnd"]') ?? el(container, '[data-diagram-group="bnd"]')).toBeTruthy();
    fireEvent.click(el(container, '[data-diagram-node="m"]')!);
    expect(onNodeClick).toHaveBeenCalled();
  });

  it('TestCycleOrMissingParentIsReportedAndDrawnAsRoot', () => {
    const graph: DiagramFlowGraph = {
      nodes: [node('a', 0, 0), node('b', 400, 0), node('c', 800, 0)],
      connections: [],
      groups: [
        { id: 'orphan', title: 'Orphan', nodeIds: ['a'], parentId: 'nope' },
        { id: 'c1', title: 'C1', nodeIds: ['b'], parentId: 'c2' },
        { id: 'c2', title: 'C2', nodeIds: ['c'], parentId: 'c1' },
      ],
    };
    const errors = validateDiagramFlow(graph);
    expect(errors.some(e => /parent/i.test(e))).toBe(true);
    expect(errors.some(e => /cycle/i.test(e))).toBe(true);
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    for (const id of ['orphan', 'c1', 'c2']) expect(el(container, `[data-diagram-group="${id}"]`), id).toBeTruthy();
    expect(el(container, '[data-diagram-node="a"]')).toBeTruthy();
  });

  it('TestToggleGroupAppliesAndUndoes at the model level', () => {
    const base: DiagramFlowGraph = { nodes: [node('a', 0, 0)], connections: [], groups: [{ id: 'g', title: 'G', nodeIds: ['a'] }] };
    const collapsed = applyDiagramFlowOperation(base, { type: 'toggle-group', id: 'g', collapsed: true });
    expect(collapsed?.groups?.find(g => g.id === 'g')?.collapsed).toBe(true);
    const restored = collapsed && applyDiagramFlowOperation(collapsed, { type: 'toggle-group', id: 'g', collapsed: false });
    expect(restored).toEqual(base);
    expect(applyDiagramFlowOperation(base, { type: 'toggle-group', id: 'missing', collapsed: true })).toBeNull();
  });

  it('TestFlatGroupsUnchanged: default groups keep today’s chrome', () => {
    const graph: DiagramFlowGraph = { nodes: [node('a', 0, 0)], connections: [], groups: [{ id: 'g', title: 'G', nodeIds: ['a'] }] };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const group = el(container, '[data-diagram-group="g"]')!;
    expect(group.getAttribute('data-diagram-group-kind')).toBeNull();
    expect(group.getAttribute('data-diagram-group-fill')).toBeNull();
    expect(group.style.background).toContain('9%');
    expect(container.querySelector('[data-diagram-group-badge]')).toBeNull();
    expect(el(container, '[data-diagram-group-handle="g"]')!.textContent).toBe('G');
  });
});
