import { useEffect, useRef, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';

/** One capture owner for canvas edits. A second finger cancels the edit and
 * neither contact can start a new gesture until both have lifted. */
export function useDiagramPointer(cancel: () => void) {
  const owner = useRef<{ id: number; target: Element } | null>(null);
  const contacts = useRef(new Set<number>());
  const blocked = useRef(false);
  const input = useRef('');
  const consumed = useRef<Element | null>(null);

  function release() {
    const current = owner.current;
    owner.current = null;
    if (current?.target.hasPointerCapture?.(current.id)) current.target.releasePointerCapture(current.id);
  }
  function reset() {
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
  // A cancelled or detached capture may finish outside the component.
  useEffect(() => {
    const lift = (event: PointerEvent) => {
      contacts.current.delete(event.pointerId);
      if (!contacts.current.size) blocked.current = false;
    };
    document.addEventListener('pointerup', lift, true);
    document.addEventListener('pointercancel', lift, true);
    return () => {
      document.removeEventListener('pointerup', lift, true);
      document.removeEventListener('pointercancel', lift, true);
      release();
    };
  }, []);

  const handlers = {
    onPointerDownCapture(event: ReactPointerEvent) {
      if (event.pointerType === 'touch') {
        contacts.current.add(event.pointerId);
        if (contacts.current.size > 1) {
          blocked.current = true;
          reset();
        }
      }
      if (blocked.current || owner.current) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      consumed.current = null;
      input.current = event.pointerType;
    },
    onPointerCancelCapture(event: ReactPointerEvent) {
      if (owner.current?.id === event.pointerId) reset();
    },
    onLostPointerCaptureCapture(event: ReactPointerEvent) {
      if (owner.current?.id === event.pointerId && owner.current.target === event.target) reset();
    },
    onClickCapture(event: MouseEvent) {
      const target = consumed.current;
      if (blocked.current || (target && target.contains(event.target as Node))) {
        consumed.current = null;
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
