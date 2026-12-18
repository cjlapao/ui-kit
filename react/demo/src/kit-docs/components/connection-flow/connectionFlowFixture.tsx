/**
 * Everything the Connection Flow page tells a reader that is not an example.
 *
 * Each fact here was read out of the files that own it — `ConnectionFlow.tsx`,
 * `ConnectionFlowSvg.tsx`, `ConnectionFlowEditor.tsx`, `ConnectionFlowHeader.tsx`,
 * `ConnectionFlowSkeleton.tsx` and the pure model in `common/connectionFlow` —
 * and the stage's report is read from the rendered document rather than
 * predicted from the knobs, so what the reader sees is what the component did.
 */
import type { ReactNode } from "react";
import type { KeyboardBinding, PropDoc } from "../../shared/A11ySections";
import { CI_FLOW, DOCKER_ROWS } from "./examples/sampleFlow";
import type { ConnectionFlowNode, TrueColor } from "@cjlapao/ui-kit";

/* --------------------------------------------------------------- the stage */

export const ROOT_ATTR = "data-cf-root";
export const STAGE_ATTR = "data-cf-stage";
export const FLOW_ATTR = "data-cf-flow";
export const CAPTION_ATTR = "data-cf-caption";
export const REPORT_ATTR = "data-cf-report";
export const FACT_ATTR = "data-cf-fact";
export const STAGE_CLASS = "kit-docs-connection-flow-stage";

/** Stable hooks the preview test reaches for — kit attributes, never classes. */
export const SELECTORS = {
  /** One card on the canvas: a div the painter gives `role="button"`. */
  card: "[data-flow-node]",
  /** The invisible hit target drawn over an explicit connection. */
  edge: "[data-flow-connection-hit]",
  skeleton: '[data-slot="connection-flow-skeleton"]',
  skeletonCard: "[data-skeleton-card]",
  panel: "[data-variant]",
  wash: "[data-nested-panel-wash]",
  status: '[role="status"]',
  progressbar: '[role="progressbar"]',
  zoomReadout: 'span[title="Zoom level"]',
  button: "button",
  heading: "h3",
} as const;

export const STAGE_CAPTION = "The canary release, on the surface you picked";

export const STAGE_HINT =
  "The report under the canvas is read out of the rendered document, not from the " +
  "knobs: how many cards were drawn, how many a Tab can reach, whether a Panel is " +
  "holding the flow, what the camera is doing, and what the live region has said. " +
  "The camera follows active work only while something is active, and a manual " +
  "pan, a scrollbar drag or a zoom pauses it — resume from the canvas's own " +
  "buttons. Fitting on load is asked for, not performed, so the row tells you what " +
  "the component settled on.";

/** The application's own words — the flow draws them, it does not own them. */
export const APP_COPY = {
  eyebrow: "release_canary.yml",
  title: "Release Canary version",
  subtitle: "on: workflow_dispatch",
  icon: "Rocket",
  tag: "LIVE",
  tagTone: "emerald" as TrueColor,
  /** The line under the canvas: the app's own selection readout. */
  selected: (id: string) => `Selected: ${id}`,
  unselected: "Click a node to select it.",
  /** What the story's chained container is called when the grid is walked. */
  chainedTitle: "Build Docker Images",
} as const;

/**
 * The English the component prints itself. Every one of these is a literal in
 * the source, so a page in another language still reads them in English.
 */
export const FLOW_COPY = {
  emptyTitle: "Nothing to show",
  emptySubtitle: "No steps have been reported for this flow.",
  loading: "Loading flow",
  showMore: (count: number) => `Show ${count} more`,
  showLess: "Show less",
  fit: "Fit to view",
  zoomOut: "Zoom out",
  zoomIn: "Zoom in",
  reset: "Reset zoom to 100%",
  zoomLevel: "Zoom level",
  followOff: "Follow active",
  followPaused: "Resume following",
  followOn: "Pause following",
} as const;

/**
 * What the flow does ask the dictionary for — the edit-side labels and the
 * connection's own name. `ConnectionFlowEditor.tsx` and `ConnectionFlowSvg.tsx`
 * are the only two files in the folder that reach for `useKitT()`.
 */
export const TRANSLATED_KEYS = [
  { key: "kit.connectionFlowEdit.add", usedFor: "each side action’s accessible name" },
  { key: "kit.connectionFlowEdit.top", usedFor: "the {side} of that name" },
  { key: "kit.connectionFlowEdit.right", usedFor: "the {side} of that name" },
  { key: "kit.connectionFlowEdit.bottom", usedFor: "the {side} of that name" },
  { key: "kit.connectionFlowEdit.left", usedFor: "the {side} of that name" },
  { key: "kit.connectionFlowEdit.created", usedFor: "the live announcement after a draft" },
  { key: "kit.connectionFlowEdit.canceled", usedFor: "the live announcement after Escape" },
  { key: "kit.connectionFlowEdit.connected", usedFor: "the live announcement after a link" },
  { key: "kit.connectionFlowConnection.label", usedFor: "a connection line’s accessible name" },
] as const;

/**
 * Words the flow prints as English that the kit already translates for
 * someone else. Each pair was checked against all five built-in catalogs.
 */
export const TRANSLATED_ELSEWHERE = [
  { text: "Zoom in", owner: "kit.traceGraph.zoomIn" },
  { text: "Zoom out", owner: "kit.traceGraph.zoomOut" },
  { text: "Fit", owner: "kit.networkGraph.fit" },
  { text: "Reset", owner: "kit.networkGraph.reset" },
  { text: "Pause following", owner: "kit.traceGraph.pause" },
  { text: "Resume following", owner: "kit.traceGraph.resume" },
  { text: "Show {count} more", owner: "kit.diagramFlow.more" },
  { text: "Show less", owner: "kit.diagramFlow.less" },
  { text: "Loading", owner: "kit.progressspinner.loading" },
] as const;

/** Words no built-in catalog has at all, in any of the five languages. */
export const NEVER_TRANSLATED = [
  FLOW_COPY.emptyTitle,
  FLOW_COPY.emptySubtitle,
  FLOW_COPY.loading,
  FLOW_COPY.fit,
  FLOW_COPY.reset,
  FLOW_COPY.followOff,
] as const;

/** The key the header’s spinner answers to — and the one the loader ignores. */
export const SPINNER_CATALOG_KEY = "kit.progressspinner.loading";

/* ------------------------------------------------------- the printed story */

/** The four cards the Code view prints: enough for a real graph, all of them real. */
export const SNIPPET_CARD_IDS = ["release", "matrix-mac", "matrix-win", "docker"] as const;

export const CARDS_ON_STAGE = CI_FLOW.length;

/** The graph the stage paints, re-cast when the reader asks for the walked grid. */
export function stageNodesOf(
  childLayout: string,
  chainFailed: boolean,
  failureTone: string,
  empty: boolean,
): ConnectionFlowNode[] {
  if (empty) return [];
  if (childLayout !== "chain") return CI_FLOW;
  return CI_FLOW.map((node) =>
    node.id === "docker"
      ? {
          id: "docker",
          title: APP_COPY.chainedTitle,
          subtitle: "13m 13s",
          icon: "Docker",
          status: chainFailed ? "failed" : "running",
          childLayout: "chain",
          rows: DOCKER_ROWS(
            chainFailed,
            failureTone === "default" ? undefined : (failureTone as TrueColor),
          ),
        }
      : node,
  ) as ConnectionFlowNode[];
}

/** The prefix the Code view prints, as the literal it prints. */
export function snippetNodesOf(
  childLayout: string,
  chainFailed: boolean,
  failureTone: string,
): ConnectionFlowNode[] {
  const stage = stageNodesOf(childLayout, chainFailed, failureTone, false);
  const ids = new Set<string>(SNIPPET_CARD_IDS);
  return stage.filter((node) => ids.has(node.id));
}

/* --------------------------------------------------------------- the facts */

export interface FlowFacts {
  /** Cards painted, and how many of them a Tab can reach. */
  cards: number;
  focusable: number;
  /** Whether a `Panel` is holding the flow, and whether it took a depth step. */
  panel: boolean;
  wash: boolean;
  /** The header’s title, or "" when no header was drawn. */
  header: string;
  /** The header bar, and the header spinner — read, not assumed. */
  bar: string;
  headerSpinner: boolean;
  /** What the camera settled on. */
  follow: string;
  /** The zoom readout the canvas shows, e.g. "100%". */
  zoom: string;
  /** What the edit-mode live region is holding. */
  live: string;
  /** Focusable connection lines — edit mode and explicit connections only. */
  edges: number;
  /** Buttons inside the canvas: the camera cluster and any “show more” row. */
  buttons: number;
  /** The loader, whichever of the three is showing. */
  skeletonCards: number;
  loaderName: string;
  /** The empty state’s title, or "". */
  empty: string;
  /** The last card whose click reached the application. */
  pressed: string;
}

export const EMPTY_FACTS: FlowFacts = {
  cards: 0,
  focusable: 0,
  panel: false,
  wash: false,
  header: "",
  bar: "",
  headerSpinner: false,
  follow: "off",
  zoom: "",
  loaderName: "",
  live: "",
  edges: 0,
  buttons: 0,
  skeletonCards: 0,
  empty: "",
  pressed: "",
};

const textOf = (el: Element | null | undefined): string =>
  el?.textContent?.trim() ?? "";

/**
 * Read the document the flow painted. Nothing here is derived from the knobs:
 * the reader is shown what the component actually built.
 */
export function flowFactsOf(root: Element | null): FlowFacts {
  if (!root) return EMPTY_FACTS;
  const flow = root.querySelector(`[${FLOW_ATTR}]`) ?? root;
  const cards = Array.from(flow.querySelectorAll(SELECTORS.card));
  const outer = flow.firstElementChild;
  const heading = flow.querySelector(SELECTORS.heading);
  // A card's own rows carry bars too, so the header's figure is the one bar in
  // the tree that is not inside a card — and with no header there is none.
  const bar = textOf(heading)
    ? Array.from(flow.querySelectorAll(SELECTORS.progressbar)).find(
        (node) => !node.closest(SELECTORS.card),
      ) ?? null
    : null;
  const readout = flow.querySelector(SELECTORS.zoomReadout);
  const live = flow.querySelector(SELECTORS.status);
  const skeleton = flow.querySelector(SELECTORS.skeleton);
  const loader = flow.querySelector<HTMLElement>(`[aria-label="${FLOW_COPY.loading}"]`);
  const showsEmpty = (flow.textContent ?? "").includes(FLOW_COPY.emptyTitle);
  return {
    cards: cards.length,
    focusable: cards.filter((card) => card.getAttribute("tabindex") === "0").length,
    panel: !!outer && outer.hasAttribute("data-variant"),
    wash: !!flow.querySelector(SELECTORS.wash),
    header: textOf(heading),
    bar: bar ? bar.getAttribute("aria-valuenow") ?? "unnamed bar" : "",
    headerSpinner: !!bar && bar.hasAttribute("aria-label"),
    follow: flow.querySelector("[data-follow-mode]")?.getAttribute("data-follow-mode") ?? "—",
    zoom: textOf(readout),
    live: textOf(live),
    edges: flow.querySelectorAll(SELECTORS.edge).length,
    buttons: flow.querySelectorAll(SELECTORS.button).length,
    skeletonCards: flow.querySelectorAll(SELECTORS.skeletonCard).length,
    loaderName: loader
      ? FLOW_COPY.loading
      : skeleton
        ? "skeleton"
        : "",
    empty: showsEmpty ? FLOW_COPY.emptyTitle : "",
    pressed: "",
  };
}

export function sameFacts(a: FlowFacts, b: FlowFacts): boolean {
  return (
    a.cards === b.cards &&
    a.focusable === b.focusable &&
    a.panel === b.panel &&
    a.wash === b.wash &&
    a.header === b.header &&
    a.bar === b.bar &&
    a.headerSpinner === b.headerSpinner &&
    a.follow === b.follow &&
    a.zoom === b.zoom &&
    a.live === b.live &&
    a.edges === b.edges &&
    a.buttons === b.buttons &&
    a.skeletonCards === b.skeletonCards &&
    a.loaderName === b.loaderName &&
    a.empty === b.empty &&
    a.pressed === b.pressed
  );
}

/** One sentence saying what the stage is looking at, in the reader's words. */
export function captionOf(
  facts: FlowFacts,
  options: { loading: boolean; editMode: boolean },
): string {
  if (facts.empty) return `No cards: the empty state, reading “${facts.empty}”.`;
  if (options.loading) {
    return facts.skeletonCards > 0
      ? `Loading, holding the shape of ${facts.skeletonCards} placeholder cards.`
      : `Loading, covered by a spinner named “${facts.loaderName}”.`;
  }
  const held = facts.panel ? "a Panel" : "no Panel at all";
  const depth = facts.wash ? ", lifted one depth step" : "";
  const head = facts.header ? `header says “${facts.header}”` : "no header";
  const camera = facts.follow === "off" ? "the camera is idle" : `the camera is ${facts.follow}`;
  const editing = options.editMode
    ? ` ${facts.edges} lines are selectable.`
    : "";
  return `${facts.cards} cards, ${facts.focusable} of them in the tab order, on ${held}${depth}; ${head}; ${camera}.${editing}`;
}

/* ------------------------------------------------------------- prop tables */

export const FLOW_TABLES: PropDoc[][] = [
  /* 1 — the component itself. */
  [
    { name: "nodes", type: "ConnectionFlowNode[]", description: "Required. IDs must be unique across every card in the graph, including children and the rows of a chained grid — the layout keys everything by `id`." },
    { name: "connections", type: "readonly ConnectionFlowConnection[]", description: "Give it — even as `[]` — and it is the whole topology: nothing is inferred. Omit it and the edges come from the cards’ own `kind`, `children`, `rows`, `success` and `failure`." },
    { name: "variant", type: "PlainSurfaceVariant", default: '"outlined"', description: "The surface the flow sits on. It is one decision, not two: the same value paints the panel and every card in it, and `plain` draws no panel at all — the cards then take the nearest real surface, `simple`. A comment block above the props still documents a per-card `variant` defaulting to `subtle` that this component never exposed; there is no such prop." },
    { name: "tone", type: "SurfaceTone", default: '"none"', description: "The surface accent. Not a `TrueColor`, despite the header’s `tagTone` being one — `neutral` is what this scale calls “no accent”, which is why the loader swaps to `blue` at that value." },
    { name: "size", type: "ControlSize", default: '"md"', description: "Card metrics: padding, row gap, type and glyph sizes, read out of `NODE_METRICS` — an unknown value falls back to `md`. It is not forwarded to the panel, which stays on its own padding." },
    { name: "corner", type: "SurfaceCorner", default: '"rounded-md"', description: "The panel’s corners — and the cards’. The same value becomes each card’s `nodeCornerRadius` through `NODE_CORNER_RADIUS`, so `rounded-md` is 10px everywhere. Only a body supplied by `renderNode` keeps a shape of its own." },
    { name: "raisedSurface", type: "boolean", default: "false", description: "Forwards to the body `Panel`, which takes at least the first nested-panels depth step so a tinted card stays visible on a matching background. The panel’s padding is not a prop: it is fixed at `none`, because the canvas needs the full width." },
    { name: "edgeStyle", type: "ConnectionFlowEdgeStyle", default: '"orthogonal"', description: "`orthogonal` rounds corners by a fixed radius, `curved` rounds them as far as the segments allow, `straight` mitres them. Routing is the same in all three — this is only how the corners are drawn." },
    { name: "ringSize", type: "ConnectionFlowRingSize", default: '"md"', description: "The bulge a card’s border takes around a connector: the shared control scale, plus `fit`, which leaves the border straight and draws the core dot alone." },
    { name: "maxVisibleItems", type: "number", default: "2", description: "How many of a card’s rows show before the rest fold behind the “show more” button. A card’s own `maxItems` answers first; expanding re-measures the card and re-routes its edges." },
    { name: "itemProgress", type: "ConnectionFlowItemProgress", default: '"bar"', description: "How a row that is part-way through says so across the whole graph: a `bar` under its text, or a `spinner` in place of its glyph. A card’s `itemProgress` answers first, an item’s own `progressType` before both." },
    { name: "flowState", type: "ConnectionState", default: '"flowing"', description: "The fallback for every edge — `flowing` animates, `stopped` is a solid traversed line, `disabled` is a dashed one not yet reached. Only consulted when `autoState` is off; a card’s own `connector.state` wins over both." },
    { name: "autoState", type: "boolean", default: "false", description: "Derive edge life from the cards instead: a non-neutral source feeding an active target flows, one feeding an idle target is stopped, a neutral source is disabled. It also infers a skipped column from tone." },
    { name: "animated", type: "boolean", default: "true", description: "Whether dots travel at all, and whether the header’s bar shimmers. Whether the layout asks for animation is a separate question: `layoutIsAnimated` reads the edges’ own `animated` flags and whether any card is active, not this prop." },
    { name: "dotSpeed", type: "number", default: "120", description: "Pixels per second, one speed for the whole graph: flight time comes from each route’s own length, so a short hop and a long bypass keep pace together." },
    { name: "dotInterval", type: "number", default: "700", description: "Milliseconds between one dot leaving a source and the next, taking its outgoing edges in turn so a fan reads as one source feeding its targets." },
    { name: "progressType", type: "ConnectionFlowProgressType", default: '"bar"', description: "The header’s completion indicator. A bar needs a completion figure; a spinner is drawn only below 100%, and at 100% it becomes the icon again." },
    { name: "progress", type: "number", description: "The flow’s completion, 0–1. Omit it and it is the mean of what the cards report — including cards built from items, which have no figure of their own." },
    { name: "highlightPath", type: "boolean", default: "true", description: "On hover or focus, the cards and lines that had to happen for a card stay lit and the rest fades. A focus is a hover here: the same code path." },
    { name: "showControls", type: "boolean", default: "true", description: "The canvas cluster at the bottom right: follow, fit, zoom out, the percentage, zoom in, reset. Turning it off removes the only way to move the camera without a pointer — unless you kept the ref and call `fit()` yourself." },
    { name: "interactive", type: "boolean", default: "true", description: "Drag to pan and a modified wheel to zoom. Off removes both — but a layout recomputation still reports a new scale through `onZoomChange`, so a listener can still see zoom change under it." },
    { name: "fitOnLoad", type: "boolean", default: "false", description: "Fit on first paint instead of opening at 100%. Asked for, not performed: it is skipped while the camera is following and once the reader has panned by hand." },
    { name: "followMode", type: '"off" | "following" | "paused"', description: "Controlled camera. With it, nothing moves until the application accepts `onFollowModeChange` — a manual pan calls it with `paused`, and ignoring that leaves the camera wherever it was. Omit it and the flow keeps its own mode." },
    { name: "defaultFollowMode", type: '"off" | "following" | "paused"', default: '"off"', description: "The uncontrolled opening mode, used when `followMode` is not supplied." },
    { name: "onFollowModeChange", type: "(mode) => void", description: "Every change of mode, including the pause a manual pan asks for." },
    { name: "activeNodeIds", type: "readonly string[]", description: "Which cards are active, overriding `active: true` and `status: 'running'` — including cards nested inside a chained grid." },
    { name: "followPadding", type: "number", default: "40", description: "Css pixels of room kept around the active cards’ combined bounds." },
    { name: "followDuration", type: "number", default: "400", description: "Milliseconds of camera easing. Ignored when reduced motion is asked for or `animated` is false, both of which snap instead." },
    { name: "minZoom", type: "number", default: "0.25", description: "The lowest scale the camera may reach, 1 being 100%. The button that would go under it renders disabled." },
    { name: "maxZoom", type: "number", default: "2", description: "The highest scale it may reach. Nothing checks that the floor sits under the ceiling: a `minZoom` above `maxZoom` leaves a wheel that holds one scale and both zoom buttons disabled at once." },
    { name: "height", type: "number | string", default: "320", description: "The viewport’s height, in px or as a css height. The drawing is sized to the graph and scrolled to it, so this is the frame, never the content." },
    { name: "eyebrow", type: "ReactNode", description: "The small line above the heading. Any one of these four, or a `progressType` other than `none`, is what lets the header exist at all." },
    { name: "title", type: "ReactNode", description: "The heading, drawn as an <h3> — the only heading the flow owns." },
    { name: "subtitle", type: "ReactNode", description: "The quiet line under the heading." },
    { name: "icon", type: "IconName | ReactNode", description: "A registry name or any node, in a chip the header draws itself: a panel header has neither icon chip nor progress." },
    { name: "iconCorner", type: "SurfaceCorner", default: '"rounded-md"', description: "The icon chip’s corners. A spinner takes the same slot and gets no chip behind it, so a filled square does not read as a second ring." },
    { name: "tag", type: "ReactNode", description: "The pill at the right of the header. Only a string becomes a `Pill`; any other node is drawn as it arrives." },
    { name: "tagTone", type: "TrueColor", default: "the flow’s `tone`", description: "The pill’s colour, which follows the surface it sits on until the application says otherwise." },
    { name: "tagVariant", type: "PillVariant", default: '"soft"', description: "The pill’s own surface, from the same scale every other `Pill` in the kit takes." },
    { name: "showHeader", type: "boolean", default: "true", description: "Whether a header may be drawn. It is still drawn only when there is something to draw — an eyebrow, a title, a subtitle, an icon, a tag, or a progress indicator that is not `none`." },
    { name: "loading", type: "boolean", default: "false", description: "Replaces the canvas with a loading treatment. The graph’s own buttons, cards and lines disappear with it, so nothing on the canvas is reachable while it is on; the header stays." },
    { name: "loaderType", type: "ConnectionFlowLoader", default: '"skeleton"', description: "Which loading treatment. Only `skeleton` keeps the frame’s shape — it paints the real topology as placeholder cards, `aria-hidden`, so the layout does not jump when the graph arrives." },
    { name: "emptyMessage", type: "string", default: '"Nothing to show"', description: "The empty state’s title, for a graph with no cards. Its subtitle is not overridable — see the Internationalization topic." },
    { name: "className", type: "string", description: "Appended to the outer container — the panel, or the plain div when `variant` is `plain`." },
    { name: "onNodeClick", type: "(node) => void", description: "A card’s activation, by click or by key. It fires for a `disabled` card too: that flag moves the card out of the tab order and drops the pointer affordance, and nothing else." },
    { name: "onNodeHover", type: "(node | null) => void", description: "Enter, focus, leave and blur, in one callback — a focus reports the card, a blur reports `null`. Also fired for a `disabled` card." },
    { name: "onZoomChange", type: "(scale) => void", description: "Every scale change: the wheel, a button, `fit`, a follow, and the layout effect that re-fits when the graph or the frame changes size." },
    { name: "renderNode", type: "(node: LaidOutNode) => ReactNode", description: "Replaces a card’s body. The silhouette, the connectors and the edges stay the kit’s. A body the layout cannot measure needs a declared `height`." },
    { name: "editMode", type: "boolean", default: "false", description: "Side actions, ghost creation, dragging a line onto an existing card, and the focusable connection hit layer. It asks the application for every change and never edits the arrays it was given." },
    { name: "selectedConnectionId", type: "string | null", description: "Controlled selection of a connection. Omit it and selection is internal; a card activation, a background press or Escape clears it either way." },
    { name: "onConnectionSelect", type: "(connection | null) => void", description: "Selection through an edit-mode interaction, `null` when cleared." },
    { name: "onConnectionEdit", type: "(connection) => void", description: "Double-click, or Enter on a focused line. The application opens whatever editor it likes and replaces the connection itself." },
    { name: "onConnectionRemove", type: "(connection) => void", description: "Delete or Backspace on a focused line. A request only — the line stays until the application drops it from `connections`." },
    { name: "onNodeCreate", type: "(ghostId, placement) => void", description: "A draft’s release into empty space. Keep the id: supplying a real node with it resolves the ghost." },
    { name: "onConnect", type: "(request) => void", description: "A line dropped on an existing card — source, target and both sides. Self-links, duplicate directed pairs and disabled cards are refused before you are asked." },
  ],

  /* 2 — a card. */
  [
    { name: "id", type: "string", description: "Required, and unique across the whole graph — children and chained rows included." },
    { name: "gridPosition", type: "{ column: number; row: number }", description: "A logical cell for top-level cards, signed, so a new card may go above or to the left. Placing a card never links it: an editor supplies the connection." },
    { name: "title", type: "string", description: "The card’s heading. The application’s own words, in the application’s own language — the kit ships none here." },
    { name: "subtitle", type: "string", description: "The line beneath the heading, in the muted colour of the surface the card sits on." },
    { name: "description", type: "string", description: "Longer text in the card’s body. Nothing truncates it; a `maxHeight` is what caps it." },
    { name: "icon", type: "string", description: "A registry icon name — a name, not a node, because the canvas paints it." },
    { name: "status", type: "ConnectionFlowStatus", description: "`succeeded`, `running`, `failed`, `pending` or `skipped`. It picks the tone from `STATUS_TONE` and, with no `icon`, the glyph from `STATUS_ICON`, and it implies `active` for `running` and `skipped` for `skipped` — stated once rather than three times." },
    { name: "tone", type: "TrueColor", description: "Wins over whatever `status` would have chosen, so a status stays a default rather than a cage. A neutral tone is what makes an edge read as not-yet-reached under `autoState`." },
    { name: "active", type: "boolean", description: "Currently executing: drives the pulse and, with `autoState`, whether the edges into it flow. `status: 'running'` already implies it." },
    { name: "progress", type: "number", description: "0–1, drawn by the card’s own indicator." },
    { name: "progressType", type: "ConnectionFlowProgressType", description: "This card’s display, overriding the flow’s. `items` ignore it: a card built from rows gives each row its own progress." },
    { name: "skipped", type: "boolean", description: "Bypassed — an arc is drawn over the card from the last live predecessor rather than through it." },
    { name: "terminal", type: "boolean", description: "Emits no edge onward, and skips the implicit chain continuation too." },
    { name: "kind", type: '"step" | "parallel" | "child" | "branch"', default: '"step"', description: "Structure borrowed from TreeView: the main track, a lane stacked with its siblings, a card hanging below its parent, or a decision whose successors are alternatives." },
    { name: "group", type: "string", description: "Which parallel column a lane belongs to. Consecutive `parallel` cards form one column, so a change of `group` is how two multi-lane columns sit side by side instead of collapsing into one." },
    { name: "items", type: "ConnectionFlowNodeItem[]", description: "Rows inside the card. A fixed shape rather than free content because the layout is pure: a card’s height has to be arithmetic, and a known list can be measured where a template cannot." },
    { name: "itemProgress", type: '"none" | "bar" | "spinner"', description: "Where a row draws its progress, unless the row says otherwise. A spinner takes the glyph slot and gives it back at 100%." },
    { name: "maxItems", type: "number", description: "Rows shown before the rest fold behind the “show more” row, overriding the flow’s `maxVisibleItems`. `0` shows them all. Expanding re-measures the card and re-routes every edge touching it." },
    { name: "children", type: "ConnectionFlowNode[]", description: "Cards hanging below this one, TreeView-style." },
    { name: "childLayout", type: '"fan" | "chain"', default: '"fan"', description: "`fan` gives every child its own elbow. `chain` reads `rows` as a grid: the flow enters the first card, walks each row left to right, drops to the next row, and the grid’s last card carries the connection onward — the parent becomes a pure container." },
    { name: "rows", type: "ConnectionFlowNode[][]", description: "The grid for `childLayout: 'chain'`. Cards keep the standard size; a longer row means longer connectors, never wider cards." },
    { name: "success", type: "ConnectionFlowBranch", description: "Where the card goes when it succeeds. Without a `to` it is the implicit next step, restyling the walk rather than drawing an extra line." },
    { name: "failure", type: "ConnectionFlowBranch", description: "Where it goes when it fails — usually back upstream, re-entering the target from the top so the flow can run the chain down again. Always drawn: the topology stays visible while the flow runs, and only its liveliness follows the status." },
    { name: "connector", type: "ConnectionFlowConnectorConfig", description: "The edge leading *into* this card: its state, tone, ring, caption. A per-card override of the same knobs an explicit connection takes." },
    { name: "height", type: "number", description: "An exact card height in px — what a card whose body is supplied by `renderNode` must declare, since the silhouette has to exist before the first paint. Ignored for a card built from `items`, which is measurable." },
    { name: "maxHeight", type: "number", description: "Caps the card and scrolls the body past the cap: content you contain rather than hide. Ignored when `height` is already exact." },
    { name: "scrollable", type: "boolean", description: "Whether the body scrolls. Defaults to true whenever the card is capped." },
    { name: "disabled", type: "boolean", description: "Taken out of the tab order (`tabIndex={-1}`) and the pointer affordance dropped. A click still activates it and `onNodeClick` still fires — see the Keyboard support topic." },
    { name: "data", type: "unknown", description: "Whatever the application wants back: handed to it unchanged by `onNodeClick` and `onNodeHover`." },
  ],

  /* 3 — a row inside a card. */
  [
    { name: "id", type: "string", description: "Required. A row inside one card — never a graph endpoint, and never an edge’s target." },
    { name: "title", type: "string", description: "Required. The row’s own line of text, drawn beside its glyph and above its bar." },
    { name: "subtitle", type: "string", description: "A short second line under the row’s title, in the muted tone of the card it sits in." },
    { name: "icon", type: "string", description: "A registry name. A spinner takes this very slot while the row is running, so the slot never empties and the row never shifts sideways." },
    { name: "status", type: "ConnectionFlowStatus", description: "The row’s tone and, with no `icon`, its glyph — the same two jobs it does on a card." },
    { name: "tone", type: "TrueColor", description: "Overrides the status’s tone." },
    { name: "progress", type: "number", description: "0 to 1. With the row’s progress drawn as a `bar` it fills the track; as a `spinner` it stops spinning at 1 and the glyph returns." },
    { name: "progressType", type: '"none" | "bar" | "spinner"', description: "Where this row’s progress is drawn. Falls back to the card’s `itemProgress`, then to the flow’s." },
  ],

  /* 4 — an explicit connection. */
  [
    { name: "id", type: "string", description: "Required and stable: it is the key React holds, the selection id and the edge’s identity in the layout. A missing id, a duplicate, a self-link or a duplicate directed pair is ignored." },
    { name: "fromId", type: "string", description: "The card the line leaves. An id that names no card drops the connection, as does a self-link or a repeated pair." },
    { name: "toId", type: "string", description: "The card it arrives at. The same rule, and the same silence: no card, no line." },
    { name: "fromSide", type: '"top" | "right" | "bottom" | "left"', default: "chosen for you", description: "The side to leave from — a preference, not an order. The allocator swings to a neighbouring side when the wanted one is full." },
    { name: "toSide", type: '"top" | "right" | "bottom" | "left"', default: "chosen for you", description: "The side to arrive at. A full side spills onto the nearest available adjacent one, which is how a fan of four still fits." },
    { name: "tone", type: "TrueColor", default: "the source card’s tone", description: "The colour of the whole line and its terminals. It never recolours either card." },
    { name: "sourceTone", type: "TrueColor", default: "the line’s `tone`", description: "The colour of the end leaving the card, on its own." },
    { name: "targetTone", type: "TrueColor", default: "the line’s `tone`", description: "The colour of the end arriving — the way a success and a failure leave one card in different colours." },
    { name: "label", type: "string", description: "The caption along the route. It wraps inside its own corridor, reserves that space in the routing, and is counted in the fit bounds." },
    { name: "state", type: "ConnectionState", description: "This line’s own state, winning over the flow’s fallback and over `autoState` alike." },
    { name: "animated", type: "boolean", description: "Whether this line’s dots travel. The component’s own `animated` has to agree — it is the one switch that makes a dot exist." },
    { name: "animateCompleted", type: "boolean", default: "false", description: "Draw travelling dots on a `stopped` line too, so finished work can keep moving." },
    { name: "ringSize", type: "ConnectionFlowRingSize", default: "the flow’s", description: "The bulge at this line’s ends, decided for this line alone and threaded straight to the router." },
    { name: "edgeStyle", type: "ConnectionFlowEdgeStyle", default: "the flow’s", description: "The corner treatment of this line alone: one line may mitre while its neighbour rounds." },
    { name: "type", type: "string", description: "A free-text category — success, failure, condition, anything. It goes into the line’s accessible name and into your callbacks; the kit reads no meaning from it." },
    { name: "description", type: "string", description: "Supporting text, published as the line’s `aria-describedby` when it is focusable in edit mode." },
    { name: "data", type: "unknown", description: "Your condition or rule model, returned unchanged. The kit never executes it." },
    { name: "editable", type: "boolean", default: "true", description: "Whether a focused line may be asked to open an editor. A locked line is still selectable." },
    { name: "deletable", type: "boolean", default: "true", description: "Whether Delete or Backspace on a focused line may request a removal." },
  ],

  /* 5 — the outcomes and the incoming edge. */
  [
    { name: "to", type: "string", description: "The target card. `success` without one follows the implicit next step and draws nothing extra; `failure` always names its target — there is no implicit failure." },
    { name: "tone", type: "TrueColor", default: "emerald for success, rose for failure", description: "The colour of the outcome edge, from the same `STATUS_TONE` table a status uses." },
    { name: "label", type: "string", description: "The caption along the edge. There is no default text — the kit ships no strings here." },
    { name: "connector.state", type: "ConnectionState", description: "The edge leading into this card, stated rather than derived. Highest precedence of all three sources of an edge’s state." },
    { name: "connector.animated", type: "boolean", description: "Whether dots travel along the edge leading in. The component’s own `animated` has to agree." },
    { name: "connector.animateCompleted", type: "boolean", description: "Whether they travel when that edge is `stopped` — finished work that keeps moving." },
    { name: "connector.ringSize", type: "ConnectionFlowRingSize", description: "The bulge at the ends of the edge leading in." },
    { name: "connector.edgeStyle", type: "ConnectionFlowEdgeStyle", description: "The shape of that edge’s corners." },
    { name: "connector.sourceTone", type: "TrueColor", description: "The end that leaves, on its own." },
    { name: "connector.targetTone", type: "TrueColor", description: "The end that arrives, on its own — how a rose retry can enter a neutral card." },
    { name: "connector.label", type: "string", description: "A caption for the incoming edge — how the CI story names its own gates." },
  ],

  /* 6 — what the ref hands back. */
  [
    { name: "pauseFollowing()", type: "() => void", description: "Stops the camera now. Under controlled `followMode` the application has to accept the `paused` mode `onFollowModeChange` reports, or the next follow resumes it anyway." },
    { name: "resumeFollowing()", type: "() => void", description: "Frames the active cards again. With no active card, following holds the current view rather than moving it." },
    { name: "dismissGhost(ghostId)", type: "(string) => void", description: "Removes an unresolved draft — a canceled configuration form, say. Real nodes are never deleted by this; only the application’s state holds those." },
    { name: "zoomIn()", type: "() => void", description: "One step up in scale, inside the bounds — the same step the canvas button takes." },
    { name: "zoomOut()", type: "() => void", description: "One step down, and no further than `minZoom` allows." },
    { name: "fit()", type: "() => void", description: "Frames the drawing to the viewport, ghosts and caption bounds included, and counts as a manual navigation: it pauses following." },
    { name: "setZoom(value)", type: "(number) => void", description: "A bounded scale; 1 is 100%. A follow that ends with the scale still off its target re-fits once, then stops." },
  ],
];

export const CONNECTION_TABLE_TITLES = [
  "ConnectionFlow",
  "A card in the graph",
  "A row inside a card",
  "An explicit connection",
  "The outcomes, and the edge leading in",
  "The handle the ref exposes",
] as const;

/* ------------------------------------------------------------- the keyboard */

export const FLOW_KEYS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "The cards, in graph order, then the canvas’s own buttons — follow, fit, zoom out, the reset — and any “show more” row. A card marked disabled is left out: its tabIndex is −1. In edit mode, the focusable connection lines sit between them.",
  },
  {
    keys: ["Enter"],
    action:
      "On a card, exactly what a click does: it selects and fires onNodeClick. On a focused connection line, a request to edit it — and only when the line is editable and onConnectionEdit was supplied, otherwise it selects instead.",
  },
  {
    keys: ["Space"],
    action:
      "The same as a click on both, with the scroll prevented: a card activates, a focused line selects. Neither element is a native button, so this is drawn behaviour, not the browser’s.",
  },
  {
    keys: ["Delete", "Backspace"],
    action:
      "On a focused connection line, a request to remove it — needs onConnectionRemove and a line that is not deletable={false}. Both keys do the same thing; nothing is removed by itself.",
  },
  {
    keys: ["Escape"],
    action:
      "Two owners. On a focused line it clears the selection. In edit mode, while a drag is in flight, it cancels the drag and says so in the live region. Neither one closes a panel your application opened.",
  },
];

export const FLOW_KEYLESS: KeyboardBinding[] = [
  {
    keys: ["Arrows", "Home", "End"],
    action:
      "Nothing. There is no keyboard traversal of a graph — no roving tabindex, no way to step between cards. Tab is the only route in, and the canvas’s own buttons the only way to move the camera without a pointer.",
  },
  {
    keys: ["A key on a disabled card"],
    action:
      "Nothing reachable, because it cannot be focused — but a click, or a keyboard event aimed at it by hand, still activates it and still calls onNodeClick.",
  },
  {
    keys: ["A drag, without a pointer"],
    action:
      "Not offered. Creating a node and drawing a link are pointer gestures; an application that needs a keyboard route supplies its own control, as the Edit mode example’s “Add connection to” select does.",
  },
  {
    keys: ["Ctrl / ⌘ + wheel"],
    action:
      "A pointer gesture rather than a key binding: it zooms around the cursor while interactive is on. A wheel with nothing held leaves the page scrolling, which is what the wheel is for.",
  },
];

/* ----------------------------------------------------------- source quotes */

const quote = (lines: string[]): string => lines.join("\n");

/** The card: what it is, and the two keys it answers to. */
export const CARD_EXCERPTS = [
  quote([
    '<div data-flow-node={laid.id} role="button" tabIndex={laid.node.disabled ? -1 : 0}',
    '  onMouseEnter={() => onHover(laid)} onMouseLeave={() => onHover(null)}',
    '  onFocus={() => onHover(laid)} onBlur={() => onHover(null)}',
    '  onClick={() => onSelect(laid)}',
    "  onKeyDown={(event) => {",
    '    if (event.key === "Enter" || event.key === " ") {',
    "      event.preventDefault();",
    "      onSelect(laid);",
    "    }",
    "  }}",
  ]),
  quote([
    "// ConnectionFlow.tsx — the card’s activation, however it arrived",
    "const onSelect = (node: LaidOutNode) => {",
    "  if (editMode) selectConnection(null);",
    "  setSelectedId((current) => (current === node.id ? null : node.id));",
    "  onNodeClick?.(node.node);",
    "};",
  ]),
];

/** The connection line’s hit target, and its four keys. */
export const CONNECTION_EXCERPTS = [
  quote([
    "<g data-flow-connection-hit={edge.id} data-no-pan data-no-edit",
    '  role="button" tabIndex={0} aria-pressed={selectedConnectionId === edge.id}',
    "  aria-label={[name, connection.label, connection.type].filter(Boolean).join(' · ')}",
    "  aria-describedby={connection.description ? descriptionId : undefined}",
    "  onKeyDown={event => {",
    "    if (event.target !== event.currentTarget) return;",
    "    if (event.key === 'Enter' || event.key === ' ') {",
    "      if (event.key === 'Enter' && connection.editable !== false && onEditConnection)",
    "        onEditConnection(connection);",
    "      else onSelectConnection?.(connection);",
    "    } else if (event.key === 'Escape') {",
    "      onSelectConnection?.(null);",
    "    } else if ((event.key === 'Delete' || event.key === 'Backspace')",
    "        && connection.deletable !== false && onRemoveConnection) {",
    "      onRemoveConnection(connection);",
    "    }",
    "  }}>",
  ]),
];

/** What edit mode says out loud, and where it says it. */
export const EDITOR_EXCERPTS = [
  quote([
    "const t = useKitT();",
    'setMessage(t(\'kit.connectionFlowEdit.created\'));',
    'setMessage(t(\'kit.connectionFlowEdit.canceled\'));',
    'setMessage(t(\'kit.connectionFlowEdit.connected\'));',
    '// …',
    "<span role=\"status\" aria-live=\"polite\" className=\"sr-only\">{message}</span>",
  ]),
  quote([
    "aria-label={t('kit.connectionFlowEdit.add', {",
    "  side: t(SIDE_LABELS[side]),",
    "  label: typeof node.node.title === 'string' ? node.node.title : node.id,",
    "})",
  ]),
];

/** The three loaders, verbatim. */
export const LOADER_EXCERPTS = [
  quote([
    "{loaderType === \"spinner\" ? (",
    "  <ProgressSpinner",
    "    size=\"xl\"",
    "    color={tone === \"neutral\" ? \"blue\" : tone}",
    "    ariaLabel=\"Loading flow\"",
    "  />",
    ") : (",
    "  <Progress size=\"sm\" color={…} indeterminate label=\"Loading flow\" />",
    ")}",
  ]),
  quote([
    "// The skeleton keeps the graph’s own topology, and says nothing.",
    '<div className="… animate-pulse motion-reduce:animate-none"',
    '  data-slot="connection-flow-skeleton" aria-hidden="true">',
    '  {preview.nodes.map(node => <g … data-skeleton-card=""> … )}',
  ]),
];

/** The empty state, whose subtitle has no way in. */
export const EMPTY_EXCERPTS = [
  quote([
    "<EmptyState",
    '  variant="plain"',
    '  size="sm"',
    '  icon="ViewGrid"',
    "  title={emptyMessage ?? \"Nothing to show\"}",
    '  subtitle="No steps have been reported for this flow."',
    "/>",
  ]),
];

/** The canvas cluster: three labels of English and a readout that is not a control. */
export const CAMERA_EXCERPTS = [
  quote([
    "{follow === \"following\" ? \"Pause following\" : follow === \"paused\"",
    "  ? \"Resume following\" : \"Follow active\"}",
    '// …',
    '<IconButton icon={FIT_ICON} srLabel="Fit to view" tooltip="Fit to view" … />',
    '<IconButton icon={MINUS_ICON} srLabel="Zoom out" disabled={scale <= minZoom} … />',
    '<span title="Zoom level">{Math.round(scale * 100)}%</span>',
    '<IconButton icon="Add" srLabel="Zoom in" disabled={scale >= maxZoom} … />',
    '<IconButton icon="Reset" srLabel="Reset zoom to 100%" disabled={scale === 1} … />',
  ]),
];

/** The header: who draws it, and the two conditions its indicator answers to. */
export const HEADER_EXCERPTS = [
  quote([
    "{showHeader &&",
    "  (eyebrow || title || subtitle || icon || tag || progressType !== \"none\") && (",
    "    <ConnectionFlowHeader … progress={overallProgress} progressType={progressType} />",
    "  )}",
  ]),
  quote([
    "// ConnectionFlowHeader.tsx",
    "const showBar = progressType === \"bar\" && progress !== undefined;",
    "// common/connectionFlow/header.ts — the spinner, and when it stops being one",
    "if (progressType === \"spinner\" && progress !== undefined && progress < 1) {",
    "  return { kind: \"spinner\", value: progress };",
    "}",
    "return hasIcon ? { kind: \"icon\" } : { kind: \"none\" };",
  ]),
];

/** Where the surface decision is made, and where `plain` opts out of it. */
export const SURFACE_EXCERPTS = [
  quote([
    "// `plain` draws no Panel, so the cards and the header take the nearest",
    "// real surface rather than inventing a second scale of their own.",
    "const surfaceVariant: SurfaceVariant =",
    "  variant === \"plain\" ? \"simple\" : variant;",
    "// …",
    'if (variant === "plain") {',
    "  return <div className={…}>{body}</div>;",
    "}",
    "return <Panel variant={variant} tone={surfaceTone} corner={corner} padding=\"none\"",
    "  raisedSurface={raisedSurface} flexBody scrollable={false}>{body}</Panel>;",
  ]),
];

/** The two edges of the camera: what asks to follow and what decides. */
export const CAMERA_STATE_EXCERPTS = [
  quote([
    "const follow = followMode ?? internalFollow;",
    "const setFollowMode = (mode) => {",
    "  if (followMode === undefined) setInternalFollow(mode);",
    "  else onFollowModeChange?.(mode);",
    "};",
    "// … and a manual navigation, from a pan or a scrollbar thumb:",
    "manuallyNavigated.current = true;",
    "pauseFollowing();",
  ]),
  quote([
    "// Fitting on load is asked for, not performed:",
    "if (follow === \"off\" && fitOnLoad && viewport.width && !manuallyNavigated.current) fit();",
    "// Reduced motion, or a graph with nothing active, does not move either:",
    "const duration = reducedMotionRef.current || !animatedRef.current ? 0 : followDuration;",
    "if (!animatedRef.current) return null;",
  ]),
];

/** Who translates what. */
export const CATALOG_EXCERPTS = [
  quote([
    "// The two files that reach for the dictionary, and the nine keys they use:",
    "// ConnectionFlowEditor.tsx",
    "const t = useKitT();",
    "top: 'kit.connectionFlowEdit.top', right: 'kit.connectionFlowEdit.right',",
    "bottom: 'kit.connectionFlowEdit.bottom', left: 'kit.connectionFlowEdit.left',",
    "// ConnectionFlowSvg.tsx",
    "const t = useKitT();",
    "const name = t('kit.connectionFlowConnection.label', { source, target });",
  ]),
  quote([
    "// The header’s spinner has no ariaLabel, so it answers to the catalog.",
    "// The loader’s spinner does, so it answers to English:",
    "<ProgressSpinner size=\"lg\" value={glyph.value * 100} showValue={false} />",
    "<ProgressSpinner size=\"xl\" color={…} ariaLabel=\"Loading flow\" />",
  ]),
];

/** The item row’s own two labels. */
export const ITEMS_EXCERPTS = [
  quote([
    "// ConnectionFlowNodeBody.tsx — overridable on the body component,",
    "// reachable from nothing on ConnectionFlow.",
    "moreLabel?: (count: number) => string;",
    "lessLabel?: string;",
    "// …",
    "shown.hidden > 0",
    "  ? (moreLabel?.(shown.hidden) ?? `Show ${shown.hidden} more`)",
    "  : (lessLabel ?? \"Show less\")",
  ]),
];

/** What `autoState` actually decides, and what `flowState` is left to do. */
export const STATE_EXCERPTS = [
  quote([
    "// common/connectionFlow/layout.ts — the fallback for every edge",
    "state: connection.state ?? (input.autoState",
    "  ? toneOf(from.node) !== \"neutral\"",
    "    ? nodeIsActive(to.node) ? \"flowing\" : \"stopped\"",
    "    : \"disabled\"",
    "  : input.flowState ?? \"flowing\"),",
  ]),
];

export const STAGE_ATTRS = { ROOT_ATTR, STAGE_ATTR, FLOW_ATTR, CAPTION_ATTR, REPORT_ATTR, FACT_ATTR };

/** The reader-facing label for each fact row, so the stage and the tests agree. */
export const FACT_LABELS = {
  cards: "Cards painted",
  focusable: "In the tab order",
  panel: "Held by",
  wash: "Depth step",
  header: "Header",
  progress: "Completion",
  camera: "Camera",
  zoom: "Zoom",
  live: "Live region",
  edges: "Selectable lines",
  loader: "Loader",
  buttons: "Buttons inside",
  pressed: "Last activation",
} as const;

/** A row of the report — label plus a read function over the facts. */
export interface FactRow {
  label: string;
  read: (facts: FlowFacts) => string;
}

export function factRowsOf(options: { editMode: boolean }): FactRow[] {
  const rows: FactRow[] = [
    { label: FACT_LABELS.cards, read: (f) => String(f.cards) },
    {
      label: FACT_LABELS.focusable,
      read: (f) =>
        f.cards === 0
          ? "nothing to reach"
          : `${f.focusable} of ${f.cards} — a disabled card is left out`,
    },
    {
      label: FACT_LABELS.panel,
      read: (f) => (f.panel ? "a Panel" : "a plain div — no panel at all"),
    },
    {
      label: FACT_LABELS.wash,
      read: (f) => (f.wash ? "lifted one depth step" : "not lifted"),
    },
    {
      label: FACT_LABELS.header,
      read: (f) => (f.header ? `“${f.header}”` : "not drawn"),
    },
    {
      label: FACT_LABELS.progress,
      read: (f) =>
        f.headerSpinner
          ? "a spinner in the title’s slot"
          : f.bar
            ? `a bar at ${f.bar}%`
            : "nothing — no figure between 0 and 100 to show",
    },
    {
      label: FACT_LABELS.camera,
      read: (f) => (f.follow === "off" ? "idle" : f.follow),
    },
    { label: FACT_LABELS.zoom, read: (f) => (f.zoom ? f.zoom : "no readout") },
  ];
  if (options.editMode) {
    rows.push({
      label: FACT_LABELS.edges,
      read: (f) =>
        f.edges === 0
          ? "none — a line is focusable only with explicit connections"
          : `${f.edges}, each a focusable button`,
    });
  }
  rows.push({
    label: FACT_LABELS.live,
    read: (f) => (f.live ? `“${f.live}”` : "quiet"),
  });
  if (!options.editMode) {
    rows.push({
      label: FACT_LABELS.loader,
      read: (f) =>
        f.loaderName === "skeleton"
          ? "skeleton cards, aria-hidden"
          : f.loaderName
            ? `named “${f.loaderName}”`
            : "not loading",
    });
  }
  rows.push({
    label: FACT_LABELS.buttons,
    read: (f) => (f.buttons === 0 ? "none" : String(f.buttons)),
  });
  rows.push({
    label: FACT_LABELS.pressed,
    read: (f) => (f.pressed ? `“${f.pressed}”` : "nothing yet"),
  });
  return rows;
}

/** A `ReactNode` alias so the fixture can stay honest about what it renders. */
export type FixtureNode = ReactNode;
