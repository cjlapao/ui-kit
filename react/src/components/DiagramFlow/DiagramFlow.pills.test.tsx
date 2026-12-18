import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlow, { type DiagramFlowHandle } from './DiagramFlow';
import type { DiagramFlowInputGraph } from './model';

const graph: DiagramFlowInputGraph = { nodes: [{ id: 'a', title: 'Module', subtitle: 'Description', shape: 'hexagon', width: 240, pills: [{ children: 'entry point', tone: 'blue', variant: 'outline' }, { children: 'validated', tone: 'amber', variant: 'soft' }], badges: [{ label: 'legacy', tone: 'rose' }] }, { id: 'b', title: 'Other', width: 240 }], connections: [] };

describe('DiagramFlow node pills', () => {
  it('wraps pills and existing badges inside the node after its content', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const node = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!;
    const row = node.querySelector<HTMLElement>('[data-diagram-pills="a"]')!;
    expect(row).toHaveClass('flex-wrap');
    expect(row.style.position).not.toBe('absolute');
    expect(node.textContent!.indexOf('Description')).toBeLessThan(node.textContent!.indexOf('entry point'));
    expect(row.querySelectorAll('[data-diagram-pill]')).toHaveLength(2);
    expect(row.querySelector('[data-diagram-badge="legacy"]')).toBeInTheDocument();
    expect(screen.getByText('entry point')).toBeInTheDocument();
    expect(node.style.clipPath).toContain('shape');
  });
  it('reserves wrapped-pill height when automatically positioning nodes', () => {
    const { container } = render(<DiagramFlow graph={graph} onChange={vi.fn()} />);
    const a = container.querySelector<HTMLElement>('[data-diagram-node="a"]')!, b = container.querySelector<HTMLElement>('[data-diagram-node="b"]')!;
    expect(parseFloat(a.style.height)).toBeGreaterThan(parseFloat(b.style.height));
    expect(parseFloat(b.style.top)).toBeGreaterThanOrEqual(parseFloat(a.style.top) + parseFloat(a.style.height));
  });
  it('does not select or drag the node when interactive pills are activated', () => {
    const onClick = vi.fn(), onRemove = vi.fn(), onNodeClick = vi.fn();
    const input: DiagramFlowInputGraph = { nodes: [{ id: 'a', title: 'Module', pills: [{ children: 'Inspect', onClick }, { children: 'Remove me', onRemove, removeLabel: 'Remove tag' }] }], connections: [] };
    render(<DiagramFlow graph={input} onChange={vi.fn()} onNodeClick={onNodeClick} readOnly={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Inspect' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag' }));
    expect(onClick).toHaveBeenCalledOnce(); expect(onRemove).toHaveBeenCalledOnce(); expect(onNodeClick).not.toHaveBeenCalled();
    expect(screen.getByRole('group', { name: 'Module pending' })).toBeInTheDocument();
  });
  it('includes textual pills in the exported SVG', async () => {
    const ref = createRef<DiagramFlowHandle>();
    render(<DiagramFlow ref={ref} graph={graph} onChange={vi.fn()} />);
    const svg = await (await ref.current!.exportImage('svg')).text();
    expect(svg).toContain('entry point');
    expect(svg).toContain('validated');
  });
});
