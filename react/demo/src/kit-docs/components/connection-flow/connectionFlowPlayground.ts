/**
 * The Connection Flow playground, as data: the groups, the fields, the fixture
 * and the printer. One entry per option, so a control, the value it edits and
 * the line of code it produces cannot drift apart.
 *
 * Every `default` here is the component's own, read off the destructuring in
 * `ConnectionFlow.tsx`. Two deliberately do not match it, and say so with
 * `docDefault`: `autoState` is left on because a CI run is the honest thing to
 * show a reader, and `height` is 520 because eight cards at 320px is a scroll.
 *
 * The graph itself is never a knob: it is the release run in
 * `examples/sampleFlow.ts`, and the two levers that reshape it — `fan`/`chain`
 * and the smoke test's outcome — live in the graph's own group because they
 * belong to a card, not to the component.
 */
import type {
  MultiToggleOption,
  ConnectionFlowChildLayout,
  ConnectionFlowConnection,
  ConnectionFlowEdgeStyle,
  ConnectionFlowFollowMode,
  ConnectionFlowItemProgress,
  ConnectionFlowLoader,
  ConnectionFlowNode,
  ConnectionFlowProgressType,
  ConnectionFlowRingSize,
  ConnectionState,
  ControlSize,
  PlainSurfaceVariant,
  SurfaceCorner,
  SurfaceTone,
} from "@cjlapao/ui-kit";
import {
  connectionFlowEdgeStyleOptions,
  connectionFlowItemCapOptions,
  connectionFlowItemProgressOptions,
  connectionFlowLoaderOptions,
  connectionFlowProgressOptions,
  connectionFlowRingSizeOptions,
  connectionFlowVariantOptions,
  connectionStateOptions,
  controlSizeOptions,
  panelCornerOptions,
  trueColorOptions,
} from "../../shared/options";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundField,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground";
import { APP_COPY, SNIPPET_CARD_IDS, stageNodesOf } from "./connectionFlowFixture";

/* ------------------------------------------------------------------ helpers */

const str = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : fallback;
};

const text = (state: PlaygroundState, id: string, fallback: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : fallback;

const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

const on = (state: PlaygroundState, id: string): boolean =>
  state[id] === undefined ? false : Boolean(state[id]);

/** A shared option list, narrowed to what a `choice` field accepts. */
const opts = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list
    .filter((option) => typeof option.label === "string" && typeof option.value === "string")
    .map((option) => ({ label: option.label as string, value: option.value as string }));

/* --------------------------------------------------------------- predicates */

const headerOf = (state: PlaygroundState): boolean => on(state, "showHeader");
const loadingOf = (state: PlaygroundState): boolean => on(state, "loading");
const emptyOf = (state: PlaygroundState): boolean => on(state, "emptyGraph");
const chainedOf = (state: PlaygroundState): boolean =>
  str(state, "childLayout", "fan") === "chain";
const failedOf = (state: PlaygroundState): boolean => on(state, "chainFailed");
const autoStateOf = (state: PlaygroundState): boolean => on(state, "autoState");
const animatedOf = (state: PlaygroundState): boolean => on(state, "animated");
const barOf = (state: PlaygroundState): boolean =>
  headerOf(state) && str(state, "progressType", "bar") !== "none";
const explicitOf = (state: PlaygroundState): boolean =>
  str(state, "topology", "inferred") === "explicit";
const ownedCameraOf = (state: PlaygroundState): boolean => on(state, "ownedCamera");
const editOf = (state: PlaygroundState): boolean => on(state, "editMode");

/* ------------------------------------------------------------------- groups */

export const GROUPS = [
  { id: "surface", title: "The surface", defaultOpen: true },
  { id: "edges", title: "Edges and motion" },
  { id: "header", title: "The header" },
  { id: "camera", title: "The camera" },
  { id: "graph", title: "The graph" },
];

/* ------------------------------------------------------------------- fields */

const SURFACE_FIELDS: PlaygroundField[] = [
  {
    id: "variant",
    kind: "choice",
    label: "Surface",
    group: "surface",
    default: "outlined",
    options: opts(connectionFlowVariantOptions),
    control: "select",
  },
  {
    id: "tone",
    kind: "choice",
    label: "Tone",
    group: "surface",
    default: "none",
    control: "select",
    options: [
      { label: "None", value: "none" },
      { label: "Neutral", value: "neutral" },
      ...opts(trueColorOptions).slice(0, 8),
    ],
  },
  { id: "size", kind: "choice", label: "Size", group: "surface", default: "md", options: controlSizeOptions },
  { id: "corner", kind: "choice", label: "Corner", group: "surface", default: "rounded-md", options: opts(panelCornerOptions), control: "select" },
  { id: "raisedSurface", kind: "toggle", label: "Raised surface", group: "surface", default: false },
];

const EDGE_FIELDS: PlaygroundField[] = [
  { id: "edgeStyle", kind: "choice", label: "Corners", group: "edges", default: "orthogonal", options: connectionFlowEdgeStyleOptions },
  { id: "ringSize", kind: "choice", label: "Connector ring", group: "edges", default: "md", options: opts(connectionFlowRingSizeOptions), control: "select" },
  {
    id: "autoState",
    kind: "toggle",
    label: "Read life from the cards",
    group: "edges",
    default: true,
    docDefault: false,
  },
  {
    id: "flowState",
    kind: "choice",
    label: "Fallback state",
    group: "edges",
    default: "flowing",
    options: opts(connectionStateOptions),
    when: (state) => !autoStateOf(state),
  },
  { id: "animated", kind: "toggle", label: "Travelling dots", group: "edges", default: true },
  {
    id: "dotSpeed",
    kind: "number",
    label: "Dot speed (px/s)",
    group: "edges",
    default: 120,
    min: 20,
    max: 400,
    step: 10,
    when: animatedOf,
  },
  {
    id: "dotInterval",
    kind: "number",
    label: "Dot spacing (ms)",
    group: "edges",
    default: 700,
    min: 100,
    max: 3000,
    step: 50,
    when: animatedOf,
  },
  { id: "highlightPath", kind: "toggle", label: "Highlight the route", group: "edges", default: true },
  { id: "itemProgress", kind: "choice", label: "Row progress", group: "edges", default: "bar", options: connectionFlowItemProgressOptions },
  {
    id: "maxVisibleItems",
    kind: "choice",
    label: "Rows before “show more”",
    group: "edges",
    default: "2",
    valueType: "number",
    options: opts(connectionFlowItemCapOptions),
  },
];

const HEADER_FIELDS: PlaygroundField[] = [
  { id: "showHeader", kind: "toggle", label: "Header", group: "header", default: true },
  {
    id: "progressType",
    kind: "choice",
    label: "Completion",
    group: "header",
    default: "bar",
    options: opts(connectionFlowProgressOptions),
    when: headerOf,
  },
  {
    id: "completion",
    kind: "choice",
    label: "Completion figure",
    group: "header",
    default: "derived",
    prop: null,
    control: "select",
    options: [
      { label: "Derived from the cards", value: "derived" },
      { label: "Nothing reported yet", value: "0" },
      { label: "A third in", value: "0.35" },
      { label: "Most of the way", value: "0.62" },
      { label: "Finished", value: "1" },
    ],
    when: barOf,
    emit: (value) =>
      value === "derived" || value === ""
        ? null
        : `progress={${Number(value)}}`,
  },
  {
    id: "tagOn",
    kind: "toggle",
    label: "Status pill",
    group: "header",
    default: true,
    prop: null,
    when: headerOf,
  },
];

const CAMERA_FIELDS: PlaygroundField[] = [
  { id: "interactive", kind: "toggle", label: "Drag and wheel", group: "camera", default: true },
  { id: "showControls", kind: "toggle", label: "Canvas buttons", group: "camera", default: true },
  { id: "fitOnLoad", kind: "toggle", label: "Fit on load", group: "camera", default: false },
  {
    id: "ownedCamera",
    kind: "toggle",
    label: "The app owns the camera",
    group: "camera",
    default: false,
    prop: null,
  },
  {
    id: "followMode",
    kind: "choice",
    label: "Camera",
    group: "camera",
    default: "off",
    docDefault: "off",
    alwaysEmit: true,
    options: [
      { label: "Idle", value: "off" },
      { label: "Following", value: "following" },
      { label: "Paused", value: "paused" },
    ],
    when: ownedCameraOf,
  },
  { id: "minZoom", kind: "number", label: "Zoom floor", group: "camera", default: 0.25, min: 0.1, max: 1, step: 0.05 },
  { id: "maxZoom", kind: "number", label: "Zoom ceiling", group: "camera", default: 2, min: 1.2, max: 4, step: 0.1 },
  { id: "height", kind: "number", label: "Frame height (px)", group: "camera", default: 520, docDefault: 320, min: 200, max: 900, step: 20 },
];

const GRAPH_FIELDS: PlaygroundField[] = [
  {
    id: "childLayout",
    kind: "choice",
    label: "The container’s children",
    group: "graph",
    default: "fan",
    prop: null,
    options: [
      { label: "Fanned", value: "fan" },
      { label: "Walked as a grid", value: "chain" },
    ],
  },
  {
    id: "chainFailed",
    kind: "toggle",
    label: "The smoke test fails",
    group: "graph",
    default: true,
    prop: null,
    when: chainedOf,
  },
  {
    id: "failureTone",
    kind: "choice",
    label: "Its way back",
    group: "graph",
    default: "default",
    prop: null,
    control: "select",
    options: [
      { label: "The status colour", value: "default" },
      ...opts(trueColorOptions).slice(0, 6),
    ],
    when: (state) => chainedOf(state) && failedOf(state),
  },
  {
    id: "topology",
    kind: "choice",
    label: "Topology",
    group: "graph",
    default: "inferred",
    prop: null,
    options: [
      { label: "Read off the cards", value: "inferred" },
      { label: "Stated by hand", value: "explicit" },
    ],
  },
  { id: "loading", kind: "toggle", label: "Loading", group: "graph", default: false },
  {
    id: "loaderType",
    kind: "choice",
    label: "Loader",
    group: "graph",
    default: "skeleton",
    options: opts(connectionFlowLoaderOptions),
    when: loadingOf,
  },
  {
    id: "emptyGraph",
    kind: "toggle",
    label: "No cards at all",
    group: "graph",
    default: false,
    prop: null,
  },
  {
    id: "emptyMessage",
    kind: "text",
    label: "Empty title",
    group: "graph",
    default: "",
    placeholder: "Nothing to show",
    when: emptyOf,
    emit: (value) =>
      typeof value === "string" && value.trim().length > 0
        ? `emptyMessage=${JSON.stringify(value)}`
        : null,
  },
  { id: "editMode", kind: "toggle", label: "Edit mode", group: "graph", default: false },
];

export const FIELDS: PlaygroundField[] = [
  ...SURFACE_FIELDS,
  ...EDGE_FIELDS,
  ...HEADER_FIELDS,
  ...CAMERA_FIELDS,
  ...GRAPH_FIELDS,
];

/* -------------------------------------------------------------- the fixture */

/**
 * The same run, declared instead of inferred. Four of the graph’s own hops, so
 * the comparison is legible: a captioned gate, a coloured pair leaving one
 * card, and a line that has not been walked yet.
 */
export const CONNECTIONS: ConnectionFlowConnection[] = [
  { id: "c-release-mac", fromId: "release", toId: "matrix-mac", fromSide: "right", toSide: "left" },
  { id: "c-release-win", fromId: "release", toId: "matrix-win", fromSide: "right", toSide: "left" },
  { id: "c-release-docker", fromId: "release", toId: "docker", fromSide: "right", toSide: "left" },
  { id: "c-docker-staging", fromId: "docker", toId: "staging", label: "on: main", tone: "blue" },
  {
    id: "c-staging-announce",
    fromId: "staging",
    toId: "announce",
    type: "condition",
    description: "Only once the canary has held for ten minutes.",
    state: "disabled",
  },
];

export const DATA: PlaygroundDataSource[] = [
  {
    id: "connections",
    constName: "CONNECTIONS",
    prop: "connections",
    label: "The same run, declared",
    note: "once you hand it over, nothing is inferred",
    value: () => CONNECTIONS,
    emit: "source",
    source: (_state, h) => h.lit(CONNECTIONS),
    when: explicitOf,
  },
];

export const FLOW_CONFIG: PlaygroundConfig = {
  groups: GROUPS,
  fields: FIELDS,
  data: DATA,
};

/* ------------------------------------------------- the props the stage mounts */

export interface FlowStageExtras {
  /** Hears a card being activated, so the stage can say which one. */
  onActivate?: (id: string) => void;
  /** Hears the camera being asked to change mode. */
  onFollowModeChange?: (mode: ConnectionFlowFollowMode) => void;
  /** Hears the kit asking the application for an edit, with what it asked for. */
  onEditRequest?: (request: string) => void;
}

/**
 * The props the stage mounts, resolved from the same state the Code view
 * prints. The graph comes from the fixture, never re-derived here, so the
 * snippet’s `NODES` and the canvas cannot disagree about the story.
 */
export function flowPropsOf(
  state: PlaygroundState,
  extras: FlowStageExtras = {},
): Record<string, unknown> {
  const childLayout = str(state, "childLayout", "fan") as ConnectionFlowChildLayout;
  const failureTone = str(state, "failureTone", "default");
  const progressType = str(state, "progressType", "bar") as ConnectionFlowProgressType;
  const completion = str(state, "completion", "derived");
  const followMode = str(state, "followMode", "off") as ConnectionFlowFollowMode;
  const emptyMessage = text(state, "emptyMessage", "").trim();
  const editing = editOf(state);

  return {
    nodes: stageNodesOf(childLayout, failedOf(state), failureTone, emptyOf(state)),
    connections: explicitOf(state) ? CONNECTIONS : undefined,
    variant: str(state, "variant", "outlined") as PlainSurfaceVariant,
    tone: str(state, "tone", "none") as SurfaceTone,
    size: str(state, "size", "md") as ControlSize,
    corner: str(state, "corner", "rounded-md") as SurfaceCorner,
    raisedSurface: on(state, "raisedSurface"),
    edgeStyle: str(state, "edgeStyle", "orthogonal") as ConnectionFlowEdgeStyle,
    ringSize: str(state, "ringSize", "md") as ConnectionFlowRingSize,
    autoState: autoStateOf(state),
    flowState: autoStateOf(state) ? undefined : (str(state, "flowState", "flowing") as ConnectionState),
    animated: animatedOf(state),
    dotSpeed: num(state, "dotSpeed", 120),
    dotInterval: num(state, "dotInterval", 700),
    highlightPath: on(state, "highlightPath"),
    itemProgress: str(state, "itemProgress", "bar") as ConnectionFlowItemProgress,
    maxVisibleItems: Number(str(state, "maxVisibleItems", "2")),
    showHeader: headerOf(state),
    progressType,
    progress: completion === "derived" ? undefined : Number(completion),
    eyebrow: headerOf(state) ? APP_COPY.eyebrow : undefined,
    title: headerOf(state) ? APP_COPY.title : undefined,
    subtitle: headerOf(state) ? APP_COPY.subtitle : undefined,
    icon: headerOf(state) ? APP_COPY.icon : undefined,
    tag: headerOf(state) && on(state, "tagOn") ? APP_COPY.tag : undefined,
    tagTone: headerOf(state) && on(state, "tagOn") ? APP_COPY.tagTone : undefined,
    loading: loadingOf(state),
    loaderType: str(state, "loaderType", "skeleton") as ConnectionFlowLoader,
    emptyMessage: emptyMessage.length > 0 ? emptyMessage : undefined,
    interactive: on(state, "interactive"),
    showControls: on(state, "showControls"),
    fitOnLoad: on(state, "fitOnLoad"),
    followMode: ownedCameraOf(state) ? followMode : undefined,
    onFollowModeChange: ownedCameraOf(state)
      ? (mode: ConnectionFlowFollowMode) => extras.onFollowModeChange?.(mode)
      : undefined,
    minZoom: num(state, "minZoom", 0.25),
    maxZoom: num(state, "maxZoom", 2),
    height: num(state, "height", 520),
    editMode: editing,
    onNodeClick: (node: ConnectionFlowNode) => extras.onActivate?.(String(node.id)),
    onNodeCreate: editing
      ? (ghostId: string) => extras.onEditRequest?.(`a draft, ${ghostId}, to be configured`)
      : undefined,
    onConnect: editing
      ? (request: { fromId: string; toId: string }) =>
          extras.onEditRequest?.(`a line from ${request.fromId} to ${request.toId}`)
      : undefined,
    onConnectionEdit: editing
      ? (connection: ConnectionFlowConnection) =>
          extras.onEditRequest?.(`an editor for ${connection.id}`)
      : undefined,
    onConnectionRemove: editing
      ? (connection: ConnectionFlowConnection) =>
          extras.onEditRequest?.(`the removal of ${connection.id}`)
      : undefined,
  };
}

/* ---------------------------------------------------------------- the hint */

/** The paragraph under the controls, saying what the current knobs imply. */
export function hintFor(state: PlaygroundState): string {
  if (emptyOf(state)) {
    return "No cards at all: what is left is the empty state, whose title the application may name and whose subtitle is the kit’s.";
  }
  if (loadingOf(state)) {
    return "While the loader is on, the canvas is not merely hidden — its cards, its lines and its buttons are not rendered, so nothing on it can be reached. The header stays.";
  }
  if (editOf(state)) {
    return "Edit mode asks, it never changes. Every draft, link and removal is a callback the application answers in its own state; the arrays the flow was handed are the same arrays it holds.";
  }
  if (ownedCameraOf(state)) {
    return "The camera is the application’s now: a manual pan only pauses if the paused mode it reports is accepted, and a mode that is never accepted leaves the view where it was.";
  }
  if (!autoStateOf(state)) {
    return "With nothing derived, every edge is told the same fallback state — which is how a flow that has not started yet is drawn as one long dashed line.";
  }
  if (chainedOf(state)) {
    return "The container is a pure container: the flow enters its grid, walks each row left to right and hands off onward from the last card, so the parent itself carries no edge.";
  }
  if (explicitOf(state)) {
    return "With the connections handed over, nothing is inferred — a card’s kind, children, rows and outcomes stop meaning anything to the router.";
  }
  return "The topology here is read off the cards — kinds, children, rows and outcomes — while their colour comes from each status, which is also what decides which edges are alive.";
}

/* --------------------------------------------------------------- the printer */

const SHOWN_IDS = new Set<string>(SNIPPET_CARD_IDS);

export function connectionFlowCode({ state, h }: PlaygroundCodeContext): string {
  const childLayout = str(state, "childLayout", "fan") as ConnectionFlowChildLayout;
  const failureTone = str(state, "failureTone", "default");
  const empty = emptyOf(state);
  const owned = ownedCameraOf(state);
  const editing = editOf(state);
  const header = headerOf(state);

  const shown = stageNodesOf(childLayout, failedOf(state), failureTone, empty).filter(
    (node) => SHOWN_IDS.has(node.id),
  );

  const imports = ["ConnectionFlow", "type ConnectionFlowNode"];
  if (explicitOf(state)) imports.push("type ConnectionFlowConnection");
  if (owned) imports.push("type ConnectionFlowFollowMode");

  const attributes: string[] = ["nodes={NODES}"];
  attributes.push(...h.props());
  if (header) {
    attributes.push(
      `eyebrow=${JSON.stringify(APP_COPY.eyebrow)}`,
      `title=${JSON.stringify(APP_COPY.title)}`,
      `subtitle=${JSON.stringify(APP_COPY.subtitle)}`,
      `icon=${JSON.stringify(APP_COPY.icon)}`,
    );
    if (on(state, "tagOn")) {
      attributes.push(`tag=${JSON.stringify(APP_COPY.tag)}`, `tagTone=${JSON.stringify(APP_COPY.tagTone)}`);
    }
  }
  if (owned) attributes.push("followMode={follow}", "onFollowModeChange={setFollow}");
  if (editing) {
    attributes.push(
      "onNodeCreate={(ghostId, placement) => openConfigurator(ghostId, placement)}",
      "onConnect={handleRequest}",
      "onConnectionEdit={openEditor}",
      "onConnectionRemove={handleRequest}",
    );
  }
  attributes.push("onNodeClick={setSelected}");

  const nodeComment = empty
    ? "the run has not been reported yet — the empty state is all there is to show"
    : shown.length < 4
      ? "four of the run’s cards; the rest are built the same way"
      : "four of the run’s eight cards; the rest are built the same way";
  const decls: string[] = [
    `// ${nodeComment}\nconst NODES: ConnectionFlowNode[] = ${h.lit(shown)};`,
  ];
  if (explicitOf(state)) {
    decls.push(
      "// The same hops, stated. With this array present the kit infers nothing.\n" +
        `const CONNECTIONS: ConnectionFlowConnection[] = ${h.lit(CONNECTIONS)};`,
    );
  }
  if (chainedOf(state)) {
    decls.push(
      "// Build Docker Images carries its own grid: rows of cards the flow walks in order.\n" +
        `const ROWS = ${h.lit(
          (stageNodesOf("chain", failedOf(state), failureTone, false).find((node) => node.id === "docker") as
            | { rows?: unknown }
            | undefined)?.rows ?? [],
        )};`,
    );
  }

  const hooks: string[] = [
    "const [selected, setSelected] = useState<ConnectionFlowNode | null>(null);",
  ];
  if (owned) hooks.push('const [follow, setFollow] = useState<ConnectionFlowFollowMode>("off");');

  const body: string[] = [
    "return (",
    '  <div className="flex flex-col gap-2">',
    '    {/* Drag pans, Ctrl + wheel zooms; the buttons at the bottom right are the app’s, not the kit’s. */}',
    `    <ConnectionFlow\n${h.indent(attributes.join("\n"), 6)}\n    />`,
    `    <p className="text-xs">{selected ? \`Selected: \${selected.id}\` : ${JSON.stringify(APP_COPY.unselected)}}</p>`,
    "  </div>",
    ");",
  ];
  const withHooks = [...body];
  withHooks[0] = `${hooks.join("\n")}\n\n${body[0]}`;

  return h.snippet({ imports, decls, body: withHooks.join("\n") });
}
