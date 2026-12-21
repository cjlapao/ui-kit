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
  const canvas = find('[data-diagram-grid]').parentElement!;
  canvas.getBoundingClientRect = () => new DOMRect(-view.scrollLeft, -view.scrollTop, 1400, 900);
  const node = find('[data-diagram-node="a"]');
  const port = find('[data-diagram-port-node="a"][data-diagram-port="bottom"]');
  const background = screen.getByLabelText('Clear diagram selection');
  for (const el of [node, port, background, canvas].filter(Boolean)) {
    el.setPointerCapture = vi.fn();
    el.hasPointerCapture = () => true;
    el.releasePointerCapture = vi.fn();
  }
  return { node, port, background, canvas, find, view, onChange, onConnect, onNodeCreate, unmount,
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
  it('keeps the right connector against the card and clear of the resize target on a phone', () => {
    const { node, find } = setup({ format: 'mobile' });
    tap(node);
    const right = find('[data-diagram-port-node="a"][data-diagram-port="right"]');
    const resize = find('[data-diagram-resize="a"]');
    expect(parseFloat(right.style.left) + 22).toBe(parseFloat(node.style.left) + parseFloat(node.style.width));
    expect(parseFloat(resize.style.top) - parseFloat(right.style.top)).toBeGreaterThanOrEqual(44);
  });
  it('restores desktop hover and click-to-cancel after a pen selection', () => {
    const { node, port, background, onChange } = setup();
    tap(node, point(350, 140, 1, 'pen'));
    expect(port.style.width).toBe('44px');
    tap(node, point(350, 140, 2, 'mouse'));
    expect(port.style.width).toBe('16px');
    fireEvent.pointerEnter(node);
    expect(port.style.opacity).toBe('1');
    tap(port, point(390, 216, 2, 'mouse'));
    tap(background, point(410, 420, 2, 'mouse'));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Connect')).toBeDisabled();
  });
  it.each(['drag', 'tap'])('resolves a zoomed %s exactly once while waiting for the controlled graph', method => {
    const request = vi.fn();
    const { node, port, background, view, onConnect, onNodeCreate, update, find } = setup({ format: 'tablet', onChange: request });
    fireEvent.click(screen.getByLabelText('Zoom out'));
    view.scrollLeft = 40;
    view.scrollTop = 36;
    tap(node, point(272, 106));
    expect(parseFloat(port.style.width) * .8).toBeCloseTo(44);
    const end = point(288, 300);
    if (method === 'drag') {
      fireEvent.pointerDown(port, point(272, 137));
      fireEvent.pointerMove(port, end);
      fireEvent.pointerUp(port, end);
      fireEvent.click(port);
    } else {
      tap(port, point(272, 137));
      tap(background, end);
    }
    expect(screen.queryByText('Cancel')).toBeNull();
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][1]).toMatchObject({ type: 'create', node: { position: { x: 20, y: 240 } } });
    expect(request.mock.invocationCallOrder[0]).toBeLessThan(onConnect.mock.invocationCallOrder[0]);
    expect(onConnect.mock.invocationCallOrder[0]).toBeLessThan(onNodeCreate.mock.invocationCallOrder[0]);
    update({ graph: request.mock.calls[0][0] });
    expect(find('[data-diagram-resize]')).toHaveAttribute('data-diagram-resize', request.mock.calls[0][1].node.id);
    expect(request).toHaveBeenCalledOnce();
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

describe('two-finger navigation', () => {
  it.each(['mobile', 'tablet'] as const)('anchors the moving midpoint after a pan in %s', format => {
    const onViewportChange = vi.fn();
    const { view, background, canvas, onChange } = setup({ format, onViewportChange });
    view.getBoundingClientRect = () => new DOMRect(30, 20, 480, 300);
    fireEvent.pointerDown(background, point(180, 150));
    fireEvent.pointerMove(background, point(130, 120));
    expect(view.scrollLeft).toBe(50);
    fireEvent.pointerDown(background, point(230, 120, 2));
    fireEvent.pointerMove(canvas, point(280, 120, 2));
    // (50 + 150, 30 + 100) * 1.5 - (175, 100)
    expect(onViewportChange).toHaveBeenLastCalledWith({ zoom: 1.5, x: 125, y: 95 });
    fireEvent.pointerMove(canvas, point(110, 100));
    fireEvent.pointerMove(canvas, point(260, 100, 2));
    expect(view.scrollLeft).toBeCloseTo(145);
    expect(view.scrollTop).toBeCloseTo(115);
    fireEvent.pointerUp(canvas, point(110, 100));
    fireEvent.pointerMove(canvas, point(80, 80, 2));
    fireEvent.pointerUp(canvas, point(80, 80, 2));
    expect(canvas.style.transform).toBe('scale(1.5)');
    expect(view.scrollLeft).toBeCloseTo(145);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('clamps zoom, pans at the limit and pauses following in read-only mode', () => {
    const onFollowModeChange = vi.fn();
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    try {
      const { canvas, node, background, view } = setup({ format: 'tablet', readOnly: true, defaultFollowMode: 'following', onFollowModeChange });
      view.scrollLeft = 250;
      fireEvent.pointerDown(node, point(100, 150));
      fireEvent.pointerDown(background, point(200, 150, 2));
      fireEvent.pointerMove(canvas, point(350, 150, 2));
      expect(canvas.style.transform).toBe('scale(2)');
      // The camera inset stays at 200 screen pixels throughout.
      expect(view.scrollLeft).toBe(375);
      fireEvent.pointerMove(canvas, point(400, 150, 2));
      expect(view.scrollLeft).toBe(350);
      fireEvent.pointerMove(canvas, point(104, 150, 2));
      expect(canvas.style.transform).toBe('scale(0.1)');
      expect(onFollowModeChange).toHaveBeenCalledExactlyOnceWith('paused');
    } finally { width.mockRestore(); }
  });

  it('abandons a connector drag, ignores trailing clicks and allows a fresh placement', () => {
    const { canvas, port, node, background, find, onChange } = setup({ format: 'mobile' });
    tap(node);
    fireEvent.pointerDown(port, point(380, 220));
    fireEvent.pointerMove(port, point(380, 420));
    expect(find('[data-diagram-create-preview]')).toBeTruthy();
    fireEvent.pointerDown(background, point(480, 420, 2));
    expect(find('[data-diagram-create-preview]')).toBeNull();
    fireEvent.lostPointerCapture(port, point(380, 420));
    fireEvent.pointerMove(canvas, point(530, 420, 2));
    expect(canvas.style.transform).toBe('scale(1.5)');
    fireEvent.pointerUp(background, point(530, 420, 2));
    fireEvent.click(background, { detail: 1 });
    fireEvent.pointerUp(port, point(380, 420));
    fireEvent.click(port, { detail: 1 });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByText('Cancel')).toBeNull();
    expect(find('[data-diagram-resize="a"]')).toBeTruthy();
    tap(port);
    expect(screen.getByText('Cancel')).toBeVisible();
  });

  it('requires both fingers to lift and starts the next pinch at the current scale', () => {
    const { canvas, node, port, background, onChange } = setup({ format: 'mobile' });
    tap(node);
    tap(port);
    fireEvent.pointerDown(background, point(100, 300));
    fireEvent.pointerDown(background, point(200, 300, 2));
    expect(screen.queryByText('Cancel')).toBeNull();
    expect(canvas.setPointerCapture).toHaveBeenCalledWith(1);
    expect(canvas.setPointerCapture).toHaveBeenCalledWith(2);
    fireEvent.pointerMove(canvas, point(250, 300, 2));
    fireEvent.pointerUp(canvas, point(250, 300, 2));
    expect(canvas.releasePointerCapture).toHaveBeenCalledWith(1);
    fireEvent.pointerDown(background, point(200, 300, 3));
    fireEvent.pointerMove(canvas, point(150, 300, 3));
    expect(canvas.style.transform).toBe('scale(1.5)');
    fireEvent.pointerUp(document, point(100, 300));
    fireEvent.pointerUp(document, point(150, 300, 3));
    fireEvent.pointerDown(background, point(100, 300, 4));
    fireEvent.pointerDown(background, point(200, 300, 5));
    fireEvent.pointerMove(canvas, point(150, 300, 5));
    expect(canvas.style.transform).toBe('scale(0.75)');
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(['cancel', 'lost', 'third', 'graph', 'format', 'disabled', 'loading'] as const)(
    'ends the pinch on %s and waits for fresh contacts', reason => {
      const { background, canvas, update, onChange } = setup({ format: 'tablet' });
      fireEvent.pointerDown(background, point(100, 100));
      fireEvent.pointerDown(background, point(200, 100, 2));
      fireEvent.pointerMove(canvas, point(250, 100, 2));
      expect(canvas.style.transform).toBe('scale(1.5)');
      switch (reason) {
        case 'cancel': fireEvent.pointerCancel(canvas, point(100, 100)); break;
        case 'lost': fireEvent.lostPointerCapture(canvas, point(100, 100)); break;
        case 'third': fireEvent.pointerDown(background, point(200, 300, 3)); break;
        case 'graph': update({ graph: { ...initial } }); break;
        case 'format': update({ format: 'mobile' }); break;
        default: update({ [reason]: true });
      }
      fireEvent.pointerMove(canvas, point(300, 100, 2));
      fireEvent.pointerUp(document, point(100, 100));
      fireEvent.pointerUp(document, point(250, 100, 2));
      fireEvent.pointerUp(document, point(200, 300, 3));
      expect(canvas.style.transform).toBe('scale(1.5)');
      expect(onChange).not.toHaveBeenCalled();
    });

  it.each(['desktop', 'disabled', 'toolbar', 'embedded', 'coincident', 'pen'] as const)(
    'ignores ineligible contacts (%s)', reason => {
      const { background, canvas } = setup({
        format: reason === 'desktop' ? 'desktop' : 'mobile', disabled: reason === 'disabled',
        renderNodeBody: node => <input aria-label={node.title} />,
      });
      const target = reason === 'toolbar' ? screen.getByLabelText('Zoom in')
        : reason === 'embedded' ? screen.getByLabelText('Start') : background;
      fireEvent.pointerDown(target, point(100, 100));
      fireEvent.pointerDown(background, point(reason === 'coincident' ? 100 : 200, 100, 2, reason === 'pen' ? 'pen' : 'touch'));
      fireEvent.pointerMove(background, point(250, 100, 2));
      expect(canvas.style.transform).toBe('scale(1)');
    });
});

describe('node reselection', () => {
  it('selects with handles first, then opens the mobile inspector on another press', () => {
    const onNodeClick = vi.fn(), onNodeReselect = vi.fn(), onNodeEdit = vi.fn();
    const renderInspectorBody = vi.fn(() => <span>Step details</span>);
    const { node, background, port, find } = setup({ format: 'mobile', inspector: true,
      onNodeClick, onNodeReselect, onNodeEdit, renderInspectorBody });
    const dock = find('.cj-network-graph__inspector');
    tap(node);
    expect(port.style.pointerEvents).toBe('auto');
    expect(dock).toHaveAttribute('aria-hidden', 'true');
    expect(renderInspectorBody).not.toHaveBeenCalled();
    expect(onNodeClick).toHaveBeenCalledOnce();
    expect(onNodeReselect).not.toHaveBeenCalled();
    fireEvent.pointerDown(background, point(200, 300));
    fireEvent.pointerMove(background, point(140, 250));
    fireEvent.pointerUp(background, point(140, 250));
    fireEvent.click(background);
    tap(node);
    expect(onNodeClick).toHaveBeenCalledTimes(2);
    expect(onNodeReselect).toHaveBeenCalledExactlyOnceWith(initial.nodes[0]);
    expect(onNodeClick.mock.invocationCallOrder[1]).toBeLessThan(onNodeReselect.mock.invocationCallOrder[0]);
    expect(dock).not.toHaveAttribute('aria-hidden');
    expect(screen.getByText('Step details')).toBeVisible();
    fireEvent.doubleClick(node);
    expect(onNodeEdit).not.toHaveBeenCalled();
    tap(find('[data-diagram-node="b"]'));
    expect(dock).toHaveAttribute('aria-hidden', 'true');
    tap(node);
    tap(background);
    tap(node);
    expect(onNodeReselect).toHaveBeenCalledOnce();
    expect(dock).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps the inspector closed while adding a connected step on mobile', () => {
    const onNodeReselect = vi.fn();
    const { node, port, background, find, onChange } = setup({ format: 'mobile', inspector: true, onNodeReselect });
    tap(node);
    tap(port);
    tap(background, point(380, 420));
    expect(onChange).toHaveBeenCalledOnce();
    expect(onNodeReselect).not.toHaveBeenCalled();
    expect(find('.cj-network-graph__inspector')).toHaveAttribute('aria-hidden', 'true');
    const created = onChange.mock.calls[0][1].node;
    tap(find('[data-diagram-node="' + created.id + '"]'));
    expect(onNodeReselect).toHaveBeenCalledWith(expect.objectContaining({ id: created.id }));
    expect(find('.cj-network-graph__inspector')).not.toHaveAttribute('aria-hidden');
  });

  it('supports an external inspector and ignores connection targeting', () => {
    const onNodeReselect = vi.fn(), onNodeClick = vi.fn();
    const { node, port } = setup({ format: 'mobile', onNodeReselect, onNodeClick });
    tap(node);
    tap(port);
    tap(node);
    expect(onNodeClick).toHaveBeenCalledTimes(2);
    expect(onNodeReselect).not.toHaveBeenCalled();
    tap(screen.getByText('Cancel'));
    tap(node);
    expect(onNodeReselect).toHaveBeenCalledOnce();
  });

  it.each(['desktop', 'tablet', 'mobile'] as const)('supports read-only keyboard activation in %s', format => {
    const onNodeReselect = vi.fn(), onNodeEdit = vi.fn();
    const { node, find } = setup({ format, inspector: true, readOnly: true, onNodeReselect, onNodeEdit });
    const dock = find('.cj-network-graph__inspector');
    fireEvent.keyDown(node, { key: 'Enter' });
    expect(dock.hasAttribute('aria-hidden')).toBe(format === 'mobile');
    expect(onNodeReselect).not.toHaveBeenCalled();
    fireEvent.keyDown(node, { key: ' ' });
    expect(dock).not.toHaveAttribute('aria-hidden');
    expect(onNodeReselect).toHaveBeenCalledOnce();
    fireEvent.doubleClick(node);
    expect(onNodeEdit).toHaveBeenCalledTimes(format === 'mobile' ? 0 : 1);
  });
});
