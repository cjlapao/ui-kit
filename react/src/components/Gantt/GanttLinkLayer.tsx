/**
 * GanttLinkLayer — the absolutely-positioned SVG overlay that draws
 * dependency arrows. It also owns the `overlayRef` rect, which is the
 * timeline's origin in screen space (every drag coordinate resolves
 * against it).
 *
 * Pointer model: the layer is `pointer-events: none`; each link gets a wide
 * transparent hit path (`pointer-events: stroke`, ~{@link LINK_HIT_RADIUS}
 * px on each side of the 1.5px stroke) so arrows can be selected without
 * pixel-perfect aiming. A click is resolved by the engine's `pickLinkAt` —
 * the *nearest* route within the radius wins, so two close connectors never
 * fight over the same pointer (and neither blocks the bars underneath).
 * Arrowheads are polygons computed in the engine (no SVG markers, so every
 * browser gets the same shape and the `fill-*` token classes apply cleanly).
 */

import { forwardRef, useId, useRef } from "react";
import { useKitT } from "../../i18n";
import {
  GanttLink,
  GanttLinkPath,
  GanttLinkPoint,
  GanttContinuationStyle,
  TrueColor,
  getGanttLinkTokens,
  offWindowSide,
  pickLinkAt,
  LINK_HIT_RADIUS,
} from "../../../../common/gantt";

export interface GanttRubberPreview {
  d: string;
  color: TrueColor;
  /** Arrowhead polygon (present when the pointer is over a target bar). */
  arrow?: string;
  /** Port anchors: source right edge and the target left edge / pointer. */
  from: GanttLinkPoint;
  to: GanttLinkPoint;
}

interface GanttLinkLayerProps {
  width: number;
  height: number;
  /** Left offset of the timeline inside the scroll content. */
  offsetLeft: number;
  paths: GanttLinkPath[];
  color: TrueColor;
  selected: GanttLink | null;
  rubber: GanttRubberPreview | null;
  interactive: boolean;
  /** Right edge of the horizon-clamped window in timeline coords. Links
   *  with an endpoint beyond it are clipped to the window and get an edge
   *  stub in the `continuationStyle` vocabulary. Omit to never clip. */
  clipWindowPx?: number;
  /** Vocabulary for the off-window endpoint stubs. @default "chevron" */
  continuationStyle?: GanttContinuationStyle;
  onSelectLink: (link: GanttLink | null) => void;
  /** Remove the currently-selected link (floating delete control / dbl-click). */
  onDeleteLink?: (link: GanttLink) => void;
}

export const GanttLinkLayer = forwardRef<HTMLDivElement, GanttLinkLayerProps>(
  function GanttLinkLayer(
    {
      width,
      height,
      offsetLeft,
      paths,
      color,
      selected,
      rubber,
      interactive,
      clipWindowPx,
      continuationStyle = "chevron",
      onSelectLink,
      onDeleteLink,
    },
    ref,
  ) {
    const t = useKitT();
    const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
    const clipId = `gantt-link-clip-${uid}`;
    const hatchId = `gantt-link-hatch-${uid}`;
    const svgRef = useRef<SVGSVGElement | null>(null);
    const selPath = selected ? paths.find((p) => p.link === selected) : undefined;
    const selColor = selPath ? (selPath.color ?? color) : color;
    const selMid = selPath
      ? { x: (selPath.from.x + selPath.to.x) / 2, y: (selPath.from.y + selPath.to.y) / 2 }
      : null;
    const canDelete = Boolean(interactive && onDeleteLink && selPath);

    /** Resolve a pointer event to the link the pointer is aiming at (nearest within radius). */
    const pickFromEvent = (e: React.MouseEvent) => {
      const svg = svgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      return pickLinkAt(paths, e.clientX - rect.left, e.clientY - rect.top);
    };

    /**
     * Toggle selection of the aimed-at link (clicking the selected one clears
     * it). Falls back to the path that received the click when the pointer
     * resolves to no route (e.g. coordinate-less synthetic clicks).
     */
    const handlePick = (e: React.MouseEvent, clicked: GanttLinkPath) => {
      e.stopPropagation();
      const pick = pickFromEvent(e) ?? clicked;
      onSelectLink(pick.link === selected ? null : pick.link);
    };

    /** Remove the aimed-at link (double-click). */
    const handleDelete = (e: React.MouseEvent, clicked: GanttLinkPath) => {
      e.stopPropagation();
      const pick = pickFromEvent(e) ?? clicked;
      if (interactive && onDeleteLink) onDeleteLink(pick.link);
    };

    return (
      <div
        ref={ref}
        data-gantt-link-layer
        className="pointer-events-none absolute top-0 z-10"
        style={{ left: offsetLeft, width, height }}
      >
        <svg ref={svgRef} width={width} height={height} className="block overflow-visible">
          {clipWindowPx != null && (
            <defs>
              <clipPath id={clipId}>
                <rect x={0} y={0} width={clipWindowPx} height={height} />
              </clipPath>
              <pattern id={hatchId} width="4" height="4" patternUnits="userSpaceOnUse">
                <path d="M-1,1 L1,-1 M0,4 L4,0 M3,5 L5,3" stroke="rgba(255,255,255,.85)" strokeWidth="1" />
              </pattern>
            </defs>
          )}
          {paths.map((p, i) => {
            const tokens = getGanttLinkTokens(p.color ?? color);
            const sel = selected != null && p.link === selected;
            const nodeR = sel ? 4.5 : 3.5;
            // Off-window endpoints (horizon-clamped window): clip the whole
            // route to the window and mark each cut side with a stub. Routes
            // fully inside the window are left completely untouched.
            const offFrom = clipWindowPx != null ? offWindowSide(p.from.x, clipWindowPx) : null;
            const offTo = clipWindowPx != null ? offWindowSide(p.to.x, clipWindowPx) : null;
            const pathClipped = clipWindowPx != null && (offFrom != null || offTo != null);
            return (
              <g key={`${p.link.source}->${p.link.target}-${p.type}-${i}`}>
                <g
                  clipPath={pathClipped ? `url(#${clipId})` : undefined}
                  style={sel ? { filter: `drop-shadow(0 0 3px var(--color-${p.color ?? color}-500))` } : undefined}
                >
                {/* Wide invisible hit target: makes the 1.5px stroke selectable without
                    pixel-perfect aiming. Clicks resolve to the NEAREST route within the
                    radius (engine `pickLinkAt`), so close connectors never fight over a
                    pointer. */}
                <path
                  d={p.d}
                  data-gantt-link-hit
                  data-gantt-keep-link-selection
                  fill="none"
                  stroke="transparent"
                  strokeLinejoin="round"
                  strokeWidth={LINK_HIT_RADIUS * 2}
                  style={{
                    pointerEvents: interactive ? "stroke" : "none",
                    cursor: interactive ? "pointer" : "default",
                  }}
                  onClick={(e) => handlePick(e, p)}
                  onDoubleClick={(e) => handleDelete(e, p)}
                >
                  <title>{`${p.link.source} → ${p.link.target} (${p.type.toUpperCase()})`}</title>
                </path>
                <path
                  d={p.d}
                  data-gantt-keep-link-selection
                  className={tokens.stroke}
                  fill="none"
                  strokeLinejoin="round"
                  strokeWidth={sel ? 2.5 : 1.5}
                  strokeDasharray={p.type === "ff" || p.type === "sf" ? "4 3" : undefined}
                  style={{
                    pointerEvents: interactive ? "stroke" : "none",
                    cursor: interactive ? "pointer" : "default",
                  }}
                  onClick={(e) => handlePick(e, p)}
                  onDoubleClick={(e) => handleDelete(e, p)}
                >
                  <title>{`${p.link.source} → ${p.link.target} (${p.type.toUpperCase()})`}</title>
                </path>
                {p.arrow && <polygon points={p.arrow} className={tokens.fill} />}
                {/* Port (connection) nodes: a pale halo + a solid dot at each bar edge. */}
                <circle cx={p.from.x} cy={p.from.y} r={nodeR + 2.5} className={tokens.halo} />
                <circle cx={p.from.x} cy={p.from.y} r={nodeR} className={tokens.fill} />
                <circle cx={p.to.x} cy={p.to.y} r={nodeR + 2.5} className={tokens.halo} />
                <circle cx={p.to.x} cy={p.to.y} r={nodeR} className={tokens.fill} />
                </g>
                {pathClipped &&
                  clipWindowPx != null &&
                  ([
                    offFrom ? { side: offFrom, y: p.from.y } : null,
                    offTo ? { side: offTo, y: p.to.y } : null,
                  ] as const)
                    .filter(Boolean)
                    .map((s, j) => {
                      const { side, y } = s as { side: "left" | "right"; y: number };
                      const edgeX = side === "left" ? 0 : clipWindowPx;
                      const out = side === "right" ? 1 : -1;
                      const c = `var(--color-${p.color ?? color}-500)`;
                      return (
                        <g key={j} data-gantt-link-stub={side} aria-hidden="true">
                          {continuationStyle === "chevron" && (
                            <polygon
                              points={`${edgeX},${y - 5} ${edgeX + 9 * out},${y} ${edgeX},${y + 5}`}
                              style={{ fill: c }}
                            />
                          )}
                          {continuationStyle === "fade" &&
                            [0, 1, 2].map((k) => (
                              <circle
                                key={k}
                                cx={edgeX + (3 + 3 * k) * out}
                                cy={y}
                                r={1.3}
                                style={{ fill: c, opacity: 0.75 - 0.25 * k }}
                              />
                            ))}
                          {continuationStyle === "hatch" && (
                            <>
                              <rect
                                x={side === "right" ? edgeX : edgeX - 8}
                                y={y - 4}
                                width={8}
                                height={8}
                                rx={1}
                                style={{ fill: c }}
                              />
                              <rect
                                x={side === "right" ? edgeX : edgeX - 8}
                                y={y - 4}
                                width={8}
                                height={8}
                                rx={1}
                                fill={`url(#${hatchId})`}
                              />
                            </>
                          )}
                        </g>
                      );
                    })}
              </g>
            );
          })}
          {rubber &&
            (() => {
              const tokens = getGanttLinkTokens(rubber.color);
              return (
                <g>
                  <path
                    d={rubber.d}
                    className={tokens.stroke}
                    fill="none"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    strokeDasharray="5 3"
                  />
                  {rubber.arrow && <polygon points={rubber.arrow} className={tokens.fill} />}
                  <circle cx={rubber.from.x} cy={rubber.from.y} r={6} className={tokens.halo} />
                  <circle cx={rubber.from.x} cy={rubber.from.y} r={3.5} className={tokens.fill} />
                  <circle cx={rubber.to.x} cy={rubber.to.y} r={6} className={tokens.halo} />
                  <circle cx={rubber.to.x} cy={rubber.to.y} r={3.5} className={tokens.fill} />
                </g>
              );
            })()}
        </svg>
        {/* Floating delete control for the selected link (mouse affordance;
            the Delete/Backspace key also works once the chart has focus). */}
        {canDelete && selMid && (
          <button
            type="button"
            tabIndex={-1}
            data-gantt-keep-link-selection
            className="pointer-events-auto absolute z-20 inline-flex items-center gap-1 rounded-full border px-2 py-[3px] text-[11px] font-semibold shadow-sm outline-none transition-transform hover:scale-105"
            style={{
              left: selMid.x,
              top: selMid.y,
              transform: "translate(-50%, calc(-100% - 8px))",
              backgroundColor: "var(--color-white, #ffffff)",
              borderColor: `var(--color-${selColor}-300)`,
              color: `var(--color-${selColor}-700)`,
            }}
            onClick={() => onDeleteLink!(selected!)}
            title={t("kit.gantt.removeDependency")}
          >
            <span aria-hidden>✕</span> {t("kit.gantt.delete")}
          </button>
        )}
      </div>
    );
  },
);

GanttLinkLayer.displayName = "GanttLinkLayer";
