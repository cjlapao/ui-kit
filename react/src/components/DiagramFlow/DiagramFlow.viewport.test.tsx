import { act, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowHandle, type DiagramFlowProps } from './DiagramFlow';
import type { DiagramFlowGraph } from './model';

function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const viewportOf = (container: HTMLElement) => container.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]')!;
const canvasOf = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-diagram-grid]')!.parentElement!;

const richGraph = (): DiagramFlowGraph => ({
  groups: [{ id: 'g', title: 'Edge tier', tone: 'blue', nodeIds: ['a', 'b'] }],
  nodes: [
    { id: 'a', title: 'Gateway', position: { x: 0, y: 0 }, tone: 'blue', badges: [{ label: 'computed', tone: 'amber' }] },
    { id: 'b', title: 'Cache', position: { x: 600, y: 40 }, tone: 'emerald', state: 'dimmed' },
  ],
  connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success' }],
});

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('DiagramFlow viewport, minimap and export (K6)', () => {
  it('TestFitToFramesTheNodes', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    const ref = createRef<DiagramFlowHandle>();
    const onViewportChange = vi.fn();
    const { container } = render(<DiagramFlowComponent ref={ref} readOnly={false} autoCreate={false} graph={richGraph()} onChange={vi.fn()} onViewportChange={onViewportChange} />);
    const view = viewportOf(container);
    const a = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
    const b = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    const minX = parseFloat(a.style.left), minY = parseFloat(a.style.top);
    const maxX = parseFloat(b.style.left) + parseFloat(b.style.width), maxY = parseFloat(b.style.top) + parseFloat(b.style.height);
    vi.useFakeTimers();
    act(() => { ref.current!.fitTo(['a', 'b'], { padding: 40 }); });
    act(() => { vi.advanceTimersByTime(500); });
    const zoom = Math.max(.1, Math.min(2, (800 - 80) / (maxX - minX), (600 - 80) / (maxY - minY)));
    expect(view.scrollLeft).toBeCloseTo(Math.max(0, ((minX + maxX) / 2) * zoom - 400), 0);
    expect(view.scrollTop).toBeCloseTo(Math.max(0, ((minY + maxY) / 2) * zoom - 300), 0);
    expect(parseFloat(canvasOf(container).style.transform.replace(/scale\((.*)\)/, '$1'))).toBeCloseTo(zoom, 1);
    expect(onViewportChange).toHaveBeenLastCalledWith(expect.objectContaining({ zoom: expect.closeTo(zoom, 1) }));
    width.mockRestore(); height.mockRestore();
  });

  it('TestReducedMotionSkipsTheAnimation', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
    const media = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({ matches: true, media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn() }) as unknown as MediaQueryList);
    const ref = createRef<DiagramFlowHandle>();
    const { container } = render(<DiagramFlowComponent ref={ref} readOnly={false} autoCreate={false} graph={richGraph()} onChange={vi.fn()} />);
    const view = viewportOf(container);
    const b = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    const expected = Math.max(0, parseFloat(b.style.left) + parseFloat(b.style.width) / 2 - 400);
    act(() => { ref.current!.focus('b'); });
    // Reduced motion: the final position is applied synchronously, no frames.
    expect(view.scrollLeft).toBe(expected);
    media.mockRestore();

    const media2 = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({ matches: false, media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn() }) as unknown as MediaQueryList);
    const ref2 = createRef<DiagramFlowHandle>();
    const second = render(<DiagramFlowComponent ref={ref2} readOnly={false} autoCreate={false} graph={richGraph()} onChange={vi.fn()} />);
    const view2 = viewportOf(second.container);
    const b2 = second.container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    const expected2 = Math.max(0, parseFloat(b2.style.left) + parseFloat(b2.style.width) / 2 - 400);
    vi.useFakeTimers();
    act(() => { ref2.current!.focus('b'); });
    expect(view2.scrollLeft).toBe(0); // still animating: nothing landed yet
    act(() => { vi.advanceTimersByTime(500); });
    expect(view2.scrollLeft).toBeCloseTo(expected2, 0);
    media2.mockRestore(); width.mockRestore(); height.mockRestore();
  });

  it('TestOnViewportChangeReportsPanAndZoom', () => {
    const ref = createRef<DiagramFlowHandle>();
    const onViewportChange = vi.fn();
    const { container } = render(<DiagramFlowComponent ref={ref} readOnly={false} autoCreate={false} graph={richGraph()} onChange={vi.fn()} onViewportChange={onViewportChange} />);
    const view = viewportOf(container);
    act(() => { view.scrollLeft = 120; view.dispatchEvent(new Event('scroll')); });
    expect(onViewportChange).toHaveBeenLastCalledWith({ x: 120, y: 0, zoom: 1 });
    act(() => { ref.current!.setViewport({ x: 10, y: 20, zoom: 1.5 }); });
    expect(onViewportChange).toHaveBeenLastCalledWith({ x: 10, y: 20, zoom: 1.5 });
    expect(canvasOf(container).style.transform).toBe('scale(1.5)');
  });

  it('TestMinimapDrawsGroupsAndDimmed', () => {
    const { container } = render(<DiagramFlow graph={richGraph()} onChange={vi.fn()} minimap />);
    expect(container.querySelector('[data-diagram-minimap]')).toBeTruthy();
    expect(container.querySelector('[data-diagram-minimap-group="g"]')).toBeTruthy();
    const dim = container.querySelector<SVGRectElement>('[data-diagram-minimap-node="b"]');
    expect(dim).toBeTruthy();
    expect(dim!.getAttribute('opacity')).toBe('0.45');
    const solid = container.querySelector<SVGRectElement>('[data-diagram-minimap-node="a"]');
    expect(solid!.hasAttribute('opacity')).toBe(false);
    expect(container.querySelector('[data-diagram-minimap-viewport]')).toBeTruthy();
  });

  it('TestExportIncludesGroupsAndBadgesNotTheInspector', async () => {
    const ref = createRef<DiagramFlowHandle>();
    const { container } = render(<DiagramFlowComponent ref={ref} readOnly={false} autoCreate={false} graph={richGraph()} onChange={vi.fn()} inspector inspectorTitle="Diagram inspector" />);
    expect(container.querySelector('[data-diagram-minimap]')).toBeNull();
    const blob = await ref.current!.exportImage('svg');
    expect(blob.type).toBe('image/svg+xml');
    const svg = await blob.text();
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('Edge tier');   // groups are in
    expect(svg).toContain('computed');    // badges are in
    expect(svg).toContain('Gateway');     // nodes are in
    expect(svg).toContain('#059669');     // the success edge kept its colour
    expect(svg).not.toContain('inspector'); // the inspector is out
    expect(svg).not.toContain('data-diagram-group-handle'); // editing chrome is out
  });

  it('TestHundredsOfNodesStayInteractive', () => {
    const nodes = Array.from({ length: 200 }, (_, i) => ({ id: `n${i}`, title: `Node ${i}`, position: { x: (i % 20) * 240, y: Math.floor(i / 20) * 140 } }));
    const connections = Array.from({ length: 199 }, (_, i) => ({ id: `e${i}`, sourceId: `n${i}`, targetId: `n${i + 1}`, outcome: 'success' as const, route: 'straight' as const }));
    const onNodeClick = vi.fn();
    const start = performance.now();
    const { container } = render(<DiagramFlow graph={{ nodes, connections }} onChange={vi.fn()} onNodeClick={onNodeClick} animated={false} />);
    const renderMs = performance.now() - start;
    // Measured on this machine: ~2.1s render / ~350ms click in isolation, ~6.3s
    // render under full-suite parallel load. The named bounds (12s / 2.5s) give
    // 2x headroom over the worst observed and still catch algorithmic blow-ups.
    expect(renderMs, `200 nodes rendered in ${renderMs.toFixed(0)}ms`).toBeLessThan(12000);
    const target = container.querySelector<HTMLElement>('[data-diagram-node="n99"]')!;
    const clickStart = performance.now();
    fireEvent.click(target);
    const clickMs = performance.now() - clickStart;
    expect(onNodeClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'n99' }));
    expect(clickMs, `a node click took ${clickMs.toFixed(1)}ms`).toBeLessThan(2500);
  }, 30000); // the bounds above allow for full-suite parallel load; the default 5s test timeout would fire first

  it('TestNoRefUseMeansUnchanged', () => {
    const normalize = (html: string) => html.replace(/_r_[0-9a-z]+_/g, 'rN').replace(/\br_[0-9a-z]+_/g, 'rN');
    const plain = render(<DiagramFlow graph={richGraph()} onChange={vi.fn()} />);
    const withRef = render(<DiagramFlowComponent ref={createRef<DiagramFlowHandle>()} readOnly={false} autoCreate={false} graph={richGraph()} onChange={vi.fn()} />);
    expect(plain.container.querySelector('[data-diagram-minimap]')).toBeNull();
    expect(normalize(plain.container.innerHTML)).toBe(normalize(withRef.container.innerHTML));
  });
});
