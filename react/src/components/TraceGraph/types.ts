import type React from "react";
import type { PanelProps } from "../Panel";
import type { GridBackgroundProps } from "../GridBackground";
import type { TrueColor } from "../../theme/Theme";
import type { TraceBackEdgeRoute, TraceDiagnostic, TraceGraphEdge, TraceGraphLayout, TraceGraphNode } from "../../../../common/traceGraph/model";
import type { TraceFollowMode, TraceGraphViewport } from "../../../../common/traceGraph/camera";
export type { TraceBackEdgeRoute, TraceDiagnostic, TraceGraphEdge, TraceGraphLayout, TraceGraphNode, TraceGraphStatus, TraceLineStyle } from "../../../../common/traceGraph/model";
export type { TraceFollowMode, TraceGraphViewport } from "../../../../common/traceGraph/camera";

export interface TraceGraphHandle {
  fit: (animate?: boolean) => void;
  zoomTo: (zoom: number, animate?: boolean) => void;
  focusNodes: (ids: readonly string[], animate?: boolean) => void;
  pauseFollowing: () => void;
  resumeFollowing: () => void;
  getViewport: () => TraceGraphViewport;
}
export type TraceGraphGlow = "all" | "active" | "none";
export type TraceGraphLabelPosition = "top" | "right" | "left";
export interface TraceGraphProps extends Omit<PanelProps, "children" | "tone"> {
  /** Untinted neutral panel chrome; node and edge tones are preserved. */
  tone?: PanelProps["tone"] | "none";
  nodes: readonly TraceGraphNode[];
  edges: readonly TraceGraphEdge[];
  layout?: TraceGraphLayout;
  /** Shape of return connections. Same-column connections always use an arc. @default "rounded" */
  backEdgeRoute?: TraceBackEdgeRoute;
  height?: number;
  /**
   * Minimum height of the graph viewport, in CSS pixels (number) or any CSS
   * length (string, e.g. `"40vh"`, `"12rem"`). Unset — the current behavior:
   * `height` (or the measured parent under `fullHeight`) rules alone. Set —
   * the viewport never renders shorter than this: a number raises a smaller
   * `height` and floors a smaller `fullHeight` parent; a string rides on the
   * canvas's CSS `min-height`, so `%`/`vh` floors work without the kit
   * measuring them. An invalid value — NaN, negative, blank — behaves as
   * unset.
   */
  minHeight?: number | string;
  /** Fill the height of a parent with a defined height (overrides `height`). */
  fullHeight?: boolean;
  /** Fill the available width. @default true */
  fullWidth?: boolean;
  /** Explicit ids override status-derived running nodes/edges. */
  activeNodeIds?: readonly string[];
  activeEdgeIds?: readonly string[];
  selectedNodeId?: string | null;
  defaultSelectedNodeId?: string | null;
  onNodeSelect?: (node: TraceGraphNode | null) => void;
  onEdgeSelect?: (edge: TraceGraphEdge | null) => void;
  renderNodeTooltip?: (node: TraceGraphNode) => React.ReactNode;
  renderNodePopover?: (node: TraceGraphNode) => React.ReactNode;
  followMode?: TraceFollowMode;
  defaultFollowMode?: TraceFollowMode;
  onFollowModeChange?: (mode: TraceFollowMode) => void;
  onViewportChange?: (viewport: TraceGraphViewport) => void;
  onDiagnostics?: (diagnostics: readonly TraceDiagnostic[]) => void;
  onRendererChange?: (backend: "webgl2" | "canvas2d") => void;
  renderer?: "auto" | "canvas";
  minZoom?: number;
  maxZoom?: number;
  /**
   * Keep the whole graph in frame: the minimum zoom becomes the level where
   * everything fits — capped at 100%, so a small graph rests at natural size
   * instead of being force-spread — and zooming out further is disabled.
   */
  disableZoomOutWhenFitted?: boolean;
  animation?: boolean;
  /** Boolean values remain supported: true means all, false means none. */
  glow?: TraceGraphGlow | boolean;
  /** Point halo strength for both idle and active junctions, 0–3. Default 1.
   * Halo radius shrinks with zoom; does not change dot or selection size. */
  junctionGlowIntensity?: number;
  /** Animated sparks on active points/paths; requires glow and animation. */
  sparkles?: boolean;
  /** Spark opacity/strength, clamped to 0–3. Default 1. */
  sparkleIntensity?: number;
  /** Spark travel and flare speed multiplier, clamped to 0–4. Default 1. */
  sparkleSpeed?: number;
  /** Maximum pulse radius as a multiple of dot radius. 2.5 = 250%. Range 0–6. */
  pulseScale?: number;
  /** @deprecated Use pulseScale. Converted to a dot-relative scale (value / 4). */
  flareSize?: number;
  /**
   * Label pass: `true` paints labels at readable zoom, `"hover"` reveals labels
   * only for hovered items (and a hovered line's endpoints), `false` hides them.
   * The selected and keyboard-focused nodes keep their labels in every mode.
   */
  showLabels?: boolean | "hover";
  /** Preferred side for node labels; collision handling may choose another. @default "top" */
  labelPosition?: TraceGraphLabelPosition;
  /** Passive hover preview: hovering a node emphasizes it; hovering a line gives the line and both endpoints the selected treatment. @default true */
  hoverHighlight?: boolean;
  showControls?: boolean;
  /**
   * Decorative lattice behind the canvas, mirroring AgentMap's. Default: a
   * dot pattern tinted by `gridTone`. Set false to hide it; pass an object
   * to override the GridBackground settings — `grid.lineColor` overrides
   * `gridTone`, and `grid.shimmer` animates the dots (dots only).
   */
  grid?: boolean | Pick<GridBackgroundProps, "pattern" | "size" | "lineColor" | "dotSize" | "shimmer" | "opacity" | "fade" | "fadeStart">;
  /** Theme color of the grid lattice. @default "auto" — follows the component `tone`; an untinted component renders blue. */
  gridTone?: TrueColor | "auto";
  ariaLabel?: string;
  emptyState?: React.ReactNode;
  /** Copy overrides; all built-in copy is also available in kit.traceGraph. */
  labels?: Partial<Record<"fit" | "zoomIn" | "zoomOut" | "search" | "follow" | "resume" | "pause" | "details" | "close" | "help" | "empty", string>>;
}
