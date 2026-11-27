import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowProps } from './DiagramFlow';
import { applyDiagramFlowOperation, validateDiagramFlow, type DiagramFlowGraph } from './model';
import { alignedDiagramPorts, freeDiagramPort } from './ports';
import { placeDiagramCaptions } from './captions';
import { routeCrossings } from './router';
import { I18nProvider } from '../../i18n/I18nContext';

// Existing interaction tests exercise edit mode explicitly.
function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const graph: DiagramFlowGraph = {
  nodes: [{ id: 'a', title: 'A', position: { x: 0, y: 0 } }, { id: 'b', title: 'B', position: { x: 260, y: 0 } }, { id: 'c', title: 'C', position: { x: 520, y: 0 }, join: 'all' }],
  connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }, { id: 'bc', sourceId: 'b', targetId: 'c', outcome: 'success' }],
};
function Editor() { const [value, setValue] = useState(graph); return <><DiagramFlow graph={value} onChange={setValue} /><output data-testid="graph">{JSON.stringify(value)}</output></>; }
const current = () => JSON.parse(screen.getByTestId('graph').textContent!) as DiagramFlowGraph;

describe('DiagramFlow', () => {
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
  it('defaults to read-only with no visible instruction banner', () => {
    const { container } = render(<DiagramFlowComponent graph={graph} onChange={vi.fn()} />);
    expect(container.querySelector('[data-diagram-controls]')).toHaveAttribute('data-mode', 'read-only');
    expect(screen.queryByRole('button', { name: 'Add step' })).toBeNull();
    expect(screen.getByRole('status')).toHaveClass('sr-only');
    expect(container.querySelector('[data-slot="scrollarea-viewport"]')).toBeTruthy();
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
  it('paints the neutral hover over the terminal and cuts only the node border', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const node = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    const terminal = container.querySelector<HTMLElement>('[data-diagram-terminal="target"]')!;
    const overlay = terminal.querySelector<HTMLElement>('[data-terminal-hover-overlay]')!;
    const mask = container.querySelectorAll('mask')[1];
    for (const notch of mask.querySelectorAll('rect[fill="black"]')) {
      expect(Math.min(Number(notch.getAttribute('width')), Number(notch.getAttribute('height')))).toBe(1);
    }
    expect(overlay).toBeTruthy();
    expect(terminal.style.zIndex).toBe('0');
    expect(terminal.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(terminal).not.toHaveAttribute('data-hovered');
    fireEvent.pointerEnter(node);
    expect(terminal).toHaveAttribute('data-hovered', 'true');
    expect(terminal).not.toHaveAttribute('data-tinted');
    expect(container.querySelector('style')!.textContent).toContain('data-terminal-hover-overlay');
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
    fireEvent.pointerUp(port, { pointerId: 4, clientX: 700, clientY: 170 });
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
    fireEvent.pointerMove(port, { pointerId: 4, clientX: 700, clientY: 170 });
    expect(document.querySelectorAll('[data-diagram-drop-side]')).toHaveLength(4);
    const preview = document.querySelector('[data-diagram-connection-preview]')!;
    expect(preview.getAttribute('d')).toContain('Q');
    fireEvent.pointerUp(port, { pointerId: 4, clientX: 700, clientY: 170 });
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
    fireEvent.pointerMove(handle, { pointerId: 4, clientX: 700, clientY: 170 });
    fireEvent.pointerUp(handle, { pointerId: 4, clientX: 700, clientY: 170 });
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
