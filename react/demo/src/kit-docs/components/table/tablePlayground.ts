import type {
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { PlaygroundCodeContext } from "../../shared/playground/schema";
import {
  LATER,
  STATUS_LABELS_SOURCE,
  WIDE_ROW_TYPE_SOURCE,
  WIDE_SOURCE,
  columnIds,
  fleetOf,
  GROUPABLE_IDS,
  rowsLiteral,
  rowsNote,
  columnsLiteral,
} from "./tableFixture";

/* ──────────────────────────────────────────────────────────────────────────────────
 * One config for the whole table page: the controls, what the preview renders and
 * what the Code view prints all read these fields, so a control cannot be added that
 * the snippet does not know about.
 *
 * Every `default` is the value `Table` itself ships with, read from the destructuring
 * near the top of react/src/components/Table.tsx: `variant` "outlined", `density`
 * "default", `hoverable` true, `loaderType` "spinner", `skeletonRows` 6,
 * `showGroupHeader` true, `defaultGroupExpanded` true, `headerTitle` "". The optional
 * strings and numbers open empty or at zero because the component holds no value for
 * them at all: an untouched control prints no attribute and the preview receives none.
 *
 * Six fields are the deliberate exception — the caption, the five that make the
 * command bar a command bar, and the wide ledger. They open *on*, because a reader
 * who has not touched a control should be looking at the table this component is
 * actually for rather than a bare grid. `docDefault` carries the component's own
 * value through that, since the snippet is the diff against `docDefault`: the bar
 * prints because the card shows it, and drops out of both together when switched off.
 * ────────────────────────────────────────────────────────────────────────────── */

/** Whether the stage is drawing the twelve-column ledger. On unless switched off. */
export const wideTableOf = (state: PlaygroundState): boolean => state.wideTable !== false;

const option = (value: string, label?: string) => ({ value, label: label ?? value });

const SURFACES = [
  "outlined",
  "elevated",
  "subtle",
  "tonal",
  "default",
  "glass",
  "simple",
  "liquid-glass",
  "none",
];

const HUES = [
  "blue",
  "violet",
  "emerald",
  "amber",
  "rose",
  "cyan",
  "orange",
  "teal",
  "slate",
  "gray",
  "zinc",
  "stone",
];

const CORNERS = ["auto", "none", "rounded", "rounded-sm", "rounded-md", "rounded-lg", "rounded-xl"];

/* The attributes whose value is an object, a node or a function. Written once here and
 * read by both the preview and the Code view, so the two cannot drift apart. */
const HIGHLIGHT_ATTR = 'rowHighlight={(row) => row.status === "degraded"}';
const ROW_CLASS_ATTR = 'rowClassName={(row) => (row.status === "paused" ? "opacity-60" : "")}';
const VISIBILITY_ATTR =
  "columnVisibility={{ service: true, owner: true, region: true, channel: false, uptime: true, status: true }}";
const WIDTHS_ATTR = "columnWidths={{ service: 260 }}";
const FOOTER_ATTR =
  'footer={<p className="text-xs text-neutral-500">Uptime is measured over the last 30 days.</p>}';
const HEADER_ACTIONS_ATTR = "headerActions={<DeployButton />}";
const SELECTED_ATTR = "selectedItems={selected}";
const ROW_KEY_ATTR = "rowKey={(row) => row.id}";
const ROW_CLICK_ATTR = "onRowClick={chooseRow}";

const isBusy = (state: PlaygroundState): boolean => state.loading === true;
const hasPanel = (state: PlaygroundState): boolean => state.panelItem === true;
const isPaged = (state: PlaygroundState): boolean => state.pagination === true;
const isScrolling = (state: PlaygroundState): boolean => state.infiniteScroll === true;
const isSorted = (state: PlaygroundState): boolean =>
  (state.defaultSort ?? "none") !== "none" && !isBusy(state);
const isGrouped = (state: PlaygroundState): boolean =>
  (state.groupBy ?? "none") !== "none" || (state.defaultGroupBy ?? "none") !== "none";

export const TABLE_FIELDS: PlaygroundField[] = [
  /* --- what the table holds ---------------------------------------------- */
  {
    kind: "choice",
    id: "dataset",
    label: "Rows",
    group: "rows",
    prop: null,
    default: "ledger",
    options: [
      option("ledger", "The ledger — 24 services"),
      option("handful", "A handful — 3"),
      option("none", "None — the empty state"),
    ],
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "selection",
    label: "Wash the chosen rows",
    group: "rows",
    prop: null,
    default: false,
    emit: (value) => (value === true ? SELECTED_ATTR : null),
  },
  {
    kind: "toggle",
    id: "rowClick",
    label: "Let a row be clicked",
    group: "rows",
    prop: null,
    default: false,
    emit: (value) => (value === true ? ROW_CLICK_ATTR : null),
  },
  {
    kind: "toggle",
    id: "rowHighlight",
    label: "Mark the rows that changed",
    group: "rows",
    prop: null,
    default: false,
    emit: (value) => (value === true ? HIGHLIGHT_ATTR : null),
  },
  {
    kind: "toggle",
    id: "rowClassName",
    label: "Quiet the paused rows",
    group: "rows",
    prop: null,
    default: false,
    emit: (value) => (value === true ? ROW_CLASS_ATTR : null),
  },
  {
    kind: "toggle",
    id: "hideChannel",
    label: "Start with Channel hidden",
    group: "rows",
    prop: null,
    default: false,
    emit: (value) => (value === true ? VISIBILITY_ATTR : null),
  },
  {
    kind: "toggle",
    id: "columnWidths",
    label: "Give Service a starting width",
    group: "rows",
    prop: null,
    default: false,
    emit: (value) => (value === true ? WIDTHS_ATTR : null),
  },

  /* --- the card it sits in ----------------------------------------------- */
  {
    kind: "choice",
    id: "variant",
    label: "Surface",
    group: "surface",
    prop: "variant",
    default: "outlined",
    options: SURFACES.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "tone",
    label: "Tone",
    group: "surface",
    prop: "tone",
    default: "none",
    options: [option("none", "None — untinted header"), ...HUES.map((value) => option(value))],
  },
  {
    kind: "choice",
    id: "color",
    label: "Control accent",
    group: "surface",
    prop: "color",
    default: "auto",
    options: [option("auto", "Auto — follows the tone"), ...HUES.map((value) => option(value))],
  },
  {
    kind: "choice",
    id: "density",
    label: "Density",
    group: "surface",
    prop: "density",
    default: "default",
    options: [option("default"), option("compact"), option("minimal")],
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corner",
    group: "surface",
    prop: "corner",
    default: "auto",
    options: CORNERS.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "panelVariant",
    label: "Menu surface",
    group: "surface",
    prop: "panelVariant",
    default: "auto",
    options: [option("auto", "Auto — follows the table"), ...SURFACES.map((value) => option(value))],
  },
  {
    kind: "choice",
    id: "panelTone",
    label: "Menu tone",
    group: "surface",
    prop: "panelTone",
    default: "auto",
    options: [
      option("auto", "Auto — follows the table"),
      option("none"),
      ...HUES.map((value) => option(value)),
    ],
  },
  {
    kind: "choice",
    id: "panelCorner",
    label: "Menu corner",
    group: "surface",
    prop: "panelCorner",
    default: "auto",
    options: CORNERS.map((value) => option(value)),
  },
  { kind: "toggle", id: "striped", label: "Zebra the rows", group: "surface", prop: "striped", default: false },
  { kind: "toggle", id: "bordered", label: "Draw the grid", group: "surface", prop: "bordered", default: false },
  {
    kind: "toggle",
    id: "noBorders",
    label: "Drop every internal rule",
    group: "surface",
    prop: "noBorders",
    default: false,
  },
  {
    kind: "toggle",
    id: "hoverable",
    label: "Fill a row under the pointer",
    group: "surface",
    prop: "hoverable",
    default: true,
  },
  {
    kind: "toggle",
    id: "stickyHeader",
    label: "Pin the header row",
    group: "surface",
    prop: "stickyHeader",
    default: false,
  },
  {
    kind: "toggle",
    id: "stickyActions",
    label: "Pin the last column",
    group: "surface",
    prop: "stickyActions",
    default: false,
  },
  {
    kind: "toggle",
    id: "raisedSurface",
    label: "Raise the card off the page",
    group: "surface",
    prop: "raisedSurface",
    default: false,
  },

  /* --- the header bar ---------------------------------------------------- */
  {
    kind: "text",
    id: "headerTitle",
    label: "Caption",
    group: "toolbar",
    prop: "headerTitle",
    // On because a command bar with nothing in it is not a command bar. `docDefault`
    // stays the component's own — the snippet is the diff against *that*, so the bar
    // the reader sees on the card is a bar the snippet prints, and clearing the
    // caption drops it from both.
    default: "Service ledger",
    docDefault: "",
  },
  {
    kind: "toggle",
    id: "headerActions",
    label: "Put a button in the bar",
    group: "toolbar",
    prop: null,
    default: true,
    docDefault: false,
    emit: (value) => (value === true ? HEADER_ACTIONS_ATTR : null),
  },
  {
    kind: "toggle",
    id: "footer",
    label: "Replace the footer",
    group: "toolbar",
    prop: null,
    default: false,
    emit: (value) => (value === true ? FOOTER_ATTR : null),
  },
  {
    kind: "toggle",
    id: "showColumnSelector",
    label: "Offer the Columns menu",
    group: "toolbar",
    prop: "showColumnSelector",
    default: true,
    docDefault: false,
  },
  {
    kind: "toggle",
    id: "groupable",
    label: "Let the reader group rows",
    group: "toolbar",
    prop: "groupable",
    default: true,
    docDefault: false,
  },
  {
    kind: "toggle",
    id: "userStickyColumns",
    label: "Offer the pin menu",
    group: "toolbar",
    prop: "userStickyColumns",
    default: true,
    docDefault: false,
  },
  {
    kind: "toggle",
    id: "resizableColumns",
    label: "Let columns be dragged wider",
    group: "toolbar",
    prop: "resizableColumns",
    default: true,
    docDefault: false,
  },

  /* --- sorting and grouping ---------------------------------------------- */
  {
    kind: "choice",
    id: "defaultSort",
    label: "Open sorted by",
    group: "sort",
    prop: null,
    default: "none",
    options: [option("none", "No sort"), ...columnIds().map((value) => option(value))],
    emit: () => null,
  },
  {
    kind: "choice",
    id: "sortDirection",
    label: "Which way",
    group: "sort",
    prop: null,
    default: "desc",
    options: [option("asc", "Ascending"), option("desc", "Descending")],
    when: isSorted,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "manualSorting",
    label: "Leave the re-ordering to the server",
    group: "sort",
    prop: "manualSorting",
    default: false,
  },
  {
    kind: "choice",
    id: "groupBy",
    label: "Group by, kept fixed",
    group: "sort",
    prop: "groupBy",
    default: "none",
    options: [option("none", "Not grouped"), ...GROUPABLE_IDS.map((value) => option(value))],
  },
  {
    kind: "choice",
    id: "defaultGroupBy",
    label: "Group by, reader may change",
    group: "sort",
    prop: "defaultGroupBy",
    default: "none",
    options: [option("none", "Not grouped"), ...GROUPABLE_IDS.map((value) => option(value))],
    when: (state) => (state.groupBy ?? "none") === "none",
  },
  {
    kind: "toggle",
    id: "showGroupHeader",
    label: "Name each group",
    group: "sort",
    prop: "showGroupHeader",
    default: true,
    when: isGrouped,
  },
  {
    kind: "toggle",
    id: "defaultGroupExpanded",
    label: "Start the groups open",
    group: "sort",
    prop: "defaultGroupExpanded",
    default: true,
    when: isGrouped,
  },

  /* --- loading ------------------------------------------------------------ */
  { kind: "toggle", id: "loading", label: "Loading", group: "load", prop: "loading", default: false },
  {
    kind: "choice",
    id: "loaderType",
    label: "Loading treatment",
    group: "load",
    prop: "loaderType",
    default: "spinner",
    options: [option("spinner"), option("progress"), option("skeleton")],
    when: isBusy,
  },
  {
    kind: "number",
    id: "loaderProgress",
    label: "Progress the bar reports (0 for indeterminate)",
    group: "load",
    prop: null,
    default: 0,
    min: 0,
    max: 100,
    step: 5,
    when: (state) => isBusy(state) && (state.loaderType ?? "spinner") === "progress",
    emit: (value) => (typeof value === "number" && value > 0 ? `loaderProgress={${value}}` : null),
  },
  {
    kind: "number",
    id: "skeletonRows",
    label: "Skeleton rows",
    group: "load",
    prop: "skeletonRows",
    default: 6,
    min: 1,
    max: 12,
    step: 1,
    when: (state) => isBusy(state) && (state.loaderType ?? "spinner") === "skeleton",
  },
  {
    kind: "text",
    id: "loadingMessage",
    label: "Say what is loading",
    group: "load",
    prop: "loadingMessage",
    default: "",
    when: isBusy,
  },

  /* --- scrolling and paging ------------------------------------------------ */
  {
    kind: "toggle",
    id: "wideTable",
    label: "Wide ledger (twelve columns)",
    group: "scroll",
    prop: null,
    default: true,
  },
  {
    kind: "number",
    id: "maxHeight",
    label: "Scroll the body at (px, 0 grows)",
    group: "scroll",
    prop: null,
    default: 0,
    min: 0,
    max: 640,
    step: 20,
    emit: (value) => (typeof value === "number" && value > 0 ? `maxHeight={${value}}` : null),
  },
  {
    kind: "toggle",
    id: "fullHeight",
    label: "Fill the host",
    group: "scroll",
    prop: "fullHeight",
    default: false,
  },
  {
    kind: "toggle",
    id: "pagination",
    label: "Page through the rows",
    group: "scroll",
    prop: null,
    default: false,
    emit: (value) => (value === true ? "pagination={PAGINATION}" : null),
  },
  {
    kind: "number",
    id: "pageSize",
    label: "Rows per page",
    group: "scroll",
    prop: null,
    default: 10,
    min: 1,
    max: 24,
    step: 1,
    when: (state) => isPaged(state),
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "infiniteScroll",
    label: "Append pages at the bottom",
    group: "scroll",
    prop: null,
    default: false,
    emit: (value, state) => (value === true && !isPaged(state) ? "infiniteScroll={INFINITE}" : null),
  },

  /* --- the card view ------------------------------------------------------ */
  {
    kind: "toggle",
    id: "panelItem",
    label: "Offer the card view",
    group: "cards",
    prop: null,
    default: false,
    emit: (value) => (value === true ? "panelItem={renderCard}" : null),
  },
  {
    kind: "choice",
    id: "defaultView",
    label: "Open on",
    group: "cards",
    prop: "defaultView",
    default: "table",
    options: [option("table"), option("panel")],
    when: hasPanel,
  },
  {
    kind: "number",
    id: "panelMinItemWidth",
    label: "Card width (px, 0 for the kit grid)",
    group: "cards",
    prop: null,
    default: 0,
    min: 0,
    max: 480,
    step: 20,
    when: hasPanel,
    emit: (value) => (typeof value === "number" && value > 0 ? `panelMinItemWidth={${value}}` : null),
  },
  {
    kind: "number",
    id: "panelGap",
    label: "Gap between cards (px)",
    group: "cards",
    prop: "panelGap",
    default: 16,
    min: 0,
    max: 48,
    step: 4,
    // The component only reads the gap in the auto-fill mode, which is the one
    // `panelMinItemWidth` selects — without it the grid lives in classes instead.
    when: (state) => hasPanel(state) && Number(state.panelMinItemWidth ?? 0) > 0,
  },

  /* --- remembering -------------------------------------------------------- */
  {
    kind: "text",
    id: "storageKey",
    label: "Remember under (storage key)",
    group: "storage",
    prop: "storageKey",
    default: "",
  },
  {
    kind: "text",
    id: "storagePrefix",
    label: "Namespace (blank uses the kit default)",
    group: "storage",
    prop: "storagePrefix",
    default: "",
    // A namespace without a key remembers nothing, so it has nothing to say.
    when: (state) => String(state.storageKey ?? "").trim().length > 0,
  },
];

export const tableConfig: PlaygroundConfig = {
  groups: [
    { id: "rows", title: "The rows", defaultOpen: true },
    { id: "surface", title: "The card", defaultOpen: false },
    { id: "toolbar", title: "The header bar", defaultOpen: false },
    { id: "sort", title: "Sorting and grouping", defaultOpen: false },
    { id: "load", title: "Loading", defaultOpen: false },
    { id: "scroll", title: "Scrolling and paging", defaultOpen: false },
    { id: "cards", title: "The card view", defaultOpen: false },
    { id: "storage", title: "Remembering", defaultOpen: false },
  ],
  fields: TABLE_FIELDS,
};

const byId = (id: string): PlaygroundField => {
  const field = TABLE_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`table playground: no field "${id}"`);
  return field;
};

/** Is this field's control on screen for this state? */
export const shown = (id: string, state: PlaygroundState): boolean => {
  const field = byId(id);
  return field.when ? field.when(state) : true;
};

/** A field's value, or `undefined` when it still sits at the component's own default. */
export const valueOf = <T,>(id: string, state: PlaygroundState): T | undefined => {
  const field = byId(id);
  const value = state[id];
  if (value === undefined) return undefined;
  if (!field.alwaysEmit && value === (field.docDefault ?? field.default)) return undefined;
  return value as T;
};

export const fieldIdsOf = (group: string): string[] =>
  TABLE_FIELDS.filter((field) => field.group === group).map((field) => field.id);

const named = (ids: string[]): PlaygroundField[] => ids.map(byId);

const SURFACE = named([
  "tone",
  "color",
  "density",
  "corner",
  "panelVariant",
  "panelTone",
  "panelCorner",
  "raisedSurface",
  "bordered",
  "noBorders",
  "striped",
  "hoverable",
  "stickyHeader",
  "stickyActions",
]);

const TOOLBAR = named(["headerTitle", "showColumnSelector", "groupable", "userStickyColumns", "resizableColumns"]);

const SORT = named(["manualSorting", "groupBy", "defaultGroupBy", "showGroupHeader", "defaultGroupExpanded"]);

const LOADING = named(["loading", "loaderType", "skeletonRows", "loadingMessage"]);

const CARD = named(["defaultView", "panelGap"]);

const STORAGE = named(["storageKey", "storagePrefix"]);

/** The fields the engine prints verbatim — everything else is written by hand below. */
const PLAIN = [
  byId("variant"),
  ...SURFACE,
  ...TOOLBAR,
  ...SORT,
  ...LOADING,
  byId("fullHeight"),
  ...CARD,
  ...STORAGE,
];

export const plainFieldIds = (): string[] => PLAIN.map((field) => field.id);

/**
 * The props the preview is handed for the plain controls: the same fields, the same
 * `when` gates and the same doc-default suppression the Code view applies, so the
 * rendered table and the printed snippet cannot disagree about what is set.
 */
export const plainProps = (state: PlaygroundState): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const field of PLAIN) {
    if (field.when && !field.when(state)) continue;
    const value = state[field.id];
    if (value === undefined) continue;
    if (!field.alwaysEmit && value === (field.docDefault ?? field.default)) continue;
    out[typeof field.prop === "string" ? field.prop : field.id] = value;
  }
  return out;
};

/** Every attribute name the Code view may print. Each is a row of the API tables. */
export const printedAttributes = (): string[] =>
  [
    "columns",
    "data",
    "variant",
    "tone",
    "color",
    "density",
    "corner",
    "panelVariant",
    "panelTone",
    "panelCorner",
    "raisedSurface",
    "bordered",
    "noBorders",
    "striped",
    "hoverable",
    "stickyHeader",
    "stickyActions",
    "headerTitle",
    "headerActions",
    "footer",
    "showColumnSelector",
    "groupable",
    "userStickyColumns",
    "resizableColumns",
    "defaultSort",
    "manualSorting",
    "groupBy",
    "defaultGroupBy",
    "showGroupHeader",
    "defaultGroupExpanded",
    "loading",
    "loaderType",
    "loaderProgress",
    "skeletonRows",
    "loadingMessage",
    "maxHeight",
    "fullHeight",
    "pagination",
    "infiniteScroll",
    "panelItem",
    "defaultView",
    "panelMinItemWidth",
    "panelGap",
    "storageKey",
    "storagePrefix",
    "selectedItems",
    "rowKey",
    "onRowClick",
    "rowHighlight",
    "rowClassName",
    "columnVisibility",
    "columnWidths",
  ].sort();

/* ──────────────────────────────────────────────────────────────────────────────────
 * The snippet. One `<Table>`, the rows and columns it was handed, and only the state
 * the reader actually turned on.
 * ────────────────────────────────────────────────────────────────────────────── */

export const tableCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rows = fleetOf(state);
  const count = rows.length;
  const live = !isBusy(state);
  const paged = isPaged(state) && live;
  const scrolling = isScrolling(state) && !isPaged(state) && live && count > 0;
  const withPanel = hasPanel(state) && live;
  const sorted = isSorted(state);
  // The card and the snippet agree by construction: whichever column set the stage
  // is drawing is the constant the Code view names, and the wide one is only ever
  // named with the rows it needs beside it.
  const wide = wideTableOf(state);

  const attributes: string[] = [
    `columns={${wide ? "WIDE_COLUMNS" : "COLUMNS"}}`,
    wide
      ? scrolling
        ? "data={ROWS.concat(appended).map(widen)}"
        : "data={ROWS.map(widen)}"
      : scrolling
        ? "data={ROWS.concat(appended)}"
        : "data={ROWS}",
    ROW_KEY_ATTR,
    ...h.props({ fields: [byId("variant")] }),
    ...h.props({ fields: SURFACE }),
    ...h.props({ fields: TOOLBAR }),
    ...(state.selection === true && shown("selection", state) ? [SELECTED_ATTR] : []),
    ...(state.rowClick === true && shown("rowClick", state) ? [ROW_CLICK_ATTR] : []),
    ...(state.rowHighlight === true && shown("rowHighlight", state) ? [HIGHLIGHT_ATTR] : []),
    ...(state.rowClassName === true && shown("rowClassName", state) ? [ROW_CLASS_ATTR] : []),
    ...(state.hideChannel === true && shown("hideChannel", state) ? [VISIBILITY_ATTR] : []),
    ...(state.columnWidths === true && shown("columnWidths", state) ? [WIDTHS_ATTR] : []),
    ...(sorted
      ? [
          `defaultSort={{ columnId: ${JSON.stringify(String(state.defaultSort))}, direction: ${JSON.stringify(
            state.sortDirection === "asc" ? "asc" : "desc",
          )} }}`,
        ]
      : []),
    ...h.props({ fields: SORT }),
    ...h.props({ fields: LOADING }),
    ...(shown("loaderProgress", state) && typeof state.loaderProgress === "number" && state.loaderProgress > 0
      ? [`loaderProgress={${state.loaderProgress}}`]
      : []),
    ...(shown("maxHeight", state) && typeof state.maxHeight === "number" && state.maxHeight > 0
      ? [`maxHeight={${state.maxHeight}}`]
      : []),
    ...(paged ? ["pagination={PAGINATION}"] : []),
    ...(scrolling ? ["infiniteScroll={INFINITE}"] : []),
    ...(withPanel ? ["panelItem={renderCard}"] : []),
    ...(shown("panelMinItemWidth", state) && typeof state.panelMinItemWidth === "number" && state.panelMinItemWidth > 0
      ? [`panelMinItemWidth={${state.panelMinItemWidth}}`]
      : []),
    ...(state.footer === true && shown("footer", state) ? [FOOTER_ATTR] : []),
    ...(state.headerActions === true && shown("headerActions", state) ? [HEADER_ACTIONS_ATTR] : []),
    ...(state.fullHeight === true ? ["fullHeight"] : []),
    ...h.props({ fields: CARD }),
    ...h.props({ fields: STORAGE }),
  ];

  const typeImports = ["TableColumn"];
  if (paged) typeImports.push("TablePaginationState");
  if (scrolling) typeImports.push("TableInfiniteScrollState");

  const hooks: string[] = [];
  if (withPanel) {
    hooks.push(
      `const [view, setView] = useState<"table" | "panel">(${
        state.defaultView === "panel" ? '"panel"' : '"table"'
      });`,
    );
  }
  if (state.selection === true) {
    hooks.push(
      wide
        ? "const [selected, setSelected] = useState<WideRow[]>([ROWS[0]].map(widen));"
        : "const [selected, setSelected] = useState<ServiceRow[]>([ROWS[0]]);",
    );
  }
  if (state.rowClick === true) hooks.push("const [chosen, setChosen] = useState<string | null>(null);");
  if (paged) {
    hooks.push("const [page, setPage] = useState(1);");
    hooks.push(`const [pageSize, setPageSize] = useState(${typeof state.pageSize === "number" ? state.pageSize : 10});`);
  }
  if (scrolling) hooks.push("const [appended, setAppended] = useState<ServiceRow[]>([]);");

  const dataDecls: string[] = [
    'type ServiceRow = { id: string; service: string; owner: string; region: "eu-west" | "us-east" | "ap-south"; channel: "stable" | "canary" | "beta"; status: "healthy" | "degraded" | "paused"; uptime: number; deploys: number };',
    ...(wide ? ["", WIDE_ROW_TYPE_SOURCE] : []),
    "",
    STATUS_LABELS_SOURCE,
    ...(wide ? ["", WIDE_SOURCE] : []),
    "",
    `// ${rowsNote(state)}\nconst ROWS: ServiceRow[] = ${rowsLiteral(rows)};`,
    "",
    `const ${wide ? "WIDE_COLUMNS" : "COLUMNS"}: TableColumn<${wide ? "WideRow" : "ServiceRow"}>[] = ${columnsLiteral(wide)};`,
  ];
  if (scrolling) {
    dataDecls.push(
      "",
      "// The next page, as the service that hands it out would.",
      `const LATER: ServiceRow[] = ${rowsLiteral(LATER)};`,
    );
  }

  const consts: string[] = [];
  if (state.headerActions === true) consts.push('const DeployButton = () => <Button size="xs">Deploy</Button>;');
  if (withPanel) {
    consts.push(
      "const renderCard = (row: ServiceRow) => (\n" +
        '  <Panel variant="outlined" padding="sm">\n' +
        '    <p className="text-sm font-medium">{row.service}</p>\n' +
        '    <p className="text-xs text-neutral-500">{row.owner} · {row.region} · {row.uptime}%</p>\n' +
        "  </Panel>\n" +
        ");",
    );
  }
  if (state.rowClick === true) {
    consts.push("const chooseRow = (row: ServiceRow) => setChosen(row.id);");
  }
  if (paged) {
    consts.push(
      "const PAGINATION: TablePaginationState = {\n" +
        "  page,\n" +
        "  pageSize,\n" +
        `  total: ${count},\n` +
        "  onPageChange: setPage,\n" +
        "  onPageSizeChange: setPageSize,\n" +
        "};",
    );
  }
  if (scrolling) {
    consts.push(
      "const INFINITE: TableInfiniteScrollState = {\n" +
        "  hasMore: appended.length < LATER.length,\n" +
        "  onLoadMore: async () => {\n" +
        "    setAppended((current) => LATER.slice(0, current.length + 6));\n" +
        "  },\n" +
        "};",
    );
  }

  const element = h.element("Table", attributes, 0);

  const body: string[] = [
    ...hooks,
    ...(hooks.length ? [""] : []),
    ...consts,
    ...(consts.length ? [""] : []),
    "return (",
    h.indent(element, 2),
    ");",
  ];

  const imports = ["Table"];
  if (state.headerActions === true) imports.push("Button");
  if (withPanel) imports.push("Panel");
  if (wide) imports.push("Badge", "Progress");

  const lines: string[] = [`import { ${imports.join(", ")} } from "@cjlapao/ui-kit";`];
  if (typeImports.length) lines.push(`import type { ${typeImports.join(", ")} } from "@cjlapao/ui-kit";`);
  // The hook import only earns its line when the demo actually holds state.
  if (hooks.length) lines.push('import { useState } from "react";');
  lines.push("", ...dataDecls, "", "export default function LedgerDemo() {");
  lines.push(h.indent(body.join("\n"), 2), "}", "");

  return lines.join("\n");
};
