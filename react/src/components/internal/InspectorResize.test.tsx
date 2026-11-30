import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InspectorResizeHandle, useInspectorResize, type InspectorSizingProps } from './InspectorResize';
import { useRef } from 'react';

function Example(props: InspectorSizingProps) {
  const resize = useInspectorResize(props, 280);
  return <><output>{resize.width}</output><InspectorResizeHandle resize={resize} /></>;
}

describe('inspector resizing', () => {
  it('supports pointer and keyboard resizing, bounds, and changed width props', () => {
    const changed = vi.fn();
    const { rerender } = render(<Example inspectorWidth={360} inspectorMinWidth={200} inspectorMaxWidth={700} onInspectorWidthChange={changed} />);
    const handle = screen.getByRole('separator');
    expect(handle.querySelector('[data-inspector-resize-track]')).toBeTruthy();
    handle.setPointerCapture = vi.fn(); handle.hasPointerCapture = vi.fn(() => true); handle.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 500 });
    expect(handle).toHaveFocus();
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 420 });
    expect(handle).toHaveAttribute('aria-valuenow', '440');
    expect(changed).toHaveBeenLastCalledWith(440);
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 420 });
    expect(document.body.style.cursor).toBe('');
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(handle).toHaveAttribute('aria-valuenow', '420');
    fireEvent.keyDown(handle, { key: 'End' });
    expect(handle).toHaveAttribute('aria-valuenow', '700');
    fireEvent.keyDown(handle, { key: 'Home' });
    expect(handle).toHaveAttribute('aria-valuenow', '200');
    rerender(<Example inspectorWidth={510} inspectorMinWidth={200} inspectorMaxWidth={700} />);
    expect(handle).toHaveAttribute('aria-valuenow', '510');
  });
  it('restores the page cursor when the handle is removed during a drag', () => {
    const { unmount } = render(<Example />);
    const handle = screen.getByRole('separator');
    handle.setPointerCapture = vi.fn();
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 100 });
    expect(document.body.style.cursor).toBe('col-resize');
    unmount();
    expect(document.body.style.cursor).toBe('');
  });
  it('limits the visible width to its host and restores it when the host grows', () => {
    let hostWidth = 500;
    let notify: ResizeObserverCallback | undefined;
    vi.stubGlobal('ResizeObserver', class { constructor(callback: ResizeObserverCallback) { notify = callback; } observe() {} disconnect() {} });
    const measure = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ width: hostWidth, height: 300, top: 0, left: 0, right: hostWidth, bottom: 300, x: 0, y: 0, toJSON() {} }));
    function Hosted() { const ref = useRef<HTMLDivElement>(null); const resize = useInspectorResize({ inspectorWidth: 600 }, 280, ref); return <div ref={ref}><InspectorResizeHandle resize={resize} /></div>; }
    try {
      render(<Hosted />);
      expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '484');
      hostWidth = 900;
      act(() => notify?.([], {} as ResizeObserver));
      expect(screen.getByRole('separator')).toHaveAttribute('aria-valuenow', '600');
    } finally { measure.mockRestore(); vi.unstubAllGlobals(); }
  });
});
