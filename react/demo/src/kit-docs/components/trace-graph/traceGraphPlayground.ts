/**
 * The Trace Graph playground's schema, and the demo the Code view prints.
 *
 * Forty-one props of the component's own — `TraceGraphProps` extends
 * `Omit<PanelProps, "children" | "tone">` and re-declares `tone`, so the card's
 * `variant`, `corner`, `padding`, `transparency` and `raisedSurface` come along
 * and are forwarded explicitly. Four of them decide what the reader is looking
 * at, and none of them is a colour: how many points the run has (an empty array
 * means the pill is the only thing left to click), whether the app names the
 * active points or the graph infers them from `status: "running"`, whether the
 * app supplied `renderNodePopover` at all (without it there is no dialog, no
 * close button and no Escape handler to speak of), and whether the camera is
 * following.
 *
 * Every `default` below is the component's own: `height` really is 480,
 * `minZoom` really is .001, `maxZoom` really is 8, `glow` really is "all",
 * `pulseScale` effectively 2.5, `variant` "outlined", `padding` "none", `grid`
 * true with `gridTone` "auto". Levers the component never names — the size of
 * the run, the stream, what the app supplies — carry `prop: null` and are
 * written out by hand below.
 */
import type { TraceGraphEdge, TraceGraphNode } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import { panelCornerOptions, panelPaddingOptions, surfaceVariantOptions } from "../../shared/options";
import { createTraceFixture } from "./fixture";
import {
  APP_LABELS,
  ARIA_LABEL_CUSTOM,
  EMPTY_STATE_CUSTOM,
  TONE_CONTROL,
} from "./traceGraphFixture";
import type { TraceGraphStatus } from "@cjlapao/ui-kit";

const str = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = Number(state[id] ?? fallback);
  return Number.isFinite(value) ? value : fallback;
};

const on = (state: PlaygroundState, id: string): boolean => state[id] === true;

/** A knob read as text, with the component's own default behind it. */
export const textOf = (state: PlaygroundState, id: string, fallback: string): string =>
  str(state, id, fallback);

/* ── the predicates every `when`, the stage and every print consults ──────── */

/** One origin plus seven points per turn. */
const TURNS = [6, 20] as const;

export const turnsOf = (state: PlaygroundState): number => {
  const wanted = num(state, "turns", TURNS[0]);
  return (TURNS as readonly number[]).includes(wanted) ? wanted : TURNS[0];
};

export const fullCountOf = (state: PlaygroundState): number => 1 + turnsOf(state) * 7;

/** How many points of the run are on the canvas right now. */
export const pointsOf = (state: PlaygroundState): number =>
  Math.max(0, Math.min(Math.trunc(num(state, "points", 12)), fullCountOf(state)));

/** The running frontier of the shown slice: a point nothing on the canvas consumes. */
function frontier(nodes: readonly TraceGraphNode[], edges: readonly TraceGraphEdge[]) {
  const consumed = new Set(edges.map((edge) => edge.source));
  return nodes.filter((node) => !consumed.has(node.id)).map((node) => node.id);
}

/** Connections draw their kind as a line style, not only as a colour. */
export const edgeStylesOf = (state: PlaygroundState): boolean => on(state, "edgeStyles");

/** The run as the stage draws it and the snippet names it — one call, one truth. */
export function traceOf(state: PlaygroundState) {
  const shown = pointsOf(state);
  const built = createTraceFixture(turnsOf(state), edgeStylesOf(state));
  const nodes: TraceGraphNode[] = built.nodes.slice(0, shown).map((node) => ({
    ...node,
    status: "done" as TraceGraphStatus,
    ...(on(state, "tintPopover") ? { popoverPanel: { tone: "violet" as const } } : {}),
  }));
  const ids = new Set(nodes.map((node) => node.id));
  const edges: TraceGraphEdge[] = built.edges
    .filter((edge) => ids.has(edge.source) && ids.has(edge.target))
    .map((edge) => ({ ...edge, status: "done" as TraceGraphStatus }));
  if (on(state, "returnEdge") && ids.has("planner-1") && ids.has("turn-1")) {
    edges.push({ id: "planner-1:turn-1:return", source: "planner-1", target: "turn-1", tone: "red", status: "done" });
  }
  // Nothing is running until the stream has a frontier to point at: the newest
  // points are the ones the graph would animate, and only once there is a run.
  const active = shown === 0 ? [] : frontier(nodes, edges).slice(-2);
  const activeSet = new Set(active);
  for (const node of nodes) if (activeSet.has(node.id)) node.status = "running";
  if (on(state, "skippedExample")) {
    const skipped = nodes.find((node) => node.id === "planner-1");
    if (skipped) skipped.status = "skipped";
  }
  const working = new Set(active);
  for (const edge of edges) {
    if (working.has(edge.target) && !working.has(edge.source)) edge.status = "running";
  }
  const activeEdges = edges.filter((edge) => edge.status === "running").map((edge) => edge.id);
  return { nodes, edges, active, activeEdges };
}

export const playingOf = (state: PlaygroundState): boolean => on(state, "play");

export const activityNamedOf = (state: PlaygroundState): boolean =>
  str(state, "activity", "inferred") === "named";

/** The follow knob read the way the component would read it. */
export const followKnobOf = (state: PlaygroundState): string => str(state, "follow", "uncontrolled");

export const followOwnedOf = (state: PlaygroundState): boolean => followKnobOf(state) !== "uncontrolled";

export const latticeOf = (state: PlaygroundState): { pattern: string; shimmer: boolean } | null =>
  on(state, "grid")
    ? { pattern: str(state, "gridPattern", "dots"), shimmer: on(state, "gridShimmer") }
    : null;

export const labelsOverriddenOf = (state: PlaygroundState): boolean => on(state, "nameYourOwn");
export const reportOnOf = (state: PlaygroundState): boolean => on(state, "report");
export const tooltipOf = (state: PlaygroundState): boolean => on(state, "tooltip");
export const popoverOf = (state: PlaygroundState): boolean => on(state, "popover");
export const seededSelectionOf = (state: PlaygroundState): string | null =>
  str(state, "selected", "none") === "origin" ? "origin" : null;

/* ── the schema ───────────────────────────────────────────────────────────── */

const GROUPS: PlaygroundGroup[] = [
  { id: "run", title: "The run", defaultOpen: true },
  { id: "camera", title: "The camera" },
  { id: "effects", title: "Motion, light and labels" },
  { id: "surface", title: "Card and lattice" },
];

/** There is nothing to follow, frame or select once the run is empty. */
const hasPoints = (state: PlaygroundState): boolean => pointsOf(state) > 0;
const latticeShown = (state: PlaygroundState): boolean => on(state, "grid");
const dotsOnly = (state: PlaygroundState): boolean =>
  latticeShown(state) && str(state, "gridPattern", "dots") === "dots";

export const TRACE_FIELDS: PlaygroundField[] = [
  /* ── the run ─────────────────────────────────────────────────────────── */
  {
    id: "layout",
    label: "Layout",
    group: "run",
    prop: "layout",
    kind: "choice",
    default: "dependency",
    options: [
      { label: "By depth", value: "dependency" },
      { label: "By time", value: "timeline" },
    ],
  },
  {
    id: "backEdgeRoute",
    label: "Return path",
    group: "run",
    prop: "backEdgeRoute",
    kind: "choice",
    default: "rounded",
    control: "segments",
    options: [
      { label: "Rounded", value: "rounded" },
      { label: "Arc", value: "arc" },
    ],
  },
  {
    id: "returnEdge",
    label: "Show sample return connection",
    group: "run",
    prop: null,
    kind: "toggle",
    default: true,
  },
  {
    id: "skippedExample",
    label: "Show a skipped node",
    group: "run",
    prop: null,
    kind: "toggle",
    default: false,
  },
  {
    id: "turns",
    label: "Agent turns in the file",
    group: "run",
    prop: null,
    kind: "choice",
    default: "6",
    valueType: "number",
    control: "segments",
    options: [
      { label: "Six", value: "6" },
      { label: "Twenty", value: "20" },
    ],
  },
  {
    id: "points",
    label: "Points on the canvas",
    group: "run",
    prop: null,
    kind: "number",
    default: 12,
    min: 0,
    max: 141,
    step: 1,
  },
  {
    id: "play",
    label: "Stream new points in",
    group: "run",
    prop: null,
    kind: "toggle",
    default: false,
  },
  {
    id: "edgeStyles",
    label: "Vary line styles by what the edge connects",
    group: "run",
    prop: null,
    kind: "toggle",
    default: false,
  },
  {
    id: "follow",
    label: "Following",
    group: "run",
    prop: null,
    kind: "choice",
    default: "uncontrolled",
    control: "select",
    when: hasPoints,
    options: [
      { label: "Let the graph decide", value: "uncontrolled" },
      { label: "Off", value: "off" },
      { label: "Following the active work", value: "following" },
      { label: "Paused", value: "paused" },
    ],
  },
  {
    id: "activity",
    label: "Who counts as working",
    group: "run",
    prop: null,
    kind: "choice",
    default: "inferred",
    control: "segments",
    when: hasPoints,
    options: [
      { label: "The graph decides", value: "inferred" },
      { label: "The app names them", value: "named" },
    ],
  },
  {
    id: "selected",
    label: "A point starts selected",
    group: "run",
    prop: null,
    kind: "choice",
    default: "none",
    control: "segments",
    when: hasPoints,
    options: [
      { label: "No", value: "none" },
      { label: "The origin", value: "origin" },
    ],
  },
  {
    id: "tooltip",
    label: "The app supplies a hover note",
    group: "run",
    prop: null,
    kind: "toggle",
    default: true,
  },
  {
    id: "popover",
    label: "The app supplies a detail panel",
    group: "run",
    prop: null,
    kind: "toggle",
    default: true,
  },
  {
    id: "tintPopover",
    label: "Tint the detail panel",
    group: "run",
    prop: null,
    kind: "toggle",
    default: false,
    when: (state) => popoverOf(state) && hasPoints(state),
  },
  {
    id: "report",
    label: "Keep the camera and warnings in the app",
    group: "run",
    prop: null,
    kind: "toggle",
    default: true,
  },
  {
    id: "ariaLabel",
    label: "Region name",
    group: "run",
    prop: null,
    kind: "text",
    default: "",
    placeholder: ARIA_LABEL_CUSTOM,
  },
  {
    id: "emptyState",
    label: "Empty-run sentence",
    group: "run",
    prop: null,
    kind: "text",
    default: "",
    placeholder: EMPTY_STATE_CUSTOM,
    when: (state) => !hasPoints(state),
  },
  {
    id: "nameYourOwn",
    label: "Name the buttons yourself",
    group: "run",
    prop: null,
    kind: "toggle",
    default: false,
  },

  /* ── the camera ──────────────────────────────────────────────────────── */
  {
    id: "height",
    label: "Height, in CSS pixels",
    group: "camera",
    prop: "height",
    kind: "number",
    default: 480,
    min: 240,
    max: 720,
    step: 20,
    when: (state) => !on(state, "fullHeight"),
  },
  {
    id: "fullHeight",
    label: "Fill a parent's height",
    group: "camera",
    prop: "fullHeight",
    kind: "toggle",
    default: false,
  },
  {
    id: "minHeight",
    label: "Floor the height at (px, 0 off)",
    group: "camera",
    prop: "minHeight",
    kind: "number",
    default: 0,
    min: 0,
    max: 1200,
    step: 20,
  },
  {
    id: "fullWidth",
    label: "Fill the available width",
    group: "camera",
    prop: "fullWidth",
    kind: "toggle",
    default: true,
  },
  {
    id: "renderer",
    label: "Backend",
    group: "camera",
    prop: "renderer",
    kind: "choice",
    default: "auto",
    control: "segments",
    options: [
      { label: "WebGL2 with a canvas fallback", value: "auto" },
      { label: "Canvas only", value: "canvas" },
    ],
  },
  {
    id: "minZoom",
    label: "Least it will zoom out to",
    group: "camera",
    prop: "minZoom",
    kind: "number",
    default: 0.001,
    min: 0.001,
    max: 1,
    step: 0.001,
  },
  {
    id: "maxZoom",
    label: "Most it will zoom in to",
    group: "camera",
    prop: "maxZoom",
    kind: "number",
    default: 8,
    min: 1,
    max: 16,
    step: 0.5,
  },
  {
    id: "disableZoomOutWhenFitted",
    label: "No zooming out once it all fits",
    group: "camera",
    prop: "disableZoomOutWhenFitted",
    kind: "toggle",
    default: false,
  },
  {
    id: "showControls",
    label: "Show the pill and the search chip",
    group: "camera",
    prop: "showControls",
    kind: "toggle",
    default: true,
  },

  /* ── motion, light and labels ────────────────────────────────────────── */
  {
    id: "animation",
    label: "Animate camera and motion",
    group: "effects",
    prop: "animation",
    kind: "toggle",
    default: true,
  },
  {
    id: "glow",
    label: "Coloured halos",
    group: "effects",
    prop: "glow",
    kind: "choice",
    default: "all",
    control: "segments",
    options: [
      { label: "Everything", value: "all" },
      { label: "Active only", value: "active" },
      { label: "Nowhere", value: "none" },
    ],
  },
  {
    id: "junctionGlowIntensity",
    label: "Halo strength",
    group: "effects",
    prop: "junctionGlowIntensity",
    kind: "number",
    default: 1,
    min: 0,
    max: 3,
    step: 0.1,
    when: (state) => str(state, "glow", "all") !== "none",
  },
  {
    id: "sparkles",
    label: "Pulses on the active work",
    group: "effects",
    prop: "sparkles",
    kind: "toggle",
    default: true,
    when: (state) => str(state, "glow", "all") !== "none",
  },
  {
    id: "sparkleIntensity",
    label: "How bright the pulses are",
    group: "effects",
    prop: "sparkleIntensity",
    kind: "number",
    default: 1,
    min: 0,
    max: 3,
    step: 0.1,
    when: (state) => on(state, "sparkles") && str(state, "glow", "all") !== "none",
  },
  {
    id: "sparkleSpeed",
    label: "How fast they travel",
    group: "effects",
    prop: "sparkleSpeed",
    kind: "number",
    default: 1,
    min: 0,
    max: 4,
    step: 0.1,
    when: (state) => on(state, "sparkles") && str(state, "glow", "all") !== "none",
  },
  {
    id: "pulseScale",
    label: "Widest a pulse gets, in dots",
    group: "effects",
    prop: "pulseScale",
    kind: "number",
    default: 2.5,
    min: 0,
    max: 6,
    step: 0.1,
    when: (state) => on(state, "sparkles") && !on(state, "legacyFlare"),
  },
  {
    id: "legacyFlare",
    label: "Size the pulse the old way",
    group: "effects",
    prop: null,
    kind: "toggle",
    default: false,
    when: (state) => on(state, "sparkles"),
  },
  {
    id: "flareSize",
    label: "Deprecated pulse size",
    group: "effects",
    prop: null,
    kind: "number",
    default: 10,
    min: 0,
    max: 40,
    step: 1,
    when: (state) => on(state, "sparkles") && on(state, "legacyFlare"),
    alwaysEmit: true,
    emit: (value) => `flareSize={${String(value)}}`,
  },
  {
    id: "showLabels",
    label: "Labels",
    group: "effects",
    prop: "showLabels",
    kind: "choice",
    default: "on",
    control: "segments",
    options: [
      { label: "Painted at readable zoom", value: "on" },
      { label: "Only what the pointer touches", value: "hover" },
      { label: "Off", value: "off" },
    ],
    emit: (value) => {
      const mode = String(value ?? "on");
      if (mode === "on") return "showLabels={true}";
      if (mode === "off") return "showLabels={false}";
      return 'showLabels="hover"';
    },
  },
  {
    id: "labelPosition",
    label: "Preferred label position",
    group: "effects",
    prop: "labelPosition",
    kind: "choice",
    default: "top",
    control: "segments",
    options: [
      { label: "Top", value: "top" },
      { label: "Right", value: "right" },
      { label: "Left", value: "left" },
    ],
  },
  {
    id: "hoverHighlight",
    label: "Emphasise what the pointer touches",
    group: "effects",
    prop: "hoverHighlight",
    kind: "toggle",
    default: true,
  },

  /* ── card and lattice ────────────────────────────────────────────────── */
  {
    id: "variant",
    label: "Card variant",
    group: "surface",
    prop: "variant",
    kind: "choice",
    default: "outlined",
    control: "select",
    options: surfaceVariantOptions,
  },
  {
    kind: "custom",
    id: "tone",
    label: "Tint of the card",
    group: "surface",
    prop: "tone",
    default: "none",
    docDefault: "none",
    render: TONE_CONTROL.render,
  },
  {
    id: "corner",
    label: "Corner",
    group: "surface",
    prop: "corner",
    kind: "choice",
    default: "auto",
    control: "select",
    options: panelCornerOptions,
  },
  {
    id: "padding",
    label: "Padding",
    group: "surface",
    prop: "padding",
    kind: "choice",
    default: "none",
    control: "select",
    options: panelPaddingOptions,
  },
  {
    id: "transparency",
    label: "Transparency",
    group: "surface",
    prop: null,
    kind: "choice",
    default: "omit",
    control: "select",
    options: [
      { label: "Let the variant decide", value: "omit" },
      { label: "Opaque", value: "none" },
      { label: "Low", value: "low" },
      { label: "Medium", value: "medium" },
      { label: "High", value: "high" },
    ],
    emit: (value) => {
      const seen = String(value ?? "omit");
      return seen === "omit" ? null : `transparency=${JSON.stringify(seen)}`;
    },
  },
  {
    id: "raisedSurface",
    label: "Raise the card",
    group: "surface",
    prop: "raisedSurface",
    kind: "toggle",
    default: false,
  },
  {
    id: "grid",
    label: "Lattice behind the canvas",
    group: "surface",
    prop: null,
    kind: "toggle",
    default: true,
    alwaysEmit: true,
    emit: (value, state) => (value === false ? "grid={false}" : latticeEntry(state)),
  },
  {
    id: "gridPattern",
    label: "Lattice",
    group: "surface",
    prop: null,
    kind: "choice",
    default: "dots",
    control: "segments",
    when: latticeShown,
    options: [
      { label: "Dots", value: "dots" },
      { label: "Lines", value: "grid" },
    ],
  },
  {
    id: "gridShimmer",
    label: "Shimmer the dots",
    group: "surface",
    prop: null,
    kind: "toggle",
    default: false,
    when: dotsOnly,
  },
  {
    id: "gridTone",
    label: "Lattice colour",
    group: "surface",
    prop: "gridTone",
    kind: "choice",
    default: "auto",
    control: "select",
    when: latticeShown,
    options: [
      { label: "Follow the card", value: "auto" },
      { label: "Blue", value: "blue" },
      { label: "Violet", value: "violet" },
      { label: "Cyan", value: "cyan" },
      { label: "Amber", value: "amber" },
      { label: "Emerald", value: "emerald" },
    ],
  },
];

/** One `grid={…}` for the lattice, whichever of its three levers moved. */
function latticeEntry(state: PlaygroundState): string | null {
  const lattice = latticeOf(state);
  if (!lattice) return "grid={false}";
  const entries: string[] = [];
  if (lattice.pattern !== "dots") entries.push(`pattern: ${JSON.stringify(lattice.pattern)}`);
  if (lattice.shimmer) entries.push("shimmer: true");
  if (!entries.length) return null;
  return `grid={{ ${entries.join(", ")} }}`;
}

export const TRACE_CONFIG: PlaygroundConfig = { groups: GROUPS, fields: TRACE_FIELDS };


/* ── the printed demo ─────────────────────────────────────────────────────── */

const REACT_IMPORT = 'import { useState } from "react";';

const NODE_FIELDS = ["id", "label", "lane", "tone", "status"] as const;

function nodeLiteral(node: TraceGraphNode): string {
  const record = node as unknown as Record<string, unknown>;
  const parts = NODE_FIELDS.filter((key) => record[key] !== undefined).map(
    (key) => `${key}: ${JSON.stringify(record[key])}`,
  );
  if (record.popoverPanel !== undefined) parts.push('popoverPanel: { tone: "violet" }');
  return `{ ${parts.join(", ")} },`;
}

function edgeLiteral(edge: TraceGraphEdge): string {
  const record = edge as unknown as Record<string, unknown>;
  const parts = ["id", "source", "target", "tone", "status", "style"]
    .filter((key) => record[key] !== undefined)
    .map((key) => `${key}: ${JSON.stringify(record[key])}`);
  return `{ ${parts.join(", ")} },`;
}

/** A hoisted array literal, one entry per line, or the empty form. */
function literal(name: string, type: string, entries: string[]): string {
  if (entries.length === 0) return `const ${name}: ${type}[] = [];`;
  return [`const ${name}: ${type}[] = [`, ...entries, "];"].join("\n");
}

export function traceGraphCode({ state, h }: PlaygroundCodeContext): string {
  const { nodes, edges, active, activeEdges } = traceOf(state);
  const shown = nodes.slice(0, 3);
  const shownIds = new Set(shown.map((node) => node.id));
  const shownEdges = edges.filter((edge) => shownIds.has(edge.target));
  const owned = followOwnedOf(state);
  const reporting = reportOnOf(state);

  // Both array literals are always printed, so both of their types are always
  // imported: a snippet that names a type it never imports is not a snippet.
  const imports = ["TraceGraph", "type TraceGraphNode", "type TraceGraphEdge"];
  if (reporting) imports.push("type TraceGraphViewport");
  if (owned) imports.push("type TraceFollowMode");

  const attributes: string[] = ["nodes={NODES}", "edges={EDGES}"];
  attributes.push(...h.props());
  if (activityNamedOf(state)) {
    attributes.push("activeNodeIds={WORKING}", "activeEdgeIds={WORKING_EDGES}");
  }
  const seeded = seededSelectionOf(state);
  if (seeded !== null) attributes.push(`defaultSelectedNodeId=${JSON.stringify(seeded)}`);
  if (tooltipOf(state)) {
    attributes.push('renderNodeTooltip={(node) => <span className="text-xs">{node.label ?? node.id}</span>}');
  }
  if (popoverOf(state)) {
    attributes.push(
      [
        "renderNodePopover={(node) => (",
        h.indent('<div className="space-y-1 text-xs">', 6),
        h.indent("<strong>{node.label ?? node.id}</strong>", 6),
        h.indent('<p className="opacity-70">{node.id}</p>', 6),
        h.indent("</div>", 6),
        "      )}",
      ].join("\n"),
    );
  }
  if (labelsOverriddenOf(state)) attributes.push("labels={BUTTONS}");
  const named = str(state, "ariaLabel", "");
  if (named !== "") attributes.push(`ariaLabel=${JSON.stringify(named)}`);
  if (!hasPoints(state)) {
    const spare = str(state, "emptyState", "");
    if (spare !== "") attributes.push(`emptyState=${JSON.stringify(spare)}`);
  }
  if (owned) attributes.push("followMode={follow}", "onFollowModeChange={setFollow}");
  if (reporting) {
    attributes.push("onViewportChange={setViewport}", "onDiagnostics={setWarnings}", "onRendererChange={setBackend}");
  }
  attributes.push("onNodeSelect={setSelected}");

  const decls: string[] = [REACT_IMPORT];
  decls.push(literal("NODES", "TraceGraphNode", shown.map(nodeLiteral)));
  if (shown.length > 0 && shown.length < nodes.length) {
    decls[decls.length - 1] += `\n// The run's generator builds the other ${nodes.length - shown.length} points the same way.`;
  }
  decls.push(literal("EDGES", "TraceGraphEdge", shownEdges.map(edgeLiteral)));
  if (activityNamedOf(state)) {
    decls.push(`const WORKING = ${JSON.stringify(active)};`);
    decls.push(`const WORKING_EDGES = ${JSON.stringify(activeEdges)};`);
  }
  if (labelsOverriddenOf(state)) {
    decls.push(
      `const BUTTONS = { ${Object.entries(APP_LABELS)
        .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
        .join(", ")} };`,
    );
  }

  const body: string[] = [
    "return (",
    '  <div className="flex flex-col gap-3">',
    "    {/* Drag pans, Ctrl + wheel zooms, and the arrow keys walk the point list. */}",
    `    <TraceGraph\n${h.indent(attributes.join("\n"), 6)}\n    />`,
  ];
  if (reporting) {
    body.push(
      '    <p className="text-xs">{backend} · {Math.round(viewport.zoom * 100)}% · {warnings} warnings</p>',
    );
  }
  body.push(
    '    <p className="text-xs">{selected ? selected.label ?? selected.id : "Nothing selected"}</p>',
    "  </div>",
    ");",
  );

  const declarations: string[] = [];
  for (const decl of decls) declarations.push(decl);
  const hooks: string[] = [
    "const [selected, setSelected] = useState<TraceGraphNode | null>(null);",
  ];
  if (owned) hooks.push('const [follow, setFollow] = useState<TraceFollowMode>("following");');
  if (reporting) {
    hooks.push("const [viewport, setViewport] = useState<TraceGraphViewport>({ x: 0, y: 0, zoom: 1 });");
    hooks.push("const [warnings, setWarnings] = useState(0);");
    hooks.push('const [backend, setBackend] = useState("");');
  }
  const withHooks = [...body];
  withHooks[0] = `${hooks.join("\n")}\n\n${body[0]}`;

  return h.snippet({ imports, decls: declarations, body: withHooks.join("\n") });
}

/* ── the line under the preview ───────────────────────────────────────────── */

export function hintFor(state: PlaygroundState): string {
  if (!hasPoints(state)) {
    return "No points: the pill, the search chip and the empty sentence are all that is left, and the arrow keys have nowhere to go.";
  }
  if (playingOf(state)) {
    return "The stream is running. Drag the canvas while it does — following pauses by itself, and the report says so.";
  }
  if (edgeStylesOf(state)) {
    return "Connections speak with their lines now: retrieval dashed, tool work dotted, merges dash-dot, and the turn spine solid.";
  }
  if (str(state, "glow", "all") === "none") {
    return "Halo-free: active work still moves, but nothing around it glows, and the pulse levers are hidden with it.";
  }
  if (on(state, "legacyFlare")) {
    return "The pulse is sized by the deprecated prop; given both, the component keeps the newer one and divides the old one by four.";
  }
  if (str(state, "showLabels", "on") === "off") {
    return "Labels are off everywhere except the selected and focused points — which is the only place a canvas label survives.";
  }
  if (activityNamedOf(state)) {
    return "The app is naming the working points, so a point marked running no longer animates on its own.";
  }
  if (followKnobOf(state) === "paused") {
    return "The camera is held: the frontier can move out of frame and nothing follows it.";
  }
  if (!tooltipOf(state) && !popoverOf(state)) {
    return "With neither hover note nor detail panel supplied, a click still selects — and the live region is the only thing that says so.";
  }
  return "Click a point, or drag the canvas: a drag is a manual camera move, and pausing is its own doing, not yours.";
}
