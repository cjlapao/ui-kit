import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowProps } from './DiagramFlow';
import { validateDiagramFlow, type DiagramFlowGraph } from './model';

function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const nodeOf = (container: HTMLElement, id: string) => container.querySelector<HTMLElement>(`[data-diagram-node="${id}"]`);
const visiblePath = (container: HTMLElement) => container.querySelector<SVGPathElement>('path[stroke="#059669"]');

const singleNode = (extra?: Record<string, unknown>): DiagramFlowGraph => ({ nodes: [{ id: 'x', title: 'X', position: { x: 0, y: 0 }, ...extra }], connections: [] });
const singleEdge = (extra?: Record<string, unknown>): DiagramFlowGraph => ({ nodes: [{ id: 'a', title: 'A', position: { x: 0, y: 0 } }, { id: 'b', title: 'B', position: { x: 300, y: 0 } }], connections: [{ id: 'e', sourceId: 'a', targetId: 'b', outcome: 'success', ...extra }] });

describe('DiagramFlow states and badges (K5)', () => {
  it('TestEveryStateDiffersFromDefaultWithoutHue', () => {
    const { container: plain } = render(<DiagramFlow graph={singleNode()} onChange={vi.fn()} />);
    const plainEl = nodeOf(plain, 'x')!;
    expect(plainEl.getAttribute('data-diagram-state')).toBeNull();
    expect(plainEl.style.opacity).toBe('');
    expect(plainEl.style.outline).toBe('');
    expect(plain.querySelector('[data-diagram-state-icon]')).toBeNull();

    const dimmed = nodeOf(render(<DiagramFlow graph={singleNode({ state: 'dimmed' })} onChange={vi.fn()} />).container, 'x')!;
    expect(dimmed.getAttribute('data-diagram-state')).toBe('dimmed');
    expect(parseFloat(dimmed.style.opacity)).toBeLessThan(1);
    expect(parseFloat(dimmed.style.opacity)).toBeGreaterThan(0);

    const highlighted = nodeOf(render(<DiagramFlow graph={singleNode({ state: 'highlighted' })} onChange={vi.fn()} />).container, 'x')!;
    expect(highlighted.style.outline).toContain('solid');

    for (const state of ['warning', 'error'] as const) {
      const warned = nodeOf(render(<DiagramFlow graph={singleNode({ state })} onChange={vi.fn()} />).container, 'x')!;
      expect(warned.getAttribute('data-diagram-state')).toBe(state);
      expect(warned.querySelector(`[data-diagram-state-icon="${state}"]`)).toBeTruthy();
    }

    const edgePlain = render(<DiagramFlow graph={singleEdge()} onChange={vi.fn()} />).container;
    expect(visiblePath(edgePlain)!.getAttribute('stroke-opacity')).toBeNull();
    expect(edgePlain.querySelector('[data-diagram-edge-highlight]')).toBeNull();
    expect(edgePlain.querySelector('[data-diagram-edge-state]')).toBeNull();

    const edgeDimmed = render(<DiagramFlow graph={singleEdge({ state: 'dimmed' })} onChange={vi.fn()} />).container;
    expect(parseFloat(visiblePath(edgeDimmed)!.getAttribute('stroke-opacity')!)).toBeLessThan(1);

    const edgeHighlighted = render(<DiagramFlow graph={singleEdge({ state: 'highlighted' })} onChange={vi.fn()} />).container;
    expect(edgeHighlighted.querySelector('[data-diagram-edge-highlight]')).toBeTruthy();

    for (const state of ['warning', 'error'] as const) {
      const edgeWarned = render(<DiagramFlow graph={singleEdge({ state })} onChange={vi.fn()} />).container;
      expect(edgeWarned.querySelector(`[data-diagram-edge-state="${state}"]`), state).toBeTruthy();
    }
  });

  it('TestDimmedKeepsContrast: the dim stays inside the readable band', () => {
    const { container } = render(<DiagramFlow graph={singleNode({ state: 'dimmed' })} onChange={vi.fn()} />);
    const dimmed = nodeOf(container, 'x')!;
    const opacity = parseFloat(dimmed.style.opacity);
    expect(opacity).toBeGreaterThanOrEqual(.55);
    expect(opacity).toBeLessThanOrEqual(.8);
    expect(dimmed.style.color).toBe('');
  });

  it('TestStatesComposeWithStatusActiveAndTone', () => {
    const graph: DiagramFlowGraph = { nodes: [{ id: 'x', title: 'Deploy', subtitle: 'ship it', position: { x: 0, y: 0 }, status: 'succeeded', tone: 'emerald', state: 'warning' }], connections: [] };
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} activeNodeIds={['x']} />);
    const el = nodeOf(container, 'x')!;
    expect(el.getAttribute('data-diagram-state')).toBe('warning');
    expect(el.getAttribute('data-diagram-active')).toBe('true');
    expect(el.querySelector('[data-diagram-state-icon="warning"]')).toBeTruthy();
    expect(el.getAttribute('aria-label')).toContain('Deploy');
    expect(el.textContent).toContain('ship it');
  });

  it('TestBadgesRenderAndAreNamed', () => {
    const { container } = render(<DiagramFlow graph={singleNode({ badges: [{ label: 'computed', tone: 'amber', icon: '◆', title: 'Derived by the build' }, { label: 'legacy' }] })} onChange={vi.fn()} />);
    const badge = container.querySelector<HTMLElement>('[data-diagram-badge="computed"]');
    expect(badge).toBeTruthy();
    expect(badge!.getAttribute('aria-label')).toBe('Derived by the build');
    expect(badge!.textContent).toContain('computed');
    expect(badge!.textContent).toContain('◆');
    const plain = container.querySelector<HTMLElement>('[data-diagram-badge="legacy"]');
    expect(plain).toBeTruthy();
    expect(plain!.getAttribute('aria-label')).toBe('legacy');
  });

  it('TestForcedColorsKeepsTheCues', () => {
    const css = readFileSync(join(__dirname, 'diagram-flow.css'), 'utf8');
    expect(css).toMatch(/forced-colors/);
    expect(css).toMatch(/\[data-diagram-state/);
    // The cues are DOM, not CSS: icons and attributes exist even when colours are overridden.
    const { container } = render(<DiagramFlow graph={singleNode({ state: 'error', badges: [{ label: 'agent' }] })} onChange={vi.fn()} />);
    expect(nodeOf(container, 'x')!.querySelector('[data-diagram-state-icon="error"]')!.textContent).toBeTruthy();
    expect(container.querySelector('[data-diagram-badge="agent"]')).toBeTruthy();
  });

  it('TestNoStateMeansUnchanged and invalid values are reported', () => {
    const { container } = render(<DiagramFlow graph={singleNode()} onChange={vi.fn()} />);
    expect(nodeOf(container, 'x')!.getAttribute('data-diagram-state')).toBeNull();
    expect(container.querySelector('[data-diagram-badges]')).toBeNull();
    expect(validateDiagramFlow(singleNode({ state: 'nope' }))).toEqual(expect.arrayContaining([expect.stringMatching(/state/i)]));
    expect(validateDiagramFlow(singleEdge({ state: 'nope' }))).toEqual(expect.arrayContaining([expect.stringMatching(/state/i)]));
    expect(validateDiagramFlow(singleNode({ badges: [{ label: '' }] }))).toEqual(expect.arrayContaining([expect.stringMatching(/badge/i)]));
    expect(validateDiagramFlow(singleNode({ badges: [{ label: 'ok', tone: 'nope' as never }] }))).toEqual(expect.arrayContaining([expect.stringMatching(/badge/i)]));
    expect(validateDiagramFlow(singleNode({ state: 'warning', badges: [{ label: 'ok' }] }))).toEqual([]);
  });
});
