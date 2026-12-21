import { useEffect, useRef, type MouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

type Point = { x: number; y: number };
type Pinch = Point & { distance: number };
type MovePinch = (current: Pinch) => void;

function measurePair(contacts: Map<number, Point | null>) {
  const [a, b] = contacts.values();
  if (!a || !b) return null;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
}

/** A pair takes ownership from the current edit. Neither finger can start
 * another gesture until all contacts have lifted. */
export function useDiagramPointer(
  cancel: () => void,
  canvas: RefObject<HTMLElement | null>,
  startPinch?: (start: Pinch) => MovePinch | undefined,
) {
  const owner = useRef<{ id: number; target: Element } | null>(null);
  // Keep excluded touches in the count so they cannot join a later pair.
  const contacts = useRef(new Map<number, Point | null>());
  const pinch = useRef<{ target: Element; move: MovePinch } | null>(null);
  const blocked = useRef(false);
  const input = useRef('');
  const consumed = useRef<Element | null>(null);

  function release() {
    const current = owner.current;
    owner.current = null;
    if (current?.target.hasPointerCapture?.(current.id)) current.target.releasePointerCapture(current.id);
  }
  function endPinch() {
    const current = pinch.current;
    if (!current) return;
    pinch.current = null;
    for (const id of contacts.current.keys()) {
      if (current.target.hasPointerCapture?.(id)) current.target.releasePointerCapture(id);
    }
  }
  function reset() {
    endPinch();
    if (owner.current) consumed.current = owner.current.target;
    release();
    cancel();
  }
  function capture(event: ReactPointerEvent) {
    if (owner.current || blocked.current) return false;
    const target = event.currentTarget;
    target.setPointerCapture?.(event.pointerId);
    owner.current = { id: event.pointerId, target };
    return true;
  }
  function trackTouch(event: ReactPointerEvent) {
    const surface = canvas.current;
    const eligible = startPinch && surface && event.target instanceof Element && surface.contains(event.target)
      && !event.target.closest('[data-no-drag], [data-diagram-port-kind], [data-diagram-node] button, a, input, select, textarea, [contenteditable]');
    contacts.current.set(event.pointerId, eligible ? { x: event.clientX, y: event.clientY } : null);
    if (contacts.current.size < 2) return;

    // A third finger or a replacement for a lifted finger cannot restart a pinch.
    const start = !blocked.current && measurePair(contacts.current);
    blocked.current = true;
    reset();
    if (!start || !start.distance || !surface) return;
    const move = startPinch?.(start);
    if (!move) return;
    consumed.current = surface;
    pinch.current = { target: surface, move };
    for (const id of contacts.current.keys()) surface.setPointerCapture?.(id);
  }
  // A cancelled or detached capture may finish outside the component.
  useEffect(() => {
    const lift = (event: PointerEvent) => {
      if (contacts.current.has(event.pointerId)) endPinch();
      contacts.current.delete(event.pointerId);
      if (!contacts.current.size) blocked.current = false;
    };
    document.addEventListener('pointerup', lift, true);
    document.addEventListener('pointercancel', lift, true);
    return () => {
      document.removeEventListener('pointerup', lift, true);
      document.removeEventListener('pointercancel', lift, true);
      endPinch();
      release();
    };
  }, []);

  const handlers = {
    onPointerDownCapture(event: ReactPointerEvent) {
      if (event.pointerType === 'touch') trackTouch(event);
      if (blocked.current || owner.current) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      consumed.current = null;
      input.current = event.pointerType;
    },
    onPointerMoveCapture(event: ReactPointerEvent) {
      const contact = contacts.current.get(event.pointerId);
      if (!contact) return;
      contact.x = event.clientX;
      contact.y = event.clientY;
      if (!pinch.current) return;
      const current = measurePair(contacts.current);
      if (current) pinch.current.move(current);
      event.stopPropagation();
    },
    onPointerCancelCapture(event: ReactPointerEvent) {
      if (owner.current?.id === event.pointerId) reset();
    },
    onLostPointerCaptureCapture(event: ReactPointerEvent) {
      if (pinch.current?.target === event.target && contacts.current.has(event.pointerId)) endPinch();
      if (owner.current?.id === event.pointerId && owner.current.target === event.target) reset();
    },
    onClickCapture(event: MouseEvent) {
      const target = consumed.current;
      if (blocked.current || (target && target.contains(event.target as Node))) {
        if (!blocked.current) consumed.current = null;
        event.preventDefault();
        event.stopPropagation();
      }
    },
    onKeyDownCapture() {
      input.current = '';
      consumed.current = null;
    },
  };
  return { handlers, capture, reset, input, release, consume(target: Element) { consumed.current = target; } };
}
