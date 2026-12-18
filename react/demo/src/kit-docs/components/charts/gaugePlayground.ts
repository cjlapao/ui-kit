import type { ChartAnimation, MultiToggleOption } from "@cjlapao/ui-kit";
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
  ARC_SPANS,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  COLOR_MODES,
  FALLBACK_HEX,
  type GaugeReading,
  type GaugeTickOptions,
  type GaugeZone,
  GAUGE_NAME,
  HOLE_DEFAULT,
  HOLES,
  type AngleOption,
  READINGS,
  START_ANGLES,
  subtitleFor,
  TICK_SETTINGS,
  tickLiteral,
  written,
  ZONE_SETS,
} from "./gaugeFixture";

/**
 * The Gauge playground: one field list that produces the controls, the stage's props and the
 * source the Code view prints.
 *
 * Same discipline as the Polar, Candlestick, Bar, Line and Pie pages: every field that maps to
 * an attribute carries the default the **kit** documents (`docDefault`) beside the value the
 * stage opens on (`default`), so a field sitting on its documented default prints nothing while
 * the stage still passes that same number. Everything with more than one prop behind it — the
 * rail, the sweep, the tone the theme may not know, the whole `animation` object — is a
 * `prop: null` lever printed by hand in `gaugeCode`.
 *
 * The field groups follow what the kit actually reads rather than what the props interface
 * groups. `color` lives with the zones because that is where a reader expects it to matter, and
 * it does not: the fills come from the zones and from the engine's own grey, and the prop goes
 * to the chip, the card and the centre. `hoverDim` lives with the chart chrome because the root
 * is where it is read — and a dial never reads it, which is what the readout under the stage
 * says once it is moved. The rail is a lever rather than three numbers because an absent object
 * means no marks at all, and three number fields cannot say that.
 */

// ── Local option lists ───────────────────────────────────────────────────────

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

const pick = (ids: readonly string[], labels: Record<string, string>): PlaygroundOption[] =>
  ids.map((id) => ({ label: labels[id], value: id }));

/** Which of the three loaders `loading` asks the chart for. */
const loaderTypeOptions: PlaygroundOption[] = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

/**
 * `ChartAnimationType`, which the root settles from its own answer and hands to the context. A
 * dial never asks the context for it: it squeezes every segment along its own sweep whatever the
 * kind says, which is the one thing here a reader can only learn by moving it and seeing the
 * growth stay put.
 */
const animTypeOptions: PlaygroundOption[] = [
  { label: "Grow", value: "grow" },
  { label: "Fade in", value: "fade" },
  { label: "Wipe round from twelve o'clock", value: "sweep" },
  { label: "Radial", value: "radial" },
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

/**
 * How far the other series step back under the pointer. A dial is the one series kind that never
 * consults the context for this, and these three answers let a reader prove it with their own
 * eyes rather than take it on trust.
 */
const hoverDimOptions: PlaygroundOption[] = [
  { label: "Nothing steps back", value: "1" },
  { label: "Faint", value: "0.4" },
  { label: "Nearly gone", value: "0.05" },
];

/** The hole, as the ratio the engine reads, held under one by the engine itself. */
const holeOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "0.78" },
  { label: "A thin ring", value: "0.9" },
  { label: "A wide ring", value: "0.6" },
  { label: "No hole at all", value: "0" },
  { label: "No thickness left", value: "1" },
];

const readingLabels: Record<string, string> = {
  kit: "Mid-span, on the kit's own span",
  full: "Pressed up against the ceiling",
  floor: "Below the floor it was given",
  flat: "A span whose two ends are the same number",
  co2: "The carbon scale, from the shipped page",
};

const zoneLabels: Record<string, string> = {
  ramp: "Three bands across the span",
  gap: "Two bands, with stretches nobody covered",
  single: "One band, grey on either side of it",
  co2: "The carbon scale's own bands",
  overlap: "Two bands that overlap",
  broken: "Bands nobody would type",
  none: "No bands at all",
};

const tickLabels: Record<string, string> = {
  off: "No rail at all",
  kit: "Twenty intervals, the kit's own rail",
  coarse: "Eight intervals",
  dense: "Forty intervals, with a long rail",
  sparse: "Twenty intervals, every tenth one long",
};

const spanLabels: Record<string, string> = {
  kit: "A quarter turn short of a whole",
  half: "Half a turn",
  full: "A whole turn",
  sliver: "A sliver, under the engine's own floor",
};

const startLabels: Record<string, string> = {
  kit: "Left where the engine centres it",
  bottom: "Starting at the bottom",
  top: "Starting at the top",
};

const colorLabels: Record<string, string> = {
  kit: "Nobody chose one",
  tone: "A tone the theme knows",
  unknown: "A tone nobody has heard of",
  literal: "A colour typed out",
};

// ── Groups ───────────────────────────────────────────────────────────────────

export const GAUGE_GROUPS: PlaygroundGroup[] = [
  { id: "dial", title: "The reading", defaultOpen: true },
  { id: "shape", title: "The shape of the sweep", defaultOpen: true },
  { id: "chart", title: "Chart chrome" },
  { id: "motion", title: "Entrance" },
];

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints three.

const rootSet = "root";
const seriesSet = "series";

export const GAUGE_FIELDS: PlaygroundField[] = [
  // ── The reading ────────────────────────────────────────────────────────────
  {
    id: "reading",
    label: "The span and the number on it",
    kind: "choice",
    group: "dial",
    options: pick(["kit", "full", "floor", "flat", "co2"], readingLabels),
    default: "kit",
    prop: null,
  },
  {
    id: "nonFinite",
    label: "The number is not a number",
    kind: "toggle",
    group: "dial",
    default: false,
    prop: null,
  },
  {
    id: "zones",
    label: "Colour bands",
    kind: "choice",
    group: "dial",
    options: pick(
      ["ramp", "gap", "single", "co2", "overlap", "broken", "none"],
      zoneLabels,
    ),
    default: "ramp",
    prop: null,
  },
  {
    id: "ticks",
    label: "Rail outside the band",
    kind: "choice",
    group: "dial",
    options: pick(["off", "kit", "coarse", "dense", "sparse"], tickLabels),
    default: "kit",
    prop: null,
  },
  {
    id: "colorMode",
    label: "The series colour",
    kind: "choice",
    group: "dial",
    options: pick(["kit", "tone", "unknown", "literal"], colorLabels),
    default: "kit",
    prop: null,
  },
  {
    id: "name",
    label: "Series name",
    kind: "text",
    group: "dial",
    default: GAUGE_NAME,
    prop: "name",
    set: seriesSet,
    alwaysEmit: true,
  },

  // ── The shape of the sweep ─────────────────────────────────────────────────
  {
    id: "arcSpan",
    label: "Sweep",
    kind: "choice",
    group: "shape",
    options: pick(["kit", "half", "full", "sliver"], spanLabels),
    default: "kit",
    prop: null,
  },
  {
    id: "startAngle",
    label: "Where the sweep starts",
    kind: "choice",
    group: "shape",
    options: pick(["kit", "bottom", "top"], startLabels),
    default: "kit",
    prop: null,
  },
  {
    id: "hole",
    label: "Hole, as a share of the rim",
    kind: "choice",
    group: "shape",
    options: holeOptions,
    valueType: "number",
    default: "0.78",
    // The hole the kit documents, as one of the option values this choice can hold.
    docDefault: "0.78",
    prop: "innerRadius",
    set: seriesSet,
  },
  {
    id: "target",
    label: "Mark a target on the dial",
    kind: "toggle",
    group: "shape",
    default: true,
    prop: null,
  },
  {
    id: "targetValue",
    label: "Target value",
    kind: "number",
    group: "shape",
    default: 90,
    min: -50,
    max: 500,
    step: 5,
    prop: "target",
    set: seriesSet,
    alwaysEmit: true,
    when: (state: PlaygroundState) => state.target === true,
  },
  {
    id: "targetLabel",
    label: "Words beside the target",
    kind: "text",
    group: "shape",
    default: "Freeze line",
    prop: null,
    when: (state: PlaygroundState) => state.target === true,
  },

  // ── Chart chrome ───────────────────────────────────────────────────────────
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
    id: "legend",
    label: "Legend",
    kind: "toggle",
    group: "chart",
    default: true,
    prop: null,
  },
  {
    id: "popup",
    label: "Popup card",
    kind: "toggle",
    group: "chart",
    default: true,
    prop: null,
  },
  {
    id: "hover",
    label: "Let the pointer be answered",
    kind: "toggle",
    group: "chart",
    default: true,
    prop: null,
  },
  {
    id: "loading",
    label: "Ask for the loader",
    kind: "toggle",
    group: "chart",
    default: false,
    prop: null,
  },
  {
    id: "loaderType",
    label: "Which loader",
    kind: "choice",
    group: "chart",
    options: loaderTypeOptions,
    default: "skeleton",
    prop: null,
    when: (state: PlaygroundState) => state.loading === true,
  },
  {
    id: "hoverDim",
    label: "How faint the others go",
    kind: "choice",
    group: "chart",
    options: hoverDimOptions,
    valueType: "number",
    default: "1",
    // The root clamps `hoverDim` to 1 when nothing was handed it, which is the dimming being off.
    docDefault: "1",
    prop: "hoverDim",
    set: rootSet,
  },
  {
    id: "height",
    label: "Height",
    kind: "number",
    group: "chart",
    default: 380,
    min: 240,
    max: 640,
    step: 20,
    docDefault: 400,
    prop: "height",
    set: rootSet,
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
    options: animTypeOptions,
    default: "grow",
    prop: null,
    when: (state: PlaygroundState) => state.animate === true,
  },
  {
    id: "easing",
    label: "Easing",
    kind: "choice",
    group: "motion",
    options: easingOptions,
    default: "easeOutQuart",
    prop: null,
    when: (state: PlaygroundState) => state.animate === true,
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
    when: (state: PlaygroundState) => state.animate === true,
  },
];

// ── Readers ──────────────────────────────────────────────────────────────────
// The stage and the Code view both go through these, so what is painted and what is printed
// cannot come apart.

const text = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

/**
 * A word field read exactly as typed, the empty string included.
 *
 * `text` above treats an empty field as an unanswered one; these two fields are not asking a
 * question, they are holding a word the reader may have deleted, and deleting it is an answer.
 * Falling back there would print `targetLabel="Freeze line"` to someone who cleared the box and
 * paint a "Burn rate" chip beside a snippet that says `name=""` — the one thing this file's
 * readers exist to prevent.
 */
const word = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : fallback;
};

const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

const known = (value: string, table: Record<string, unknown>, fallback: string): string =>
  Object.prototype.hasOwnProperty.call(table, value) ? value : fallback;

export const rendererOf = (state: PlaygroundState): "svg" | "canvas" =>
  text(state, "renderer", "svg") === "canvas" ? "canvas" : "svg";

/** Which reading the lever asks for, before the not-a-number switch is applied. */
export const readingIdOf = (state: PlaygroundState): string =>
  known(text(state, "reading", "kit"), READINGS, "kit");

/**
 * The reading the dial is handed. The not-a-number switch replaces the number and leaves the
 * span alone, which is the only way to watch the geometry and the readout disagree: the arc is
 * drawn from the floor, the card and the centre quote the number that was typed.
 */
export const readingOf = (state: PlaygroundState): GaugeReading => {
  const base = READINGS[readingIdOf(state)];
  return flag(state, "nonFinite") ? { ...base, value: Number.NaN } : base;
};

export const zoneSetIdOf = (state: PlaygroundState): string =>
  known(text(state, "zones", "ramp"), ZONE_SETS, "ramp");

export const zonesOf = (state: PlaygroundState): GaugeZone[] =>
  ZONE_SETS[zoneSetIdOf(state)];

/** Which rail the lever asks for, or null for no rail at all. */
export const tickSetIdOf = (state: PlaygroundState): string =>
  known(text(state, "ticks", "kit"), TICK_SETTINGS, "kit");

export const tickSettingsOf = (state: PlaygroundState): GaugeTickOptions | null =>
  TICK_SETTINGS[tickSetIdOf(state)];

export const arcSpanIdOf = (state: PlaygroundState): string =>
  known(text(state, "arcSpan", "kit"), ARC_SPANS, "kit");

export const arcSpanOptionOf = (state: PlaygroundState): AngleOption =>
  ARC_SPANS[arcSpanIdOf(state)];

/** The sweep in radians, as the engine will see it. */
export const arcSpanValueOf = (state: PlaygroundState): number =>
  arcSpanOptionOf(state).value;

export const startAngleIdOf = (state: PlaygroundState): string =>
  known(text(state, "startAngle", "kit"), START_ANGLES, "kit");

/** The start the engine will see, or undefined for the gap it centres itself. */
export const startAngleValueOf = (state: PlaygroundState): number | undefined =>
  START_ANGLES[startAngleIdOf(state)]?.value;

export const holeIdOf = (state: PlaygroundState): string =>
  known(text(state, "hole", "kit"), HOLES, "kit");

/** The hole ratio, as the engine reads it after holding it under one. */
export const holeOf = (state: PlaygroundState): number => {
  const raw = num(state, "hole", HOLE_DEFAULT);
  return Math.max(0, Math.min(1, raw));
};

export const targetOnOf = (state: PlaygroundState): boolean => flag(state, "target");

export const targetValueOf = (state: PlaygroundState): number | undefined =>
  targetOnOf(state) ? num(state, "targetValue", 90) : undefined;

export const targetLabelOf = (state: PlaygroundState): string | undefined => {
  if (!targetOnOf(state)) return undefined;
  const label = word(state, "targetLabel", "Freeze line");
  return label === "" ? undefined : label;
};

/** The colour the caller asked for, or undefined for the one nobody asked for. */
export const colorOf = (state: PlaygroundState): string | undefined => {
  const mode = known(text(state, "colorMode", "kit"), COLOR_MODES, "kit");
  const value = COLOR_MODES[mode];
  return value === "" ? undefined : value;
};

export const nameOf = (state: PlaygroundState): string =>
  word(state, "name", GAUGE_NAME);

export const legendOnOf = (state: PlaygroundState): boolean => flag(state, "legend");
export const popupOnOf = (state: PlaygroundState): boolean => flag(state, "popup");
export const hoverOnOf = (state: PlaygroundState): boolean => flag(state, "hover");
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (
  state: PlaygroundState,
): "skeleton" | "spinner" | "progress" => {
  const kind = text(state, "loaderType", "skeleton");
  return kind === "spinner" || kind === "progress" ? kind : "skeleton";
};
export const hoverDimOf = (state: PlaygroundState): number => num(state, "hoverDim", 1);
export const heightOf = (state: PlaygroundState): number => num(state, "height", 380);

export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string => text(state, "animType", "grow");
export const easingOf = (state: PlaygroundState): string =>
  text(state, "easing", "easeOutQuart");
export const durationOf = (state: PlaygroundState): number => num(state, "duration", 1000);

/**
 * The root's `animation` prop: false when the entrance is off, nothing at all when every key
 * sits on the kit's own default, and the object holding only the keys that moved otherwise. The
 * defaults are 1000 ms, `"easeOutQuart"` and `"grow"` — but the easing default is only reached
 * once an object exists to be defaulted; with no `animation` prop at all the root runs the clock
 * on `linear`.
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

/** The line under the title, which says where the figures on the dial came from. */
export const subtitleOf = (state: PlaygroundState): string =>
  subtitleFor(readingOf(state), rendererOf(state));

/** The words the stage writes next to the reading it was handed. */
export const writtenOf = (state: PlaygroundState): string => written(readingOf(state));

/** The grey the engine paints where no zone covers the span, for the readouts to name. */
export const fallbackOf = (): string => FALLBACK_HEX;

// ── Literals the Code view prints ────────────────────────────────────────────

const zoneValue = (value: number): string =>
  Number.isFinite(value) ? String(value) : "Number.NaN";

/** The band list, one band to a line, straight out of the set the lever chose. */
export const zonesLiteral = (state: PlaygroundState): string => {
  const zones = zonesOf(state);
  if (zones.length === 0) return "[]";
  const body = zones
    .map(
      (zone) =>
        `  { from: ${zoneValue(zone.from)}, to: ${zoneValue(zone.to)}, color: "${zone.color}" },`,
    )
    .join("\n");
  return `[\n${body}\n]`;
};

/** The reading, on one line, exactly as the stage holds it. */
export const readingLiteral = (state: PlaygroundState): string => {
  const reading = readingOf(state);
  return `{ value: ${zoneValue(reading.value)}, min: ${reading.min}, max: ${reading.max} }`;
};

// ── The config ───────────────────────────────────────────────────────────────

export const GAUGE_CONFIG: PlaygroundConfig = {
  groups: GAUGE_GROUPS,
  fields: GAUGE_FIELDS,
  data: [
    {
      id: "reading",
      constName: "reading",
      prop: null as string | null,
      label: "The reading the dial is handed",
      note: "the same object the stage paints with, so the figure under the chart cannot drift from the arc",
      emit: "source" as const,
      value: (state: PlaygroundState) => readingOf(state),
      source: (state: PlaygroundState) => readingLiteral(state),
    },
    {
      id: "zones",
      constName: "zones",
      prop: null as string | null,
      label: "The colour bands, in value space",
      note: "clamped into the span by the engine, and whatever they leave uncovered is painted in its own grey",
      emit: "source" as const,
      value: (state: PlaygroundState) => zonesOf(state),
      source: (state: PlaygroundState) => zonesLiteral(state),
    },
  ],
};

export const GAUGE_FIELD_IDS: readonly string[] = GAUGE_FIELDS.map((field) => field.id);

/** Fields that steer the stage without ever becoming an attribute. */
export const GAUGE_LEVER_IDS: readonly string[] = GAUGE_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/**
 * What the chart is keyed on: everything that changes what the kit draws rather than how it is
 * painted, plus the entrance, so moving a lever replays it instead of leaving a half-grown band
 * on screen. The rail is in here because the rim is measured from the longest rail, and the
 * target because a dot that arrives without the band growing round it looks like a bug.
 */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    readingIdOf(state),
    flag(state, "nonFinite") ? 1 : 0,
    zoneSetIdOf(state),
    tickSetIdOf(state),
    holeIdOf(state),
    arcSpanIdOf(state),
    startAngleIdOf(state),
    targetOnOf(state) ? 1 : 0,
    targetValueOf(state) ?? "none",
    targetLabelOf(state) ?? "",
    colorOf(state) ?? "own",
    legendOnOf(state) ? 1 : 0,
    popupOnOf(state) ? 1 : 0,
    hoverOnOf(state) ? 1 : 0,
    loadingOf(state) ? 1 : 0,
    loaderTypeOf(state),
    hoverDimOf(state),
    heightOf(state),
    animateOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
  ].join("|");

// ── The Code view ────────────────────────────────────────────────────────────

export const gaugeCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const readingRef = h.constName("reading");
  const zonesRef = h.constName("zones");
  const ticks = tickSettingsOf(state);
  const span = arcSpanOptionOf(state);
  const start = START_ANGLES[startAngleIdOf(state)];
  const color = colorOf(state);
  const targetLabel = targetLabelOf(state);

  const animation = animationOf(state);
  const rootAttrs = [
    ...h.props({ set: rootSet }),
    ...(animation === undefined
      ? []
      : animation === false
        ? ["animation={false}"]
        : [
            `animation={{ ${Object.entries(animation)
              .map(
                ([key, value]) =>
                  `${key}: ${typeof value === "number" ? String(value) : `"${value}"`}`,
              )
              .join(", ")} }}`,
          ]),
    ...(loadingOf(state)
      ? ["loading", `loaderType="${loaderTypeOf(state)}"`]
      : []),
  ];

  const seriesAttrs = [
    // The three numbers are read off one object rather than typed three times, which is how
    // a dial is normally written and the only way the snippet and the arc can agree.
    `value={${readingRef}.value}`,
    `min={${readingRef}.min}`,
    `max={${readingRef}.max}`,
    `zones={${zonesRef}}`,
    // An absent object is the answer that means no marks at all, so this is printed or not
    // printed rather than printed as an empty one.
    ...(ticks ? [`ticks=${tickLiteral(ticks)}`] : []),
    // The kit's own sweep prints nothing: the engine's default is the shape everyone draws.
    ...(span.expr === "1.5 * Math.PI" ? [] : [`arcSpan={${span.expr}}`]),
    ...(start === null || start === undefined ? [] : [`startAngle={${start.expr}}`]),
    ...h.props({ set: seriesSet }),
    ...(color === undefined ? [] : [`color="${color}"`]),
    ...(targetLabel === undefined ? [] : [`targetLabel="${targetLabel}"`]),
  ];

  const title = h.element(
    "Chart.Title",
    [`title="${CHART_TITLE}"`, `subtitle="${subtitleOf(state)}"`],
    2,
  );
  const gauge = h.element("Chart.Gauge", seriesAttrs, 2);
  // No `value` on the readout on purpose: unasked, it writes the total it was handed, and for
  // a dial that total is the ceiling of the span rather than the number on it.
  const center = h.element(
    "Chart.PieCenter",
    [`title="${CENTER_TITLE}"`, `subtitle="${CENTER_SUBTITLE}"`],
    2,
  );

  const chrome = [
    ...(legendOnOf(state) ? [h.element("Chart.Legend", [], 2)] : []),
    ...(popupOnOf(state) && hoverOnOf(state)
      ? [h.element("Chart.Tooltip", [], 2)]
      : []),
    // The switch the pointer is answered by: without this element the card, the hovered
    // readout and the rect over the plot never appear.
    ...(hoverOnOf(state) ? [h.element("Chart.Hover", [], 2)] : []),
  ];

  const chart = h.element(rootTag, rootAttrs, 1, [
    title,
    gauge,
    center,
    ...chrome,
  ].join("\n"));
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  return h.snippet({
    imports: ["Chart"],
    decls: [h.decl("reading"), h.decl("zones")],
    body: h.demo(stage),
  });
};

export const GAUGE_FILENAME = "GaugeChart.tsx";
