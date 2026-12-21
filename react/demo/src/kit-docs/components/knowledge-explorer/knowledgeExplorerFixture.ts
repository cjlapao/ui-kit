/**
 * Every fact the Knowledge Explorer docs page states, in one place.
 *
 * The playground's stage, its snippet builder and both test files read this
 * module and nothing else, so the DOM the reader sees, the code the Code view
 * prints and the assertions that guard them cannot drift apart.
 *
 * The copy table is the kit's own English catalog (`common/i18n/builtIn/en.ts`
 * — the `knowledge:` namespace), not a paraphrase: the stage quotes what the
 * component actually renders, and the page's Internationalization topic says
 * so from the same strings.
 */
import type {
  KnowledgePoint,
  KnowledgeRelationship,
  MemoryKind,
  MemoryRecord,
  MemoryStatus,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground";

export const STAGE_CLASS = "kit-docs-knowledge-stage";
export const ROOT_ATTR = "data-knowledge-root";
export const REPORT_ATTR = "data-report";
export const CAPTION_ATTR = "data-stage-caption";

export const LIBRARY_REPORT = "library";
export const MAP_REPORT = "map";
export const INSPECTOR_REPORT = "inspector";
export const EVENTS_REPORT = "events";

/** Class names the stage and the tests measure against. */
export const CLASSES = {
  root: "kit-knowledge-explorer",
  rootFullHeight: "kit-knowledge-explorer--full-height",
  grid: "kit-knowledge-explorer-grid",
  gridOpen: "kit-knowledge-explorer-grid--inspector-open",
  gridStacked: "kit-knowledge-explorer-grid--stacked",
  gridInspectorOnly: "kit-knowledge-explorer-grid--inspector-only",
  region: "kit-knowledge-region",
  regionLibrary: "kit-knowledge-region-library",
  regionMap: "kit-knowledge-region-map",
  regionDetail: "kit-knowledge-region-detail",
  inspector: "kit-knowledge-inspector",
  library: "kit-memory-library",
  libraryFullHeight: "kit-memory-library--full-height",
  filterBar: "kit-memory-filter-bar",
  viewRow: "kit-memory-view-row",
  viewCount: "kit-memory-view-count",
  results: "kit-memory-results",
  groups: "kit-memory-groups",
  groupTitle: "kit-memory-group-title",
  memoryGrid: "kit-memory-grid",
  card: "kit-memory-card",
  select: "kit-memory-select",
  memoryTitle: "kit-memory-title",
  summary: "kit-memory-summary",
  empty: "kit-knowledge-empty",
  map: "kit-knowledge-map",
  toolbar: "kit-knowledge-toolbar",
  canvas: "kit-knowledge-canvas",
  mapEmpty: "kit-knowledge-map-empty",
  mapSkeleton: "kit-knowledge-map-skeleton",
  mapStrip: "kit-knowledge-map-strip",
  mapSheet: "kit-knowledge-map-sheet",
  relationships: "kit-knowledge-relationships",
  detail: "kit-memory-detail",
  detailEyebrow: "cj-inspector-dock__eyebrow",
  detailBody: "kit-memory-detail-body",
  detailScroll: "cj-inspector-dock__body",
  meta: "kit-memory-meta",
  sources: "kit-memory-sources",
  usage: "kit-memory-usage",
  note: "kit-knowledge-note",
  actions: "kit-knowledge-actions",
  limitNote: "kit-memory-limit-note",
  skeleton: "kit-memory-skeleton",
} as const;

/**
 * The kit's own English copy for this family — `useKnowledgeCopy` reads these
 * through `kit.knowledge.*` unless the page's `labels` override them.
 * Values are copied from `common/i18n/builtIn/en.ts`, so a drift here fails
 * the page's tests rather than passing quietly.
 */
export const COPY = {
  library: "Memory library",
  map: "Knowledge map",
  details: "Memory details",
  inspector: "Inspector",
  search: "Search memories",
  kind: "Type",
  status: "Status",
  topic: "Topic",
  cards: "Cards",
  list: "List",
  showMap: "Show map",
  showLibrary: "Show library",
  empty: "No memories yet.",
  noResults: "No matching memories.",
  loading: "Loading memories…",
  selectMemory: "Select a memory to read its details.",
  sources: "Sources",
  noSources: "No sources recorded.",
  related: "Related memories",
  pin: "Pin",
  unpin: "Unpin",
  archive: "Archive",
  retrievals: "Retrievals",
  lastRetrieved: "Last retrieved",
  feedback: "Feedback",
  retrievalNote: "Retrieval counts measure access, not usefulness.",
  fit: "Fit",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  zoom: "Zoom",
  reset: "Reset view",
  topicLayout: "Illustrative topic layout. Distance does not measure similarity.",
  projectionNote:
    "Projected distances approximate similarity; lines show explicit relationships.",
  relationships: "Relationships",
  ungrouped: "Other",
  selectAll: "Select all",
  mapHelp:
    "Drag or use arrow keys to pan. Use +/− to zoom, Home to fit, Escape to clear selection. Click a point to select it.",
  pinned: "Pinned",
  limitReached: "Showing at most {count} memories",
} as const;

export const KIND_LABELS: Record<MemoryKind, string> = {
  lesson: "Lesson",
  decision: "Decision",
  convention: "Convention",
  pitfall: "Pitfall",
  code: "Code",
  documentation: "Documentation",
};

export const STATUS_LABELS: Record<MemoryStatus, string> = {
  active: "Active",
  "needs-review": "Needs review",
  superseded: "Superseded",
  archived: "Archived",
};

/* The fourteen records every fleet is cut from. Ids are stable across fleets,
 * which is what lets the `selected` control name the same memory whichever
 * dataset the reader is looking at. */
const MASTER: Record<string, MemoryRecord> = {
  refresh: {
    id: "refresh",
    title: "Refresh tokens need a shared lock",
    summary: "Concurrent requests can rotate the same token twice. Share one refresh promise.",
    content:
      "Keep the refresh promise at the client boundary and await it before retrying each original request. Clear it in finally, including when refresh fails.",
    kind: "lesson",
    topic: "Authentication",
    scope: "packages/auth",
    status: "active",
    pinned: true,
    sources: [
      {
        id: "session",
        label: "Session refresh implementation",
        href: "https://github.com/example/harness/blob/main/packages/auth/session.ts",
        location: "packages/auth/session.ts:84",
      },
    ],
    relatedIds: ["retry", "logout"],
    usage: {
      retrievalCount: 28,
      lastRetrievedAt: "2026-11-02",
      feedback: "Validated by a concurrency regression test.",
    },
  },
  logout: {
    id: "logout",
    title: "Clear session state before navigation",
    summary: "A redirect can unmount the session provider. Clear credentials before routing.",
    kind: "pitfall",
    topic: "Authentication",
    scope: "apps/console",
    status: "needs-review",
    sources: [{ id: "logout", label: "Logout investigation", location: "apps/console/session.tsx:42" }],
    relatedIds: ["refresh"],
    usage: { retrievalCount: 7 },
  },
  retry: {
    id: "retry",
    title: "Retry only idempotent operations",
    summary: "Retry reads on transient failure. Mutations require an explicit idempotency key.",
    kind: "decision",
    topic: "Transport",
    scope: "packages/api",
    status: "active",
    relatedIds: ["timeout"],
  },
  timeout: {
    id: "timeout",
    title: "Propagate cancellation through every call",
    summary: "Pass AbortSignal through adapters. A timeout should cancel work, not only stop waiting.",
    kind: "convention",
    topic: "Transport",
    scope: "workspace",
    status: "active",
    usage: { retrievalCount: 12 },
  },
  fixtures: {
    id: "fixtures",
    title: "Use fixtures at the API boundary",
    summary: "Mock transport responses instead of internal hooks, so tests survive a refactor.",
    content:
      "Exercise the same request serialization and response decoding as production. Keep fixtures minimal and label exceptional responses.",
    kind: "lesson",
    topic: "Testing",
    scope: "workspace",
    status: "active",
    usage: { retrievalCount: 34, feedback: "Adopted in the auth test suite." },
  },
  clock: {
    id: "clock",
    title: "Inject the clock in expiry tests",
    summary: "Avoid real waits for token expiration. Advance a controlled clock across boundaries.",
    kind: "code",
    topic: "Testing",
    scope: "packages/auth",
    status: "active",
    sources: [{ id: "clock", label: "Clock test helper", location: "test/helpers/clock.ts:1" }],
    relatedIds: ["refresh", "fixtures"],
  },
  legacy: {
    id: "legacy",
    title: "Refresh on a fixed interval",
    summary: "Historical approach, replaced by on-demand refresh with a shared lock.",
    kind: "decision",
    topic: "Authentication",
    status: "superseded",
    relatedIds: ["refresh"],
    usage: { retrievalCount: 2 },
  },
  guide: {
    id: "guide",
    title: "Transport architecture guide",
    summary: "Request lifecycle, middleware ordering and error propagation across adapters.",
    kind: "documentation",
    topic: "Transport",
    status: "active",
    sources: [{ id: "guide", label: "Transport guide", location: "docs/transport.md" }],
  },
  tokens: {
    id: "tokens",
    title: "Name tokens after their role",
    summary: "A token named for its use survives a palette change; one named for its hue does not.",
    kind: "convention",
    topic: "Theming",
    scope: "packages/theme",
    status: "active",
    sources: [{ id: "tokens", label: "Token naming", location: "docs/tokens.md" }],
    usage: { retrievalCount: 15 },
  },
  contrast: {
    id: "contrast",
    title: "Contrast is checked against the surface it lands on",
    summary: "A hue approved on white fails the same text on a tinted card. Measure the pair.",
    content:
      "Pair the foreground and the resolved background, not the palette swatch. The kit's own legends keep a 4.5:1 floor on every tone.",
    kind: "lesson",
    topic: "Theming",
    scope: "packages/theme",
    status: "needs-review",
    relatedIds: ["tokens"],
  },
  motion: {
    id: "motion",
    title: "Every animation answers prefers-reduced-motion",
    summary: "Reveals, pulses and shimmer each have a still form the same prop turns off.",
    kind: "convention",
    topic: "Theming",
    status: "active",
  },
  a11y: {
    id: "a11y",
    title: "A control is a button before it is a design",
    summary: "Anything operable is a real button, so Tab, Enter and focus rings arrive free.",
    kind: "lesson",
    topic: "Accessibility",
    scope: "workspace",
    status: "active",
    sources: [{ id: "a11y", label: "Accessibility contract", location: "docs/a11y.md" }],
    relatedIds: ["contrast"],
    usage: { retrievalCount: 41, lastRetrievedAt: "2026-11-18" },
  },
  focus: {
    id: "focus",
    title: "Do not trap focus in a collapsible panel",
    summary: "A collapsed column that keeps its buttons in the tab order strands the keyboard.",
    kind: "pitfall",
    topic: "Accessibility",
    status: "archived",
    usage: { retrievalCount: 3 },
  },
  release: {
    id: "release",
    title: "Release notes are written from the changelog",
    summary: "Nothing untracked ships; nothing unmentioned gets claimed.",
    kind: "documentation",
    scope: "workspace",
    status: "active",
  },
};

const TEAM = ["refresh", "logout", "retry", "timeout", "fixtures", "clock", "legacy", "guide"];
const BROAD = Object.keys(MASTER);
const THIN = ["refresh", "retry", "fixtures", "release"];

export type FleetId = "team" | "broad" | "thin" | "empty";

const FLEET_IDS: Record<FleetId, string[]> = {
  team: TEAM,
  broad: BROAD,
  thin: THIN,
  empty: [],
};

/** Where the projected fleets put each memory on the canvas. A real projection
 * would come from embeddings; these coordinates are hand-placed so the map
 * reads as a projection would, and the kit's own sr-only note says so. */
const PLACEMENT: Record<string, [number, number]> = {
  refresh: [120, 96],
  logout: [188, 168],
  legacy: [96, 200],
  retry: [392, 104],
  timeout: [452, 176],
  guide: [356, 208],
  fixtures: [244, 316],
  clock: [304, 356],
  tokens: [544, 300],
  contrast: [600, 232],
  motion: [512, 372],
  a11y: [196, 300],
  focus: [140, 356],
  release: [320, 92],
};

const RELATIONSHIPS: KnowledgeRelationship[] = [
  { id: "retry-through", source: "refresh", target: "retry", label: "retries through" },
  { id: "cancels-via", source: "retry", target: "timeout", label: "cancels via" },
];

/** The records behind one of the playground's datasets, by name. */
export const fleet = (id: FleetId): MemoryRecord[] =>
  (FLEET_IDS[id] ?? []).map((memoryId) => MASTER[memoryId]);

export const fleetOf = (state: PlaygroundState): MemoryRecord[] => fleet(datasetOf(state));

export const pointsOf = (state: PlaygroundState): KnowledgePoint[] | undefined => {
  const fleet = fleetOf(state);
  // Only the two large fleets are projected; the thin one leaves placement to
  // the kit's own topic hashing, which is the other half of the map's story.
  if (datasetOf(state) === "thin" || datasetOf(state) === "empty") return undefined;
  return fleet.map((memory) => ({
    memoryId: memory.id,
    x: PLACEMENT[memory.id]?.[0] ?? 200,
    y: PLACEMENT[memory.id]?.[1] ?? 200,
    clusterId: memory.topic ?? "",
  }));
};

export const relationshipsOf = (state: PlaygroundState): KnowledgeRelationship[] | undefined => {
  const ids = new Set(fleetOf(state).map((memory) => memory.id));
  const edges = RELATIONSHIPS.filter(
    (edge) => ids.has(edge.source) && ids.has(edge.target),
  );
  return edges.length ? edges : undefined;
};

/** The memories a `selected` value must exist in, in every non-empty fleet. */
export const SELECTABLE_IDS = ["refresh", "retry", "fixtures"] as const;

export const memoryOf = (state: PlaygroundState, id: string | null): MemoryRecord | null =>
  id ? fleetOf(state).find((memory) => memory.id === id) ?? null : null;

export const topicNames = (state: PlaygroundState): string[] =>
  [...new Set(fleetOf(state).map((memory) => memory.topic ?? ""))];

/* ------------------------------------------------------------------ readers */
/* Every reader is raw: an emptied or unset control means the prop is absent
 * from the DOM and from the printed code, exactly as it would be for a reader
 * who never touched it. */

const textOf = (state: PlaygroundState, id: string): string | undefined => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : undefined;
};

const boolOf = (state: PlaygroundState, id: string, fallback = false): boolean =>
  typeof state[id] === "boolean" ? (state[id] as boolean) : fallback;

const numOf = (state: PlaygroundState, id: string): number | undefined =>
  typeof state[id] === "number" && Number.isFinite(state[id] as number)
    ? (state[id] as number)
    : undefined;

const pickOf = (state: PlaygroundState, id: string): string | undefined => textOf(state, id);

export const datasetOf = (state: PlaygroundState): FleetId =>
  (pickOf(state, "dataset") ?? "team") as FleetId;

export const viewOf = (state: PlaygroundState): "library" | "map" =>
  pickOf(state, "view") === "map" ? "map" : "library";

export const selectedOf = (state: PlaygroundState): string | null => {
  const value = pickOf(state, "selected");
  return value === undefined || value === "none" ? null : value;
};

export const queryOf = (state: PlaygroundState): string => textOf(state, "query") ?? "";

const FACET_NONE = "none";

export const kindFilterOf = (state: PlaygroundState): MemoryKind[] | undefined => {
  const value = pickOf(state, "filterKind");
  return value === undefined || value === FACET_NONE ? undefined : [value as MemoryKind];
};

export const statusFilterOf = (state: PlaygroundState): MemoryStatus[] | undefined => {
  const value = pickOf(state, "filterStatus");
  return value === undefined || value === FACET_NONE ? undefined : [value as MemoryStatus];
};

export const filtersActive = (state: PlaygroundState): boolean =>
  kindFilterOf(state) !== undefined || statusFilterOf(state) !== undefined;

export const loadingOf = (state: PlaygroundState): boolean => boolOf(state, "loading");
export const disabledOf = (state: PlaygroundState): boolean => boolOf(state, "disabled");
export const withActionsOf = (state: PlaygroundState): boolean => boolOf(state, "withActions");

export const variantOf = (state: PlaygroundState): string | undefined =>
  pickOf(state, "variant");
export const toneOf = (state: PlaygroundState): string | undefined => {
  const value = pickOf(state, "tone");
  return value === undefined || value === "auto" ? undefined : value;
};
export const paddingOf = (state: PlaygroundState): string | undefined => pickOf(state, "padding");
export const cornerOf = (state: PlaygroundState): string | undefined =>
  pickOf(state, "corner") === "auto" ? undefined : pickOf(state, "corner");
export const fullHeightOf = (state: PlaygroundState): boolean => boolOf(state, "fullHeight");

export const filterBarShownOf = (state: PlaygroundState): boolean =>
  boolOf(state, "showFilterBar", true);
export const searchShownOf = (state: PlaygroundState): boolean => boolOf(state, "showSearch", true);
export const groupedOf = (state: PlaygroundState): boolean => boolOf(state, "groupByTopic", true);
/** 0 is the control's "no cap" — the prop stays absent, so the kit's own
 * behaviour (grow to full height, no limit note) is what the reader sees. */
export const maxHeightOf = (state: PlaygroundState): number | undefined => {
  const value = numOf(state, "maxHeight");
  return value && value > 0 ? value : undefined;
};
export const limitOf = (state: PlaygroundState): number | undefined => {
  const value = numOf(state, "limit");
  return value && value > 0 ? value : undefined;
};

export const legendPositionOf = (state: PlaygroundState): string | undefined =>
  pickOf(state, "legendPosition") === "auto" ? undefined : pickOf(state, "legendPosition");
/* The shared ladder's top rung prints nothing — the documented default. */
export const formatOf = (state: PlaygroundState): string | undefined =>
  pickOf(state, "format") === "desktop" ? undefined : pickOf(state, "format");
export const legendShownOf = (state: PlaygroundState): boolean => boolOf(state, "showLegend", true);
export const controlsShownOf = (state: PlaygroundState): boolean =>
  boolOf(state, "showControls", true);
export const hoverOf = (state: PlaygroundState): boolean => boolOf(state, "hoverHighlight", true);
export const labelsShownOf = (state: PlaygroundState): boolean => boolOf(state, "showLabels", true);
export const revealOf = (state: PlaygroundState): boolean =>
  boolOf(state, "autoRevealSelected", true);
export const dividerOf = (state: PlaygroundState): boolean => boolOf(state, "showTitleDivider");
export const mapHeightOf = (state: PlaygroundState): number =>
  numOf(state, "mapHeight") ?? 360;
export const mapFloorOf = (state: PlaygroundState): number =>
  numOf(state, "mapMinHeight") ?? 0;
export const legendCeilOf = (state: PlaygroundState): number =>
  numOf(state, "legendMaxHeight") ?? 0;

/** `true` when the reader asked for a plain canvas — the only case where the
 * `grid` prop is passed as `false`. */
export const gridOffOf = (state: PlaygroundState): boolean =>
  (pickOf(state, "gridPattern") ?? "dots") === "none";

/** What `KnowledgeMap.tsx:337` hands `GridBackground` itself. The lattice
 * controls open on these values, and only a change from them earns a line in
 * the object — or in the Code view. */
const LATTICE = { size: 32, dotSize: 1.5, opacityPct: 35, fade: "radial", fadeStart: 15 } as const;

export const gridSizeOf = (state: PlaygroundState): number =>
  numOf(state, "gridSize") ?? LATTICE.size;
export const gridDotSizeOf = (state: PlaygroundState): number =>
  numOf(state, "gridDotSize") ?? LATTICE.dotSize;
export const gridOpacityPctOf = (state: PlaygroundState): number =>
  numOf(state, "gridOpacity") ?? LATTICE.opacityPct;
export const gridFadeOf = (state: PlaygroundState): "none" | "radial" | "vertical" => {
  const fade = pickOf(state, "gridFade");
  return fade === "none" || fade === "vertical" ? fade : "radial";
};
export const gridFadeStartOf = (state: PlaygroundState): number =>
  numOf(state, "gridFadeStart") ?? LATTICE.fadeStart;

/** The lattice overrides, resolved the way the prop is documented: an object
 * holding only what the reader actually changed, or `undefined` when the kit's
 * own lattice should stand. The dot keys belong to the dots — a lines lattice
 * ignores `dotSize` and `shimmer` — and the fade start belongs to a fade that
 * exists, so a hidden lever never leaves a member behind. `pattern` and `fade`
 * only ever appear when they leave the component's own `"dots"` / `"radial"`. */
export type KnowledgeGridSettings = {
  pattern?: "grid";
  size?: number;
  dotSize?: number;
  shimmer?: boolean;
  opacity?: number;
  fade?: "none" | "vertical";
  fadeStart?: number;
};

export const gridSettings = (
  state: PlaygroundState,
): KnowledgeGridSettings | undefined => {
  const pattern = pickOf(state, "gridPattern") ?? "dots";
  if (pattern === "none") return undefined;
  const dots = pattern !== "grid";
  const settings: KnowledgeGridSettings = {};
  if (!dots) settings.pattern = "grid";
  const size = gridSizeOf(state);
  if (size !== LATTICE.size) settings.size = size;
  if (dots) {
    const dotSize = gridDotSizeOf(state);
    if (dotSize !== LATTICE.dotSize) settings.dotSize = dotSize;
    if (boolOf(state, "gridShimmer")) settings.shimmer = true;
  }
  const opacityPct = gridOpacityPctOf(state);
  if (opacityPct !== LATTICE.opacityPct) settings.opacity = opacityPct / 100;
  const fade = gridFadeOf(state);
  if (fade !== LATTICE.fade) settings.fade = fade;
  if (fade !== "none") {
    const fadeStart = gridFadeStartOf(state);
    if (fadeStart !== LATTICE.fadeStart) settings.fadeStart = fadeStart;
  }
  return Object.keys(settings).length ? settings : undefined;
};

export const gridToneOf = (state: PlaygroundState): string | undefined =>
  pickOf(state, "gridTone") === "auto" ? undefined : pickOf(state, "gridTone");

export const inspectorOnOf = (state: PlaygroundState): boolean => boolOf(state, "inspector", true);
export const inspectorTitleOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "inspectorTitle");
export const inspectorWidthOf = (state: PlaygroundState): number =>
  numOf(state, "inspectorWidth") ?? 340;
export const minMainWidthOf = (state: PlaygroundState): number =>
  numOf(state, "inspectorMinMainWidth") ?? 360;
export const dockOf = (state: PlaygroundState): string => pickOf(state, "dock") ?? "auto";
export const inspectorToneOf = (state: PlaygroundState): string | undefined =>
  pickOf(state, "inspectorTone") === "auto" ? undefined : pickOf(state, "inspectorTone");

/** The width the stage tells the browser to report for the explorer's grid. */
export const stageWidthOf = (state: PlaygroundState): number =>
  numOf(state, "stageWidth") ?? 720;

/* ------------------------------------------------------------- snippet text */

const quote = (value: string): string => `"${value.replace(/"/g, "&quot;")}"`;

/** One record as one TS line, keys in the order the model declares them. */
const recordLiteral = (memory: MemoryRecord): string => {
  const parts: string[] = [
    `id: ${quote(memory.id)}`,
    `title: ${quote(memory.title)}`,
    `summary: ${quote(memory.summary)}`,
  ];
  if (memory.content !== undefined) parts.push(`content: ${quote(memory.content)}`);
  parts.push(`kind: ${quote(memory.kind)}`);
  if (memory.topic !== undefined) parts.push(`topic: ${quote(memory.topic)}`);
  if (memory.scope !== undefined) parts.push(`scope: ${quote(memory.scope)}`);
  if (memory.status !== undefined) parts.push(`status: ${quote(memory.status)}`);
  if (memory.pinned) parts.push("pinned: true");
  if (memory.sources?.length) {
    parts.push(
      `sources: [${memory.sources
        .map(
          (source) =>
            `{ ${[
              `id: ${quote(source.id)}`,
              `label: ${quote(source.label)}`,
            ]
              .concat(source.href ? [`href: ${quote(source.href)}`] : [])
              .concat(source.location ? [`location: ${quote(source.location)}`] : [])
              .join(", ")} }`,
        )
        .join(", ")}]`,
    );
  }
  if (memory.relatedIds?.length) {
    parts.push(`relatedIds: [${memory.relatedIds.map(quote).join(", ")}]`);
  }
  if (memory.usage) {
    const usage: string[] = [];
    if (memory.usage.retrievalCount !== undefined)
      usage.push(`retrievalCount: ${memory.usage.retrievalCount}`);
    if (memory.usage.lastRetrievedAt)
      usage.push(`lastRetrievedAt: ${quote(memory.usage.lastRetrievedAt)}`);
    if (memory.usage.feedback) usage.push(`feedback: ${quote(memory.usage.feedback)}`);
    if (usage.length) parts.push(`usage: { ${usage.join(", ")} }`);
  }
  return `  { ${parts.join(", ")} },`;
};

export const memoriesLiteral = (state: PlaygroundState): string =>
  `[\n${fleetOf(state).map(recordLiteral).join("\n")}\n]`;

export const pointsLiteral = (state: PlaygroundState): string => {
  const points = pointsOf(state) ?? [];
  return `[\n${points
    .map(
      (point) =>
        `  { memoryId: ${quote(point.memoryId)}, x: ${point.x}, y: ${point.y}, clusterId: ${quote(
          point.clusterId ?? "",
        )} },`,
    )
    .join("\n")}\n]`;
};

export const relationshipsLiteral = (state: PlaygroundState): string => {
  const edges = relationshipsOf(state) ?? [];
  return `[\n${edges
    .map(
      (edge) =>
        `  { id: ${quote(edge.id)}, source: ${quote(edge.source)}, target: ${quote(
          edge.target,
        )}, label: ${quote(edge.label)} },`,
    )
    .join("\n")}\n]`;
};

/** The action row the `withActions` control adds — the consumer's own array,
 * resolved per record by the card. */
export const ACTIONS_SOURCE = `[
  { id: "pin", label: (memory) => (memory.pinned ? "Unpin" : "Pin"), pressed: (memory) => !!memory.pinned, onClick: (memory) => tell(memory.id) },
  { id: "archive", label: "Archive", hidden: (memory) => memory.status === "archived", onClick: (memory) => tell(memory.id) },
]`;

/** What the reader is told about the dataset, printed above the declaration. */
export const fleetNote = (state: PlaygroundState): string => {
  const fleet = fleetOf(state);
  const topics = new Set(fleet.map((memory) => memory.topic ?? "")).size;
  if (!fleet.length) return "An empty workspace: both views answer with their own empty state.";
  return `${fleet.length} memories across ${topics} ${
    topics === 1 ? "topic" : "topics"
  }; the map places them by topic, the library groups them the same way.`;
};

/* ------------------------------------------------------------- API rows */
/* The page's API tables and the snippet test read this one list: a prop the
 * Code view can print must be a row here, or the page fails. */

export type PropRow = {
  name: string;
  type: string;
  default?: string;
  description: string;
};

/** `KnowledgeExplorerProps` (types.ts:354-421), prop by prop. */
export const EXPLORER_PROPS: PropRow[] = [
  {
    name: "memories",
    type: "readonly MemoryRecord[]",
    description:
      "Required, and the only thing either view truly needs: the library groups these records and the map draws them. A record is `{ id, title, summary, kind, topic?, scope?, status?, pinned?, sources?, content?, relatedIds?, usage?, metadata? }` (common/knowledge/model.ts:7-24); `kind` is one of lesson, decision, convention, pitfall, code or documentation and `status` one of active, needs-review, superseded or archived — both are read back through the copy table, so they arrive translated (MemoryCard.tsx:21, 24, shared.tsx:10-58).",
  },
  {
    name: "points",
    type: "readonly KnowledgePoint[]",
    default: "undefined",
    description:
      "Where the map puts each record: `{ memoryId, x, y, clusterId? }` with finite coordinates. Omit the prop and the kit places the map itself from a hash of the topic, which is why the canvas then says its layout is illustrative; a point naming an unknown memory, a non-finite coordinate or a repeated id is dropped and reported through `onDiagnostics` (common/knowledge/model.ts:63, KnowledgeMap.tsx:89).",
  },
  {
    name: "relationships",
    type: "readonly KnowledgeRelationship[]",
    default: "[]",
    description:
      "Explicit edges only — `{ id, source, target, label }` keyed by memory ids. The map draws them as lines and lists the ones touching the selected record under its own heading; an edge whose endpoint is not in `memories` is skipped (KnowledgeMap.tsx:390, MemoryDetail.tsx:41).",
  },
  {
    name: "view",
    type: "KnowledgeExplorerView",
    default: '"library"',
    description:
      "Which of the two views owns the main column — `&quot;library&quot;` or `&quot;map&quot;`, never both (types.ts:294-297, 368-370). Pass it to hold the choice yourself; the library&rsquo;s Show map button and the map&rsquo;s Show library pill then only call `onViewChange`.",
  },
  {
    name: "defaultView",
    type: "KnowledgeExplorerView",
    default: '"library"',
    description:
      "The seed when you do not control `view`: the component keeps the state itself from the first render (KnowledgeExplorer.tsx:51, 64).",
  },
  {
    name: "onViewChange",
    type: "(view: KnowledgeExplorerView) => void",
    description:
      "Called whenever the view flips, by either button or by your own `view` write (KnowledgeExplorer.tsx:52, 64, 123-124). Each button hides itself when the other view is disabled through `regions`, so a one-view workspace shows no switch at all.",
  },
  {
    name: "selectedId",
    type: "string | null",
    default: "undefined",
    description:
      "The memory the inspector is reading and the map is highlighting. Controlled: pass it and the component only ever asks, through `onSelectionChange` (KnowledgeExplorer.tsx:50, 61, 66, 123-125).",
  },
  {
    name: "defaultSelectedId",
    type: "string | null",
    default: "null",
    description:
      "The seed when you do not control `selectedId`. The column is mounted but collapsed and `inert` until a memory is chosen, so `null` opens the workspace as one visible track (KnowledgeExplorer.tsx:50, 61, 76-77, 137).",
  },
  {
    name: "onSelectionChange",
    type: "(id: string | null) => void",
    description:
      "Fires for a card press, a canvas click, the map&rsquo;s Escape and a related-memory link alike — one callback for every way the selection moves (KnowledgeExplorer.tsx:50, 61, 123-125, KnowledgeMap.tsx:347, 360).",
  },
  {
    name: "query",
    type: "string",
    default: "undefined",
    description:
      "The library&rsquo;s search text, held by the explorer so the two views cannot disagree about what is being read. Matched case-insensitively against title, summary, content, topic, scope and the source labels, term by term; an empty string matches everything (common/knowledge/model.ts:34-47).",
  },
  {
    name: "defaultQuery",
    type: "string",
    default: '""',
    description:
      "The seed when you do not control `query` (KnowledgeExplorer.tsx:50, 62, 123). The field the reader types into is the filter bar&rsquo;s own SearchBar, not a prop you render.",
  },
  {
    name: "onQueryChange",
    type: "(query: string) => void",
    description:
      "Called with every edit the search field makes, debounced by that field (KnowledgeExplorer.tsx:50, 62, 123).",
  },
  {
    name: "filters",
    type: "MemoryFilters",
    default: "undefined",
    description:
      "`{ kind?, status?, topic? }`, each an array: values OR together inside one facet and AND across facets (common/knowledge/model.ts:26). The facet menus in the filter bar are the editor for it.",
  },
  {
    name: "defaultFilters",
    type: "MemoryFilters",
    default: "{}",
    description:
      "The seed when you do not control `filters` (KnowledgeExplorer.tsx:51, 63, 123). An empty object and an absent prop render the same filter bar.",
  },
  {
    name: "onFiltersChange",
    type: "(filters: MemoryFilters) => void",
    description:
      "Called with the whole next filter object; the bar rebuilds only the facet it touched and deletes an emptied one, so a cleared facet disappears from the object rather than arriving as `[]` (MemoryFilterBar.tsx:101-105).",
  },
  {
    name: "labels",
    type: "KnowledgeLabels",
    default: "undefined",
    description:
      "Every string the family renders is an override slot here — the plain keys (`inspector`, `showMap`, `empty`, `retrievalNote`, &hellip;) plus `kinds.&lt;kind&gt;` and `statuses.&lt;status&gt;`. Absent, each reads `kit.knowledge.*` from the built-in catalog in the active locale (shared.tsx:10-58, 72-74).",
  },
  {
    name: "variant",
    type: "PanelVariant",
    default: '"elevated"',
    description:
      "The surface of whichever view is showing, plus the inspector&rsquo;s while its own overrides stay `&quot;auto&quot;`. The explorer hands the whole Panel bag — everything except `children`, `onSelect` and `actions` (types.ts:15) — to the part it renders (KnowledgeExplorer.tsx:123-125); absent, each part keeps its own `&quot;elevated&quot;` card (MemoryLibrary.tsx:83, KnowledgeMap.tsx:328, MemoryDetail.tsx:20).",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: '"none"',
    description:
      "The view panel&rsquo;s tint, and the accent the action buttons, legend checkboxes and canvas lattice follow through the control chain (shared.tsx:91-100). Unset, the card is untinted and those controls fall back to the kit&rsquo;s default blue.",
  },
  {
    name: "padding",
    type: "PanelPadding",
    default: '"none"',
    description:
      "Panel padding for the view card. Both views set it to `&quot;none&quot;` themselves *after* spreading your bag, so the results carry the inset and this prop only moves the filter bar and view row (MemoryLibrary.tsx:83, KnowledgeMap.tsx:328). The detail card ignores it in favour of `inspectorPadding` (MemoryDetail.tsx:10, 16, 20).",
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: '"rounded-md"',
    description:
      "The view card&rsquo;s radius, and the inspector&rsquo;s too while its own `inspectorCorner` is `&quot;auto&quot;` (KnowledgeExplorer.tsx:113-117, 125).",
  },
  {
    name: "fullHeight",
    type: "boolean",
    default: "false",
    description:
      "Fill a parent that has a height of its own: the root takes the `--full-height` class, the view is given `flexBody` (library) or `fullHeight` (map), and the docked inspector is pinned to the measured height of the view (KnowledgeExplorer.tsx:52, 101-107, 123-124, 128-130). With no defined-height host it stays content-sized, which is what the playground looks like until you switch it on.",
  },
  {
    name: "format",
    type: "ComponentFormat",
    default: '"desktop"',
    description:
      "The map&rsquo;s rung on the theme&rsquo;s shared ladder, forwarded from the explorer (`COMPONENT_FORMATS`, never a private union). `desktop` and `tablet` draw today&rsquo;s composition — canvas plus the legend docked right or below; `mobile` hands the whole card to the map and moves the topic legend into a strip button at the card&rsquo;s bottom edge, which raises a scrolling sheet over the canvas, and its canvas label chips graduate with the card (about 1px of font per 34px of width, clamped to 7–10px) so they stay map furniture at thumb widths (KnowledgeMap.tsx:216-220, 479-481, 491-495, 504). The library is untouched by it; the inspector docks beside the view on `desktop` and `tablet` and always takes the full width on `mobile`, which has no room for a side column (KnowledgeExplorer.tsx:106-110, 124-140).",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Marks the whole workspace busy: both views take it, the library&rsquo;s results go `inert`, and the inspector column is not rendered at all even while a memory is selected, so a busy view is the only story on screen (KnowledgeExplorer.tsx:55, 77, 109, 137, MemoryLibrary.tsx:103-104).",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "Hands every control in both views to the browser&rsquo;s own disabled language — the canvas drops to `tabIndex={-1}` with it and the related-memory buttons stop being buttons (KnowledgeExplorer.tsx:55, 109, 125, KnowledgeMap.tsx:339, MemoryDetail.tsx:41).",
  },
  {
    name: "inspector",
    type: "boolean",
    default: "true",
    description:
      "Whether the detail column exists at all. It is a second grid track rather than an overlay: mounted whenever this is on and the detail region is enabled, but `inert` and collapsed to nothing until a memory is selected, and not rendered at all while `loading` (KnowledgeExplorer.tsx:52, 76-77, 137).",
  },
  {
    name: "inspectorTitle",
    type: "ReactNode",
    default: 'copy("inspector") — "Inspector"',
    description:
      "The heading above the selected record&rsquo;s title. The header can center the record in the built-in map or close the inspector. Centering from the library opens the map. `labels.inspector` changes the title catalog-wide.",
  },
  {
    name: "inspectorWidth",
    type: "number",
    default: "340",
    description:
      "Initial detail column width in CSS pixels, clamped to 180–900 by default. Drag its inner edge or use the keyboard to resize; width does not change the dock/stack breakpoint.",
  },
  { name: "inspectorResizable / inspectorMinWidth / inspectorMaxWidth / onInspectorWidthChange", type: "boolean / number / number / (width: number) => void", default: "false / 180 / 900 / —", description: "Enable the resize handle, set its bounds and observe user changes. The handle appears while docked and supports arrow keys, Home and End." },
  {
    name: "inspectorMinMainWidth",
    type: "number",
    default: "360",
    description:
      "The main component&rsquo;s floor: the column docks while the measured grid width is at least this number of pixels and stacks under the view below it. The inspector&rsquo;s own width plays no part in the comparison (KnowledgeExplorer.tsx:13, 84, 91). Only read while `inspectorStackBelow` is absent.",
  },
  {
    name: "inspectorStackBelow",
    type: "number",
    default: "undefined — fit-derived",
    description:
      "The escape hatch: stack while the measured width is below this many pixels, replacing the floor outright (KnowledgeExplorer.tsx:84, 91). `0` always docks; a number above the workspace&rsquo;s own width always stacks.",
  },
  {
    name: "inspectorTone",
    type: 'SurfaceTone | "auto"',
    default: '"auto"',
    description:
      "The detail card&rsquo;s own tint; `&quot;auto&quot;` follows the view panel&rsquo;s tone and the card&rsquo;s accents follow it from there (KnowledgeExplorer.tsx:113-117, MemoryDetail.tsx:13, 20).",
  },
  {
    name: "inspectorVariant / inspectorPadding / inspectorCorner",
    type: 'SurfaceVariant | "auto" / SurfacePadding | "auto" / SurfaceCorner | "auto"',
    default: '"auto"',
    description:
      "The other three inspector surface overrides, same rule: `&quot;auto&quot;` follows the view panel and any other value pins it (types.ts:405-409, KnowledgeExplorer.tsx:113-117, 125). `inspectorPadding` is the odd one — it is not the Panel inset, which the dock pins to `&quot;none&quot;`, but the inner inset the pinned header, the pinned footer and the body&rsquo;s bottom wear; the scrolling body stays flush against the left and right edges whatever it is.",
  },
  {
    name: "library",
    type: "MemoryScrollProps & MemoryControlsProps & Pick<MemoryLibraryProps, &quot;groupByTopic&quot; | &quot;renderMemory&quot; | &quot;emptyState&quot; | &quot;showSearch&quot; | &quot;showFilterBar&quot;>",
    description:
      "The library view&rsquo;s options in one object: the scroll cap (`maxHeight`), the presentation cap (`limit`), paging (`hasMore`, `onLoadMore`, `loadMode`), which facets and the search field appear (`showFilterBar`, `showSearch`), and whether records run under their topics (`groupByTopic`). Same semantics as `MemoryLibrary`, which the explorer builds for you (KnowledgeExplorer.tsx:123).",
  },
  {
    name: "map",
    type: "KnowledgeMapSurfaceProps",
    description:
      "The map view&rsquo;s options in one object: `height` (or `fullHeight`), `glow`, the camera pill (`showControls`), the hover preview (`hoverHighlight`), the lattice (`grid`, `gridTone`), the legend (`legendPosition`, `showLegend`), the title hairline (`showTitleDivider`), the reveal choreography (`autoRevealSelected`, `autoCenterSelected`, `autoFitOnInspector`) and the camera callback (`onViewportChange`). Its panel surface is the shared one — the explorer&rsquo;s own surface props paint it (types.ts:301-346, KnowledgeExplorer.tsx:124). The map&rsquo;s own `onDiagnostics` is not in this bag, so a workspace cannot hear it: reach for the standalone `KnowledgeMap` when you need it.",
  },
  {
    name: "regions",
    type: "Partial<Record<KnowledgeRegion, boolean>>",
    description:
      "Switch a region out of the document — `library`, `map` or `detail`. Disabling one of the two views also removes the button that would have opened it, which is how a single-view workspace ends up with no switch (types.ts:414, KnowledgeExplorer.tsx:69-71, 123-124).",
  },
  {
    name: "renderRegion",
    type: "Partial<Record<KnowledgeRegion, (context: KnowledgeExplorerContext) => ReactNode>>",
    description:
      "Replace an enabled region with your own markup. Library and map are replaced whole; `detail` is narrower — it owns only the body inside the detail shell, so the panel, the pinned header and the scroll area stay the shell&rsquo;s job; your content sits flush with the left and right edges and the shell&rsquo;s inset closes over it from below (types.ts:415-420).",
  },
  {
    name: "actions",
    type: "MemoryCardAction[]",
    description:
      "Your own row of buttons, on each card and in the inspector: one kit `Button` per entry — you pick `variant`, `size` and `color` — and `label`, `pressed` and `hidden` may each be a function of the record, so one shared array still reads per-card state (types.ts:25-50, shared.tsx:76-90). The card&rsquo;s select button is its body hit target and is not one of these. Omitted or empty, no row renders at all.",
  },
  {
    name: "onDiagnostics / onViewportChange",
    type: "(diagnostics) => void / (viewport) => void",
    description:
      "The map&rsquo;s two reports, neither reachable through the explorer: dropped points (`missing-memory`, `invalid-coordinate`, `duplicate-id`) and the camera on each pan or zoom commit. They exist on the standalone `KnowledgeMap`, which is what you render when a projection needs auditing (KnowledgeMap.tsx:25, 89, types.ts:290).",
  },
];

/** What the explorer forwards into `library={{…}}` — the members this page prints. */
export const LIBRARY_PROPS: PropRow[] = [
  {
    name: "showFilterBar",
    type: "boolean",
    default: "true",
    description:
      "The whole filter section — the search field and the Type, Status and Topic menus together. Off, the library starts at the view row; the query and filters survive the hide (MemoryLibrary.tsx:29, 89; the query and filters keep working — MemoryLibrary.tsx:34-35, 38).",
  },
  {
    name: "showSearch",
    type: "boolean",
    default: "true",
    description:
      "Just the search section, which is the same SearchBar the standalone `MemoryFilterBar` renders; the facet menus stay (MemoryFilterBar.tsx:17-18, 82).",
  },
  {
    name: "groupByTopic",
    type: "boolean",
    default: "true",
    description:
      "Run the results under a heading per topic, in the order the topics first appear; records with no topic land together under the copy table&rsquo;s `ungrouped` word — &quot;Other&quot; in English — and each heading carries its own count (MemoryGrid.tsx:38-45, MemoryCard.tsx:21).",
  },
  {
    name: "maxHeight",
    type: "number | string",
    default: "undefined",
    description:
      "Cap the results body in a scroll area — pixels or any CSS length — while the filter bar, the view row and the count stay pinned above it (MemoryLibrary.tsx:97). Unset, the results grow freely, and infinite paging has no scroller to watch, which is when the Load-more button appears instead (MemoryLibrary.tsx:55-56, 108).",
  },
  {
    name: "limit",
    type: "number",
    default: "undefined",
    description:
      "Bound the presentation, not the data: the visible set is sliced to this many, the count line reads the sliced number, and once it is reached a quiet note says at most how many are shown, read from `kit.knowledge.limitReached` with `{count}` filled in (MemoryLibrary.tsx:42-43, 79, 94).",
  },
];

/** What the explorer forwards into `map={{…}}` — the members this page prints. */
export const MAP_PROPS: PropRow[] = [
  {
    name: "height",
    type: "number",
    default: "360",
    description:
      "The canvas box in CSS pixels; `fullHeight` overrides it when the explorer is stretched (KnowledgeMap.tsx:24, 336 — the box never goes under 120px).",
  },
  {
    name: "minHeight",
    type: "number | string",
    description:
      "The floor under the canvas box: a number lifts a smaller `height` and floors a smaller `fullHeight` parent, while a CSS length rides on the box's own `min-height`, so percent and viewport floors work without the kit measuring them (KnowledgeMap.tsx:54-57, 390 — the box still never goes under 120px).",
  },
  {
    name: "legendPosition",
    type: '"auto" | "right" | "bottom"',
    default: '"auto"',
    description:
      "Where the topic legend sits — right when there is room for a column, below otherwise. The legend is a real `fieldset` with the topic copy as its `legend`, one checkbox per cluster and a tri-state Select all, all inside a ScrollArea capped to the card (KnowledgeMap.tsx:69-78, 315-325).",
  },
  {
    name: "legendMaxHeight",
    type: "number | string",
    default: "unset — the kit's own cap",
    description:
      "The ceiling the legend box obeys — pixels, or any CSS length; a percentage resolves against the map's measured layout box, so `\"20%\"` stops eighteen topics from towering over the canvas until the map itself barely shows. The docked column and the mobile sheet keep one contract (KnowledgeMap.tsx:112-122, 432-444).",
  },
  {
    name: "showLegend",
    type: "boolean",
    default: "true",
    description:
      "Whether the legend renders at all. The topic filter still applies while it is hidden, so a consumer that hides it owns its own control for it (KnowledgeMap.tsx:125, 139, 315).",
  },
  {
    name: "showControls",
    type: "boolean",
    default: "true",
    description:
      "The camera pill at the card&rsquo;s corner — fit, the two zoom steps, the percent readout (which is a span, not a button) and a reset that also clears the selection. With `onShowLibrary` the way back to the library joins the same pill (KnowledgeMap.tsx:375-385).",
  },
  {
    name: "hoverHighlight",
    type: "boolean",
    default: "true",
    description:
      "The passive hover preview: the point under the pointer gets a cluster-tone rim, its title and full opacity. It never selects and fires nothing (KnowledgeMap.tsx:46, 336, 352-358).",
  },
  {
    name: "showLabels",
    type: "boolean",
    default: "true",
    description:
      "The canvas label playbook, the same one the network graph&rsquo;s labels use: cluster names and the selected or hovered point&rsquo;s title paint as themed chips that follow the card&rsquo;s surface in either theme, walk around every dot &mdash; rims included &mdash; and never cover one; long titles ellipsize until you zoom (KnowledgeMap.tsx, `common/labels`).",
  },
  {
    name: "autoRevealSelected",
    type: "boolean",
    default: "true",
    description:
      "Ease the canvas so a selected point is in view — by the shortest pan, or centered with `autoCenterSelected` — and honour `prefers-reduced-motion` (KnowledgeMap.tsx:25, 264-274 — and `prefers-reduced-motion` collapses the wait to nothing, KnowledgeMap.tsx:211, 268-272).",
  },
  {
    name: "autoCenterSelected",
    type: "boolean",
    default: "true",
    description:
      "Center the reveal instead of panning by the minimum needed; only means anything together with `autoRevealSelected` (KnowledgeMap.tsx:25, 270-271).",
  },
  {
    name: "autoFitOnInspector",
    type: "boolean",
    default: "false",
    description:
      "Also animate a fit before the reveal when the selection opens the inspector — it changes the zoom, so it is opt-in (KnowledgeMap.tsx:25, 265, 270).",
  },
  {
    name: "showTitleDivider",
    type: "boolean",
    default: "false",
    description:
      "The hairline between the map title and the canvas; off, the elevated panel&rsquo;s own edge is the separation (KnowledgeMap.tsx:24, 331).",
  },
  {
    name: "grid",
    type: 'boolean | Pick<GridBackgroundProps, "pattern" | "size" | "lineColor" | "dotSize" | "shimmer" | "opacity" | "fade" | "fadeStart">',
    default: "true",
    description:
      "The decorative lattice behind the canvas. `false` hides it; an object overrides `GridBackground` — `pattern: &quot;grid&quot;` for lines, `size` for the lattice step, `dotSize` for the dot radius, `shimmer: true` to animate the dots (dots only), `opacity` for the whole layer, and `fade` with `fadeStart` for the edge mask. `lineColor` pins the hue over `gridTone`. It is decoration and never carries a selection state (KnowledgeMap.tsx:24, 336-337).",
  },
  {
    name: "gridTone",
    type: 'TrueColor | "auto"',
    default: '"auto"',
    description:
      "The lattice&rsquo;s hue: `&quot;auto&quot;` follows the card&rsquo;s control-chain accent, and an untinted card falls back to the kit&rsquo;s default blue (KnowledgeMap.tsx:37, 336, shared.tsx:91-100).",
  },
  {
    name: "glow",
    type: "boolean",
    default: "true",
    description:
      "The soft cluster halos painted under each cluster&rsquo;s centre — decoration, never a state (KnowledgeMap.tsx:119-124). What `prefers-reduced-motion` skips is the camera easing, not the paint (KnowledgeMap.tsx:211, 268-272).",
  },
  {
    name: "size / controlsTone",
    type: "ControlSize / TrueColor | &quot;auto&quot;",
    default: '"sm" / "auto"',
    description:
      "The scale and tint the map&rsquo;s own controls wear; `&quot;auto&quot;` follows the hosting card (KnowledgeMap.tsx:26, 318-322, shared.tsx:91-100).",
  },
  {
    name: "onViewportChange",
    type: "(viewport: KnowledgeMapViewport) => void",
    description:
      "The camera callback the bag forwards to the map: it fires on every pan/zoom commit, so a workspace hears the inspector&rsquo;s Center action move the camera without reaching for the standalone map (KnowledgeMap.tsx:170).",
  },
];
