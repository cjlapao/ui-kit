/**
 * The one description of `NetworkGraph`'s options: the controls column, the
 * preview's state and the source the Code view prints all come from `FIELDS`
 * below. A control, the value it edits and the line it produces are one entry.
 *
 * Every `default` here is the component's own default, read off the
 * destructuring in `NetworkGraph.tsx` — the playground opens a graph the way the
 * kit does, so the snippet a reader copies says only what they changed.
 */
import { createElement } from "react";
import type {
  NetworkGraphEdge,
  NetworkGraphNode,
  NetworkGraphProps,
  SurfaceTone,
  TrueColor,
} from "@cjlapao/ui-kit";
import { ColorSwatches, findNetworkPath } from "@cjlapao/ui-kit";
import type {
  EmitHelpers,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  buttonVariantOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  panelCornerOptions,
  surfaceVariantOptions,
  trueColorOptions,
} from "../../shared/options";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import { communities } from "./data";
import {
  DEFAULT_COUNT,
  NODE_COUNTS,
  PATH_FROM,
  nodeLabel,
  pathTarget,
} from "./networkGraphFixture";

/* ------------------------------------------------------------------ readers */

export const on = (state: PlaygroundState, id: string): boolean => state[id] === true;

export const str = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

export const numOf = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

const byId = new Map<string, PlaygroundField>();

/** Whether a control is in the reader's column at all. */
export function shown(id: string, state: PlaygroundState): boolean {
  const entry = byId.get(id);
  if (!entry) throw new Error(`No Network Graph control named ${id}.`);
  return entry.when ? entry.when(state) : true;
}

export const countOf = (state: PlaygroundState): number =>
  Number(str(state, "count", String(DEFAULT_COUNT)));

export const emptyOf = (state: PlaygroundState): boolean =>
  on(state, "empty") && shown("empty", state);

export const loadingOf = (state: PlaygroundState): boolean => on(state, "loading");

export const selectedOf = (state: PlaygroundState): string | null => {
  const value = str(state, "selected", "none");
  return value === "none" ? null : value;
};

export const pathOnOf = (state: PlaygroundState): boolean =>
  on(state, "path") && shown("path", state);

export const inspectorOnOf = (state: PlaygroundState): boolean => on(state, "inspector");

export const customBodyOf = (state: PlaygroundState): boolean =>
  on(state, "customBody") && shown("customBody", state);

export const reportingOf = (state: PlaygroundState): boolean => on(state, "report");

export const gridOnOf = (state: PlaygroundState): boolean => on(state, "gridOn");

export const gridPatternOf = (state: PlaygroundState): string =>
  str(state, "gridPattern", "dots");

export const gridShimmerOf = (state: PlaygroundState): boolean =>
  on(state, "gridShimmer") && shown("gridShimmer", state);

/** The lattice the component is handed — an object, or `false`. */
export const gridOf = (state: PlaygroundState): boolean | Record<string, unknown> =>
  gridOnOf(state)
    ? { pattern: gridPatternOf(state), shimmer: gridShimmerOf(state) }
    : false;

const isGlass = (state: PlaygroundState): boolean =>
  str(state, "variant", "elevated") === "glass";

const hasNodes = (state: PlaygroundState): boolean => !emptyOf(state);

const TONE_OPTIONS: PlaygroundOption[] = [
  { label: "Auto (follows the graph)", value: "auto" },
  { label: "Untinted", value: "none" },
  ...trueColorOptions,
];

const AUTO_VARIANT_OPTIONS: PlaygroundOption[] = [
  { label: "Auto (follows the graph)", value: "auto" },
  ...surfaceVariantOptions,
];

/* ------------------------------------------------------------------- groups */

export const GROUPS: PlaygroundGroup[] = [
  { id: "surface", title: "Surface", defaultOpen: true },
  { id: "graph", title: "Graph", defaultOpen: true },
  { id: "legend", title: "Legend" },
  { id: "inspector", title: "Inspector" },
  { id: "states", title: "States" },
];

/* ------------------------------------------------------------------- fields */

export const FIELDS: PlaygroundField[] = [
  {
    id: "variant",
    label: "Surface",
    group: "surface",
    kind: "choice",
    prop: "variant",
    default: "elevated",
    options: surfaceVariantOptions,
    control: "select",
  },
  {
    id: "tone",
    label: "Tone",
    group: "surface",
    kind: "custom",
    prop: "tone",
    default: "none",
    // An untinted graph is what the component does with nothing; printing
    // `tone="none"` would describe a card the reader never tinted.
    emit: (value) => (value === "none" || value === "" ? null : `tone=${JSON.stringify(value)}`),
    render: ({ state, set }) =>
      createElement(SurfaceToneSwatches, {
        value: str(state, "tone", "none") as SurfaceTone,
        onSelect: (next: SurfaceTone) => set("tone", next),
      }),
  },
  {
    id: "corner",
    label: "Corner",
    group: "surface",
    kind: "choice",
    prop: "corner",
    default: "auto",
    options: panelCornerOptions,
    control: "select",
  },
  {
    id: "glassOpacity",
    label: "Glass opacity",
    group: "surface",
    kind: "choice",
    prop: "glassOpacity",
    default: "frosted",
    options: glassOpacityOptions,
    when: isGlass,
  },
  {
    id: "vibrancy",
    label: "Vibrancy",
    group: "surface",
    kind: "choice",
    prop: "vibrancy",
    default: "medium",
    options: glassVibrancyOptions,
    when: isGlass,
  },
  {
    id: "raisedSurface",
    label: "Raised surface",
    group: "surface",
    kind: "toggle",
    prop: "raisedSurface",
    default: false,
  },
  {
    id: "ariaLabel",
    label: "Name the graph yourself",
    group: "surface",
    kind: "text",
    prop: "ariaLabel",
    default: "",
    placeholder: "Service topology",
  },

  {
    id: "count",
    label: "Nodes",
    group: "graph",
    kind: "choice",
    prop: null,
    default: String(DEFAULT_COUNT),
    options: NODE_COUNTS.map((count) => ({
      label: `${count.toLocaleString("en-US")} nodes`,
      value: String(count),
    })),
    when: hasNodes,
  },
  {
    id: "height",
    label: "Canvas height, in CSS pixels",
    group: "graph",
    kind: "number",
    prop: "height",
    default: 480,
    min: 160,
    max: 1200,
    step: 20,
  },
  {
    id: "minHeight",
    label: "Canvas floor, in CSS pixels (0 for none)",
    group: "graph",
    kind: "number",
    prop: "minHeight",
    default: 0,
    min: 0,
    max: 1200,
    step: 20,
  },
  {
    id: "showLabels",
    label: "Draw the node labels",
    group: "graph",
    kind: "toggle",
    prop: "showLabels",
    default: false,
  },
  {
    id: "showControls",
    label: "The zoom pill and the search field",
    group: "graph",
    kind: "toggle",
    prop: "showControls",
    default: true,
  },
  {
    id: "hoverHighlight",
    label: "Ring the node under the pointer",
    group: "graph",
    kind: "toggle",
    prop: "hoverHighlight",
    default: true,
  },
  {
    id: "gridOn",
    label: "Lattice behind the canvas",
    group: "graph",
    kind: "toggle",
    prop: "grid",
    default: true,
    // The component's own default is a dot lattice with no sweep, so the line
    // owes the reader something only once it differs from that.
    emit: (value, state) => {
      if (value !== true) return "grid={false}";
      if (gridPatternOf(state) === "dots" && !gridShimmerOf(state)) return null;
      return `grid={{ pattern: ${JSON.stringify(gridPatternOf(state))}, shimmer: ${String(
        gridShimmerOf(state),
      )} }}`;
    },
  },
  {
    id: "gridPattern",
    label: "Lattice pattern",
    group: "graph",
    kind: "choice",
    prop: null,
    default: "dots",
    options: [
      { label: "Dots", value: "dots" },
      { label: "Lines", value: "grid" },
    ],
    when: gridOnOf,
  },
  {
    id: "gridTone",
    label: "Lattice colour",
    group: "graph",
    kind: "choice",
    prop: "gridTone",
    default: "auto",
    options: TONE_OPTIONS,
    control: "select",
    when: gridOnOf,
  },
  {
    id: "gridShimmer",
    label: "Sweep the lattice",
    group: "graph",
    kind: "toggle",
    prop: null,
    default: false,
    when: (state) => gridOnOf(state) && gridPatternOf(state) === "dots",
  },
  {
    id: "path",
    label: "Light up a path",
    group: "graph",
    kind: "toggle",
    prop: null,
    default: false,
    // A route needs a graph: with the nodes gone there is nothing to light, so
    // the knob retires. Every size the page offers has a real path through it,
    // which `networkGraphPreview.test.tsx` checks against the generator rather
    // than asserting a cutoff the data does not have.
    when: (state) => hasNodes(state),
  },
  {
    id: "fullWidth",
    label: "Fill the available width",
    group: "graph",
    kind: "toggle",
    prop: "fullWidth",
    default: true,
  },
  {
    id: "fullHeight",
    label: "Fill a parent's height",
    group: "graph",
    kind: "toggle",
    prop: "fullHeight",
    default: false,
  },

  {
    id: "legend",
    label: "Community legend",
    group: "legend",
    kind: "toggle",
    prop: "showCommunities",
    default: true,
  },
  {
    id: "legendPanel",
    label: "Put the legend in a card",
    group: "legend",
    kind: "toggle",
    prop: "legendPanel",
    default: false,
  },
  {
    id: "legendPosition",
    label: "Where the legend sits",
    group: "legend",
    kind: "choice",
    prop: "legendPosition",
    default: "auto",
    options: [
      { label: "Auto", value: "auto" },
      { label: "Right", value: "right" },
      { label: "Below", value: "bottom" },
    ],
  },
  {
    id: "legendVariant",
    label: "Legend surface",
    group: "legend",
    kind: "choice",
    prop: "legendVariant",
    default: "auto",
    options: AUTO_VARIANT_OPTIONS,
    control: "select",
  },
  {
    id: "legendTone",
    label: "Legend tone",
    group: "legend",
    kind: "choice",
    prop: "legendTone",
    default: "auto",
    options: TONE_OPTIONS,
    control: "select",
  },

  {
    id: "inspector",
    label: "Inspector dock",
    group: "inspector",
    kind: "toggle",
    prop: "inspector",
    default: false,
  },
  {
    id: "selected",
    label: "A node starts selected",
    group: "inspector",
    kind: "choice",
    prop: null,
    default: "none",
    options: [
      { label: "Nothing", value: "none" },
      { label: nodeLabel("node-0"), value: "node-0" },
      { label: nodeLabel("node-7"), value: "node-7" },
      { label: nodeLabel("node-31"), value: "node-31" },
    ],
    when: hasNodes,
  },
  {
    id: "inspectorTitle",
    label: "The dock's eyebrow",
    group: "inspector",
    kind: "text",
    prop: "inspectorTitle",
    default: "",
    placeholder: "Inspector",
    when: inspectorOnOf,
  },
  {
    id: "autoRevealSelected",
    label: "Pan the selection into view",
    group: "inspector",
    kind: "toggle",
    prop: "autoRevealSelected",
    default: true,
  },
  {
    id: "autoCenterSelected",
    label: "Centre it instead of barely revealing it",
    group: "inspector",
    kind: "toggle",
    prop: "autoCenterSelected",
    default: true,
    when: (state) => on(state, "autoRevealSelected"),
  },
  {
    id: "autoFitOnInspector",
    label: "Refit when the dock opens",
    group: "inspector",
    kind: "toggle",
    prop: "autoFitOnInspector",
    default: false,
    when: inspectorOnOf,
  },
  {
    id: "inspectorVariant",
    label: "Dock surface",
    group: "inspector",
    kind: "choice",
    prop: "inspectorVariant",
    default: "auto",
    options: AUTO_VARIANT_OPTIONS,
    control: "select",
    when: inspectorOnOf,
  },
  {
    id: "inspectorTone",
    label: "Dock tone",
    group: "inspector",
    kind: "choice",
    prop: "inspectorTone",
    default: "auto",
    options: TONE_OPTIONS,
    control: "select",
    when: inspectorOnOf,
  },
  {
    id: "inspectorResizable",
    label: "Resize inspector",
    group: "inspector",
    kind: "toggle",
    prop: "inspectorResizable",
    default: false,
    when: inspectorOnOf,
  },
  {
    id: "inspectorPadding",
    label: "Dock inset scale",
    group: "inspector",
    kind: "choice",
    prop: "inspectorPadding",
    default: "auto",
    options: [
      { value: "auto", label: "auto" },
      { value: "none", label: "none" },
      { value: "xs", label: "xs" },
      { value: "sm", label: "sm" },
      { value: "md", label: "md" },
      { value: "lg", label: "lg" },
      { value: "xl", label: "xl" },
    ],
    control: "select",
    when: inspectorOnOf,
  },
  {
    id: "inspectorWidth",
    label: "Dock column, in CSS pixels",
    group: "inspector",
    kind: "number",
    prop: "inspectorWidth",
    default: 280,
    min: 180,
    max: 900,
    step: 10,
    when: inspectorOnOf,
  },
  {
    id: "inspectorMinMainWidth",
    label: "Graph column's floor before the dock stacks",
    group: "inspector",
    kind: "number",
    prop: "inspectorMinMainWidth",
    default: 320,
    min: 160,
    max: 900,
    step: 20,
    when: inspectorOnOf,
  },
  {
    id: "inspectorButtonVariant",
    label: "Dock button surface",
    group: "inspector",
    kind: "choice",
    prop: "inspectorButtonVariant",
    default: "ghost",
    options: buttonVariantOptions,
    control: "select",
    when: inspectorOnOf,
  },
  {
    id: "inspectorButtonTone",
    label: "Dock button colour",
    group: "inspector",
    kind: "custom",
    prop: "inspectorButtonTone",
    default: "neutral",
    emit: (value) =>
      value === "neutral" || value === "" ? null : `inspectorButtonTone=${JSON.stringify(value)}`,
    when: inspectorOnOf,
    render: ({ state, set }) =>
      createElement(ColorSwatches, {
        selectable: true,
        size: "sm",
        value: str(state, "inspectorButtonTone", "neutral") as TrueColor,
        onSelect: (next: TrueColor) => set("inspectorButtonTone", next),
        defaultExpanded: true,
      }),
  },
  {
    id: "customBody",
    label: "The app supplies the dock body",
    group: "inspector",
    kind: "toggle",
    prop: null,
    default: false,
    when: inspectorOnOf,
  },

  {
    id: "disabled",
    label: "Disabled",
    group: "states",
    kind: "toggle",
    prop: "disabled",
    default: false,
  },
  {
    id: "loading",
    label: "Loading",
    group: "states",
    kind: "toggle",
    prop: "loading",
    default: false,
  },
  {
    id: "empty",
    label: "No nodes at all",
    group: "states",
    kind: "toggle",
    prop: null,
    default: false,
    when: (state) => !on(state, "loading"),
  },
  {
    id: "emptyMessage",
    label: "Say something else when nothing is visible",
    group: "states",
    kind: "text",
    prop: "emptyMessage",
    default: "",
    placeholder: "No visible nodes",
    when: (state) => on(state, "empty") && !on(state, "loading"),
  },
  {
    id: "report",
    label: "The app listens to the callbacks",
    group: "states",
    kind: "toggle",
    prop: null,
    default: false,
  },
];

for (const entry of FIELDS) byId.set(entry.id, entry);

/** Every field's own default, for a test that wants to mirror the playground. */
export function defaultsOf(): PlaygroundState {
  const base: PlaygroundState = {};
  for (const entry of FIELDS) base[entry.id] = entry.default ?? "";
  return base;
}

/* --------------------------------------------------------------------- data */

/** Generated networks, cached: 2,000 nodes should not be rebuilt per keystroke. */
const NETWORKS: Record<number, { nodes: NetworkGraphNode[]; edges: NetworkGraphEdge[] }> = {};
const PATHS: Record<number, string[]> = {};

/**
 * The demo's own generator, verbatim from `data.ts`: one edge to a parent per
 * node past the first, and a bridge from every third node past the twelfth.
 * Nothing is random, so the picture and the printed code agree.
 */
export function networkOf(count: number): {
  nodes: NetworkGraphNode[];
  edges: NetworkGraphEdge[];
} {
  const cached = NETWORKS[count];
  if (cached) return cached;
  const nodes: NetworkGraphNode[] = Array.from({ length: count }, (_, i) => ({
    id: `node-${i}`,
    label: `${communities[i % communities.length].label} ${Math.floor(i / communities.length) + 1}`,
    community: communities[i % communities.length].id,
    radius: i < communities.length ? 9 : i % 17 === 0 ? 6 : 3,
  }));
  const edges: NetworkGraphEdge[] = [];
  for (let i = 1; i < count; i++) {
    const parent = i < 6 ? 0 : (i % 6) + Math.floor(Math.floor(i / 6) / 3) * 6;
    edges.push({
      id: `edge-${i}`,
      source: `node-${i}`,
      target: `node-${Math.min(i - 1, parent)}`,
    });
    if (i > 12 && i % 3 === 0)
      edges.push({
        id: `bridge-${i}`,
        source: `node-${i}`,
        target: `node-${Math.floor(i * 0.61)}`,
      });
  }
  const built = { nodes, edges };
  NETWORKS[count] = built;
  return built;
}

/** The lit path for a node count, searched once per count. */
export function pathEdgesOf(count: number): string[] {
  const cached = PATHS[count];
  if (cached) return cached;
  const built = networkOf(count);
  const found = findNetworkPath(built.edges, PATH_FROM, pathTarget(count));
  PATHS[count] = found;
  return found;
}

/** The ids a reader can reach: every node exists, so any of these selects. */
export const reachable = (state: PlaygroundState, id: string): boolean => {
  const index = Number(id.replace(/^node-/, ""));
  return Number.isInteger(index) && index >= 0 && index < countOf(state);
};

/* --------------------------------------------------------------------- code */

const COMMUNITY_SOURCE = `[
${communities
  .map(
    (entry) =>
      `  { id: ${JSON.stringify(entry.id)}, label: ${JSON.stringify(entry.label)}, tone: ${JSON.stringify(
        entry.tone,
      )} }`,
  )
  .join(",\n")},
]`;

/** The generator, line for line as `data.ts` holds it. */
const GENERATOR_SOURCE = `function makeNetwork(count: number) {
  const nodes: NetworkGraphNode[] = Array.from({ length: count }, (_, i) => ({
    id: \`node-\${i}\`,
    label: \`\${communities[i % communities.length].label} \${Math.floor(i / communities.length) + 1}\`,
    community: communities[i % communities.length].id,
    radius: i < communities.length ? 9 : i % 17 === 0 ? 6 : 3,
  }));
  const edges: NetworkGraphEdge[] = [];
  for (let i = 1; i < count; i++) {
    const parent = i < 6 ? 0 : (i % 6) + Math.floor(Math.floor(i / 6) / 3) * 6;
    edges.push({
      id: \`edge-\${i}\`,
      source: \`node-\${i}\`,
      target: \`node-\${Math.min(i - 1, parent)}\`,
    });
    if (i > 12 && i % 3 === 0)
      edges.push({
        id: \`bridge-\${i}\`,
        source: \`node-\${i}\`,
        target: \`node-\${Math.floor(i * 0.61)}\`,
      });
  }
  return { nodes, edges };
}`;

const CUSTOM_BODY_SOURCE = `// Replaces the built-in Connected nodes list. The name, the chip and the ID and
// Connections rows stay, because they sit outside this slot.
const renderInspectorBody = (
  node: NetworkGraphNode,
  info: NetworkGraphSelectionInfo,
) => (
  <div className="space-y-2 text-sm">
    <p className="text-xs opacity-70">Custom body · {node.id}</p>
    <p>
      {info.connectionCount} connection{info.connectionCount === 1 ? "" : "s"}
      {info.community ? \` in \${info.community.label}\` : ""}
    </p>
    <div className="flex flex-wrap gap-1">
      {info.neighbors.map((neighbor) => (
        <span key={neighbor.id} className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs dark:bg-neutral-800">
          {neighbor.label ?? neighbor.id}
        </span>
      ))}
    </div>
  </div>
);`;

/**
 * The props the stage renders, from the same state the Code view reads. The
 * callbacks are the stage's own, so they stay out of here.
 */
export function networkGraphPropsOf(state: PlaygroundState): NetworkGraphProps {
  const count = countOf(state);
  const built = networkOf(count);
  const nodes = emptyOf(state) ? [] : built.nodes;
  const edges = emptyOf(state) ? [] : built.edges;
  const selected = selectedOf(state);
  const named = str(state, "ariaLabel", "");
  const titled = str(state, "inspectorTitle", "");
  const spare = str(state, "emptyMessage", "");
  const floor = numOf(state, "minHeight", 0);

  return {
    nodes,
    edges,
    communities,
    variant: str(state, "variant", "elevated") as NetworkGraphProps["variant"],
    tone: toneOf(state),
    corner: str(state, "corner", "auto") as NetworkGraphProps["corner"],
    glassOpacity: isGlass(state)
      ? (str(state, "glassOpacity", "frosted") as NetworkGraphProps["glassOpacity"])
      : undefined,
    vibrancy: isGlass(state)
      ? (str(state, "vibrancy", "medium") as NetworkGraphProps["vibrancy"])
      : undefined,
    raisedSurface: on(state, "raisedSurface"),
    ariaLabel: named === "" ? undefined : named,
    height: numOf(state, "height", 480),
    minHeight: floor > 0 ? floor : undefined,
    fullHeight: on(state, "fullHeight"),
    fullWidth: on(state, "fullWidth"),
    showCommunities: on(state, "legend"),
    legendPosition: str(state, "legendPosition", "auto") as NetworkGraphProps["legendPosition"],
    legendPanel: on(state, "legendPanel"),
    legendVariant: str(state, "legendVariant", "auto") as NetworkGraphProps["legendVariant"],
    legendTone: str(state, "legendTone", "auto") as NetworkGraphProps["legendTone"],
    inspector: inspectorOnOf(state),
    defaultSelectedNodeId: selected && reachable(state, selected) ? selected : null,
    inspectorTitle: inspectorOnOf(state) && titled !== "" ? titled : undefined,
    autoRevealSelected: on(state, "autoRevealSelected"),
    autoCenterSelected: on(state, "autoCenterSelected") && shown("autoCenterSelected", state),
    autoFitOnInspector: on(state, "autoFitOnInspector") && shown("autoFitOnInspector", state),
    inspectorVariant: str(
      state,
      "inspectorVariant",
      "auto",
    ) as NetworkGraphProps["inspectorVariant"],
    inspectorTone: str(state, "inspectorTone", "auto") as NetworkGraphProps["inspectorTone"],
    inspectorWidth: numOf(state, "inspectorWidth", 280),
    inspectorResizable: on(state, "inspectorResizable"),
    inspectorPadding: str(state, "inspectorPadding", "auto") as NetworkGraphProps["inspectorPadding"],
    inspectorMinMainWidth: numOf(state, "inspectorMinMainWidth", 320),
    inspectorButtonVariant: str(
      state,
      "inspectorButtonVariant",
      "ghost",
    ) as NetworkGraphProps["inspectorButtonVariant"],
    inspectorButtonTone: str(
      state,
      "inspectorButtonTone",
      "neutral",
    ) as NetworkGraphProps["inspectorButtonTone"],
    showLabels: on(state, "showLabels"),
    showControls: on(state, "showControls"),
    highlightedEdgeIds: pathOnOf(state) ? pathEdgesOf(count) : [],
    grid: gridOf(state) as NetworkGraphProps["grid"],
    gridTone: str(state, "gridTone", "auto") as NetworkGraphProps["gridTone"],
    hoverHighlight: on(state, "hoverHighlight"),
    disabled: on(state, "disabled"),
    loading: loadingOf(state),
    emptyMessage: emptyOf(state) && spare !== "" ? spare : undefined,
  };
}

const toneOf = (state: PlaygroundState): SurfaceTone =>
  str(state, "tone", "none") as SurfaceTone;

/** Remount the graph when the data or the starting selection changes. */
export function stageKeyOf(state: PlaygroundState): string {
  return [
    countOf(state),
    emptyOf(state) ? "empty" : "full",
    loadingOf(state) ? "loading" : "ready",
    selectedOf(state) ?? "none",
  ].join("|");
}

/**
 * The line under the controls. It answers the one question the picture cannot:
 * what the reader is looking at is the chrome, not the graph.
 */
export function networkGraphHintFor(state: PlaygroundState): string {
  if (loadingOf(state)) {
    return "While loading, the canvas is not mounted at all: the search field, the zoom pill and the legend rows are skeleton bars, and the only real sentence is one polite status line.";
  }
  if (emptyOf(state)) {
    return "With no nodes at all the empty state has nothing to offer — Select all appears only when nodes are waiting behind a hidden community.";
  }
  const parts: string[] = [];
  if (!on(state, "showControls")) {
    parts.push("the search field and the zoom pill are gone, so the keyboard is the only way in");
  }
  if (!on(state, "hoverHighlight")) {
    parts.push("the pointer no longer rings a node, and the canvas keeps its clicks");
  }
  if (inspectorOnOf(state)) {
    parts.push(
      selectedOf(state)
        ? "the dock is open, which is the only moment its buttons can be reached"
        : "the dock is closed and inert until something is selected",
    );
  }
  if (on(state, "showLabels")) {
    parts.push("labels are drawn on the canvas, where no reader can read them");
  }
  if (str(state, "ariaLabel", "") !== "") {
    parts.push(
      "the caller's words rename the group and the canvas, while the role it is given stays the catalog's",
    );
  }
  if (parts.length === 0) {
    return "Everything under the picture is what a reader gets: the group's label, one polite line, the legend, the pill and the dock.";
  }
  return `Right now, ${parts.join("; ")}.`;
}

export const NETWORK_GRAPH_CONFIG: PlaygroundConfig = {
  groups: GROUPS,
  fields: FIELDS,
};

export function networkGraphCode({
  state,
  h,
}: {
  state: PlaygroundState;
  h: EmitHelpers;
}): string {
  const count = countOf(state);
  // With no nodes at all the reader is looking at an empty graph, and the
  // snippet has to say so: the same generator, run for nothing.
  const printed = emptyOf(state) ? 0 : count;
  const wantsPath = pathOnOf(state) && !emptyOf(state);
  const wantsBody = customBodyOf(state);
  const listens = reportingOf(state);
  const selected = selectedOf(state);

  const attributes = [
    "nodes={NODES}",
    "edges={EDGES}",
    "communities={COMMUNITIES}",
    ...h.props({ fields: FIELDS }),
    ...(wantsPath ? ["highlightedEdgeIds={PATH}"] : []),
    ...(selected && reachable(state, selected)
      ? [`defaultSelectedNodeId=${JSON.stringify(selected)}`]
      : []),
    ...(wantsBody ? ["renderInspectorBody={renderInspectorBody}"] : []),
    ...(listens
      ? [
          "onNodeSelect={(node) => setSelected(node?.id ?? null)}",
          "onVisibleCommunitiesChange={setVisible}",
          "onViewportChange={setViewport}",
        ]
      : []),
  ];

  const declarations = [
    `const COMMUNITIES: NetworkGraphCommunity[] = ${COMMUNITY_SOURCE};`,
    "",
    "// The demo's own generator. One edge to a parent per node past the first, and a",
    "// bridge from every third node past the twelfth — nothing random, so the layout a",
    "// reader sees is the layout this file produces.",
    GENERATOR_SOURCE,
    "",
    `const { nodes: NODES, edges: EDGES } = makeNetwork(${printed});`,
  ];
  if (wantsPath) {
    declarations.push(
      "",
      "// The shortest hop-count path across the whole generated graph.",
      `const PATH = findNetworkPath(EDGES, ${JSON.stringify(PATH_FROM)}, ${JSON.stringify(
        pathTarget(count),
      )});`,
    );
  }
  if (wantsBody) {
    declarations.push("", CUSTOM_BODY_SOURCE);
  }

  const hooks = listens
    ? [
        "const [selected, setSelected] = useState<string | null>(null);",
        "const [visible, setVisible] = useState<string[]>([]);",
        "const [viewport, setViewport] = useState<NetworkGraphViewport>({ x: 0, y: 0, zoom: 1 });",
      ]
    : [];

  const body = [
    "return (",
    h.indent(h.element("NetworkGraph", attributes, 1), 2),
    ");",
  ];

  const imports = ["NetworkGraph"];
  if (wantsPath) imports.push("findNetworkPath");
  const types = ["NetworkGraphCommunity", "NetworkGraphEdge", "NetworkGraphNode"];
  if (wantsBody) types.push("NetworkGraphSelectionInfo");
  if (listens) types.push("NetworkGraphViewport");

  return [
    `import { ${[...new Set(imports)].sort().join(", ")} } from "@cjlapao/ui-kit";`,
    `import type { ${[...new Set(types)].sort().join(", ")} } from "@cjlapao/ui-kit";`,
    ...(listens ? ['import { useState } from "react";'] : []),
    "",
    printed === 0
      ? "// No nodes: the empty state is the component's own, with nothing to offer back."
      : `// ${printed.toLocaleString("en-US")} nodes across ${communities.length} communities.`,
    ...declarations,
    "",
    "export default function ServiceGraph() {",
    ...(hooks.length > 0 ? [h.indent(hooks.join("\n"), 2), ""] : []),
    h.indent(body.join("\n"), 2),
    "}",
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}
