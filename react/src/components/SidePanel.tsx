import { getSurfaceAccentColor } from "../theme/Theme";
import type { SurfaceTone } from "../theme/Theme";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import classNames from "classnames";
import { warnIfMissingTitle } from "../../../common/a11y/warn";
import { NOISE_BACKGROUND_IMAGE, getNoiseBlendClasses, getNoiseBackgroundSize } from "../../../common/theme/noise";
import IconButton from "./IconButton";
import Panel, {
  type PanelProps,
  type PanelSpecularMode,
  variantBaseStyles,
} from "./Panel";
import { CollapseToggleButton } from "./CollapseToggleButton";
import { useCanHover } from "./internal/useCanHover";
import { IconSize } from "../types";
import { useKitT } from "../i18n";
import {
  COLLAPSED_RAIL_WIDTH,
  DEFAULT_SURFACE_CORNER,
  PANEL_SLIDE_DURATION_MS,
  PANEL_SLIDE_EASING,
  getSurfaceCornerClass,
  getSidebarSurfaceTokens,
  getPanelToneStyles,
  getSurfaceTextTokens,
  prefersReducedMotion,
  type ControlSize,
  type PanelMotion,
  type SidebarVariant,
  type SurfaceVariant,
  type SurfaceCorner,
  type SurfacePadding,
  type TrueColor,
} from "../theme/Theme";

/** Shared with Panel and WorkflowTrackerRail. Legacy sidebar names remain accepted. */
export { SURFACE_VARIANTS as SIDE_PANEL_VARIANTS } from "../theme/Theme";
export type SidePanelVariant = SurfaceVariant | SidebarVariant;

const LEGACY_PANEL_VARIANTS = {
  sidebar: "elevated",
  inset: "tonal",
  floating: "elevated",
  "floating-glass": "glass",
} as const;

const resolvePanelVariant = (variant: SidePanelVariant): SurfaceVariant =>
  variant in LEGACY_PANEL_VARIANTS
    ? LEGACY_PANEL_VARIANTS[variant as keyof typeof LEGACY_PANEL_VARIANTS]
    : (variant as SurfaceVariant);

export const getSidePanelTextTokens = (variant: SidePanelVariant) =>
  getSurfaceTextTokens(resolvePanelVariant(variant));

/**
 * Vertical gap for an inset panel. All of the float comes from here: the panel
 * stays flush against the edge it is docked to, because a gap on *that* edge
 * reads as the panel having come loose rather than as a card lifting off the
 * container. A first attempt split the gap across both and the edge side was
 * simply too small to notice.
 *
 * Per `inset` size: `y` for a left/right overlay, `x` for a top/bottom one,
 * and the matching padding for a docked panel's wrapper. `md` (16px) is what
 * `inset={true}` and the floating variants have always used.
 */
const INSET_GAP: Record<ControlSize, { x: string; y: string; px: string; py: string }> = {
  xs: { x: "inset-x-1", y: "inset-y-1", px: "px-1", py: "py-1" },
  sm: { x: "inset-x-2", y: "inset-y-2", px: "px-2", py: "py-2" },
  md: { x: "inset-x-4", y: "inset-y-4", px: "px-4", py: "py-4" },
  lg: { x: "inset-x-6", y: "inset-y-6", px: "px-6", py: "py-6" },
  xl: { x: "inset-x-8", y: "inset-y-8", px: "px-8", py: "py-8" },
};

/** Rules on the edges you can see — never the one against the container. */
const INSET_BORDER = {
  right: "border-y border-l",
  left: "border-y border-r",
  top: "border-x border-b",
  bottom: "border-x border-t",
} as const;
const FLUSH_BORDER = {
  right: "border-l",
  left: "border-r",
  top: "border-b",
  bottom: "border-t",
} as const;

/**
 * Only the corners facing the content are rounded — the two on the docked edge
 * meet the container and have nothing to round against.
 *
 * The scale is the kit's shared `SurfaceCorner`, the same one `Panel` takes,
 * so a panel and a side panel are described in one vocabulary and land on the
 * same radii. The values mirror `surfaceCornerClasses` exactly; they are
 * written out per side rather than composed because Tailwind only sees class
 * names it can read literally in the source.
 */
/**
 * The resize line's inset along its edge — each corner's radius (sm 4px, lg
 * 8px, 2xl 16px, 3xl 24px, 4xl 32px), so the line meets the corner where its
 * curve begins. `y` for left/right panels, `x` for top/bottom.
 */
const BAR_INSET: Record<Exclude<SurfaceCorner, "auto">, { x: string; y: string }> = {
  none: { x: "inset-x-0", y: "inset-y-0" },
  rounded: { x: "inset-x-1", y: "inset-y-1" },
  "rounded-sm": { x: "inset-x-2", y: "inset-y-2" },
  "rounded-md": { x: "inset-x-4", y: "inset-y-4" },
  "rounded-lg": { x: "inset-x-6", y: "inset-y-6" },
  "rounded-xl": { x: "inset-x-8", y: "inset-y-8" },
};

/**
 * The resize strip's *depth* — the one dimension a pointer has to land in,
 * since the strip already spans the whole edge along its other axis. Desktop's
 * 12px is a cursor's problem; on a device that cannot hover it is a thumb's,
 * and 24px is the WCAG 2.5.8 floor for a target.
 *
 * Not the kit's 44px control floor: `min-h-11` is what a discrete control a
 * user aims at must reach, whereas aiming along this edge is free. A 44px band
 * would lie over the content gutter beside the panel — deeper than the roomiest
 * `inset` gap (`INSET_GAP.lg`) — stealing taps from that content to serve a
 * drag that already works at 24.
 *
 * The strip grows *outward*, away from the panel edge it is anchored to, so the
 * bar and the grip pill stay exactly where they are.
 */
const HANDLE_STRIP: Record<
  "hoverable" | "touch",
  { horizontal: string; vertical: string }
> = {
  hoverable: { horizontal: "w-3", vertical: "h-3" },
  touch: { horizontal: "w-6", vertical: "h-6" },
};

const INNER_CORNER: Record<
  Exclude<SurfaceCorner, "auto">,
  Record<SidePanelSide, string>
> = {
  // (`"auto"` is absent by design: SidePanel's own default is `rounded`, and
  // corner lookups below resolve it to the theme default.)
  none: { right: "", left: "", top: "", bottom: "" },
  rounded: { right: "rounded-l-sm", left: "rounded-r-sm", top: "rounded-b-sm", bottom: "rounded-t-sm" },
  "rounded-sm": { right: "rounded-l-lg", left: "rounded-r-lg", top: "rounded-b-lg", bottom: "rounded-t-lg" },
  "rounded-md": { right: "rounded-l-2xl", left: "rounded-r-2xl", top: "rounded-b-2xl", bottom: "rounded-t-2xl" },
  "rounded-lg": { right: "rounded-l-3xl", left: "rounded-r-3xl", top: "rounded-b-3xl", bottom: "rounded-t-3xl" },
  "rounded-xl": { right: "rounded-l-4xl", left: "rounded-r-4xl", top: "rounded-b-4xl", bottom: "rounded-t-4xl" },
};

/**
 * Which edge the panel is docked to. `top` and `bottom` run the same motion on
 * the height axis: they open from the edge, fold to their header when
 * collapsed, and resize from the edge facing the content.
 */
export const SIDE_PANEL_SIDES = ["left", "right", "top", "bottom"] as const;
export type SidePanelSide = (typeof SIDE_PANEL_SIDES)[number];
/** @deprecated Every side now works docked and as an overlay; use `SidePanelSide`. */
export type SidePanelDockSide = SidePanelSide;

/**
 * Header padding and type scale, from the shared control scale. Both were
 * fixed at the `md` values, so a compact panel and a roomy one were the same
 * panel.
 */
/** Open/collapse timing — the kit's shared panel curve (see `PANEL_SLIDE_EASING`). */
const OPEN_DURATION_MS = PANEL_SLIDE_DURATION_MS;
const OPEN_EASING = PANEL_SLIDE_EASING;

/**
 * Layout + style containment on the animating shell. A `motion="layout"`
 * sweep relayouts the row every frame; containment is what bounds that work
 * to the shell's own subtree instead of letting it cascade into whatever the
 * page observes through it. `contain-intrinsic-size: auto` records the last
 * resolved size, so containment can never collapse a measured height — and
 * deliberately NO `paint` here: popovers, pickers and tooltips that render
 * outside this box are silently amputated by paint containment, a bug that
 * is invisible until someone opens a menu over the panel edge.
 */
const SHELL_CONTAINMENT: React.CSSProperties = {
  contain: "layout style",
  containIntrinsicSize: "auto",
};

/**
 * `stripPad` is the `subHeader`'s vertical rhythm: the header's `px`, a
 * tighter `py`. The strip sits directly under the header and must read as a
 * strip, not a second header — the Modal tabs-strip precedent (`py-2` under
 * a `py-4` header).
 */
const SIZE_TOKENS: Record<
  ControlSize,
  {
    pad: string;
    stripPad: string;
    title: string;
    subtitle: string;
    icon: IconSize;
  }
> = {
  xs: {
    pad: "px-2 py-1.5",
    stripPad: "px-2 py-1",
    title: "text-xs",
    subtitle: "text-[10px]",
    icon: "xs",
  },
  sm: {
    pad: "px-3 py-2",
    stripPad: "px-3 py-1.5",
    title: "text-xs",
    subtitle: "text-[11px]",
    icon: "xs",
  },
  md: {
    pad: "px-4 py-3",
    stripPad: "px-4 py-2",
    title: "text-sm",
    subtitle: "text-xs",
    icon: "sm",
  },
  lg: {
    pad: "px-5 py-3.5",
    stripPad: "px-5 py-2.5",
    title: "text-base",
    subtitle: "text-sm",
    icon: "sm",
  },
  xl: {
    pad: "px-6 py-4",
    stripPad: "px-6 py-3",
    title: "text-lg",
    subtitle: "text-sm",
    icon: "md",
  },
};


export interface SidePanelProps {
  /** Whether the panel is open */
  isOpen: boolean;
  /**
   * Sit in normal flow (for example a `PageBodyLayout` zone) instead of
   * overlaying the container. The panel keeps its own size, collapse
   * animation and resize handle; the space around it follows. Left/right
   * fill the parent's height, `bottom` its width.
   */
  docked?: boolean;
  /** Square the corners on the attached edge, including the collapsed rail.
   * Set false for a free-standing, fully rounded panel. @default true */
  flush?: boolean;
  /**
   * Called when the user clicks the close button (or the overlay scrim). A
   * `collapsible` panel shows no close button — it collapses and expands
   * instead.
   */
  onClose?: () => void;
  /** Panel title */
  title?: React.ReactNode;
  /** Secondary line rendered below the title */
  subtitle?: React.ReactNode;
  /** Width of the panel in px (default: 420) */
  width?: number;
  /** Height in px of a `top` / `bottom` panel. @default 240 */
  height?: number;
  /** Minimum height in px of a resizable `top` / `bottom` panel. @default 120 */
  minHeight?: number;
  /** Maximum height in px of a resizable `top` / `bottom` panel. @default 600 */
  maxHeight?: number;
  /** Optional icon rendered to the left of the title */
  icon?: React.ReactNode;
  /** Extra nodes rendered in the header next to the close button */
  headerActions?: React.ReactNode;
  /**
   * Pills and quick actions rendered in the title row just before the close
   * button — a status pill, a count, a quick toggle. Vertically centred with
   * the close button (same `items-center` row), and separate from
   * `headerActions` so buttons and pills can coexist:
   * `[collapse] [headerActions] [headerPills] [close]`.
   */
  headerPills?: React.ReactNode;
  /**
   * Non-scrolling strip between the title section and the body — filters,
   * tabs, context actions; anything that belongs to the panel as a whole and
   * must stay put while the body scrolls. Borderless like the rest of the
   * chrome (surfaces are variant-driven); style it through the
   * `data-sp-sub-header` hook.
   */
  subHeader?: React.ReactNode;
  /**
   * Sticky footer rendered at the bottom of the panel — `flex-none` outside
   * the scroll container, so it never scrolls with the body.
   */
  footer?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  closeIconSize?: IconSize;
  /**
   * Renders the handle on the panel's content-facing edge so the user can drag
   * it to resize — a finger, a pen or a mouse, all on one pointer path. On a
   * device that cannot hover the strip deepens from 12px to the 24px floor and
   * the edge paints its own hover rung at rest. The separator is also a tab
   * stop that answers the arrows, Home and End.
   * @default false
   */
  resizable?: boolean;
  /** Minimum width in px when resizable. @default 280 */
  minWidth?: number;
  /** Maximum width in px when resizable. @default 900 */
  maxWidth?: number;
  /**
   * Accent for the resize handle. The header's close / collapse buttons stay
   * neutral — chrome, not a call to action.
   */
  tone?: TrueColor;
  /** @deprecated Use `tone`, which is what every other component calls it. */
  color?: TrueColor;
  /**
   * Shared Panel surfaces; legacy sidebar names also accepted.
   *
   * On WebKitGTK (a Tauri desktop shell), `glass` and `liquid-glass` paint a
   * `backdrop-filter`, which is a **main-thread read-back of the backdrop on
   * every frame anything scrolls beneath it** — expensive for a panel beside
   * a busy stream. Prefer `simple` (or `elevated`) as the desktop-shell
   * surface default and reserve the glass family for surfaces over content
   * that does not scroll.
   * @default "outlined"
   */
  variant?: SidePanelVariant;
  /** Glass fill opacity, matching Panel. @default "frosted" */
  glassOpacity?: PanelProps["glassOpacity"];
  transparency?: PanelProps["transparency"];
  /** Backdrop vibrancy, matching Panel. */
  vibrancy?: PanelProps["vibrancy"];
  /** Highlight treatment for translucent surfaces. */
  specularMode?: PanelSpecularMode;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /**
   * Detach the panel from its container's edges, so it reads as a floating
   * card rather than a wall: a gap on the two edges beside the docked one —
   * top/bottom for a left/right panel, left/right for a top/bottom one — so
   * the panel is a little shorter (or narrower) than its container. Works
   * docked and as an overlay. `true` is `md` (16px); a size picks the gap
   * from the shared padding scale; `false` / `"none"` sits flush.
   *
   * Defaults to whatever the variant implies — `floating` and `floating-glass`
   * carry an offset in their own tokens, exactly as they do on `SideMenu`, so
   * they are inset unless you say otherwise. Everything else sits flush.
   */
  inset?: boolean | SurfacePadding;
  /**
   * Corner size, applied to the two corners facing the content. The shared
   * `SurfaceCorner` scale `Panel` takes, so the two land on the same radii.
   * `"auto"` resolves to the theme's container corner (`rounded-md`).
   * @default "rounded-md" (`DEFAULT_SURFACE_CORNER`)
   */
  corner?: SurfaceCorner;
  /**
   * Tone of the *surface*, separate from the accent. Kept apart for the same
   * reason as everywhere else: an accent that matches its own background has
   * nothing to stand out against.
   * @default "neutral"
   */
  surfaceTone?: SurfaceTone;
  /** Header padding and type scale. @default "md" */
  size?: ControlSize;
  /** Which edge to dock to. @default "right" */
  side?: SidePanelSide;
  /**
   * Dim the rest of the container while open: a backdrop that fades in with
   * the panel, swallows everything behind it, and closes the panel on click
   * (the same scrim `SideMenu` paints for its off-canvas state).
   *
   * The panel is `position: absolute`, so the backdrop dims its container's
   * box, not the viewport — the page-owning, scroll-locking, focus-trapping
   * version of this is `Modal`'s job.
   * @default false
   */
  overlay?: boolean;
  /**
   * Paint a subtle dither-noise (film-grain) texture over the panel
   * background, behind the content. Works in both light and dark mode
   * (multiply blend in light, overlay in dark — the same dither SideMenu
   * paints). @default false
   */
  noise?: boolean;
  /** Grain scale: 0.5 is fine, 2 is coarse (200px tile at 1).
   * Omit to preserve automatic sizing. Requires noise. */
  noiseScale?: number;
  /**
   * Let the user fold the panel to a rail: a chevron in the header collapses
   * it to `COLLAPSED_RAIL_WIDTH` (the WorkflowTracker rail's width), showing
   * an expand chevron and the title running vertically. A `top` / `bottom`
   * panel folds to a strip that tall, with the chevron and title laid along
   * it. @default false
   */
  collapsible?: boolean;
  /** Controlled collapse state; only applies when `collapsible`. */
  collapsed?: boolean;
  /** Initial uncontrolled collapse state. @default false */
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The vertical text of the collapsed rail. @default the `title` */
  collapsedLabel?: React.ReactNode;
  /**
   * How the panel takes and gives back its space.
   *
   * `"layout"` (default, historical): the flow size animates on the shared
   * panel curve, and the centre eases along with it. The honest cost: every
   * frame of that sweep relayouts the row, so anything observing the resized
   * subtree — a `ResizeObserver` (e.g. `ScrollArea`), a
   * `min-width: fit-content` floor — runs its full pass inside each frame of
   * the animation. That is the coupling slow engines feel.
   *
   * `"slide"`: the shell takes its **final** flow size in a single layout and
   * the content counter-animates `transform` + `opacity`, which WebKitGTK
   * composites on HTML elements (never `scaleX` — it distorts glyphs). The
   * trade, stated honestly: **the centre snaps to its new width instead of
   * easing; the panel still appears to sweep.** A closing slide panel fades
   * out in place (composited) before releasing its space — content cannot
   * sweep visibly out of a zero-width clipping shell.
   *
   * Under `prefers-reduced-motion` both modes collapse instantly — a
   * reduced-motion user gets no 450 ms layout animation to begin with.
   * @default "layout"
   */
  motion?: PanelMotion;
  /**
   * Key handler on the panel body. Exists so a consumer can add Escape-to-close
   * without wrapping the content in another element — the header sits inside
   * the panel, so a wrapper around `children` alone would miss keys pressed
   * while the close button has focus.
   */
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}

/**
 * SidePanel — slides in from any edge as an overlay inside its container.
 *
 * It is `position: absolute`, so it needs a positioned ancestor and fills that
 * box rather than the viewport. (The docstring used to claim `fixed`, which it
 * has never been.) Because it overlays rather than occupying a column, opening
 * it never reflows the content beside it.
 *
 * Docked (`docked`), it sits in flow — typically a `PageBodyLayout` zone — and
 * publishes its own width into that row's minimum-width floor (`motion`,
 * `collapsible` and the resize handle all keep working in flow; see
 * `PageBodyLayout`).
 *
 * Cost notes for desktop shells: `motion="layout"` (the default) sweeps the
 * flow size, and **everything observing the animating subtree runs its full
 * pass inside each frame of the sweep** — `motion="slide"` removes that
 * coupling at the cost of a snapped centre; `variant="glass"` /
 * `liquid-glass` carry a `backdrop-filter`, a main-thread read-back per frame
 * on WebKitGTK, so `simple` is the low-cost surface there.
 *
 * ```tsx
 * <SidePanel isOpen={open} onClose={() => setOpen(false)} title="Details">
 *   …detail content…
 * </SidePanel>
 * ```
 */
export const SidePanel: React.FC<SidePanelProps> = ({
  isOpen,
  docked = false,
  flush = true,
  onClose,
  title,
  subtitle,
  icon,
  width = 420,
  height = 240,
  minHeight = 120,
  maxHeight = 600,
  headerActions,
  headerPills,
  subHeader,
  footer,
  children,
  className,
  closeIconSize,
  resizable = false,
  minWidth = 280,
  maxWidth = 900,
  tone,
  color,
  variant = "outlined",
  glassOpacity,
  transparency,
  vibrancy,
  specularMode,
  raisedSurface = false,
  surfaceTone = "none",
  size = "md",
  side = "right",
  overlay = false,
  noise = false,
  noiseScale,
  inset,
  corner = DEFAULT_SURFACE_CORNER,
  collapsible = false,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  collapsedLabel,
  motion = "layout",
  onKeyDown,
}) => {
  const t = useKitT();
  // Read at render: the render that starts a transition *is* the collapse
  // toggle or the `isOpen` flip, so this is always fresh where it matters.
  // Inline `transition` values cannot be overridden by a stylesheet media
  // query (the `Progress` lesson), so the decision has to live here.
  const reduced = prefersReducedMotion();
  const slide = motion === "slide";
  // a11y (P1-2): an unnamed panel is an unidentifiable landmark/region.
  warnIfMissingTitle("SidePanel", title);
  // Top and bottom panels animate, collapse and resize on the height axis.
  const vertical = side === "top" || side === "bottom";
  const effectiveTone = tone ?? color ?? "neutral";
  const sizeToken = SIZE_TOKENS[size] ?? SIZE_TOKENS.md;
  const legacyVariant = variant in LEGACY_PANEL_VARIANTS;
  const panelVariant = resolvePanelVariant(variant);
  // Shadows/rings belong outside the clipping shell; the decorative Panel
  // supplies the fill, border, blur and highlights inside its rounded bounds.
  const panelOuterChrome = classNames(
    variantBaseStyles[panelVariant]
      .split(" ")
      .filter((token) => /^(dark:)?(shadow|ring)-/.test(token)),
    panelVariant === "liquid-glass" && getPanelToneStyles(surfaceTone).liquidShadow,
  );
  const surface = getSidebarSurfaceTokens(
    legacyVariant ? (variant as SidebarVariant) : "sidebar",
    getSurfaceAccentColor(surfaceTone),
  );
  const surfaceText = getSidePanelTextTokens(variant);
  // `offset` is how SideMenu marks a detached variant, so it is the honest
  // default for "should this float?" rather than a second list to keep in sync.
  const insetValue = inset ?? surface.offset !== "";
  const insetSize: ControlSize | null =
    insetValue === true ? "md" : insetValue === false || insetValue === "none" ? null : insetValue;
  const isInset = insetSize !== null;
  const insetGap = insetSize ? INSET_GAP[insetSize] : null;
  // The attached edge stays square throughout collapse, like the workflow
  // rail and SideMenu. Free-standing panels can opt into all four corners.
  const cornerClass = flush
    ? INNER_CORNER[corner === "auto" ? DEFAULT_SURFACE_CORNER : corner][side]
    : getSurfaceCornerClass(corner);
  // Inset outlines the three edges you can actually see; the docked one is
  // still flush against the container, so a rule there would double up with
  // whatever the container draws.
  const borderClass = surface.border
    ? `${surface.border} ${
        docked
          ? "border"
          : isInset
          ? INSET_BORDER[side]
          : surface.borderSides === "all"
            ? "border"
            : FLUSH_BORDER[side]
      }`
    : "";
  const shadowClass = side === "right" ? surface.shadowRight : surface.shadow;
  // Mount immediately on open so the opening animation can play.
  // Unmount only after the closing animation finishes (onTransitionEnd) —
  // or at once under `prefers-reduced-motion`, where there is no animation
  // to wait for (the `usePresence` rule: `transition: none` means no
  // `transitionend` will ever come, and the panel would linger unmounted-in-
  // spirit but mounted-in-fact forever).
  const [mounted, setMounted] = useState(isOpen);
  /**
   * Whether the panel has *finished* arriving, which is what drives its width
   * in `motion="layout"`.
   *
   * Opening used to snap. `mounted` and `isOpen` both became true in the same
   * render, so the element was inserted already at its full width — there was
   * no 0-width frame for the transition to start from. Closing looked right
   * only because the element was already mounted and wide, so the width change
   * had somewhere to animate from.
   *
   * Starting at `isOpen` means a panel that is open on first render appears
   * immediately, which is correct: there is nothing to animate into.
   */
  const [entered, setEntered] = useState(isOpen);
  const prevOpenRef = useRef(isOpen);

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (isOpen && !wasOpen) setMounted(true);
    if (!isOpen && wasOpen) {
      setEntered(false);
      // Reduced motion suppresses the transition, so nothing would ever
      // fire the `transitionend` that normally unmounts the panel.
      if (reduced) setMounted(false);
    }
  }, [isOpen, reduced]);

  /*
   * The handoff that used to live here read `offsetWidth` — a synchronous
   * layout flush — to make the browser compute the 0-width state once before
   * flipping to the target. The lesson it encoded is kept verbatim in spirit:
   * **a transition needs two computed styles, not two painted frames** — the
   * element must exist with a computed starting style before the target is
   * applied, or a fresh element never transitions from its own initial style
   * and opening teleports while closing animates. And the race the flush was
   * papering over — a bare `requestAnimationFrame` firing before React had
   * committed the 0-width element at all — is why it has to be *two* frames.
   *
   * But the flush is not what guarantees the from-state, and it was expensive
   * exactly when it hurt: a panel mounted while another panel was mid-collapse
   * landed its forced layout *inside* the animation. The "from" value is
   * already known to this component (0), so the chain just needs the browser
   * to own one frame at the from-state — which double-rAF guarantees with no
   * read at all: frame N style-lays-paints the committed 0-width element
   * (nothing flips until N+1), frame N+1 flips.
   */
  const shellRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (mounted && isOpen && !entered) {
      if (reduced || slide) {
        // Instant is instant: no start frame to hold.
        setEntered(true);
        return undefined;
      }
      let second = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setEntered(true));
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
      };
    }
    return undefined;
  }, [mounted, isOpen, entered, reduced, slide]);

  const handleTransitionEnd = (
    event: React.TransitionEvent<HTMLDivElement>,
  ) => {
    // transitionend bubbles: the resize handle's opacity fade would otherwise
    // unmount the panel mid-close.
    if (event.target !== event.currentTarget) return;
    // Slide mode never animates the flow size — its close is a composited
    // opacity fade on the shell itself, and that fade is what to unmount on.
    if (event.propertyName !== (slide ? "opacity" : vertical ? "height" : "width")) return;
    if (!isOpen) setMounted(false);
  };

  // ── Resizing ──────────────────────────────────────────────────────────────
  const [currentWidth, setCurrentWidth] = useState(width);
  const [currentHeight, setCurrentHeight] = useState(height);
  const isDraggingRef = useRef(false);
  /**
   * Mirrors `isDraggingRef` for rendering. The ref is what the pointer handlers
   * and the width-sync effect read (they run outside React's cycle and need
   * the current value), but a ref change re-renders nothing — so the grip's
   * pressed styling never appeared until an unrelated update flushed it.
   */
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);
  /** The single pointer owning the drag; every other contact is ignored. */
  const dragPointerIdRef = useRef<number | null>(null);
  /** Tears an in-flight drag down from anywhere — up, cancel, or unmount. */
  const stopDragRef = useRef<(() => void) | null>(null);
  // On a device that cannot hover, the strip deepens to thumb size and the edge
  // paints its own hover rung at rest — `group-hover` is not an affordance a
  // thumb can perform. `true` at first paint, so what renders there — and on
  // the server, and in every byte-identical twin test — is today's desktop tree.
  const canHover = useCanHover();

  // Keep currentWidth in sync if the width prop changes while not dragging
  useEffect(() => {
    if (!isDraggingRef.current) setCurrentWidth(width);
  }, [width]);
  useEffect(() => {
    if (!isDraggingRef.current) setCurrentHeight(height);
  }, [height]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!resizable) return;
      // One pointer at a time: a phone drags with a finger while a thumb rests
      // on the screen, and that second contact must not restart the delta from
      // its own coordinates. A right-drag never resized anything on purpose.
      if (isDraggingRef.current || e.button !== 0) return;
      e.preventDefault();
      isDraggingRef.current = true;
      setIsDragging(true);
      dragPointerIdRef.current = e.pointerId;
      startXRef.current = vertical ? e.clientY : e.clientX;
      startWidthRef.current = vertical ? currentHeight : currentWidth;
      // Capture so the release arrives wherever it happens. A touch pointer is
      // implicitly captured to the handle already, so its moves reach the
      // window either way — but capture also fixes a desktop strand: releasing
      // the mouse outside the window fires no `mouseup`, which left the drag
      // running and the body cursor painted `col-resize` for good. The call can
      // throw (the pointer may already be gone) and may be absent (jsdom).
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        /* nothing to capture — the window listeners still carry the drag */
      }

      const onPointerMove = (ev: PointerEvent) => {
        if (ev.pointerId !== dragPointerIdRef.current) return;
        // A bottom panel grows as the pointer moves up, a top one as it moves down.
        if (vertical) {
          const delta =
            side === "bottom"
              ? startXRef.current - ev.clientY
              : ev.clientY - startXRef.current;
          setCurrentHeight(
            Math.min(maxHeight, Math.max(minHeight, startWidthRef.current + delta)),
          );
          return;
        }
        // A right-docked panel grows as the pointer moves left; a left-docked
        // one grows as it moves right. The delta was hardcoded for the right,
        // so resizing a left panel ran backwards.
        const delta =
          side === "right"
            ? startXRef.current - ev.clientX
            : ev.clientX - startXRef.current;
        const next = Math.min(
          maxWidth,
          Math.max(minWidth, startWidthRef.current + delta),
        );
        setCurrentWidth(next);
      };
      document.body.style.userSelect = "none";
      document.body.style.cursor = vertical ? "row-resize" : "col-resize";
      // One teardown for both endings, because `pointercancel` is what a
      // *finger* drag actually gets when the browser takes the gesture over — an
      // iOS edge swipe, a system back-gesture. With no listener for it,
      // `isDragging` stayed latched: the panel stopped animating (the transition
      // is suppressed while dragging) and the body kept `user-select: none`.
      const stop = () => {
        dragPointerIdRef.current = null;
        stopDragRef.current = null;
        isDraggingRef.current = false;
        setIsDragging(false);
        document.body.style.userSelect = "";
        document.body.style.cursor = "";
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", stop);
        window.removeEventListener("pointercancel", stop);
      };
      stopDragRef.current = stop;
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", stop);
      window.addEventListener("pointercancel", stop);
    },
    [resizable, vertical, currentWidth, currentHeight, minWidth, maxWidth, minHeight, maxHeight, side],
  );

  // The host can close the panel while a finger is still down. Without this the
  // body kept `user-select: none` and a resize cursor permanently, and the
  // window kept a listener calling setState on a component that had unmounted.
  useEffect(() => () => stopDragRef.current?.(), []);

  const resolvedWidth = resizable ? currentWidth : width;
  const resolvedHeight = resizable ? currentHeight : height;

  // ── Collapsing ────────────────────────────────────────────────────────────
  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
  const isCollapsed = collapsible && (collapsed ?? internalCollapsed);
  const toggleCollapsed = () => {
    const next = !isCollapsed;
    if (collapsed === undefined) setInternalCollapsed(next);
    onCollapsedChange?.(next);
  };
  // What the shell is drawn at once open: the rail, or the panel's width.
  const shellWidth = isCollapsed ? COLLAPSED_RAIL_WIDTH : resolvedWidth;
  // Top/bottom fold to a strip as tall as the side rail is wide.
  const shellHeight = isCollapsed ? COLLAPSED_RAIL_WIDTH : resolvedHeight;

  // ── Slide mode (motion="slide") ─────────────────────────────────────────
  // The shell takes its final flow size in a single layout; the content
  // counter-animates along the sweep axis with the `kit-sp-sweep-*` keyframes
  // (transform + opacity only — the two properties WebKitGTK composites on
  // HTML elements). The distance is the same number the shell animates
  // between in layout mode: this code owns the geometry, it never measures
  // it back. Content sweeps toward the docked edge, so the sign follows
  // `side`; a closing panel fades the shell in place instead (content cannot
  // sweep out of a zero-width clipping shell without painting over the
  // centre — that is what `overflow: hidden` is for).
  const sweepAxisSize = vertical ? resolvedHeight : resolvedWidth;
  const [sweep, setSweep] = useState<
    { dir: "in" | "out"; distance: number } | null
  >(null);
  const sweepKeyRef = useRef(`${isOpen}:${isCollapsed}`);
  useEffect(() => {
    const key = `${isOpen}:${isCollapsed}`;
    const prev = sweepKeyRef.current;
    sweepKeyRef.current = key;
    if (!slide || reduced || key === prev) return;
    const [wasOpen, wasCollapsed] = prev.split(":").map((v) => v === "true");
    if (!isOpen) {
      setSweep(null); // a close is the shell's fade, not the content's sweep
      return;
    }
    if (!wasOpen) {
      setSweep({ dir: "in", distance: sweepAxisSize });
    } else if (isCollapsed !== wasCollapsed) {
      setSweep({
        dir: isCollapsed ? "out" : "in",
        distance: Math.max(1, sweepAxisSize - COLLAPSED_RAIL_WIDTH),
      });
    }
    // Deps include the sizes only so a resize re-checks the key (a no-op);
    // the sweep itself fires exclusively on open/collapse transitions.
  }, [slide, reduced, isOpen, isCollapsed, sweepAxisSize]);
  const sweepStyle: React.CSSProperties | undefined =
    slide && sweep && !reduced
      ? ({
          // `both` fill: an "out" sweep holds its end state (offset + hidden),
          // which is exactly the resting state of the inert collapsed content.
          ...(vertical
            ? { "--sp-sweep-y": `${(side === "top" ? -1 : 1) * sweep.distance}px` }
            : { "--sp-sweep-x": `${(side === "left" ? -1 : 1) * sweep.distance}px` }),
          animation: `kit-sp-sweep-${vertical ? "y" : "x"}-${sweep.dir} ${OPEN_DURATION_MS}ms ${OPEN_EASING} both`,
        } as React.CSSProperties)
      : undefined;

  // A slide-mode close is a composited fade: the shell keeps its pre-close
  // size (one layout), fades out, and releases the space when the fade ends.
  const closingSlide = slide && !isOpen && !reduced;

  // ── Zone floor publish (PageBodyLayout) ─────────────────────────────────
  // `PageBodyLayout` floors its row at the zones' widths without ever
  // measuring or storing them — the lesson that "a layout must not own
  // behaviour its children already have" stays intact: the layout keeps no
  // state, the zone publishes its own known number. Custom properties only
  // inherit *downward*, so publishing *up* to the row's `calc()` floor is a
  // direct style write the zone performs on `[data-page-row]` — with the
  // numbers this component already uses to size its shell, never read back
  // from the DOM.
  const dockRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!docked) return;
    const prop =
      side === "left"
        ? "--page-zone-min-left"
        : side === "right"
        ? "--page-zone-min-right"
        : undefined;
    if (!prop) return; // top/bottom zones never widen the row's zone floor
    const row = dockRef.current?.closest<HTMLElement>("[data-page-row]");
    if (!row) return;
    row.style.setProperty(prop, `${shellWidth}px`);
    return () => {
      row.style.removeProperty(prop);
    };
    // `isOpen` is a dependency so closing runs the cleanup — a closed panel
    // occupies nothing and must stop flooring the row.
  }, [docked, side, shellWidth, isOpen]);

  // The kit's one collapse toggle (shared with the WorkflowTracker rail), at
  // the close button's size so it takes its place exactly.
  const collapseButton = (label: string) => (
    <CollapseToggleButton
      collapsed={isCollapsed}
      edge={side}
      size={closeIconSize ?? sizeToken.icon}
      onClick={toggleCollapsed}
      aria-label={label}
    />
  );

  // Keyboard resize (WCAG 2.1.1) so the separator is not pointer-only. The
  // directions mirror the mouse drag: a right-docked panel grows on
  // ArrowLeft (pointer moves left), a left-docked one grows on ArrowRight.
  const onSeparatorKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!resizable) return;
      const step = 20;
      // Arrows mirror the pointer: the key pointing away from the docked
      // edge grows the panel.
      const growKey = { right: "ArrowLeft", left: "ArrowRight", bottom: "ArrowUp", top: "ArrowDown" }[side];
      const shrinkKey = { right: "ArrowRight", left: "ArrowLeft", bottom: "ArrowDown", top: "ArrowUp" }[side];
      const grow = e.key === growKey;
      const shrink = e.key === shrinkKey;
      const [min, max, current, set] = vertical
        ? [minHeight, maxHeight, currentHeight, setCurrentHeight]
        : [minWidth, maxWidth, currentWidth, setCurrentWidth];
      if (e.key === "Home") {
        e.preventDefault();
        set(min);
        return;
      }
      if (e.key === "End") {
        e.preventDefault();
        set(max);
        return;
      }
      if (!grow && !shrink) return;
      e.preventDefault();
      set(Math.min(max, Math.max(min, current + (grow ? step : -step))));
    },
    [resizable, vertical, side, currentWidth, currentHeight, minWidth, maxWidth, minHeight, maxHeight],
  );

  if (!mounted || (docked && !isOpen)) return null;

  // The handle rides the panel's outer edge, so it tracks the same value the
  // width animates to — and carries the same transition, or it would jump to
  // its final position while the panel was still opening. Slide mode and
  // reduced motion have no edge sweep to ride, so the handle simply sits at
  // the final edge.
  const edgeOffset =
    slide || reduced || entered ? (vertical ? shellHeight : shellWidth) : 0;
  // The resize bar and the grip's active layer share one paint: hover reveals
  // it, dragging deepens the tone as well as the opacity, so "grabbed" reads
  // differently from "pointer happens to be here". With no hover to perform,
  // the hover rung *is* the resting rung — the line and the grip paint what a
  // desktop panel paints under the cursor, so the whole edge reads as grabbable
  // and a drag still deepens under the finger. The two rungs stay legible on a
  // phone, where "the pointer happens to be here" cannot be shown at all.
  const barTone = isDragging
    ? `opacity-100 bg-${effectiveTone}-500`
    : canHover
      ? `bg-${effectiveTone}-400 opacity-0 group-hover:opacity-70 group-active:opacity-100`
      : `bg-${effectiveTone}-400 opacity-70`;
  // The grip is solid in every state: same paint as the bar, at full strength.
  const gripTone = isDragging
    ? `opacity-100 bg-${effectiveTone}-500`
    : canHover
      ? `bg-${effectiveTone}-400 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100`
      : `bg-${effectiveTone}-400 opacity-100`;
  // The handle sits on the panel's inner edge: offset from the docked edge by
  // the panel's own size, so the CSS property is simply the side.
  const edgeProperty = side;
  const handleStyle: React.CSSProperties = {
    [edgeProperty]: edgeOffset,
    // Without this the browser claims a finger drag as a page scroll and the
    // panel never sees a second move event. Inline rather than a `touch-none`
    // class, the way `InspectorResize`'s handle does it: it is a behaviour
    // switch on one element, not chrome. The handle is a sibling of the panel,
    // never inside a scroller, so no ancestor's `touch-action` intersects.
    touchAction: "none",
    ...(isDragging
      ? null
      : reduced
      ? null // nothing to ease into — reduced motion suppresses the ride
      : slide
      ? closingSlide
        ? {
            // Out with the panel: a composited fade, and the sweep is over
            // once the shell unmounts. Click-through while it fades.
            opacity: 0,
            pointerEvents: "none" as const,
            transition: `opacity ${OPEN_DURATION_MS}ms ${OPEN_EASING}`,
          }
        : null // slide: the edge snapped with the shell; nothing to track
      : {
          transition: `${edgeProperty} ${OPEN_DURATION_MS}ms ${OPEN_EASING}, opacity ${OPEN_DURATION_MS}ms ${OPEN_EASING}`,
        }),
  };
  /*
   * Collapsed, the handle is not removed but parked: on the rail's edge,
   * invisible, out of the tab order and the accessibility tree, click-through.
   * Unmounting it made expanding look broken — the handle re-mounted already
   * at its final position (a fresh element has no earlier style to transition
   * from) while the panel edge was still sweeping out from the rail.
   */
  const handleParked = isCollapsed;

  const panel = (
    <>
      <div
        ref={shellRef}
        data-sp-shell
        data-collapsed={collapsible ? isCollapsed : undefined}
        className={classNames(
          docked
            ? classNames("relative shrink-0 overflow-hidden", vertical ? "w-full" : "h-full")
            : "absolute z-40 overflow-hidden",
          !docked &&
            (vertical
              ? insetGap ? insetGap.x : "left-0 w-full"
              : insetGap ? insetGap.y : "top-0 h-full"),
          !docked && { right: "right-0", left: "left-0", top: "top-0", bottom: "bottom-0" }[side],
          cornerClass,
          legacyVariant && borderClass,
          legacyVariant ? shadowClass : panelOuterChrome,
        )}
        style={
          slide
            ? {
                // Slide mode: the final flow size, once, no size transition.
                // A closing panel holds this size while it fades (composited)
                // and releases it at the end in a single layout.
                ...(vertical ? { height: shellHeight } : { width: shellWidth }),
                ...SHELL_CONTAINMENT,
                ...(closingSlide
                  ? {
                      opacity: 0,
                      transition: `opacity ${OPEN_DURATION_MS}ms ${OPEN_EASING}`,
                    }
                  : null),
              }
            : {
                ...(vertical
                  ? { height: reduced || entered ? shellHeight : 0 }
                  : { width: reduced || entered ? shellWidth : 0 }),
                ...SHELL_CONTAINMENT,
                // Inline rather than `transition-[width] duration-… ease-…`: an
                // arbitrary easing utility would have to survive the safelist,
                // and this curve is not themeable anyway. It decelerates hard
                // at the end, which is what stops the panel feeling like it
                // snaps into place. Suppressed while resizing so the panel
                // tracks the pointer exactly rather than lagging a third of a
                // second behind it — and under `prefers-reduced-motion`, where
                // an instant collapse is the whole point (no duration means no
                // `transitionend` either; the close effect unmounts directly).
                transition:
                  isDragging || reduced
                    ? undefined
                    : `${vertical ? "height" : "width"} ${OPEN_DURATION_MS}ms ${OPEN_EASING}`,
              }
        }
        onTransitionEnd={handleTransitionEnd}
      >
        {/*
          Fill and blur on their own layer, carrying the radius themselves —
          the same split SideMenu uses.

          It used to sit on the content container, a square-cornered box relying
          on the shell's `overflow-hidden` to round it. A backdrop-filtered
          element does not reliably clip to a rounded ancestor: the blur paints
          into its own context and leaves a visible nick at each corner. The
          fix is for the thing being rounded to know its own radius.
        */}
        <div
          aria-hidden="true"
          data-sp-fill="true"
          className={classNames(
            "pointer-events-none absolute inset-0",
            legacyVariant && surface.fill,
            cornerClass,
          )}
        >
          {!legacyVariant && (
            <Panel
              variant={panelVariant}
              tone={surfaceTone}
              glassOpacity={glassOpacity}
              transparency={transparency}
              vibrancy={vibrancy}
              specularMode={specularMode}
              raisedSurface={raisedSurface}
              padding="none"
              corner="none"
              className="h-full w-full"
              style={{ borderRadius: "inherit" }}
            />
          )}
        </div>
        {/* Dither-noise layer — over the fill, under the content (which is
          `relative`), so it reads as a background grain. Multiply in light
          (overlay is a no-op on a white base), overlay in dark — the same
          dither SideMenu paints. */}
        {noise && (
          <div
            aria-hidden="true"
            data-sp-noise="true"
            className={classNames(
              "pointer-events-none absolute inset-0",
              getNoiseBlendClasses(),
              cornerClass,
            )}
            style={{ backgroundImage: NOISE_BACKGROUND_IMAGE, backgroundSize: getNoiseBackgroundSize(noiseScale) }}
          />
        )}

        {/* Content — fixed at the target width so it never squishes during the
          width animation, it just gets clipped. Anchoring it to the edge the
          panel is docked against turns that clip into a slide: a left panel
          must hang off its own right edge, a right panel off its left (the
          default), or the reveal reads as a wipe. The same on the height
          axis: a top panel hangs off its bottom edge, a bottom panel off its
          top (the default). Transparent: the fill is the
          layer above, so header, body and footer are all rounded by one
          container instead of each having to know about corners. */}
        {/* Consumer passthrough (React.KeyboardEventHandler), not the
              panel's own interaction. */}
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- passthrough keyboard prop */}
        <div
          data-sp-content
          // Collapsed, the full panel stays mounted (its state survives) but
          // out of reach: inert, faded, clipped by the rail-width shell.
          inert={isCollapsed || undefined}
          aria-hidden={isCollapsed || undefined}
          className={classNames(
            "flex flex-col transition-opacity duration-200 motion-reduce:transition-none",
            side === "top" ? "absolute inset-x-0 bottom-0" : "relative h-full",
            side === "left" && "ml-auto",
            isCollapsed && "opacity-0",
            className,
          )}
          // Fixed at the target size so the content clips rather than
          // squishing while the shell animates; a bottom panel keeps its
          // header at the top as it folds.
          style={
            vertical
              ? { height: resolvedHeight, ...sweepStyle }
              : { width: resolvedWidth, ...sweepStyle }
          }
          onKeyDown={onKeyDown}
        >
          {/* ── Header ─────────────────────────────────────────────── */}
          <div
            className={classNames(
              "relative flex flex-none items-center justify-between gap-3",
              sizeToken.pad,
            )}
          >
            {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
            <div className="min-w-0 flex-1">
              {title && (
                <h3
                  className={classNames(
                    "truncate font-semibold",
                    sizeToken.title,
                    surfaceText.heading,
                  )}
                >
                  {title}
                </h3>
              )}
              {subtitle && (
                <p
                  className={classNames(
                    "mt-0.5 truncate",
                    sizeToken.subtitle,
                    surfaceText.muted,
                  )}
                >
                  {subtitle}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1 pt-0.5">
              {collapsible &&
                collapseButton(
                  t("kit.sidepanel.collapse"),
                )}
              {headerActions}
              {headerPills && (
                /* Centring with the close button is structural: pills and the
                  close button are siblings of this `items-center` row, so the
                  cluster's `pt-0.5` keeps the whole line (close included)
                  optically level with the title. */
                <div data-sp-header-pills className="flex items-center gap-1">
                  {headerPills}
                </div>
              )}
              {onClose && !collapsible && (
                <IconButton
                  icon="Close"
                  size={closeIconSize ?? sizeToken.icon}
                  variant="ghost"
                  color="neutral"
                  onClick={onClose}
                  aria-label={t("kit.sidepanel.closeAria")}
                />
              )}
            </div>
          </div>

          {/* ── Sub-header strip ───────────────────────────────────── */}
          {/* `flex-none` *outside* the scroll container below, so it stays
            put while the body scrolls. Borderless like the rest of the
            chrome — a hardcoded hairline would cut straight through a glass
            surface (the Modal lesson) — consumers style it through
            `data-sp-sub-header`. Inside `data-sp-content`, so collapsing
            hides it with everything else (`inert` + `opacity-0`), and the
            top/bottom panels stack it on the same flex column for free. */}
          {subHeader && (
            <div
              data-sp-sub-header
              className={classNames("relative flex-none", sizeToken.stripPad)}
            >
              {subHeader}
            </div>
          )}

          {/* ── Body ───────────────────────────────────────────────── */}
          <div className="relative flex-1 min-h-0 overflow-y-auto">
            {children}
          </div>

          {/* ── Footer ─────────────────────────────────────────────── */}
          {footer && (
            <div className={classNames("relative flex-none", sizeToken.pad)}>
              {footer}
            </div>
          )}
        </div>

        {/* ── Collapsed rail — the expand chevron and the label. A side
            panel's runs down the rail with vertical text; a top/bottom
            panel's is the same pair laid along a strip. ── */}
        {isCollapsed && (
          <div
            data-sp-collapsed
            className={classNames(
              "absolute flex items-center gap-3",
              vertical
                ? "inset-x-0 top-0 flex-row px-3"
                : classNames("inset-y-0 flex-col py-3", side === "right" ? "left-0" : "right-0"),
            )}
            style={vertical ? { height: COLLAPSED_RAIL_WIDTH } : { width: COLLAPSED_RAIL_WIDTH }}
          >
            {collapseButton(t("kit.sidepanel.expand"))}
            {(collapsedLabel ?? title) && (
              <span
                data-sp-collapsed-label
                className={classNames(
                  "truncate text-xs font-semibold uppercase tracking-[0.2em]",
                  vertical ? "min-w-0" : "min-h-0 [writing-mode:vertical-rl]",
                  surfaceText.muted,
                )}
              >
                {collapsedLabel ?? title}
              </span>
            )}
          </div>
        )}
      </div>

      {/*
        The scrim sits after the panel in the DOM (z-index decides the stack,
        not order — and existing tests read `container.firstChild` as the
        panel). `aria-hidden`: it carries no content and adds no tab stop; the
        panel's own close button stays the keyboard path. Clicks anywhere on it
        close, mirroring the panel's close button so the pointer and keyboard
        stories agree.
      */}
      {overlay && !docked && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="absolute inset-0 z-30 bg-black/20 backdrop-blur-sm"
          style={{
            // A collapsed panel is a rail beside the content, not a sheet
            // over it — the scrim steps back with it. Slide mode has no
            // entered-sweep to fade in behind, and reduced motion takes the
            // scrim off at once (there is no 450 ms fade to wait out).
            opacity:
              (slide || reduced ? isOpen : entered) && !isCollapsed ? 1 : 0,
            // Not clickable until it has faded in: a double-click-open
            // gesture must not have its second click eaten by the scrim.
            pointerEvents:
              isOpen && (slide || reduced || entered) && !isCollapsed
                ? "auto"
                : "none",
            transition: reduced
              ? undefined
              : `opacity ${OPEN_DURATION_MS}ms ${OPEN_EASING}`,
          }}
        />
      )}

      {/* Drag handle — a sibling of the panel, not a child of it, so it can sit
          *outside* the panel edge; inside, the panel's `overflow-hidden` would
          clip anything drawn past its border.

          Shape follows SmartGridLayout's column resizer: a wide transparent hit
          area with a `rounded-full` pill inside. The pill runs nearly the full
          height because the edge is grabbed at whatever point the pointer
          happens to be at, so the affordance has to be visible there too. */}
      {resizable && (
        // ARIA 1.2 resizable separator: focusable (tabIndex), arrow keys /
        // Home / End resize, aria-valuenow|min|max report the width. Parked
        // (collapsed), it drops the role and every aria-* and leaves the tab
        // order — see `handleParked`.
        <div
          data-sp-handle
          onPointerDown={handleParked ? undefined : onPointerDown}
          onKeyDown={handleParked ? undefined : onSeparatorKeyDown}
          role={handleParked ? undefined : "separator"}
          aria-hidden={handleParked || undefined}
          aria-orientation={handleParked ? undefined : vertical ? "horizontal" : "vertical"}
          aria-label={handleParked ? undefined : t("kit.sidepanel.resize")}
          aria-valuenow={handleParked ? undefined : vertical ? resolvedHeight : resolvedWidth}
          aria-valuemin={handleParked ? undefined : vertical ? minHeight : minWidth}
          aria-valuemax={handleParked ? undefined : vertical ? maxHeight : maxWidth}
          tabIndex={handleParked ? -1 : 0}
          className={classNames(
            "group absolute z-40 bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 dark:focus-visible:ring-blue-500",
            HANDLE_STRIP[canHover ? "hoverable" : "touch"][
              vertical ? "vertical" : "horizontal"
            ],
            vertical ? "cursor-row-resize" : "cursor-col-resize",
            vertical
              ? insetGap ? insetGap.x : "inset-x-0"
              : insetGap ? insetGap.y : "inset-y-0",
            handleParked && "pointer-events-none opacity-0",
          )}
          style={handleStyle}
        >
          {/*
            Opacity on a solid fill, not colour alpha — the same treatment
            SplitView's resizer uses. The previous version tinted with
            `group-hover:bg-{tone}-300/60` and friends, none of which were
            safelisted, so the handle highlighted in no tone at all.
          */}
          <span
            className={classNames(
              // A hairline bar, centred on the panel edge (2px wide at -1px),
              // so the grip below sits on it as a bulge on one centre line.
              // Inset by the corner radius, so the line stops where the
              // rounded corner starts instead of running past the curve.
              "absolute rounded-full transition duration-150",
              BAR_INSET[corner === "auto" ? DEFAULT_SURFACE_CORNER : corner][vertical ? "x" : "y"],
              {
                right: "w-0.5 -right-px",
                left: "w-0.5 -left-px",
                bottom: "h-0.5 -bottom-px",
                top: "h-0.5 -top-px",
              }[side],
              barTone,
            )}
          />
          {/*
            The grip — a short pill centred on the edge, also centred on the
            bar: wider than it, so on hover it reads as a bulge on the line.
            Two stacked layers rather than hover colour classes (which would
            need safelisting per tone): a faint neutral one at rest that fades
            out, and one painted exactly like the bar that fades in with it —
            so the bulge always takes the bar's colour, and deepens with it.
          */}
          <span
            aria-hidden="true"
            data-sp-grip
            className={classNames(
              "pointer-events-none absolute",
              vertical
                ? classNames("left-1/2 h-1 w-10 -translate-x-1/2", side === "bottom" ? "-bottom-0.5" : "-top-0.5")
                : classNames("top-1/2 h-10 w-1 -translate-y-1/2", side === "right" ? "-right-0.5" : "-left-0.5"),
            )}
          >
            <span
              data-sp-grip-rest
              className={classNames(
                "absolute inset-0 rounded-full bg-neutral-300 transition-opacity duration-150 dark:bg-neutral-600",
                // The neutral layer hands over to the tone layer, which is what
                // hover does — with no hover to wait for, it hands over at rest.
                isDragging || !canHover
                  ? "opacity-0"
                  : "opacity-100 group-hover:opacity-0 group-focus-visible:opacity-0",
              )}
            />
            <span
              data-sp-grip-active
              className={classNames("absolute inset-0 rounded-full transition duration-150", gripTone)}
            />
          </span>
        </div>
      )}
    </>
  );

  // Docked, the shell and its handle share a positioned box the size of the
  // panel, so the handle rides the panel's inner edge exactly as it rides the
  // container's in the overlay case — and the zone around it sizes to it.
  return docked ? (
    <div
      ref={dockRef}
      data-sp-dock
      className={classNames(
        "relative flex shrink-0",
        vertical ? "w-full flex-col" : "h-full",
        // Inset docked: the gap is padding on the wrapper, so the panel is
        // shorter (narrower) than its zone; the handle matches it above.
        insetGap && (vertical ? insetGap.px : insetGap.py),
      )}
    >
      {panel}
    </div>
  ) : (
    panel
  );
};

export default SidePanel;
