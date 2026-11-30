import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { useKitT } from '../../i18n';
import type { SurfaceTone } from '../../theme/Theme';
import './inspector-resize.css';

/** Sizing for an inspector docked on the right of a component. */
export interface InspectorSizingProps {
  /** Inspector width in CSS pixels; defaults to the component's usual width. */
  inspectorWidth?: number;
  /** Allow resizing the docked inspector using its edge handle. @default false */
  inspectorResizable?: boolean;
  /** Smallest allowed inspector width in CSS pixels. @default 180 */
  inspectorMinWidth?: number;
  /** Largest allowed inspector width in CSS pixels; the host can impose a smaller limit. @default 900 */
  inspectorMaxWidth?: number;
  /** Reports a width change made with the resize handle. */
  onInspectorWidthChange?: (width: number) => void;
}

export function useInspectorResize({ inspectorWidth, inspectorMinWidth = 180, inspectorMaxWidth = 900, onInspectorWidthChange }: InspectorSizingProps, defaultWidth: number, hostRef?: RefObject<HTMLElement | null>) {
  const min = Number.isFinite(inspectorMinWidth) ? Math.max(1, inspectorMinWidth) : 180;
  const configuredMax = Number.isFinite(inspectorMaxWidth) ? Math.max(min, inspectorMaxWidth) : Math.max(min, 900);
  const [hostWidth, setHostWidth] = useState(0);
  const max = hostWidth ? Math.min(configuredMax, Math.max(min, hostWidth - 16)) : configuredMax;
  const clamp = (value: number) => Math.min(max, Math.max(min, value));
  const clampConfigured = (value: number) => Math.min(configuredMax, Math.max(min, value));
  const propWidth = Number.isFinite(inspectorWidth) ? inspectorWidth! : defaultWidth;
  const [value, setValue] = useState(() => clampConfigured(propWidth));
  const [dragging, setDragging] = useState(false);
  const valueRef = useRef(value);
  valueRef.current = clamp(value);
  const drag = useRef<{ pointer: number; x: number; width: number; cursor: string; userSelect: string } | null>(null);
  useEffect(() => { if (!drag.current) setValue(clampConfigured(propWidth)); }, [propWidth, min, configuredMax]);
  useEffect(() => {
    const host = hostRef?.current;
    if (!host) return;
    const measure = () => { const width = host.getBoundingClientRect().width; if (width > 0) setHostWidth(width); };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [hostRef]);
  const stop = () => {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    document.body.style.cursor = current.cursor;
    document.body.style.userSelect = current.userSelect;
    setDragging(false);
  };
  useEffect(() => () => {
    if (drag.current) { document.body.style.cursor = drag.current.cursor; document.body.style.userSelect = drag.current.userSelect; drag.current = null; }
  }, []);
  const setWidth = (next: number) => {
    const clamped = clamp(next);
    if (clamped === valueRef.current) return;
    valueRef.current = clamped;
    setValue(clamped);
    onInspectorWidthChange?.(clamped);
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault(); event.stopPropagation();
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, x: event.clientX, width: valueRef.current, cursor: document.body.style.cursor, userSelect: document.body.style.userSelect };
    document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none'; setDragging(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => { const current = drag.current; if (current && current.pointer === event.pointerId) setWidth(current.width + current.x - event.clientX); };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => { if (drag.current?.pointer !== event.pointerId) return; stop(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.key === 'ArrowLeft' ? valueRef.current + 20 : event.key === 'ArrowRight' ? valueRef.current - 20 : event.key === 'Home' ? min : event.key === 'End' ? max : undefined;
    if (target === undefined) return;
    event.preventDefault(); event.stopPropagation(); setWidth(target);
  };
  return { width: clamp(value), min, max, dragging, onPointerDown, onPointerMove, onPointerUp, onPointerCancel: stop, onLostPointerCapture: stop, onKeyDown };
}

export function InspectorResizeHandle({ resize, tone = 'none' }: { resize: ReturnType<typeof useInspectorResize>; tone?: SurfaceTone }) {
  const t = useKitT();
  const cancel = useRef(resize.onPointerCancel);
  cancel.current = resize.onPointerCancel;
  useEffect(() => () => cancel.current(), []);
  const shade = tone === 'none' ? 'neutral' : tone;
  // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- ARIA 1.2 resizable separator: this div is the drag/keyboard resize target itself (WCAG 2.1.1); a button element here would conflict (interactive element with a non-interactive role)
  return <div data-inspector-resize data-resizing={resize.dragging || undefined} role="separator" aria-label={t('kit.sidepanel.resize')} aria-orientation="vertical" aria-valuenow={resize.width} aria-valuemin={resize.min} aria-valuemax={resize.max} tabIndex={0}
    onPointerDown={resize.onPointerDown} onPointerMove={resize.onPointerMove} onPointerUp={resize.onPointerUp} onPointerCancel={resize.onPointerCancel} onLostPointerCapture={resize.onLostPointerCapture} onKeyDown={resize.onKeyDown}
    className="cj-inspector-resize" style={{ touchAction: 'none', '--inspector-resize-idle': `var(--color-${shade}-400)`, '--inspector-resize-active': `var(--color-${shade}-500)` } as CSSProperties}>
    <span aria-hidden="true" data-inspector-resize-track className="cj-inspector-resize-track" />
    <span aria-hidden="true" data-inspector-resize-active-track className="cj-inspector-resize-pill" />
  </div>;
}
