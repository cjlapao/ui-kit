import type { MultiToggleOption } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import { chartRendererOptions } from "../../shared/options";
import {
  CHART_ARIA,
  CHART_SUBTITLE,
  CHART_TITLE,
  DEFAULT_SET,
  PLAIN_COLOUR,
  TILE_COLOURS,
  TILE_SETS,
  TONE_NAME,
  TREEMAP_NAME,
  type TileRow,
} from "./treemapFixture";

/**
 * The Treemap playground: one field list that produces the controls, the stage's props and the
 * source the Code view prints.
 *
 * A treemap has no scales to configure, so the field list is the layout's own vocabulary — the two
 * fields the rows are read through, the gap, the radius, the header band — plus the handful of props
 * that decide what a tile says about itself. What sits behind those is the engine's arithmetic, which
 * is why almost everything the reader can move is a prop the kit really reads, and why the two things
 * it cannot move — the series' `animation` and the prop named `colorAccessor` — are levers that print
 * themselves and are reported as inert rather than quietly left out.
 *
 * `docDefault` is what the kit documents; a field sitting on its documented default prints nothing,
 * so the snippet only says what the reader changed.
 */

// ── Option lists ─────────────────────────────────────────────────────────────

const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

const pick = (ids: readonly string[], labels: Record<string, string>): PlaygroundOption[] =>
  ids.map((id) => ({ label: labels[id], value: id }));

const LOADER_TYPES: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

const EASINGS: PlaygroundOption[] = [
  { label: "Linear — what the kit runs when it is handed no animation at all", value: "linear" },
  { label: "Ease out quart — the kit's own, once an animation is named", value: "easeOutQuart" },
  { label: "Ease out cubic", value: "easeOutCubic" },
  { label: "Ease in and out, cubic", value: "easeInOutCubic" },
];

const ANIM_TYPES: PlaygroundOption[] = [
  { label: "Grow", value: "grow" },
  { label: "Wipe round from twelve o'clock", value: "sweep" },
  { label: "Radial", value: "radial" },
  { label: "Fade in", value: "fade" },
];

const setLabels: Record<string, string> = {
  land: "Land held — six categories",
  regions: "Three divisions, nine teams",
  stocks: "Six tickers with a day move",
  equal: "Six equal readings",
  sparse: "Two categories recorded nothing",
  blank: "Every reading at nought",
  single: "One category, the whole box",
  many: "Twenty-four hours",
  odd: "A negative reading in the set",
};

const labelFieldLabels: Record<string, string> = {
  name: "The kit's own field, name",
  code: "A second word field the rows carry",
  fn: "A function the caller writes",
};

const valueFieldLabels: Record<string, string> = {
  value: "The kit's own field, value",
  weight: "A second number field the rows carry",
  missing: "A field the rows do not have",
};

const groupLabels: Record<string, string> = {
  none: "No grouping — one region, no header",
  group: "Cluster by the division each row names",
};

const colourLabels: Record<string, string> = {
  palette: "The palette, one hue per tile",
  plain: "One plain colour name for every tile",
  tone: "One theme tone for every tile",
  perTile: "A list of fills, by tile order",
  both: "A list and a uniform fill both asked for",
  callback: "A fill asked of the row, through color",
  accessor: "A fill asked of the row, through the prop named for it",
};

const deltaLabels: Record<string, string> = {
  none: "No pill",
  change: "A signed field the rows carry",
};

const dimLabels: Record<string, string> = {
  kit: "The root's own",
  faint: "Step well back",
  gone: "Nearly vanish",
};

const seriesAnimLabels: Record<string, string> = {
  kit: "Leave the series prop out",
  off: "Ask the series for no entrance",
  grow: "Ask the series for a growing entrance",
  fade: "Ask the series for a fading entrance",
};

// ── Readers ──────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string => String(state[id] ?? "");
const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;
const num = (state: PlaygroundState, id: string): number => Number(state[id]);

export const setIdOf = (state: PlaygroundState): string => text(state, "rows");
export const rowsOf = (state: PlaygroundState): TileRow[] => TILE_SETS[setIdOf(state)].rows;
export const noteOf = (state: PlaygroundState): string => TILE_SETS[setIdOf(state)].note;
export const labelFieldOf = (state: PlaygroundState): string => text(state, "labelField");
export const valueFieldOf = (state: PlaygroundState): string => text(state, "valueField");
export const groupOf = (state: PlaygroundState): string => text(state, "groupField");
export const groupedOf = (state: PlaygroundState): boolean => groupOf(state) !== "none";
export const coloursOf = (state: PlaygroundState): string => text(state, "colours");
export const deltaOf = (state: PlaygroundState): string => text(state, "delta");
export const labelsOnOf = (state: PlaygroundState): boolean => flag(state, "labels");
export const labelUpperOf = (state: PlaygroundState): boolean => flag(state, "labelUpper");
export const cornerOnOf = (state: PlaygroundState): boolean => flag(state, "valueLabels");
export const valueFormatOnOf = (state: PlaygroundState): boolean => flag(state, "valueFormat");
export const deltaFormatOnOf = (state: PlaygroundState): boolean => flag(state, "deltaFormat");
export const gapOf = (state: PlaygroundState): number => num(state, "gap");
export const radiusOf = (state: PlaygroundState): number => num(state, "corner");
export const headerOf = (state: PlaygroundState): number => num(state, "groupHeader");
export const nameOf = (state: PlaygroundState): string => text(state, "name");
export const heightOf = (state: PlaygroundState): number => num(state, "height");
export const rendererOf = (state: PlaygroundState): string => text(state, "renderer");
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): string => text(state, "loaderType");
export const shareRootOf = (state: PlaygroundState): boolean => flag(state, "shareRoot");
export const titleOnOf = (state: PlaygroundState): boolean => flag(state, "titleOn");
export const legendOnOf = (state: PlaygroundState): boolean => flag(state, "legend");
export const popupOnOf = (state: PlaygroundState): boolean => flag(state, "popup");
export const hoverOnOf = (state: PlaygroundState): boolean => flag(state, "hover");
export const dimOf = (state: PlaygroundState): string => text(state, "hoverDim");
export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const durationOf = (state: PlaygroundState): number => num(state, "duration");
export const easingOf = (state: PlaygroundState): string => text(state, "easing");
export const animTypeOf = (state: PlaygroundState): string => text(state, "animType");
export const seriesAnimOf = (state: PlaygroundState): string => text(state, "seriesAnimation");

/** The number field the rows are read through: `null` for the kit's own. */
export const valueFieldNameOf = (state: PlaygroundState): string | null => {
  const mode = valueFieldOf(state);
  if (mode === "weight") return "weight";
  if (mode === "missing") return "absent";
  return null;
};

/** The word field the rows are read through: `null` for the kit's own. */
export const labelFieldNameOf = (state: PlaygroundState): string | null =>
  labelFieldOf(state) === "code" ? "code" : null;

/** The grouping field: `null` when the set is flat. */
export const groupFieldNameOf = (state: PlaygroundState): string | null =>
  groupedOf(state) ? "group" : null;

/** The delta field: `null` when no pill is asked for. */
export const deltaFieldNameOf = (state: PlaygroundState): string | null =>
  deltaOf(state) === "change" ? "change" : null;

/** The plain colour the tiles are handed, or `undefined` for the palette. */
export const colorOf = (state: PlaygroundState): string | undefined => {
  const mode = coloursOf(state);
  if (mode === "plain") return PLAIN_COLOUR;
  if (mode === "tone") return TONE_NAME;
  if (mode === "both") return PLAIN_COLOUR;
  return undefined;
};

/** The per-tile list, or `undefined` when none was asked for. */
export const colorsOf = (state: PlaygroundState): string[] | undefined => {
  const mode = coloursOf(state);
  if (mode === "perTile" || mode === "both") return [...TILE_COLOURS];
  return undefined;
};

/** Whether the fill is asked of the row, and through which prop — only one of which the kit reads. */
export const colourFnPropOf = (state: PlaygroundState): "color" | "colorAccessor" | null => {
  const mode = coloursOf(state);
  if (mode === "callback") return "color";
  if (mode === "accessor") return "colorAccessor";
  return null;
};

/** The body of the per-tile fill callback, as printed and as mounted. */
export const colourFnExpr = (): string =>
  "(row) => (row.value >= 20 ? \"#0f766e\" : \"#b45309\")";

/** The rows the tile names are read from, for the stage's own labels. */
export const labelOf = (row: TileRow, state: PlaygroundState): string =>
  labelFieldOf(state) === "fn" ? row.name : labelFieldOf(state) === "code" ? row.code : row.name;

/** The reading the layout divides by, given which field the reader pointed at. */
export const valueOf = (row: TileRow, state: PlaygroundState): number => {
  const mode = valueFieldOf(state);
  if (mode === "weight") return row.weight;
  if (mode === "missing") return 0;
  return row.value;
};

/** The rows as the stage hands them, with the consulted fields only. */
export const paintedRowsOf = (state: PlaygroundState): TileRow[] => rowsOf(state);

// ── The literal the Code view declares ───────────────────────────────────────

/** One row of the declared array, carrying only the fields the current state reads. */
const rowLiteral = (row: TileRow, state: PlaygroundState): string => {
  const parts: string[] = [];
  const wordField = labelFieldNameOf(state);
  const numberField = valueFieldNameOf(state);
  const record = row as unknown as Record<string, unknown>;
  parts.push(`${wordField ?? "name"}: ${JSON.stringify(String(record[wordField ?? "name"] ?? ""))}`);
  parts.push(`${numberField ?? "value"}: ${valueOf(row, state)}`);
  if (groupedOf(state)) parts.push(`group: ${JSON.stringify(row.group ?? "")}`);
  if (deltaFieldNameOf(state)) parts.push(`change: ${row.change ?? 0}`);
  return `{ ${parts.join(", ")} }`;
};

export const rowsLiteral = (state: PlaygroundState): string => {
  const body = paintedRowsOf(state)
    .map((item) => `  ${rowLiteral(item, state)},`)
    .join("\n");
  return `[\n${body}\n]`;
};

export const coloursLiteral = (): string =>
  `[${TILE_COLOURS.map((hex) => `"${hex}"`).join(", ")}]`;

export const animationOf = (
  state: PlaygroundState,
): Record<string, string | number> | false | undefined => {
  if (!animateOf(state)) return false;
  const animation: Record<string, string | number> = {};
  // The kit runs a second on an ease-out quart and grows whatever it is told to grow. Anything the
  // reader leaves at that answer stays out of the code, because printing it would say the control
  // did something the kit was going to do anyway.
  const type = animTypeOf(state);
  if (type !== "grow") animation.type = type;
  const easing = easingOf(state);
  if (easing !== "linear") animation.easing = easing;
  const duration = durationOf(state);
  if (duration !== 1000) animation.duration = duration;
  return Object.keys(animation).length > 0 ? animation : undefined;
};

/** The series-level `animation` literal, or `null` for the one the kit never reads being left out. */
export const seriesAnimationExpr = (state: PlaygroundState): string | null => {
  const mode = seriesAnimOf(state);
  if (mode === "kit") return null;
  if (mode === "off") return "={false}";
  return `="${mode === "grow" ? "grow" : "fade"}"`;
};

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints two.

const rootSet = "root";
const seriesSet = "series";

export const TREEMAP_FIELDS: PlaygroundField[] = [
  // ── The tiles ──────────────────────────────────────────────────────────────
  {
    id: "rows",
    label: "The set of readings",
    kind: "choice",
    group: "tiles",
    options: pick(Object.keys(TILE_SETS), setLabels),
    default: DEFAULT_SET,
    prop: null,
    control: "select",
  },
  {
    id: "labelField",
    label: "Where each tile's name comes from",
    kind: "choice",
    group: "tiles",
    options: pick(["name", "code", "fn"], labelFieldLabels),
    default: "name",
    prop: null,
    control: "select",
  },
  {
    id: "valueField",
    label: "Which number buys the area",
    kind: "choice",
    group: "tiles",
    options: pick(["value", "weight", "missing"], valueFieldLabels),
    default: "value",
    prop: null,
    control: "select",
  },
  {
    id: "groupField",
    label: "Grouping",
    kind: "choice",
    group: "tiles",
    options: pick(["none", "group"], groupLabels),
    default: "none",
    prop: null,
    control: "select",
  },
  {
    id: "colours",
    label: "What fills a tile",
    kind: "choice",
    group: "tiles",
    options: pick(
      ["palette", "plain", "tone", "perTile", "both", "callback", "accessor"],
      colourLabels,
    ),
    default: "palette",
    prop: null,
    control: "select",
  },
  {
    id: "labels",
    label: "Name each tile",
    kind: "toggle",
    group: "tiles",
    default: true,
    docDefault: true,
    prop: "showLabels",
    set: seriesSet,
  },
  {
    id: "labelUpper",
    label: "Shout the names",
    kind: "toggle",
    group: "tiles",
    default: false,
    prop: null,
    when: (state) => labelsOnOf(state),
  },
  {
    id: "valueLabels",
    label: "Stock tiles, with a corner figure",
    kind: "toggle",
    group: "tiles",
    default: false,
    docDefault: false,
    prop: "valueLabels",
    set: seriesSet,
  },
  {
    id: "valueFormat",
    label: "Write that figure with a unit",
    kind: "toggle",
    group: "tiles",
    default: false,
    prop: null,
    when: (state) => cornerOnOf(state),
  },
  {
    id: "delta",
    label: "Day move, for the pill",
    kind: "choice",
    group: "tiles",
    options: pick(["none", "change"], deltaLabels),
    default: "none",
    prop: null,
    control: "select",
  },
  {
    id: "deltaFormat",
    label: "Say what the pill counts",
    kind: "toggle",
    group: "tiles",
    default: false,
    prop: null,
    when: (state) => deltaOf(state) !== "none",
  },
  {
    id: "gap",
    label: "Gap between the tiles",
    kind: "number",
    group: "tiles",
    default: 2,
    min: 0,
    max: 40,
    step: 1,
    docDefault: 2,
    prop: "gap",
    set: seriesSet,
  },
  {
    id: "corner",
    label: "Rounded corners, in pixels",
    kind: "number",
    group: "tiles",
    default: 0,
    min: 0,
    max: 40,
    step: 1,
    docDefault: 0,
    prop: "cornerRadius",
    set: seriesSet,
  },
  {
    id: "groupHeader",
    label: "Header band height",
    kind: "number",
    group: "tiles",
    default: 18,
    min: 0,
    max: 48,
    step: 2,
    docDefault: 18,
    prop: "groupHeaderHeight",
    set: seriesSet,
    when: (state) => groupedOf(state),
  },
  {
    id: "name",
    label: "Series name",
    kind: "text",
    group: "tiles",
    default: TREEMAP_NAME,
    prop: "name",
    set: seriesSet,
    alwaysEmit: true,
  },

  // ── The box ────────────────────────────────────────────────────────────────
  {
    id: "renderer",
    label: "Renderer",
    kind: "choice",
    group: "box",
    options: choices(chartRendererOptions),
    default: "svg",
    prop: null,
  },
  {
    id: "height",
    label: "Height",
    kind: "number",
    group: "box",
    default: 420,
    min: 240,
    max: 640,
    step: 20,
    docDefault: 400,
    prop: "height",
    set: rootSet,
  },
  {
    id: "shareRoot",
    label: "Put a line series in the same root",
    kind: "toggle",
    group: "box",
    default: false,
    prop: null,
  },
  {
    id: "loading",
    label: "Ask for the loader",
    kind: "toggle",
    group: "box",
    default: false,
    prop: "loading",
    set: rootSet,
  },
  {
    id: "loaderType",
    label: "Which loader",
    kind: "choice",
    group: "box",
    options: LOADER_TYPES,
    default: "spinner",
    docDefault: "skeleton",
    prop: "loaderType",
    set: rootSet,
    when: (state) => loadingOf(state),
  },

  // ── Chrome ─────────────────────────────────────────────────────────────────
  {
    id: "titleOn",
    label: "Title over the plot",
    kind: "toggle",
    group: "chrome",
    default: true,
    prop: null,
  },
  {
    id: "legend",
    label: "Legend",
    kind: "toggle",
    group: "chrome",
    default: true,
    prop: null,
  },
  {
    id: "popup",
    label: "Popup card",
    kind: "toggle",
    group: "chrome",
    default: true,
    prop: null,
  },
  {
    id: "hover",
    label: "Let the pointer be answered",
    kind: "toggle",
    group: "chrome",
    default: true,
    prop: null,
  },
  {
    id: "hoverDim",
    label: "How faint the others go",
    kind: "choice",
    group: "chrome",
    options: pick(["kit", "faint", "gone"], dimLabels),
    default: "kit",
    prop: null,
  },

  // ── Entrance ───────────────────────────────────────────────────────────────
  {
    id: "animate",
    label: "Animate the entrance",
    kind: "toggle",
    group: "motion",
    default: true,
    prop: null,
  },
  {
    id: "animType",
    label: "Kind of entrance",
    kind: "choice",
    group: "motion",
    options: ANIM_TYPES,
    default: "grow",
    prop: null,
    when: (state) => animateOf(state),
  },
  {
    id: "easing",
    label: "Easing",
    kind: "choice",
    group: "motion",
    options: EASINGS,
    default: "linear",
    prop: null,
    when: (state) => animateOf(state),
  },
  {
    id: "duration",
    label: "Duration",
    kind: "number",
    group: "motion",
    default: 1000,
    min: 0,
    max: 3000,
    step: 100,
    prop: null,
    when: (state) => animateOf(state),
  },
  {
    id: "seriesAnimation",
    label: "Asked of the series instead",
    kind: "choice",
    group: "motion",
    options: pick(["kit", "off", "grow", "fade"], seriesAnimLabels),
    default: "kit",
    prop: null,
  },
];

export const TREEMAP_FIELD_IDS: readonly string[] = TREEMAP_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const TREEMAP_LEVER_IDS: readonly string[] = TREEMAP_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/** Fields the printer hangs on an element. */
export const TREEMAP_ATTR_IDS: readonly string[] = TREEMAP_FIELDS.filter(
  (field) => field.prop !== null,
).map((field) => field.id);

/**
 * What the chart is keyed on: everything that changes what the kit lays out rather than how it is
 * painted, plus the entrance, so moving a lever replays it instead of leaving half-arrived tiles on
 * screen. The series name is deliberately not in here — it is read off the descriptor on every
 * render and only ever reaches the card's row, so remounting the whole chart to rename it would
 * replay an entrance nobody asked for.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    setIdOf(state),
    labelFieldOf(state),
    valueFieldOf(state),
    groupOf(state),
    coloursOf(state),
    labelsOnOf(state) ? 1 : 0,
    labelUpperOf(state) ? 1 : 0,
    cornerOnOf(state) ? 1 : 0,
    valueFormatOnOf(state) ? 1 : 0,
    deltaOf(state),
    deltaFormatOnOf(state) ? 1 : 0,
    gapOf(state),
    radiusOf(state),
    groupedOf(state) ? headerOf(state) : 0,
    rendererOf(state),
    heightOf(state),
    shareRootOf(state) ? 1 : 0,
    loadingOf(state) ? 1 : 0,
    loaderTypeOf(state),
    titleOnOf(state) ? 1 : 0,
    legendOnOf(state) ? 1 : 0,
    popupOnOf(state) ? 1 : 0,
    hoverOnOf(state) ? 1 : 0,
    dimOf(state),
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    seriesAnimOf(state),
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

export const treemapCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const rowsRef = h.constName("rows");
  const colourFnProp = colourFnPropOf(state);
  const color = colorOf(state);
  const colors = colorsOf(state);
  const seriesAnim = seriesAnimationExpr(state);

  const seriesAttrs = [
    `data={${rowsRef}}`,
    ...(labelFieldNameOf(state) ? [`categoryField="${labelFieldNameOf(state)}"`] : []),
    ...(labelFieldOf(state) === "fn"
      ? ["categoryField={(row) => `${row.name} · ${row.value}`}"]
      : []),
    ...(valueFieldNameOf(state) ? [`valueField="${valueFieldNameOf(state)}"`] : []),
    ...(groupFieldNameOf(state) ? [`groupField="${groupFieldNameOf(state)}"`] : []),
    ...(deltaFieldNameOf(state) ? [`deltaField="${deltaFieldNameOf(state)}"`] : []),
    ...(labelUpperOf(state)
      ? ["labelFormat={(label) => label.toUpperCase()}"]
      : []),
    ...(valueFormatOnOf(state) ? ["valueLabelFormat={(value) => `${value.toFixed(2)} ha`}"] : []),
    ...(deltaFormatOnOf(state) ? ["deltaFormat={(value) => `${value.toFixed(1)} pts`}"] : []),
    ...(color === undefined ? [] : [`color="${color}"`]),
    ...(colors === undefined ? [] : [`colors={${h.constName("colours")}}`]),
    ...(colourFnProp === null ? [] : [`${colourFnProp}={${colourFnExpr()}}`]),
    ...(seriesAnim === null ? [] : [`animation${seriesAnim}`]),
    ...h.props({ set: seriesSet }),
  ];

  const rootAttrs = [
    ...h.props({ set: rootSet }),
    `ariaLabel="${CHART_ARIA}"`,
    ...(() => {
      const animation = animationOf(state);
      if (animation === undefined) return [];
      if (animation === false) return ["animation={false}"];
      return [
        `animation={{ ${Object.entries(animation)
          .map(
            ([key, value]) =>
              `${key}: ${typeof value === "number" ? String(value) : `"${value}"`}`,
          )
          .join(", ")} }}`,
      ];
    })(),
    ...(dimOf(state) === "kit"
      ? []
      : [`hoverDim={${dimOf(state) === "faint" ? "0.4" : "0.05"}}`]),
  ];

  const title = titleOnOf(state)
    ? h.element("Chart.Title", [`title="${CHART_TITLE}"`, `subtitle="${CHART_SUBTITLE}"`], 2)
    : null;
  const tiles = h.element("Chart.Treemap", seriesAttrs, 2);
  const guest = shareRootOf(state)
    ? h.element(
        "Chart.Line",
        [`data={${h.constName("guest")}}`, 'name="Trend"', 'categoryXField="x"', 'valueYField="y"'],
        2,
      )
    : null;

  const chrome = [
    ...(legendOnOf(state) ? [h.element("Chart.Legend", [], 2)] : []),
    ...(popupOnOf(state) && hoverOnOf(state)
      ? [h.element("Chart.Tooltip", [], 2)]
      : []),
    // Without this element the root never mounts the rect that catches the pointer.
    ...(hoverOnOf(state) ? [h.element("Chart.Hover", [], 2)] : []),
  ];

  const body = h.element(
    rootTag,
    rootAttrs,
    0,
    h.indent(
      [title, tiles, guest, ...chrome].filter(Boolean).join("\n"),
      2,
    ),
  );

  const decls = [
    h.decl("rows"),
    ...(colors === undefined ? [] : [h.decl("colours")]),
    ...(shareRootOf(state) ? [h.decl("guest")] : []),
  ];

  return h.snippet({
    imports: ["Chart"],
    decls,
    body: h.demo(body),
  });
};

// ── The config ───────────────────────────────────────────────────────────────

export const TREEMAP_GROUPS: PlaygroundGroup[] = [
  { id: "tiles", title: "The tiles", defaultOpen: true },
  { id: "box", title: "The box and the loader", defaultOpen: true },
  { id: "chrome", title: "Chips, card and pointer" },
  { id: "motion", title: "Entrance" },
];

export const TREEMAP_CONFIG: PlaygroundConfig = {
  groups: TREEMAP_GROUPS,
  fields: TREEMAP_FIELDS,
  data: [
    {
      id: "rows",
      constName: "tiles",
      prop: null as string | null,
      label: "The readings the grid is cut from",
      note: "only the fields this state reads are declared, so the snippet and the picture cannot disagree about what a row holds",
      emit: "source" as const,
      value: (state: PlaygroundState) => paintedRowsOf(state),
      source: (state: PlaygroundState) => rowsLiteral(state),
    },
    {
      id: "colours",
      constName: "tileColours",
      prop: null as string | null,
      label: "The fills, cycled by tile order",
      note: "asked beside a uniform fill, this is the one the painter obeys",
      emit: "source" as const,
      value: () => [...TILE_COLOURS],
      source: () => coloursLiteral(),
      when: (state: PlaygroundState) => colorsOf(state) !== undefined,
    },
    {
      id: "guest",
      constName: "trend",
      prop: null as string | null,
      label: "The second series, sharing the root",
      note: "mounted only to show whose pointer the treemap loses when anything cartesian is in the box",
      emit: "source" as const,
      value: () => [{ x: 0, y: 4 }, { x: 1, y: 9 }, { x: 2, y: 6 }],
      source: () => '[{ x: 0, y: 4 }, { x: 1, y: 9 }, { x: 2, y: 6 }]',
      when: (state: PlaygroundState) => shareRootOf(state),
    },
  ],
};
