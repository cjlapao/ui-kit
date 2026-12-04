import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlowComponent, { type DiagramFlowProps } from './DiagramFlow';
import { validateDiagramFlow, type DiagramFlowCap, type DiagramFlowConnection, type DiagramFlowGraph } from './model';

function DiagramFlow(props: DiagramFlowProps) { return <DiagramFlowComponent readOnly={false} autoCreate={false} {...props} />; }

const two = (extra?: Partial<DiagramFlowConnection>): DiagramFlowGraph => ({
  nodes: [
    { id: 'a', title: 'A', position: { x: 0, y: 0 } },
    { id: 'b', title: 'B', position: { x: 360, y: 0 } },
  ],
  connections: [{ id: 'ab', sourceId: 'a', targetId: 'b', outcome: 'success', ...extra }],
});
const visible = (container: HTMLElement) => container.querySelector<SVGPathElement>('path[stroke="#059669"]')!;

describe('DiagramFlow connector styles (K3)', () => {
  it('renders every style × weight × route combination', () => {
    for (const lineStyle of ['solid', 'dashed', 'dotted'] as const) for (const weight of ['thin', 'normal', 'thick'] as const) for (const route of ['orthogonal', 'curved', 'straight'] as const) {
      const { container, unmount } = render(<DiagramFlow graph={two({ lineStyle, weight, route })} onChange={vi.fn()} />);
      const path = visible(container);
      expect(path, `${lineStyle} ${weight} ${route}`).toBeTruthy();
      expect(path.getAttribute('d')).toMatch(/^M /);
      expect(path.getAttribute('d')).not.toMatch(/NaN|Infinity/);
      expect(path.getAttribute('stroke-width')).toBe(weight === 'thin' ? '1.25' : weight === 'thick' ? '3.5' : '2');
      unmount();
    }
  });

  it('renders every cap on both ends', () => {
    for (const cap of ['none', 'arrow', 'open-arrow', 'bulb', 'diamond'] as DiagramFlowCap[]) {
      const { container, unmount } = render(<DiagramFlow graph={two({ sourceCap: cap, targetCap: cap })} onChange={vi.fn()} />);
      if (cap === 'none') {
        expect(container.querySelector('[data-diagram-cap]')).toBeNull();
        expect(visible(container).getAttribute('markerEnd') ?? visible(container).getAttribute('marker-end')).toBeNull();
      } else if (cap === 'arrow') {
        expect(visible(container).getAttribute('markerEnd') ?? visible(container).getAttribute('marker-end')).toMatch(/arrow/);
        expect(visible(container).getAttribute('markerStart') ?? visible(container).getAttribute('marker-start')).toMatch(/arrow/);
      } else {
        expect(container.querySelectorAll(`[data-diagram-cap="${cap}"]`).length, cap).toBe(2);
      }
      unmount();
    }
  });

  it('distinguishes styles in greyscale by dash arrays and cap geometry', () => {
    const dash = (lineStyle: 'solid' | 'dashed' | 'dotted') => {
      const { container, unmount } = render(<DiagramFlow graph={two({ lineStyle })} onChange={vi.fn()} />);
      const value = visible(container).getAttribute('stroke-dasharray');
      unmount();
      return value;
    };
    expect(dash('solid')).toBeNull();
    expect(dash('dashed')).toBe('6 4');
    expect(dash('dotted')).toBe('0 5');
    const openArrow = render(<DiagramFlow graph={two({ sourceCap: 'open-arrow', targetCap: 'open-arrow' })} onChange={vi.fn()} />).container.querySelectorAll('[data-diagram-cap="open-arrow"]');
    const diamond = render(<DiagramFlow graph={two({ sourceCap: 'diamond', targetCap: 'diamond' })} onChange={vi.fn()} />).container.querySelectorAll('[data-diagram-cap="diamond"]');
    expect(openArrow.length).toBe(2);
    expect(diamond.length).toBe(2);
    expect(openArrow[0]!.getAttribute('fill')).toBe('none');
    expect(diamond[0]!.getAttribute('fill')).toBe('#059669');
    expect(openArrow[0]!.getAttribute('d')).not.toBe(diamond[0]!.getAttribute('d'));
  });

  it('keeps dotted lines visibly separated at every weight', () => {
    for (const weight of ['thin', 'normal', 'thick'] as const) {
      const { container, unmount } = render(<DiagramFlow graph={two({ lineStyle: 'dotted', weight })} onChange={vi.fn()} />);
      const path = visible(container);
      const [dot, spacing] = path.getAttribute('stroke-dasharray')!.split(' ').map(Number);
      expect(dot).toBe(0);
      expect(spacing).toBeGreaterThan(Number(path.getAttribute('stroke-width')));
      expect(path).toHaveAttribute('stroke-linecap', 'round');
      unmount();
    }
  });

  it('keeps the label caption readable on a dashed line', () => {
    const { container } = render(<DiagramFlow graph={two({ lineStyle: 'dashed', label: 'proposed' })} onChange={vi.fn()} />);
    const tspans = Array.from(container.querySelectorAll('svg text tspan')).map(node => node.textContent);
    expect(tspans.some(text => (text ?? '').includes('proposed'))).toBe(true);
    const rect = container.querySelector('svg rect');
    expect(rect).toBeTruthy();
    expect(rect!.getAttribute('style') ?? '').toContain('var(--diagram-caption-fill');
  });

  it('does not reduce the hit area of a thin line', () => {
    const { container } = render(<DiagramFlow graph={two({ weight: 'thin' })} onChange={vi.fn()} />);
    const hit = Array.from(container.querySelectorAll<SVGPathElement>('path[stroke-width="12"]')).find(path => path.getAttribute('pointer-events') === 'stroke');
    expect(hit).toBeTruthy();
    expect(hit!.getAttribute('d')).toBe(visible(container).getAttribute('d'));
  });

  it('shows a count badge only above one', () => {
    const one = render(<DiagramFlow graph={two({ count: 1 })} onChange={vi.fn()} />).container;
    expect(one.querySelector('[data-diagram-count]')).toBeNull();
    const many = render(<DiagramFlow graph={two({ count: 3 })} onChange={vi.fn()} />).container;
    const badge = many.querySelector('[data-diagram-count="3"]');
    expect(badge).toBeTruthy();
    expect(badge!.textContent).toContain('3');
  });

  it('animates dots on a dashed curved line', () => {
    const { container } = render(<DiagramFlow graph={two({ lineStyle: 'dashed', route: 'curved', animated: true })} onChange={vi.fn()} />);
    expect(container.querySelector('circle[data-diagram-flow-dot="ab"]')).toBeTruthy();
  });

  it('routes and draws identically when no new field is set', () => {
    const { container: plain } = render(<DiagramFlow graph={two()} onChange={vi.fn()} />);
    const { container: explicit } = render(<DiagramFlow graph={two({ lineStyle: 'solid', weight: 'normal', route: 'orthogonal' })} onChange={vi.fn()} />);
    expect(visible(explicit).getAttribute('d')).toBe(visible(plain).getAttribute('d'));
    expect(visible(explicit).getAttribute('stroke-width')).toBe('2');
    expect(visible(explicit).getAttribute('stroke-dasharray')).toBeNull();
    expect(visible(plain).getAttribute('markerStart') ?? visible(plain).getAttribute('marker-start')).toBeNull();
    expect(visible(plain).getAttribute('markerEnd') ?? visible(plain).getAttribute('marker-end')).toBeNull();
    expect(plain.querySelectorAll('[data-diagram-cap]').length).toBe(0);
  });

  it('reports invalid style values instead of throwing', () => {
    const graph = two({ lineStyle: 'squiggly', weight: 'heavy', route: 'diagonal', sourceCap: 'star', count: -2 } as unknown as Partial<DiagramFlowConnection>);
    const errors = validateDiagramFlow(graph);
    expect(errors.join('\n')).toMatch(/lineStyle|Invalid line style/);
    expect(errors.join('\n')).toMatch(/weight|Invalid line weight/);
    expect(errors.join('\n')).toMatch(/route|Invalid route style/);
    expect(errors.join('\n')).toMatch(/[Cc]ap/);
    expect(errors.join('\n')).toMatch(/[Cc]ount/);
  });
});
