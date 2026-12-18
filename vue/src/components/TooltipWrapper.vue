<script lang="ts">
import type {
  TooltipPosition,
} from "../../../common/tooltip/placement";
import type { TooltipVariant } from "../../../common/tooltip/tokens";

export type { TooltipPosition, TooltipVariant };

export interface TooltipWrapperProps {
  /** Tooltip text. When omitted no tooltip is shown but the child is rendered unchanged. */
  text?: string;
  /** Delay in ms before the tooltip appears. @default 1000 */
  delay?: number;
  /**
   * Preferred side. The tooltip flips to the opposite side, then to a
   * perpendicular one, when there is not enough room — so this is a
   * preference, not a guarantee. @default "top"
   */
  position?: TooltipPosition;
  /** How the tooltip is painted. @default "surface" */
  variant?: TooltipVariant;
  /** Gap between trigger and tooltip, in px. @default 8 */
  offset?: number;
  /** Minimum distance kept from every viewport edge, in px. @default 8 */
  margin?: number;
  /**
   * Keep the tooltip inside this element instead of the whole viewport — a
   * scroll container, a panel, a modal. It flips and clamps against *that*
   * edge, intersected with the viewport so it still never leaves the screen.
   */
  boundary?: HTMLElement | null;
  /**
   * Suppress the tooltip — it hides immediately if visible and cannot appear
   * while disabled. Use it while an overlapping surface the trigger owns (an
   * open Menu popup, say) should not be covered by a floating tip.
   */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
/**
 * Attaches a styled tooltip to the slot content without adding any wrapper
 * element to the DOM. The tooltip is teleported to `document.body` and
 * positioned with `position: fixed`, so it has zero impact on the child's
 * layout or spacing.
 *
 * Collision handling lives in `common/tooltip/placement.ts` — shared with the
 * React kit, and tested directly as geometry. It flips to the opposite side
 * when the preferred one has no room, falls back to a perpendicular side when
 * neither fits, clamps the box inside the viewport, and slides the caret so it
 * still points at the trigger after clamping.
 *
 * Dismissal does not rest on the trigger's `mouseleave`/`blur` alone — those
 * are precisely the events the browser stops delivering (an alt-tab fires
 * neither: no mouse events reach an inactive window, and the trigger stays the
 * focused element while only the *window* blurs). While the tip is pending or
 * visible, the shared `createTooltipDismissal` net watches window blur, tab
 * hidden, Escape, any `pointerdown`, the pointer's geometry against the live
 * anchor rect, and the anchor's own connected/disabled state — see
 * `common/tooltip/dismissal.ts`. Same semantics as the React kit, one module
 * behind both.
 *
 * The slot content is cloned rather than wrapped, so switching `text` between
 * undefined and a string never unmounts the child — important when the child
 * holds a ref (e.g. for truncation detection).
 */
import {
  cloneVNode,
  computed,
  isVNode,
  onUnmounted,
  ref,
  useSlots,
  watch,
  type VNodeChild,
} from "vue";
import classNames from "classnames";
import VNodeRenderer from "./internal/VNodeRenderer";
import {
  resolveTooltipPlacement,
  type TooltipPlacement,
} from "../../../common/tooltip/placement";
import {
  TOOLTIP_ARROW_BORDER,
  TOOLTIP_ARROW_EDGE,
  getTooltipVariantTokens,
} from "../../../common/tooltip/tokens";
import { anchorsOpenSurface } from "../../../common/tooltip/surface";
import { createTooltipDismissal } from "../../../common/tooltip/dismissal";

defineOptions({ name: "TooltipWrapper", inheritAttrs: false });

const props = withDefaults(defineProps<TooltipWrapperProps>(), {
  delay: 1000,
  position: "top",
  variant: "surface",
  offset: 8,
  margin: 8,
  disabled: false,
});

/**
 * How long a `mouseenter` is discounted after a touch press (a tap's
 * synthesised mouse sequence arrives up to ~300 ms after `pointerup`).
 * Tooltips are a pointer/keyboard affordance: a tap activates, never opens.
 */
const TOUCH_IGNORE_MS = 700;
/**
 * How long a `focus` is discounted after a press. A click focuses what it
 * pressed; that press just dismissed the tip through the net, so letting the
 * focus re-arm it would instantly re-open a tip under a pointer that has not
 * moved since.
 */
const PRESS_IGNORE_MS = 500;

const slots = useSlots();

let timer: ReturnType<typeof setTimeout> | null = null;
const tooltipRef = ref<HTMLDivElement | null>(null);
const visible = ref(false);
// `null` until measured, which is also the "not yet positioned, keep it
// hidden" signal — otherwise there is a one-frame flash at the wrong place
// near a viewport edge.
const placement = ref<TooltipPlacement | null>(null);
// The element the tip hangs off, kept live (the rect is only its geometry) so
// the net and the scroll re-measure can re-read where it actually is.
let anchorEl: Element | null = null;
let triggerRect: DOMRect | null = null;
// The two ways in, tracked apart: a mouse leaving a control must not dismiss
// a tooltip that keyboard focus legitimately owns, and vice versa.
const hover = ref(false);
const focus = ref(false);
// Timestamps behind TOUCH_IGNORE_MS / PRESS_IGNORE_MS below. `-Infinity`,
// not 0: `performance.now()` starts at 0 on a fresh page (and under fake
// timers), so a 0 initialisation would discount every hover in the first
// 700 ms of the page's life as a tap's synthetic mouse sequence.
let pressAt = -Infinity;
let touchAt = -Infinity;
let menuObserver: MutationObserver | null = null;

// The two paths that dismiss on their own (suppressed by the caller, or the
// surface the anchor owns just opened) have no pointer event behind them; the
// watcher below calls hide() for those.
const net = createTooltipDismissal({
  getAnchor: () => anchorEl,
  isPointerOwned: () => hover.value,
  onDismiss: (reason) => {
    // A pointer that wandered off the trigger ends only the hover claim;
    // a keyboard-held tip stays up. Every other reason is total.
    if (reason === "pointer-moved-away") clearHover();
    else hide();
  },
});

/** Attach the net while anything keeps the tip in flight; drop it otherwise. */
const syncNet = () => {
  if (timer !== null || hover.value || focus.value || visible.value) {
    net.attach();
  } else {
    net.detach();
  }
};

const hide = () => {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  visible.value = false;
  placement.value = null;
  stopMenuObserver();
  syncNet();
};

const clearHover = () => {
  hover.value = false;
  if (!focus.value) hide();
  else syncNet();
};

const clearFocus = () => {
  focus.value = false;
  if (!hover.value) hide();
  else syncNet();
};

const arm = (anchor: Element) => {
  // No text → no tooltip; the child's own handlers are preserved by
  // cloneVNode's prop merging, so they still fire. `disabled` blocks the tip
  // outright, so a trigger whose own surface (an open Menu popup) occupies the
  // space under it never gets covered by a floating box.
  if (!props.text || props.disabled) return;
  if (anchorsOpenSurface(anchor)) return;
  anchorEl = anchor;
  triggerRect = anchor.getBoundingClientRect();
  if (timer !== null || visible.value) {
    syncNet();
    return;
  }
  placement.value = null;
  timer = setTimeout(() => {
    timer = null;
    // Ask again at the end of the wait, not just at the start: during that
    // second the caller may have suppressed the tip or the menu this trigger
    // owns may have opened (React has re-checked both here from the start;
    // Vue checked neither, which is how a tip landed on top of popup rows).
    if (props.disabled || anchorsOpenSurface(anchorEl)) {
      syncNet();
      return;
    }
    visible.value = true;
  }, props.delay);
  syncNet();
};

const stopMenuObserver = () => {
  if (menuObserver) {
    menuObserver.disconnect();
    menuObserver = null;
  }
};

onUnmounted(() => {
  if (timer) clearTimeout(timer);
  net.detach();
  stopMenuObserver();
});

// Hide immediately when the text is removed, or when suppression flips on,
// while the tooltip is showing. The second half is the one that matters in
// practice: a Menu popup opening under the trigger, which the floating tip
// (teleported, z 9999) would otherwise sit on top of.
watch(
  () => [props.text, props.disabled] as const,
  ([text, disabled]) => {
    if (!text || disabled) hide();
  },
);

const measure = () => {
  const el = tooltipRef.value;
  // Live rect, not the show-time snapshot: the page can scroll or reflow
  // under an open tip, and re-placing from a stale rect is just a more
  // sophisticated way of getting stranded.
  const rect =
    anchorEl && anchorEl.isConnected
      ? anchorEl.getBoundingClientRect()
      : triggerRect;
  if (!el || !rect) return;
  const box = el.getBoundingClientRect();
  const bounds = props.boundary?.getBoundingClientRect();
  placement.value = resolveTooltipPlacement({
    trigger: rect,
    tooltip: { width: box.width, height: box.height },
    viewport: { width: window.innerWidth, height: window.innerHeight },
    boundary: bounds
      ? {
          left: bounds.left,
          top: bounds.top,
          width: bounds.width,
          height: bounds.height,
        }
      : undefined,
    preferred: props.position,
    offset: props.offset,
    margin: props.margin,
  });
};

// Measure once the tooltip is in the DOM. `flush: "post"` so the element
// exists; the `placement === null` guard settles it in one pass rather than
// looping on its own output.
watch(
  [visible, tooltipRef],
  () => {
    if (visible.value && placement.value === null) measure();
  },
  { flush: "post" },
);

// Re-place while open: the page can scroll or resize under an open tooltip,
// which used to leave it stranded at a stale position. While open, also watch
// the marker the Menu writes on its trigger (React has done this from the
// start; Vue never got it) instead of hoping for a mouseleave that never
// comes, because the cursor did stay on the trigger.
let frame = 0;
const schedule = () => {
  if (frame) cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    frame = 0;
    measure();
  });
};

watch(visible, (open) => {
  if (open) {
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    const anchor = anchorEl;
    if (anchor && anchorsOpenSurface(anchor)) {
      hide();
      return;
    }
    stopMenuObserver();
    if (anchor) {
      menuObserver = new MutationObserver(() => {
        if (anchorsOpenSurface(anchor)) hide();
      });
      menuObserver.observe(anchor, {
        attributes: true,
        attributeFilter: ["data-menu-open"],
        subtree: true,
      });
    }
  } else {
    if (frame) cancelAnimationFrame(frame);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule, true);
    stopMenuObserver();
  }
  syncNet();
});

onUnmounted(() => {
  if (frame) cancelAnimationFrame(frame);
  window.removeEventListener("resize", schedule);
  window.removeEventListener("scroll", schedule, true);
});

const onMouseEnter = (e: MouseEvent) => {
  // A tap synthesises this after its pointer sequence; touch never opens a
  // tip (the tap's `pointerdown` already hit the net, so any earlier tip is
  // gone — this only blocks the synthetic revival).
  if (performance.now() - touchAt >= TOUCH_IGNORE_MS) {
    hover.value = true;
    arm(e.currentTarget as Element);
  }
};

const onMouseLeave = () => {
  clearHover();
};

const onFocusIn = (e: FocusEvent) => {
  if (performance.now() - pressAt >= PRESS_IGNORE_MS) {
    focus.value = true;
    arm(e.currentTarget as Element);
  }
};

const onBlurOut = () => {
  clearFocus();
};

// Records, rather than dismisses — the net's window-level capture listener
// owns dismissal; this only stamps when and with what the press happened,
// which the touch and click-focus guards above read.
const onPointerDown = (e: PointerEvent) => {
  const now = performance.now();
  pressAt = now;
  if (e.pointerType === "touch") touchAt = now;
};

const side = computed(() => placement.value?.side ?? props.position);
const tokens = computed(() => getTooltipVariantTokens(props.variant));
const vertical = computed(
  () => side.value === "top" || side.value === "bottom",
);

const tooltipStyle = computed(() => ({
  position: "fixed" as const,
  top: `${placement.value?.top ?? 0}px`,
  left: `${placement.value?.left ?? 0}px`,
  visibility: (placement.value ? "visible" : "hidden") as "visible" | "hidden",
  zIndex: 9999,
}));

const caretStyle = computed(() => ({
  ...(vertical.value
    ? { left: `${placement.value?.caret ?? 0}px` }
    : { top: `${placement.value?.caret ?? 0}px` }),
  transform: "translate(-50%, -50%) rotate(45deg)",
}));

const boxClass = computed(() =>
  classNames(
    "pointer-events-none max-w-xs rounded-md px-2.5 py-1.5 text-xs leading-snug",
    tokens.value.box,
  ),
);

/**
 * A rotated square centred on the box edge, not a CSS triangle. A triangle
 * made of `border-*-<colour>` carries no outline, so on the light `surface`
 * variant it was a white shape on a white page — invisible. Half of this sits
 * inside the box, where its unbordered edges share the fill and disappear.
 */
const caretClass = computed(() =>
  classNames(
    "absolute h-2 w-2",
    TOOLTIP_ARROW_EDGE[side.value],
    TOOLTIP_ARROW_BORDER[side.value],
    tokens.value.arrow,
  ),
);

// Clone the slot content with the handlers attached so no wrapper element is
// added to the DOM (mirrors React.cloneElement). cloneVNode merges props, so
// the child's own handlers on these events run alongside ours.
//
// Focus as well as hover: a tooltip that only answers to a pointer is invisible
// to anyone driving the page from the keyboard. The trigger still has to be
// focusable for this to fire.
const renderTrigger = (): VNodeChild => {
  const nodes = slots.default?.() ?? [];
  return nodes.map((node) =>
    isVNode(node) && typeof node.type !== "symbol"
      ? cloneVNode(node, {
          onMouseenter: onMouseEnter,
          onMouseleave: onMouseLeave,
          onFocus: onFocusIn,
          onBlur: onBlurOut,
          onPointerdown: onPointerDown,
        })
      : node,
  );
};
</script>

<template>
  <VNodeRenderer :nodes="renderTrigger()" />
  <Teleport to="body">
    <div
      v-if="visible && text"
      ref="tooltipRef"
      role="tooltip"
      :data-side="side"
      :style="tooltipStyle"
      :class="boxClass"
    >
      {{ text }}
      <span aria-hidden="true" :style="caretStyle" :class="caretClass" />
    </div>
  </Teleport>
</template>
