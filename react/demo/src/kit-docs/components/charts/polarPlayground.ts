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
  ASSISTED_NAME,
  AUTONOMOUS_NAME,
  autonomousRuns,
  autonomousShare,
  BLANK_WORKFLOW,
  CENTER_TITLE,
  CENTER_SUBTITLE,
  CHART_TITLE,
  EXTRA_OTHERS,
  EXTRA_WORKFLOW,
  LONE_WORKFLOW,
  MANUAL_NAME,
  NEGATIVE_WORKFLOW,
  type ShortWorkflowRow,
  SHORT_ASSISTED,
  SHORT_AUTONOMOUS,
  SHORT_MANUAL,
  SHORT_SECTOR,
  shorten,
  SIX_WORKFLOW,
  SUBTITLE_GROUP,
  SUBTITLE_STACK,
  TWO_WORKFLOW,
  UNKNOWN_TONE,
  type WorkflowRow,
  WORKFLOW,
  ZERO_WORKFLOW,
  AMBER,
  AMBER_HEX,
  CYAN,
  PURPLE,
} from "./polarFixture";

/**
 * The Polar playground: one field list that produces the controls, the stage's props and
 * the source the Code view prints.
 *
 * Same discipline as the Radar, Range Area, Candlestick, Bar, Line and Pie pages: every
 * field carries the default the **kit** documents (`docDefault`) beside the value the
 * stage opens on (`default`), so a field sitting on its documented default prints nothing
 * and a stage that likes fat wedges still prints `borderWidth={3}`. Everything with more
 * than one prop behind it — the tone the theme may not know, the three centre answers,
 * the whole `animation` object — is a `prop: null` lever printed by hand in `polarCode`.
 *
 * The field groups follow what the kit actually reads. `segmentGap` and `segmentRadius`
 * live on their own set because the chart only ever consults the **first** ring for
 * them, and `Ask only the last ring` moves that whole set onto the last one: the wedges
 * keep whatever shape the last ring asked for, while the scale every wedge is drawn
 * against, and everything the pointer hits, keep following the first. `Rows`' second
 * answer leaves one sector with one ring missing, which widens its neighbours; its third
 * takes the chart to two sectors, the smallest thing the root will draw; its fourth
 * leaves one sector, where the root draws nothing at all and does not say so. `An answer
 * below zero` is answered by a wedge that is built, asked to draw nothing, and left in
 * the document to be pointed at. `Nobody answered anything` is the case that does not
 * even reach the empty message.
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

/**
 * How many rings the grid is divided into — and, because the outer value is rounded up
 * to a step that divides the count, how big the scale everything is drawn against is.
 * Three rings on these rows can leave a ring labelled sixty under wedges that reach
 * seventy-five.
 */
const ringsOptions: PlaygroundOption[] = [
  { label: "Three", value: "3" },
  { label: "Four", value: "4" },
  { label: "Six", value: "6" },
];

/**
 * The outer ring's value. The first answer leaves it to the kit, which in a stacked chart
 * rounds up the busiest sector when everything is added together rather than the tallest
 * single answer. The second is below both of those, which is how you watch the wedges
 * walk straight over the rim: the rings never move, only the wedges do.
 */
const domainMaxOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "" },
  { label: "Sixty", value: "60" },
  { label: "Two hundred", value: "200" },
];

/**
 * The ring labels. The kit's own answer is the ring's value with at most one decimal and
 * no unit at all, which on a scale of two hundred prints the same label twice.
 */
const tickFormatOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "" },
  { label: "Runs", value: "runs" },
  { label: "Plain thousands", value: "thousands" },
];

/** The grid's colour. The last answer is a word, not a colour. */
const gridColorOptions: PlaygroundOption[] = [
  { label: "The theme's own", value: "" },
  { label: "Amber", value: AMBER_HEX },
  { label: "A tone that does not exist", value: UNKNOWN_TONE },
];

/** Which way the sectors run round the rim. */
const sortOptions: PlaygroundOption[] = [
  { label: "As written", value: "none" },
  { label: "Busiest first", value: "desc" },
  { label: "Quietest first", value: "asc" },
];

/** Whether a sector's wedges share the sector side by side or pile outward. */
const modeOptions: PlaygroundOption[] = [
  { label: "Side by side", value: "group" },
  { label: "Piled outward", value: "stack" },
];

/**
 * How big the hole is. The last answer leaves one ring standing, because every ring
 * inside the hole is dropped rather than drawn faintly — and the ring labels with it.
 */
const holeOptions: PlaygroundOption[] = [
  { label: "No hole", value: "" },
  { label: "A quarter of the radius", value: "0.25" },
  { label: "The shipped example's", value: "0.45" },
  { label: "Almost the whole radius", value: "0.9" },
];

/**
 * Which of the eight row sets the three rings read. Every answer after the first is a
 * claim about the geometry rather than a different dataset: a sector with one ring
 * missing, two sectors, one sector, an answer below zero, a sector the rings behind the
 * first call by another name, and a chart nobody answered at all.
 */
const rowsOptions: PlaygroundOption[] = [
  { label: "The whole audit", value: "rows" },
  { label: "The busiest half", value: "six" },
  { label: "One sector with an answer missing", value: "blank" },
  { label: "Two sectors only", value: "two" },
  { label: "One sector only", value: "lone" },
  { label: "An answer below zero", value: "negative" },
  { label: "A seventh sector, named two ways", value: "extra" },
  { label: "Nobody answered anything", value: "zero" },
];

/**
 * The three rings' colour. The last answer is a tone the theme has never heard of, and
 * the kit does not fall back to one colour but to the palette entry for each ring's
 * position, so an invented tone is three different colours rather than one wrong one.
 */
const colorModeOptions: PlaygroundOption[] = [
  { label: "The scenario's three", value: "" },
  { label: "One tone for all", value: AMBER },
  { label: "A tone that does not exist", value: UNKNOWN_TONE },
];

/**
 * What the readout in the middle prints. A number is written by the formatter, a string
 * is printed exactly as typed, and the third answer is the same number with a formatter
 * the caller supplied — which is the only way any of the three ever speaks a unit.
 */
const centerValueOptions: PlaygroundOption[] = [
  { label: "The share the rows add up to", value: "share" },
  { label: "The plain count", value: "count" },
  { label: "The count, with the caller's words", value: "formatted" },
];

const loaderTypeOptions: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

/**
 * `ChartAnimationType`. A rose chart grows outward from the hole, so a half-finished ring
 * is a ring of short wedges; with the sweep kind it is a ring cut off at a clock hand
 * instead, and with the fade kind a faint ring at full reach.
 */
const animTypeOptions: PlaygroundOption[] = [
  { label: "Grow out of the hole", value: "grow" },
  { label: "Fade in", value: "fade" },
  { label: "Wipe round from twelve o'clock", value: "sweep" },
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

export const POLAR_GROUPS: PlaygroundGroup[] = [
  { id: "chart", title: "Chart", defaultOpen: true },
  { id: "grid", title: "Grid", defaultOpen: true },
  { id: "wedges", title: "Wedges" },
  { id: "rows", title: "Rows" },
  { id: "center", title: "Centre readout" },
  { id: "layout", title: "Layout" },
  { id: "motion", title: "Motion" },
];

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints five.

const rootSet = "root";
const seriesSet = "series";
/** The two props the chart only ever reads off the first ring, whoever that is. */
const voiceSet = "voice";
const axisSet = "axis";

export const POLAR_FIELDS: PlaygroundField[] = [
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
    id: "mode",
    label: "Layout",
    kind: "choice",
    group: "chart",
    options: modeOptions,
    default: "stack",
    docDefault: "group",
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
    options: [
      { label: "Nobody", value: "1" },
      { label: "Faintly", value: "0.55" },
      { label: "Strongly", value: "0.25" },
    ],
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
    id: "gridShape",
    label: "Ring shape",
    kind: "choice",
    group: "grid",
    options: [
      { label: "Circular", value: "circle" },
      { label: "Straight-sided", value: "polygon" },
    ],
    default: "circle",
    docDefault: "circle",
    prop: "gridShape",
    set: axisSet,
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
    prop: "gridLines",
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
    id: "showTickLabels",
    label: "Number the rings",
    kind: "toggle",
    group: "grid",
    default: false,
    docDefault: false,
    prop: "showTickLabels",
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
    id: "sort",
    label: "Sector order",
    kind: "choice",
    group: "grid",
    options: sortOptions,
    default: "none",
    docDefault: "none",
    prop: "sort",
    set: axisSet,
  },

  {
    id: "hole",
    label: "Hole",
    kind: "choice",
    group: "wedges",
    options: holeOptions,
    default: "0.45",
    docDefault: "0",
    valueType: "number",
    // Hand-printed: whose ask it becomes is what the next field decides.
    prop: null,
  },
  {
    id: "lastAsk",
    label: "Ask only the last ring",
    kind: "toggle",
    group: "wedges",
    default: false,
    prop: null,
  },
  {
    id: "segmentGap",
    label: "Sector lane",
    kind: "number",
    group: "wedges",
    default: 3,
    docDefault: 3,
    min: 0,
    max: 12,
    step: 1,
    prop: "segmentGap",
    set: voiceSet,
  },
  {
    id: "segmentRadius",
    label: "Rounded corners",
    kind: "number",
    group: "wedges",
    default: 0,
    docDefault: 0,
    min: 0,
    max: 14,
    step: 1,
    prop: "segmentRadius",
    set: voiceSet,
  },
  {
    id: "borderWidth",
    label: "Wedge outline",
    kind: "number",
    group: "wedges",
    default: 0,
    docDefault: 0,
    min: 0,
    max: 4,
    step: 0.5,
    prop: "borderWidth",
    set: seriesSet,
  },
  {
    id: "showLabels",
    label: "Sector names",
    kind: "toggle",
    group: "wedges",
    default: true,
    docDefault: true,
    prop: "showLabels",
    set: seriesSet,
  },
  {
    id: "hoverBrightness",
    label: "Wedge brightness",
    kind: "number",
    group: "wedges",
    default: 1.1,
    docDefault: 1.1,
    min: 0.4,
    max: 1.8,
    step: 0.1,
    prop: "hoverBrightness",
    set: seriesSet,
  },
  {
    id: "hoverOffset",
    label: "Pop the wedge out",
    kind: "number",
    group: "wedges",
    default: 4,
    docDefault: 4,
    min: 0,
    max: 24,
    step: 1,
    prop: "hoverOffset",
    set: seriesSet,
  },
  {
    id: "colorMode",
    label: "Colour",
    kind: "choice",
    group: "wedges",
    options: colorModeOptions,
    default: "",
    prop: null,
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
    id: "center",
    label: "Centre readout",
    kind: "toggle",
    group: "center",
    default: true,
    prop: null,
  },
  {
    id: "centerValue",
    label: "Readout figure",
    kind: "choice",
    group: "center",
    options: centerValueOptions,
    default: "share",
    prop: null,
    when: (state) => centerOf(state),
  },
  {
    id: "centerSubtitle",
    label: "Readout footnote",
    kind: "toggle",
    group: "center",
    default: true,
    prop: null,
    when: (state) => centerOf(state),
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
    default: 520,
    docDefault: 400,
    min: 320,
    max: 720,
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
export const modeOf = (state: PlaygroundState): "group" | "stack" =>
  text(state, "mode", "stack") === "group" ? "group" : "stack";
export const popupOf = (state: PlaygroundState): boolean => flag(state, "popup");
export const hoverDimOf = (state: PlaygroundState): number =>
  num(state, "hoverDim", 1);
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (
  state: PlaygroundState,
): "skeleton" | "spinner" | "progress" => {
  const kind = text(state, "loaderType", "skeleton");
  return kind === "spinner" || kind === "progress" ? kind : "skeleton";
};

export const gridShapeOf = (state: PlaygroundState): string =>
  text(state, "gridShape", "circle");
export const ringsOf = (state: PlaygroundState): number => num(state, "rings", 4);
export const domainMaxOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "domainMax", "");
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};
export const tickFormatOf = (state: PlaygroundState): "" | "runs" | "thousands" => {
  const which = text(state, "tickFormat", "");
  return which === "runs" || which === "thousands" ? which : "";
};
export const tickLabelsOf = (state: PlaygroundState): boolean =>
  flag(state, "showTickLabels");
export const gridStyleOf = (state: PlaygroundState): string =>
  text(state, "gridStyle", "solid");
export const gridWidthOf = (state: PlaygroundState): number =>
  num(state, "gridWidth", 1);
export const gridOpacityOf = (state: PlaygroundState): number =>
  num(state, "gridOpacity", 1);
export const gridColorOf = (state: PlaygroundState): string =>
  text(state, "gridColor", "");
export const sortOf = (state: PlaygroundState): "none" | "asc" | "desc" => {
  const which = text(state, "sort", "none");
  return which === "asc" || which === "desc" ? which : "none";
};

/** The hole every ring ends up sharing, or null for the kit's own answer of none. */
export const holeOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "hole", "0.45");
  if (raw === "") return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.min(parsed, 0.95);
};

/**
 * Which ring is told what the wedges look like. The kit reads the sector lane, the corner
 * radius and the layout off the first ring, and the hole off the widest ask of any of
 * them, so putting all three asks on the last ring is the one way to watch the shape and
 * the scale come from two different places.
 */
export const voiceRingOf = (state: PlaygroundState): number =>
  flag(state, "lastAsk") ? 2 : 0;

export const colorModeOf = (state: PlaygroundState): string =>
  text(state, "colorMode", "");

/*
 * The wedge fields. Each carries the value the kit documents as its default, so the
 * stage can leave the attribute off exactly where the Code view does: a wedge nobody
 * asked to be outlined has no `stroke` attribute in the document at all.
 */
export const segmentGapOf = (state: PlaygroundState): number =>
  num(state, "segmentGap", 3);
export const segmentRadiusOf = (state: PlaygroundState): number =>
  num(state, "segmentRadius", 0);
export const borderWidthOf = (state: PlaygroundState): number =>
  num(state, "borderWidth", 0);
export const showLabelsOf = (state: PlaygroundState): boolean =>
  flag(state, "showLabels");
export const hoverBrightnessOf = (state: PlaygroundState): number =>
  num(state, "hoverBrightness", 1.1);
export const hoverOffsetOf = (state: PlaygroundState): number =>
  num(state, "hoverOffset", 4);

export const rowLeverOf = (state: PlaygroundState): string => {
  const which = text(state, "rows", "rows");
  const known = ["rows", "six", "blank", "two", "lone", "negative", "extra", "zero"];
  return known.includes(which) ? which : "rows";
};

export const compactOf = (state: PlaygroundState): boolean => flag(state, "accessors");

export const centerOf = (state: PlaygroundState): boolean => flag(state, "center");
export const centerValueOf = (state: PlaygroundState): "share" | "count" | "formatted" => {
  const which = text(state, "centerValue", "share");
  return which === "count" || which === "formatted" ? which : "share";
};
export const centerSubtitleOf = (state: PlaygroundState): boolean =>
  flag(state, "centerSubtitle");

export const legendOf = (state: PlaygroundState): "top" | "bottom" =>
  text(state, "legend", "top") === "bottom" ? "bottom" : "top";
export const heightOf = (state: PlaygroundState): number => num(state, "height", 520);

export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string =>
  text(state, "animType", "grow");
export const easingOf = (state: PlaygroundState): string =>
  text(state, "easing", "easeOutQuart");
export const durationOf = (state: PlaygroundState): number =>
  num(state, "duration", 1000);

export const subtitleOf = (state: PlaygroundState): string =>
  rendererOf(state) === "canvas"
    ? "The wedges are painted on a canvas, so there are no shapes to count here."
    : modeOf(state) === "stack"
      ? SUBTITLE_STACK
      : SUBTITLE_GROUP;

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

/** Which of the eight row sets the two row levers ask for. */
export const dataIdOf = (state: PlaygroundState): string =>
  `${rowLeverOf(state)}${compactOf(state) ? "Short" : ""}`;

/**
 * The rows the stage draws — the same eight sets the Code view prints a literal for.
 * The two-letter answer is the same data under the names the caller's rows really
 * carry, so nothing about the chart changes but the three accessors.
 */
export const rowsOf = (state: PlaygroundState): WorkflowRow[] => {
  const variant = ROW_VARIANTS.find((entry) => entry.id === rowLeverOf(state));
  if (!variant) throw new Error(`no row set ${rowLeverOf(state)}`);
  return variant.plain;
};

export const autonomousRunsOf = (state: PlaygroundState): number =>
  autonomousRuns(rowsOf(state));

/**
 * The array the stage hands to each ring: the same rows, under the two-letter names
 * when the reader asks for them. Nothing about the chart changes but the accessors.
 */
export const dataOf = (
  state: PlaygroundState,
): WorkflowRow[] | ShortWorkflowRow[] =>
  compactOf(state) ? shorten(rowsOf(state)) : rowsOf(state);

/**
 * The rows the two rings behind the first are handed. Only one row set differs here, and it
 * differs by name alone: the same seventh row under a name only the first ring would
 * recognise, which is how the stage shows that the sector list is taken from the first
 * ring's rows and nobody compares names.
 */
export const othersRowsOf = (state: PlaygroundState): WorkflowRow[] => {
  const variant = ROW_VARIANTS.find((entry) => entry.id === rowLeverOf(state));
  if (!variant) throw new Error(`no row set ${rowLeverOf(state)}`);
  return variant.others ?? variant.plain;
};

export const dataOthersOf = (
  state: PlaygroundState,
): WorkflowRow[] | ShortWorkflowRow[] =>
  compactOf(state) ? shorten(othersRowsOf(state)) : othersRowsOf(state);

/** Whether the rings behind the first are looking at a differently named set of rows. */
export const othersDifferOf = (state: PlaygroundState): boolean =>
  othersRowsOf(state) !== rowsOf(state);

/** Which data source the two rings behind the first read their rows out of. */
export const othersDataIdOf = (state: PlaygroundState): string =>
  othersDifferOf(state)
    ? `${rowLeverOf(state)}Others${compactOf(state) ? "Short" : ""}`
    : dataIdOf(state);

// ── The rows behind each answer ──────────────────────────────────────────────

interface RowVariant {
  id: string;
  constName: string;
  label: string;
  note: string;
  plain: WorkflowRow[];
  /** Rows for the rings behind the first, where they are meant to know less. */
  others?: WorkflowRow[];
}

const ROW_VARIANTS: RowVariant[] = [
  {
    id: "rows",
    constName: "workflow",
    label: "The twelve sectors, three rings each",
    note: "written down rather than generated, so every wedge, ring and label can be checked against a row",
    plain: WORKFLOW,
  },
  {
    id: "six",
    constName: "busyHalf",
    label: "The first six sectors",
    note: "the same audit cut in half, which changes the outer ring because the kit rounds the busiest sector up",
    plain: SIX_WORKFLOW,
  },
  {
    id: "blank",
    constName: "workflowWithGap",
    label: "The same six with one answer left out",
    note: "the assisted ring never got a figure for diagram work, so its neighbours widen into its lane",
    plain: BLANK_WORKFLOW,
  },
  {
    id: "two",
    constName: "twoSectorsOnly",
    label: "The first two sectors and nothing else",
    note: "two sectors is the smallest chart the root will draw, and a ring around two of them is a line out and back",
    plain: TWO_WORKFLOW,
  },
  {
    id: "lone",
    constName: "oneSectorOnly",
    label: "One sector, everything answered",
    note: "one sector is not a chart: the root stops before the rings, before the wedges and before the readout",
    plain: LONE_WORKFLOW,
  },
  {
    id: "negative",
    constName: "workflowBelowZero",
    label: "The same six with one answer below zero",
    note: "nothing refuses the figure: the wedge is built, asked to draw nothing, and left where the pointer can find it",
    plain: NEGATIVE_WORKFLOW,
  },
  {
    id: "extra",
    constName: "workflowWithExtraSector",
    label: "A seventh sector the other two rings call by another name",
    note: "the rim is labelled from the first ring's rows alone and the other two are read by position, so their seventh row lands on the new spoke whatever it is called there",
    plain: EXTRA_WORKFLOW,
    others: EXTRA_OTHERS,
  },
  {
    id: "zero",
    constName: "workflowAllZero",
    label: "The same six with nothing answered",
    note: "every figure is zero, which leaves the chart with no scale at all and no empty message either",
    plain: ZERO_WORKFLOW,
  },
];

const rowsLiteral = (rows: WorkflowRow[]): string =>
  `[\n${rows
    .map(
      (row) =>
        `  { sector: "${row.sector}", autonomous: ${literal(row.autonomous)}, assisted: ${literal(
          row.assisted,
        )}, manual: ${literal(row.manual)} },`,
    )
    .join("\n")}\n]`;

const shortRowsLiteral = (rows: WorkflowRow[]): string =>
  `[\n${shorten(rows)
    .map(
      (row) =>
        `  { ${SHORT_SECTOR}: "${row.s}", ${SHORT_AUTONOMOUS}: ${literal(row.au)}, ${
          SHORT_ASSISTED
        }: ${literal(row.as)}, ${SHORT_MANUAL}: ${literal(row.m)} },`,
    )
    .join("\n")}\n]`;

const plainLiteral = (variant: RowVariant): string => rowsLiteral(variant.plain);

const shortLiteral = (variant: RowVariant): string => shortRowsLiteral(variant.plain);

/**
 * The rows the two rings behind the first are handed. They are the same rows unless the
 * variant says otherwise, which is the point of the one variant that does: the same length,
 * one sector renamed.
 */
const othersLiteral = (variant: RowVariant): string =>
  rowsLiteral(variant.others ?? variant.plain);

const shortOthersLiteral = (variant: RowVariant): string =>
  shortRowsLiteral(variant.others ?? variant.plain);

const literal = (value: number | null): string => (value === null ? "null" : String(value));

// ── The config ───────────────────────────────────────────────────────────────

export const POLAR_CONFIG: PlaygroundConfig = {
  groups: POLAR_GROUPS,
  fields: POLAR_FIELDS,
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
      note: "the same rows with the names the caller's rows really carry, which is why the two accessors are spelled out under those names",
      emit: "source" as const,
      value: (): ShortWorkflowRow[] => shorten(variant.plain),
      source: () => shortLiteral(variant),
    },
    ...(variant.others
      ? [
          {
            id: `${variant.id}Others`,
            constName: `${variant.constName}WithoutTheExtra`,
            prop: null as string | null,
            when: (state: PlaygroundState) =>
              rowLeverOf(state) === variant.id && !compactOf(state),
            label: "The seven rows the other two rings were given",
            note: "the same rows with the seventh one renamed, which is how the stage shows the other two rings being read by position rather than by name",
            emit: "source" as const,
            value: () => variant.others ?? variant.plain,
            source: () => othersLiteral(variant),
          },
          {
            id: `${variant.id}OthersShort`,
            constName: `short${variant.constName.charAt(0).toUpperCase()}${variant.constName.slice(1)}WithoutTheExtra`,
            prop: null as string | null,
            when: (state: PlaygroundState) =>
              rowLeverOf(state) === variant.id && compactOf(state),
            label: "The seven rows the other two rings were given, two-letter",
            note: "the same rows with the seventh one renamed, under the names the caller's rows really carry",
            emit: "source" as const,
            value: (): ShortWorkflowRow[] => shorten(variant.others ?? variant.plain),
            source: () => shortOthersLiteral(variant),
          },
        ]
      : []),
  ]),
};

export const POLAR_FIELD_IDS: readonly string[] = POLAR_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const POLAR_LEVER_IDS: readonly string[] = POLAR_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/**
 * What the chart is keyed on: everything that changes what the kit draws rather than how
 * it is painted, plus the entrance, so moving a lever replays it instead of leaving a
 * half-grown ring on screen.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    modeOf(state),
    rowLeverOf(state),
    compactOf(state) ? 1 : 0,
    holeOf(state) ?? "none",
    voiceRingOf(state),
    gridShapeOf(state),
    sortOf(state),
    colorModeOf(state) || "own",
    centerOf(state) ? 1 : 0,
    centerValueOf(state),
    centerSubtitleOf(state) ? 1 : 0,
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    heightOf(state),
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

/** The three rings, as the scenario ships them. */
export const POLAR_SERIES_SCENARIO: {
  name: string;
  field: string;
  shortField: string;
  color: string;
}[] = [
  { name: AUTONOMOUS_NAME, field: "autonomous", shortField: SHORT_AUTONOMOUS, color: CYAN },
  { name: ASSISTED_NAME, field: "assisted", shortField: SHORT_ASSISTED, color: PURPLE },
  { name: MANUAL_NAME, field: "manual", shortField: SHORT_MANUAL, color: AMBER },
];

export const polarCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const compact = compactOf(state);
  const tone = colorModeOf(state);
  const hole = holeOf(state);
  const voice = voiceRingOf(state);
  const mode = modeOf(state);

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
  ];

  const seriesElements = POLAR_SERIES_SCENARIO.map((series, index) => {
    const attrs = [
      // Every ring is handed a row set of its own; the chart reads the sector names out of
      // the first ring's rows and matches the rings behind it to those sectors by position,
      // so two rings can call the same row different things and every wedge still lands
      // where the first ring said.
      `data={${h.constName(index === 0 ? dataIdOf(state) : othersDataIdOf(state))}}`,
      `name="${series.name}"`,
      // Both accessors are printed whatever the state holds: the kit defaults them to
      // "category" and "value", and none of these rows carries either name, so a snippet
      // that leaves them out paints an empty chart.
      ...(compact
        ? [`categoryField="${SHORT_SECTOR}"`, `valueYField="${series.shortField}"`]
        : ['categoryField="sector"', `valueYField="${series.field}"`]),
      `color="${tone === "" ? series.color : tone}"`,
      ...(index === voice
        ? [
            ...(mode === "group" ? [] : [`mode="${mode}"`]),
            ...(hole === null ? [] : [`innerRadius={${hole}}`]),
            ...h.props({ set: voiceSet }),
          ]
        : []),
      ...h.props({ set: seriesSet }),
    ];
    return h.element("Chart.Polar", attrs, 2);
  });

  const title = h.element(
    "Chart.Title",
    [`title="${CHART_TITLE}"`, `subtitle="${subtitleOf(state)}"`],
    2,
  );

  const axisAttrs = [...h.props({ set: axisSet })];
  const format = tickFormatOf(state);
  if (format === "runs") axisAttrs.push("tickFormat={(tick) => `${tick} runs`}");
  if (format === "thousands")
    axisAttrs.push("tickFormat={(tick) => `${(tick / 1000).toFixed(1)}k`}");
  const grid = h.element("Chart.PolarAxis", axisAttrs, 2);

  const which = centerValueOf(state);
  const footnote = centerSubtitleOf(state) ? [`subtitle="${CENTER_SUBTITLE}"`] : [];
  const centerAttrs = [
    `title="${CENTER_TITLE}"`,
    ...(which === "share"
      ? ["value={share}"]
      : ["value={autonomousRuns}", ...(which === "formatted" ? ['valueFormatter={(runs) => `${runs} runs`}'] : [])]),
    ...footnote,
  ];
  const center = centerOf(state)
    ? h.element("Chart.PolarCenter", centerAttrs, 2)
    : null;
  const centerDecls = centerOf(state)
    ? which === "share"
      ? [
          h.const("share", {
            value: autonomousShare(rowsOf(state)),
            label: "Autonomous runs as a share of everything the three rings answered",
            note: "counted out of the rows above rather than typed in, so the figure cannot drift from the data",
          }),
        ]
      : [
          h.const("autonomousRuns", {
            value: autonomousRuns(rowsOf(state)),
            label: "Everything the autonomous ring answered",
            note: "added up out of the rows above, which is also what the formatter is handed",
          }),
        ]
    : [];

  const chrome = [
    h.element(
      "Chart.Legend",
      legendOf(state) === "top" ? [] : [`position="${legendOf(state)}"`],
      2,
    ),
    ...(popupOf(state) ? [h.element("Chart.Tooltip", [], 2)] : []),
    h.element("Chart.Hover", [], 2),
  ];

  const chart = h.element(rootTag, rootAttrs, 1, [
    title,
    ...seriesElements,
    grid,
    ...(center === null ? [] : [center]),
    ...chrome,
  ].join("\n"));
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  return h.snippet({
    imports: ["Chart"],
    decls: [
      h.decl(dataIdOf(state)),
      ...(othersDifferOf(state) ? [h.decl(othersDataIdOf(state))] : []),
      ...centerDecls,
    ],
    body: h.demo(stage),
  });
};

export const POLAR_FILENAME = "PolarChart.tsx";
