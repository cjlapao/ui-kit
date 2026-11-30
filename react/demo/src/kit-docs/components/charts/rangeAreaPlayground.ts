import type { ChartAnimation, MultiToggleOption } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  chartCurveOptions,
  chartFillOptions,
  chartGridFadeOptions,
  chartGridOptions,
  chartLegendPositionOptions,
  chartRendererOptions,
  chartValuesOptions,
} from "../../shared/options";
import {
  AXIS_LABEL,
  BAND_NAME,
  CHART_TITLE,
  DAYS,
  HOLED_DAYS,
  SHORT_DAYS,
  SHORT_HOLED_DAYS,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
} from "./rangeAreaFixture";

/**
 * The Range Area playground: one field list that produces the controls, the stage's
 * props and the source the Code view prints.
 *
 * Same discipline as the Candlestick, Bar, Line and Pie pages: every field carries the
 * default the **kit** documents (`docDefault`) beside the value the stage opens on
 * (`default`), so a field sitting on its documented default prints nothing and a stage
 * that likes a heavy edge still prints `edgeStrokeWidth={5}`. Everything with more than
 * one prop behind it — the three fill answers, the two edge accessors, the axis chrome,
 * the value axis the corridor is measured on, the whole `animation` object — is a
 * `prop: null` lever printed by hand in `rangeAreaCode`.
 *
 * Three fields exist to teach something rather than to be useful. `connectNulls` is
 * offered with all three of its documented answers although a corridor cannot honour
 * two of them. `measure`'s third answer asks for a right-hand value axis the chart does
 * not have, which is the kit's own fallback rather than a mistake. `maxDataPoints` has
 * a setting whose answer is one point *over* the budget, because the stride rule keeps
 * the last row whatever it costs. All three print what the kit actually reads.
 */

// ── Local option lists ───────────────────────────────────────────────────────

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

/**
 * The corridor's fill, in the order `ChartFillStyle` declares it, plus the answer
 * nobody writes down: `Off` is not a style, it is the opacity of nothing, which is the
 * only way this series loses its band.
 */
const fillOptions: PlaygroundOption[] = choices(chartFillOptions);

/** How solid the band is. The kit's own number is 0.4. */
const fillOpacityOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "0.4" },
  { label: "Solid", value: "1" },
  { label: "Barely there", value: "0.12" },
];

/** How thick the two edge strokes are. The kit's own is two pixels. */
const edgeWidthOptions: PlaygroundOption[] = [
  { label: "Hairline", value: "0" },
  { label: "The kit's own", value: "2" },
  { label: "Heavy", value: "5" },
];

/**
 * `ConnectNulls`, all three of the answers the type allows. A corridor is the only
 * series in the kit where two of them are the same thing as the third: the band has
 * nothing to anchor to where an edge is missing.
 */
const connectNullsOptions: PlaygroundOption[] = [
  { label: "Break the band", value: "gap" },
  { label: "Bridge the gap", value: "connect" },
  { label: "Treat it as zero", value: "zero" },
];

/**
 * Which value axis the corridor is measured on, and the answer that asks for an axis
 * the chart does not contain: with no right scale registered, the left one is used.
 */
const measureOptions: PlaygroundOption[] = [
  { label: "The left axis", value: "left" },
  { label: "The right axis", value: "right" },
  { label: "Right, though nothing draws it", value: "orphan" },
];

/**
 * The point budget. Fourteen rows are drawn at any budget above that, `Six` thins them
 * to six, and `Seven` thins them by a stride of two and then keeps the last row as
 * well — which is eight, one over what was asked for.
 */
const maxPointsOptions: PlaygroundOption[] = [
  { label: "Every day", value: "" },
  { label: "Six at most", value: "6" },
  { label: "Seven at most", value: "7" },
];

/**
 * The corridor's colour. The kit's own answer is no answer at all: the first colour of
 * the palette, which is a violet the page has never named. The last option is a tone
 * the theme has never heard of, which falls back to that same palette colour rather than
 * to broken CSS.
 */
const colorOptions: PlaygroundOption[] = [
  { label: "The palette's first", value: "" },
  { label: "Sky", value: "sky" },
  { label: "Amber", value: "amber" },
  { label: "Periwinkle, which is not a colour", value: "periwinkle" },
];

const hoverDimOptions: PlaygroundOption[] = [
  { label: "No dimming", value: "1" },
  { label: "Soft", value: "0.7" },
  { label: "Strong", value: "0.4" },
];

const loaderTypeOptions: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

/** `TooltipMode`, in the order the union declares them. */
const tooltipModeOptions: PlaygroundOption[] = [
  { label: "Shared", value: "shared" },
  { label: "Follow", value: "follow" },
  { label: "Crosshair", value: "crosshair" },
];

/**
 * `AxisBadgesProps["mode"]`. The kit's own answer shows the pills only while a pointer
 * is over the plot, which is why the stage opens on the one that is visible on its own.
 */
const badgeModeOptions: PlaygroundOption[] = [
  { label: "The last day, always", value: "endpoints" },
  { label: "Only under the pointer", value: "hover" },
  { label: "Both", value: "both" },
];

const axesOptions: PlaygroundOption[] = [
  { label: "Full axes", value: "all" },
  { label: "Labels only", value: "labels" },
  { label: "No axes", value: "none" },
];

/** How many ticks the value axis is asked for. The kit's own is five. */
const tickCountOptions: PlaygroundOption[] = [
  { label: "Few", value: "3" },
  { label: "The kit's own", value: "5" },
  { label: "Many", value: "8" },
];

/**
 * `ChartAnimationType`. A corridor reads `fade` and `sweep` by name, and both of them
 * hand it the settled geometry on the first frame: what is left is the group's own
 * opacity, which only `fade` scales. Every other name — `grow`, and `radial` too —
 * raises the two edges out of the bottom of the plot behind a clip that widens.
 */
const animTypeOptions: PlaygroundOption[] = [
  { label: "Grow from the baseline", value: "grow" },
  { label: "Fade in", value: "fade" },
  { label: "Wipe in from the left", value: "sweep" },
  { label: "Radial (grows like Grow)", value: "radial" },
];

/** The kit's own `EASING_PRESETS`, in the order `animation.ts` lists them. */
const easingOptions: PlaygroundOption[] = [
  "easeOutQuart",
  "easeOutCubic",
  "easeInOutCubic",
  "easeInQuart",
  "easeOutBounce",
  "easeOutElastic",
  "linear",
].map((name) => ({ label: name, value: name }));

// ── Groups ───────────────────────────────────────────────────────────────────

export const RANGE_AREA_GROUPS: PlaygroundGroup[] = [
  { id: "chart", title: "Chart", defaultOpen: true },
  { id: "series", title: "Series", defaultOpen: true },
  { id: "axes", title: "Axes" },
  { id: "layout", title: "Layout" },
  { id: "motion", title: "Motion" },
];

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints five.

const rootSet = "root";
const seriesSet = "series";
const tooltipSet = "tooltip";
const axisSet = "axis";
const badgeSet = "badge";

export const RANGE_AREA_FIELDS: PlaygroundField[] = [
  {
    id: "renderer",
    label: "Renderer",
    kind: "choice",
    group: "chart",
    options: choices(chartRendererOptions),
    default: "svg",
    prop: null,
  },
  {
    id: "values",
    label: "Show Values",
    kind: "choice",
    group: "chart",
    options: choices(chartValuesOptions),
    default: "popup",
    prop: null,
  },
  {
    id: "badgeMode",
    label: "Badge readout",
    kind: "choice",
    group: "chart",
    options: badgeModeOptions,
    default: "endpoints",
    // "hover": the pills exist only while a pointer is over the plot, which is the
    // difference between a readout and a decoration.
    docDefault: "hover",
    prop: "mode",
    set: badgeSet,
    when: (state) => badgesShownOf(state),
  },
  {
    id: "tooltipMode",
    label: "Popup",
    kind: "choice",
    group: "chart",
    options: tooltipModeOptions,
    default: "shared",
    docDefault: "shared",
    prop: "mode",
    set: tooltipSet,
  },
  {
    id: "hoverDim",
    label: "Dim the rest",
    kind: "choice",
    group: "chart",
    options: hoverDimOptions,
    default: "1",
    docDefault: "1",
    valueType: "number",
    prop: "hoverDim",
    set: rootSet,
  },
  {
    id: "loading",
    label: "Loading",
    kind: "toggle",
    group: "chart",
    default: false,
    prop: "loading",
    set: rootSet,
  },
  {
    id: "loaderType",
    label: "Loader kind",
    kind: "choice",
    group: "chart",
    options: loaderTypeOptions,
    default: "skeleton",
    docDefault: "skeleton",
    prop: "loaderType",
    set: rootSet,
  },

  {
    id: "curve",
    label: "Curve",
    kind: "choice",
    group: "series",
    options: choices(chartCurveOptions),
    default: "linear",
    docDefault: "linear",
    prop: "curve",
    set: seriesSet,
  },
  {
    id: "color",
    label: "Colour",
    kind: "choice",
    group: "series",
    options: colorOptions,
    default: "",
    docDefault: "",
    prop: "color",
    set: seriesSet,
  },
  {
    id: "fill",
    label: "Band",
    kind: "choice",
    group: "series",
    options: fillOptions,
    default: "gradient",
    // The union has two members and this control has three answers: `Off` is not one of
    // them, it is the opacity of nothing, printed by hand.
    docDefault: "gradient",
    prop: null,
  },
  {
    id: "fillOpacity",
    label: "Band opacity",
    kind: "choice",
    group: "series",
    options: fillOpacityOptions,
    default: "0.4",
    docDefault: "0.4",
    valueType: "number",
    prop: "fillOpacity",
    set: seriesSet,
    when: (state) => fillOf(state) !== "off",
  },
  {
    id: "fillDirection",
    label: "Fade across",
    kind: "choice",
    group: "series",
    options: [
      { label: "Down the plot", value: "vertical" },
      { label: "Along the plot", value: "horizontal" },
    ],
    default: "vertical",
    docDefault: "vertical",
    prop: "fillDirection",
    set: seriesSet,
    when: (state) => fillOf(state) === "gradient",
  },
  {
    id: "showEdges",
    label: "Stroke the edges",
    kind: "toggle",
    group: "series",
    default: true,
    docDefault: true,
    prop: "showEdges",
    set: seriesSet,
  },
  {
    id: "edgeStrokeWidth",
    label: "Edge width",
    kind: "choice",
    group: "series",
    options: edgeWidthOptions,
    default: "2",
    docDefault: "2",
    valueType: "number",
    prop: "edgeStrokeWidth",
    set: seriesSet,
    when: (state) => showEdgesOf(state),
  },
  {
    id: "hole",
    label: "Lose one night's low",
    kind: "toggle",
    group: "series",
    default: false,
    // Not an attribute of its own: it swaps the rows for the same days with one edge
    // left out, which is what puts a gap in the corridor at all.
    prop: null,
  },
  {
    id: "connectNulls",
    label: "Missing edge",
    kind: "choice",
    group: "series",
    options: connectNullsOptions,
    default: "gap",
    docDefault: "gap",
    prop: "connectNulls",
    set: seriesSet,
    when: (state) => holeOf(state),
  },
  {
    id: "measure",
    label: "Measured on",
    kind: "choice",
    group: "series",
    options: measureOptions,
    default: "left",
    // `yFieldAxis` plus, for one of the three answers, a second value axis: printed by
    // hand because no single attribute covers it.
    prop: null,
  },
  {
    id: "maxDataPoints",
    label: "Point budget",
    kind: "choice",
    group: "series",
    options: maxPointsOptions,
    default: "",
    docDefault: "",
    valueType: "number",
    prop: "maxDataPoints",
    set: seriesSet,
  },
  {
    id: "accessors",
    label: "Short field names",
    kind: "toggle",
    group: "series",
    default: false,
    // Not an attribute of its own either: it swaps the rows for the same days under
    // two shorter keys, which is what puts the two edge accessors on the element.
    prop: null,
  },

  {
    id: "axes",
    label: "Axis chrome",
    kind: "choice",
    group: "axes",
    options: axesOptions,
    default: "all",
    prop: null,
  },
  {
    id: "grid",
    label: "Gridlines",
    kind: "choice",
    group: "axes",
    options: choices(chartGridOptions),
    default: "solid",
    docDefault: "solid",
    prop: null,
  },
  {
    id: "gridFade",
    label: "Grid opacity",
    kind: "choice",
    group: "axes",
    options: choices(chartGridFadeOptions),
    default: "1",
    docDefault: "1",
    valueType: "number",
    prop: "gridOpacity",
    set: axisSet,
  },
  {
    id: "ticks",
    label: "Value ticks",
    kind: "choice",
    group: "axes",
    options: tickCountOptions,
    default: "5",
    docDefault: "5",
    valueType: "number",
    prop: "tickCount",
    set: axisSet,
  },
  {
    id: "axisLabel",
    label: "Unit label",
    kind: "toggle",
    group: "axes",
    default: true,
    prop: null,
  },

  {
    id: "legend",
    label: "Legend",
    kind: "choice",
    group: "layout",
    options: choices(chartLegendPositionOptions),
    default: "top",
    prop: null,
  },
  {
    id: "height",
    label: "Height",
    kind: "number",
    group: "layout",
    default: 380,
    docDefault: 400,
    min: 240,
    max: 640,
    step: 20,
    prop: "height",
    set: rootSet,
  },

  {
    id: "animate",
    label: "Animate",
    kind: "toggle",
    group: "motion",
    default: true,
    prop: null,
  },
  {
    id: "animType",
    label: "Entrance",
    kind: "choice",
    group: "motion",
    options: animTypeOptions,
    default: "grow",
    docDefault: "grow",
    prop: null,
    when: (state) => animateOf(state),
  },
  {
    id: "easing",
    label: "Easing",
    kind: "choice",
    group: "motion",
    options: easingOptions,
    default: "easeOutQuart",
    docDefault: "easeOutQuart",
    prop: null,
    when: (state) => animateOf(state),
  },
  {
    id: "duration",
    label: "Duration",
    kind: "number",
    group: "motion",
    default: 1000,
    docDefault: 1000,
    min: 0,
    max: 3000,
    step: 100,
    prop: null,
    when: (state) => animateOf(state),
  },
];

// ── Readers ──────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : fallback;
};

/**
 * A control's number, whichever way the control delivered it. The `Input` hands a
 * `number` over, and a choice whose options are numbers hands the string over — which
 * is fine for the printer, whose `valueType: "number"` writes it back bare, and would
 * quietly mean "the kit's own value" if the stage trusted `typeof` alone.
 */
const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

export const rendererOf = (state: PlaygroundState): string =>
  text(state, "renderer", "svg");
export const valuesOf = (state: PlaygroundState): string =>
  text(state, "values", "popup");
export const tooltipModeOf = (state: PlaygroundState): string =>
  text(state, "tooltipMode", "shared");
export const hoverDimOf = (state: PlaygroundState): number =>
  num(state, "hoverDim", 1);
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): "skeleton" | "spinner" | "progress" => {
  const kind = text(state, "loaderType", "skeleton");
  return kind === "spinner" || kind === "progress" ? kind : "skeleton";
};

export const curveOf = (state: PlaygroundState): string =>
  text(state, "curve", "linear");
export const colorOf = (state: PlaygroundState): string => text(state, "color", "");

/** Which of the three band answers the lever asks for. */
export const fillOf = (state: PlaygroundState): "gradient" | "flat" | "off" => {
  const which = text(state, "fill", "gradient");
  return which === "flat" || which === "off" ? which : "gradient";
};

/** The band's opacity, or null when the caller asks for the kit's own 0.4. */
export const fillOpacityOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "fillOpacity", "0.4");
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

export const fillDirectionOf = (state: PlaygroundState): "vertical" | "horizontal" =>
  text(state, "fillDirection", "vertical") === "horizontal" ? "horizontal" : "vertical";

export const showEdgesOf = (state: PlaygroundState): boolean => flag(state, "showEdges");

/** The edge width, or null for the two pixels the registry writes for an absent one. */
export const edgeWidthOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "edgeStrokeWidth", "2");
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

export const holeOf = (state: PlaygroundState): boolean => flag(state, "hole");
export const compactOf = (state: PlaygroundState): boolean => flag(state, "accessors");

export const connectNullsOf = (state: PlaygroundState): "gap" | "connect" | "zero" => {
  const which = text(state, "connectNulls", "gap");
  return which === "connect" || which === "zero" ? which : "gap";
};

export const measureOf = (state: PlaygroundState): "left" | "right" | "orphan" => {
  const which = text(state, "measure", "left");
  return which === "right" || which === "orphan" ? which : "left";
};

/** The point budget, or null when every row is to be drawn. */
export const maxPointsOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "maxDataPoints", "");
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

export const axesOf = (state: PlaygroundState): string => text(state, "axes", "all");
export const gridOf = (state: PlaygroundState): string => text(state, "grid", "solid");
export const gridFadeOf = (state: PlaygroundState): number =>
  num(state, "gridFade", 1);
export const ticksOf = (state: PlaygroundState): number => num(state, "ticks", 5);
export const axisLabelOf = (state: PlaygroundState): boolean =>
  flag(state, "axisLabel");

export const legendOf = (state: PlaygroundState): "top" | "bottom" =>
  text(state, "legend", "top") === "bottom" ? "bottom" : "top";
export const heightOf = (state: PlaygroundState): number => num(state, "height", 380);

export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string =>
  text(state, "animType", "grow");
export const easingOf = (state: PlaygroundState): string =>
  text(state, "easing", "easeOutQuart");
export const durationOf = (state: PlaygroundState): number =>
  num(state, "duration", 1000);

export const subtitleOf = (state: PlaygroundState): string =>
  rendererOf(state) === "canvas" ? SUBTITLE_CANVAS : SUBTITLE_SVG;

/**
 * The root's `animation` prop: false when the entrance is off, nothing at all when
 * every key sits on the kit's own default, and the object holding only the keys that
 * moved otherwise. Those defaults are 1000 ms, `"easeOutQuart"` and `"grow"`, the
 * last of them read off `ChartRoot`'s `animation.type ?? "grow"`.
 */
export const animationOf = (
  state: PlaygroundState,
): ChartAnimation | false | undefined => {
  if (!animateOf(state)) return false;
  const keys: Record<string, string | number> = {};
  if (animTypeOf(state) !== "grow") keys.type = animTypeOf(state);
  if (easingOf(state) !== "easeOutQuart") keys.easing = easingOf(state);
  if (durationOf(state) !== 1000) keys.duration = durationOf(state);
  if (Object.keys(keys).length === 0) return undefined;
  return keys as ChartAnimation;
};

export const tooltipShownOf = (state: PlaygroundState): boolean => {
  const values = valuesOf(state);
  return values === "popup" || values === "both";
};

export const badgeModeOf = (state: PlaygroundState): "hover" | "endpoints" | "both" => {
  const which = text(state, "badgeMode", "endpoints");
  return which === "hover" || which === "both" ? which : "endpoints";
};

export const badgesShownOf = (state: PlaygroundState): boolean => {
  const values = valuesOf(state);
  return values === "y-axis" || values === "both";
};

/** The data source the current pair of row levers asks for. */
export const dataIdOf = (state: PlaygroundState): string => {
  const compact = compactOf(state);
  const holed = holeOf(state);
  if (compact) return holed ? "shortHoled" : "short";
  return holed ? "holed" : "rows";
};

/** The rows the stage draws and the Code view prints: same days, four shapes. */
export const rowsOf = (state: PlaygroundState): readonly unknown[] => {
  const compact = compactOf(state);
  const holed = holeOf(state);
  if (compact) return holed ? SHORT_HOLED_DAYS : SHORT_DAYS;
  return holed ? HOLED_DAYS : DAYS;
};

/**
 * The axis attributes both value axes are handed. The two levers of this group are here
 * rather than in the field list because each stands for a prop of its own — and the x
 * axis reads none of them once the days are labelled by name, which is the point the
 * page makes about the gridlines.
 */
export const axisAttrsOf = (state: PlaygroundState): string[] => {
  const attrs: string[] = [];
  if (gridOf(state) === "off") attrs.push("grid={false}");
  if (gridOf(state) === "dashed") attrs.push('gridDash="dashed"');
  if (axesOf(state) === "labels") attrs.push("axisLine={false}");
  return attrs;
};

/** The two edge accessors, printed only when the rows carry shorter keys. */
export const accessorAttrs = (state: PlaygroundState): string[] =>
  compactOf(state) ? ['minYField="lo"', 'maxYField="hi"'] : [];

/** Changing any of these remounts the stage, so the entrance replays. */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    curveOf(state),
    colorOf(state),
    fillOf(state),
    fillOpacityOf(state) ?? "auto",
    fillDirectionOf(state),
    showEdgesOf(state) ? 1 : 0,
    edgeWidthOf(state) ?? "auto",
    holeOf(state) ? 1 : 0,
    connectNullsOf(state),
    measureOf(state),
    maxPointsOf(state) ?? "all",
    compactOf(state) ? 1 : 0,
    axesOf(state),
    gridOf(state),
    gridFadeOf(state),
    ticksOf(state),
    axisLabelOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    animateOf(state) ? 1 : 0,
  ].join("-");

// ── The config ───────────────────────────────────────────────────────────────

export const RANGE_AREA_CONFIG: PlaygroundConfig = {
  groups: RANGE_AREA_GROUPS,
  fields: RANGE_AREA_FIELDS,
  data: [
    {
      id: "rows",
      constName: "days",
      prop: null,
      when: (state) => !holeOf(state) && !compactOf(state),
      label: "The days the corridor is drawn from",
      note: "fourteen thaws, written down rather than generated, so every band can be checked against its row",
      emit: "source",
      value: () => DAYS,
      source: () =>
        `[\n${DAYS.map(
          (day) => `  { category: "${day.category}", min: ${day.min}, max: ${day.max} },`,
        ).join("\n")}\n]`,
    },
    {
      id: "holed",
      constName: "daysWithHole",
      prop: null,
      when: (state) => holeOf(state) && !compactOf(state),
      label: "The same days with one night's low left out",
      note: "the widest corridor in the set loses its lower edge, which is the only way a gap ever appears here",
      emit: "source",
      value: () => HOLED_DAYS,
      source: () =>
        `[\n${HOLED_DAYS.map(
          (day) =>
            `  { category: "${day.category}", min: ${
              day.min === null ? "null" : day.min
            }, max: ${day.max} },`,
        ).join("\n")}\n]`,
    },
    {
      id: "short",
      constName: "shortDays",
      prop: null,
      when: (state) => !holeOf(state) && compactOf(state),
      label: "The same days under two shorter field names",
      note: "one thaw, two shorter keys — the only reason the edge accessors ever appear in an example",
      emit: "source",
      value: () => SHORT_DAYS,
      source: () =>
        `[\n${SHORT_DAYS.map(
          (day) =>
            `  { category: "${day.category}", lo: ${
              day.lo === null ? "null" : day.lo
            }, hi: ${day.hi} },`,
        ).join("\n")}\n]`,
    },
    {
      id: "shortHoled",
      constName: "shortDaysWithHole",
      prop: null,
      when: (state) => holeOf(state) && compactOf(state),
      label: "Short names, and the night whose low is missing",
      note: "both levers at once, which is the shape most rows in the wild actually arrive in",
      emit: "source",
      value: () => SHORT_HOLED_DAYS,
      source: () =>
        `[\n${SHORT_HOLED_DAYS.map(
          (day) =>
            `  { category: "${day.category}", lo: ${
              day.lo === null ? "null" : day.lo
            }, hi: ${day.hi} },`,
        ).join("\n")}\n]`,
    },
  ],
};

export const RANGE_AREA_FIELD_IDS: readonly string[] = RANGE_AREA_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const RANGE_AREA_LEVER_IDS: readonly string[] = RANGE_AREA_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── The Code view ────────────────────────────────────────────────────────────

export const rangeAreaCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";

  const rootAttrs = [
    ...h.props({ set: rootSet }),
    ...(() => {
      const animation = animationOf(state);
      if (animation === undefined) return [];
      if (animation === false) return ["animation={false}"];
      const entries = Object.entries(animation as Record<string, string | number>).map(
        ([key, value]) =>
          `${key}: ${typeof value === "number" ? String(value) : `"${value}"`}`,
      );
      return [`animation={{ ${entries.join(", ")} }}`];
    })(),
    ...(axesOf(state) === "none" ? ["axes={false}"] : []),
  ];

  const seriesAttrs = [
    `data={${h.constName(dataIdOf(state))}}`,
    `name="${BAND_NAME}"`,
    ...h.props({ set: seriesSet }),
    ...(measureOf(state) === "left" ? [] : ['yFieldAxis="right"']),
    ...(fillOf(state) === "flat" ? ['fillStyle="flat"'] : []),
    ...(fillOf(state) === "off" ? ["fillOpacity={0}"] : []),
    ...accessorAttrs(state),
  ];

  const title = h.element(
    "Chart.Title",
    [`title="${CHART_TITLE}"`, `subtitle="${subtitleOf(state)}"`],
    2,
  );
  const area = h.element("Chart.RangeArea", seriesAttrs, 2);

  const axisAttrs = [...h.props({ set: axisSet }), ...axisAttrsOf(state)];
  const axes = [
    h.element("Chart.XAxis", axisAttrs, 2),
    h.element(
      "Chart.YAxis",
      axisLabelOf(state) ? [...axisAttrs, `label="${AXIS_LABEL}"`] : axisAttrs,
      2,
    ),
    ...(measureOf(state) === "right"
      ? [h.element("Chart.YAxis", [...axisAttrs, 'axis="right"'], 2)]
      : []),
  ];

  const chrome = [
    h.element(
      "Chart.Legend",
      legendOf(state) === "top" ? [] : [`position="${legendOf(state)}"`],
      2,
    ),
    ...(tooltipShownOf(state)
      ? [h.element("Chart.Tooltip", h.props({ set: tooltipSet }), 2)]
      : []),
    ...(badgesShownOf(state)
      ? [h.element("Chart.AxisBadges", h.props({ set: badgeSet }), 2)]
      : []),
    h.element("Chart.Hover", [], 2),
  ];

  const chart = h.element(rootTag, rootAttrs, 1, [
    title,
    area,
    ...axes,
    ...chrome,
  ].join("\n"));
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  return h.snippet({
    imports: ["Chart"],
    decls: [h.decl(dataIdOf(state))],
    body: h.demo(stage),
  });
};

export const RANGE_AREA_FILENAME = "RangeAreaChart.tsx";
