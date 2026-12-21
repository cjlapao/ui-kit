/**
 * The Knowledge Explorer playground's single description: the controls column,
 * the values the preview renders and the source the Code view prints all come
 * from this one list.
 *
 * Three of the printed attributes are objects rather than single props —
 * `library={{…}}`, `map={{…}}` and `defaultFilters={{…}}` — because the
 * component takes its options in nested bags. Each of those is assembled from
 * the fields that feed it, and each member honours its own `when`, so a control
 * the reader cannot see never leaves a line in the snippet.
 */
import { COMPONENT_FORMATS } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground";
import {
  ACTIONS_SOURCE,
  COPY,
  SELECTABLE_IDS,
  gridSettings,
  fleetNote,
  memoriesLiteral,
  pointsLiteral,
  relationshipsLiteral,
} from "./knowledgeExplorerFixture";

/* --------------------------------------------------------------- predicates */

const atLibrary = (state: PlaygroundState): boolean =>
  state.view !== "map" && !isBusy(state);
const atMap = (state: PlaygroundState): boolean => state.view === "map" && !isBusy(state);
const isBusy = (state: PlaygroundState): boolean => state.loading === true;
const showsInspector = (state: PlaygroundState): boolean =>
  state.inspector !== false && !isBusy(state) && state.selected !== "none";
const docked = (state: PlaygroundState): boolean =>
  state.inspector !== false && !isBusy(state) && (state.dock ?? "auto") === "auto";

/* The lattice: one bag of `GridBackground` settings behind the canvas, so the
 * levers below stand or fall together with it. The dot knobs belong to the dots
 * — `GridBackground` ignores them on lines — and the fade start belongs to a
 * fade that actually exists. */
const lattice = (state: PlaygroundState): boolean =>
  atMap(state) && (state.gridPattern ?? "dots") !== "none";
const dots = (state: PlaygroundState): boolean =>
  lattice(state) && (state.gridPattern ?? "dots") !== "grid";
const faded = (state: PlaygroundState): boolean =>
  lattice(state) && (state.gridFade ?? "radial") !== "none";

/* -------------------------------------------------------------------- fields */

const KIND_VALUES = ["lesson", "decision", "convention", "pitfall", "code", "documentation"];
const STATUS_VALUES = ["active", "needs-review", "superseded", "archived"];
const HUES = ["blue", "violet", "emerald", "amber"];

const option = (value: string, label?: string) => ({ value, label: label ?? value });

export const KNOWLEDGE_EXPLORER_FIELDS: PlaygroundField[] = [
  /* --- what the workspace holds ------------------------------------------ */
  {
    kind: "choice",
    id: "dataset",
    label: "Which memories",
    group: "fleet",
    prop: null,
    default: "team",
    options: [
      option("team", "Team · 8 records, projected"),
      option("broad", "Broad · 14 records, 5 topics"),
      option("thin", "Thin · 4 records, unprojected"),
      option("empty", "Empty · nothing yet"),
    ],
  },
  {
    kind: "choice",
    id: "view",
    label: "View the page opens on",
    group: "fleet",
    prop: null,
    default: "library",
    options: [option("library", "Library"), option("map", "Map")],
  },
  {
    kind: "choice",
    id: "selected",
    label: "Memory the page starts on",
    group: "fleet",
    prop: null,
    default: "refresh",
    when: (state) => state.dataset !== "empty",
    options: [option("none", "None — the inspector stays shut"), ...SELECTABLE_IDS.map((id) => option(id, id))],
  },
  {
    kind: "text",
    id: "query",
    label: "Search term the page seeds",
    group: "fleet",
    prop: "defaultQuery",
    default: "",
    placeholder: "Empty — the field starts blank",
  },
  {
    kind: "choice",
    id: "filterKind",
    label: "Type filter",
    group: "fleet",
    prop: null,
    default: "none",
    options: [option("none", "All types"), ...KIND_VALUES.map((value) => option(value))],
  },
  {
    kind: "choice",
    id: "filterStatus",
    label: "Status filter",
    group: "fleet",
    prop: null,
    default: "none",
    options: [option("none", "All statuses"), ...STATUS_VALUES.map((value) => option(value))],
  },
  { kind: "toggle", id: "loading", label: "Loading", group: "fleet", prop: "loading", default: false },
  { kind: "toggle", id: "disabled", label: "Disabled", group: "fleet", prop: "disabled", default: false },
  {
    kind: "toggle",
    id: "withActions",
    label: "The page's own action row",
    group: "fleet",
    prop: null,
    default: false,
  },

  /* --- the card the view sits in ----------------------------------------- */
  {
    kind: "choice",
    id: "variant",
    label: "Panel variant",
    group: "card",
    prop: "variant",
    default: "elevated",
    options: [option("elevated"), option("outlined"), option("subtle"), option("tonal"), option("glass")],
  },
  {
    kind: "choice",
    id: "tone",
    label: "Panel tone",
    group: "card",
    prop: "tone",
    default: "auto",
    options: [option("auto", `Auto — ${COPY.library} floors to blue`), option("none", "None — untinted"), ...HUES.map((value) => option(value))],
  },
  {
    kind: "choice",
    id: "padding",
    label: "Panel padding",
    group: "card",
    prop: "padding",
    default: "none",
    options: [option("none"), option("xs"), option("sm"), option("md"), option("lg")],
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corner",
    group: "card",
    prop: "corner",
    default: "auto",
    options: [option("auto"), option("none"), option("rounded"), option("rounded-md"), option("rounded-lg")],
  },
  {
    kind: "toggle",
    id: "fullHeight",
    label: "Fill the host's height",
    group: "card",
    prop: "fullHeight",
    default: false,
  },

  /* --- the library view -------------------------------------------------- */
  {
    kind: "toggle",
    id: "showFilterBar",
    label: "Filter bar",
    group: "library",
    prop: null,
    default: true,
    when: atLibrary,
  },
  {
    kind: "toggle",
    id: "showSearch",
    label: "Search field",
    group: "library",
    prop: null,
    default: true,
    when: (state) => atLibrary(state) && state.showFilterBar !== false,
  },
  {
    kind: "toggle",
    id: "groupByTopic",
    label: "Group under topics",
    group: "library",
    prop: null,
    default: true,
    when: atLibrary,
  },
  {
    kind: "number",
    id: "maxHeight",
    label: "Scroll the results at (px, 0 grows)",
    group: "library",
    prop: null,
    default: 0,
    min: 0,
    max: 640,
    step: 20,
    when: atLibrary,
  },
  {
    kind: "number",
    id: "limit",
    label: "Show at most (0 for all)",
    group: "library",
    prop: null,
    default: 0,
    min: 0,
    max: 14,
    step: 1,
    when: atLibrary,
  },

  /* --- the map view ------------------------------------------------------ */
  {
    kind: "choice",
    id: "format",
    label: "Format",
    group: "map",
    prop: null,
    default: "desktop",
    // The shared ladder itself, so the playground cannot drift from the
    // rungs `COMPONENT_FORMATS` names.
    options: COMPONENT_FORMATS.map((value) => option(value)),
    when: atMap,
  },
  {
    kind: "choice",
    id: "legendPosition",
    label: "Legend position",
    group: "map",
    prop: null,
    default: "auto",
    options: [option("auto"), option("right"), option("bottom")],
    when: atMap,
  },
  {
    kind: "toggle",
    id: "showLegend",
    label: "Topic legend",
    group: "map",
    prop: null,
    default: true,
    when: atMap,
  },
  {
    kind: "toggle",
    id: "showControls",
    label: "Camera pill",
    group: "map",
    prop: null,
    default: true,
    when: atMap,
  },
  {
    kind: "toggle",
    id: "hoverHighlight",
    label: "Hover preview",
    group: "map",
    prop: null,
    default: true,
    when: atMap,
  },
  {
    kind: "toggle",
    id: "showLabels",
    label: "Canvas labels",
    group: "map",
    prop: null,
    default: true,
    when: atMap,
  },
  {
    kind: "toggle",
    id: "autoRevealSelected",
    label: "Pan to the selected point",
    group: "map",
    prop: null,
    default: true,
    when: atMap,
  },
  {
    kind: "toggle",
    id: "showTitleDivider",
    label: "Rule under the title",
    group: "map",
    prop: null,
    default: false,
    when: atMap,
  },
  {
    kind: "number",
    id: "mapHeight",
    label: "Canvas height (px)",
    group: "map",
    prop: null,
    default: 360,
    min: 120,
    max: 640,
    step: 20,
    when: atMap,
  },
  {
    kind: "number",
    id: "mapMinHeight",
    label: "Canvas floor (px, 0 off)",
    group: "map",
    prop: null,
    default: 0,
    min: 0,
    max: 640,
    step: 20,
    when: atMap,
  },
  {
    kind: "number",
    id: "legendMaxHeight",
    label: "Legend ceiling (px, 0 is the kit's cap)",
    group: "map",
    prop: null,
    default: 0,
    min: 0,
    max: 480,
    step: 20,
    when: atMap,
  },
  {
    kind: "choice",
    id: "gridPattern",
    label: "Lattice",
    group: "map",
    prop: null,
    default: "dots",
    options: [option("dots"), option("grid"), option("none", "None — plain canvas")],
    when: atMap,
  },
  {
    kind: "number",
    id: "gridSize",
    label: "Grid step",
    group: "map",
    prop: null,
    default: 32,
    min: 12,
    max: 80,
    step: 1,
    when: lattice,
  },
  {
    kind: "number",
    id: "gridDotSize",
    label: "Dot size",
    group: "map",
    prop: null,
    default: 1.5,
    min: 0.5,
    max: 8,
    step: 0.25,
    when: dots,
  },
  {
    kind: "toggle",
    id: "gridShimmer",
    label: "Shimmer the dots",
    group: "map",
    prop: null,
    default: false,
    when: dots,
  },
  {
    kind: "number",
    id: "gridOpacity",
    label: "Lattice opacity",
    group: "map",
    prop: null,
    default: 35,
    min: 0,
    max: 100,
    step: 5,
    when: lattice,
  },
  {
    kind: "choice",
    id: "gridFade",
    label: "Fade the lattice",
    group: "map",
    prop: null,
    default: "radial",
    when: lattice,
    options: [
      option("none", "Nowhere"),
      option("radial", "From the centre"),
      option("vertical", "From the top"),
    ],
  },
  {
    kind: "number",
    id: "gridFadeStart",
    label: "Fade starts at",
    group: "map",
    prop: null,
    default: 15,
    min: 0,
    max: 85,
    step: 5,
    when: faded,
  },
  {
    kind: "choice",
    id: "gridTone",
    label: "Lattice hue",
    group: "map",
    prop: null,
    default: "auto",
    options: [option("auto", "Auto — the card's accent"), ...HUES.map((value) => option(value))],
    when: lattice,
  },

  /* --- the inspector column ---------------------------------------------- */
  {
    kind: "toggle",
    id: "inspector",
    label: "Inspector column",
    group: "inspector",
    prop: "inspector",
    default: true,
  },
  {
    kind: "text",
    id: "inspectorTitle",
    label: "Inspector eyebrow",
    group: "inspector",
    prop: "inspectorTitle",
    default: COPY.inspector,
    when: showsInspector,
    // An emptied box is the reader asking for the component's own word, which is
    // what the stage hands it too — so nothing prints, rather than `=""`. The
    // emitter's own "silent at the documented default" rule is repeated here,
    // because `emit` replaces it rather than wrapping it.
    emit: (value) => {
      if (typeof value !== "string") return null;
      const text = value.trim();
      if (!text || text === COPY.inspector) return null;
      return `inspectorTitle=${JSON.stringify(value)}`;
    },
  },
  {
    kind: "toggle",
    id: "inspectorResizable",
    label: "Resize inspector",
    group: "inspector",
    prop: "inspectorResizable",
    default: false,
    when: (state) => state.inspector !== false && !isBusy(state),
  },
  {
    kind: "number",
    id: "inspectorWidth",
    label: "Column width (px)",
    group: "inspector",
    prop: "inspectorWidth",
    default: 340,
    min: 180,
    max: 900,
    step: 10,
    when: (state) => state.inspector !== false && !isBusy(state),
  },
  {
    kind: "number",
    id: "inspectorMinMainWidth",
    label: "Dock floor — main column (px)",
    group: "inspector",
    prop: "inspectorMinMainWidth",
    default: 360,
    min: 240,
    max: 900,
    step: 10,
    when: docked,
  },
  {
    kind: "choice",
    id: "dock",
    label: "Dock or stack",
    group: "inspector",
    prop: null,
    default: "auto",
    options: [
      option("auto", "Auto — measured"),
      option("always-dock", "Always dock beside the view"),
      option("always-stack", "Always stack under the view"),
    ],
    when: (state) => state.inspector !== false && !isBusy(state),
    emit: (value) =>
      value === "always-dock"
        ? "inspectorStackBelow={0}"
        : value === "always-stack"
          ? "inspectorStackBelow={1200}"
          : null,
  },
  {
    kind: "number",
    id: "stageWidth",
    label: "Width the browser reports (px)",
    group: "inspector",
    prop: null,
    default: 720,
    min: 240,
    max: 1200,
    step: 20,
    when: docked,
  },
  {
    kind: "choice",
    id: "inspectorTone",
    label: "Inspector tone",
    group: "inspector",
    prop: "inspectorTone",
    default: "auto",
    options: [option("auto", "Auto — follows the view"), option("none", "None — untinted"), ...HUES.map((value) => option(value))],
    when: (state) => state.inspector !== false && !isBusy(state),
  },
  {
    kind: "choice",
    id: "inspectorPadding",
    label: "Inspector inset",
    group: "inspector",
    prop: "inspectorPadding",
    default: "auto",
    options: [option("auto", "Auto — the kit's sm"), option("none"), option("xs"), option("sm"), option("md"), option("lg"), option("xl")],
    when: (state) => state.inspector !== false && !isBusy(state),
  },
];

const byId = new Map(KNOWLEDGE_EXPLORER_FIELDS.map((field) => [field.id, field]));

/** A field's `when`, applied outside the controls column too — the hand-built
 * object attributes ask it before adding their own member. */
const shown = (id: string, state: PlaygroundState): boolean => {
  const when = byId.get(id)?.when;
  return when ? when(state) : true;
};

/* ---------------------------------------------------------- group structure */

export const knowledgeExplorerConfig = {
  groups: [
    { id: "fleet", title: "What the workspace holds", defaultOpen: true },
    { id: "card", title: "The card the view sits in" },
    { id: "library", title: "The library view" },
    { id: "map", title: "The map view" },
    { id: "inspector", title: "The inspector column" },
  ],
  fields: KNOWLEDGE_EXPLORER_FIELDS,
};

/* -------------------------------------------------------------- attribute sets */

/* The flat props the emitter prints on its own. The merged `library`, `map` and
 * `defaultFilters` objects, and the controlled `view`/`selectedId` pair the page
 * holds, are assembled by hand below — each still asking its field's `when`. */
const PRIMARY: PlaygroundField[] = [byId.get("query")!];

const SURFACE: PlaygroundField[] = ["loading", "disabled", "variant", "tone", "padding", "corner", "fullHeight"]
  .map((id) => byId.get(id)!)
  .filter(Boolean);

const INSPECTOR_PROPS: PlaygroundField[] = [
  "inspector",
  "inspectorTitle",
  "inspectorWidth",
  "inspectorResizable",
  "inspectorMinMainWidth",
  "dock",
  "inspectorTone",
  "inspectorPadding",
]
  .map((id) => byId.get(id)!)
  .filter(Boolean);

const literal = (value: string | number | boolean): string =>
  typeof value === "string" ? JSON.stringify(value) : String(value);

/** `defaultFilters={{ kind: ["lesson"] }}` from the two facet controls. */
export const filtersAttribute = (state: PlaygroundState): string | null => {
  const entries: string[] = [];
  if (shown("filterKind", state) && state.filterKind && state.filterKind !== "none") {
    entries.push(`kind: [${literal(String(state.filterKind))}]`);
  }
  if (shown("filterStatus", state) && state.filterStatus && state.filterStatus !== "none") {
    entries.push(`status: [${literal(String(state.filterStatus))}]`);
  }
  return entries.length ? `{{ ${entries.join(", ")} }}` : null;
};

/** `library={{ … }}`, assembled from the library fields the reader can see. */
export const libraryAttribute = (state: PlaygroundState): string | null => {
  const entries: string[] = [];
  if (shown("showFilterBar", state) && state.showFilterBar === false)
    entries.push("showFilterBar: false");
  if (shown("showSearch", state) && state.showSearch === false) entries.push("showSearch: false");
  if (shown("groupByTopic", state) && state.groupByTopic === false)
    entries.push("groupByTopic: false");
  if (shown("maxHeight", state) && typeof state.maxHeight === "number" && state.maxHeight > 0)
    entries.push(`maxHeight: ${state.maxHeight}`);
  if (shown("limit", state) && typeof state.limit === "number" && state.limit > 0)
    entries.push(`limit: ${state.limit}`);
  return entries.length ? `{{ ${entries.join(", ")} }}` : null;
};

/** `map={{ … }}`, including the lattice object the lattice controls build. */
export const mapAttribute = (state: PlaygroundState): string | null => {
  const entries: string[] = [];
  if (shown("legendPosition", state) && state.legendPosition && state.legendPosition !== "auto")
    entries.push(`legendPosition: ${literal(String(state.legendPosition))}`);
  if (shown("showLegend", state) && state.showLegend === false) entries.push("showLegend: false");
  if (shown("showControls", state) && state.showControls === false)
    entries.push("showControls: false");
  if (shown("hoverHighlight", state) && state.hoverHighlight === false)
    entries.push("hoverHighlight: false");
  if (shown("showLabels", state) && state.showLabels === false)
    entries.push("showLabels: false");
  if (shown("autoRevealSelected", state) && state.autoRevealSelected === false)
    entries.push("autoRevealSelected: false");
  if (shown("showTitleDivider", state) && state.showTitleDivider === true)
    entries.push("showTitleDivider: true");
  if (shown("mapHeight", state) && typeof state.mapHeight === "number" && state.mapHeight !== 360)
    entries.push(`height: ${state.mapHeight}`);
  if (shown("mapMinHeight", state) && typeof state.mapMinHeight === "number" && state.mapMinHeight > 0)
    entries.push(`minHeight: ${state.mapMinHeight}`);
  if (shown("legendMaxHeight", state) && typeof state.legendMaxHeight === "number" && state.legendMaxHeight > 0)
    entries.push(`legendMaxHeight: ${state.legendMaxHeight}`);
  if (shown("gridTone", state) && state.gridTone && state.gridTone !== "auto")
    entries.push(`gridTone: ${literal(String(state.gridTone))}`);
  const pattern = state.gridPattern ?? "dots";
  if (shown("gridPattern", state)) {
    if (pattern === "none") entries.push("grid: false");
    else {
      // The same object the preview renders, printed key by key in the order
      // `GridBackground` takes them — only members the reader actually moved.
      const settings = gridSettings(state);
      if (settings) {
        const grid: string[] = [];
        if (settings.pattern) grid.push(`pattern: ${literal(settings.pattern)}`);
        if (settings.size !== undefined) grid.push(`size: ${settings.size}`);
        if (settings.dotSize !== undefined) grid.push(`dotSize: ${settings.dotSize}`);
        if (settings.shimmer) grid.push("shimmer: true");
        if (settings.opacity !== undefined) grid.push(`opacity: ${settings.opacity}`);
        if (settings.fade) grid.push(`fade: ${literal(settings.fade)}`);
        if (settings.fadeStart !== undefined) grid.push(`fadeStart: ${settings.fadeStart}`);
        if (grid.length) entries.push(`grid: { ${grid.join(", ")} }`);
      }
    }
  }
  return entries.length ? `{{ ${entries.join(", ")} }}` : null;
};

/* -------------------------------------------------------------------- builder */
export const knowledgeExplorerCode = ({ state, h }: PlaygroundCodeContext): string => {
  const dataset = String(state.dataset ?? "team");
  const projected = dataset !== "thin" && dataset !== "empty";
  const hasEdges = dataset === "team" || dataset === "broad";
  const wantsActions = shown("withActions", state) && state.withActions === true;
  const filters = filtersAttribute(state);
  const library = libraryAttribute(state);
  const map = mapAttribute(state);
  // The explorer's own prop, not a bag member: only off the documented
  // default does it earn a line, and only while the map view shows it.
  const formatAttr = shown("format", state) && state.format && state.format !== "desktop"
    ? `format=${literal(String(state.format))}`
    : null;
  const seed = state.selected === "none" || dataset === "empty" ? null : state.selected ?? "refresh";

  const attributes = [
    "memories={MEMORIES}",
    ...(projected ? ["points={POINTS}"] : []),
    ...(hasEdges ? ["relationships={RELATIONSHIPS}"] : []),
    "view={view}",
    "onViewChange={setView}",
    "selectedId={selected}",
    "onSelectionChange={setSelected}",
    ...h.props({ fields: PRIMARY }),
    ...(filters ? [`defaultFilters=${filters}`] : []),
    ...h.props({ fields: SURFACE }),
    ...(formatAttr ? [formatAttr] : []),
    ...(library ? [`library=${library}`] : []),
    ...(map ? [`map=${map}`] : []),
    ...h.props({ fields: INSPECTOR_PROPS }),
    ...(wantsActions ? ["actions={ACTIONS}"] : []),
  ];

  const typeImports = ["KnowledgeExplorerView", "MemoryRecord"];
  if (projected) typeImports.push("KnowledgePoint");
  if (hasEdges) typeImports.push("KnowledgeRelationship");
  if (wantsActions) typeImports.push("MemoryCardAction");

  const decls = [
    `// ${fleetNote(state)}\nconst MEMORIES: MemoryRecord[] = ${memoriesLiteral(state)};`,
    ...(projected
      ? [
          "// Where the map places each point. Omit `points` and the kit arranges them by topic instead.\n" +
            `const POINTS: KnowledgePoint[] = ${pointsLiteral(state)};`,
        ]
      : []),
    ...(hasEdges
      ? [`const RELATIONSHIPS: KnowledgeRelationship[] = ${relationshipsLiteral(state)};`]
      : []),
  ];

  const hooks = [
    `const [view, setView] = useState<KnowledgeExplorerView>(${JSON.stringify(
      String(state.view ?? "library"),
    )});`,
    `const [selected, setSelected] = useState<string | null>(${
      seed === null ? "null" : JSON.stringify(String(seed))
    });`,
  ];

  const explorer = h.indent(h.element("KnowledgeExplorer", attributes, 0), wantsActions ? 4 : 2);

  const body = [
    ...hooks,
    ...(wantsActions
      ? [
          "const [told, setTold] = useState<string | null>(null);",
          "const tell = (id: string) => setTold(id);",
          `const ACTIONS: MemoryCardAction[] = ${ACTIONS_SOURCE};`,
          "",
          "return (",
          "  <>",
          explorer,
          '    <p>{told ? `Last action on ${told}` : "Nothing actioned yet."}</p>',
          "  </>",
          ");",
        ]
      : ["", "return (", explorer, ");"]),
  ].join("\n");

  return [
    'import { KnowledgeExplorer } from "@cjlapao/ui-kit";',
    `import type { ${typeImports.join(", ")} } from "@cjlapao/ui-kit";`,
    'import { useState } from "react";',
    "",
    ...decls,
    "",
    "export default function WorkspaceDemo() {",
    h.indent(body, 2),
    "}",
    "",
  ].join("\n");
};
