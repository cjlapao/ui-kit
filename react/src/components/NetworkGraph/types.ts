import type { SurfaceTone, ButtonVariant, ButtonWeight, SurfacePadding } from "../../theme/Theme";
import type { PanelProps } from "../Panel";
import type { TrueColor } from "../../theme/Theme";
import type { GridBackgroundProps } from "../GridBackground";
import type { InspectorSizingProps } from "../internal/InspectorResize";

export interface NetworkGraphNode {
  id: string;
  label?: string;
  community?: string;
  tone?: TrueColor;
  /** World coordinates. Supply both to bypass automatic placement. */
  x?: number;
  y?: number;
  /** Radius in world units, clamped to 1–40. Default: 4. */
  radius?: number;
}
export interface NetworkGraphEdge {
  id: string;
  source: string;
  target: string;
  tone?: TrueColor;
}
export interface NetworkGraphCommunity {
  id: string;
  label: string;
  tone?: TrueColor;
}
export interface NetworkGraphViewport {
  x: number;
  y: number;
  zoom: number;
}
/** Derived details about the selected node, handed to inspector renderers. */
export interface NetworkGraphSelectionInfo {
  /** Node label, falling back to the id. */
  label: string;
  /** Community metadata when the node belongs to a community. */
  community?: NetworkGraphCommunity;
  /** Number of visible and hidden connections the node has. */
  connectionCount: number;
  /** Direct neighbours, in declaration order. */
  neighbors: readonly NetworkGraphNode[];
}
/** Helpers the built-in inspector actions use, also passed to custom action renderers. */
export interface NetworkGraphInspectorHelpers {
  /** Pan the canvas so the selected node sits in the middle of the viewport. */
  centerOnNode: () => void;
  /** Clear the selection, closing the inspector. */
  close: () => void;
}
export interface NetworkGraphProps extends InspectorSizingProps, Pick<
  PanelProps,
  | "variant"
  | "tone"
  | "corner"
  | "glassOpacity"
  | "vibrancy"
  | "specularMode"
  | "raisedSurface"
  | "className"
  | "style"
  | "loading"
  | "disabled"
  | "title"
  | "description"
> {
  nodes: readonly NetworkGraphNode[];
  edges: readonly NetworkGraphEdge[];
  communities?: readonly NetworkGraphCommunity[];
  /** Height of the graph viewport, in CSS pixels. Default: 480. */
  height?: number;
  /**
   * Minimum height of the graph viewport, in CSS pixels (number) or any CSS
   * length (string, e.g. `"40vh"`, `"12rem"`). Unset — the current behavior:
   * `height` (or the measured parent under `fullHeight`) rules alone. Set —
   * the viewport never renders shorter than this: a number raises a smaller
   * `height` and floors a smaller `fullHeight` parent (and still respects the
   * component's own hard floor); a string rides on the element's CSS
   * `min-height`, so `%`/`vh` floors work without the kit measuring them. An
   * invalid value — NaN, negative, blank — behaves as unset.
   */
  minHeight?: number | string;
  selectedNodeId?: string | null;
  defaultSelectedNodeId?: string | null;
  onNodeSelect?: (node: NetworkGraphNode | null) => void;
  /** Omit for internal filtering. Unknown communities are inferred from nodes. */
  visibleCommunityIds?: readonly string[];
  onVisibleCommunitiesChange?: (ids: string[]) => void;
  highlightedEdgeIds?: readonly string[];
  showCommunities?: boolean;
  /** Wrap the legend in a Panel. Default: false. */
  legendPanel?: boolean;
  /** Legend Panel surface; auto follows the graph variant. Default: auto. */
  legendVariant?: "auto" | NonNullable<PanelProps["variant"]>;
  /** Legend Panel tone; auto follows the graph tone. Default: auto. */
  legendTone?: "auto" | SurfaceTone;
  /** Auto places the legend right at 600px available width, otherwise below. */
  legendPosition?: "auto" | "right" | "bottom";
  /** Reveal a details inspector alongside the graph when a node is selected. Default: false. */
  inspector?: boolean;
  /** Inspector Panel surface; auto follows the graph variant. Default: auto. */
  inspectorVariant?: "auto" | NonNullable<PanelProps["variant"]>;
  /** Inspector Panel tone; auto follows the graph tone. Default: auto. */
  inspectorTone?: "auto" | SurfaceTone;
  /**
   * Inset of the inspector's pinned header and footer, and its body's
   * vertical padding — the body content itself stays flush with the panel's
   * left and right edges. `"auto"` uses the surface padding default ("sm").
   * @default "auto"
   */
  inspectorPadding?: SurfacePadding | "auto";
  /**
   * The main (graph) column's floor and the sole contributor to the stack
   * breakpoint, measured on the component itself (the width the graph gets
   * when stacked, not the window): the inspector stacks below once the
   * component is narrower than this. The inspector's own width never moves
   * the breakpoint. Override via `inspectorStackBelow`. Raised when the graph
   * needs more room to stay legible. Default: 320.
   */
  inspectorMinMainWidth?: number;
  /**
   * Escape hatch for the dock/stack decision: stack while the component is
   * narrower than this many CSS pixels, instead of `inspectorMinMainWidth`.
   * `0` always docks beside the graph; a large value always stacks below it.
   */
  inspectorStackBelow?: number;
  /** Eyebrow label above the selected node's name. Uses the kit "Inspector" string by default. */
  inspectorTitle?: React.ReactNode;
  /** Variant for the built-in inspector header buttons. Default: "ghost". */
  inspectorButtonVariant?: ButtonVariant;
  /** Colour for the built-in inspector header buttons. Default: "neutral". */
  inspectorButtonTone?: TrueColor;
  /** Weight for the built-in inspector buttons. */
  inspectorButtonWeight?: ButtonWeight;
  /** Replace the standard details body (label, community, id, connections, neighbours). */
  renderInspectorBody?: (
    node: NetworkGraphNode,
    info: NetworkGraphSelectionInfo,
  ) => React.ReactNode;
  /** Provide custom inspector footer actions; header actions remain available. */
  renderInspectorActions?: (
    node: NetworkGraphNode,
    info: NetworkGraphSelectionInfo,
    helpers: NetworkGraphInspectorHelpers,
  ) => React.ReactNode;
  /** Extra actions rendered in the inspector header, before the center/close cluster. */
  renderInspectorHeaderExtra?: (
    node: NetworkGraphNode,
    info: NetworkGraphSelectionInfo,
  ) => React.ReactNode;
  showLabels?: boolean;
  showControls?: boolean;
  /**
   * Decorative lattice behind the canvas, mirroring AgentMap's. Default: a
   * dot pattern tinted by `gridTone`. Set false to hide it; pass an object
   * to override the GridBackground settings — `grid.lineColor` overrides
   * `gridTone`, and `grid.shimmer` animates the dots (dots only).
   */
  grid?:
    | boolean
    | Pick<
        GridBackgroundProps,
        "pattern" | "size" | "lineColor" | "dotSize" | "shimmer" | "opacity" | "fade" | "fadeStart"
      >;
  /** Theme color of the grid lattice. Default: "auto" — follows the graph tone; an untinted graph renders blue. */
  gridTone?: TrueColor | "auto";
  /**
   * Preview-highlight the node under the pointer — a thin tone ring, its
   * label and full opacity even while a selection dims the rest. Purely
   * visual: never selects, fires no callbacks or touches the inspector.
   * Default: true. Set false for a static canvas.
   */
  hoverHighlight?: boolean;
  /** Fill the height of a parent with a defined height (overrides `height`). */
  fullHeight?: boolean;
  /** Fill the available width. @default true */
  fullWidth?: boolean;
  /**
   * When the inspector opens — or a freshly selected node falls out of
   * sight while the dock animates — ease the canvas by the shortest pan
   * that brings the selected node just into view. Honors
   * prefers-reduced-motion. Default: true.
   */
  autoRevealSelected?: boolean;
  /**
   * Have `autoRevealSelected` center on the selected node instead of
   * panning by the minimum needed to show it. Only applies together
   * with `autoRevealSelected`. Default: true.
   */
  autoCenterSelected?: boolean;
  /**
   * Additionally animate a fit of the visible graph into the shrunken
   * canvas box when the inspector opens. Changes the zoom level, so it
   * is opt-in. Default: false.
   */
  autoFitOnInspector?: boolean;
  /** Localized graph name. Other chrome uses the kit catalogs. */
  ariaLabel?: string;
  emptyMessage?: React.ReactNode;
  onViewportChange?: (viewport: NetworkGraphViewport) => void;
}
