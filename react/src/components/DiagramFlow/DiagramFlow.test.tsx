import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowProps } from './DiagramFlow';
import { applyDiagramFlowOperation, validateDiagramFlow, type DiagramFlowGraph } from './model';
import { alignedDiagramPorts, freeDiagramPort } from './ports';
import { placeDiagramCaptions } from './captions';
import { routeCrossings, segmentsCrossBoxes } from './router';
import { I18nProvider } from '../../i18n/I18nContext';
import { TRUE_COLORS } from '../../theme/Theme';
import { getTrueColorHex } from '../../theme/themeColors';
import { contrastRatio, rgbToHex } from '../../utils/colorMath';

// Existing interaction tests exercise edit mode explicitly.
function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const graph: DiagramFlowGraph = {
  nodes: [{ id: 'a', title: 'A', position: { x: 0, y: 0 } }, { id: 'b', title: 'B', position: { x: 260, y: 0 } }, { id: 'c', title: 'C', position: { x: 520, y: 0 }, join: 'all' }],
  connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }, { id: 'bc', sourceId: 'b', targetId: 'c', outcome: 'success' }],
};
function Editor() { const [value, setValue] = useState(graph); return <><DiagramFlow graph={value} onChange={setValue} /><output data-testid="graph">{JSON.stringify(value)}</output></>; }
const current = () => JSON.parse(screen.getByTestId('graph').textContent!) as DiagramFlowGraph;

describe('DiagramFlow', () => {
  it('resizes a docked inspector using the keyboard', () => {
    const onWidth = vi.fn();
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} inspector inspectorStackBelow={0} inspectorWidth={500} inspectorResizable onInspectorWidthChange={onWidth} />);
    fireEvent.click(container.querySelector('[data-diagram-node="a"]')!);
    const handle = screen.getByRole('separator', { name: /resize/i });
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(onWidth).toHaveBeenCalledWith(520);
    expect(container.querySelector<HTMLElement>('.cj-network-graph')!.style.getPropertyValue('--cj-network-graph-inspector-width')).toBe('520px');
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} inspector inspectorStackBelow={0} inspectorWidth={500} />);
    expect(screen.queryByRole('separator', { name: /resize/i })).toBeNull();
  });
  it('shows a diagram and inspector skeleton at the configured size while loading', () => {
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} inspector height={420} loading />);
    const skeleton = container.querySelector<HTMLElement>('[data-diagram-skeleton]')!;
    expect(skeleton.style.height).toBe('420px');
    expect(skeleton.querySelectorAll('rect').length).toBeGreaterThan(4);
    expect(container.querySelector('[data-diagram-inspector-skeleton]')).toBeTruthy();
    expect(container.querySelector('.cj-network-graph--inspector-open')).toBeTruthy();
    expect(container.querySelector('[data-diagram-flow]')).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('[data-diagram-node]')).toBeNull();
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} inspector fullHeight loading />);
    expect(container.querySelector<HTMLElement>('[data-diagram-skeleton]')!.style.height).toBe('');
    expect(container.querySelector('[data-diagram-skeleton]')).toHaveClass('flex-1');
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} loading />);
    expect(container.querySelector('[data-diagram-inspector-skeleton]')).toBeNull();
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} inspector />);
    expect(container.querySelector('[data-diagram-skeleton]')).toBeNull();
    expect(container.querySelector('[data-diagram-node="a"]')).toBeTruthy();
  });
  it('fills a defined parent height when requested and otherwise uses the viewport height', () => {
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} height={420} />);
    const scroll = container.querySelector<HTMLElement>('[data-slot="scrollarea"]')!;
    expect(scroll.style.height).toBe('420px');
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} height={420} fullHeight inspector />);
    expect(scroll.style.height).toBe('100%');
    expect(container.querySelector('.cj-network-graph--full-height')).toBeTruthy();
    expect(container.querySelector('[data-diagram-flow]')).toHaveClass('h-full');
  });
  it('places SidePanel-style actions in the configurable inspector header', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} inspector inspectorTitle="Details" inspectorButtonVariant="outline" inspectorButtonTone="blue" inspectorButtonWeight="bold" />);
    fireEvent.click(container.querySelector('[data-diagram-node="a"]')!);
    const button = screen.getByRole('button', { name: 'Center on node' });
    const close = screen.getByRole('button', { name: 'Close' });
    const header = container.querySelector('[data-diagram-inspector-header]')!;
    expect(header).toHaveTextContent('Details');
    expect(header).toContainElement(button);
    expect(header).toContainElement(close);
    expect(button.className).toBe(close.className);
    fireEvent.click(screen.getByRole('button', { name: /success.*a.*b/i }));
    expect(screen.getByRole('button', { name: 'Delete connection' }).className).toContain('blue');
    expect(screen.getByRole('button', { name: 'Delete connection' }).className).toContain('font-bold');
    expect(screen.queryByRole('button', { name: 'Center on node' })).toBeNull();
  });
  it('can fit on inspector opening and reveal a selection with minimal panning', () => {
    vi.useFakeTimers();
    // 800px keeps node 'a' (leftmost, inside the edit-mode runway) fully visible so the stay-put path is exercised.
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
    try {
      const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} inspector />);
      const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
      const first = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
      const settledLeft = first.style.left;
      fireEvent.click(first);
      act(() => vi.advanceTimersByTime(300));
      // A visible selection must not slide the canvas: selecting stays put.
      expect(first.style.left).toBe(settledLeft);
      expect(view.scrollLeft).toBe(0);
      const far = container.querySelector<HTMLElement>('[data-diagram-node="c"]')!;
      fireEvent.click(far);
      act(() => vi.advanceTimersByTime(300));
      // Revealed with room on its right, not just visible: 228 = WIDTH + 48.
      expect(view.scrollLeft).toBeCloseTo(parseFloat(far.style.left) + parseFloat(far.style.width) - 800 + 16 + 228);
      expect(view.scrollLeft).toBeGreaterThan(0);
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      rerender(<DiagramFlow graph={graph} onChange={vi.fn()} inspector autoFitOnInspector autoRevealSelected={false} />);
      fireEvent.click(container.querySelector('[data-diagram-node="a"]')!);
      act(() => vi.advanceTimersByTime(300));
      expect(screen.getByLabelText('Zoom')).not.toHaveTextContent('100%');
    } finally { width.mockRestore(); height.mockRestore(); vi.useRealTimers(); }
  });
  it('renders groups around their members and moves them together in one operation', () => {
    const grouped: DiagramFlowGraph = { ...graph, groups: [{ id: 'loop', title: 'Loop', nodeIds: ['a', 'b'] }] };
    function GroupEditor() { const [value, setValue] = useState(grouped); return <><DiagramFlow graph={value} onChange={setValue} /><output data-testid="group-graph">{JSON.stringify(value)}</output></>; }
    const { container } = render(<GroupEditor />);
    const region = container.querySelector<HTMLElement>('[data-diagram-group="loop"]')!;
    const handle = screen.getByRole('button', { name: 'Loop' });
    const before = region.style.left;
    fireEvent.keyDown(handle, { key: 'ArrowDown' });
    const result = JSON.parse(screen.getByTestId('group-graph').textContent!) as DiagramFlowGraph;
    expect(result.nodes.map(node => node.position.y)).toEqual([20, 20, 0]);
    expect(region.style.left).toBe(before);
    expect(region.style.top).not.toBe('');
    expect(result.groups).toEqual(grouped.groups);
  });
  it('preserves groups through graph operations and cleans membership on removal', () => {
    const grouped: DiagramFlowGraph = { ...graph, groups: [{ id: 'loop', title: 'Loop', nodeIds: ['a', 'b'] }] };
    const moved = applyDiagramFlowOperation(grouped, { type: 'move-group', id: 'loop', delta: { x: 20, y: 40 } })!;
    expect(moved.nodes.map(node => node.position)).toEqual([{ x: 20, y: 40 }, { x: 280, y: 40 }, { x: 520, y: 0 }]);
    const removed = applyDiagramFlowOperation(moved, { type: 'remove-node', id: 'a' })!;
    expect(removed.groups?.[0].nodeIds).toEqual(['b']);
    expect(validateDiagramFlow({ ...grouped, groups: [{ id: 'bad', title: 'Bad', nodeIds: ['missing'] }] })).not.toEqual([]);
  });
  it('edits a group from its title, including its position and members', () => {
    const grouped: DiagramFlowGraph = { ...graph, groups: [{ id: 'loop', title: 'Loop', nodeIds: ['a', 'b'] }] };
    function GroupEditor() { const [value, setValue] = useState(grouped); return <><DiagramFlow graph={value} onChange={setValue} /><output data-testid="edit-group-graph">{JSON.stringify(value)}</output></>; }
    render(<GroupEditor />);
    const region = document.querySelector('[data-diagram-group="loop"]')!;
    expect(region).not.toHaveAttribute('data-selected');
    fireEvent.click(screen.getByRole('button', { name: 'Loop' }));
    expect(region).toHaveAttribute('data-selected', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(region).not.toHaveAttribute('data-selected');
    fireEvent.click(screen.getByRole('button', { name: 'Loop' }));
    fireEvent.change(screen.getByLabelText('Group title'), { target: { value: 'Retry zone' } });
    fireEvent.change(screen.getByLabelText('Group color'), { target: { value: 'blue' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'B' }));
    const x = screen.getByLabelText('Position X');
    fireEvent.change(x, { target: { value: '40' } });
    fireEvent.blur(x);
    let result = JSON.parse(screen.getByTestId('edit-group-graph').textContent!) as DiagramFlowGraph;
    expect(result.groups?.[0]).toMatchObject({ title: 'Retry zone', tone: 'blue', nodeIds: ['a'] });
    expect(result.nodes[0].position.x).toBe(40);
    fireEvent.click(screen.getByRole('button', { name: /undo/i }));
    result = JSON.parse(screen.getByTestId('edit-group-graph').textContent!) as DiagramFlowGraph;
    expect(result.nodes[0].position.x).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Remove group' }));
    result = JSON.parse(screen.getByTestId('edit-group-graph').textContent!) as DiagramFlowGraph;
    expect(result.groups).toEqual([]);
    expect(result.nodes).toHaveLength(3);
  });
  it('explains when group editing is unavailable in read-only mode', () => {
    const grouped: DiagramFlowGraph = { ...graph, groups: [{ id: 'loop', title: 'Loop', nodeIds: ['a', 'b'] }] };
    render(<DiagramFlow graph={grouped} onChange={vi.fn()} inspector readOnly />);
    fireEvent.click(screen.getByRole('button', { name: 'Loop' }));
    expect(screen.getByText('Read-only mode is on. Enable editing to change this group.')).toBeInTheDocument();
    expect(screen.getByLabelText('Group title')).toBeDisabled();
  });
  it('drags groups as one undoable edit and prevents moves in read-only mode', () => {
    const grouped: DiagramFlowGraph = { ...graph, groups: [{ id: 'loop', title: 'Loop', nodeIds: ['a', 'b'] }] };
    function GroupEditor({ readOnly = false }: { readOnly?: boolean }) { const [value, setValue] = useState(grouped); return <><DiagramFlow graph={value} onChange={setValue} readOnly={readOnly} /><output data-testid="drag-group-graph">{JSON.stringify(value)}</output></>; }
    const { rerender } = render(<GroupEditor />);
    const handle = screen.getByRole('button', { name: 'Loop' });
    handle.setPointerCapture = vi.fn(); handle.hasPointerCapture = vi.fn(() => true); handle.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(handle, { pointerId: 2, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(handle, { pointerId: 2, clientX: 0, clientY: 40 });
    fireEvent.pointerUp(handle, { pointerId: 2, clientX: 0, clientY: 40 });
    expect((JSON.parse(screen.getByTestId('drag-group-graph').textContent!) as DiagramFlowGraph).nodes.map(node => node.position.y)).toEqual([40, 40, 0]);
    fireEvent.click(screen.getByRole('button', { name: /undo/i }));
    expect((JSON.parse(screen.getByTestId('drag-group-graph').textContent!) as DiagramFlowGraph).nodes.map(node => node.position.y)).toEqual([0, 0, 0]);
    rerender(<GroupEditor readOnly />);
    expect(screen.getByText('Loop')).toBeDisabled();
  });
  it('marks activity independently of selection and honors explicit active IDs', () => {
    const activeGraph = { ...graph, nodes: graph.nodes.map(node => node.id === 'a' ? { ...node, active: true } : node.id === 'b' ? { ...node, status: 'running' as const } : node) };
    const { container, rerender } = render(<DiagramFlow graph={activeGraph} onChange={vi.fn()} />);
    const node = (id: string) => container.querySelector<HTMLElement>(`[data-diagram-node="${id}"]`)!;
    expect(node('a')).toHaveAttribute('data-diagram-active');
    expect(node('b')).toHaveAttribute('aria-current', 'step');
    fireEvent.click(node('c'));
    expect(node('c')).toHaveAttribute('aria-pressed', 'true');
    expect(node('a')).toHaveAttribute('aria-pressed', 'false');
    rerender(<DiagramFlow graph={activeGraph} onChange={vi.fn()} activeNodeIds={['c']} />);
    expect(node('a')).not.toHaveAttribute('data-diagram-active');
    expect(node('b')).not.toHaveAttribute('data-diagram-active');
    expect(node('c')).toHaveAttribute('data-diagram-active');
  });
  it('uses one rim when a selected node is also active, and restores the activity rim when deselected', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} activeNodeIds={['a']} />);
    const node = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
    expect(node.style.boxShadow).toContain('inset');
    fireEvent.click(node);
    expect(node).toHaveAttribute('aria-current', 'step');
    expect(node).toHaveAttribute('aria-pressed', 'true');
    expect(node.style.boxShadow).toBe('');
    fireEvent.click(container.querySelector<HTMLElement>('[data-diagram-node="b"]')!);
    expect(node.style.boxShadow).toContain('inset');
  });
  it('follows active work, pauses for manual navigation and resumes without selecting', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
    try {
      const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} activeNodeIds={['a']} defaultFollowMode="following" />);
      const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
      const node = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
      expect(view.scrollLeft).toBeCloseTo(parseFloat(node.style.left) + parseFloat(node.style.width) / 2 - 200);
      expect(node).toHaveAttribute('aria-pressed', 'false');
      fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
      expect(screen.getByRole('button', { name: 'Resume following' })).toBeInTheDocument();
      const paused = view.scrollLeft;
      rerender(<DiagramFlow graph={graph} onChange={vi.fn()} activeNodeIds={['c']} defaultFollowMode="following" />);
      expect(view.scrollLeft).toBe(paused);
      fireEvent.click(screen.getByRole('button', { name: 'Resume following' }));
      const target = container.querySelector<HTMLElement>('[data-diagram-node="c"]')!;
      expect(view.scrollLeft).toBeCloseTo((parseFloat(target.style.left) + parseFloat(target.style.width) / 2) * .8 - 200);
      expect(target).toHaveAttribute('aria-pressed', 'false');
    } finally { width.mockRestore(); height.mockRestore(); }
  });
  it('shows distinct follow states and reveals selections after the inspector changes size', () => {
    vi.useFakeTimers();
    let width = 600;
    const getWidth = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width);
    const getHeight = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
    const observers: { callback: ResizeObserverCallback; element?: Element }[] = [];
    vi.stubGlobal('ResizeObserver', class {
      entry: { callback: ResizeObserverCallback; element?: Element };
      constructor(callback: ResizeObserverCallback) { this.entry = { callback }; observers.push(this.entry); }
      observe(element: Element) { this.entry.element = element; }
      unobserve() {} disconnect() {}
    });
    try {
      const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} inspector autoCenterSelected activeNodeIds={['a']} />);
      const off = screen.getByRole('button', { name: 'Follow live' });
      expect(off).toHaveAttribute('aria-pressed', 'false');
      expect(off.querySelector('path[d="M4 20 20 4"]')).toBeTruthy();
      fireEvent.click(off);
      const on = screen.getByRole('button', { name: 'Pause following' });
      expect(on).toHaveAttribute('aria-pressed', 'true');
      expect(on.querySelector('circle[fill="currentColor"]')).toBeTruthy();
      const selected = container.querySelector<HTMLElement>('[data-diagram-node="c"]')!;
      fireEvent.click(selected);
      width = 400;
      const observer = observers.find(o => o.element?.getAttribute('data-slot') === 'scrollarea-viewport')!;
      act(() => { observer.callback([], {} as ResizeObserver); });
      act(() => { vi.advanceTimersByTime(300); });
      const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
      expect(view.scrollLeft).toBeCloseTo(parseFloat(selected.style.left) + parseFloat(selected.style.width) / 2 - 200);
      const next = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
      fireEvent.click(next);
      act(() => { vi.advanceTimersByTime(300); });
      expect(view.scrollLeft).toBeCloseTo(parseFloat(next.style.left) + parseFloat(next.style.width) / 2 - 200);
      fireEvent.click(screen.getByRole('button', { name: 'Pause following' }));
      fireEvent.click(screen.getByRole('button', { name: 'Resume following' }));
      act(() => { vi.advanceTimersByTime(300); });
      const active = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
      expect(view.scrollLeft).toBeCloseTo(parseFloat(active.style.left) + parseFloat(active.style.width) / 2 - 200);
    } finally { getWidth.mockRestore(); getHeight.mockRestore(); vi.unstubAllGlobals(); vi.useRealTimers(); }
  });
  it('requests follow changes in controlled mode', () => {
    const onFollowModeChange = vi.fn();
    const { rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} activeNodeIds={['a']} followMode="following" onFollowModeChange={onFollowModeChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pause following' }));
    expect(onFollowModeChange).toHaveBeenCalledWith('paused');
    expect(screen.getByRole('button', { name: 'Pause following' })).toBeInTheDocument();
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} followMode="paused" onFollowModeChange={onFollowModeChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Resume following' }));
    expect(onFollowModeChange).toHaveBeenLastCalledWith('following');
  });
  it('fits once after the diagram and viewport become available', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
    try {
      const { rerender } = render(<DiagramFlow graph={{ nodes: [], connections: [] }} onChange={vi.fn()} fitOnLoad />);
      expect(screen.getByLabelText('Zoom')).toHaveTextContent('100%');
      rerender(<DiagramFlow graph={graph} onChange={vi.fn()} fitOnLoad />);
      expect(screen.getByLabelText('Zoom')).not.toHaveTextContent('100%');
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
      const zoom = screen.getByLabelText('Zoom').textContent;
      rerender(<DiagramFlow graph={{ ...graph }} onChange={vi.fn()} fitOnLoad />);
      expect(screen.getByLabelText('Zoom')).toHaveTextContent(zoom!);
    } finally { width.mockRestore(); height.mockRestore(); }
  });
  it('opens and closes the optional inspector in read-only mode', () => {
    const onNodeClick = vi.fn();
    const { container, rerender } = render(<DiagramFlowComponent graph={graph} onChange={vi.fn()} onNodeClick={onNodeClick} />);
    fireEvent.click(container.querySelector('[data-diagram-node="a"]')!);
    expect(container.querySelector('aside')).toBeNull();
    rerender(<DiagramFlowComponent graph={graph} onChange={vi.fn()} onNodeClick={onNodeClick} inspector />);
    expect(screen.getByRole('heading', { name: 'A' })).toBeInTheDocument();
    expect(container.querySelector('[data-diagram-flow]')?.contains(container.querySelector('aside'))).toBe(false);
    fireEvent.click(container.querySelector('[data-diagram-node="b"]')!);
    expect(screen.getByRole('heading', { name: 'B' })).toBeInTheDocument();
    expect(onNodeClick).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(container.querySelector('aside')).toHaveAttribute('aria-hidden', 'true');
  });
  it('updates a node from custom inspector content through onChange and respects read-only', () => {
    const onChange = vi.fn();
    const body: NonNullable<DiagramFlowProps['renderInspectorBody']> = (node, helpers) => <button onClick={() => helpers.updateNode({ title: 'Changed' })}>{helpers.readOnly ? 'Locked' : `Edit ${node.title}`}</button>;
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={onChange} inspector renderInspectorBody={body} />);
    fireEvent.click(container.querySelector('[data-diagram-node="a"]')!);
    fireEvent.click(screen.getByRole('button', { name: 'Edit A' }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ nodes: expect.arrayContaining([expect.objectContaining({ id: 'a', title: 'Changed' })]) }), expect.objectContaining({ type: 'update-node' }));
    onChange.mockClear();
    rerender(<DiagramFlow graph={graph} onChange={onChange} inspector readOnly renderInspectorBody={body} />);
    fireEvent.click(screen.getByRole('button', { name: 'Locked' }));
    expect(onChange).not.toHaveBeenCalled();
  });
  it('opens the connection inspector in edit mode and deletes via its action', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={onChange} inspector />);
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    expect(screen.getByRole('heading', { name: 'Connection' })).toBeInTheDocument();
    expect(container.querySelector('aside')).not.toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Delete connection' }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ connections: [graph.connections[1]] }), { type: 'remove-connection', id: 'ab' });
    expect(container.querySelector('aside')).toHaveAttribute('aria-hidden', 'true');
    rerender(<DiagramFlow graph={graph} onChange={onChange} inspector readOnly />);
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    expect(container.querySelector('aside')).toHaveAttribute('aria-hidden', 'true');
  });
  it('deletes the selected connection with the keyboard while preserving text editing', () => {
    const onChange = vi.fn();
    render(<DiagramFlow graph={graph} onChange={onChange} inspector renderConnectionInspectorBody={() => <input aria-label="Condition" defaultValue="hello" />} />);
    const edge = screen.getByRole('button', { name: 'success connection from A to B' });
    fireEvent.click(edge);
    const field = screen.getByRole('textbox', { name: 'Condition' });
    fireEvent.keyDown(field, { key: 'Backspace' });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key: 'Delete' });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ connections: [graph.connections[1]] }), { type: 'remove-connection', id: 'ab' });
  });
  it('updates the selected connection through a custom inspector body', () => {
    const onChange = vi.fn();
    render(<DiagramFlow graph={graph} onChange={onChange} inspector renderConnectionInspectorBody={(edge, helpers) => <button onClick={() => helpers.updateConnection({ label: `Edited ${edge.id}` })}>Edit connection</button>} />);
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit connection' }));
    expect(onChange).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ type: 'update-connection', connection: expect.objectContaining({ id: 'ab', label: 'Edited ab' }) }));
  });
  it('defaults to read-only with no visible instruction banner', () => {
    const { container } = render(<DiagramFlowComponent graph={graph} onChange={vi.fn()} />);
    expect(container.querySelector('[data-diagram-controls]')).toHaveAttribute('data-mode', 'read-only');
    expect(screen.queryByRole('button', { name: 'Add step' })).toBeNull();
    expect(screen.getByRole('status')).toHaveClass('sr-only');
    expect(container.querySelector('[data-slot="scrollarea-viewport"]')).toBeTruthy();
  });
  it.each([
    ['bulb', 'right', false, false, ['source', 'target']],
    ['bulb', 'left', false, false, ['source', 'target']],
    ['bulb', 'both', false, false, ['source', 'target']],
    ['arrow', 'right', false, true, []],
    ['arrow', 'left', true, false, []],
    ['arrow', 'both', true, true, []],
    ['arrowbulb', 'right', false, true, ['source']],
    ['arrowbulb', 'left', true, false, ['target']],
    ['arrowbulb', 'both', true, true, []],
  ] as const)('renders %s terminals for %s flow', (connectorStyle, direction, sourceArrow, targetArrow, bulbs) => {
    const single: DiagramFlowGraph = { ...graph, connections: [{ ...graph.connections[0], connectorStyle, direction, animated: true }] };
    const { container } = render(<DiagramFlow graph={single} onChange={vi.fn()} />);
    const edge = screen.getByRole('button', { name: direction === 'left' ? 'success connection from B to A' : direction === 'both' ? 'success connection from A to B, Both directions' : 'success connection from A to B' }).parentElement!;
    expect(!!edge.querySelector('path[marker-start]')).toBe(sourceArrow);
    expect(!!edge.querySelector('path[marker-end]')).toBe(targetArrow);
    expect([...container.querySelectorAll('[data-diagram-terminal]')].map(el => el.getAttribute('data-diagram-terminal'))).toEqual(bulbs);
    expect([...container.querySelectorAll('[data-diagram-terminal-dot]')].map(el => el.getAttribute('data-diagram-terminal-dot'))).toEqual(bulbs);
    const motions = [...container.querySelectorAll('[data-diagram-flow-dot] animateMotion')];
    expect(motions.map(el => el.getAttribute('keyPoints'))).toEqual(direction === 'both' ? ['0;1;1', '1;0;0'] : [direction === 'left' ? '1;0;0' : '0;1;1']);
  });
  it('renders loop connections in violet and allows the outcome to be edited', () => {
    const change = vi.fn();
    const loop: DiagramFlowGraph = { ...graph, connections: [{ ...graph.connections[0], outcome: 'loop', animated: true, label: 'Retry' }] };
    expect(validateDiagramFlow(loop)).toEqual([]);
    const { container } = render(<DiagramFlow graph={loop} onChange={change} />);
    const edge = screen.getByRole('button', { name: 'loop connection from A to B, Retry' });
    expect(edge.parentElement!.querySelector('path[stroke="#7c3aed"]')).toHaveAttribute('stroke-dasharray', '6 4');
    expect(container.querySelector('[data-diagram-flow-dot="ab"]')).toHaveAttribute('fill', '#a78bfa');
    expect(container.querySelector('[data-diagram-terminal-dot="source"]')).toHaveAttribute('fill', '#8b5cf6');
    fireEvent.click(edge);
    expect(screen.getByRole('combobox', { name: 'Connection outcome' })).toHaveValue('loop');
    fireEvent.change(screen.getByRole('combobox', { name: 'Connection outcome' }), { target: { value: 'success' } });
    expect(change).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ type: 'update-connection', connection: expect.objectContaining({ outcome: 'success' }) }));
  });
  it('applies the requested connector color to paths, bulbs, travelling dots and leaders', () => {
    const custom: DiagramFlowGraph = { ...graph, connections: [{ ...graph.connections[0], color: 'orange', animated: true, label: 'A label with enough words to require additional space' }] };
    const { container } = render(<DiagramFlow graph={custom} onChange={vi.fn()} />);
    const edge = screen.getByRole('button', { name: /success connection from A to B/ });
    expect(edge.parentElement!.querySelector(`path[stroke="${getTrueColorHex('orange', 600)}"]`)).toBeTruthy();
    expect(container.querySelector('[data-diagram-flow-dot="ab"]')).toHaveAttribute('fill', getTrueColorHex('orange', 400));
    expect(container.querySelector('[data-diagram-terminal-dot="source"]')).toHaveAttribute('fill', getTrueColorHex('orange', 500));
    const leader = container.querySelector('[data-diagram-caption-leader]');
    if (leader) expect(leader).toHaveAttribute('stroke', getTrueColorHex('orange', 600));
  });
  it('uses accessible text contrast for every TrueColor label background', () => {
    const labelGraph = (tone: typeof TRUE_COLORS[number]): DiagramFlowGraph => ({ ...graph, connections: [{ ...graph.connections[0], label: 'Example', labelBackgroundColor: tone }] });
    const { container, rerender } = render(<div className="dark"><DiagramFlow graph={labelGraph('red')} onChange={vi.fn()} /></div>);
    for (const [tone, theme] of TRUE_COLORS.flatMap(tone => [[tone, 'light'], [tone, 'dark']] as const)) {
      rerender(<div className={theme}><DiagramFlow graph={labelGraph(tone)} onChange={vi.fn()} /></div>);
      const rect = container.querySelector<SVGRectElement>('[data-diagram-caption="ab"] rect')!;
      const text = container.querySelector<SVGTextElement>('[data-diagram-caption="ab"] text')!;
      const background = getTrueColorHex(tone, 500)!;
      const parseColor = (color: string) => rgbToHex((color.match(/\d+/g) ?? []).map(Number) as [number, number, number]);
      expect(parseColor(rect.style.fill)).toBe(background);
      expect(contrastRatio(parseColor(text.style.fill), background)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('updates connector and label colors using the connection inspector', () => {
    const change = vi.fn();
    const { rerender } = render(<DiagramFlow graph={graph} onChange={change} inspector />);
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Connector color' }), { target: { value: 'violet' } });
    expect(change).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ type: 'update-connection', connection: expect.objectContaining({ color: 'violet' }) }));
    rerender(<DiagramFlow graph={change.mock.calls[0][0]} onChange={change} inspector />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Label background' }), { target: { value: 'yellow' } });
    expect(change).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ type: 'update-connection', connection: expect.objectContaining({ color: 'violet', labelBackgroundColor: 'yellow' }) }));
  });
  it('edits the line pattern in the connection inspector and restores the outcome default', () => {
    const change = vi.fn();
    const { rerender } = render(<DiagramFlow graph={graph} onChange={change} inspector />);
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Line pattern' }), { target: { value: 'dotted' } });
    expect(change).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ type: 'update-connection', connection: expect.objectContaining({ id: 'ab', lineStyle: 'dotted' }) }));
    rerender(<DiagramFlow graph={change.mock.lastCall![0]} onChange={change} inspector />);
    expect(screen.getByRole('combobox', { name: 'Line pattern' })).toHaveValue('dotted');
    fireEvent.change(screen.getByRole('combobox', { name: 'Line pattern' }), { target: { value: '' } });
    expect(change).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ connection: expect.objectContaining({ lineStyle: undefined }) }));
  });
  it('edits the selected connection direction and style through controlled updates', () => {
    const change = vi.fn();
    const { rerender } = render(<DiagramFlow graph={graph} onChange={change} />);
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Connection direction' }), { target: { value: 'left' } });
    expect(change).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ type: 'update-connection', connection: expect.objectContaining({ id: 'ab', direction: 'left' }) }));
    const updated = change.mock.calls[0][0] as DiagramFlowGraph;
    rerender(<DiagramFlow graph={updated} onChange={change} />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Connection style' }), { target: { value: 'arrowbulb' } });
    expect(change).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ type: 'update-connection', connection: expect.objectContaining({ id: 'ab', direction: 'left', connectorStyle: 'arrowbulb' }) }));
  });
  it('renders interactive custom node bodies without selecting or dragging the node', () => {
    const action = vi.fn(), onNodeClick = vi.fn();
    const withBody: DiagramFlowGraph = { ...graph, nodes: graph.nodes.map(node => node.id === 'a' ? { ...node, height: 160, body: <button type="button" onClick={action}>Run check</button> } : node) };
    const { container } = render(<DiagramFlow graph={withBody} onChange={vi.fn()} onNodeClick={onNodeClick} />);
    const node = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
    const body = container.querySelector('[data-diagram-node-body="a"]')!;
    expect(node).toHaveAttribute('role', 'group');
    expect(node.style.height).toBe('160px');
    expect(body).toHaveAttribute('data-no-drag');
    fireEvent.click(screen.getByRole('button', { name: 'Run check' }));
    expect(action).toHaveBeenCalledOnce();
    expect(onNodeClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Select A' }));
    expect(onNodeClick).toHaveBeenCalledOnce();
  });
  it('supports a per-node body renderer with fallback and explicit suppression', () => {
    const withBody: DiagramFlowGraph = { ...graph, nodes: graph.nodes.map(node => ({ ...node, body: `Body for ${node.id}` })) };
    const { rerender } = render(<DiagramFlow graph={withBody} onChange={vi.fn()} renderNodeBody={node => node.id === 'a' ? <span>Custom {node.title}</span> : node.id === 'b' ? null : undefined} />);
    expect(screen.getByText('Custom A')).toBeTruthy();
    expect(screen.queryByText('Body for a')).toBeNull();
    expect(screen.queryByText('Body for b')).toBeNull();
    expect(screen.getByText('Body for c')).toBeTruthy();
    rerender(<DiagramFlow graph={withBody} onChange={vi.fn()} readOnly />);
    expect(screen.getByText('Body for a')).toBeTruthy();
  });
  it('defaults to bulb terminals and supports diagram and per-connection arrow styles', () => {
    const mixed: DiagramFlowGraph = { ...graph, connections: graph.connections.map(edge => edge.id === 'bc' ? { ...edge, connectorStyle: 'arrow' } : edge) };
    const { container, rerender } = render(<DiagramFlow graph={mixed} onChange={vi.fn()} />);
    expect(container.querySelectorAll('[data-diagram-terminal]')).toHaveLength(2);
    const rings = [...container.querySelectorAll<HTMLElement>('[data-diagram-terminal]')];
    const dots = [...container.querySelectorAll<SVGCircleElement>('[data-diagram-terminal-dot]')];
    expect(dots).toHaveLength(2);
    const nodeA = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
    const nodeB = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    expect(nodeA.style.maskImage).toMatch(/terminal-mask/);
    expect(nodeB.style.maskImage).toMatch(/terminal-mask/);
    const masks = container.querySelectorAll('mask');
    expect(masks[0].querySelectorAll('rect[fill="black"]')).toHaveLength(1);
    expect(masks[1].querySelectorAll('rect[fill="black"]')).toHaveLength(1);
    for (let i = 0; i < 2; i++) {
      expect(Number(dots[i].getAttribute('cx'))).toBe(parseFloat(rings[i].style.left) + 7);
      expect(Number(dots[i].getAttribute('cy'))).toBe(parseFloat(rings[i].style.top) + 7);
    }
    const ab = screen.getByRole('button', { name: 'success connection from A to B' }).parentElement!;
    const bc = screen.getByRole('button', { name: /success connection from B to C/ }).parentElement!;
    expect(ab.querySelector('path[marker-end]')).toBeNull();
    expect(bc.querySelector('path[marker-end]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    expect(container.querySelectorAll('[data-diagram-endpoint]')).toHaveLength(2);
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} connectorStyle="arrow" />);
    expect(container.querySelectorAll('[data-diagram-terminal]')).toHaveLength(0);
    expect(container.querySelectorAll('path[marker-end]')).toHaveLength(2);
  });
  it('shares node hover with its terminal and contrasts a matching dot', () => {
    const tinted: DiagramFlowGraph = { ...graph, nodes: graph.nodes.map(node => node.id === 'a' ? { ...node, tone: 'emerald' } : node) };
    const { container } = render(<DiagramFlow graph={tinted} onChange={vi.fn()} />);
    const node = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
    const terminal = container.querySelector<HTMLElement>('[data-diagram-terminal="source"]')!;
    const dot = container.querySelector<SVGCircleElement>('[data-diagram-terminal-dot="source"]')!;
    expect(terminal).not.toHaveAttribute('data-hovered');
    fireEvent.pointerEnter(node);
    expect(terminal).toHaveAttribute('data-hovered', 'true');
    expect(terminal).toHaveAttribute('data-tinted', 'true');
    expect(dot).toHaveAttribute('data-contrast', 'true');
    expect(dot).toHaveAttribute('data-outcome', 'success');
    fireEvent.pointerLeave(node);
    expect(terminal).not.toHaveAttribute('data-hovered');
    expect(dot).not.toHaveAttribute('data-contrast');
  });
  it('paints neutral hover over each terminal and clears the full node rim', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const node = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    const terminal = container.querySelector<HTMLElement>('[data-diagram-terminal="target"]')!;
    const overlay = terminal.querySelector<HTMLElement>('[data-terminal-hover-overlay]')!;
    const mask = container.querySelectorAll('mask')[1];
    for (const notch of mask.querySelectorAll('rect[fill="black"]')) {
      expect(Math.min(Number(notch.getAttribute('width')), Number(notch.getAttribute('height')))).toBe(3);
    }
    expect(overlay).toBeTruthy();
    expect(terminal.style.zIndex).toBe('0');
    expect(terminal.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(terminal).not.toHaveAttribute('data-hovered');
    fireEvent.pointerEnter(node);
    expect(terminal).toHaveAttribute('data-hovered', 'true');
    fireEvent.click(node);
    expect(node).toHaveAttribute('aria-pressed', 'true');
    expect(mask.querySelectorAll('rect[fill="black"]')).toHaveLength(2);
    expect(terminal).not.toHaveAttribute('data-tinted');
    expect(container.querySelector('style')!.textContent).toContain('data-terminal-hover-overlay');
  });
  it('keeps every bulb opening clear when several connectors share a side', () => {
    const multi: DiagramFlowGraph = {
      nodes: [{ id: 'source', title: 'Source', position: { x: 0, y: 200 }, height: 220 }, ...[0, 1, 2].map(i => ({ id: `target-${i}`, title: `Target ${i}`, position: { x: 400, y: i * 200 } }))],
      connections: [0, 1, 2].map(i => ({ id: `edge-${i}`, sourceId: 'source', targetId: `target-${i}`, outcome: 'success' as const, fromSide: 'right' as const })),
    };
    const { container } = render(<DiagramFlow graph={multi} onChange={vi.fn()} />);
    const node = container.querySelector<HTMLElement>('[data-diagram-node="source"]')!;
    const notches = container.querySelectorAll('mask')[0].querySelectorAll('rect[fill="black"]');
    expect(notches).toHaveLength(3);
    for (const notch of notches) { expect(notch).toHaveAttribute('width', '3'); expect(notch).toHaveAttribute('height', '10'); }
    fireEvent.pointerEnter(node);
    fireEvent.click(node);
    const terminals = container.querySelectorAll('[data-diagram-terminal-node="source"]');
    expect(terminals).toHaveLength(3);
    for (const terminal of terminals) { expect(terminal).toHaveAttribute('data-hovered', 'true'); expect(terminal).toHaveAttribute('data-active', 'true'); }
  });
  it('draws bulb rims as arcs using the node outline color and width', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const node = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    node.style.outlineStyle = 'solid'; node.style.outlineWidth = '2px'; node.style.outlineColor = 'rgb(12, 34, 56)';
    fireEvent.pointerEnter(node);
    const rims = container.querySelectorAll<SVGPathElement>('[data-diagram-terminal-rim-node="b"]');
    expect(rims).toHaveLength(2);
    for (const rim of rims) {
      expect(rim.getAttribute('d')).toMatch(/^M .* L .* A 6 5 .* L /);
      expect(rim.style.stroke).toBe('rgb(12, 34, 56)');
      expect(rim.style.strokeWidth).toBe('2');
    }
  });
  it('routes a straight connection between top-aligned nodes with different heights', () => {
    const uneven: DiagramFlowGraph = { nodes: [{ id: 'a', title: 'A', position: { x: 0, y: 0 }, height: 80 }, { id: 'b', title: 'B', position: { x: 260, y: 0 }, height: 100 }], connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }] };
    render(<DiagramFlow graph={uneven} onChange={vi.fn()} />);
    const path = screen.getByRole('button', { name: 'success connection from A to B' }).getAttribute('d')!;
    expect(path).not.toMatch(/[QA]/);
    const coords = [...path.matchAll(/[ML] ([\d.]+) ([\d.]+)/g)].map(match => Number(match[2]));
    expect(coords.length).toBeGreaterThanOrEqual(2);
    expect(new Set(coords).size).toBe(1);
  });
  it('aligns vertical and horizontal facing ports while respecting occupied ports', () => {
    const a = { x: 0, y: 0, width: 180, height: 80 }, b = { x: 260, y: 0, width: 180, height: 100 };
    const first = alignedDiagramPorts(a, 'right', [], b, 'left', [])!;
    expect(first[0].y).toBe(first[1].y);
    const second = alignedDiagramPorts(a, 'right', [first[0]], b, 'left', [first[1]])!;
    expect(second[0].y).toBe(second[1].y);
    expect(Math.abs(second[0].y - first[0].y)).toBeGreaterThanOrEqual(18);
    const bottom = { x: 20, y: 150, width: 140, height: 80 };
    const vertical = alignedDiagramPorts(a, 'bottom', [], bottom, 'top', [])!;
    expect(vertical[0].x).toBe(vertical[1].x);
    expect(alignedDiagramPorts(a, 'left', [], b, 'right', [])).toBeNull();
  });
  it('aligns the shared grid with snapping and scales it with the canvas', () => {
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} gridSize={30} grid={{ pattern: 'dots', lineColor: 'red', dotSize: 2, opacity: .4, fade: 'radial' }} />);
    const grid = container.querySelector<HTMLElement>('[data-diagram-grid]')!;
    const lattice = grid.firstElementChild as HTMLElement;
    const node = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
    expect(lattice.style.backgroundSize).toBe('30px 30px');
    expect(lattice.style.backgroundImage).toContain('red 2px');
    expect(lattice.style.opacity).toBe('0.4');
    expect((parseFloat(node.style.left) - parseFloat(grid.style.left)) % 30).toBe(0);
    expect((parseFloat(node.style.top) - parseFloat(grid.style.top)) % 30).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(grid.parentElement).toHaveStyle({ transform: 'scale(1.25)' });
    expect(lattice.style.backgroundSize).toBe('30px 30px');
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} grid={false} />);
    expect(container.querySelector('[data-diagram-grid]')).toBeNull();
  });
  it('fills the viewport with the scaled grid when zoomed out', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1600);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
    try {
      const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
      for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
      const canvas = container.querySelector<HTMLElement>('[data-diagram-grid]')!.parentElement!;
      const zoom = Number(canvas.style.transform.match(/scale\(([^)]+)\)/)![1]);
      expect(parseFloat(canvas.style.width) * zoom).toBeGreaterThanOrEqual(1600);
      expect(parseFloat(canvas.style.height) * zoom).toBeGreaterThanOrEqual(800);
      expect(canvas.querySelector('[aria-label="Clear diagram selection"]')).toBeTruthy();
    } finally { width.mockRestore(); height.mockRestore(); }
  });
  it('applies icon sizing and inherited color to custom toolbar glyphs', () => {
    render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    for (const name of ['Fit diagram', 'Zoom out', 'Align to grid']) {
      const svg = screen.getByRole('button', { name }).querySelector('svg')!;
      expect(svg.getAttribute('class')).toContain('flex-shrink-0');
      expect(svg).toHaveAttribute('stroke', 'currentColor');
    }
  });
  it('tints the lattice with the diagram tone and keeps gray when untinted', () => {
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const lattice = () => (container.querySelector<HTMLElement>('[data-diagram-grid]')!.firstElementChild as HTMLElement).style.backgroundImage;
    // The untinted default is the neutral gray the lattice has always worn.
    // jsdom serializes the gray as rgb().
    expect(lattice()).toContain('rgb(163, 163, 163');
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} tone="amber" />);
    expect(lattice()).toContain('--color-amber-500');
    // An explicit gridTone pins the color over the diagram tone.
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} tone="amber" gridTone="violet" />);
    expect(lattice()).toContain('--color-violet-500');
  });
  it('animates the lattice dots with grid.shimmer', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} grid={{ shimmer: true }} />);
    expect(container.querySelector('[data-diagram-grid] .cj-grid-background-shimmer')).not.toBeNull();
  });
  it('pans from empty space without changing selection and clears selection on a click', () => {
    const { container } = render(<Editor />);
    const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
    const background = screen.getByRole('button', { name: 'Clear diagram selection' });
    background.setPointerCapture = vi.fn(); background.hasPointerCapture = () => true; background.releasePointerCapture = vi.fn();
    view.scrollLeft = 120; view.scrollTop = 90;
    fireEvent.click(screen.getByRole('button', { name: 'A pending' }));
    fireEvent.pointerDown(background, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(background, { pointerId: 1, clientX: 102, clientY: 102 });
    expect(background).toHaveStyle({ cursor: 'default' });
    fireEvent.pointerMove(background, { pointerId: 1, clientX: 70, clientY: 80 });
    expect(background).toHaveStyle({ cursor: 'grabbing' });
    expect(view.scrollLeft).toBe(150); expect(view.scrollTop).toBe(110);
    fireEvent.pointerUp(background, { pointerId: 1, clientX: 70, clientY: 80 });
    fireEvent.click(background);
    expect(screen.getByRole('button', { name: 'Delete' })).not.toBeDisabled();
    fireEvent.click(background);
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });
  it('zooms around the pointer only on Ctrl-wheel, including in read-only mode', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} readOnly />);
    const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
    view.getBoundingClientRect = () => ({ left: 10, top: 20, right: 410, bottom: 320, width: 400, height: 300, x: 10, y: 20, toJSON: () => ({}) });
    view.scrollLeft = 100; view.scrollTop = 80;
    expect(view).toHaveClass('!overflow-hidden');
    expect(fireEvent.wheel(view, { deltaY: -100, clientX: 110, clientY: 70 })).toBe(true);
    expect(view.scrollLeft).toBe(100); expect(view.scrollTop).toBe(80);
    expect(screen.getByLabelText('Zoom')).toHaveTextContent('100%');
    expect(fireEvent.wheel(view, { deltaY: -100, clientX: 110, clientY: 70, ctrlKey: true })).toBe(false);
    expect(screen.getByLabelText('Zoom')).toHaveTextContent('200%');
    expect(view.scrollLeft).toBe(300); expect(view.scrollTop).toBe(210);
  });
  it('keeps keyboard panning on the focused viewport', () => {
    const { container } = render(<DiagramFlowComponent graph={graph} onChange={vi.fn()} />);
    const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
    view.scrollTop = 80; view.scrollLeft = 100;
    fireEvent.keyDown(view, { key: 'ArrowDown' });
    fireEvent.keyDown(view, { key: 'ArrowRight' });
    expect(view.scrollTop).toBe(120);
    expect(view.scrollLeft).toBe(140);
    fireEvent.keyDown(view, { key: 'Home' });
    expect(view.scrollTop).toBe(0);
  });
  it('leaves wheel zoom inactive while disabled', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} disabled />);
    const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
    expect(fireEvent.wheel(view, { deltaY: -100, ctrlKey: true })).toBe(true);
    expect(screen.getByLabelText('Zoom')).toHaveTextContent('100%');
  });
  it('adds a hop only to the horizontal path at a crossing', () => {
    const paths = routeCrossings([
      { id: 'horizontal', style: 'orthogonal', points: [{ x: 0, y: 50 }, { x: 100, y: 50 }] },
      { id: 'vertical', style: 'orthogonal', points: [{ x: 50, y: 0 }, { x: 50, y: 100 }] },
    ]);
    expect(paths.get('horizontal')).toMatch(/A/);
    expect(paths.has('vertical')).toBe(false);
  });
  it('forwards surface options to a Panel and locks controls when disabled', () => {
    const onNodeClick = vi.fn();
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} onNodeClick={onNodeClick} variant="tonal" tone="blue" padding="md" disabled />);
    const surface = container.querySelector('[data-diagram-flow]')!;
    expect(surface).toHaveAttribute('data-variant', 'tonal');
    expect(surface).toHaveAttribute('data-tone', 'blue');
    expect(surface).toHaveAttribute('data-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Fit diagram' })).toBeDisabled();
    fireEvent.click(container.querySelector('[data-diagram-node="a"]')!);
    expect(onNodeClick).not.toHaveBeenCalled();
  });
  it('localizes controls and accessible labels', () => {
    render(<I18nProvider locale="es" locales={{}}><DiagramFlow graph={graph} onChange={vi.fn()} /></I18nProvider>);
    expect(screen.getByRole('button', { name: 'Añadir paso' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'A pendiente' })).toBeTruthy();
    expect(screen.getByLabelText('Diagrama de flujo')).toBeTruthy();
  });
  it('places wrapped captions clear of cards and other labels', () => {
    const cards = [{ x: 0, y: 0, width: 100, height: 80 }, { x: 400, y: 0, width: 100, height: 80 }];
    const captions = placeDiagramCaptions([
      { id: 'one', text: 'A long condition that needs multiple lines to remain readable', points: [{ x: 100, y: 40 }, { x: 400, y: 40 }] },
      { id: 'two', text: 'Retry', points: [{ x: 100, y: 60 }, { x: 400, y: 60 }] },
    ], cards);
    const first = captions.get('one')!, second = captions.get('two')!;
    const intersects = (a: typeof first, b: { x: number; y: number; width: number; height: number }) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    expect(first.lines.length).toBeGreaterThan(1);
    expect(cards.some(card => intersects(first, card) || intersects(second, card))).toBe(false);
    expect(intersects(first, second)).toBe(false);
  });
  it('keeps long captions attached to the path and truncates after two lines', () => {
    const nodes = [{ x: 0, y: 0, width: 120, height: 100 }, { x: 180, y: 0, width: 120, height: 100 }];
    const text = 'Retry this lengthy workflow condition several times and escalate the entire operation to another team';
    const caption = placeDiagramCaptions([{ id: 'retry', text, points: [{ x: 120, y: 50 }, { x: 180, y: 50 }] }], nodes, 150).get('retry')!;
    expect(caption.width).toBeLessThanOrEqual(150);
    expect(caption.lines).toHaveLength(2);
    expect(caption.lines[1]).toMatch(/…$/);
    expect(caption.anchor).toEqual({ x: 150, y: 50 });
    expect(caption.attachment.x).toBe(caption.anchor.x);
    expect(caption.attachment.y === caption.y || caption.attachment.y === caption.y + caption.height).toBe(true);
    expect(nodes.some(node => caption.x < node.x + node.width && caption.x + caption.width > node.x && caption.y < node.y + node.height && caption.y + caption.height > node.y)).toBe(false);
  });
  it('uses another point on the same path rather than crossing a nearby connector', () => {
    const captions = placeDiagramCaptions([
      { id: 'first', text: 'done', points: [{ x: 100, y: 100 }, { x: 300, y: 100 }] },
      { id: 'crossing', text: '', points: [{ x: 200, y: 30 }, { x: 200, y: 170 }] },
    ], []);
    const label = captions.get('first')!;
    expect(label).toBeDefined();
    expect(label.anchor.y).toBe(100);
    expect(label.anchor.x).not.toBe(200);
    expect(Math.abs(label.attachment.y - label.anchor.y)).toBeLessThanOrEqual(8);
  });
  it('keeps labels clear of their own loop and other connector paths', () => {
    const edges = [
      { id: 'loop', text: 'Retry the operation', points: [{ x: 100, y: 100 }, { x: 360, y: 100 }, { x: 360, y: 150 }, { x: 100, y: 150 }] },
      { id: 'success', text: 'Continue', points: [{ x: 180, y: 20 }, { x: 180, y: 240 }] },
    ];
    const captions = placeDiagramCaptions(edges, []);
    for (const edge of edges) {
      const caption = captions.get(edge.id)!;
      expect(caption).toBeDefined();
      const clearance = { x: caption.x - 7, y: caption.y - 7, width: caption.width + 14, height: caption.height + 14 };
      expect(edges.some(other => segmentsCrossBoxes(other.points, [clearance]))).toBe(false);
    }
  });
  it('keeps a caption when other connections surround its route', () => {
    const nodes = [{ x: 0, y: 0, width: 100, height: 200 }, { x: 200, y: 0, width: 100, height: 200 }];
    const labels = placeDiagramCaptions([
      { id: 'loop', text: 'A long retry condition that needs enough space', points: [{ x: 100, y: 100 }, { x: 200, y: 100 }] },
      { id: 'above', text: '', points: [{ x: 100, y: 80 }, { x: 200, y: 80 }] },
      { id: 'below', text: '', points: [{ x: 100, y: 120 }, { x: 200, y: 120 }] },
    ], nodes, 150);
    const label = labels.get('loop');
    expect(label).toBeDefined();
    expect(label!.anchor.y).toBe(100);
    expect(label!.y + label!.height <= 0 || label!.y >= 200).toBe(true);
  });
  it('extends the available caption space beyond unusually tall nodes', () => {
    const nodes = [{ x: 0, y: 0, width: 120, height: 3000 }, { x: 180, y: 0, width: 120, height: 3000 }];
    const label = placeDiagramCaptions([{ id: 'edge', text: 'A long caption requiring space on this connection', points: [{ x: 120, y: 1500 }, { x: 180, y: 1500 }] }], nodes, 150).get('edge')!;
    expect(label).toBeDefined();
    expect(label.y).toBeGreaterThan(3000);
    expect(label.anchor.y).toBe(1500);
  });
  it('renders a leader and keeps the full caption accessible when truncated', () => {
    const long = 'A very long connection label that must be truncated after two lines while retaining the full content for assistive technology';
    const narrow: DiagramFlowGraph = { nodes: [{ id: 'a', title: 'A', position: { x: 0, y: 0 }, width: 180, height: 100 }, { id: 'b', title: 'B', position: { x: 240, y: 0 }, width: 180, height: 100 }], connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success', label: long }] };
    const { container } = render(<DiagramFlow graph={narrow} onChange={vi.fn()} />);
    const caption = container.querySelector('[data-diagram-caption="ab"]')!;
    expect(caption).toBeTruthy();
    expect(caption.querySelectorAll('tspan')).toHaveLength(2);
    expect(caption.querySelector('title')).toHaveTextContent(long);
    expect(caption.querySelector('tspan:last-child')).toHaveTextContent('…');
    expect(screen.getByRole('button', { name: new RegExp(long) })).toBeInTheDocument();
  });
  it('pins its accessible controls outside the scrolling canvas', () => {
    const { container } = render(<Editor />);
    const controls = container.querySelector('[data-diagram-controls]')!;
    expect(controls.className).toContain('bottom-3');
    expect(controls.className).toContain('right-3');
    expect(controls.closest('.overflow-auto')).toBeNull();
    expect(controls.className).not.toContain('flex-col');
    expect(controls).toHaveAttribute('data-mode', 'edit');
    expect(container.querySelector('[data-slot="scrollarea-viewport"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reset view' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByLabelText('Zoom')).toHaveTextContent('125%');
  });
  it('uses a compact read-only control panel', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} readOnly />);
    expect(container.querySelector('[data-diagram-controls]')).toHaveAttribute('data-mode', 'read-only');
    expect(screen.queryByRole('button', { name: 'Add step' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Fit diagram' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reset view' })).toBeTruthy();
  });
  it('creates a branch atomically without changing existing connections', () => {
    const next = applyDiagramFlowOperation(graph, { type: 'create', node: { id: 'e', title: 'E', position: { x: 260, y: 120 } }, connection: { id: 'be', sourceId: 'b', targetId: 'e', outcome: 'success' } })!;
    expect(next.connections.map(e => e.id)).toEqual(['ab', 'bc', 'be']);
    expect(graph.nodes).toHaveLength(3);
  });
  it('accepts failure loops and cross-parent links while rejecting parent cycles', () => {
    const nested: DiagramFlowGraph = { nodes: [...graph.nodes, { id: 'c1', title: 'C1', parentId: 'c', position: { x: 520, y: 140 } }, { id: 'c2', title: 'C2', parentId: 'c', position: { x: 520, y: 280 } }], connections: [...graph.connections, { id: 'forward', sourceId: 'c1', targetId: 'c2', outcome: 'success' }, { id: 'retry', sourceId: 'c2', targetId: 'c1', outcome: 'failure' }, { id: 'exit', sourceId: 'c2', targetId: 'a', outcome: 'success' }] };
    expect(validateDiagramFlow(nested)).toEqual([]);
    expect(applyDiagramFlowOperation(nested, { type: 'update-node', node: { ...nested.nodes[2], parentId: 'c1' } })).toBeNull();
  });
  it('rejects dangling edges and duplicate IDs', () => {
    expect(applyDiagramFlowOperation(graph, { type: 'connect', connection: { id: 'bad', sourceId: 'a', targetId: 'missing', outcome: 'failure' } })).toBeNull();
    expect(applyDiagramFlowOperation(graph, { type: 'connect', connection: { id: 'ab', sourceId: 'a', targetId: 'c', outcome: 'success' } })).toBeNull();
  });
  it('drops a toolbar-added node at the center of the current view without moving the camera', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
    try {
      function EmptyEditor() { const [value, setValue] = useState<DiagramFlowGraph>({ nodes: [], connections: [] }); return <><DiagramFlow graph={value} onChange={setValue} /><output data-testid="empty-graph">{JSON.stringify(value)}</output></>; }
      const { container } = render(<EmptyEditor />);
      const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
      view.scrollLeft = 110; view.scrollTop = 28;
      fireEvent.click(screen.getByRole('button', { name: 'Add step' }));
      const added = (JSON.parse(screen.getByTestId('empty-graph').textContent!) as DiagramFlowGraph).nodes[0];
      // Edit mode reserves the drag-create runway on the left, so the centering
      // clamp floors the new node at its edge: graph x 240 renders at canvas 300.
      expect(added.position).toEqual({ x: 240, y: 80 });
      const node = container.querySelector<HTMLElement>(`[data-diagram-node="${added.id}"]`)!;
      // Clamped to the runway edge but inside the scrolled viewport, and the camera never moved.
      expect(parseFloat(node.style.left) + parseFloat(node.style.width) / 2).toBeCloseTo(110 + 200 + 80);
      expect(parseFloat(node.style.top) + parseFloat(node.style.height) / 2).toBeCloseTo(28 + 150);
      expect(view.scrollLeft).toBe(110);
      expect(view.scrollTop).toBe(28);
    } finally { width.mockRestore(); height.mockRestore(); }
  });
  it('adds one branch, connects it to the join, and supports undo and redo', () => {
    render(<Editor />);
    fireEvent.click(screen.getByRole('button', { name: 'B pending' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add branch' }));
    expect(current().nodes).toHaveLength(4);
    expect(current().connections.map(e => e.id)).toContain('bc');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    fireEvent.click(screen.getByRole('button', { name: /C pending/ }));
    expect(current().connections).toHaveLength(4);
    expect(current().connections[3].targetId).toBe('c');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(current().connections).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(current().connections).toHaveLength(4);
  });
  it('cancels connection mode without changing the graph', () => {
    const { container } = render(<Editor />);
    fireEvent.click(screen.getByRole('button', { name: 'B pending' }));
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    fireEvent.keyDown(container.querySelector('[data-diagram-flow]')!, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: /C pending/ }));
    expect(current().connections).toHaveLength(2);
  });
  it('clears node and connection selection when the canvas is clicked', () => {
    render(<Editor />);
    fireEvent.click(screen.getByRole('button', { name: 'B pending' }));
    expect(screen.getByRole('button', { name: 'B pending' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Clear diagram selection' }));
    expect(screen.getByRole('button', { name: 'B pending' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    expect(screen.getByRole('button', { name: 'Delete' })).not.toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Clear diagram selection' }));
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });
  it('uses shared Panel options and per-node overrides', () => {
    const styled: DiagramFlowGraph = { ...graph, nodes: graph.nodes.map(n => n.id === 'b' ? { ...n, panelProps: { variant: 'glass' as const, tone: 'rose' as const, padding: 'lg' as const } } : n) };
    render(<DiagramFlow graph={styled} onChange={vi.fn()} nodePanelProps={{ variant: 'tonal', tone: 'blue', padding: 'md' }} />);
    expect(screen.getByRole('button', { name: 'A pending' })).toHaveAttribute('data-variant', 'tonal');
    expect(screen.getByRole('button', { name: 'A pending' })).toHaveAttribute('data-tone', 'blue');
    expect(screen.getByRole('button', { name: 'B pending' })).toHaveAttribute('data-variant', 'glass');
    expect(screen.getByRole('button', { name: 'B pending' })).toHaveAttribute('data-tone', 'rose');
  });
  it('shows imgIcon, then emoji, then icon in the one size-constrained glyph slot', () => {
    const iconGraph: DiagramFlowGraph = {
      nodes: [
        { id: 'all', title: 'All', position: { x: 0, y: 0 }, imgIcon: 'data:image/svg+xml;base64,AAAA', emoji: '🚀', icon: 'CheckCircle' },
        { id: 'emoji', title: 'Emoji', position: { x: 300, y: 0 }, emoji: '🧠', icon: 'CheckCircle' },
        { id: 'icon', title: 'Icon', position: { x: 600, y: 0 }, icon: 'CheckCircle' },
      ],
      connections: [],
    };
    const { container } = render(<DiagramFlow graph={iconGraph} onChange={vi.fn()} />);
    const all = container.querySelector<HTMLElement>('[data-diagram-node="all"]')!;
    const img = all.querySelector('img');
    expect(img?.getAttribute('src')).toBe('data:image/svg+xml;base64,AAAA');
    expect(img?.style.width).toBe('20px'); expect(img?.style.height).toBe('20px');
    expect(all.querySelectorAll('[data-diagram-node-icon]').length).toBe(1);
    expect(all.querySelector('svg')).toBeNull();
    const emoji = container.querySelector<HTMLElement>('[data-diagram-node="emoji"]')!;
    const glyph = emoji.querySelector<HTMLElement>('[data-diagram-node-icon]');
    expect(glyph?.textContent).toBe('🧠');
    expect(glyph?.style.width).toBe('20px'); expect(glyph?.style.height).toBe('20px'); expect(glyph?.style.fontSize).toBe('20px');
    expect(emoji.querySelector('img')).toBeNull(); expect(emoji.querySelector('svg')).toBeNull();
    const icon = container.querySelector<HTMLElement>('[data-diagram-node="icon"]')!;
    expect(icon.querySelector('[data-diagram-node-icon]')).toBeNull();
    expect(icon.querySelector('img')).toBeNull();
    expect(icon.querySelector('svg')).toBeTruthy();
  });
  it('resizes a node with the pointer and restores its dimensions on undo', () => {
    render(<Editor />);
    const before = screen.getByRole('button', { name: 'success connection from A to B' }).getAttribute('d');
    fireEvent.click(screen.getByRole('button', { name: 'A pending' }));
    const handle = screen.getByRole('button', { name: 'Resize A' });
    handle.setPointerCapture = vi.fn(); handle.hasPointerCapture = vi.fn(() => true); handle.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(handle, { button: 0, pointerId: 4, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(handle, { pointerId: 4, clientX: 20, clientY: 40 });
    fireEvent.pointerUp(handle, { pointerId: 4, clientX: 20, clientY: 40 });
    expect(current().nodes[0]).toMatchObject({ width: 200, height: 120 });
    expect(screen.getByRole('button', { name: 'A pending' }).style.width).toBe('200px');
    expect(screen.getByRole('button', { name: 'success connection from A to B' }).getAttribute('d')).not.toBe(before);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(current().nodes[0].width).toBeUndefined();
    expect(screen.getByRole('button', { name: 'A pending' }).style.width).toBe('180px');
  });
  it('rejects a resize that overlaps another node', () => {
    render(<Editor />);
    fireEvent.click(screen.getByRole('button', { name: 'A pending' }));
    const handle = screen.getByRole('button', { name: 'Resize A' });
    handle.setPointerCapture = vi.fn(); handle.hasPointerCapture = vi.fn(() => true); handle.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(handle, { button: 0, pointerId: 4, clientX: 0, clientY: 0 });
    fireEvent.pointerUp(handle, { pointerId: 4, clientX: 100, clientY: 0 });
    expect(current().nodes[0].width).toBeUndefined();
    expect(screen.getByText('That size overlaps another step.')).toBeTruthy();
  });
  it('shows ConnectionFlow item progress and uses the individual node tone', () => {
    const rich: DiagramFlowGraph = { ...graph, nodes: [{ ...graph.nodes[0], tone: 'violet', progress: .4, items: [{ id: 'build', title: 'Build image', progress: .5, progressType: 'bar' }] }, ...graph.nodes.slice(1)] };
    render(<DiagramFlow graph={rich} onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'A pending' })).toHaveAttribute('data-tone', 'violet');
    expect(screen.getByText('Build image')).toBeTruthy();
    expect(screen.getAllByRole('progressbar')).toHaveLength(2);
  });
  it('renders a node DotStepper with application-owned progress and automatic space', () => {
    const initial: DiagramFlowGraph = { ...graph, nodes: [{ ...graph.nodes[0], dotStepper: { currentIndex: 1, tone: 'violet', steps: [{ id: 'first', title: 'Prepare' }, { id: 'second', title: 'Build' }, { id: 'third', title: 'Deploy' }] } }, ...graph.nodes.slice(1)] };
    const { container, rerender } = render(<DiagramFlow graph={initial} onChange={vi.fn()} />);
    const stepper = screen.getByRole('group', { name: 'A steps' });
    expect(stepper).toHaveStyle({ width: '100%' });
    expect(stepper.querySelector('.justify-between')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Build, step 2 of 3, active' })).toBeTruthy();
    expect(container.querySelector('[data-diagram-stepper="a"] [data-dot-status="active"]')).toHaveClass('bg-violet-500');
    expect(Number.parseFloat(screen.getByRole('button', { name: 'A pending' }).style.height)).toBeGreaterThan(76);
    const compact = { ...initial, nodes: initial.nodes.map(node => node.id === 'a' && node.dotStepper ? { ...node, dotStepper: { ...node.dotStepper, fullWidth: false } } : node) };
    rerender(<DiagramFlow graph={compact} onChange={vi.fn()} />);
    expect(screen.getByRole('group', { name: 'A steps' })).toHaveStyle({ width: 'max-content' });
  });
  it('allows interactive step selection without selecting or dragging the node', () => {
    const onStepSelect = vi.fn(), onNodeClick = vi.fn();
    const interactive: DiagramFlowGraph = { ...graph, nodes: [{ ...graph.nodes[0], dotStepper: { steps: [{ id: 'first', title: 'Prepare' }], onStepSelect } }, ...graph.nodes.slice(1)] };
    render(<DiagramFlow graph={interactive} onChange={vi.fn()} onNodeClick={onNodeClick} />);
    const node = screen.getByRole('group', { name: 'A pending' });
    node.setPointerCapture = vi.fn();
    const step = screen.getByRole('button', { name: 'Prepare, step 1 of 1, active' });
    fireEvent.pointerDown(step, { button: 0, pointerId: 1 });
    fireEvent.click(step);
    expect(onStepSelect).toHaveBeenCalledOnce();
    expect(onNodeClick).not.toHaveBeenCalled();
    expect(node.setPointerCapture).not.toHaveBeenCalled();
  });
  it('animates only the paths explicitly marked active by the application', () => {
    const active: DiagramFlowGraph = { ...graph, connections: [{ ...graph.connections[0], animated: true }, graph.connections[1]] };
    const { container, rerender } = render(<DiagramFlow graph={active} onChange={vi.fn()} />);
    expect(container.querySelector('[data-diagram-flow-dot="ab"] animateMotion')).toBeTruthy();
    expect(container.querySelector('[data-diagram-flow-dot="bc"]')).toBeNull();
    rerender(<DiagramFlow graph={active} onChange={vi.fn()} animated={false} />);
    expect(container.querySelector('[data-diagram-flow-dot]')).toBeNull();
  });
});

describe('DiagramFlow connection interactions', () => {
  it('creates one connected node from an empty-space drop when enabled and supports undo', () => {
    const onConnect = vi.fn(), onNodeCreate = vi.fn();
    function App() { const [value, setValue] = useState(graph); return <><DiagramFlowComponent graph={value} onChange={setValue} onConnect={onConnect} onNodeCreate={onNodeCreate} readOnly={false} /><output data-testid="graph">{JSON.stringify(value)}</output></>; }
    const { container } = render(<App />);
    const port = screen.getByRole('button', { name: 'Connect from A, bottom' });
    port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(port, { button: 0, pointerId: 9, clientX: 230, clientY: 216 });
    fireEvent.pointerMove(port, { pointerId: 9, clientX: 300, clientY: 400 });
    expect(container.querySelector('[data-diagram-create-preview]')).toBeTruthy();
    fireEvent.pointerUp(port, { pointerId: 9, clientX: 300, clientY: 400 });
    expect(current().nodes).toHaveLength(4);
    expect(current().connections).toHaveLength(3);
    expect(onNodeCreate).toHaveBeenCalledOnce();
    expect(onConnect).toHaveBeenCalledOnce();
    expect(onNodeCreate.mock.calls[0][1]).toMatchObject({ sourceId: 'a', targetId: current().nodes[3].id, outcome: 'unknown' });
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(current().nodes).toHaveLength(3);
    expect(current().connections).toHaveLength(2);
  });
  it('does not create a node on empty drops by default or when the placement overlaps', () => {
    const onChange = vi.fn(), onNodeCreate = vi.fn();
    const { rerender } = render(<DiagramFlow graph={graph} onChange={onChange} onNodeCreate={onNodeCreate} />);
    const port = screen.getByRole('button', { name: 'Connect from A, bottom' });
    port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(port, { button: 0, pointerId: 9, clientX: 230, clientY: 216 });
    fireEvent.pointerUp(port, { pointerId: 9, clientX: 300, clientY: 400 });
    expect(onChange).not.toHaveBeenCalled();
    rerender(<DiagramFlow graph={graph} onChange={onChange} onNodeCreate={onNodeCreate} autoCreate />);
    fireEvent.pointerDown(port, { button: 0, pointerId: 9, clientX: 230, clientY: 216 });
    fireEvent.pointerUp(port, { pointerId: 9, clientX: 335, clientY: 250 });
    expect(onChange).not.toHaveBeenCalled();
    expect(onNodeCreate).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('not enough space');
  });
  it('connects an existing target without auto-creating a node', () => {
    const onConnect = vi.fn(), onNodeCreate = vi.fn(), onChange = vi.fn();
    render(<DiagramFlow graph={graph} onChange={onChange} onConnect={onConnect} onNodeCreate={onNodeCreate} autoCreate />);
    const port = screen.getByRole('button', { name: 'Connect from A, right' });
    port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(port, { button: 0, pointerId: 4, clientX: 320, clientY: 170 });
    fireEvent.pointerUp(port, { pointerId: 4, clientX: 950, clientY: 170 });
    expect(onConnect).toHaveBeenCalledOnce();
    expect(onConnect.mock.calls[0][0]).toMatchObject({ sourceId: 'a', targetId: 'c' });
    expect(onNodeCreate).not.toHaveBeenCalled();
    expect(onChange.mock.calls[0][0].nodes).toHaveLength(3);
  });
  it('cancels an auto-create drag without committing a node', () => {
    const onChange = vi.fn();
    render(<DiagramFlow graph={graph} onChange={onChange} autoCreate />);
    const port = screen.getByRole('button', { name: 'Connect from A, bottom' });
    port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(port, { button: 0, pointerId: 9, clientX: 230, clientY: 216 });
    fireEvent.pointerMove(port, { pointerId: 9, clientX: 300, clientY: 400 });
    fireEvent.pointerCancel(port, { pointerId: 9 });
    fireEvent.pointerUp(port, { pointerId: 9, clientX: 300, clientY: 400 });
    expect(onChange).not.toHaveBeenCalled();
  });
  it('creates a node dropped left of the graph inside the edit-mode runway', () => {
    const onChange = vi.fn();
    const { container } = render(<DiagramFlow graph={graph} onChange={onChange} autoCreate />);
    // The runway places the leftmost node 300px from the canvas edge, wide
    // enough for a full node plus the 16px separation to its left.
    expect(container.querySelector<HTMLElement>('[data-diagram-node="a"]')!.style.left).toBe('300px');
    const port = screen.getByRole('button', { name: 'Connect from A, left' });
    port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(port, { button: 0, pointerId: 9, clientX: 296, clientY: 178 });
    fireEvent.pointerMove(port, { pointerId: 9, clientX: 120, clientY: 178 });
    expect(container.querySelector('[data-diagram-create-preview]')).toBeTruthy();
    fireEvent.pointerUp(port, { pointerId: 9, clientX: 120, clientY: 178 });
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange.mock.calls[0][0].nodes[3].position).toEqual({ x: -260, y: 0 });
    expect(onChange.mock.calls[0][1]).toMatchObject({ type: 'create' });
    expect(screen.getByRole('status').textContent).not.toContain('not enough space');
  });
  it('centers a drag-created node that lands without room on its right', () => {
    vi.useFakeTimers();
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(640);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    try {
      const single: DiagramFlowGraph = { nodes: [{ id: 'a', title: 'A', position: { x: 300, y: 0 } }], connections: [] };
      function App() { const [value, setValue] = useState(single); return <><DiagramFlow graph={value} onChange={setValue} autoCreate inspector /><output data-testid="drag-graph">{JSON.stringify(value)}</output></>; }
      const { container } = render(<App />);
      const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
      const port = screen.getByRole('button', { name: 'Connect from A, right' });
      port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
      fireEvent.pointerDown(port, { button: 0, pointerId: 9, clientX: 545, clientY: 178 });
      fireEvent.pointerMove(port, { pointerId: 9, clientX: 620, clientY: 420 });
      expect(container.querySelector('[data-diagram-create-preview]')).toBeTruthy();
      fireEvent.pointerUp(port, { pointerId: 9, clientX: 620, clientY: 420 });
      const added = (JSON.parse(screen.getByTestId('drag-graph').textContent!) as DiagramFlowGraph).nodes[1];
      expect(added.position).toEqual({ x: 480, y: 240 });
      // The camera waits for the inspector animation, then centers the node.
      expect(view.scrollLeft).toBe(0);
      act(() => vi.advanceTimersByTime(300));
      const node = container.querySelector<HTMLElement>(`[data-diagram-node="${added.id}"]`)!;
      expect(view.scrollLeft).toBeCloseTo(parseFloat(node.style.left) + parseFloat(node.style.width) / 2 - 320);
      expect(view.scrollTop).toBeCloseTo(parseFloat(node.style.top) + parseFloat(node.style.height) / 2 - 300);
      expect(view.scrollLeft).toBeGreaterThan(0);
    } finally { width.mockRestore(); height.mockRestore(); vi.useRealTimers(); }
  });
  it('leaves a drag-created node in place when the drop already has room on its right', () => {
    vi.useFakeTimers();
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(760);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    try {
      const single: DiagramFlowGraph = { nodes: [{ id: 'a', title: 'A', position: { x: 300, y: 0 } }], connections: [] };
      function App() { const [value, setValue] = useState(single); return <><DiagramFlow graph={value} onChange={setValue} autoCreate inspector /><output data-testid="roomy-graph">{JSON.stringify(value)}</output></>; }
      const { container } = render(<App />);
      const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
      const port = screen.getByRole('button', { name: 'Connect from A, right' });
      port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
      fireEvent.pointerDown(port, { button: 0, pointerId: 9, clientX: 545, clientY: 178 });
      fireEvent.pointerMove(port, { pointerId: 9, clientX: 250, clientY: 420 });
      fireEvent.pointerUp(port, { pointerId: 9, clientX: 250, clientY: 420 });
      const added = (JSON.parse(screen.getByTestId('roomy-graph').textContent!) as DiagramFlowGraph).nodes[1];
      expect(added.position).toEqual({ x: 100, y: 240 });
      act(() => vi.advanceTimersByTime(300));
      // Fully visible with a node plus margin to spare on the right: no scroll.
      expect(view.scrollLeft).toBe(0); expect(view.scrollTop).toBe(0);
    } finally { width.mockRestore(); height.mockRestore(); vi.useRealTimers(); }
  });
  it('autoscrolls the canvas while a connector drag is held on a viewport edge', () => {
    const onChange = vi.fn();
    const { container } = render(<DiagramFlow graph={graph} onChange={onChange} autoCreate />);
    const view = container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
    view.getBoundingClientRect = () => ({ left: 0, top: 0, right: 400, bottom: 300, width: 400, height: 300, x: 0, y: 0, toJSON: () => ({}) });
    view.scrollLeft = 200;
    let frames = 0;
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => { if (++frames <= 5) cb(0); return frames; });
    const caf = vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);
    try {
      const port = screen.getByRole('button', { name: 'Connect from A, left' });
      port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
      fireEvent.pointerDown(port, { button: 0, pointerId: 9, clientX: 296, clientY: 150 });
      fireEvent.pointerMove(port, { pointerId: 9, clientX: 10, clientY: 150 });
      // Parked 10px inside the 48px left band: five frames at 13px/frame.
      expect(view.scrollLeft).toBe(200 - 5 * 13);
      // The candidate stayed glued under the stationary pointer, deep in the runway.
      expect(container.querySelector('[data-diagram-create-preview]')!.getAttribute('x')).toBe('-80');
      // Returning to the middle of the view stops the pan.
      fireEvent.pointerMove(port, { pointerId: 9, clientX: 250, clientY: 150 });
      fireEvent.pointerMove(port, { pointerId: 9, clientX: 250, clientY: 150 });
      expect(view.scrollLeft).toBe(135);
      fireEvent.pointerUp(port, { pointerId: 9, clientX: 250, clientY: 150 });
    } finally { raf.mockRestore(); caf.mockRestore(); }
  });
  it('switches hover handles immediately between nodes', () => {
    render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const a = screen.getByRole('button', { name: 'A pending' });
    const b = screen.getByRole('button', { name: 'B pending' });
    const aPort = screen.getByRole('button', { name: 'Connect from A, right' });
    const bPort = screen.getByRole('button', { name: 'Connect from B, left' });
    fireEvent.pointerEnter(a);
    expect(aPort.style.opacity).toBe('1');
    expect(aPort.className).not.toContain('transition-opacity');
    fireEvent.pointerEnter(b);
    expect(aPort.style.opacity).toBe('0');
    expect(bPort.style.opacity).toBe('1');
    fireEvent.pointerLeave(b);
    expect(bPort.style.opacity).toBe('0');
  });
  it('clears terminal hover when the diagram is disabled', () => {
    const { container, rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'A pending' }));
    expect(container.querySelector('[data-diagram-terminal="source"]')).toHaveAttribute('data-hovered', 'true');
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} disabled />);
    expect(container.querySelector('[data-diagram-terminal="source"]')).not.toHaveAttribute('data-hovered');
  });
  it('reveals neutral ports on hover and hides them in read-only mode', () => {
    const { rerender } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const port = screen.getByRole('button', { name: 'Connect from A, right' });
    expect(port.style.opacity).toBe('0');
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'A pending' }));
    expect(port.style.opacity).toBe('1');
    fireEvent.pointerLeave(screen.getByRole('button', { name: 'A pending' }));
    expect(port.style.opacity).toBe('0');
    rerender(<DiagramFlow graph={graph} onChange={vi.fn()} readOnly />);
    expect(screen.queryByRole('button', { name: 'Connect from A, right' })).toBeNull();
  });
  it('uses a separate attachment point when the centre of a side is occupied', () => {
    const box = { x: 0, y: 0, width: 180, height: 76 };
    const first = freeDiagramPort(box, 'left', [])!;
    const second = freeDiagramPort(box, 'left', [first])!;
    expect(Math.abs(first.y - second.y)).toBeGreaterThanOrEqual(18);
  });
  it('creates a connection from a node port and reports clicks and connection requests', () => {
    const onConnect = vi.fn(), onNodeClick = vi.fn();
    function App() { const [value, setValue] = useState(graph); return <DiagramFlow graph={value} onChange={setValue} onConnect={onConnect} onNodeClick={onNodeClick} />; }
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Connect from A, right' }));
    fireEvent.click(screen.getByRole('button', { name: /C pending/ }));
    expect(onNodeClick).toHaveBeenCalledWith(graph.nodes[2]);
    expect(onConnect).toHaveBeenCalledOnce();
    expect(onConnect.mock.calls[0][0]).toMatchObject({ sourceId: 'a', targetId: 'c', outcome: 'unknown' });
    expect(screen.getByRole('button', { name: 'unknown connection from A to C' })).toBeTruthy();
  });
  it('reconnects a selected endpoint while preserving metadata and reports the change', () => {
    const before = { ...graph.connections[0], label: 'continue', condition: { rule: 'ok' }, satisfied: true };
    const input = { ...graph, connections: [before, graph.connections[1]] };
    const onReconnect = vi.fn(), onConnectionClick = vi.fn();
    function App() { const [value, setValue] = useState(input); return <DiagramFlow graph={value} onChange={setValue} onReconnect={onReconnect} onConnectionClick={onConnectionClick} />; }
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B, continue' }));
    expect(onConnectionClick).toHaveBeenCalledWith(before);
    fireEvent.click(screen.getByRole('button', { name: 'Change target of success connection from A to B' }));
    fireEvent.click(screen.getByRole('button', { name: /C pending/ }));
    expect(onReconnect).toHaveBeenCalledOnce();
    expect(onReconnect.mock.calls[0][1]).toEqual({ ...before, targetId: 'c' });
    expect(screen.getByRole('button', { name: 'success connection from A to C, continue' })).toBeTruthy();
  });
  it('creates exactly one connection with a pointer drag between nodes', () => {
    const onConnect = vi.fn();
    function App() { const [value, setValue] = useState(graph); return <DiagramFlow graph={value} onChange={setValue} onConnect={onConnect} />; }
    render(<App />);
    const port = screen.getByRole('button', { name: 'Connect from A, right' });
    port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(port, { button: 0, pointerId: 4, clientX: 320, clientY: 170 });
    fireEvent.pointerMove(port, { pointerId: 4, clientX: 950, clientY: 170 });
    expect(document.querySelectorAll('[data-diagram-drop-side]')).toHaveLength(4);
    const preview = document.querySelector('[data-diagram-connection-preview]')!;
    expect(preview.getAttribute('d')).toContain('Q');
    fireEvent.pointerUp(port, { pointerId: 4, clientX: 950, clientY: 170 });
    expect(onConnect).toHaveBeenCalledOnce();
    expect(onConnect.mock.calls[0][0]).toMatchObject({ sourceId: 'a', targetId: 'c', outcome: 'unknown' });
  });
  it('sets the outcome after selecting an unknown path', () => {
    const initial: DiagramFlowGraph = { ...graph, connections: [{ ...graph.connections[0], outcome: 'unknown' }] };
    function App() { const [value, setValue] = useState(initial); return <DiagramFlow graph={value} onChange={setValue} />; }
    render(<App />);
    const edge = screen.getByRole('button', { name: 'unknown connection from A to B' });
    expect(edge.getAttribute('pointer-events')).toBe('stroke');
    fireEvent.click(edge);
    fireEvent.change(screen.getByRole('combobox', { name: 'Connection outcome' }), { target: { value: 'failure' } });
    expect(screen.getByRole('button', { name: 'failure connection from A to B' })).toBeTruthy();
  });
  it('drags an endpoint to a new source and deletes the selected connection from the keyboard', () => {
    const onReconnect = vi.fn();
    function App() { const [value, setValue] = useState(graph); return <DiagramFlow graph={value} onChange={setValue} onReconnect={onReconnect} />; }
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'success connection from A to B' }));
    const handle = screen.getByRole('button', { name: 'Change source of success connection from A to B' });
    handle.setPointerCapture = vi.fn(); handle.hasPointerCapture = vi.fn(() => true); handle.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(handle, { button: 0, pointerId: 4, clientX: 320, clientY: 178 });
    fireEvent.pointerMove(handle, { pointerId: 4, clientX: 950, clientY: 170 });
    fireEvent.pointerUp(handle, { pointerId: 4, clientX: 950, clientY: 170 });
    expect(onReconnect).toHaveBeenCalledOnce();
    expect(onReconnect.mock.calls[0][1]).toMatchObject({ id: 'ab', sourceId: 'c', targetId: 'b' });
    const edge = screen.getByRole('button', { name: 'success connection from C to B' });
    fireEvent.keyDown(edge, { key: 'Delete' });
    expect(screen.queryByRole('button', { name: 'success connection from C to B' })).toBeNull();
    expect(screen.getByRole('button', { name: 'success connection from B to C' })).toBeTruthy();
  });
  it('cancels an invalid drop without emitting a callback', () => {
    const onConnect = vi.fn();
    render(<DiagramFlow graph={graph} onChange={vi.fn()} onConnect={onConnect} />);
    const port = screen.getByRole('button', { name: 'Connect from A, right' });
    port.setPointerCapture = vi.fn(); port.hasPointerCapture = vi.fn(() => true); port.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(port, { button: 0, pointerId: 4, clientX: 320, clientY: 170 });
    fireEvent.pointerUp(port, { pointerId: 4, clientX: 350, clientY: 350 });
    expect(onConnect).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toContain('canceled');
  });
});

describe('connection reselection', () => {
  it('shows handles first and shares mobile selection between the line and its label', () => {
    const onConnectionClick = vi.fn(), onConnectionReselect = vi.fn(), onConnectionEdit = vi.fn();
    const edge = { ...graph.connections[0], label: 'Ready' };
    const { container } = render(<DiagramFlow graph={{ ...graph, connections: [edge, graph.connections[1]] }}
      format="mobile" inspector onChange={vi.fn()} onConnectionClick={onConnectionClick}
      onConnectionReselect={onConnectionReselect} onConnectionEdit={onConnectionEdit} />);
    const line = screen.getByRole('button', { name: /connection from A to B/ });
    const label = container.querySelector('[data-diagram-caption="ab"] rect')!;
    const dock = container.querySelector('aside');
    fireEvent.click(line);
    expect(container.querySelectorAll('[data-diagram-endpoint]')).toHaveLength(2);
    expect(dock).toHaveAttribute('aria-hidden', 'true');
    expect(onConnectionReselect).not.toHaveBeenCalled();
    fireEvent.click(label);
    expect(onConnectionClick).toHaveBeenCalledTimes(2);
    expect(onConnectionReselect).toHaveBeenCalledExactlyOnceWith(edge);
    expect(onConnectionClick.mock.invocationCallOrder[1]).toBeLessThan(onConnectionReselect.mock.invocationCallOrder[0]);
    expect(dock).not.toHaveAttribute('aria-hidden');
    fireEvent.doubleClick(label);
    expect(onConnectionEdit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /connection from B to C/ }));
    expect(dock).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(label);
    expect(dock).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(screen.getByLabelText('Clear diagram selection'));
    fireEvent.click(line);
    expect(onConnectionReselect).toHaveBeenCalledOnce();
    expect(dock).toHaveAttribute('aria-hidden', 'true');
  });

  it.each(['desktop', 'tablet', 'mobile'] as const)('handles keyboard selection in %s', format => {
    const onConnectionReselect = vi.fn();
    const { container } = render(<DiagramFlow graph={graph} format={format} inspector onChange={vi.fn()} onConnectionReselect={onConnectionReselect} />);
    const line = screen.getByRole('button', { name: /connection from A to B/ });
    fireEvent.keyDown(line, { key: 'Enter' });
    expect(container.querySelector('aside')!.hasAttribute('aria-hidden')).toBe(format === 'mobile');
    fireEvent.keyDown(line, { key: ' ' });
    expect(container.querySelector('aside')).not.toHaveAttribute('aria-hidden');
    expect(onConnectionReselect).toHaveBeenCalledExactlyOnceWith(graph.connections[0]);
  });

  it('reports a repeated press to a read-only app without exposing editing controls', () => {
    const onConnectionReselect = vi.fn();
    const { container } = render(<DiagramFlow graph={graph} format="mobile" readOnly inspector onChange={vi.fn()} onConnectionReselect={onConnectionReselect} />);
    const line = screen.getByRole('button', { name: /connection from A to B/ });
    fireEvent.click(line);
    fireEvent.click(line);
    expect(onConnectionReselect).toHaveBeenCalledOnce();
    expect(container.querySelector('[data-diagram-endpoint]')).toBeNull();
    expect(container.querySelector('aside')).toHaveAttribute('aria-hidden', 'true');
  });
});
