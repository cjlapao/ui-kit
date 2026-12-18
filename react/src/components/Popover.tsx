import type { SurfaceTone } from "../theme/Theme";
import React, {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import classNames from "classnames";
import Loader, { type LoaderProps } from "./Loader";
import Panel, {
  getPanelEdgeChrome,
  SkeletonBar,
  type PanelLoaderType,
  type PanelSpecularMode,
} from "./Panel";
import {
  DEFAULT_SURFACE_CORNER,
  getSurfaceCornerClass,
  getSurfaceCornerRem,
  getSurfacePaddingClass,
  type SurfaceCorner,
  type SurfacePadding,
  type SurfaceVariant,
  type SurfaceTransparency,

} from "../theme/Theme";
import type { GlassOpacity, GlassVibrancy } from "../theme/glass";
import { resolveOverlayZIndex } from "../../../common/utils/overlayZIndex";
import {
  resolveTooltipPlacement,
  type TooltipPlacement,
  type TooltipPosition,
} from "../../../common/tooltip/placement";

/* ------------------------------------------------------------------ */
/*  Types                                                               */
/* ------------------------------------------------------------------ */

export const POPOVER_PLACEMENTS = [
  "auto",
  "top",
  "bottom",
  "left",
  "right",
] as const;
export type PopoverPlacement = (typeof POPOVER_PLACEMENTS)[number];

/**
 * The shared loader language: `Panel`'s own loader types, so a popover and
 * the card it sits beside load with the same chrome.
 */
export type PopoverLoaderType = PanelLoaderType;

export interface PopoverProps {
  /**
   * The element to anchor the popover to. Cloned with the toggle `onClick`,
   * a composed `ref` and `aria-haspopup` / `aria-expanded` / `aria-controls`
   * — any DOM element works (`Button`, `IconButton`, a styled `<span>`).
   */
  trigger: ReactElement;
  /** Hover also opens on keyboard focus; the pointer can move into the popup. @default "click" */
  triggerMode?: "click" | "hover";
  /** Delay before opening on hover or focus, in milliseconds. @default 0 */
  openDelay?: number;
  /** Whether clicking the trigger changes visibility. @default true */
  openOnTriggerClick?: boolean;
  /** Dismiss after the trigger's own action runs (for selectable hover previews). */
  closeOnTriggerClick?: boolean;
  /** The popover's content. */
  children?: ReactNode;
  /**
   * Preferred side. The preferred one if it fits, then its opposite, then the
   * perpendiculars — the shared placement geometry, so the arrow keeps
   * pointing at the trigger after any clamping. `auto` uses the canonical
   * `bottom` side as the preference.
   *
   * The box grows away from the trigger toward the side that has room
   * (`align: "grow"`): right, with its left edge on the trigger's left edge,
   * or left, with its right edge on the trigger's right edge — a popover
   * reads as anchored to the button it came from, not centred over it.
   * @default "auto"
   */
  placement?: PopoverPlacement;
  /** Surface treatment — the shared container family the `Panel` owns. @default "elevated" */
  variant?: SurfaceVariant;
  transparency?: SurfaceTransparency;
  /** @default "neutral" */
  tone?: SurfaceTone;
  /** @default "rounded-md" */
  corner?: SurfaceCorner;
  /** Body inset, on the shared container scale. @default "sm" */
  padding?: SurfacePadding;
  /**
   * Content-sized below this cap, which is itself capped at the viewport
   * (and raised to `minWidth` when the two disagree, so the floor always
   * holds). @default 320
   */
  maxWidth?: number;
  /**
   * The width the panel never opens narrower than — capped at the viewport,
   * and it wins over `maxWidth` and `width` where they disagree. The floor
   * is what the side is chosen against: a `placement="right"` popover with
   * `minWidth={400}` that cannot fit 400 px (plus its gap) to the trigger's
   * right flips to the left, where the room is, instead of opening squeezed
   * past its floor.
   */
  minWidth?: number;
  /**
   * Stretch the panel to the trigger's width instead of sizing it to its
   * content — the select-style dropdown. The `maxWidth` cap still clamps,
   * and a content `min-width` still wins, so a narrow trigger never squeezes
   * an item that needs room.
   * @default false
   */
  matchTriggerWidth?: boolean;
  /**
   * The width the panel opens at, instead of sizing itself to its content —
   * for dropdowns meant to fill an area far wider than their trigger. When
   * the viewport runs short on the side `align` keeps free, the panel
   * narrows to the room that is left; it never slides off its anchor.
   */
  width?: number;
  /**
   * Which edge of the trigger a wider-than-trigger panel keeps aligned:
   * `start` the leading (left) edges, `center` centres the panel on the
   * trigger, `end` the trailing (right) edges. A panel that cannot keep
   * that edge and its width shrinks to the space on the kept side — it
   * stays where it was told to stay.
   * @default "start"
   */
  align?: "start" | "center" | "end";
  /**
   * The indicator that connects the panel to the trigger:
   * the classic rotated-square arrow, or the detached "thinking-bubble"
   * dot that floats in the gap. `true` is the arrow (the default).
   * @default true
   */
  arrow?: boolean | "bubble";
  /** Close on a click outside the trigger and the popover. @default true */
  dismissable?: boolean;
  /** Close on Escape, returning focus to the trigger. @default true */
  closeOnEscape?: boolean;
  /**
   * Controlled open state. Uncontrolled by default. In controlled mode the
   * component never flips `visible` itself — it asks through `onOpenChange`.
   */
  visible?: boolean;
  /**
   * Fires on every intent change (trigger click, outside click, Escape) in
   * both modes. In controlled mode this is the request the parent answers by
   * updating `visible`.
   */
  onOpenChange?: (open: boolean) => void;
  /** The overlay starts showing (the enter animation begins). */
  onShow?: () => void;
  /** The overlay actually hides (the leave animation completes). */
  onHide?: () => void;
  /** @default false */
  loading?: boolean;
  /** @default "spinner" */
  loaderType?: PopoverLoaderType;
  loaderTitle?: ReactNode;
  loaderMessage?: ReactNode;
  /** `loaderType="progress"` only. */
  loaderProgress?: number;
  loaderColor?: LoaderProps["color"];
  /** Body placeholder lines for `loaderType="skeleton"`. @default 3 */
  skeletonLines?: number;
  /**
   * Backdrop vibrancy for the liquid-glass variant — forwarded to the Panel.
   * @default "medium"
   */
  vibrancy?: GlassVibrancy;
  /**
   * Glass fill opacity for the glass variants — forwarded to the Panel.
   * @default "frosted"
   */
  glassOpacity?: GlassOpacity;
  /** Specular highlight mode for the glass variants — forwarded to the Panel. */
  specularMode?: PanelSpecularMode;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /** Extra classes for the overlay wrapper. */
  className?: string;
  /**
   * Lay the trigger wrapper flat (`display: contents`) instead of the default
   * `inline-flex` box. A trigger that is itself a layout child — a stat tile
   * in a dashboard grid — must not be wrapped in a box that becomes the grid
   * item and shrinks the card. Placement is unaffected: the anchor is the
   * trigger element (it forwards its ref), not the wrapper.
   * @default false
   */
  bareTrigger?: boolean;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                           */
/* ------------------------------------------------------------------ */

const OVERLAY_ENTER_ANIMATION = "popover-overlay-enter";
const OVERLAY_LEAVE_ANIMATION = "popover-overlay-leave";

/** 16 px (w-4 h-4) rotated 45° — the diamond tip reaches ~11 px out. */
const ARROW_SIZE = 16;
const ARROW_HALF = ARROW_SIZE / 2;
/**
 * Half the rotated square's *visual* span (its bounding box is SIZE·√2).
 * The arrow is clipped to the half of this diamond that sits OUTSIDE the
 * panel: the inner half of a translucent fill would show through the panel
 * as a rotated square (double opacity), so it must not be painted at all.
 * Rounded to 0.01 px — the 0.004 px difference from the exact 16√2/2 is
 * below one subpixel and keeps the style values (and tests) tidy.
 */
const ARROW_DIAMOND_HALF =
  Math.round(((ARROW_SIZE * Math.SQRT2) / 2) * 100) / 100;
/** Trigger ↔ popover gap. */
const PLACEMENT_OFFSET = 8;
/** Minimum distance to every viewport edge. */
const VIEWPORT_MARGIN = 8;
/**
 * The edge-notch strip that erases the panel's border/ring segment behind
 * the arrow, so the edge reads as *stopping* at the V instead of running on
 * past it (a speech-bubble join). 24 px spans the diamond's full footprint
 * at the edge line (16√2 ≈ 22.6 px) plus antialiasing slack; 2 px straddles
 * the 1 px edge so both a real border and an outset ring are covered.
 */
const NOTCH_SPAN = 24;
const NOTCH_HALF = NOTCH_SPAN / 2;
const NOTCH_THICKNESS = 2;

/* ------------------------------------------------------------------ */
/*  Bubble (thinking-bubble) indicator                                  */
/* ------------------------------------------------------------------ */

/** Diameter of the detached dot. Smaller than the ~22 px arrow diamond. */
const BUBBLE_SIZE = 12;
/**
 * Trigger↔panel gap in bubble mode, vs `PLACEMENT_OFFSET` (8 px) for the
 * arrow. The extra room is what lets the dot float detached from both the
 * panel edge and the trigger. Must equal BUBBLE_SIZE + 2·BUBBLE_CLEARANCE.
 */
const BUBBLE_OFFSET = 24;
/** Free space kept around the dot on each side of the gap. */
const BUBBLE_CLEARANCE = 6;
/** The dot's floor when the gap is squeezed by clamping. */
const BUBBLE_MIN = 4;

type OverlayPhase = "closed" | "entering" | "open" | "leaving";

/**
 * The corner radius in px, so the caret inset can keep the arrow off the
 * rounded part of the edge (the `resolveTooltipPlacement` `caretInset` rule).
 */
const cornerRadiusPx = (corner: SurfaceCorner): number =>
  parseFloat(getSurfaceCornerRem(corner)) * 16;

/**
 * The two border sides that form the arrow's visible V, per the side the
 * popover actually sits on. The hidden half has no border at all — a full
 * border's far sides would show through a translucent panel.
 */
const ARROW_SIDE_BORDERS: Record<TooltipPosition, string> = {
  bottom: "border-t border-l",
  top: "border-b border-r",
  left: "border-t border-r",
  right: "border-b border-l",
};

/* ------------------------------------------------------------------ */
/*  Skeleton                                                            */
/* ------------------------------------------------------------------ */

/**
 * Placeholder shaped like popover content: a short title bar over the body
 * lines, in the shared skeleton ink so it pulses the same on glass and on a
 * solid card.
 */
const PopoverSkeleton: React.FC<{ lines: number }> = ({ lines }) => (
  <div className="space-y-3" aria-hidden="true">
    <SkeletonBar width="55%" className="h-4" />
    {Array.from({ length: lines }).map((_, index) => (
      <SkeletonBar
        key={index}
        width={index === lines - 1 ? "70%" : "100%"}
        className="h-2.5"
      />
    ))}
  </div>
);

/* ------------------------------------------------------------------ */
/*  Component                                                           */
/* ------------------------------------------------------------------ */

const Popover: React.FC<PopoverProps> = ({
  trigger,
  triggerMode = "click",
  openDelay = 0,
  openOnTriggerClick = true,
  closeOnTriggerClick = false,
  children,
  placement = "auto",
  variant = "elevated",
  tone = "none",
  corner = DEFAULT_SURFACE_CORNER,
  padding = "sm",
  maxWidth = 320,
  minWidth,
  matchTriggerWidth = false,
  width,
  align = "start",
  arrow = true,
  dismissable = true,
  closeOnEscape = true,
  visible,
  onOpenChange,
  onShow,
  onHide,
  loading = false,
  loaderType = "spinner",
  loaderTitle,
  loaderMessage,
  loaderProgress,
  loaderColor,
  skeletonLines = 3,
  vibrancy = "medium",
  glassOpacity = "frosted",
  transparency,
  specularMode,
  raisedSurface = false,
  className,
  bareTrigger = false,
}) => {
  const popoverId = useId();

  /** Normalise `arrow?: boolean | "bubble"` to a three-state mode. */
  const arrowMode: "arrow" | "bubble" | "none" =
    arrow === "bubble" ? "bubble" : arrow ? "arrow" : "none";

  const isControlled = visible !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = isControlled ? visible : uncontrolledOpen;

  const [phase, setPhase] = useState<OverlayPhase>("closed");
  const phaseRef = useRef<OverlayPhase>("closed");
  phaseRef.current = phase;

  const [position, setPosition] = useState<{
    style: CSSProperties;
    placement: TooltipPlacement;
    /** Trigger↔panel distance on the caret axis, for the bubble dot. */
    bubbleGap: number;
  } | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerWrapperRef = useRef<HTMLSpanElement>(null);
  /** The anchor node — the trigger itself when it forwards a ref. */
  const anchorRef = useRef<HTMLElement | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const suppressFocusOpen = useRef(false);
  const pointerInside = useRef(false);
  const clearHoverTimer = () => clearTimeout(hoverTimer.current);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  // Latest-handler refs: the dismissal/escape listeners and the
  // `animationend` handler must never see stale callbacks.
  const onShowRef = useRef(onShow);
  onShowRef.current = onShow;
  const onHideRef = useRef(onHide);
  onHideRef.current = onHide;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  const showFiredRef = useRef(false);
  const hideFiredRef = useRef(false);

  const overlayVisible = phase !== "closed";

  /* ---------------------------------------------------------------- */
  /*  Intent                                                            */
  /* ---------------------------------------------------------------- */

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChangeRef.current?.(next);
    },
    [isControlled],
  );

  const scheduleHoverOpen = () => {
    clearHoverTimer();
    if (open) return;
    if (openDelay <= 0) setOpen(true);
    else hoverTimer.current = setTimeout(() => setOpen(true), openDelay);
  };
  const enterHover = () => {
    pointerInside.current = true;
    scheduleHoverOpen();
  };
  const leaveHover = () => {
    pointerInside.current = false;
    clearHoverTimer();
    hoverTimer.current = setTimeout(() => {
      // A previous selection can leave focus on the trigger. That focus
      // must not pin a pointer-opened preview after the pointer leaves.
      if (!pointerInside.current) setOpen(false);
    }, 150);
  };
  const focusHover = () => {
    if (!suppressFocusOpen.current) scheduleHoverOpen();
  };
  const blurHover = (event: React.FocusEvent) => {
    const next = event.relatedTarget as Node | null;
    if (
      !pointerInside.current &&
      !triggerWrapperRef.current?.contains(next) &&
      !wrapperRef.current?.contains(next)
    ) {
      clearHoverTimer();
      setOpen(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Phase machine                                                     */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    const p = phaseRef.current;
    if (open) {
      if (p === "closed" || p === "leaving") {
        hideFiredRef.current = false;
        setPhase("entering");
      }
    } else if (p === "entering" || p === "open") {
      setPhase("leaving");
    }
  }, [open]);

  useEffect(() => {
    if (phase === "entering" && !showFiredRef.current) {
      showFiredRef.current = true;
      onShowRef.current?.();
    }
    if (phase === "closed") {
      showFiredRef.current = false;
    }
  }, [phase]);

  const handleOverlayAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    // Guard per Learnings: animation events bubble from every descendant —
    // only the wrapper's own overlay animation ends the phase.
    if (event.target !== event.currentTarget) return;
    if (
      event.animationName !== OVERLAY_ENTER_ANIMATION &&
      event.animationName !== OVERLAY_LEAVE_ANIMATION
    ) {
      return;
    }
    if (phaseRef.current === "entering") {
      setPhase("open");
    } else if (phaseRef.current === "leaving") {
      setPhase("closed");
      setPosition(null);
      if (!hideFiredRef.current) {
        hideFiredRef.current = true;
        onHideRef.current?.();
      }
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Placement — two-pass: mount hidden, measure, position, animate   */
  /* ---------------------------------------------------------------- */

  const computePosition = useCallback(() => {
    const wrapper = wrapperRef.current;
    const anchor = anchorRef.current ?? triggerWrapperRef.current;
    if (!wrapper || !anchor) return;
    const anchorRect = anchor.getBoundingClientRect();
    const anchorCenterX = anchorRect.left + anchorRect.width / 2;
    // The min-width floor, viewport-capped like every other width. It is
    // decided BEFORE measuring: the side choice must be made against the
    // width the panel will actually open at, or a `right` popover with a
    // wide floor would "fit" at its measured content width and then render
    // past the edge (or be squeezed past its floor by CSS min-width).
    const minWidthFloor =
      minWidth != null && minWidth > 0 && typeof window !== "undefined"
        ? Math.max(0, Math.min(minWidth, window.innerWidth - VIEWPORT_MARGIN * 2))
        : 0;
    // Set the width BEFORE measuring: measuring a content-sized panel and
    // stretching it afterwards would leave every edge/grow alignment
    // computed against the old, narrower box.
    if (matchTriggerWidth && typeof window !== "undefined") {
      wrapper.style.width = `${Math.max(
        minWidthFloor,
        Math.min(
          anchorRect.width,
          maxWidth,
          window.innerWidth - VIEWPORT_MARGIN * 2,
        ),
      )}px`;
    }
    // An explicit width is decided BEFORE measuring too — and it adapts:
    // whatever room the kept side (`align`) has to the viewport edge is the
    // ceiling, so a menu told to "stay here" narrows instead of sliding.
    let fixedWidth: number | undefined;
    if (width != null && width > 0 && typeof window !== "undefined") {
      const triggerRight = anchorRect.left + anchorRect.width;
      const roomOnSide =
        align === "end"
          ? triggerRight - VIEWPORT_MARGIN
          : align === "center"
            ? 2 *
              Math.min(
                anchorCenterX - VIEWPORT_MARGIN,
                window.innerWidth - VIEWPORT_MARGIN - anchorCenterX,
              )
            : window.innerWidth - VIEWPORT_MARGIN - anchorRect.left;
      // The floor wins over the narrowing: CSS `min-width` beats the
      // inline width, so the maths must assume the width that gets painted.
      fixedWidth = Math.max(
        minWidthFloor,
        Math.min(width, roomOnSide, window.innerWidth - VIEWPORT_MARGIN * 2),
      );
      wrapper.style.width = `${fixedWidth}px`;
    }
    const wrapperRect = wrapper.getBoundingClientRect();
    // `getBoundingClientRect` reports the *transformed* box, and during
    // enter/leave the overlay is scaled (0.93) — the first measurement would
    // see a 7 %-smaller panel and every grow alignment would miss its edge.
    // Read the layout size, which transforms don't touch; in jsdom there is
    // no layout (offsets are 0), and the mocked bbox is already untransformed,
    // so the fallback is exact there. The floor is asserted even when
    // measurement saw a narrower content box — the CSS will widen it anyway,
    // and the side choice must match what gets painted.
    const wrapperWidth = Math.max(
      fixedWidth ?? (wrapper.offsetWidth || wrapperRect.width),
      minWidthFloor,
    );
    const wrapperHeight = wrapper.offsetHeight || wrapperRect.height;
    // Unlaid-out (jsdom) or zero-sized boxes would poison the maths.
    if (wrapperWidth === 0 || wrapperHeight === 0) return;

    const resolved = resolveTooltipPlacement({
      trigger: {
        top: anchorRect.top,
        left: anchorRect.left,
        width: anchorRect.width,
        height: anchorRect.height,
      },
      tooltip: { width: wrapperWidth, height: wrapperHeight },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      preferred: placement === "auto" ? "bottom" : placement,
      // The bubble needs its extra floating room, so the fit/flip maths must
      // account for the wider gap or the panel would flip too late.
      offset: arrowMode === "bubble" ? BUBBLE_OFFSET : PLACEMENT_OFFSET,
      margin: VIEWPORT_MARGIN,
      caretInset: cornerRadiusPx(corner) + 8,
      // Edge-aligned growth, not centre-aligned: the panel anchors to the
      // trigger's edge and grows toward the side with room.
      align: "grow",
    });

    // A fixed-width panel keeps the edge it was told to keep: the resolver's
    // "grow" alignment slides the box toward whichever side has room, which
    // reads as the menu wandering off its trigger. Pin it back to the chosen
    // edge, and re-anchor the caret so the arrow still points at the
    // trigger's centre after the pin.
    let boxLeft = resolved.left;
    let caret = resolved.caret;
    if (
      fixedWidth !== undefined &&
      (resolved.side === "top" || resolved.side === "bottom")
    ) {
      // Pin against the PAINTED width (`wrapperWidth` — the fixed width with
      // the min-width floor applied), not the raw `width` prop the CSS may
      // have widened.
      const target =
        align === "end"
          ? anchorRect.left + anchorRect.width - wrapperWidth
          : align === "center"
            ? anchorRect.left + (anchorRect.width - wrapperWidth) / 2
            : anchorRect.left;
      boxLeft = Math.max(
        VIEWPORT_MARGIN,
        Math.min(target, window.innerWidth - wrapperWidth - VIEWPORT_MARGIN),
      );
      const caretInset = cornerRadiusPx(corner) + 8;
      caret = Math.min(
        Math.max(anchorCenterX - boxLeft, caretInset),
        Math.max(caretInset, wrapperWidth - caretInset),
      );
    }
    // The dot floats in the ACTUAL gap, not the nominal offset — clamping
    // can squeeze the gap, so measure the distance between the trigger's
    // facing edge and the box's facing edge after resolution.
    const box = {
      top: resolved.top,
      left: boxLeft,
      width: wrapperWidth,
      height: wrapperHeight,
    };
    const bubbleGap = (() => {
      switch (resolved.side) {
        case "bottom":
          return box.top - (anchorRect.top + anchorRect.height);
        case "top":
          return anchorRect.top - (box.top + box.height);
        case "right":
          return box.left - (anchorRect.left + anchorRect.width);
        case "left":
          return anchorRect.left - (box.left + box.width);
      }
    })();

    setPosition({
      style: {
        position: "fixed",
        top: resolved.top,
        left: boxLeft,
        zIndex: resolveOverlayZIndex(anchor),
      },
      placement: { ...resolved, left: boxLeft, caret },
      bubbleGap,
    });
  }, [
    placement,
    corner,
    arrowMode,
    matchTriggerWidth,
    width,
    minWidth,
    align,
    maxWidth,
  ]);

  useLayoutEffect(() => {
    if (!overlayVisible || position) return;
    computePosition();
  }, [overlayVisible, position, computePosition]);

  // Land focus on `[autofocus]` once the panel has its final position —
  // PrimeVue's on-open focus, minus the trap: this is a non-modal popover,
  // and stealing focus into plain copy would be worse than keeping it on
  // the trigger.
  useLayoutEffect(() => {
    if (phase !== "entering" || !position) return;
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    wrapper.querySelector<HTMLElement>("[autofocus]")?.focus({
      preventScroll: true,
    });
  }, [phase, position]);

  // Return focus to the trigger when the close begins, while the panel is
  // still visible — the HelpButton contract.
  useEffect(() => {
    if (phase !== "leaving") return;
    const target =
      anchorRef.current ??
      triggerWrapperRef.current?.querySelector<HTMLElement>(
        "button, [href], input, select, textarea, [tabindex]",
      );
    if (
      triggerMode === "click" ||
      wrapperRef.current?.contains(document.activeElement)
    ) {
      suppressFocusOpen.current = true;
      target?.focus({ preventScroll: true });
      suppressFocusOpen.current = false;
    }
  }, [phase, triggerMode]);

  // Scroll and resize REPOSITION instead of closing — the kit's deliberate
  // deviation from PrimeVue's close-on-scroll (see useOverlayPosition).
  useEffect(() => {
    if (!overlayVisible) return;
    let frame = 0;
    const schedule = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (phaseRef.current === "entering" || phaseRef.current === "open") {
          computePosition();
        }
      });
    };
    window.addEventListener("scroll", schedule, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", schedule, { passive: true });
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(schedule)
        : undefined;
    if (ro) {
      if (triggerWrapperRef.current) ro.observe(triggerWrapperRef.current);
      if (wrapperRef.current) ro.observe(wrapperRef.current);
    }
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      ro?.disconnect();
    };
  }, [overlayVisible, computePosition]);

  /* ---------------------------------------------------------------- */
  /*  Dismissal                                                         */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!overlayVisible || !dismissable) return;
    const onMousedown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (wrapperRef.current?.contains(target)) return;
      // The trigger toggles on click, not mousedown — exclude it here so the
      // click gets to run its own toggle (PrimeVue's isTargetClicked guard).
      if (triggerWrapperRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onMousedown);
    return () => document.removeEventListener("mousedown", onMousedown);
  }, [overlayVisible, dismissable, setOpen]);

  useEffect(() => {
    if (!overlayVisible || !closeOnEscape) return;
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeydown);
    return () => document.removeEventListener("keydown", onKeydown);
  }, [overlayVisible, closeOnEscape, setOpen]);

  /* ---------------------------------------------------------------- */
  /*  Trigger                                                           */
  /* ---------------------------------------------------------------- */

  const existingRef = isValidElement(trigger)
    ? ((trigger.props ?? {}) as { ref?: Ref<unknown> }).ref
    : undefined;

  // Composed ref: ours measures the anchor, the caller's still works. When
  // the trigger does not forward a ref (plain span, non-forwarding component)
  // `anchorRef` stays null and measurement falls back to the wrapper span.
  const setAnchorNode = (node: HTMLElement | null) => {
    anchorRef.current = node;
    if (typeof existingRef === "function") existingRef(node);
    else if (existingRef && typeof existingRef === "object") {
      (existingRef as { current: unknown }).current = node;
    }
  };

  const handleTriggerClick = (event: React.MouseEvent) => {
    const existing = (
      (trigger.props ?? {}) as {
        onClick?: (e: React.MouseEvent) => void;
      }
    ).onClick;
    existing?.(event);
    if (!openOnTriggerClick) return;
    clearHoverTimer();
    setOpen(closeOnTriggerClick ? false : triggerMode === "hover" ? true : !open);
  };

  const renderedTrigger = isValidElement(trigger)
    ? cloneElement(trigger as ReactElement<Record<string, unknown>>, {
        ref: setAnchorNode,
        onClick: handleTriggerClick,
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        "aria-controls": open ? popoverId : undefined,
      })
    : trigger;

  /* ---------------------------------------------------------------- */
  /*  Render                                                            */
  /* ---------------------------------------------------------------- */

  const chrome = getPanelEdgeChrome(variant, tone, glassOpacity, vibrancy, transparency);

  // An explicit `width` is the caller's decision about how wide this menu
  // is — it replaces the content cap, keeping only the viewport guard.
  const cappedMaxWidth =
    typeof window === "undefined"
      ? (width ?? maxWidth)
      : Math.min(width ?? maxWidth, window.innerWidth - VIEWPORT_MARGIN * 2);
  // The same viewport guard on the floor; the cap then yields to it, so the
  // panel never renders (or is measured) narrower than it was promised.
  const cappedMinWidth =
    minWidth != null && minWidth > 0
      ? typeof window === "undefined"
        ? minWidth
        : Math.max(0, Math.min(minWidth, window.innerWidth - VIEWPORT_MARGIN * 2))
      : undefined;
  const renderedMaxWidth =
    cappedMinWidth != null
      ? Math.max(cappedMaxWidth, cappedMinWidth)
      : cappedMaxWidth;

  const overlayStyle: CSSProperties = position
    ? {
        ...position.style,
        maxWidth: renderedMaxWidth,
        minWidth: cappedMinWidth,
      }
    : {
        position: "fixed",
        top: 0,
        left: 0,
        visibility: "hidden",
        maxWidth: renderedMaxWidth,
        minWidth: cappedMinWidth,
      };

  /**
   * The clip window for the arrow: the outer half of the diamond's visual
   * bounding box, with its inner edge exactly on the panel edge the arrow
   * rides. `overflow: hidden` drops the inner half of the rotated square,
   * which is what read as a "rotated rectangle" over translucent panels.
   */
  const arrowClipStyle: CSSProperties = (() => {
    if (!position) return {};
    const { side, caret } = position.placement;
    const d = ARROW_DIAMOND_HALF;
    switch (side) {
      case "bottom":
        return {
          top: -d,
          left: caret - d,
          width: d * 2,
          height: d,
          overflow: "hidden",
        };
      case "top":
        return {
          bottom: -d,
          left: caret - d,
          width: d * 2,
          height: d,
          overflow: "hidden",
        };
      case "left":
        return {
          top: caret - d,
          right: -d,
          width: d,
          height: d * 2,
          overflow: "hidden",
        };
      case "right":
        return {
          top: caret - d,
          left: -d,
          width: d,
          height: d * 2,
          overflow: "hidden",
        };
    }
  })();

  /**
   * The diamond inside its clip window, centred on the panel edge. In the
   * window's local coordinates the edge point is a corner-centre: the
   * square's centre lands d−8 px from that corner on each axis.
   */
  const arrowDiamondStyle: CSSProperties = (() => {
    if (!position) return {};
    const { side } = position.placement;
    const s = ARROW_DIAMOND_HALF - ARROW_HALF;
    switch (side) {
      case "bottom":
        return { left: s, top: s };
      case "top":
        return { left: s, top: -ARROW_HALF };
      case "left":
        return { left: -ARROW_HALF, top: s };
      case "right":
        return { left: s, top: s };
    }
  })();

  /** The notch straddles the same edge the arrow rides, centred on the caret. */
  const notchStyle: CSSProperties = (() => {
    if (!position) return {};
    const { side, caret } = position.placement;
    switch (side) {
      case "bottom":
        return {
          top: -(NOTCH_THICKNESS / 2),
          left: caret - NOTCH_HALF,
          width: NOTCH_SPAN,
          height: NOTCH_THICKNESS,
        };
      case "top":
        return {
          bottom: -(NOTCH_THICKNESS / 2),
          left: caret - NOTCH_HALF,
          width: NOTCH_SPAN,
          height: NOTCH_THICKNESS,
        };
      case "left":
        return {
          right: -(NOTCH_THICKNESS / 2),
          top: caret - NOTCH_HALF,
          width: NOTCH_THICKNESS,
          height: NOTCH_SPAN,
        };
      case "right":
        return {
          left: -(NOTCH_THICKNESS / 2),
          top: caret - NOTCH_HALF,
          width: NOTCH_THICKNESS,
          height: NOTCH_SPAN,
        };
    }
  })();

  /**
   * The detached bubble dot: centred on the caret along the panel edge, and
   * at the MIDPOINT of the actual gap across it. The shared geometry never
   * clamps the pointing axis (it must stay adjacent to the trigger), so the
   * gap is the offset in practice; the size clamp is defensive in case that
   * ever changes, with a BUBBLE_MIN floor.
   */
  const bubbleStyle: CSSProperties = (() => {
    if (!position) return {};
    const { side, caret } = position.placement;
    const dot = Math.min(
      BUBBLE_SIZE,
      Math.max(BUBBLE_MIN, position.bubbleGap - 2 * BUBBLE_CLEARANCE),
    );
    const half = dot / 2;
    const base = { width: dot, height: dot };
    switch (side) {
      case "bottom":
        return {
          ...base,
          left: caret - half,
          top: -position.bubbleGap / 2 - half,
        };
      case "top":
        return {
          ...base,
          left: caret - half,
          top: position.bubbleGap / 2 - half,
        };
      case "right":
        return {
          ...base,
          top: caret - half,
          left: -position.bubbleGap / 2 - half,
        };
      case "left":
        return {
          ...base,
          top: caret - half,
          left: position.bubbleGap / 2 - half,
        };
    }
  })();

  const showSkeleton = loading && loaderType === "skeleton";

  return (
    <span
      ref={triggerWrapperRef}
      className={bareTrigger ? "contents" : "inline-flex"}
      onMouseEnter={triggerMode === "hover" ? enterHover : undefined}
      onMouseLeave={triggerMode === "hover" ? leaveHover : undefined}
      onFocus={triggerMode === "hover" ? focusHover : undefined}
      onBlur={triggerMode === "hover" ? blurHover : undefined}
    >
      {renderedTrigger}
      {overlayVisible &&
        createPortal(
          <div
            ref={wrapperRef}
            id={popoverId}
            role="dialog"
            aria-modal="false"
            tabIndex={-1}
            data-variant={variant}
            data-tone={tone}
            data-placement={position?.placement.side}
            aria-busy={loading}
            onAnimationEnd={handleOverlayAnimationEnd}
            onMouseEnter={triggerMode === "hover" ? enterHover : undefined}
            onMouseLeave={triggerMode === "hover" ? leaveHover : undefined}
            className={classNames(
              "popover-overlay outline-none",
              phase === "entering" && "popover-overlay--enter",
              phase === "leaving" && "popover-overlay--leave",
              // The Loader overlay's `rounded-[inherit]` reads this.
              getSurfaceCornerClass(corner),
              className,
            )}
            style={overlayStyle}
          >
            {arrowMode === "arrow" && position && (
              <>
                {/*
                  Edge notch, painted OVER the panel (z-10): it erases the
                  border/ring segment the arrow would otherwise sit on, so the
                  edge stops at the V — the speech-bubble join. It wears the
                  panel's own fill (and, for glass, its backdrop — whose blur
                  dissolves the 1 px line across the strip), so it melts into
                  the surface instead of reading as a patch.
                */}
                <span
                  aria-hidden="true"
                  data-popover-notch
                  className={classNames(
                    "pointer-events-none absolute z-10",
                    chrome.fill,
                    chrome.backdrop,
                  )}
                  style={notchStyle}
                />
                {/*
                  The arrow must paint over the panel (z-20) — as a DOM
                  sibling it would sit *under* the panel's fill and border,
                  and the edge would run straight through the V. Its two
                  visible sides carry the panel's edge colour, so the join
                  reads as one shape. (The Loader's z-50 stays above both.)

                  The diamond sits in a clip window sized to its outer half
                  so the inner half is never painted — on glass/liquid-glass
                  that half would show through the panel as a rotated square
                  (Learnings). The window's inner edge is exactly the panel
                  edge, so the V still meets it without a gap.
                */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute z-20 overflow-hidden"
                  style={arrowClipStyle}
                >
                  <span
                    aria-hidden="true"
                    className={classNames(
                      "absolute block h-4 w-4 rotate-45",
                      variant !== "none" && ARROW_SIDE_BORDERS[position.placement.side],
                      chrome.border,
                      chrome.fill,
                      chrome.backdrop,
                    )}
                    style={arrowDiamondStyle}
                  />
                </span>
              </>
            )}
            {arrowMode === "bubble" && position && (
              /*
                The detached "thinking-bubble" dot: a small circle floating in
                the MIDDLE of the trigger↔panel gap, centred on the caret. It
                wears the panel's edge chrome (fill + a full circular border +
                backdrop) so it reads as a bead of the same surface. Being
                detached it never touches the panel edge, so no notch is
                needed — the border/ring runs unbroken. It shrinks to fit a
                gap clamped smaller than the nominal offset.
              */
              <span
                aria-hidden="true"
                data-popover-bubble
                className={classNames(
                  "pointer-events-none absolute z-20 block rounded-full",
                  variant !== "none" && "border",
                  chrome.border,
                  chrome.fill,
                  chrome.backdrop,
                )}
                style={bubbleStyle}
              />
            )}
            {/*
              The surface is a real, PASSIVE `Panel`: `padding="none"` +
              `scrollable={false}`, with the scroll moved to the inner
              region — Panel's default padded `overflow-auto` body
              double-scrolls and fights the fixed positioning (Learnings).
            */}
            <Panel
              variant={variant}
              tone={tone}
              corner={corner}
              padding="none"
              scrollable={false}
              vibrancy={vibrancy}
              glassOpacity={glassOpacity}
              transparency={transparency}
              specularMode={specularMode}
              raisedSurface={raisedSurface}
            >
              <div className="max-h-[55vh] overflow-y-auto">
                <div className={getSurfacePaddingClass(padding)}>
                  {showSkeleton ? (
                    <PopoverSkeleton lines={skeletonLines} />
                  ) : (
                    children
                  )}
                </div>
              </div>
            </Panel>
            {loading && !showSkeleton && (
              <Loader
                overlay
                variant={
                  loaderType as Exclude<LoaderProps["variant"], undefined>
                }
                title={loaderTitle}
                label={loaderMessage}
                progress={loaderProgress}
                color={loaderColor}
              />
            )}
          </div>,
          document.body,
        )}
    </span>
  );
};

Popover.displayName = "Popover";

export default Popover;
