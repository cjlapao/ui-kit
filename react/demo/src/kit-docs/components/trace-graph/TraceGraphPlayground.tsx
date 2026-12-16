/**
 * The Trace Graph preview: the run under test, inside the app that would ship it.
 *
 * The frame is the one the legacy page shipped with — a violet-to-cyan wash
 * behind the card, a counts line above it and the consumer's own details panel
 * below — and every control on it belongs to that app, not to the component:
 * the stream appends points through the same knob the controls column edits, the
 * camera buttons go through the imperative handle the component exposes, and
 * "Feed it a broken edge" hands the graph a connection whose target is not in
 * the array, which is the only way the reader sees `onDiagnostics` speak. The
 * two buttons that stand in for the graph's own gestures dispatch a real
 * Ctrl + wheel and a real pointer drag, because a reader cannot pinch a
 * screenshot. "Restart at origin" remounts the graph, which is the only way back
 * to a fresh read of `defaultSelectedNodeId`, a one-shot seed.
 *
 * Under the frame, a report read out of the rendered graph rather than off the
 * knobs: which backend it claims, the follow mode it is holding, the percentage
 * in its own pill, what its live region just said, how many points its search is
 * listing, whether the lattice is mounted, and what the last selection was.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TraceGraph } from "@cjlapao/ui-kit";
import type {
  GridBackgroundProps,
  PanelProps,
  SurfaceTone,
  SurfaceTransparency,
  TraceDiagnostic,
  TraceFollowMode,
  TraceGraphEdge,
  TraceGraphHandle,
  TraceGraphProps,
  TraceGraphNode,
  TraceGraphViewport,
} from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  ACT_ATTR,
  APP_CONNECTIONS,
  APP_DETAILS_EMPTY,
  APP_DETAILS_HEADING,
  APP_DIAGNOSTICS,
  APP_FOLLOWING,
  APP_INITIALIZING,
  APP_LABELS,
  APP_POINTS,
  CAPTION_ATTR,
  CHROME_ATTR,
  CHROME_BREAK,
  CHROME_FIT,
  CHROME_FRONTIER,
  CHROME_HOLD,
  CHROME_DRAG,
  CHROME_PINCH,
  CHROME_PLAY,
  CHROME_RESTART,
  CHROME_STOP,
  CHROME_ZOOM,
  EMPTY_FACTS,
  sameFacts,
  FACT_ATTR,
  FRAME_ATTR,
  GRAPH_ATTR,
  HEADLINE,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_CLASS,
  STAGE_HINT,
  STRIP_CAPTION,
  SUBHEAD,
  captionOf,
  type TraceFacts,
  traceFactsOf,
} from "./traceGraphFixture";
import {
  TRACE_CONFIG,
  activityNamedOf,
  followKnobOf,
  followOwnedOf,
  fullCountOf,
  hintFor,
  labelsOverriddenOf,
  latticeOf,
  pointsOf,
  popoverOf,
  reportOnOf,
  seededSelectionOf,
  textOf,
  tooltipOf,
  traceGraphCode,
  traceOf,
  turnsOf,
} from "./traceGraphPlayground";

const button =
  "rounded-md border border-neutral-200 bg-white/70 px-2 py-1 text-[11px] text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900/60 dark:text-neutral-200 dark:hover:bg-white/10";

/** The connection whose target was never in the array. */
const BROKEN_EDGE: TraceGraphEdge = {
  id: "turn-1:vanished",
  source: "turn-1",
  target: "a-point-that-never-was",
  tone: "rose",
  status: "done",
};

/** The centre of a pointer press, in the region's own pixels. */
const PRESS_X = 160;
const PRESS_Y = 140;
const DRAG_TRAVEL = 60;

/**
 * One Ctrl + wheel notch, which is the only wheel the graph answers. Every
 * field the handler reads is in the initialiser, because jsdom ignores
 * anything assigned to the event afterwards.
 */
function pinchZoom(host: HTMLElement | null, deltaY: number): boolean {
  if (!host) return false;
  const event = new window.WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    ctrlKey: true,
    deltaY,
    deltaMode: 0,
    clientX: PRESS_X,
    clientY: PRESS_Y,
  });
  host.dispatchEvent(event);
  return event.defaultPrevented;
}

/**
 * A drag: press, one move past the three-pixel threshold, release. The graph
 * asks for pointer capture, which jsdom does not implement — its optional call
 * simply does not exist, so nothing about the drag depends on it.
 */
function dragCanvas(host: HTMLElement | null): boolean {
  if (!host) return false;
  const press = (type: string, x: number) =>
    host.dispatchEvent(
      new window.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 7,
        pointerType: "mouse",
        button: 0,
        clientX: x,
        clientY: PRESS_Y,
      }),
    );
  press("pointerdown", PRESS_X);
  press("pointermove", PRESS_X + DRAG_TRAVEL);
  press("pointerup", PRESS_X + DRAG_TRAVEL);
  return true;
}

function reportLine(id: string, value: string) {
  return (
    <li
      className="font-mono text-[10px] leading-relaxed text-neutral-500 dark:text-neutral-400"
      {...{ [FACT_ATTR]: id }}
    >
      {value}
    </li>
  );
}

/** The attributes the report watches on the graph's own elements. */
const WATCHED = ["data-trace-renderer", "data-follow-mode", "aria-label", "aria-describedby"];

function Stage({ state, set }: PlaygroundPreviewProps) {
  const scope = useRef<HTMLDivElement | null>(null);
  const graph = useRef<TraceGraphHandle | null>(null);
  const [facts, setFacts] = useState<TraceFacts>(EMPTY_FACTS);
  const [selected, setSelected] = useState<TraceGraphNode | null>(null);
  const [warnings, setWarnings] = useState<readonly TraceDiagnostic[]>([]);
  const [viewport, setViewport] = useState<TraceGraphViewport>({ x: 0, y: 0, zoom: 1 });
  /* The camera reports on animation frames; only a moved camera is news. */
  const watchViewport = useCallback((next: TraceGraphViewport) => {
    setViewport((current) =>
      current.x === next.x && current.y === next.y && current.zoom === next.zoom
        ? current
        : { x: next.x, y: next.y, zoom: next.zoom },
    );
  }, []);
  const watchDiagnostics = useCallback((next: readonly TraceDiagnostic[]) => {
    setWarnings((current) =>
      current.length === next.length &&
      current.every((each, index) => each.kind === next[index].kind && each.id === next[index].id)
        ? current
        : [...next],
    );
  }, []);
  const [backend, setBackend] = useState("");
  const [broken, setBroken] = useState(false);
  const [gestures, setGestures] = useState({ wheel: "—", drag: "—" });
  const [runKey, setRunKey] = useState(0);

  const points = pointsOf(state);
  // The scene has to be stable across a re-render the graph itself asked for:
  // a new array every render rebuilds the component's scene, which reports
  // diagnostics, which re-renders, which builds a new array.
  const built = useMemo(() => traceOf(state), [state]);
  const edges = useMemo(
    () => (broken && points > 1 ? [...built.edges, BROKEN_EDGE] : built.edges),
    [broken, built, points],
  );
  const playing = state.play === true;
  const owned = followOwnedOf(state);
  const lattice = latticeOf(state);
  const transparency = textOf(state, "transparency", "omit");
  const gridValue: boolean | Partial<GridBackgroundProps> | undefined = !lattice
    ? false
    : lattice.pattern !== "dots" || lattice.shimmer
      ? {
          pattern: lattice.pattern as GridBackgroundProps["pattern"],
          ...(lattice.shimmer ? { shimmer: true } : {}),
        }
      : undefined;

  /* The stream belongs to the app: it appends through the same knob the reader drags. */
  useEffect(() => {
    if (!playing) return;
    const top = fullCountOf(state);
    const timer = window.setInterval(() => {
      const next = pointsOf(state) + 1;
      if (next > top) {
        set("play", false);
        return;
      }
      set("points", next);
    }, 850);
    return () => window.clearInterval(timer);
  }, [playing, state, set]);

  useEffect(() => {
    setWarnings([]);
    setSelected(null);
    setGestures({ wheel: "—", drag: "—" });
  }, [runKey]);

  /* Where the graph says it is, read out of the document it just wrote. */
  useEffect(() => {
    const node = scope.current;
    if (!node) return;
    let frame = 0;
    // A reading that says the same thing is not a change: without this the report
    // would re-render itself from its own mutations and never come to rest.
    const read = () =>
      setFacts((current) => {
        const next = traceFactsOf(node);
        return sameFacts(current, next) ? current : next;
      });
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    read();
    const observer = new MutationObserver(schedule);
    observer.observe(node, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: WATCHED,
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
    // The report follows the document, not the render: mutations schedule the read.
  }, [state, runKey]);

  const claimBackend = backend || (facts.backend ? `the graph says ${facts.backend}` : APP_INITIALIZING);

  return (
    <div className="flex w-full flex-col gap-3" ref={scope} {...{ [ROOT_ATTR]: "" }}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
        <span>
          {STRIP_CAPTION} · {points.toLocaleString()} {APP_POINTS} · {edges.length.toLocaleString()}{" "}
          {APP_CONNECTIONS}
        </span>
        <span>
          {claimBackend} · {APP_FOLLOWING}: {facts.follow || "not reported"}
          {warnings.length ? ` · ${warnings.length} ${APP_DIAGNOSTICS}` : ""}
        </span>
      </div>

      <div
        className="rounded-2xl bg-gradient-to-br from-violet-50/40 via-white to-cyan-50/30 p-3 dark:from-violet-950/30 dark:via-neutral-950 dark:to-cyan-950/20"
        {...{ [FRAME_ATTR]: "" }}
      >
        <div className={`${STAGE_CLASS} flex flex-col gap-3`} {...{ [CHROME_ATTR]: "" }}>
          <div>
            <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">{HEADLINE}</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">{SUBHEAD}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => set("play", !playing)}
              aria-pressed={playing}
              className={button}
              {...{ [ACT_ATTR]: "play" }}
            >
              {playing ? CHROME_STOP : CHROME_PLAY}
            </button>
            <button
              type="button"
              onClick={() => {
                setBroken(false);
                setRunKey((current) => current + 1);
                set("points", 1);
                if (owned) set("follow", "following");
              }}
              className={button}
              {...{ [ACT_ATTR]: "restart" }}
            >
              {CHROME_RESTART}
            </button>
            <button
              type="button"
              disabled={points === 0}
              onClick={() => graph.current?.fit()}
              className={button}
              {...{ [ACT_ATTR]: "fit" }}
            >
              {CHROME_FIT}
            </button>
            <button
              type="button"
              disabled={built.active.length === 0}
              onClick={() => graph.current?.focusNodes(built.active)}
              className={button}
              {...{ [ACT_ATTR]: "frontier" }}
            >
              {CHROME_FRONTIER}
            </button>
            <button
              type="button"
              disabled={points === 0}
              onClick={() => graph.current?.pauseFollowing()}
              className={button}
              {...{ [ACT_ATTR]: "hold" }}
            >
              {CHROME_HOLD}
            </button>
            <button
              type="button"
              disabled={points === 0}
              onClick={() => graph.current?.zoomTo(2)}
              className={button}
              {...{ [ACT_ATTR]: "zoom" }}
            >
              {CHROME_ZOOM}
            </button>
            <button
              type="button"
              disabled={points < 2}
              onClick={() => {
                const host = scope.current?.querySelector<HTMLElement>(SELECTORS.host);
                setGestures((current) => ({ ...current, wheel: pinchZoom(host ?? null, -240) ? "cancelled" : "ignored" }));
              }}
              className={button}
              {...{ [ACT_ATTR]: "pinch" }}
            >
              {CHROME_PINCH}
            </button>
            <button
              type="button"
              disabled={points < 2}
              onClick={() => {
                const host = scope.current?.querySelector<HTMLElement>(SELECTORS.host);
                dragCanvas(host ?? null);
                setGestures((current) => ({ ...current, drag: "sent" }));
              }}
              className={button}
              {...{ [ACT_ATTR]: "drag" }}
            >
              {CHROME_DRAG}
            </button>
            <button
              type="button"
              disabled={points < 2}
              aria-pressed={broken}
              onClick={() => setBroken((current) => !current)}
              className={button}
              {...{ [ACT_ATTR]: "break" }}
            >
              {CHROME_BREAK}
            </button>
          </div>
        </div>

        <div className="min-w-0" {...{ [GRAPH_ATTR]: "" }}>
          <TraceGraph
            key={`${runKey}-${turnsOf(state)}-${String(state.selected)}`}
            ref={graph}
            nodes={built.nodes}
            edges={edges}
            layout={state.layout === "timeline" ? "timeline" : "dependency"}
            backEdgeRoute={state.backEdgeRoute === "arc" ? "arc" : "rounded"}
            height={Number(state.height ?? 480)}
            minHeight={Number(state.minHeight ?? 0) > 0 ? Number(state.minHeight) : undefined}
            fullHeight={state.fullHeight === true}
            fullWidth={state.fullWidth !== false}
            disableZoomOutWhenFitted={state.disableZoomOutWhenFitted === true}
            minZoom={Number(state.minZoom ?? 0.001)}
            maxZoom={Number(state.maxZoom ?? 8)}
            renderer={state.renderer === "canvas" ? "canvas" : "auto"}
            showControls={state.showControls !== false}
            animation={state.animation !== false}
            glow={
              state.glow === "active" || state.glow === "none" ? state.glow : ("all" as const)
            }
            junctionGlowIntensity={Number(state.junctionGlowIntensity ?? 1)}
            sparkles={state.sparkles !== false}
            sparkleIntensity={Number(state.sparkleIntensity ?? 1)}
            sparkleSpeed={Number(state.sparkleSpeed ?? 1)}
            {...(state.legacyFlare === true
              ? { flareSize: Number(state.flareSize ?? 10) }
              : { pulseScale: Number(state.pulseScale ?? 2.5) })}
            showLabels={
              state.showLabels === "hover" ? "hover" : state.showLabels === "off" ? false : true
            }
            labelPosition={state.labelPosition === "left" || state.labelPosition === "right" ? state.labelPosition : "top"}
            hoverHighlight={state.hoverHighlight !== false}
            variant={textOf(state, "variant", "outlined") as PanelProps["variant"]}
            tone={textOf(state, "tone", "none") as SurfaceTone}
            corner={textOf(state, "corner", "auto") as PanelProps["corner"]}
            padding={textOf(state, "padding", "none") as PanelProps["padding"]}
            transparency={
              transparency === "omit" ? undefined : (transparency as SurfaceTransparency)
            }
            raisedSurface={state.raisedSurface === true}
            grid={gridValue}
            gridTone={textOf(state, "gridTone", "auto") as TraceGraphProps["gridTone"]}
            activeNodeIds={activityNamedOf(state) ? built.active : undefined}
            activeEdgeIds={activityNamedOf(state) ? built.activeEdges : undefined}
            followMode={owned ? (followKnobOf(state) as TraceFollowMode) : undefined}
            onFollowModeChange={owned ? (mode) => set("follow", mode) : undefined}
            defaultSelectedNodeId={seededSelectionOf(state) ?? undefined}
            ariaLabel={textOf(state, "ariaLabel", "") || undefined}
            labels={labelsOverriddenOf(state) ? APP_LABELS : undefined}
            emptyState={
              points === 0 && textOf(state, "emptyState", "") !== ""
                ? textOf(state, "emptyState", "")
                : undefined
            }
            onNodeSelect={setSelected}
            onEdgeSelect={(edge) =>
              setSelected(
                edge
                  ? {
                      id: edge.id,
                      label: `${edge.source} → ${edge.target}`,
                      metadata: { connection: true },
                    }
                  : null,
              )
            }
            renderNodeTooltip={
              tooltipOf(state)
                ? (node) => (
                    <span className="font-medium">
                      {node.label ?? node.id} · {node.status}
                    </span>
                  )
                : undefined
            }
            renderNodePopover={
              popoverOf(state)
                ? (node) => (
                    <div className="space-y-2">
                      <strong>{node.label ?? node.id}</strong>
                      <p>Consumer-provided details for {node.id}.</p>
                      <pre className="whitespace-pre-wrap text-xs">
                        {JSON.stringify(node.metadata, null, 2)}
                      </pre>
                    </div>
                  )
                : undefined
            }
            onViewportChange={reportOnOf(state) ? watchViewport : undefined}
            onDiagnostics={reportOnOf(state) ? watchDiagnostics : undefined}
            onRendererChange={reportOnOf(state) ? setBackend : undefined}
          />
        </div>
      </div>

      <p
        className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
        {...{ [CAPTION_ATTR]: "" }}
      >
        {captionOf(facts, {
          points,
          playing,
          breakage: broken ? "missing-endpoint" : "none",
          grid: !!lattice,
        })}
      </p>

      <div
        className="rounded-lg border border-neutral-200 p-3 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-300"
        {...{ [REPORT_ATTR]: "" }}
      >
        <strong className="text-xs uppercase tracking-wider">{APP_DETAILS_HEADING}</strong>
        <p className="mt-2">{selected ? selected.label ?? selected.id : APP_DETAILS_EMPTY}</p>
        {selected && (
          <pre className="mt-2 overflow-auto text-xs">{JSON.stringify(selected.metadata, null, 2)}</pre>
        )}
        <ul className="mt-3 space-y-0.5 border-t border-neutral-200 pt-2 dark:border-neutral-800">
          {reportLine(
            "backend",
            reportOnOf(state)
              ? backend
                ? `onRendererChange: ${backend}`
                : "onRendererChange has not fired yet"
              : "the app is not listening for a backend",
          )}
          {reportLine("follow", `data-follow-mode: ${facts.follow || "not reported"}`)}
          {reportLine(
            "zoom",
            !facts.zoom
              ? "the pill is not mounted"
              : !reportOnOf(state)
                ? `the pill prints ${facts.zoom}; the app is not listening for the camera`
                : `the pill prints ${facts.zoom}${
                    viewport.zoom !== 1 ? `, the app was told ${Math.round(viewport.zoom * 100)}%` : ""
                  }`,
          )}
          {reportLine("live", `live region: ${facts.live || "silent"}`)}
          {reportLine("search", facts.hasSearch ? `search lists ${facts.results}` : "no search chip")}
          {reportLine("lattice", facts.lattice ? "the lattice is behind the canvas" : "no lattice")}
          {reportLine(
            "warnings",
            reportOnOf(state)
              ? warnings.length
                ? warnings.map((warning) => `${warning.kind} ${warning.id}`).join(", ")
                : "onDiagnostics reported nothing"
              : "the app is not listening for warnings",
          )}
          {reportLine("details", facts.detailsButton ? "the graph is offering its details button" : "no details button")}
          {reportLine("gestures", `ctrl + wheel ${gestures.wheel} · drag ${gestures.drag}`)}
        </ul>
      </div>

      <p className="text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-500">{STAGE_HINT}</p>
    </div>
  );
}

export default function TraceGraphPlayground() {
  const playground = usePlayground(TRACE_CONFIG);
  return (
    <Playground
      playground={playground}
      code={traceGraphCode}
      preview={Stage}
      filename="RunTrace.tsx"
      hint={hintFor}
    />
  );
}

export { SELECTORS };
