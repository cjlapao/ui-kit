import type { TraceGraphStatus, TraceLineStyle } from "./model";

/**
 * The single pattern table behind every dashed connection. Lengths are screen
 * pixels, so a dash is the same size on screen at overview zoom and at 800% —
 * the behaviour `setLineDash` already gives the canvas fallback. Both backends
 * draw from this one table: the fallback flattens `segments`, and the WebGL
 * shader's constants are interpolated from it, so the two can never drift.
 */
export interface TraceDashPattern {
  /** Pattern repeat length, screen pixels. */
  period: number;
  /** Alternating drawn and skipped spans, screen pixels; sums to `period`. */
  segments: [on: number, gap: number][];
}

export const TRACE_DASH: Partial<Record<TraceLineStyle, TraceDashPattern>> = {
  dashed: { period: 10, segments: [[6, 4]] },
  dotted: { period: 6, segments: [[1.5, 4.5]] },
  "dash-dot": { period: 15, segments: [[7, 3], [1.5, 3.5]] },
};

/** GPU style codes; anything the table does not know paints solid. */
export function traceStyleCode(style: TraceLineStyle | undefined): 0 | 1 | 2 | 3 {
  if (style === "dashed") return 1;
  if (style === "dotted") return 2;
  if (style === "dash-dot") return 3;
  return 0;
}

/**
 * The style a connection paints with: an explicit one always wins — over the
 * back-edge and skipped defaults too. Unstyled return connections and edges
 * marked skipped or leading into skipped nodes are dashed on both backends.
 */
export function resolveTraceEdgeStyle(edge: { style?: TraceLineStyle; back: boolean; status?: TraceGraphStatus }, targetSkipped = false): TraceLineStyle {
  return edge.style ?? (edge.back || edge.status === "skipped" || targetSkipped ? "dashed" : "solid");
}

/** The canvas `setLineDash` array for a style; solid and unknown get `[]`. */
export function traceLineDash(style: TraceLineStyle): number[] {
  const pattern = TRACE_DASH[style];
  return pattern ? pattern.segments.flat() : [];
}
