import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlow from './DiagramFlow';

const props = { graph: { nodes: [{ id: 'a', title: 'Start', position: { x: 0, y: 0 } }], connections: [] }, onChange: vi.fn(), inspector: true };
const normalize = (html: string) => html.replace(/_r_[0-9a-z]+_/g, 'rN').replace(/\br_[0-9a-z]+_/g, 'rN');

describe('desktop', () => {
  it.each([{}, { readOnly: false }, { loading: true }])('matches the unpinned editor %o', options => {
    const twin = render(<DiagramFlow {...props} {...options} />);
    const pinned = render(<DiagramFlow {...props} {...options} format="desktop" />);
    expect(normalize(pinned.container.innerHTML)).toBe(normalize(twin.container.innerHTML));
  });
});

describe('tablet', () => {
  it.each([[615, undefined, true], [616, undefined, false], [500, 0, false], [740, 800, true]] as const)(
    'keeps the full toolbar and computes stacking at %i px with override %s', (width, threshold, stacked) => {
      const bounds = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, width, 500));
      try {
        const { container } = render(<DiagramFlow {...props} format="tablet" readOnly={false} minimap inspectorStackBelow={threshold} inspectorResizable />);
        fireEvent.click(screen.getByLabelText('Start pending'));
        expect(container.querySelector('.cj-network-graph--stacked') !== null).toBe(stacked);
        expect(screen.queryByRole('separator') !== null).toBe(!stacked);
        expect(screen.getByLabelText('Add branch')).toBeEnabled();
        expect(screen.getByLabelText('Overview map')).toBeVisible();
        expect(screen.queryByLabelText('More actions')).toBeNull();
      } finally { bounds.mockRestore(); }
    });
});

describe('mobile', () => {
  it('stacks even with a zero threshold and dismisses More before clearing the selection', () => {
    const { container } = render(<DiagramFlow {...props} format="mobile" readOnly={false} minimap inspectorResizable inspectorStackBelow={0} fullHeight />);
    fireEvent.click(screen.getByLabelText('Start pending'));
    expect(container.querySelector('.cj-network-graph--stacked')).toBeTruthy();
    expect(screen.queryByRole('separator')).toBeNull();
    expect(screen.queryByLabelText('Overview map')).toBeNull();
    expect(screen.queryByLabelText('Undo')).toBeNull();
    const more = screen.getByRole('button', { name: 'More actions' });
    fireEvent.click(more);
    expect(screen.getByLabelText('Overview map')).toBeVisible();
    const branch = within(screen.getByRole('group', { name: 'More actions' })).getByLabelText('Add branch');
    fireEvent.keyDown(branch, { key: 'Escape' });
    expect(more).toHaveFocus();
    expect(screen.queryByLabelText('Undo')).toBeNull();
    expect(screen.getByLabelText('Connect')).toBeEnabled();
    fireEvent.click(more);
    fireEvent.pointerDown(document.body);
    expect(more).toHaveAttribute('aria-expanded', 'false');
  });

  it('moves both zoom buttons together on a narrow row and locks out editing', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(195);
    try {
      const { rerender } = render(<DiagramFlow {...props} format="mobile" />);
      expect(screen.queryByLabelText('Zoom in')).toBeNull();
      fireEvent.click(screen.getByLabelText('More actions'));
      expect(screen.getByLabelText('Zoom in')).toBeEnabled();
      expect(screen.getByLabelText('Zoom out')).toBeEnabled();
      expect(screen.queryByLabelText('Add step')).toBeNull();
      expect(screen.queryByLabelText('Undo')).toBeNull();
      rerender(<DiagramFlow {...props} format="mobile" disabled />);
      expect(screen.getByLabelText('More actions')).toBeDisabled();
      expect(screen.queryByLabelText('Zoom in')).toBeNull();
    } finally { width.mockRestore(); }
  });
});
