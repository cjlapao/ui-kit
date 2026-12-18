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
  chartGridFadeOptions,
  chartLegendPositionOptions,
  chartRendererOptions,
} from "../../shared/options";
import {
  AMBER,
  AMBER_HEX,
  BENCHMARK_NAME,
  CHART_TITLE,
  EXTRA_READINESS,
  GOAL,
  GOAL_LABEL,
  HOLED_READINESS,
  LAUNCH_NAME,
  LONE_READINESS,
  OVER_READINESS,
  OVER_VALUE,
  READINESS,
  type ReadinessRow,
  SHORT_EXTRA_READINESS,
  SHORT_HOLED_READINESS,
  SHORT_LONE_READINESS,
  SHORT_OVER_READINESS,
  SHORT_READINESS,
  SHORT_TWO_AXIS_READINESS,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  type ShortRow,
  TARGET_NAME,
  TEAL,
  TWO_AXIS_READINESS,
  UNKNOWN_TONE,
  VIOLET,
} from "./radarFixture";

/**
 * The Radar playground: one field list that produces the controls, the stage's props and
 * the source the Code view prints.
 *
 * Same discipline as the Range Area, Candlestick, Bar, Line and Pie pages: every field
 * carries the default the **kit** documents (`docDefault`) beside the value the stage
 * opens on (`default`), so a field sitting on its documented default prints nothing and a
 * stage that likes heavy rings still prints `gridWidth={3}`. Everything with more than one
 * prop behind it — the three fill answers, the three dash answers, the goal, the tone the
 * theme may not know, the whole `animation` object — is a `prop: null` lever printed by
 * hand in `radarCode`.
 *
 * Six fields exist to teach something rather than to be useful. `rows`' second answer
 * leaves one polygon with a single answered axis, which draws no path at all and still
 * plots a dot. Its third answer takes the chart down to two axes, where the kit declines
 * to draw a polygon, a ring or a spoke and says nothing. `domainMax`'s second answer
 * asks for a ring the data has already outgrown, so the goal dot is pinned to the rim.
 * `colorMode`'s third answer names a tone that does not exist, which is not an error but
 * a silent trip to the palette. `gridColor`'s third answer is the same word handed
 * straight to `stroke`. And `tileMode` switches off chrome a radar does not have, and the
 * rings get bigger. All of them print what the kit actually reads.
 */

// ── Local option lists ───────────────────────────────────────────────────────

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

/** `GridStyle`, in the order the union declares them. */
const gridStyleOptions: PlaygroundOption[] = [
  { label: "Solid", value: "solid" },
  { label: "Dashed", value: "dashed" },
  { label: "Dotted", value: "dotted" },
];

/** How many concentric rings the grid is divided into, and so how many ring labels. */
const ringsOptions: PlaygroundOption[] = [
  { label: "Three", value: "3" },
  { label: "Four", value: "4" },
  { label: "Six", value: "6" },
];

/**
 * The outer ring. The first answer leaves it to the kit, which takes the biggest answer
 * of any polygon — a hidden one included — and rounds it up to a step that divides the
 * ring count. The second is the shipped example's own number. The third is far past
 * anything the rows contain, and it is the one that shows the rounding is nobody's friend.
 */
const domainMaxOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "" },
  { label: "A hundred", value: "100" },
  { label: "Two hundred", value: "200" },
];

/**
 * The ring labels. The kit's own answer is each ring's value with no unit at all, which
 * is why the shipped example supplies a formatter that says `pts` and nobody thinks to.
 */
const tickFormatOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "" },
  { label: "Points", value: "pts" },
  { label: "Plain thousands", value: "thousands" },
];

/** The grid's colour. The last answer is a word, not a colour. */
const gridColorOptions: PlaygroundOption[] = [
  { label: "The theme's own", value: "" },
  { label: "Amber", value: AMBER_HEX },
  { label: "A tone that does not exist", value: UNKNOWN_TONE },
];

/** The polygon wash, which the kit draws flat unless the caller asks otherwise. */
const fillOptions: PlaygroundOption[] = [
  { label: "Flat", value: "flat" },
  { label: "Gradient", value: "gradient" },
  { label: "None", value: "off" },
];

/**
 * Every polygon's wash at once. The first answer leaves each polygon its own — the launch
 * build solidest, the target bar almost invisible, the benchmark in between — because
 * three overlapping fills are the one thing a radar has to get right.
 */
const fillOpacityOptions: PlaygroundOption[] = [
  { label: "Each one's own", value: "" },
  { label: "The kit's own", value: "0.18" },
  { label: "Heavy", value: "0.5" },
];

/** The outline's weight. Empty means the two pixels the kit writes for an absent one. */
/** What the kit writes for an outline weight and a vertex radius nobody mentions. */
const KIT_LINE_WIDTH = "2";
const KIT_MARKER_SIZE = "3";

const lineWidthOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "2" },
  { label: "Hairline", value: "1" },
  { label: "Heavy", value: "4" },
];

/** The vertex dots' radius, or the three pixels the kit writes for an absent one. */
const markerSizeOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "3" },
  { label: "Pinpoint", value: "1.5" },
  { label: "Stout", value: "5" },
];

/**
 * Who wears the dashes. The first answer is the shipped example's: the target bar is the
 * only dashed outline, which is how a bar of intent is told from a measurement. Note what
 * this does not touch: the fill under the outline is never dashed.
 */
const dashOptions: PlaygroundOption[] = [
  { label: "The target bar only", value: "" },
  { label: "All three", value: "all" },
  { label: "None", value: "none" },
];

/**
 * The polygons' colour. The last answer is a tone the theme has never heard of, and the
 * kit does not fall back to one colour but to the palette entry for each polygon's
 * position, so an invented tone is three different colours rather than one wrong one.
 */
const colorModeOptions: PlaygroundOption[] = [
  { label: "The scenario's three", value: "" },
  { label: "One tone for all", value: TEAL },
  { label: "A tone that does not exist", value: UNKNOWN_TONE },
];

/** The gate on the twelve o'clock spoke, and its two answers past the obvious one. */
const goalOptions: PlaygroundOption[] = [
  { label: "The launch gate", value: "" },
  { label: "Past the outer ring", value: "over" },
  { label: "No gate", value: "off" },
];

/**
 * Which set of rows the three polygons read. Every answer after the first is a claim
 * about the geometry rather than a different dataset: a gap, a lone answer, too few axes,
 * one answer past the ring, one axis only the first polygon knows.
 */
const rowsOptions: PlaygroundOption[] = [
  { label: "The whole audit", value: "rows" },
  { label: "One answer missing", value: "hole" },
  { label: "A single answer left", value: "lone" },
  { label: "Two axes only", value: "two" },
  { label: "One answer past the ring", value: "over" },
  { label: "A ninth axis", value: "extra" },
];

/** Whether the chart keeps the cartesian chrome a radar has no use for. */
const axesOptions: PlaygroundOption[] = [
  { label: "Kept", value: "all" },
  { label: "Switched off", value: "none" },
];

/** How much the other polygons step back while a popup is up. */
const hoverDimOptions: PlaygroundOption[] = [
  { label: "Nobody", value: "1" },
  { label: "Faintly", value: "0.55" },
  { label: "Strongly", value: "0.25" },
];

const loaderTypeOptions: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

/**
 * `ChartAnimationType`. A radar's entrance scales every vertex out from the centre, so
 * only `fade` leaves the geometry settled on the first frame; `grow`, `sweep` and
 * `radial` all draw the finished polygon and scale it, which is why three of the four
 * answers look alike mid-flight.
 */
const animTypeOptions: PlaygroundOption[] = [
  { label: "Scale out from the centre", value: "grow" },
  { label: "Fade in", value: "fade" },
  { label: "Wipe in from the left", value: "sweep" },
  { label: "Radial (scales like Grow)", value: "radial" },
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

export const RADAR_GROUPS: PlaygroundGroup[] = [
  { id: "chart", title: "Chart", defaultOpen: true },
  { id: "grid", title: "Grid", defaultOpen: true },
  { id: "polygon", title: "Polygon" },
  { id: "rows", title: "Rows" },
  { id: "layout", title: "Layout" },
  { id: "motion", title: "Motion" },
];

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints four.

const rootSet = "root";
const seriesSet = "series";
const axisSet = "axis";

export const RADAR_FIELDS: PlaygroundField[] = [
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
    id: "popup",
    label: "Readout on hover",
    kind: "toggle",
    group: "chart",
    default: true,
    prop: null,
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
    when: (state) => loadingOf(state),
  },

  {
    id: "rings",
    label: "Rings",
    kind: "choice",
    group: "grid",
    options: ringsOptions,
    default: "4",
    docDefault: "4",
    valueType: "number",
    prop: "rings",
    set: axisSet,
  },
  {
    id: "domainMax",
    label: "Outer ring",
    kind: "choice",
    group: "grid",
    options: domainMaxOptions,
    default: "",
    valueType: "number",
    prop: "domainMax",
    set: axisSet,
  },
  {
    id: "tickFormat",
    label: "Ring labels",
    kind: "choice",
    group: "grid",
    options: tickFormatOptions,
    default: "",
    prop: null,
  },
  {
    id: "showAxisLabels",
    label: "Axis names",
    kind: "toggle",
    group: "grid",
    default: true,
    docDefault: true,
    prop: "showAxisLabels",
    set: axisSet,
  },
  {
    id: "gridStyle",
    label: "Grid stroke",
    kind: "choice",
    group: "grid",
    options: gridStyleOptions,
    default: "solid",
    docDefault: "solid",
    prop: "gridStyle",
    set: axisSet,
  },
  {
    id: "gridWidth",
    label: "Grid weight",
    kind: "number",
    group: "grid",
    default: 1,
    docDefault: 1,
    min: 0,
    max: 4,
    step: 0.5,
    prop: "gridWidth",
    set: axisSet,
  },
  {
    id: "gridOpacity",
    label: "Grid opacity",
    kind: "choice",
    group: "grid",
    options: choices(chartGridFadeOptions),
    default: "1",
    docDefault: "1",
    valueType: "number",
    prop: "gridOpacity",
    set: axisSet,
  },
  {
    id: "gridColor",
    label: "Grid colour",
    kind: "choice",
    group: "grid",
    options: gridColorOptions,
    default: "",
    prop: "gridColor",
    set: axisSet,
  },

  {
    id: "fill",
    label: "Wash",
    kind: "choice",
    group: "polygon",
    options: fillOptions,
    default: "flat",
    docDefault: "flat",
    prop: null,
  },
  {
    id: "fillOpacity",
    label: "Wash opacity",
    kind: "choice",
    group: "polygon",
    options: fillOpacityOptions,
    default: "",
    docDefault: "0.18",
    valueType: "number",
    // Hand-printed: three polygons share one control, and whichever answer it holds is
    // what all three are drawn and printed with.
    prop: null,
    when: (state) => fillOf(state) !== "off",
  },
  {
    id: "lineStrokeWidth",
    label: "Outline weight",
    kind: "choice",
    group: "polygon",
    options: lineWidthOptions,
    default: "2",
    docDefault: "2",
    valueType: "number",
    prop: "lineStrokeWidth",
    set: seriesSet,
  },
  {
    id: "showMarkers",
    label: "Vertex dots",
    kind: "toggle",
    group: "polygon",
    default: true,
    docDefault: true,
    prop: "showMarkers",
    set: seriesSet,
  },
  {
    id: "markerSize",
    label: "Vertex size",
    kind: "choice",
    group: "polygon",
    options: markerSizeOptions,
    default: "3",
    docDefault: "3",
    valueType: "number",
    prop: "markerSize",
    set: seriesSet,
    when: (state) => markersOf(state),
  },
  {
    id: "dashMode",
    label: "Dashes",
    kind: "choice",
    group: "polygon",
    options: dashOptions,
    default: "",
    prop: null,
  },
  {
    id: "colorMode",
    label: "Colour",
    kind: "choice",
    group: "polygon",
    options: colorModeOptions,
    default: "",
    prop: null,
  },
  {
    id: "goalMode",
    label: "Goal",
    kind: "choice",
    group: "polygon",
    options: goalOptions,
    default: "",
    prop: null,
  },
  {
    id: "goalLabelShown",
    label: "Name the goal",
    kind: "toggle",
    group: "polygon",
    default: true,
    prop: null,
    when: (state) => goalModeOf(state) !== "off",
  },

  {
    id: "rows",
    label: "Rows",
    kind: "choice",
    group: "rows",
    options: rowsOptions,
    default: "rows",
    prop: null,
  },
  {
    id: "accessors",
    label: "Two-letter fields",
    kind: "toggle",
    group: "rows",
    default: false,
    prop: null,
  },

  {
    id: "tileMode",
    label: "Cartesian chrome",
    kind: "choice",
    group: "layout",
    options: axesOptions,
    default: "all",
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
    default: 480,
    docDefault: 400,
    min: 320,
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
export const popupOf = (state: PlaygroundState): boolean => flag(state, "popup");
export const hoverDimOf = (state: PlaygroundState): number =>
  num(state, "hoverDim", 1);
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): "skeleton" | "spinner" | "progress" => {
  const kind = text(state, "loaderType", "skeleton");
  return kind === "spinner" || kind === "progress" ? kind : "skeleton";
};

export const ringsOf = (state: PlaygroundState): number => num(state, "rings", 4);
export const domainMaxOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "domainMax", "");
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};
export const tickFormatOf = (state: PlaygroundState): "" | "pts" | "thousands" => {
  const which = text(state, "tickFormat", "");
  return which === "pts" || which === "thousands" ? which : "";
};
export const axisLabelsOf = (state: PlaygroundState): boolean =>
  flag(state, "showAxisLabels");
export const gridStyleOf = (state: PlaygroundState): string =>
  text(state, "gridStyle", "solid");
export const gridWidthOf = (state: PlaygroundState): number =>
  num(state, "gridWidth", 1);
export const gridOpacityOf = (state: PlaygroundState): number =>
  num(state, "gridOpacity", 1);
export const gridColorOf = (state: PlaygroundState): string =>
  text(state, "gridColor", "");

export const fillOf = (state: PlaygroundState): "flat" | "gradient" | "off" => {
  const which = text(state, "fill", "flat");
  return which === "gradient" || which === "off" ? which : "flat";
};

/** The shared wash opacity, or null for the three the scenario brings. */
export const fillOpacityOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "fillOpacity", "");
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * The opacity a polygon is washed at: nothing at all when the wash is off, the control's
 * answer when someone moved it, and the polygon's own the scenario brings otherwise. The
 * Code view prints this same number, so what the reader copies is what they saw.
 */
export const washOpacityOf = (
  state: PlaygroundState,
  scenarioOpacity: number,
): number => {
  if (fillOf(state) === "off") return 0;
  return fillOpacityOf(state) ?? scenarioOpacity;
};

/** The outline weight, or null for the two pixels the kit writes for an absent one. */
export const lineWidthOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "lineStrokeWidth", KIT_LINE_WIDTH);
  if (raw === "" || raw === KIT_LINE_WIDTH) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

export const markersOf = (state: PlaygroundState): boolean => flag(state, "showMarkers");

/** The vertex radius, or null for the three pixels the kit writes for an absent one. */
export const markerSizeOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "markerSize", KIT_MARKER_SIZE);
  if (raw === "" || raw === KIT_MARKER_SIZE) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

export const dashModeOf = (state: PlaygroundState): "" | "all" | "none" => {
  const which = text(state, "dashMode", "");
  return which === "all" || which === "none" ? which : "";
};

export const colorModeOf = (state: PlaygroundState): string =>
  text(state, "colorMode", "");

export const goalModeOf = (state: PlaygroundState): "" | "over" | "off" => {
  const which = text(state, "goalMode", "");
  return which === "over" || which === "off" ? which : "";
};

export const goalLabelShownOf = (state: PlaygroundState): boolean =>
  flag(state, "goalLabelShown") && goalModeOf(state) !== "off";

/** The goal's value, which past the outer ring means the rim rather than outside it. */
export const goalValueOf = (state: PlaygroundState): number | null => {
  const mode = goalModeOf(state);
  if (mode === "off") return null;
  return mode === "over" ? OVER_VALUE : GOAL;
};

export const rowLeverOf = (state: PlaygroundState): string => {
  const which = text(state, "rows", "rows");
  const known = ["rows", "hole", "lone", "two", "over", "extra"];
  return known.includes(which) ? which : "rows";
};

export const compactOf = (state: PlaygroundState): boolean => flag(state, "accessors");

export const tileOf = (state: PlaygroundState): boolean =>
  text(state, "tileMode", "all") === "none";
export const legendOf = (state: PlaygroundState): "top" | "bottom" =>
  text(state, "legend", "top") === "bottom" ? "bottom" : "top";
export const heightOf = (state: PlaygroundState): number => num(state, "height", 480);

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
 * The root's `animation` prop: false when the entrance is off, nothing at all when every
 * key sits on the kit's own default, and the object holding only the keys that moved
 * otherwise. Those defaults are 1000 ms, `"easeOutQuart"` and `"grow"`, the last of them
 * read off `ChartRoot`'s `animation.type ?? "grow"`.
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

/** The polygon the goal belongs to: the target bar, whatever else moved. */
export const goalSeriesOf = (_state: PlaygroundState): string => TARGET_NAME;

/** Which polygon wears a dash, given the lever's answer. */
export const dashedOf = (state: PlaygroundState, name: string): boolean => {
  const mode = dashModeOf(state);
  if (mode === "all") return true;
  if (mode === "none") return false;
  return name === TARGET_NAME;
};

/** Which of the twelve row sets the two row levers ask for. */
export const dataIdOf = (state: PlaygroundState): string =>
  `${rowLeverOf(state)}${compactOf(state) ? "Short" : ""}`;

/** The rows the stage draws, the same twelve sets the Code view prints a literal for. */
export const rowsOf = (state: PlaygroundState): ReadinessRow[] | ShortRow[] => {
  const variant = ROW_VARIANTS.find((entry) => entry.id === rowLeverOf(state));
  if (!variant) throw new Error(`no row set ${rowLeverOf(state)}`);
  return compactOf(state) ? variant.short : variant.plain;
};

// ── The rows behind each answer ──────────────────────────────────────────────

interface RowVariant {
  id: string;
  constName: string;
  label: string;
  note: string;
  plain: { axis: string; launch: number | null; target: number | null; benchmark: number | null }[];
  short: { a: string; l: number | null; t: number | null; b: number | null }[];
}

const ROW_VARIANTS: RowVariant[] = [
  {
    id: "rows",
    constName: "readiness",
    label: "The eight audits, three answers each",
    note: "written down rather than generated, so every ring, gap and vertex can be checked against a row",
    plain: READINESS,
    short: SHORT_READINESS,
  },
  {
    id: "hole",
    constName: "readinessWithHole",
    label: "The same audit with one answer left out",
    note: "the launch build never got an RPO drill, which is the only way a radar ever stops short here",
    plain: HOLED_READINESS,
    short: SHORT_HOLED_READINESS,
  },
  {
    id: "lone",
    constName: "readinessOneAnswer",
    label: "One answer left for the launch build",
    note: "a single answered axis with a gap either side, which the kit plots as a dot and draws no path for",
    plain: LONE_READINESS,
    short: SHORT_LONE_READINESS,
  },
  {
    id: "two",
    constName: "twoAxesOnly",
    label: "The first two axes and nothing else",
    note: "two rows are not a polygon, and this is the one answer where the kit declines without saying so",
    plain: TWO_AXIS_READINESS,
    short: SHORT_TWO_AXIS_READINESS,
  },
  {
    id: "over",
    constName: "readinessPastTheRing",
    label: "One benchmark answer past the outer ring",
    note: "a benchmark of one hundred and thirty on a scale the kit rounds to a hundred, which lifts every ring for all three polygons",
    plain: OVER_READINESS,
    short: SHORT_OVER_READINESS,
  },
  {
    id: "extra",
    constName: "readinessWithExtraAxis",
    label: "A ninth axis the other two polygons have never heard of",
    note: "the axis list comes from the first polygon alone, so the other two are drawn out to a spoke nobody answered",
    plain: EXTRA_READINESS,
    short: SHORT_EXTRA_READINESS,
  },
];

const plainLiteral = (variant: RowVariant): string =>
  `[\n${variant.plain
    .map(
      (row) =>
        `  { axis: "${row.axis}", launch: ${row.launch === null ? "null" : row.launch}, target: ${
          row.target === null ? "null" : row.target
        }, benchmark: ${row.benchmark === null ? "null" : row.benchmark} },`,
    )
    .join("\n")}\n]`;

const shortLiteral = (variant: RowVariant): string =>
  `[\n${variant.short
    .map(
      (row) =>
        `  { a: "${row.a}", l: ${row.l === null ? "null" : row.l}, t: ${
          row.t === null ? "null" : row.t
        }, b: ${row.b === null ? "null" : row.b} },`,
    )
    .join("\n")}\n]`;

// ── The config ───────────────────────────────────────────────────────────────

export const RADAR_CONFIG: PlaygroundConfig = {
  groups: RADAR_GROUPS,
  fields: RADAR_FIELDS,
  data: ROW_VARIANTS.flatMap((variant) => [
    {
      id: variant.id,
      constName: variant.constName,
      prop: null as string | null,
      when: (state: PlaygroundState) =>
        rowLeverOf(state) === variant.id && !compactOf(state),
      label: variant.label,
      note: variant.note,
      emit: "source" as const,
      value: () => variant.plain,
      source: () => plainLiteral(variant),
    },
    {
      id: `${variant.id}Short`,
      constName: `short${variant.constName.charAt(0).toUpperCase()}${variant.constName.slice(1)}`,
      prop: null as string | null,
      when: (state: PlaygroundState) =>
        rowLeverOf(state) === variant.id && compactOf(state),
      label: `${variant.label}, under two-letter field names`,
      note: "the same rows with the names the caller's rows really carry, which is the only reason the two accessors appear",
      emit: "source" as const,
      value: () => variant.short,
      source: () => shortLiteral(variant),
    },
  ]),
};

export const RADAR_FIELD_IDS: readonly string[] = RADAR_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const RADAR_LEVER_IDS: readonly string[] = RADAR_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/**
 * What the chart is keyed on: everything that changes what the kit draws rather than how
 * it is painted, plus the entrance, so moving a lever replays it instead of leaving a
 * half-scaled polygon on screen.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    rowLeverOf(state),
    compactOf(state) ? 1 : 0,
    fillOf(state),
    fillOpacityOf(state) ?? "own",
    dashModeOf(state) || "own",
    colorModeOf(state) || "own",
    goalModeOf(state) || "own",
    goalLabelShownOf(state) ? 1 : 0,
    tileOf(state) ? 1 : 0,
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    heightOf(state),
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

/** The three polygons, as the scenario ships them. */
export const RADAR_SERIES_SCENARIO: {
  name: string;
  field: string;
  shortField: string;
  color: string;
  fillOpacity: number;
}[] = [
  { name: LAUNCH_NAME, field: "launch", shortField: "l", color: VIOLET, fillOpacity: 0.22 },
  { name: TARGET_NAME, field: "target", shortField: "t", color: TEAL, fillOpacity: 0.1 },
  {
    name: BENCHMARK_NAME,
    field: "benchmark",
    shortField: "b",
    color: AMBER,
    fillOpacity: 0.14,
  },
];

export const radarCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const compact = compactOf(state);
  const wash = fillOf(state);
  const tone = colorModeOf(state);
  const goal = goalValueOf(state);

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
    ...(tileOf(state) ? ["axes={false}"] : []),
  ];

  const seriesElements = RADAR_SERIES_SCENARIO.map((series) => {
    const attrs = [
      `data={${h.constName(dataIdOf(state))}}`,
      `name="${series.name}"`,
      ...(compact ? ['axisField="a"'] : []),
      `valueYField="${compact ? series.shortField : series.field}"`,
      `color="${tone === "" ? series.color : tone}"`,
      ...(wash === "off"
        ? ["fillOpacity={0}"]
        : [
            `fillStyle="${wash}"`,
            `fillOpacity={${washOpacityOf(state, series.fillOpacity)}}`,
          ]),
      ...h.props({ set: seriesSet }),
      ...(dashedOf(state, series.name) ? ["lineDash={[6, 4]}"] : []),
      ...(series.name === goalSeriesOf(state) && goal !== null
        ? [
            `goal={${goal}}`,
            ...(goalLabelShownOf(state) ? [`goalLabel="${GOAL_LABEL}"`] : []),
          ]
        : []),
    ];
    return h.element("Chart.Radar", attrs, 2);
  });

  const title = h.element(
    "Chart.Title",
    [`title="${CHART_TITLE}"`, `subtitle="${subtitleOf(state)}"`],
    2,
  );

  const axisAttrs = [...h.props({ set: axisSet })];
  const format = tickFormatOf(state);
  if (format === "pts") axisAttrs.push("tickFormat={(tick) => `${tick} pts`}");
  if (format === "thousands")
    axisAttrs.push("tickFormat={(tick) => `${(tick / 1000).toFixed(1)}k`}");
  const grid = h.element("Chart.RadarAxis", axisAttrs, 2);

  const chrome = [
    h.element(
      "Chart.Legend",
      legendOf(state) === "top" ? [] : [`position="${legendOf(state)}"`],
      2,
    ),
    ...(popupOf(state)
      ? [h.element("Chart.Tooltip", [], 2)]
      : []),
    h.element("Chart.Hover", [], 2),
  ];

  const chart = h.element(rootTag, rootAttrs, 1, [
    title,
    ...seriesElements,
    grid,
    ...chrome,
  ].join("\n"));
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  return h.snippet({
    imports: ["Chart"],
    decls: [h.decl(dataIdOf(state))],
    body: h.demo(stage),
  });
};

export const RADAR_FILENAME = "RadarChart.tsx";
