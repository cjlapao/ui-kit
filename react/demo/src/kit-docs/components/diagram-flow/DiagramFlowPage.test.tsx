import { fireEvent, render, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { COMPONENT_FORMATS } from '@cjlapao/ui-kit';
import DiagramFlowPage from './DiagramFlowPage';

// Keep this an interaction test. Routing the full gallery in a zero-size
// jsdom viewport is prohibitively slow. Use one node in the main preview.
vi.mock('@cjlapao/ui-kit', async importOriginal => {
  const kit = await importOriginal<typeof import('@cjlapao/ui-kit')>();
  return { ...kit, DiagramFlow: (props: import('@cjlapao/ui-kit').DiagramFlowProps) =>
    <kit.DiagramFlow {...props} graph={props.graph.nodes[0]?.id === 'a'
      ? { nodes: props.graph.nodes.slice(0, 1), connections: [] } : props.graph} /> };
});

vi.mock('../../shared/ExampleCard', () => ({
  ExampleCard: ({ filename, children }: { filename: string; children: ReactNode }) =>
    filename === 'TouchPlacement.tsx' ? children : null,
}));
vi.mock('../../shared/CodeBlock', () => ({ CodeBlock: () => null }));

it('switches the live preview through the shared formats and offers an editable touch example', () => {
  const { container } = render(<DiagramFlowPage />);
  const format = container.querySelector<HTMLSelectElement>('option[value="desktop"]')!.closest('select')!;
  expect(Array.from(format.options, option => option.value)).toEqual([...COMPONENT_FORMATS]);
  expect(format.value).toBe('desktop');
  const preview = container.querySelector('.cj-diagram-flow')!;
  for (const value of COMPONENT_FORMATS) {
    fireEvent.change(format, { target: { value } });
    expect(preview.getAttribute('data-diagram-format') ?? 'desktop').toBe(value);
  }
  const step = preview.querySelector('[data-diagram-node="a"]')!;
  fireEvent.click(step);
  expect(preview).not.toHaveClass('cj-network-graph--inspector-open');
  fireEvent.click(step);
  expect(preview).toHaveClass('cj-network-graph--inspector-open');
  expect(within(container).getByText('Reselected A · Start')).toBeVisible();
  const example = within(container.querySelector<HTMLElement>('[aria-label="Touch placement"]')!);
  fireEvent.click(example.getByLabelText('Start pending'));
  fireEvent.click(example.getByLabelText('Connect'));
  expect(example.getByRole('status')).toHaveTextContent('Tap a step');
  fireEvent.click(example.getByText('Cancel'));
  expect(example.queryByText('Cancel')).toBeNull();
}, 20000);
