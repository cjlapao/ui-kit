import {
  useCallback,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";

/**
 * The kit's own scrollbar format, extracted from `ScrollArea` so any internal
 * part that hides a native bar and draws its own wears exactly the same
 * thumb: the same `w-2.5` lane with its `p-[3px]` grip, the same neutral
 * pill that brightens on hover, the same fade-in bar. `ScrollArea` imports
 * these strings; so does `Textarea`'s measured overflow bar. It is an
 * internal module on purpose — a second scrollbar component is not the
 * public surface; the public scrollbar is `ScrollArea` itself.
 */

/** Hides the UA scrollbar without stopping the scrolling: wheel, touch and
 *  keyboard all keep working exactly as browsers do. Applied only while a
 *  kit bar stands in for it. */
export const HIDE_NATIVE =
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden";

/** The smallest a thumb ever gets, so it stays grabbable on huge content. */
export const MIN_THUMB = 24;

export const BAR_BASE =
  "absolute select-none touch-none opacity-100 transition-opacity duration-200 ease-out data-[state=hidden]:pointer-events-none data-[state=hidden]:opacity-0";

export const THUMB_BASE =
  "absolute left-0 top-0 cursor-grab rounded-full bg-neutral-300 transition-colors active:cursor-grabbing dark:bg-neutral-600 hover:bg-neutral-400 dark:hover:bg-neutral-500";

export interface ThumbMetrics {
  size: number;
  offset: number;
  /** 0..1 position, for `aria-valuenow`. */
  ratio: number;
}

export const FITTING_THUMB: ThumbMetrics = { size: 0, offset: 0, ratio: 0 };

/** Same metrics ⇒ same thumb. Object identity is the render signal. */
export const sameMetrics = (a: ThumbMetrics, b: ThumbMetrics) =>
  a.size === b.size && a.offset === b.offset && a.ratio === b.ratio;

/**
 * Measure a real (non-virtual) scrollable element into thumb metrics. The
 * `ScrollArea` arithmetic, unchanged: the thumb is the visible fraction of
 * the track, never smaller than `MIN_THUMB`, offset along the remaining
 * travel by the scroll position. A missing track falls back to the scroller
 * size — the frame before the bar's own track exists.
 */
export const thumbMetrics = (
  scroller: HTMLElement,
  track: HTMLElement | null,
  axis: "x" | "y",
): ThumbMetrics => {
  const viewportSize =
    axis === "y" ? scroller.clientHeight : scroller.clientWidth;
  const contentSize =
    axis === "y" ? scroller.scrollHeight : scroller.scrollWidth;
  const trackSize =
    (track
      ? axis === "y"
        ? track.clientHeight
        : track.clientWidth
      : viewportSize) || 1;
  const scrollable = contentSize - viewportSize;
  if (scrollable <= 1) return FITTING_THUMB;
  const size = Math.max(MIN_THUMB, (viewportSize / contentSize) * trackSize);
  const position = axis === "y" ? scroller.scrollTop : scroller.scrollLeft;
  return {
    size,
    offset: (position / scrollable) * (trackSize - size),
    ratio: position / scrollable,
  };
};

/**
 * Pointer-drag a thumb that scrolls a real element — the `ScrollArea` drag
 * trio's native path, as a hook: grab the thumb, and every pointer move
 * writes the scroller's own `scrollTop`/`scrollLeft`, so the scrolling stays
 * completely the browser's (the scroll event then moves the thumb through
 * the host's own listener). The ratio is taken at grab time from the live
 * travel, exactly as `ScrollArea` does; a virtual axis has its own story and
 * stays with `ScrollArea`.
 */
export const useThumbDrag = (
  scrollerRef: { current: HTMLElement | null },
  trackRef: { current: HTMLElement | null },
  axis: "x" | "y",
) => {
  const dragging = useRef<{
    pointer: number;
    scroll: number;
    ratio: number;
  } | null>(null);

  const startDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const track = trackRef.current;
      const metrics = thumbMetrics(scroller, track, axis);
      const travel =
        (track
          ? axis === "y"
            ? track.clientHeight
            : track.clientWidth
          : 0) - metrics.size;
      const scrollable =
        (axis === "y" ? scroller.scrollHeight : scroller.scrollWidth) -
        (axis === "y" ? scroller.clientHeight : scroller.clientWidth);
      dragging.current = {
        pointer: axis === "y" ? event.clientY : event.clientX,
        scroll: axis === "y" ? scroller.scrollTop : scroller.scrollLeft,
        ratio: travel > 0 ? scrollable / travel : 0,
      };
    },
    [scrollerRef, trackRef, axis],
  );

  const moveDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragging.current;
      const scroller = scrollerRef.current;
      if (!drag || !scroller) return;
      const pointer = axis === "y" ? event.clientY : event.clientX;
      const delta = (pointer - drag.pointer) * drag.ratio;
      if (axis === "y") scroller.scrollTop = drag.scroll + delta;
      else scroller.scrollLeft = drag.scroll + delta;
    },
    [scrollerRef, axis],
  );

  const endDrag = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  }, []);

  return { startDrag, moveDrag, endDrag };
};
