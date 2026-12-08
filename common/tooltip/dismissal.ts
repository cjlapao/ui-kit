/**
 * The dismissal net shared by both kits' `TooltipWrapper`.
 *
 * A tooltip is dismissed by its trigger's `mouseleave`/`blur` — but those
 * events are exactly what the browser stops delivering: an alt-tab while the
 * pointer sits on the trigger fires no `mouseleave` (an inactive window gets
 * no mouse events) and no `blur` (the trigger *stays* the focused element;
 * only the window blurs). Same for a click that disables the trigger before
 * the pointer leaves it, a press that drags out and releases, a tap whose
 * synthetic leave never arrives. Each case strands a tip over content it no
 * longer belongs to.
 *
 * So while a tip is pending-or-visible, the wrappers attach this net: a small
 * set of capture-phase window/document listeners that dismiss it no matter
 * what the event stream does. It is deliberately *not* the inverse — it
 * never calls `preventDefault`; it cancels the tip, never the user's click.
 *
 * Framework-agnostic (the `placement.ts` pattern): the wrappers answer the
 * net's three questions and react to its one callback.
 */

export type TooltipDismissReason =
  | "window-blur"
  | "hidden"
  | "escape"
  | "pointerdown"
  | "pointer-moved-away"
  | "anchor-gone"
  | "anchor-disabled";

export interface TooltipDismissalOptions {
  /** Live anchor, consulted per event — a cached rect is how stale tips were born. */
  getAnchor: () => Element | null;
  /**
   * Is the tip currently opened by a *hover* (rather than keyboard focus)?
   * Consulted at event time, so a focus-opened tip that gets hovered mid
   * flight starts being geometry-guarded, and a focus-only tip is left alone
   * while the pointer sits legitimately elsewhere.
   */
  isPointerOwned: () => boolean;
  onDismiss: (reason: TooltipDismissReason) => void;
  /** Slack around the anchor rect before a pointer escape counts. @default 4 */
  slop?: number;
}

export interface TooltipDismissal {
  /** Idempotent; SSR-safe no-op outside a browser. */
  attach(): void;
  /** Idempotent; also a no-op when never attached. */
  detach(): void;
}

/** `[disabled]` is only real on form controls, but an author's `aria-disabled` can land anywhere. */
const isDisabledForClicks = (anchor: Element): boolean =>
  anchor.matches('[disabled], [aria-disabled="true"]') ||
  !!anchor.querySelector('[disabled], [aria-disabled="true"]');

export const createTooltipDismissal = (
  options: TooltipDismissalOptions,
): TooltipDismissal => {
  const noop: TooltipDismissal = { attach: () => {}, detach: () => {} };
  if (typeof window === "undefined" || typeof document === "undefined") {
    return noop;
  }

  const { getAnchor, isPointerOwned, onDismiss } = options;
  const slop = options.slop ?? 4;
  // Where PointerEvent is missing (old engines, some test doubles), the
  // mouse events are the same stream the browser synthesises anyway.
  const supportsPointer = "PointerEvent" in window;
  const DOWN = supportsPointer ? "pointerdown" : "mousedown";
  const MOVE = supportsPointer ? "pointermove" : "mousemove";

  const onWindowBlur = () => onDismiss("window-blur");

  const onVisibility = () => {
    if (document.hidden) onDismiss("hidden");
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Esc") onDismiss("escape");
  };

  const onPointerDown = () => onDismiss("pointerdown");

  const onPointerMove = (e: MouseEvent) => {
    if (supportsPointer && (e as PointerEvent).pointerType === "touch") {
      return; // A tap's moves are not an escape signal; the pointerdown net owns touch.
    }
    const anchor = getAnchor();
    if (!anchor) return;
    // These two outrank the pointer-ownership gate: a removed or disabled
    // trigger ends the tip whether it was opened by hover or by focus.
    if (!anchor.isConnected) {
      onDismiss("anchor-gone");
      return;
    }
    if (isDisabledForClicks(anchor)) {
      onDismiss("anchor-disabled");
      return;
    }
    if (!isPointerOwned()) return;
    const { clientX, clientY } = e;
    if (typeof clientX !== "number" || typeof clientY !== "number") return;
    const r = anchor.getBoundingClientRect();
    if (
      clientX < r.left - slop ||
      clientX > r.right + slop ||
      clientY < r.top - slop ||
      clientY > r.bottom + slop
    ) {
      onDismiss("pointer-moved-away");
    }
  };

  // Same function identities for add and remove — that is the whole trick to
  // "detach truly detaches"; a closure per attach would leak listeners.
  const targets: Array<
    [EventTarget, string, EventListener, boolean | AddEventListenerOptions]
  > =
    [
      [window, "blur", onWindowBlur as EventListener, false],
      [document, "visibilitychange", onVisibility as EventListener, false],
      [document, "keydown", onKeyDown as EventListener, true],
      [window, DOWN, onPointerDown as EventListener, { capture: true, passive: true }],
      [window, MOVE, onPointerMove as EventListener, { capture: true, passive: true }],
    ];

  let attached = false;

  return {
    attach() {
      if (attached) return;
      attached = true;
      for (const [target, type, handler, opts] of targets) {
        target.addEventListener(type, handler, opts);
      }
    },
    detach() {
      if (!attached) return;
      attached = false;
      for (const [target, type, handler, opts] of targets) {
        target.removeEventListener(type, handler, opts);
      }
    },
  };
};
