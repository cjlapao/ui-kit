/**
 * The Scatter & Bubble playground: one field list producing the controls, the stage's props and the
 * source the Code view prints.
 *
 * The fields follow what the kit reads rather than what the interface groups. The columns, the size
 * channel and the marker live together because they are the cluster: the ramp that turns a number
 * into a radius is driven by the size column of the same series, and the shape that radius is drawn
 * in is chosen by the same painter. `colour` is one choice with four answers because that is where
 * the kit's routing is surprising — a name it knows reaches the marker, the chip and the card's dot,
 * a name it does not know is discarded and the palette slot paints instead, and neither of those is
 * an error.
 *
 * Two fields deliberately print things that do not work. `seriesClock` is a clock declared on the
 * series itself, which no scatter painter reads; `marker` set to the shape called none prints the
 * shape the caller asked for while the kit paints a circle. Both print what the reader asked for, and
 * the stage says what came of it.
 */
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
  BAND_LABEL,
  BAND_FILL,
  BAND_FROM,
  BAND_TO,
  CHART_TITLE,
  CLUSTER_NAMES,
  CANVAS_SUBTITLE,
  GUEST_BAR_NAME,
  KIT_MAX_SIZE,
  KIT_MIN_SIZE,
  SAME_CLUSTER_NAME,
  GUEST_BAR_COLOUR,
  GUEST_BAR_ROWS,
  HOVER_FILL,
  LEVEL_LABEL,
  LEVEL_Y,
  RULE_COLOUR,
  RULE_DASH_ARRAY,
  ROW_SET_IDS,
  ROW_SET_LABELS,
  RULE_IDS,
  RULE_LABELS,
  SLOPED_FROM,
  SLOPED_LABEL,
  SLOPED_TO,
  SHIPPED_COLOURS,
  SIZE_FIELD_IDS,
  SIZE_FIELD_LABELS,
  STAGE_ARIA_LABEL,
  SVG_SUBTITLE,
  TOKEN_COLOUR,
  UNKNOWN_COLOUR,
  X_AXIS_LABEL,
  X_AXIS_LABEL_WORDS,
  X_KIND_IDS,
  Y_AXIS_LABEL,
  clustersOf,
  rowsLiteral,
  type ScatterRow,
  type XKind,
} from "./scatterFixture";

// ── Local option lists ───────────────────────────────────────────────────────

const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

const pick = (
  ids: readonly string[],
  labels: Record<string, string>,
): PlaygroundOption[] => ids.map((id) => ({ label: labels[id], value: id }));

const rowOptions: PlaygroundOption[] = pick(ROW_SET_IDS, ROW_SET_LABELS);

const sizeFieldOptions: PlaygroundOption[] = pick(SIZE_FIELD_IDS, SIZE_FIELD_LABELS);

const markerOptions: PlaygroundOption[] = [
  { label: "Round", value: "circle" },
  { label: "A square", value: "square" },
  { label: "A triangle", value: "triangle" },
  { label: "A diamond", value: "diamond" },
  { label: "A cross", value: "cross" },
  { label: "A star", value: "star" },
  { label: "The shape called none", value: "none" },
];

const colourOptions: PlaygroundOption[] = [
  { label: "The trio the page ships with", value: "trio" },
  { label: "The kit's own palette", value: "kit" },
  { label: "One tone name for all of them", value: "token" },
  { label: "A tone name the kit does not know", value: "unknown" },
];

const growOptions: PlaygroundOption[] = [
  { label: "A third larger, as the kit has it", value: "1.3" },
  { label: "Twice as large", value: "2" },
  { label: "Left the size it was", value: "1" },
  { label: "A fixed radius whatever the bubble", value: "fixed" },
];

const hoverFillOptions: PlaygroundOption[] = [
  { label: "The series colour", value: "auto" },
  { label: "A caller's amber", value: HOVER_FILL },
];

const xTypeOptions: PlaygroundOption[] = [
  { label: "Numbers", value: "number" },
  { label: "Powers of ten", value: "log" },
  { label: "Dates", value: "time" },
  { label: "Words", value: "words" },
];

const tickWriterOptions: PlaygroundOption[] = [
  { label: "The kit's own shorthand", value: "kit" },
  { label: "The caller, with a unit", value: "caller" },
];

const ruleOptions: PlaygroundOption[] = pick(RULE_IDS, RULE_LABELS);

const guestOptions: PlaygroundOption[] = [
  { label: "Nothing but clusters", value: "off" },
  { label: "A bar reading the same numbers", value: "numbers" },
  { label: "A bar reading its own words", value: "words" },
];

const cardRowsOptions: PlaygroundOption[] = [
  { label: "The kit's own single row", value: "kit" },
  { label: "The caller's own reading", value: "caller" },
];

const dimOptions: PlaygroundOption[] = [
  { label: "Left alone", value: "1" },
  { label: "Pushed back", value: "0.35" },
  { label: "Put out of the picture", value: "0" },
];

const loaderOptions: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

const easingOptions: PlaygroundOption[] = [
  { label: "Ease out quart", value: "easeOutQuart" },
  { label: "Linear", value: "linear" },
  { label: "Ease in out cubic", value: "easeInOutCubic" },
];

const entranceOptions: PlaygroundOption[] = [
  { label: "The radius growing from nothing", value: "grow" },
  { label: "The radius growing, and the group fading", value: "fade" },
];

// ── Sets ─────────────────────────────────────────────────────────────────────

const seriesSet = "series";
const rootSet = "root";

// ── Groups and fields ────────────────────────────────────────────────────────

export const SCATTER_GROUPS: PlaygroundGroup[] = [
  { id: "points", title: "The clusters, their markers and their bubbles", defaultOpen: true },
  { id: "axes", title: "The two axes and what is drawn across them" },
  { id: "pointer", title: "The pointer, the chips and the card", defaultOpen: true },
  { id: "box", title: "The box, its name and the loader" },
  { id: "motion", title: "The entrance" },
];

export const SCATTER_FIELDS: PlaygroundField[] = [
  // ── The clusters ───────────────────────────────────────────────────────────
  {
    id: "rows",
    label: "The clusters",
    kind: "choice",
    group: "points",
    options: rowOptions,
    control: "select",
    default: "three",
    prop: null,
  },
  {
    id: "xField",
    label: "The column read across",
    kind: "text",
    group: "points",
    default: "x",
    docDefault: "x",
    prop: "xField",
    set: seriesSet,
  },
  {
    id: "yField",
    label: "The column read up",
    kind: "text",
    group: "points",
    default: "y",
    docDefault: "y",
    prop: "yField",
    set: seriesSet,
  },
  {
    id: "bubble",
    label: "Bubbles rather than dots",
    kind: "toggle",
    group: "points",
    default: true,
    prop: null,
  },
  {
    id: "sizeField",
    label: "The column the size is read from",
    kind: "choice",
    group: "points",
    options: sizeFieldOptions,
    control: "select",
    default: "size",
    prop: "sizeField",
    set: seriesSet,
    alwaysEmit: true,
    when: (state) => state.bubble === true,
  },
  {
    id: "minSize",
    label: "Smallest radius",
    kind: "number",
    group: "points",
    default: 6,
    min: 0,
    max: 60,
    step: 1,
    docDefault: 6,
    prop: "minSize",
    set: seriesSet,
  },
  {
    id: "maxSize",
    label: "Largest radius",
    kind: "number",
    group: "points",
    default: 30,
    min: 0,
    max: 60,
    step: 1,
    docDefault: 30,
    prop: "maxSize",
    set: seriesSet,
  },
  {
    id: "marker",
    label: "Marker shape",
    kind: "choice",
    group: "points",
    options: markerOptions,
    control: "select",
    default: "circle",
    docDefault: "circle",
    prop: "markerShape",
    set: seriesSet,
  },
  {
    id: "fill",
    label: "How see-through the fill is",
    kind: "number",
    group: "points",
    default: 0.7,
    min: 0,
    max: 1,
    step: 0.05,
    docDefault: 1,
    prop: "fillOpacity",
    set: seriesSet,
  },
  {
    id: "opacity",
    label: "How see-through the marker is",
    kind: "number",
    group: "points",
    default: 1,
    min: 0,
    max: 1,
    step: 0.05,
    docDefault: 1,
    prop: "opacity",
    set: seriesSet,
  },
  {
    id: "border",
    label: "Border width",
    kind: "number",
    group: "points",
    default: 0,
    min: 0,
    max: 8,
    step: 0.5,
    docDefault: 0,
    prop: "borderWidth",
    set: seriesSet,
  },
  {
    id: "colour",
    label: "Where the cluster colours come from",
    kind: "choice",
    group: "points",
    options: colourOptions,
    control: "select",
    default: "trio",
    prop: null,
  },
  {
    id: "name",
    label: "The name of the first cluster",
    kind: "text",
    group: "points",
    default: CLUSTER_NAMES[0],
    prop: null,
  },
  {
    id: "same",
    label: "A second cluster reading the same rows",
    kind: "toggle",
    group: "points",
    default: false,
    prop: null,
  },
  {
    id: "guest",
    label: "A bar beside them",
    kind: "choice",
    group: "points",
    options: guestOptions,
    control: "select",
    default: "off",
    prop: null,
  },

  // ── The axes ───────────────────────────────────────────────────────────────
  {
    id: "xType",
    label: "What the horizontal column holds",
    kind: "choice",
    group: "axes",
    options: xTypeOptions,
    control: "select",
    default: "number",
    prop: null,
  },
  {
    id: "xTicks",
    label: "Ticks asked of the horizontal axis",
    kind: "number",
    group: "axes",
    default: 8,
    min: 2,
    max: 12,
    step: 1,
    prop: null,
  },
  {
    id: "yTicks",
    label: "Ticks asked of the vertical axis",
    kind: "number",
    group: "axes",
    default: 6,
    min: 2,
    max: 12,
    step: 1,
    prop: null,
  },
  {
    id: "yLog",
    label: "The vertical axis on a log scale",
    kind: "toggle",
    group: "axes",
    default: false,
    prop: null,
  },
  {
    id: "rightAxis",
    label: "The last cluster on a second vertical scale",
    kind: "toggle",
    group: "axes",
    default: false,
    prop: null,
  },
  {
    id: "tickWriter",
    label: "Who writes the tick labels",
    kind: "choice",
    group: "axes",
    options: tickWriterOptions,
    default: "kit",
    prop: null,
  },
  {
    id: "rule",
    label: "Something drawn across the plot",
    kind: "choice",
    group: "axes",
    options: ruleOptions,
    control: "select",
    default: "off",
    prop: null,
  },

  // ── The pointer ────────────────────────────────────────────────────────────
  {
    id: "hover",
    label: "A layer that catches the pointer",
    kind: "toggle",
    group: "pointer",
    default: true,
    prop: null,
  },
  {
    id: "card",
    label: "A card that says what the pointer found",
    kind: "toggle",
    group: "pointer",
    default: true,
    prop: null,
  },
  {
    id: "cardRows",
    label: "Who writes the card's rows",
    kind: "choice",
    group: "pointer",
    options: cardRowsOptions,
    default: "kit",
    prop: null,
  },
  {
    id: "legend",
    label: "Chips to hide a cluster with",
    kind: "toggle",
    group: "pointer",
    default: true,
    prop: null,
  },
  {
    id: "hitRadius",
    label: "Extra reach around a marker",
    kind: "number",
    group: "pointer",
    default: 2,
    min: 0,
    max: 40,
    step: 1,
    docDefault: 2,
    prop: "pointHitRadius",
    set: seriesSet,
  },
  {
    id: "grow",
    label: "What the hovered marker does to its radius",
    kind: "choice",
    group: "pointer",
    options: growOptions,
    control: "select",
    default: "1.3",
    prop: null,
  },
  {
    id: "brighten",
    label: "How much brighter the hovered marker gets",
    kind: "number",
    group: "pointer",
    default: 1.1,
    min: 1,
    max: 2,
    step: 0.05,
    docDefault: 1.1,
    prop: "hoverBrightness",
    set: seriesSet,
  },
  {
    id: "hoverFill",
    label: "What the hovered marker is filled with",
    kind: "choice",
    group: "pointer",
    options: hoverFillOptions,
    default: "auto",
    docDefault: "auto",
    prop: "hoverBackgroundColor",
    set: seriesSet,
  },
  {
    id: "hoverDim",
    label: "A cluster the pointer is not on",
    kind: "choice",
    group: "pointer",
    options: dimOptions,
    control: "select",
    valueType: "number",
    default: "0.35",
    docDefault: "1",
    prop: "hoverDim",
    set: rootSet,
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
    default: 380,
    min: 160,
    max: 720,
    step: 20,
    docDefault: 400,
    prop: "height",
    set: rootSet,
  },
  {
    id: "axes",
    label: "The axes",
    kind: "toggle",
    group: "box",
    default: true,
    docDefault: true,
    prop: "axes",
    set: rootSet,
  },
  {
    id: "title",
    label: "A title above the plot",
    kind: "toggle",
    group: "box",
    default: true,
    prop: null,
  },
  {
    id: "ariaLabel",
    label: "Name the box is announced under",
    kind: "text",
    group: "box",
    default: STAGE_ARIA_LABEL,
    prop: "ariaLabel",
    alwaysEmit: true,
    set: rootSet,
    // A cleared name is not a silent box: the stage keeps its own, and so does the code.
    emit: (value) => `ariaLabel=${JSON.stringify(effectiveAriaLabel(value))}`,
  },
  {
    id: "loading",
    label: "Ask the kit to show it is loading",
    kind: "toggle",
    group: "box",
    default: false,
    prop: "loading",
    set: rootSet,
  },
  {
    id: "loaderType",
    label: "What it shows while loading",
    kind: "choice",
    group: "box",
    options: loaderOptions,
    default: "skeleton",
    docDefault: "skeleton",
    prop: "loaderType",
    set: rootSet,
    when: (state) => state.loading === true,
  },

  // ── The entrance ───────────────────────────────────────────────────────────
  {
    id: "animate",
    label: "An entrance",
    kind: "toggle",
    group: "motion",
    default: true,
    prop: null,
  },
  {
    id: "animType",
    label: "How it arrives",
    kind: "choice",
    group: "motion",
    options: entranceOptions,
    default: "grow",
    prop: null,
    when: (state) => state.animate === true,
  },
  {
    id: "easing",
    label: "The curve",
    kind: "choice",
    group: "motion",
    options: easingOptions,
    control: "select",
    default: "easeOutQuart",
    prop: null,
    when: (state) => state.animate === true,
  },
  {
    id: "duration",
    label: "How long it takes",
    kind: "number",
    group: "motion",
    default: 900,
    min: 0,
    max: 4000,
    step: 100,
    prop: null,
    when: (state) => state.animate === true,
  },
  {
    id: "seriesClock",
    label: "A clock declared on the series itself",
    kind: "toggle",
    group: "motion",
    default: false,
    prop: null,
  },
];

export const SCATTER_CONFIG: PlaygroundConfig = {
  groups: SCATTER_GROUPS,
  fields: SCATTER_FIELDS,
  data: [
    {
      id: "alpha",
      constName: "alpha",
      prop: null as string | null,
      label: "The first cluster",
      note: "printed as the rows are handed to the kit, column for column",
      emit: "source" as const,
      value: (state: PlaygroundState) => paintedClustersOf(state)[0]?.rows ?? [],
      source: (state: PlaygroundState) => rowsLiteral(paintedClustersOf(state)[0]?.rows ?? []),
    },
    {
      id: "beta",
      constName: "beta",
      prop: null as string | null,
      label: "The second cluster",
      note: "the one that goes to the second vertical scale when it is asked for",
      emit: "source" as const,
      value: (state: PlaygroundState) => paintedClustersOf(state)[1]?.rows ?? [],
      source: (state: PlaygroundState) => rowsLiteral(paintedClustersOf(state)[1]?.rows ?? []),
      when: (state: PlaygroundState) => paintedClustersOf(state).length > 1,
    },
    {
      id: "gamma",
      constName: "gamma",
      prop: null as string | null,
      label: "The third cluster",
      emit: "source" as const,
      value: (state: PlaygroundState) => paintedClustersOf(state)[2]?.rows ?? [],
      source: (state: PlaygroundState) => rowsLiteral(paintedClustersOf(state)[2]?.rows ?? []),
      when: (state: PlaygroundState) => paintedClustersOf(state).length > 2,
    },
    {
      id: "volume",
      constName: "volume",
      prop: null as string | null,
      label: "The bar's own rows",
      note: "what the guest reads, which is what the shared axis is measured against",
      emit: "source" as const,
      value: (state: PlaygroundState) => (guestOf(state) === "off" ? [] : GUEST_BAR_ROWS),
      source: () => rowsLiteral(GUEST_BAR_ROWS),
      when: (state: PlaygroundState) => guestOf(state) !== "off",
    },
  ],
};

export const SCATTER_FIELD_IDS: readonly string[] = SCATTER_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const SCATTER_LEVER_IDS: readonly string[] = SCATTER_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── Readers ──────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string, fallback = ""): string => {
  const raw = state[id];
  if (typeof raw === "string") return raw;
  if (typeof raw === "number") return String(raw);
  return fallback;
};

const word = (state: PlaygroundState, id: string, fallback: string): string => {
  const raw = state[id];
  return typeof raw === "string" && raw.length > 0 ? raw : fallback;
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

const number = (state: PlaygroundState, id: string, fallback: number): number =>
  typeof state[id] === "number" ? (state[id] as number) : fallback;

export const rowsIdOf = (state: PlaygroundState): string =>
  word(state, "rows", "three");

export const xKindOf = (state: PlaygroundState): XKind => {
  const raw = word(state, "xType", "number");
  return X_KIND_IDS.indexOf(raw as XKind) >= 0 ? (raw as XKind) : "number";
};

/** The clusters the stage paints, from the row set and the column kind. */
export const paintedClustersOf = (state: PlaygroundState): { name: string; rows: ScatterRow[] }[] =>
  clustersOf(rowsIdOf(state), xKindOf(state));

export const xFieldOf = (state: PlaygroundState): string =>
  text(state, "xField", "x").trim() || "x";

export const yFieldOf = (state: PlaygroundState): string =>
  text(state, "yField", "y").trim() || "y";

export const bubbleOnOf = (state: PlaygroundState): boolean => flag(state, "bubble");

/** The column the ramp is driven by, or nothing when the size channel is off. */
export const sizeFieldOf = (state: PlaygroundState): string | undefined => {
  if (!bubbleOnOf(state)) return undefined;
  const raw = word(state, "sizeField", "size");
  return SIZE_FIELD_IDS.indexOf(raw) >= 0 ? raw : "size";
};

export const minSizeOf = (state: PlaygroundState): number =>
  number(state, "minSize", 6);
export const maxSizeOf = (state: PlaygroundState): number =>
  number(state, "maxSize", 30);

export const markerOf = (state: PlaygroundState): string =>
  word(state, "marker", "circle");

export const fillOf = (state: PlaygroundState): number => number(state, "fill", 0.7);
export const opacityOf = (state: PlaygroundState): number => number(state, "opacity", 1);
export const borderOf = (state: PlaygroundState): number => number(state, "border", 0);

export type ColourMode = "trio" | "kit" | "token" | "unknown";
export const colourModeOf = (state: PlaygroundState): ColourMode => {
  const raw = word(state, "colour", "trio");
  return raw === "kit" || raw === "token" || raw === "unknown" ? raw : "trio";
};

/** The colour handed to the nth cluster, or nothing when the palette is to decide. */
/** The colour handed to the nth cluster, or nothing when the palette is to decide. */
export const clusterColourOf = (state: PlaygroundState, index: number): string | undefined => {
  const mode = colourModeOf(state);
  if (mode === "kit") return undefined;
  if (mode === "token") return TOKEN_COLOUR;
  if (mode === "unknown") return UNKNOWN_COLOUR;
  return SHIPPED_COLOURS[index % SHIPPED_COLOURS.length];
};

/** A cleared name is not an empty name: the prop goes away and the kit falls back to the id. */
export const nameOf = (state: PlaygroundState): string | undefined => {
  const written = text(state, "name", CLUSTER_NAMES[0]).trim();
  return written === "" ? undefined : written;
};

export const sameOnOf = (state: PlaygroundState): boolean => flag(state, "same");

export const guestOf = (state: PlaygroundState): "off" | "numbers" | "words" => {
  const raw = word(state, "guest", "off");
  return raw === "numbers" || raw === "words" ? raw : "off";
};

export const xTicksOf = (state: PlaygroundState): number => number(state, "xTicks", 6);
export const yTicksOf = (state: PlaygroundState): number => number(state, "yTicks", 5);
export const yLogOnOf = (state: PlaygroundState): boolean => flag(state, "yLog");
export const rightAxisOnOf = (state: PlaygroundState): boolean => flag(state, "rightAxis");

export const tickWriterOf = (state: PlaygroundState): "kit" | "caller" =>
  word(state, "tickWriter", "kit") === "caller" ? "caller" : "kit";

export const ruleOf = (state: PlaygroundState): "off" | "level" | "sloped" | "band" => {
  const raw = word(state, "rule", "off");
  return RULE_IDS.indexOf(raw) >= 0 ? (raw as "off" | "level" | "sloped" | "band") : "off";
};

export const hoverOnOf = (state: PlaygroundState): boolean => flag(state, "hover");
export const cardOnOf = (state: PlaygroundState): boolean => flag(state, "card");
export const cardRowsOf = (state: PlaygroundState): "kit" | "caller" =>
  word(state, "cardRows", "kit") === "caller" ? "caller" : "kit";
export const legendOnOf = (state: PlaygroundState): boolean => flag(state, "legend");

export const hitRadiusOf = (state: PlaygroundState): number =>
  number(state, "hitRadius", 2);

export const growOf = (state: PlaygroundState): "1.3" | "2" | "1" | "fixed" => {
  const raw = word(state, "grow", "1.3");
  return raw === "2" || raw === "1" || raw === "fixed" ? raw : "1.3";
};

/** The multiplier the hovered marker's radius is scaled by, or nothing when a size is fixed. */
export const hoverMultiplierOf = (state: PlaygroundState): number | undefined => {
  const raw = growOf(state);
  if (raw === "fixed") return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 1.3;
};

/** The fixed radius the hovered marker is given, or nothing when a multiplier is used. */
export const hoverSizeOf = (state: PlaygroundState): number | undefined =>
  growOf(state) === "fixed" ? 24 : undefined;

export const brightenOf = (state: PlaygroundState): number =>
  number(state, "brighten", 1.1);

export const hoverFillOf = (state: PlaygroundState): string =>
  word(state, "hoverFill", "auto");

export const hoverDimOf = (state: PlaygroundState): number => {
  const raw = Number(state.hoverDim);
  return Number.isFinite(raw) ? raw : 0.35;
};

export const rendererOf = (state: PlaygroundState): "svg" | "canvas" =>
  word(state, "renderer", "svg") === "canvas" ? "canvas" : "svg";

export const heightOf = (state: PlaygroundState): number =>
  number(state, "height", 380);

export const axesOnOf = (state: PlaygroundState): boolean => flag(state, "axes");
export const titleOnOf = (state: PlaygroundState): boolean => flag(state, "title");

/** A blank name is not a silent box: the stage keeps the one it opened with. */
export const effectiveAriaLabel = (raw: unknown): string => {
  const value = typeof raw === "string" ? raw.trim() : "";
  return value === "" ? STAGE_ARIA_LABEL : value;
};
export const ariaLabelOf = (state: PlaygroundState): string =>
  effectiveAriaLabel(state.ariaLabel);

export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export type ScatterLoaderType = "skeleton" | "spinner" | "progress";
export const loaderTypeOf = (state: PlaygroundState): ScatterLoaderType => {
  const raw = word(state, "loaderType", "skeleton");
  return raw === "spinner" || raw === "progress" ? raw : "skeleton";
};

export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string =>
  word(state, "animType", "grow");
export const easingOf = (state: PlaygroundState): string =>
  word(state, "easing", "easeOutQuart");
export const durationOf = (state: PlaygroundState): number =>
  number(state, "duration", 900);
export const seriesClockOf = (state: PlaygroundState): boolean =>
  flag(state, "seriesClock");

// ── What remounts the stage ──────────────────────────────────────────────────

/**
 * What the chart is keyed on: the rows, the columns they are read through, the marker and the
 * entrance, so a reader moving a lever sees the clusters replay rather than a group left standing
 * half-grown. The name and the box's own label are left out on purpose — the kit repaints them
 * without rebuilding anything, and a test holds that line.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    rowsIdOf(state),
    xKindOf(state),
    xFieldOf(state),
    yFieldOf(state),
    bubbleOnOf(state) ? 1 : 0,
    sizeFieldOf(state) ?? "-",
    minSizeOf(state),
    maxSizeOf(state),
    markerOf(state),
    fillOf(state),
    opacityOf(state),
    borderOf(state),
    colourModeOf(state),
    sameOnOf(state) ? 1 : 0,
    guestOf(state),
    xTicksOf(state),
    yTicksOf(state),
    yLogOnOf(state) ? 1 : 0,
    rightAxisOnOf(state) ? 1 : 0,
    tickWriterOf(state),
    ruleOf(state),
    hoverOnOf(state) ? 1 : 0,
    cardOnOf(state) ? 1 : 0,
    cardRowsOf(state),
    legendOnOf(state) ? 1 : 0,
    hitRadiusOf(state),
    growOf(state),
    brightenOf(state),
    hoverFillOf(state),
    hoverDimOf(state),
    axesOnOf(state) ? 1 : 0,
    titleOnOf(state) ? 1 : 0,
    loadingOf(state) ? 1 : 0,
    loaderTypeOf(state),
    heightOf(state),
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    seriesClockOf(state) ? 1 : 0,
  ].join("|");

// ── The printed pieces the helpers cannot express ────────────────────────────

const colourLiteral = (state: PlaygroundState, index: number): string => {
  const mode = colourModeOf(state);
  if (mode === "kit") return "";
  if (mode === "token") return `color="${TOKEN_COLOUR}"`;
  if (mode === "unknown") return `color="${UNKNOWN_COLOUR}"`;
  return `color="${SHIPPED_COLOURS[index % SHIPPED_COLOURS.length]}"`;
};

const tickFormatLiteral = (): string =>
  "format={(tick) => `${Number(tick)} units`}".trim();

const cardRowsLiteral = (): string =>
  [
    "rows={(item) => {",
    "  const row = (item.item ?? {}) as { x?: number | string; size?: number };",
    "  return [",
    '    { label: "Across", value: String(row.x ?? "") },',
    '    { label: "Up", value: String(item.value ?? "") },',
    '    { label: "Size", value: String(row.size ?? "") },',
    "  ];",
    "}}",
  ].map((line) => line.trim()).join(" ");

// ── The Code view ────────────────────────────────────────────────────────────

export const SCATTER_FILENAME = "SignalClusters.tsx";

export const scatterCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const clusters = paintedClustersOf(state);
  const clock = animateOf(state)
    ? `{{ type: "${animTypeOf(state)}", easing: "${easingOf(state)}", duration: ${durationOf(state)} }}`
    : "{false}";
  const seriesClock = seriesClockOf(state)
    ? 'animation={{ duration: 2400, easing: "linear" }}'
    : "";

  const rootAttrs = [
    ...h.props({ set: rootSet }),
    `animation=${clock}`,
  ].filter(Boolean);

  const seriesAttrsFor = (index: number, withName: boolean): string[] => {
    const multiplier = hoverMultiplierOf(state);
    const fixedSize = hoverSizeOf(state);
    return [
      `data={${h.constName(index === 0 ? "alpha" : index === 1 ? "beta" : "gamma")}}`,
      index === 0 && withName && nameOf(state) !== undefined
        ? `name="${nameOf(state)}"`
        : "",
      index > 0 ? `name="${CLUSTER_NAMES[index] ?? `Cluster ${index + 1}`}"` : "",
      colourLiteral(state, index),
      rightAxisOnOf(state) && index === Math.max(clusters.length - 1, 0)
        ? 'yFieldAxis="right"'
        : "",
      ...h.props({ set: seriesSet }),
      multiplier === undefined ? "" : `hoverRadiusMultiplier={${multiplier}}`,
      fixedSize === undefined ? "" : `hoverSize={${fixedSize}}`,
      seriesClock,
    ].filter(Boolean);
  };

  const children: string[] = [];
  if (titleOnOf(state)) {
    children.push(
      h.element(
        "Chart.Title",
        [
          `title="${CHART_TITLE}"`,
          `subtitle="${rendererOf(state) === "canvas" ? CANVAS_SUBTITLE : SVG_SUBTITLE}"`,
        ],
        0,
      ),
    );
  }
  clusters.forEach((_cluster, index) => {
    children.push(
      h.element("Chart.Scatter", seriesAttrsFor(index, true), 0),
    );
  });
  if (sameOnOf(state) && clusters.length > 0) {
    // The duplicate is the stage's own child, so it carries the same channels; the ones the kit
    // already assumes are left out here exactly as they are on the clusters.
    const marker = markerOf(state);
    const size = sizeFieldOf(state);
    const min = minSizeOf(state);
    const max = maxSizeOf(state);
    children.push(
      h.element(
        "Chart.Scatter",
        [
          `data={${h.constName("alpha")}}`,
          `name="${SAME_CLUSTER_NAME}"`,
          'color="#f87171"',
          `xField="${xFieldOf(state)}"`,
          `yField="${yFieldOf(state)}"`,
          size === undefined ? "" : `sizeField="${size}"`,
          min === KIT_MIN_SIZE ? "" : `minSize={${min}}`,
          max === KIT_MAX_SIZE ? "" : `maxSize={${max}}`,
          marker === "circle" ? "" : `markerShape="${marker}"`,
        ].filter(Boolean),
        0,
      ),
    );
  }
  if (guestOf(state) !== "off") {
    children.push(
      h.element(
        "Chart.Bar",
        [
          "data={volume}",
          `categoryXField="${guestOf(state) === "words" ? "label" : "x"}"`,
          'valueYField="value"',
          `name="${GUEST_BAR_NAME}"`,
          `color="${GUEST_BAR_COLOUR}"`,
        ],
        0,
      ),
    );
  }
  if (legendOnOf(state)) children.push(h.element("Chart.Legend", [], 0));
  children.push(
    h.element(
      "Chart.XAxis",
      [
        `label="${xKindOf(state) === "words" ? X_AXIS_LABEL_WORDS : X_AXIS_LABEL}"`,
        `tickCount={${xTicksOf(state)}}`,
        tickWriterOf(state) === "caller" ? tickFormatLiteral() : "",
      ]
        .filter(Boolean)
        .concat(xKindOf(state) === "log" ? ["log"] : []),
      0,
    ),
  );
  children.push(
    h.element(
      "Chart.YAxis",
      [
        `label="${Y_AXIS_LABEL}"`,
        `tickCount={${yTicksOf(state)}}`,
        yLogOnOf(state) ? "log" : "",
      ]
        .filter(Boolean),
      0,
    ),
  );
  if (rightAxisOnOf(state)) {
    children.push(h.element("Chart.YAxis", ['axis="right"', `tickCount={${yTicksOf(state)}}`], 0));
  }
  if (ruleOf(state) === "level") {
    children.push(
      h.element(
        "Chart.ReferenceLine",
        [
          `y={${LEVEL_Y}}`,
          `label="${LEVEL_LABEL}"`,
          `color="${RULE_COLOUR}"`,
          `dash={[${RULE_DASH_ARRAY.join(", ")}]}`,
        ],
        0,
      ),
    );
  }
  if (ruleOf(state) === "sloped") {
    children.push(
      h.element(
        "Chart.ReferenceLine",
        [
          `x={${SLOPED_FROM.x}}`,
          `y={${SLOPED_FROM.y}}`,
          `x2={${SLOPED_TO.x}}`,
          `y2={${SLOPED_TO.y}}`,
          `label="${SLOPED_LABEL}"`,
          `color="${RULE_COLOUR}"`,
          `dash={[${RULE_DASH_ARRAY.join(", ")}]}`,
        ],
        0,
      ),
    );
  }
  if (ruleOf(state) === "band") {
    children.push(
      h.element(
        "Chart.ReferenceBand",
        [
          `y1={${BAND_FROM}}`,
          `y2={${BAND_TO}}`,
          `label="${BAND_LABEL}"`,
          `color="${BAND_FILL}"`,
        ],
        0,
      ),
    );
  }
  if (hoverOnOf(state)) children.push(h.element("Chart.Hover", [], 0));
  if (cardOnOf(state)) {
    children.push(
      h.element(
        "Chart.Tooltip",
        ['mode="shared"'].concat(cardRowsOf(state) === "caller" ? [cardRowsLiteral()] : []),
        0,
      ),
    );
  }

  const tree = h.element(rootTag, rootAttrs, 0, children.join("\n"));

  const decls = ["alpha", "beta", "gamma", "volume"].filter((id) => {
    const source = (SCATTER_CONFIG.data ?? []).find((each) => each.id === id);
    return source !== undefined && (!source.when || source.when(state));
  });

  return h.snippet({
    imports: ["Chart"],
    decls: decls.map((id) => h.decl(id)),
    body: h.demo(tree),
  });
};
