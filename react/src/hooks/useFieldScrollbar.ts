import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  FITTING_THUMB,
  sameMetrics,
  thumbMetrics,
  type ThumbMetrics,
} from "../components/scrollbarKit";

/**
 * Does a field actually overflow, and where is its thumb? The measuring half
 * of `Textarea`'s overflow bar — the drawing half is the component's. Same
 * listening discipline as `useAutoGrow`, on the same element: a scroll event
 * moves the thumb, a `ResizeObserver` on the field catches every height
 * reflow (auto-grow clamping at `maxRows` included), `input`/`compositionend`
 * catch what a clamped field swallows while the reader types, and a layout
 * pass covers the frames where no event fires at all — a programmatic value
 * change, the mount, and jsdom, which has no observer and no layout.
 *
 * The measured element is shared, never stolen: the caller's ref callback
 * writes both its own target and this one.
 */
export interface FieldScrollbar {
  /** True only while the content genuinely overflows the box. */
  scrollable: boolean;
  /** The thumb's geometry — `FITTING_THUMB` while nothing overflows. */
  thumb: ThumbMetrics;
  /** Attach to the bar's track; absent while the bar is not mounted. */
  trackRef: { current: HTMLDivElement | null };
}

export const useFieldScrollbar = (
  targetRef: { current: HTMLElement | null },
  /** Cheap identity of the field's text — a new value re-measures. */
  measureKey?: unknown,
): FieldScrollbar => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrollable, setScrollable] = useState(false);
  const [thumb, setThumb] = useState<ThumbMetrics>(FITTING_THUMB);

  const measure = useCallback(() => {
    const el = targetRef.current;
    if (!el) return;
    const overflows = el.scrollHeight - el.clientHeight > 1;
    setScrollable((prev) => (prev === overflows ? prev : overflows));
    const next = overflows
      ? thumbMetrics(el, trackRef.current, "y")
      : FITTING_THUMB;
    setThumb((prev) => (sameMetrics(prev, next) ? prev : next));
  }, [targetRef]);

  // The events only exist once the element does; the ref object is stable,
  // so this subscription is built once — the `useAutoGrow` discipline.
  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    el.addEventListener("scroll", measure, { passive: true });
    el.addEventListener("input", measure);
    el.addEventListener("compositionend", measure);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(el);
    } else {
      window.addEventListener("resize", measure);
    }
    measure();
    return () => {
      el.removeEventListener("scroll", measure);
      el.removeEventListener("input", measure);
      el.removeEventListener("compositionend", measure);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, targetRef]);

  // A layout pass before every paint the field's world changed: the mount,
  // a text swap that fires no event, and — the one that matters — the frame
  // the track itself appears in, so the first painted bar already wears the
  // thumb sized by the real track rather than the mount-time fallback.
  useLayoutEffect(() => {
    measure();
  }, [measure, scrollable, measureKey]);

  return { scrollable, thumb, trackRef };
};
