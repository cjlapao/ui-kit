import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

interface Options {
  /**
   * `false` measures nothing: no style write, no listener, no observer. The
   * caller's untouched render stays the render it always was.
   */
  active: boolean;
  /** Row floor — the smallest the field may be, content or not. */
  minRows: number;
  /** Row ceiling. `0` leaves it uncapped (the `KeyValueArrayField` idiom). */
  maxRows: number;
  /**
   * Values that change the measured text or the box it wears (value,
   * floor, cap, size, variant). Keep the length stable.
   */
  deps: readonly unknown[];
}

/**
 * Fallback when the computed style says nothing — jsdom, or an element no
 * layout has ever run for. The ratio is Tailwind's own (`text-sm` is
 * `0.875rem/1.25rem` ⇒ 1.5 on every rung the kit ships).
 */
const LINE_HEIGHT_RATIO = 1.5;
const FALLBACK_FONT_PX = 16;

/** A computed length in px, or 0 for `""`/`normal`/anything unparsable. */
const px = (value: string | null | undefined): number => {
  const parsed = Number.parseFloat(value ?? "");
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Keep a `<textarea>`'s height equal to its content, between a row floor and
 * a row ceiling — the technique the `Chat.tsx` composer runs ad hoc
 * (`height = "auto"` → read `scrollHeight` → write it back), with the padding
 * arithmetic done where `sizeTokens.padding` is known instead of guessed at
 * the mount.
 *
 * The write is imperative on purpose: React keeps owning the caller's `style`
 * prop, and a caller who passes `style={{ height }}` while asking to
 * auto-grow gets it re-clamped at every measure — `autoGrow` means the kit
 * owns the height.
 *
 * Every trigger is a bug rather than a flourish: the layout effect catches a
 * value changed from outside (prefill, undo, a page holding the text), the
 * `input`/`compositionend` listeners catch the uncontrolled keystroke that
 * re-renders nothing (and measure once per IME session, not per candidate
 * glyph), and the observer catches the width changing under a constant value
 * — a sidebar collapsing, or a field that mounted hidden and measured 0.
 * A missing `ResizeObserver` (jsdom, an old WebView) degrades to the layout
 * effect, as `useScrollOverflow` already does; there `scrollHeight` is 0, so
 * the clamp lands exactly on the floor — the "starts like an input" state,
 * deterministically.
 */
export function useAutoGrow(
  ref: RefObject<HTMLTextAreaElement | null>,
  { active, minRows, maxRows, deps }: Options,
): void {
  const latest = useRef({ active, minRows, maxRows });
  useLayoutEffect(() => {
    latest.current = { active, minRows, maxRows };
  });

  const measureRef = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const measure = () => {
      const el = ref.current;
      const state = latest.current;
      if (!el || !state.active) return;
      const cs = getComputedStyle(el);
      const font = px(cs.fontSize) || FALLBACK_FONT_PX;
      const lineHeight = px(cs.lineHeight) || font * LINE_HEIGHT_RATIO;
      const border = px(cs.borderTopWidth) + px(cs.borderBottomWidth);
      // Border-box maths: `scrollHeight` counts the padding but not the
      // border (preflight makes every element `box-sizing: border-box`), and
      // the `height` we write must count both.
      const extra =
        px(cs.paddingTop) + px(cs.paddingBottom) + border;
      el.style.height = "auto";
      const want = el.scrollHeight + border;
      const floor = state.minRows * lineHeight + extra;
      const ceiling =
        state.maxRows > 0 ? state.maxRows * lineHeight + extra : Infinity;
      el.style.height = `${Math.min(Math.max(want, floor), ceiling)}px`;
      el.style.overflowY = want > ceiling ? "auto" : "hidden";
    };
    measureRef.current = measure;
    measure();
    // `deps` is the caller's content fingerprint, spread per the hook contract.
  }, [active, ref, ...deps]);

  useEffect(() => {
    if (!active) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    const run = () => measureRef.current();
    run();
    el.addEventListener("input", run);
    el.addEventListener("compositionend", run);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(run);
      observer.observe(el);
    }
    return () => {
      el.removeEventListener("input", run);
      el.removeEventListener("compositionend", run);
      observer?.disconnect();
    };
  }, [active, ref]);
}
