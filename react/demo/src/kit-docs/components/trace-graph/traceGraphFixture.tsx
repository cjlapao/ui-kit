/**
 * Everything the Trace Graph playground needs to say about `<TraceGraph />` without
 * paraphrasing it: the stage's own copy, the facts a test reads back out of the
 * rendered document, the API tables, the keyboard, and the lines this page quotes
 * verbatim from the component, its model and its catalogs.
 *
 * The rules the fixture encodes are the ones a reader would otherwise have to trust:
 * the graph is one focusable `role="application"` with no DOM per point — labels are
 * pixels, so the live region is the only thing a screen reader hears; every sentence
 * the component speaks comes from `kit.traceGraph` and is translated five times,
 * except the `name` it labels itself with, which an app renames only through
 * `ariaLabel`; a plain wheel is left to the page and zoom needs Ctrl; the arrow keys
 * walk the node array rather than space; and `flareSize` is a deprecated spelling of
 * `pulseScale` divided by four.
 */
import type { SurfaceTone } from "@cjlapao/ui-kit";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import type { PlaygroundControlContext } from "../../shared/playground";
import type { PropDoc } from "../../shared/A11ySections";

/* ---------------------------------------------------------------- the stage */

export const ROOT_ATTR = "data-tg-root";
export const FRAME_ATTR = "data-tg-frame";
export const CHROME_ATTR = "data-tg-chrome";
export const CAPTION_ATTR = "data-tg-caption";
export const GRAPH_ATTR = "data-tg-graph";
export const ACT_ATTR = "data-tg-act";
export const REPORT_ATTR = "data-tg-report";
export const FACT_ATTR = "data-tg-fact";
export const STAGE_CLASS = "kit-docs-trace-graph-stage";

/** The document the component itself writes, read back rather than re-derived. */
export const SELECTORS = {
  host: '[role="application"]',
  controls: "[data-trace-controls]",
  search: "[data-trace-search]",
  status: '[role="status"]',
  help: "p.sr-only",
  empty: "div.absolute.inset-0.grid.place-items-center",
  lattice: ".cj-trace-graph__grid",
} as const;

export const STRIP_CAPTION = "Run 128 · agent trace";
export const HEADLINE = "Points, forks and merges of one agent run";
export const SUBHEAD =
  "The graph is one canvas. Everything a reader can reach is the region, the pill, the search chip and the details button.";
export const CHROME_PLAY = "Stream the next points";
export const CHROME_STOP = "Stop the stream";
export const CHROME_RESTART = "Restart at origin";
export const CHROME_FIT = "Frame the whole run";
export const CHROME_FRONTIER = "Frame the active work";
export const CHROME_HOLD = "Hold the camera";
export const CHROME_ZOOM = "Zoom to 200%";
export const CHROME_BREAK = "Feed it a broken edge";
export const CHROME_PINCH = "Pinch it";
export const CHROME_DRAG = "Drag it";
export const STAGE_HINT =
  "Click a point to select it, use the pill's follow button, or drag the canvas — dragging pauses following on its own.";

/** The copy this app writes around the graph, never inside it. */
export const APP_DETAILS_HEADING = "External details panel";
export const APP_DETAILS_EMPTY =
  "Select a point or a connection. Zoom in for labels; drag to pause follow mode.";
export const APP_POINTS = "points";
export const APP_CONNECTIONS = "connections";
export const APP_FOLLOWING = "Follow";
export const APP_INITIALIZING = "initializing";
export const APP_DIAGNOSTICS = "diagnostics";

/* ------------------------------------------------------- the kit's own copy */

/** `kit.traceGraph` as the English catalog spells it; the tests hold it to the file. */
export const KIT_COPY = {
  name: "Trace graph",
  fit: "Fit",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  search: "Find a point",
  follow: "Follow live",
  resume: "Resume following",
  pause: "Pause following",
  details: "Show details",
  close: "Close details",
  empty: "No activity yet",
  help: "Drag to pan; Ctrl + scroll or pinch to zoom. Arrow keys browse points; Home and End jump; Enter opens details; Escape closes. Manual camera movement pauses following.",
} as const;

/** The eleven keys `labels` can override — and the twelfth it cannot. */
export const OVERRIDABLE_KEYS = [
  "fit",
  "zoomIn",
  "zoomOut",
  "search",
  "follow",
  "resume",
  "pause",
  "details",
  "close",
  "help",
  "empty",
] as const;

export const UNOVERRIDABLE_KEY = "name";

/** What the app writes when it names the buttons itself. */
export const APP_LABELS = {
  fit: "Frame the run",
  zoomIn: "Closer",
  zoomOut: "Further",
  search: "Find a step",
  follow: "Keep up",
  resume: "Catch up",
  pause: "Hold still",
  details: "Open the step",
  close: "Put it away",
  help: "Arrow keys walk the run; Enter opens the step the focus is on.",
  empty: "Nothing has run yet",
} as const;

export const ARIA_LABEL_DEFAULT = KIT_COPY.name;
export const ARIA_LABEL_CUSTOM = "The build agent's run";
export const EMPTY_STATE_DEFAULT = KIT_COPY.empty;
export const EMPTY_STATE_CUSTOM = "This run has no recorded steps yet.";
export const NODE_LABEL_FALLBACK_PREFIX = "point";

/** Lines quoted from `TraceGraph.tsx`, kept honest by the snippet tests. */
export const LITERALS_EXCERPTS: string[] = [
  'const copy = (key: keyof NonNullable<TraceGraphProps["labels"]>) => labels?.[key] ?? t(LABEL_KEYS[key]);',
  'fit: "kit.traceGraph.fit",',
  'help: "kit.traceGraph.help",',
  'aria-label={ariaLabel ?? t("kit.traceGraph.name")}',
  'role={showPopover ? "dialog" : "tooltip"}',
  '<canvas ref={canvasRef} aria-hidden="true" tabIndex={-1}',
  'emptyState ?? copy("empty")',
  'srLabel={follow === "following" ? copy("pause") : follow === "paused" ? copy("resume") : copy("follow")}',
  '<p id={helpId} className="sr-only">{copy("help")}</p>',
  '{focused ? scene.byId.get(focused)?.label ?? focused : selected?.label ?? `${scene.nodes.length} · ${scene.edges.length}`}',
  'if (!event.ctrlKey) return;',
  'if (disabled || loading || event.target !== event.currentTarget) return;',
  '["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(event.key)',
  'event.key === "+" || event.key === "="',
  'const hit = hitIndex.pick(worldPoint(p, current.current), 12 / current.current.zoom);',
  "if (Math.hypot(p.x - drag.startX, p.y - drag.startY) > 3) drag.moved = true;",
  "if (followMode === undefined) setInternalFollow(mode);",
  "if (manual) pause();",
  'canvas.addEventListener("webglcontextlost", lost);',
];

/**
 * The lines the paint layer owns. They are quoted separately because they live in
 * a different file: labels are drawn, not mounted, and the backend a reader sees
 * depends on whether a drawing context arrived at all.
 */
export const PAINT_EXCERPTS: string[] = [
  "if (!priority && (!paint.labels || view.zoom < .6)) continue;",
  "entries.push({ id: node.id, x: p.x, y: p.y, text: (node.label ?? node.id).slice(0, 80), priority });",
  "maxWidth: labelMaxWidth(view.zoom)",
  'get backend() { return this.gl && this.program ? "webgl2" : "canvas2d"; }',
];

/** Lines quoted from `common/traceGraph/model.ts`, the shared layout maths. */
export const MODEL_EXCERPTS: string[] = [
  'byId.set(id, { ...node, x: depth * 112, y: lane * 72 });',
  'diagnostics.push({ kind: "duplicate-node", id: node.id });',
  'diagnostics.push({ kind: "missing-endpoint", id: edge.id });',
  'diagnostics.push({ kind: "cycle", id });',
  'const r = Math.min(radius, 256);',
];

/** The one line the follow check borrows from the file beside the model. */
export const CAMERA_EXCERPTS: string[] = [
  "const margin = Math.min(80, width * 0.18, height * 0.18);",
];

/* ---------------------------------------------------------- facts on the stage */

export interface TraceFacts {
  /** `data-trace-renderer` on the region: webgl2 or canvas2d. */
  backend: string;
  /** `data-follow-mode` on the region. */
  follow: string;
  /** The pill's own zoom percentage, exactly as it is printed. */
  zoom: string;
  /** The live region's text, which is the only announcement there is. */
  live: string;
  /** Help sentence the region is described by. */
  help: string;
  /** How many search results the graph is listing, if any. */
  results: number;
  /** Whether the pill and the search chip are in the document at all. */
  hasPill: boolean;
  hasSearch: boolean;
  /** The visible empty-state sentence, when the run has no points. */
  empty: string;
  /** What the search chip is listing, in the order it lists it. */
  resultLabels: string[];
  /** Whether the details button the component owns is showing. */
  detailsButton: boolean;
  /** Whether the decorative lattice is mounted behind the canvas. */
  lattice: boolean;
  /** The aria-label the region is announced by. */
  label: string;
  describedBy: string;
}

export const EMPTY_FACTS: TraceFacts = {
  backend: "",
  follow: "",
  zoom: "",
  live: "",
  help: "",
  results: 0,
  hasPill: false,
  hasSearch: false,
  empty: "",
  resultLabels: [],
  detailsButton: false,
  lattice: false,
  label: "",
  describedBy: "",
};

export function traceFactsOf(root: HTMLElement | null): TraceFacts {
  if (!root) return EMPTY_FACTS;
  const host = root.querySelector<HTMLElement>(SELECTORS.host);
  const pill = root.querySelector<HTMLElement>(SELECTORS.controls);
  const search = root.querySelector<HTMLElement>(SELECTORS.search);
  const status = root.querySelector<HTMLElement>(SELECTORS.status);
  const help = root.querySelector<HTMLElement>(SELECTORS.help);
  const empty = root.querySelector<HTMLElement>(SELECTORS.empty);
  const percent = pill ? /(\d+(?:\.\d+)?)\s*%/.exec(pill.textContent ?? "") : null;
  return {
    backend: host?.getAttribute("data-trace-renderer") ?? "",
    follow: host?.getAttribute("data-follow-mode") ?? "",
    zoom: percent ? `${percent[1]}%` : "",
    live: status?.textContent?.trim() ?? "",
    help: help?.textContent?.trim() ?? "",
    results: search ? search.querySelectorAll("li button").length : 0,
    hasPill: !!pill,
    hasSearch: !!search,
    empty: empty?.textContent?.trim() ?? "",
    resultLabels: search ? [...search.querySelectorAll("li button")].map((row) => row.textContent?.trim() ?? "") : [],
    detailsButton: [...(root.querySelectorAll("button") ?? [])].some(
      (button) => button.textContent?.trim() === KIT_COPY.details,
    ),
    lattice: !!root.querySelector(SELECTORS.lattice),
    label: host?.getAttribute("aria-label") ?? "",
    describedBy: host?.getAttribute("aria-describedby") ?? "",
  };
}

/** Are two readings of the document the same reading? React needs to be told. */
export function sameFacts(current: TraceFacts, next: TraceFacts): boolean {
  return (
    current.backend === next.backend &&
    current.follow === next.follow &&
    current.zoom === next.zoom &&
    current.live === next.live &&
    current.help === next.help &&
    current.results === next.results &&
    current.hasPill === next.hasPill &&
    current.hasSearch === next.hasSearch &&
    current.empty === next.empty &&
    current.lattice === next.lattice &&
    current.label === next.label &&
    current.describedBy === next.describedBy &&
    current.detailsButton === next.detailsButton &&
    current.resultLabels.length === next.resultLabels.length &&
    current.resultLabels.every((row, index) => row === next.resultLabels[index])
  );
}

/** One sentence saying what the reader is looking at, from the facts alone. */
export function captionOf(
  facts: TraceFacts,
  knobs: { points: number; playing: boolean; breakage: string; grid: boolean },
): string {
  if (knobs.points === 0) return `Nothing is drawn: ${facts.empty || "no empty sentence at all"}`;
  if (knobs.breakage !== "none") {
    return `The graph still draws ${knobs.points} points and reports what is wrong with the data.`;
  }
  if (knobs.playing) {
    return `Streaming: ${knobs.points} points drawn on ${facts.backend || "a canvas that has not reported yet"}, following ${facts.follow || "off"}.`;
  }
  if (!knobs.grid) {
    return `${knobs.points} points with no lattice behind them — the canvas and the pill are all that is left.`;
  }
  return `${knobs.points} points on ${facts.backend || "a canvas that has not reported yet"}, zoom ${facts.zoom || "not printed"}, following ${facts.follow || "off"}.`;
}

/* ------------------------------------------------------------- the API tables */

export const TRACE_DATA_PROPS: PropDoc[] = [
  {
    name: "nodes",
    type: "readonly TraceGraphNode[]",
    description:
      "The points — one of the component's two required props. id is the identity everything else — selection, activity, diagnostics — is keyed by; label is what the canvas paints and the live region speaks, and the canvas falls back to id when it is absent; time, order and lane place the point; a skipped status draws a hollow dot and dashes unstyled incoming connections; tone colours it; popoverPanel re-skins its detail panel; metadata is yours.",
  },
  {
    name: "edges",
    type: "readonly TraceGraphEdge[]",
    description:
      "The connections — required with the points — each naming a source and a target by id. An edge whose endpoints are not both in the array is dropped and reported by onDiagnostics rather than drawn, and a duplicate id is dropped the same way. A style of solid, dashed, dotted or dash-dot paints the line itself, and what each pattern means is the app's call; a connection that runs backwards in time and names no style draws dashed and dimmed, and an explicit style outranks that default.",
  },
  {
    name: "layout",
    type: '"timeline" | "dependency"',
    default: '"dependency"',
    description:
      "Dependency puts a point one column right of its deepest parent; timeline sorts by time, then order, then the order you passed, and uses that rank as the column. Both place points on the same 112 × 72 lattice, and both keep existing positions when you append.",
  },
  {
    name: "backEdgeRoute",
    type: '"rounded" | "arc"',
    default: '"rounded"',
    description:
      "Sets the shape of return connections. Rounded uses a shallow route with a straight middle; arc uses the original curve. Same-column connections use an arc.",
  },
  {
    name: "height",
    type: "number",
    default: "480",
    description:
      "CSS pixels for the region, ignored when fullHeight is on. The canvas is sized from the measured box, not from this number, so a parent that resizes re-frames the graph.",
  },
  {
    name: "minHeight",
    type: "number | string",
    description:
      "Floor for the region. A number raises a smaller height and floors a smaller fullHeight parent; a CSS length (\"40vh\", \"12rem\") rides on the canvas's own min-height, so percent and viewport floors work without the page measuring them. Unset — or a value that is not a usable length — is no floor.",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "true",
    description:
      "Fills the available width. False shrinks the card to its content, which is the shape you want inside an inspector column.",
  },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description:
      "Fills a parent with a defined height instead of taking height. It puts the card in a flex column, so it needs a parent that actually has a height.",
  },
];

export const TRACE_ACTIVITY_PROPS: PropDoc[] = [
  {
    name: "activeNodeIds",
    type: "readonly string[]",
    description:
      "Who is working, named. Absent, the graph calls every point with status running active — that inference is the only automatic activity there is. Passing it overrides the inference completely, including the empty array.",
  },
  {
    name: "activeEdgeIds",
    type: "readonly string[]",
    description:
      "The same override for connections. Activity is never inferred from the node a connection leaves, so a running point does not animate its own incoming line unless you name it.",
  },
  {
    name: "followMode",
    type: '"off" | "following" | "paused"',
    description:
      "Controlled following. Absent, the graph holds the mode itself, seeded from defaultFollowMode. Either way a manual gesture — a drag, a Ctrl-wheel, a pinch, the pill's fit or zoom, or a focusNodes call — pauses it, and only from following: a gesture while the mode is off leaves it off, because there is nothing to interrupt.",
  },
  {
    name: "defaultFollowMode",
    type: '"off" | "following" | "paused"',
    default: '"off"',
    description:
      "The uncontrolled starting mode. Only read while followMode is absent.",
  },
  {
    name: "onFollowModeChange",
    type: "(mode: TraceFollowMode) => void",
    description:
      "Fires for every change, including the pause a drag causes, which is how an app keeps its own follow indicator honest without owning the mode.",
  },
  {
    name: "onViewportChange",
    type: "(viewport: TraceGraphViewport) => void",
    description:
      "The camera, at most every hundred milliseconds while frames are running. It is a throttle, not a subscription: a camera that has stopped moving stops reporting, so treat the last value as an estimate.",
  },
  {
    name: "onDiagnostics",
    type: "(diagnostics: readonly TraceDiagnostic[]) => void",
    description:
      "duplicate-node, duplicate-edge, missing-endpoint and cycle, for the data you handed in. Nothing about it blocks a render: a cyclic graph still draws, its unresolved points simply land after the sorted ones.",
  },
  {
    name: "onRendererChange",
    type: '(backend: "webgl2" | "canvas2d") => void',
    description:
      "Which backend won. It reports again when a WebGL context is lost — the fallback takes over — and again when the context comes back.",
  },
];

export const TRACE_CHOICE_PROPS: PropDoc[] = [
  {
    name: "selectedNodeId",
    type: "string | null",
    description:
      "Controlled selection. Absent, the graph holds it, seeded by defaultSelectedNodeId. Selection is one point at a time and is separate from the focus the arrow keys move.",
  },
  {
    name: "defaultSelectedNodeId",
    type: "string | null",
    default: "null",
    description: "The uncontrolled starting selection, read once.",
  },
  {
    name: "onNodeSelect",
    type: "(node: TraceGraphNode | null) => void",
    description:
      "The selected point, or null when the click landed on nothing. A click on empty canvas also clears any selected connection, which is the only way an edge selection is cleared.",
  },
  {
    name: "onEdgeSelect",
    type: "(edge: TraceGraphEdge | null) => void",
    description:
      "The connection under the pointer when nothing was closer. Selecting a line clears the open details panel, because the panel belongs to a point.",
  },
  {
    name: "renderNodeTooltip",
    type: "(node: TraceGraphNode) => ReactNode",
    description:
      "Hover information, painted into a portal on the body and positioned at the projected point each frame. It is a tooltip by role, and it disappears when the point moves off-screen.",
  },
  {
    name: "renderNodePopover",
    type: "(node: TraceGraphNode) => ReactNode",
    description:
      "The detail panel for the selected point: a dialog by role with its own close button, portalled to the body and repositioned every frame. A click on a point opens it straight away; a selection seeded through defaultSelectedNodeId shows the component's own details button instead, and that button is the only way back in once Escape has closed the panel.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "What the region is announced as. Absent, it is the translated name — the one sentence in this component an app cannot rename through labels.",
  },
  {
    name: "emptyState",
    type: "ReactNode",
    description:
      "What an empty run shows. It replaces the translated sentence in place, with no role and no live region, so it is read by walking into it rather than announced.",
  },
  {
    name: "labels",
    type: "Partial<Record<'fit' | 'zoomIn' | 'zoomOut' | 'search' | 'follow' | 'resume' | 'pause' | 'details' | 'close' | 'help' | 'empty', string>>",
    description:
      "App words over catalog words, per key. Every other sentence the graph speaks goes through the dictionary first; this is the escape hatch, and it does not reach the region's own name.",
  },
];

export const TRACE_CAMERA_PROPS: PropDoc[] = [
  {
    name: "renderer",
    type: '"auto" | "canvas"',
    default: '"auto"',
    description:
      "WebGL2 for the geometry and Canvas 2D for the labels, or Canvas 2D for everything. The text layer is Canvas either way, which is why labels never depend on a GPU.",
  },
  {
    name: "minZoom",
    type: "number",
    default: "0.001",
    description:
      "The floor. It is small on purpose: a run of thousands of points has to be able to fit in one frame. Every zoom path clamps here, so it is also the effective floor when disableZoomOutWhenFitted is off.",
  },
  {
    name: "maxZoom",
    type: "number",
    default: "8",
    description:
      "The ceiling. The pill's zoom-in button disables itself at it, and fitting uses the smaller of two and this.",
  },
  {
    name: "disableZoomOutWhenFitted",
    type: "boolean",
    default: "false",
    description:
      "Once everything fits, that is as far out as it goes: the floor becomes the fitted level, capped at 100% so a small graph rests at natural size instead of being spread, and the zoom-out button disables itself there.",
  },
];

export const TRACE_EFFECT_PROPS: PropDoc[] = [
  {
    name: "animation",
    type: "boolean",
    default: "true",
    description:
      "Camera easing, layout morphs and moving light. It is the one switch that prefers-reduced-motion overrides: under a reduce preference the graph behaves as if this were off, whatever you passed.",
  },
  {
    name: "glow",
    type: '"all" | "active" | "none" | boolean',
    default: '"all"',
    description:
      "Coloured halos, on everything, on active geometry only, or nowhere. true and false still work and mean all and none. Sparkles need this to be something other than none.",
  },
  {
    name: "junctionGlowIntensity",
    type: "number",
    default: "1",
    description:
      "Point halo strength, clamped to 0–3. Zero dims the halos without touching the dots, and the radius shrinks with zoom so an overview does not fill with light.",
  },
  {
    name: "sparkles",
    type: "boolean",
    default: "true",
    description:
      "Expanding pulses around active points and two travelling pulses on each active connection. Needs glow and animation, and reduced motion turns it off.",
  },
  {
    name: "sparkleIntensity",
    type: "number",
    default: "1",
    description: "Pulse strength, clamped to 0–3. Zero removes the flares but keeps the cores.",
  },
  {
    name: "sparkleSpeed",
    type: "number",
    default: "1",
    description: "How fast the pulses travel and flare, clamped to 0–4. Zero freezes them in place.",
  },
  {
    name: "pulseScale",
    type: "number",
    default: "2.5",
    description:
      "The widest a pulse gets, as a multiple of the dot's radius — 2.5 means 250% — clamped to 0–6, shrinking as you zoom out and stopping growing above 100%.",
  },
  {
    name: "flareSize",
    type: "number",
    description:
      "Deprecated: the old spelling of pulseScale, in the dot's own pixels: it is divided by four and then clamped the same way. Given both, pulseScale wins.",
  },
  {
    name: "showLabels",
    type: 'boolean | "hover"',
    default: "true",
    description:
      "Labels are theme-aware panels painted around each point on a canvas, not DOM — they walk to another corner rather than pile up or smother another point's dot, and a label too wide for its panel ends in an ellipsis that zooming in reveals. True draws them at readable zoom — below 60% zoom they stop, and the list is capped at 160 — hover reveals only what the pointer touches, and false hides all of them. The selected and focused points keep theirs in every mode.",
  },
  {
    name: "labelPosition",
    type: '"top" | "right" | "left"',
    default: '"top"',
    description:
      "Preferred position of the node label: centered above, to the right or to the left. When that position is blocked, collision handling tries other sides.",
  },
  {
    name: "hoverHighlight",
    type: "boolean",
    default: "true",
    description:
      "Passive emphasis: a hovered point is drawn like a selected one, and a hovered connection takes its endpoints with it. Nothing is selected and no callback fires. It is also what hover labels hang on — false leaves the canvas inert under the pointer, labels included.",
  },
  {
    name: "showControls",
    type: "boolean",
    default: "true",
    description:
      "The frosted pill — fit, zoom out, the percentage, zoom in, follow — and the search chip, whose list is capped at twenty matches and clears itself after a pick. Both own their pointer and wheel events, so gestures over them never disturb the graph underneath.",
  },
];

export const TRACE_SURFACE_PROPS: PropDoc[] = [
  {
    name: "grid",
    type: "boolean | GridBackground settings",
    default: "true",
    description:
      "The decorative lattice behind the canvas: dots on a 32 px grid with a radial fade. False hides it; an object overrides the GridBackground settings, where lineColor beats gridTone and shimmer only means anything to dots. It never takes a pointer and never enters a hit test.",
  },
  {
    name: "gridTone",
    type: '"auto" | TrueColor',
    default: '"auto"',
    description:
      "The lattice colour. auto follows the component's tone, and an untinted card falls back to the kit's blue so the historical render never shifted.",
  },
  {
    name: "variant",
    type: "PanelVariant",
    default: '"outlined"',
    description:
      "The card the graph sits in. simple with an untinted tone drops the border and the shadow as well.",
  },
  {
    name: "tone",
    type: "PanelProps['tone'] | 'none'",
    default: '"none"',
    description:
      "The card's tint, which is also the default colour of every point and connection that does not name its own. none gives a neutral card and keeps the kit blue for the lattice — it never desaturates the graph.",
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: '"auto"',
    description: "The shared Panel corner scale, applied to the card and to the detail panel alike.",
  },
  {
    name: "padding",
    type: "PanelPadding",
    default: '"none"',
    description:
      "The shared Panel padding scale. none is the default because the graph is the body: any padding becomes a border of empty canvas the pointer can drag.",
  },
  {
    name: "transparency",
    type: "SurfaceTransparency",
    description:
      "Panel's own translucency, passed straight through. The canvas is already transparent, so this is the card's glass, not the graph's.",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "One depth step up, so a tinted card never merges with the page behind it.",
  },
];

export const TRACE_TABLES: { title: string; props: PropDoc[] }[] = [
  { title: "The run", props: TRACE_DATA_PROPS },
  { title: "Who is working, and what the camera does", props: TRACE_ACTIVITY_PROPS },
  { title: "Choosing a point", props: TRACE_CHOICE_PROPS },
  { title: "The camera's limits", props: TRACE_CAMERA_PROPS },
  { title: "Motion and light", props: TRACE_EFFECT_PROPS },
  { title: "Surface and lattice", props: TRACE_SURFACE_PROPS },
];

/* ----------------------------------------------------------------- keyboard */

export const TRACE_KEYS: { keys: string[]; action: string }[] = [
  {
    keys: ["ArrowRight", "ArrowDown"],
    action:
      "Moves the focus to the next point in the array the layout produced and frames it if it was near the edge. It is a walk through the list, not a spatial move: the graph has no notion of what is above what.",
  },
  {
    keys: ["ArrowLeft", "ArrowUp"],
    action:
      "The step back, clamped at both ends so the first point answers by staying put. Where the walk starts is the focused point, or the selected one while nothing is focused.",
  },
  {
    keys: ["Home", "End"],
    action:
      "Jump to the first and last point of the array — the first and last the layout sorted, which in a timeline is your time or order field, not your input order.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Selects the point the focus is sitting on and opens its detail panel when the app supplied renderNodePopover — and while that panel is on screen, focus moves into its close button. With nothing focused — before any arrow key has run — both keys do nothing at all.",
  },
  {
    keys: ["Escape"],
    action:
      "Closes the detail panel and clears the selection and the focus. While a panel is open the graph also listens on the document, so the key works from inside the panel too — and the pointer-outside equivalent closes it the same way.",
  },
  {
    keys: ["+", "="],
    action:
      "Zoom in by a quarter, about the centre of the region. Both clamp between minZoom and maxZoom, so the fitted lock stops the key as surely as it stops the wheel.",
  },
  {
    keys: ["-"],
    action:
      "The same in reverse, by a fifth. It honours the fitted floor, and it is the only minus the graph answers: an underscore scrolls the page like any other key it does not name.",
  },
];

export const TRACE_KEYLESS: { keys: string[]; action: string }[] = [
  {
    keys: ["Tab"],
    action:
      "Walks out of the graph into the pill's five buttons and the search chip, which is where the keyboard leaves the canvas. Nothing in the component intercepts it — and there is no DOM point to tab to, because the graph is one element.",
  },
];

/* ------------------------------------------------------- the quoted sentences */

export const LITERALS_CODE = `// TraceGraph.tsx — every sentence the component speaks
// asks the dictionary first, and labels can only rename eleven of them.
const LABEL_KEYS = {
  fit: "kit.traceGraph.fit",
  help: "kit.traceGraph.help",
  /* … nine more, spelled out so the dead-key gate can see them … */
} as const;

const copy = (key) => labels?.[key] ?? t(LABEL_KEYS[key]);

// The region's own name is not in that map: no labels key reaches it.
<div role="application" aria-label={ariaLabel ?? t("kit.traceGraph.name")}
     aria-describedby={helpId}>
  <canvas aria-hidden="true" />           // points and connections
  <canvas aria-hidden="true" />           // labels — text as pixels
  <p id={helpId} className="sr-only">{copy("help")}</p>
  <div role="status" className="sr-only" aria-live="polite">
    {focused ? … : selected?.label ?? \`\${scene.nodes.length} · \${scene.edges.length}\`}
  </div>
</div>`;

/* ------------------------------------------------------- the tone control */

export const TONE_CONTROL = {
  render: ({ state, set }: PlaygroundControlContext) => (
    <SurfaceToneSwatches
      value={(state.tone as SurfaceTone | undefined) ?? "none"}
      onSelect={(tone) => set("tone", tone)}
    />
  ),
};
