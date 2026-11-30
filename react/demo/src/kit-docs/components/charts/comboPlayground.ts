import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  CHART_ARIA,
  CHART_TITLE,
  COMBO_RECIPES,
  COMBO_RECIPE_IDS,
  KNOWN_TONE,
  UNKNOWN_TONE,
  comboRowsOf,
  type ComboRecipe,
  type ComboRow,
  type ComboSeriesSpec,
} from "./comboFixture";
import { rowsLiteral } from "./comboFixture";

/**
 * The Combo playground: one field list that produces the controls, the children
 * the stage mounts inside one root, and the source the Code view prints.
 *
 * There is no combo component to hold a field list, so this list describes a
 * **list of children**: which recipe is mounted, which scale each series is
 * measured against, how the columns share a band, what the line is struck with,
 * what the markers are struck with, what the two scales print, and what the
 * legend, the card and the pointer layer are. Everything behind more than one
 * prop — the whole `animation` object, the stack ids, the formatters, the
 * children's presence — is a `prop: null` lever printed by hand in `comboCode`.
 *
 * Two levers were left out rather than shipped as lies. The category strip is
 * given a tick count the kit ignores while the axis holds names, and the card's
 * `crosshair` mode paints the same picture as `shared`; both are written up in
 * the API tables instead, because a control that moves the snippet and nothing on
 * the screen teaches the reader that the prop does something.
 */

// ── Local option lists ───────────────────────────────────────────────────────

const pick = (ids: readonly string[], labels: Record<string, string>): PlaygroundOption[] =>
  ids.map((id) => ({ label: labels[id] ?? id, value: id }));

const RECIPE_LABELS: Record<string, string> = {
  revenue: "Columns for what was booked, with the plan drawn over them",
  dual: "Demand in tonnes against a temperature that needs its own scale",
  cloud: "Three services piled into one column, with the total over the stack",
  target: "A plan as a line and the delivered units as markers on the same months",
  campaigns: "One cloud of campaign points, plotted by two numbers",
  mixed: "Columns on month names and markers whose x is a number",
};

const SHAPE_LABELS: Record<string, string> = {
  full: "Both lists the same length",
  extended: "The second list runs two months past the end",
  gap: "One month's answer is missing from the second list",
};

const SIDE_LABELS: Record<string, string> = {
  left: "On the same scale as the rest",
  right: "On a scale of its own",
};

const BAR_MODE_LABELS: Record<string, string> = {
  group: "Side by side within the band",
  stack: "Piled into one column",
  percent: "Piled and scaled to the full height",
};

const STACK_LABELS: Record<string, string> = {
  shared: "One stack — the columns pile on each other",
  each: "A stack of its own each — the columns are drawn on top of each other",
};

const LINE_STYLE_LABELS: Record<string, string> = {
  solid: "Unbroken",
  dashed: "Dashed",
  dotted: "Dotted",
};

const CURVE_LABELS: Record<string, string> = {
  linear: "Straight between the vertices",
  smooth: "Curved through them",
  step: "In steps",
};

const NULLS_LABELS: Record<string, string> = {
  gap: "Break the stroke there",
  connect: "Join across it",
  zero: "Drop to nought and carry on",
};

const MARKER_LABELS: Record<string, string> = {
  circle: "Round",
  square: "Square",
  triangle: "Triangle",
  diamond: "Diamond",
  cross: "Cross — struck in outline, not filled",
  star: "Star",
};

const COLOUR_LABELS: Record<string, string> = {
  palette: "Whatever the palette gives that position",
  known: `A tone the theme knows (${KNOWN_TONE})`,
  unknown: `A tone the theme has never heard of (${UNKNOWN_TONE})`,
};

const LEFT_FORMAT_LABELS: Record<string, string> = {
  kit: "The kit's own compact form",
  thousands: "Thousands, with a K on the end",
  oneDecimal: "One decimal place, exactly as counted",
};

const CARD_FORMAT_LABELS: Record<string, string> = {
  kit: "The kit's own compact form",
  named: "The series' own name in front of the figure",
  rounded: "Rounded to the nearest whole, with no suffix",
};

const CARD_MODE_LABELS: Record<string, string> = {
  shared: "Every series with an answer at that position",
  follow: "Only the one nearest the pointer",
};

const LOADER_TYPES: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

// ── Readers ──────────────────────────────────────────────────────────────────

const word = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : fallback;
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

const num = (state: PlaygroundState, id: string): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};

export const recipeOf = (state: PlaygroundState): ComboRecipe =>
  COMBO_RECIPES[word(state, "recipe", "revenue")] ?? COMBO_RECIPES.revenue;

export const shapeOf = (state: PlaygroundState): string => word(state, "shape", "full");

export const sideOf = (state: PlaygroundState): string => word(state, "axisSide", "left");

const specsOf = (state: PlaygroundState): readonly ComboSeriesSpec[] =>
  recipeOf(state).series;

/** The series the side, colour and second-scale levers act on. */
export const targetSpecOf = (state: PlaygroundState): ComboSeriesSpec | null => {
  const named = recipeOf(state).axisTarget;
  if (!named) return null;
  return recipeOf(state).series.find((spec) => spec.name === named) ?? null;
};

export const targetIndexOf = (state: PlaygroundState): number => {
  const recipe = recipeOf(state);
  const target = targetSpecOf(state);
  return target ? recipe.series.indexOf(target) : -1;
};

const hasKind = (state: PlaygroundState, kind: ComboSeriesSpec["kind"]): boolean =>
  specsOf(state).some((spec) => spec.kind === kind);

const barCount = (state: PlaygroundState): number =>
  specsOf(state).filter((spec) => spec.kind === "bar").length;

/** A series plotted by a number rather than a name takes the points list. */
const isNumericSeries = (spec: ComboSeriesSpec): boolean =>
  spec.kind === "scatter" && !!spec.xField && spec.xField !== "category";

/** The list a series is drawn from, which is also the name its code uses. */
export const sourceIdOf = (spec: ComboSeriesSpec): string =>
  isNumericSeries(spec) ? "pointRows" : spec.second ? "secondRows" : "mainRows";

export const SOURCE_IDS: readonly string[] = ["mainRows", "secondRows", "pointRows"];

const columnsFor = (recipe: ComboRecipe, specs: readonly ComboSeriesSpec[]): string[] => {
  const out: string[] = [];
  for (const spec of specs) {
    const columns = isNumericSeries(spec)
      ? [spec.xField as string, spec.valueField]
      : [spec.valueField];
    for (const column of columns) if (!out.includes(column)) out.push(column);
  }
  // The recipe's own columns come first where they are used, so the printed rows
  // read in the order the chart was written rather than alphabetically.
  return out.sort((a, b) => recipe.columns.indexOf(a) - recipe.columns.indexOf(b));
};

/** The rows one list holds, for the stage and for the snippet in one place. */
export const rowsFor = (state: PlaygroundState, sourceId: string): ComboRow[] => {
  const recipe = recipeOf(state);
  const specs = recipe.series.filter((spec) => sourceIdOf(spec) === sourceId);
  if (specs.length === 0) return [];
  const stretch = specs.some((spec) => spec.second === true);
  return comboRowsOf(columnsFor(recipe, specs), shapeOf(state), stretch);
};

/** Whether any series is plotted by a number, which is what unbands the axis. */
export const isNumericX = (state: PlaygroundState): boolean =>
  specsOf(state).some(isNumericSeries);

// ── The field list ───────────────────────────────────────────────────────────

const rootSet = "root";
const barSet = "bar";
const lineSet = "line";
const scatterSet = "scatter";
const xAxisSet = "xAxis";
const leftAxisSet = "leftAxis";
const rightAxisSet = "rightAxis";
const legendSet = "legend";
const cardSet = "card";

const stacked = (state: PlaygroundState): boolean =>
  word(state, "barMode", "group") !== "group";

export const COMBO_FIELDS: PlaygroundField[] = [
  // — The series —
  {
    id: "recipe",
    kind: "choice",
    group: "series",
    label: "What is mounted",
    prop: null,
    default: "revenue",
    options: pick(COMBO_RECIPE_IDS, RECIPE_LABELS),
  },
  {
    id: "shape",
    kind: "choice",
    group: "series",
    label: "The two lists, lengthwise",
    prop: null,
    default: "full",
    options: pick(["full", "extended", "gap"], SHAPE_LABELS),
    when: (state) => recipeOf(state).series.length > 1,
  },
  {
    id: "axisSide",
    kind: "choice",
    group: "series",
    label: "The scale the second series is measured against",
    prop: null,
    default: "left",
    options: pick(["left", "right"], SIDE_LABELS),
    when: (state) => targetSpecOf(state) !== null,
  },
  {
    id: "rightAxisEl",
    kind: "toggle",
    group: "series",
    label: "Write the second scale's element",
    prop: null,
    default: true,
    when: (state) => targetSpecOf(state) !== null && sideOf(state) === "right",
  },

  // — The columns —
  {
    id: "barMode",
    kind: "choice",
    group: "bars",
    label: "How the band is shared",
    prop: "mode",
    set: barSet,
    default: "group",
    options: pick(["group", "stack", "percent"], BAR_MODE_LABELS),
    when: (state) => barCount(state) > 0,
  },
  {
    id: "stackSharing",
    kind: "choice",
    group: "bars",
    label: "Which columns pile on each other",
    prop: null,
    default: "shared",
    options: pick(["shared", "each"], STACK_LABELS),
    when: (state) => barCount(state) > 1 && stacked(state),
  },
  {
    id: "barOrientation",
    kind: "choice",
    group: "bars",
    label: "Which way the columns run",
    prop: "orientation",
    set: barSet,
    default: "vertical",
    options: [
      { label: "Standing on the category strip", value: "vertical" },
      { label: "Sideways, measured off the value axis", value: "horizontal" },
    ],
    when: (state) => barCount(state) > 0 && !isNumericX(state),
  },
  {
    id: "cornerRadius",
    kind: "number",
    group: "bars",
    label: "Rounded cap on each column",
    prop: "cornerRadius",
    set: barSet,
    default: 0,
    docDefault: 0,
    min: 0,
    max: 14,
    step: 1,
    when: (state) => barCount(state) > 0,
  },
  {
    id: "segmentGap",
    kind: "number",
    group: "bars",
    label: "Slit between stacked segments",
    prop: "segmentGap",
    set: barSet,
    default: 0,
    docDefault: 0,
    min: 0,
    max: 8,
    step: 1,
    when: (state) => barCount(state) > 0 && stacked(state),
  },
  {
    id: "seriesColour",
    kind: "choice",
    group: "bars",
    label: "The second series' colour",
    prop: null,
    default: "palette",
    options: pick(["palette", "known", "unknown"], COLOUR_LABELS),
    when: (state) => targetSpecOf(state) !== null,
  },

  // — The line —
  {
    id: "lineStyle",
    kind: "choice",
    group: "line",
    label: "The stroke",
    prop: "lineStyle",
    set: lineSet,
    default: "solid",
    options: pick(["solid", "dashed", "dotted"], LINE_STYLE_LABELS),
    when: (state) => hasKind(state, "line"),
  },
  {
    id: "lineStrokeWidth",
    kind: "number",
    group: "line",
    label: "Stroke width",
    prop: "lineStrokeWidth",
    set: lineSet,
    default: 2,
    docDefault: 2,
    min: 0.5,
    max: 6,
    step: 0.5,
    when: (state) => hasKind(state, "line"),
  },
  {
    id: "curve",
    kind: "choice",
    group: "line",
    label: "How the vertices are joined",
    prop: "curve",
    set: lineSet,
    default: "linear",
    options: pick(["linear", "smooth", "step"], CURVE_LABELS),
    when: (state) => hasKind(state, "line"),
  },
  {
    id: "showMarkers",
    kind: "toggle",
    group: "line",
    label: "A dot at every vertex",
    prop: "showMarkers",
    set: lineSet,
    default: false,
    when: (state) => hasKind(state, "line"),
  },
  {
    id: "fillOpacity",
    kind: "number",
    group: "line",
    label: "The wash under the stroke",
    prop: "fillOpacity",
    set: lineSet,
    default: 0,
    docDefault: 0,
    min: 0,
    max: 0.6,
    step: 0.05,
    when: (state) => hasKind(state, "line"),
  },
  {
    id: "connectNulls",
    kind: "choice",
    group: "line",
    label: "What the stroke does at a missing answer",
    prop: "connectNulls",
    set: lineSet,
    default: "gap",
    options: pick(["gap", "connect", "zero"], NULLS_LABELS),
    when: (state) => hasKind(state, "line") && shapeOf(state) === "gap",
  },

  // — The markers —
  {
    id: "scatterShape",
    kind: "choice",
    group: "scatter",
    label: "The marker",
    prop: "markerShape",
    set: scatterSet,
    default: "circle",
    options: pick(
      ["circle", "square", "triangle", "diamond", "cross", "star"],
      MARKER_LABELS,
    ),
    when: (state) => hasKind(state, "scatter"),
  },
  {
    id: "scatterBorder",
    kind: "number",
    group: "scatter",
    label: "Marker border",
    prop: "borderWidth",
    set: scatterSet,
    default: 0,
    docDefault: 0,
    min: 0,
    max: 4,
    step: 1,
    when: (state) => hasKind(state, "scatter"),
  },
  {
    id: "scatterOpacity",
    kind: "number",
    group: "scatter",
    label: "Marker opacity",
    prop: "opacity",
    set: scatterSet,
    default: 1,
    docDefault: 1,
    min: 0.1,
    max: 1,
    step: 0.1,
    when: (state) => hasKind(state, "scatter"),
  },
  {
    id: "bubble",
    kind: "toggle",
    group: "scatter",
    label: "Size each marker by its own value",
    prop: null,
    default: false,
    when: (state) => hasKind(state, "scatter"),
  },

  // — The two scales —
  {
    id: "axesEnabled",
    kind: "toggle",
    group: "axes",
    label: "Draw the value axes",
    prop: "axes",
    set: rootSet,
    default: true,
  },
  {
    id: "xLabel",
    kind: "text",
    group: "axes",
    label: "The category strip's title",
    prop: "label",
    set: xAxisSet,
    default: "",
    placeholder: "Nothing written",
    when: (state) => !isNumericX(state),
  },
  {
    id: "leftLabel",
    kind: "text",
    group: "axes",
    label: "The left scale's title",
    prop: "label",
    set: leftAxisSet,
    default: "",
    placeholder: "Nothing written",
  },
  {
    id: "leftTickCount",
    kind: "number",
    group: "axes",
    label: "Ticks asked for on the left scale",
    prop: "tickCount",
    set: leftAxisSet,
    default: 5,
    docDefault: 5,
    min: 2,
    max: 12,
    step: 1,
  },
  {
    id: "leftFormat",
    kind: "choice",
    group: "axes",
    label: "How the left ticks are written",
    prop: null,
    default: "kit",
    options: pick(["kit", "thousands", "oneDecimal"], LEFT_FORMAT_LABELS),
  },
  {
    id: "rightLabel",
    kind: "text",
    group: "axes",
    label: "The second scale's title",
    prop: "label",
    set: rightAxisSet,
    default: "",
    placeholder: "Nothing written",
    when: (state) => targetSpecOf(state) !== null && sideOf(state) === "right",
  },

  // — Chips, card and pointer —
  {
    id: "legendOn",
    kind: "toggle",
    group: "chrome",
    label: "The row of chips",
    prop: null,
    default: true,
  },
  {
    id: "legendOrientation",
    kind: "choice",
    group: "chrome",
    label: "Where the chips sit",
    prop: "orientation",
    set: legendSet,
    default: "horizontal",
    options: [
      { label: "In a row under the plot", value: "horizontal" },
      { label: "In a column against the far edge", value: "vertical" },
    ],
    when: (state) => flag(state, "legendOn"),
  },
  {
    id: "cardOn",
    kind: "toggle",
    group: "chrome",
    label: "The card",
    prop: null,
    default: true,
  },
  {
    id: "cardMode",
    kind: "choice",
    group: "chrome",
    label: "Who gets a row in the card",
    prop: "mode",
    set: cardSet,
    default: "shared",
    options: pick(["shared", "follow"], CARD_MODE_LABELS),
    when: (state) => flag(state, "cardOn"),
  },
  {
    id: "cardFormat",
    kind: "choice",
    group: "chrome",
    label: "How the card writes a figure",
    prop: null,
    default: "kit",
    options: pick(["kit", "named", "rounded"], CARD_FORMAT_LABELS),
    when: (state) => flag(state, "cardOn"),
  },
  {
    id: "hoverOn",
    kind: "toggle",
    group: "chrome",
    label: "Let the pointer in",
    prop: null,
    default: true,
  },
  {
    id: "hoverDim",
    kind: "choice",
    group: "chrome",
    label: "What the pointer leaves in the dark",
    prop: "hoverDim",
    set: rootSet,
    default: "1",
    docDefault: "1",
    valueType: "number",
    options: [
      { label: "Nothing — every series stays lit", value: "1" },
      { label: "Everything outside the card, to 60%", value: "0.6" },
      { label: "Everything outside the card, to 15%", value: "0.15" },
    ],
    when: (state) => flag(state, "hoverOn"),
  },

  // — The box, the entrance and the name —
  {
    id: "renderer",
    kind: "choice",
    group: "chart",
    label: "The painter",
    prop: null,
    default: "svg",
    options: [
      { label: "SVG — the marks are in the document", value: "svg" },
      { label: "Canvas — the marks are painted, not written", value: "canvas" },
    ],
  },
  {
    id: "height",
    kind: "number",
    group: "chart",
    label: "How tall the box is",
    prop: "height",
    set: rootSet,
    default: 440,
    docDefault: 400,
    min: 240,
    max: 640,
    step: 10,
  },
  {
    id: "titleOn",
    kind: "toggle",
    group: "chart",
    label: "Write the title above the plot",
    prop: null,
    default: true,
  },
  {
    id: "animate",
    kind: "toggle",
    group: "chart",
    label: "Play the entrance",
    prop: null,
    default: true,
  },
  {
    id: "animDuration",
    kind: "number",
    group: "chart",
    label: "How long it takes",
    prop: null,
    default: 1000,
    min: 0,
    max: 4000,
    step: 250,
    when: (state) => flag(state, "animate"),
  },
  {
    id: "loading",
    kind: "toggle",
    group: "chart",
    label: "Hold the plot behind a loader",
    prop: "loading",
    set: rootSet,
    default: false,
  },
  {
    id: "loaderType",
    kind: "choice",
    group: "chart",
    label: "Which loader",
    prop: "loaderType",
    set: rootSet,
    default: "skeleton",
    options: LOADER_TYPES,
    when: (state) => flag(state, "loading"),
  },
  {
    id: "ariaLabel",
    kind: "text",
    group: "chart",
    label: "What the chart is announced as",
    prop: null,
    set: rootSet,
    default: CHART_ARIA,
    placeholder: "Nothing written",
    emit: (value) =>
      typeof value === "string" && value.length > 0 ? `ariaLabel="${value}"` : null,
  },
];

export const COMBO_FIELD_IDS: readonly string[] = COMBO_FIELDS.map((field) => field.id);

/** The levers: what the panel edits that never reaches the printed source. */
export const COMBO_LEVER_IDS: readonly string[] = COMBO_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/**
 * What the kit draws rather than how it paints it: everything that changes the
 * children it is handed, the scales, the marks or the entrance, so moving one of
 * these replays the chart instead of leaving a half-grown combo on screen. The
 * entrance's own length and easing are left out — they are the clock, not the
 * picture.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    word(state, "recipe", "revenue"),
    shapeOf(state),
    sideOf(state),
    flag(state, "rightAxisEl") ? 1 : 0,
    word(state, "barMode", "group"),
    word(state, "stackSharing", "shared"),
    word(state, "barOrientation", "vertical"),
    num(state, "cornerRadius"),
    num(state, "segmentGap"),
    word(state, "seriesColour", "palette"),
    word(state, "lineStyle", "solid"),
    num(state, "lineStrokeWidth"),
    word(state, "curve", "linear"),
    flag(state, "showMarkers") ? 1 : 0,
    num(state, "fillOpacity"),
    word(state, "connectNulls", "gap"),
    word(state, "scatterShape", "circle"),
    num(state, "scatterBorder"),
    num(state, "scatterOpacity"),
    flag(state, "bubble") ? 1 : 0,
    flag(state, "axesEnabled") ? 1 : 0,
    word(state, "xLabel", ""),
    word(state, "leftLabel", ""),
    num(state, "leftTickCount"),
    word(state, "leftFormat", "kit"),
    word(state, "rightLabel", ""),
    flag(state, "legendOn") ? 1 : 0,
    word(state, "legendOrientation", "horizontal"),
    flag(state, "cardOn") ? 1 : 0,
    word(state, "cardMode", "shared"),
    word(state, "cardFormat", "kit"),
    flag(state, "hoverOn") ? 1 : 0,
    word(state, "hoverDim", "1"),
    word(state, "renderer", "svg"),
    num(state, "height"),
    flag(state, "titleOn") ? 1 : 0,
    flag(state, "animate") ? 1 : 0,
    // The clock has to be in the key: the kit's own trigger is the row signature, so without a remount
    // the lever that lengthens the entrance would lengthen nothing anybody could see.
    num(state, "animDuration"),
    flag(state, "loading") ? 1 : 0,
    word(state, "loaderType", "skeleton"),
    // The announced name is deliberately left out. It is a string the root reads on every render, so
    // retyping it repaints the label on the image in place; mounting the whole chart again for a rename
    // would replay an entrance the reader never asked for.
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

const leftFormatAttr = (state: PlaygroundState): string | null => {
  const mode = word(state, "leftFormat", "kit");
  if (mode === "thousands") return "format={(t) => `${(t / 1000).toFixed(0)}K`}";
  if (mode === "oneDecimal") return "format={(t) => t.toFixed(1)}";
  return null;
};

const cardFormatAttr = (state: PlaygroundState): string | null => {
  const mode = word(state, "cardFormat", "kit");
  if (mode === "named") return "itemFormat={(value, name) => `${name}: ${value}`}";
  if (mode === "rounded") return "itemFormat={(value) => Math.round(value).toString()}";
  return null;
};

const colourAttrOf = (state: PlaygroundState): string | null => {
  const mode = word(state, "seriesColour", "palette");
  if (mode === "known") return `color="${KNOWN_TONE}"`;
  if (mode === "unknown") return `color="${UNKNOWN_TONE}"`;
  return null;
};

/** The stack id the kit would be handed for one column series. */
const stackIdOf = (state: PlaygroundState, spec: ComboSeriesSpec): string =>
  word(state, "stackSharing", "shared") === "each"
    ? spec.name.toLowerCase().replace(/[^a-z0-9]/g, "")
    : "all";

const seriesAttrsOf = (
  state: PlaygroundState,
  spec: ComboSeriesSpec,
  index: number,
  h: PlaygroundCodeContext["h"],
): string[] => {
  const attrs: string[] = [`data={${h.constName(sourceIdOf(spec))}}`];
  const side =
    targetIndexOf(state) === index && sideOf(state) === "right" ? "right" : "left";
  if (spec.kind === "scatter") {
    const xField = isNumericSeries(spec) ? (spec.xField as string) : "category";
    attrs.push(`xField="${xField}"`, `yField="${spec.valueField}"`);
    if (flag(state, "bubble")) attrs.push(`sizeField="${spec.valueField}"`);
    if (side === "right") attrs.push('yFieldAxis="right"');
    attrs.push(...h.props({ set: scatterSet }));
  } else if (spec.kind === "line") {
    attrs.push('categoryXField="category"', `valueYField="${spec.valueField}"`);
    if (side === "right") attrs.push('yFieldAxis="right"');
    attrs.push(...h.props({ set: lineSet }));
  } else {
    attrs.push('categoryXField="category"', `valueYField="${spec.valueField}"`);
    attrs.push(...h.props({ set: barSet }));
    if (barCount(state) > 1 && stacked(state)) {
      attrs.push(`stackId="${stackIdOf(state, spec)}"`);
    }
  }
  attrs.push(`name="${spec.name}"`);
  if (targetIndexOf(state) === index) {
    const colour = colourAttrOf(state);
    if (colour) attrs.push(colour);
  }
  return attrs;
};

export const comboCode = ({ state, h }: PlaygroundCodeContext): string => {
  const recipe = recipeOf(state);
  const rootTag = word(state, "renderer", "svg") === "canvas" ? "Chart.Canvas" : "Chart.Svg";

  const rootAttrs = [
    ...h.props({ set: rootSet }),
    ...(flag(state, "animate")
      ? [
          `animation={{ duration: ${num(state, "animDuration")}, easing: "easeOutQuart" }}`,
        ]
      : ["animation={false}"]),
  ];

  const children: (string | null)[] = [];
  if (flag(state, "titleOn")) {
    children.push(
      h.element(
        "Chart.Title",
        [`title="${CHART_TITLE}"`, `subtitle="${recipe.subtitle}"`],
        2,
      ),
    );
  }
  recipe.series.forEach((spec, index) => {
    const tag =
      spec.kind === "bar" ? "Chart.Bar" : spec.kind === "line" ? "Chart.Line" : "Chart.Scatter";
    children.push(h.element(tag, seriesAttrsOf(state, spec, index, h), 2));
  });

  // The strip and the ticks come from these two elements and from nowhere else: a combo with no
  // cartesian child's axis written keeps its margins and loses its labels, so both are always
  // printed, exactly as every shipped combo writes them.
  children.push(h.element("Chart.XAxis", h.props({ set: xAxisSet }), 2));

  const leftAttrs = [...h.props({ set: leftAxisSet })];
  const leftFormat = leftFormatAttr(state);
  if (leftFormat) leftAttrs.push(leftFormat);
  children.push(h.element("Chart.YAxis", leftAttrs, 2));

  if (targetSpecOf(state) && sideOf(state) === "right" && flag(state, "rightAxisEl")) {
    children.push(
      h.element("Chart.YAxis", [...h.props({ set: rightAxisSet }), 'axis="right"'], 2),
    );
  }

  if (flag(state, "legendOn")) {
    children.push(h.element("Chart.Legend", h.props({ set: legendSet }), 2));
  }
  if (flag(state, "cardOn")) {
    const attrs = [...h.props({ set: cardSet })];
    const format = cardFormatAttr(state);
    if (format) attrs.push(format);
    children.push(h.element("Chart.Tooltip", attrs, 2));
  }
  // Without this element the root never mounts the rect that catches the
  // pointer, so the card, the crosshair and the dots all stay away.
  if (flag(state, "hoverOn")) {
    children.push(h.element("Chart.Hover", [], 2));
  }

  const body = h.element(
    rootTag,
    rootAttrs,
    0,
    h.indent(children.filter(Boolean).join("\n"), 2),
  );

  const decls = SOURCE_IDS.filter((id) =>
    recipe.series.some((spec) => sourceIdOf(spec) === id),
  ).map((id) => h.decl(id));

  return h.snippet({ imports: ["Chart"], decls, body });
};

// ── The config ───────────────────────────────────────────────────────────────

export const COMBO_GROUPS: PlaygroundGroup[] = [
  { id: "series", title: "The series mounted in one root", defaultOpen: true },
  { id: "bars", title: "The columns", defaultOpen: true },
  { id: "line", title: "The line" },
  { id: "scatter", title: "The markers" },
  { id: "axes", title: "The two scales" },
  { id: "chrome", title: "Chips, card and pointer" },
  { id: "chart", title: "The box, the entrance and the name" },
];

export const COMBO_CONFIG: PlaygroundConfig = {
  groups: COMBO_GROUPS,
  fields: COMBO_FIELDS,
  data: [
    {
      id: "mainRows",
      constName: "mainRows",
      prop: null,
      label: "The rows the first series is drawn from",
      note: "Written out rather than generated, so the rows the plot is drawn from are the rows the snippet declares.",
      emit: "source",
      when: (state) => recipeOf(state).series.some((spec) => sourceIdOf(spec) === "mainRows"),
      value: (state) => rowsFor(state, "mainRows"),
      source: (state) => rowsLiteral(rowsFor(state, "mainRows")),
    },
    {
      id: "secondRows",
      constName: "secondRows",
      prop: null,
      label: "The rows the second series is drawn from",
      note: "A list of its own: the series are not required to share a length, only to agree about the positions.",
      emit: "source",
      when: (state) => recipeOf(state).series.some((spec) => sourceIdOf(spec) === "secondRows"),
      value: (state) => rowsFor(state, "secondRows"),
      source: (state) => rowsLiteral(rowsFor(state, "secondRows")),
    },
    {
      id: "pointRows",
      constName: "pointRows",
      prop: null,
      label: "The points, each plotted by two numbers",
      note: "No month names in here, which is what turns the shared axis from bands into a numeric scale.",
      emit: "source",
      when: (state) => recipeOf(state).series.some((spec) => sourceIdOf(spec) === "pointRows"),
      value: (state) => rowsFor(state, "pointRows"),
      source: (state) => rowsLiteral(rowsFor(state, "pointRows")),
    },
  ],
};

/** The rows the stage mounts a series from — the same rows the snippet declares. */
export const stageRowsOf = (
  state: PlaygroundState,
  spec: ComboSeriesSpec,
): ComboRow[] => rowsFor(state, sourceIdOf(spec));
