import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DiagramFlow, { type DiagramFlowProps } from './DiagramFlow';
import type { DiagramFlowGraph } from './model';

const initial: DiagramFlowGraph = {
  nodes: [
    { id: 'a', title: 'Start', position: { x: 0, y: 0 }, parentId: 'b' },
    { id: 'b', title: 'Parent', position: { x: 300, y: 0 } },
  ],
  connections: [],
};
function setup(options: Partial<DiagramFlowProps> = {}) {
  const onChange = vi.fn(), onConnect = vi.fn(), onNodeCreate = vi.fn();
  function Host(props: Partial<DiagramFlowProps>) {
    const [graph, setGraph] = useState(initial);
    return <DiagramFlow graph={graph} readOnly={false} onChange={(next, op) => { onChange(next, op); setGraph(next); }}
      onConnect={onConnect} onNodeCreate={onNodeCreate} {...props} />;
  }
  const { container, rerender, unmount } = render(<Host {...options} />);
  const find = (selector: string) => container.querySelector<HTMLElement>(selector)!;
  const view = find('[data-slot="scrollarea-viewport"]');
  view.getBoundingClientRect = () => new DOMRect(0, 0, 960, 600);
  find('[data-diagram-grid]').parentElement!.getBoundingClientRect = () => new DOMRect(-view.scrollLeft, -view.scrollTop, 1400, 900);
  const node = find('[data-diagram-node="a"]');
  const port = find('[data-diagram-port-node="a"][data-diagram-port="bottom"]');
  const background = screen.getByLabelText('Clear diagram selection');
  for (const el of [node, port, background]) {
    el.setPointerCapture = vi.fn();
    el.hasPointerCapture = () => true;
    el.releasePointerCapture = vi.fn();
  }
  return { node, port, background, find, view, onChange, onConnect, onNodeCreate, unmount,
    update: (changes: Partial<DiagramFlowProps>) => rerender(<Host {...options} {...changes} />) };
}
const point = (x: number, y: number, pointerId = 1, pointerType = 'touch') => ({ clientX: x, clientY: y, button: 0, pointerId, pointerType });
function tap(el: Element, p = point(350, 140)) {
  fireEvent.pointerDown(el, p);
  fireEvent.pointerUp(el, p);
  fireEvent.lostPointerCapture(el, p);
  fireEvent.click(el, { ...p, detail: 1 });
  fireEvent.pointerLeave(el, p);
}

describe('touch placement', () => {
  it.each(['desktop', 'tablet', 'mobile'] as const)('keeps the selected handle after pointer leave in %s', format => {
    const { node, port } = setup({ format });
    tap(node);
    fireEvent.blur(node);
    expect(port.style.opacity).toBe('1');
    expect(port.style.pointerEvents).toBe('auto');
    expect(port.style.width).toBe('44px');
  });
  it('places one connected step on a clear tap and preserves parent and side', () => {
    const { node, port, background, onChange, onConnect, onNodeCreate } = setup();
    tap(node);
    tap(port);
    tap(background, point(380, 420));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][1]).toMatchObject({ type: 'create', node: { parentId: 'b' }, connection: { sourceId: 'a', fromSide: 'bottom' } });
    expect(onConnect).toHaveBeenCalledOnce();
    expect(onNodeCreate).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByLabelText('Undo'));
    expect(onChange.mock.calls[1][0]).toEqual(initial);
    fireEvent.click(screen.getByLabelText('Redo'));
    expect(onChange.mock.calls[2][0]).toEqual(onChange.mock.calls[0][0]);
  });
});

describe('gesture ownership', () => {
  it.each(['touch', 'pen', 'mouse'])('latches a %s drag at its threshold and ignores a trailing click', type => {
    const { port, onChange, find } = setup({ format: 'tablet' });
    const threshold = type === 'mouse' ? 4 : 8;
    fireEvent.pointerDown(port, point(380, 220, 5, type));
    fireEvent.pointerMove(port, point(380, 219 + threshold, 5, type));
    expect(find('[data-diagram-connection-preview]')).toBeNull();
    fireEvent.pointerMove(port, point(380, 220 + threshold, 5, type));
    expect(find('[data-diagram-connection-preview]')).toBeTruthy();
    fireEvent.pointerUp(port, point(380, 420, 7, type));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(port, point(380, 420, 5, type));
    fireEvent.click(port);
    expect(onChange).toHaveBeenCalledOnce();
    expect(screen.queryByText('Cancel')).toBeNull();
  });

  it.each(['cancel', 'lost', 'escape', 'second touch', 'readOnly', 'disabled', 'loading', 'format', 'graph'] as const)(
    'abandons the preview on %s and ignores late release', reason => {
      const { port, background, onChange, find, update } = setup();
      fireEvent.pointerDown(port, point(380, 220));
      fireEvent.pointerMove(port, point(380, 420));
      expect(find('[data-diagram-create-preview]')).toBeTruthy();
      switch (reason) {
        case 'cancel': fireEvent.pointerCancel(port, point(380, 420)); break;
        case 'lost': fireEvent.lostPointerCapture(port, point(380, 420)); break;
        case 'escape': fireEvent.keyDown(port, { key: 'Escape' }); break;
        case 'second touch':
          fireEvent.pointerDown(background, point(390, 405, 2));
          fireEvent.pointerUp(background, point(390, 405, 2));
          break;
        case 'format': update({ format: 'tablet' }); break;
        case 'graph': update({ graph: { ...initial } }); break;
        default: update({ [reason]: true });
      }
      expect(find('[data-diagram-connection-preview]')).toBeNull();
      fireEvent.pointerUp(port, point(380, 420));
      expect(onChange).not.toHaveBeenCalled();
    });

  it('keeps placement armed through a pan and a blocked tap, then creates once', () => {
    const { node, port, background, onChange, view, update } = setup({ format: 'mobile' });
    tap(node);
    tap(port);
    fireEvent.pointerDown(background, point(340, 380));
    fireEvent.pointerMove(background, point(300, 340));
    fireEvent.pointerUp(background, point(300, 340));
    fireEvent.click(background);
    expect(view.scrollLeft).toBe(40);
    tap(background, point(320, 210));
    expect(screen.getByRole('status')).toHaveTextContent('not enough space');
    expect(onChange).not.toHaveBeenCalled();
    tap(background, point(340, 380));
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange.mock.calls[0][1].node.position).toEqual({ x: -0, y: 240 });
    update({ format: 'desktop' });
    expect(view.scrollLeft).toBe(40);
    fireEvent.click(screen.getByLabelText('Undo'));
    expect(onChange.mock.calls[1][0]).toEqual(initial);
  });

  it('uses existing targets only with auto-create off, including after cancellation', () => {
    const { node, background, find, onChange, onNodeCreate } = setup({ autoCreate: false });
    tap(node);
    tap(screen.getByLabelText('Connect'));
    tap(background, point(350, 450));
    expect(onChange).not.toHaveBeenCalled();
    tap(screen.getByLabelText('Connect'));
    tap(find('[data-diagram-node="b"]'), point(640, 150));
    expect(onChange.mock.calls[0][1].type).toBe('connect');
    expect(onNodeCreate).not.toHaveBeenCalled();
  });

  it('stops edge scrolling on cancellation and never commits an outside drop', () => {
    const { port, onChange } = setup();
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(123);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    try {
      fireEvent.pointerDown(port, point(350, 220));
      fireEvent.pointerMove(port, point(8, 420));
      expect(raf).toHaveBeenCalled();
      fireEvent.pointerUp(port, point(-10, 420));
      expect(cancel).toHaveBeenCalledWith(123);
      expect(onChange).not.toHaveBeenCalled();
    } finally { raf.mockRestore(); cancel.mockRestore(); }
  });
});
