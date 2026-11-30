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
  chartLegendPositionOptions,
  chartPieCornerOptions,
  chartPieGapOptions,
  chartPieLabelOptions,
  chartRendererOptions,
  chartSweepOptions,
  chartValuesOptions,
} from "../../shared/options";
import {
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  PEAK_WORD,
  PIE_NAME,
  PIE_TIERS,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
} from "./pieChartFixture";

/**
 * The Pie & Donut playground: one field list that produces the controls, the stage's
 * props and the source the Code view prints.
 *
 * Same discipline as the Bar and Line pages: every field carries the default the
 * **kit** documents (`docDefault`) beside the value the stage opens on (`default`),
 * so a stage that likes a donut still prints `innerRadius={0.6}` and a field sitting
 * on its documented default prints nothing. Anything with more than one prop behind
 * it — the value pills, the centre readout, the swept arc, the whole `animation`
 * object — is a `prop: null` lever printed by hand in `pieChartCode`.
 *
 * Two fields exist to teach something rather than to be useful. `hoverDim` has
 * nothing to dim in a chart that holds one series, and `loaderType` is read whether
 * or not anything is loading. Both print what the kit actually reads.
 */

// ── Local option lists ───────────────────────────────────────────────────────

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

const cutoutOptions: PlaygroundOption[] = [
  { label: "Solid pie", value: "0" },
  { label: "Donut", value: "0.6" },
  { label: "Wide ring", value: "0.75" },
];

const ringOptions: PlaygroundOption[] = [
  { label: "Full", value: "1" },
  { label: "Roomy", value: "0.8" },
  { label: "Small", value: "0.65" },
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
 * `ChartAnimationType`. A pie reads `radial` and `fade` by name; every other name
 * — including `sweep` and `grow` — travels the circle in data order, which is what
 * the labels below say rather than what the union's names suggest.
 */
const animTypeOptions: PlaygroundOption[] = [
  { label: "Grow (sweeps round)", value: "grow" },
  { label: "Sweep round", value: "sweep" },
  { label: "Grow from the hub", value: "radial" },
  { label: "Fade in", value: "fade" },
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

/** The peak word is either the caller's or absent: the code has no default. */
const peakOptions: PlaygroundOption[] = [
  { label: "No peak word", value: "" },
  { label: "On the largest slice", value: PEAK_WORD },
];

// ── Groups ───────────────────────────────────────────────────────────────────

export const PIE_CHART_GROUPS: PlaygroundGroup[] = [
  { id: "chart", title: "Chart", defaultOpen: true },
  { id: "series", title: "Series", defaultOpen: true },
  { id: "labels", title: "Labels" },
  { id: "layout", title: "Layout" },
  { id: "motion", title: "Motion" },
];

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints four.

const rootSet = "root";
const seriesSet = "series";
const tooltipSet = "tooltip";

export const PIE_CHART_FIELDS: PlaygroundField[] = [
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
    id: "tooltipMode",
    label: "Popup",
    kind: "choice",
    group: "chart",
    options: tooltipModeOptions,
    default: "shared",
    docDefault: "shared",
    prop: "mode",
    set: tooltipSet,
    when: (state) => tooltipShownOf(state),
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
    when: (state) => state.loading === true,
  },

  {
    id: "cutout",
    label: "Cutout",
    kind: "choice",
    group: "series",
    options: cutoutOptions,
    default: "0.6",
    docDefault: "0",
    valueType: "number",
    prop: "innerRadius",
    set: seriesSet,
  },
  {
    id: "ring",
    label: "Ring size",
    kind: "choice",
    group: "series",
    options: ringOptions,
    default: "1",
    docDefault: "1",
    valueType: "number",
    prop: "outerRadius",
    set: seriesSet,
  },
  {
    id: "gap",
    label: "Slice gap",
    kind: "choice",
    group: "series",
    options: choices(chartPieGapOptions),
    default: "0",
    docDefault: "0",
    valueType: "number",
    prop: "padAngle",
    set: seriesSet,
  },
  {
    id: "corner",
    label: "Corner",
    kind: "choice",
    group: "series",
    options: choices(chartPieCornerOptions),
    default: "0",
    docDefault: "0",
    valueType: "number",
    prop: "cornerRadius",
    set: seriesSet,
  },
  {
    id: "sweep",
    label: "Arc",
    kind: "choice",
    group: "series",
    options: choices(chartSweepOptions),
    default: "full",
    // Not `startAngle` and `sweepAngle` as numbers: the two props behind this field
    // are radians, and printing the decimal a full circle reaches would be a lie
    // about what anyone would type. `pieChartCode` prints them as expressions.
    prop: null,
  },
  {
    id: "percent",
    label: "Percent pills",
    kind: "toggle",
    group: "series",
    default: true,
    prop: "showPercentLabels",
    set: seriesSet,
  },
  {
    id: "minPercent",
    label: "Label from",
    kind: "choice",
    group: "series",
    options: choices(chartPieLabelOptions),
    default: "5",
    docDefault: "5",
    valueType: "number",
    prop: "minPercentLabel",
    set: seriesSet,
    when: (state) => percentOf(state),
  },
  {
    id: "night",
    label: "Rose mode",
    kind: "toggle",
    group: "series",
    default: false,
    prop: "nightingale",
    set: seriesSet,
  },
  {
    id: "nightTicks",
    label: "Radial ticks",
    kind: "toggle",
    group: "series",
    default: false,
    prop: "nightingaleTicks",
    set: seriesSet,
    when: (state) => nightOf(state),
  },
  {
    id: "peak",
    label: "Peak word",
    kind: "choice",
    group: "series",
    options: peakOptions,
    default: "",
    docDefault: "",
    prop: "peakLabel",
    set: seriesSet,
    when: (state) => nightOf(state),
  },

  {
    id: "outside",
    label: "Outside labels",
    kind: "toggle",
    group: "labels",
    default: false,
    prop: "showLabels",
    set: seriesSet,
  },
  {
    id: "center",
    label: "Centre readout",
    kind: "toggle",
    group: "labels",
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
    prop: null,
    when: (state) => animateOf(state),
  },
  {
    id: "duration",
    label: "Duration",
    kind: "number",
    group: "motion",
    default: 1000,
    min: 200,
    max: 4000,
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

const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return fallback;
};

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

export const rendererOf = (state: PlaygroundState): "svg" | "canvas" =>
  text(state, "renderer", "svg") === "canvas" ? "canvas" : "svg";
export const valuesOf = (state: PlaygroundState): string =>
  text(state, "values", "popup");
export const tooltipModeOf = (state: PlaygroundState): string =>
  text(state, "tooltipMode", "shared");
export const hoverDimOf = (state: PlaygroundState): number =>
  num(state, "hoverDim", 1);
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (
  state: PlaygroundState,
): "skeleton" | "spinner" | "progress" => {
  const value = text(state, "loaderType", "skeleton");
  return value === "spinner" || value === "progress" ? value : "skeleton";
};

export const cutoutOf = (state: PlaygroundState): number =>
  num(state, "cutout", 0.6);
export const ringOf = (state: PlaygroundState): number => num(state, "ring", 1);
export const gapOf = (state: PlaygroundState): number => num(state, "gap", 0);
export const cornerOf = (state: PlaygroundState): number => num(state, "corner", 0);
export const sweepOf = (state: PlaygroundState): string => text(state, "sweep", "full");
export const percentOf = (state: PlaygroundState): boolean => flag(state, "percent");
export const minPercentOf = (state: PlaygroundState): number =>
  num(state, "minPercent", 5);
export const nightOf = (state: PlaygroundState): boolean => flag(state, "night");
export const nightTicksOf = (state: PlaygroundState): boolean =>
  nightOf(state) && flag(state, "nightTicks");
export const peakOf = (state: PlaygroundState): string | null => {
  if (!nightOf(state)) return null;
  const word = text(state, "peak", "");
  return word === "" ? null : word;
};
export const outsideOf = (state: PlaygroundState): boolean =>
  flag(state, "outside") || nightOf(state);
export const centerOf = (state: PlaygroundState): boolean => flag(state, "center");

export const legendOf = (state: PlaygroundState): "top" | "bottom" =>
  text(state, "legend", "top") === "bottom" ? "bottom" : "top";
export const heightOf = (state: PlaygroundState): number =>
  num(state, "height", 380);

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

export const badgesShownOf = (state: PlaygroundState): boolean => {
  const values = valuesOf(state);
  return values === "y-axis" || values === "both";
};

/** The value pills draw a pie's slices in the `all` position and nowhere else. */
export const pillsShownOf = (state: PlaygroundState): boolean =>
  valuesOf(state) === "y-axis" || valuesOf(state) === "both";

/** Changing any of these remounts the stage, so the entrance replays. */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    cutoutOf(state),
    ringOf(state),
    gapOf(state),
    cornerOf(state),
    sweepOf(state),
    percentOf(state) ? 1 : 0,
    minPercentOf(state),
    nightOf(state) ? 1 : 0,
    nightTicksOf(state) ? 1 : 0,
    peakOf(state) ?? "",
    outsideOf(state) ? 1 : 0,
    centerOf(state) ? 1 : 0,
    animTypeOf(state),
    easingOf(state),
    durationOf(state),
    animateOf(state) ? 1 : 0,
  ].join("-");

// ── The config ───────────────────────────────────────────────────────────────

export const PIE_CHART_CONFIG: PlaygroundConfig = {
  groups: PIE_CHART_GROUPS,
  fields: PIE_CHART_FIELDS,
  data: [
    {
      id: "rows",
      constName: "tiers",
      // The element prints it by hand: a pie takes one array and nothing else, and
      // the reader should see the rows next to the ring they draw.
      prop: null,
      label: "The mix the ring is drawn from",
      note: "five storage tiers, written down rather than derived, so the shares are the ones a reader can check by eye",
      emit: "source",
      value: () => PIE_TIERS,
      source: () =>
        `[\n${PIE_TIERS.map(
          (tier) => `  { name: "${tier.name}", value: ${tier.value} },`,
        ).join("\n")}\n]`,
    },
  ],
};

export const PIE_FIELD_IDS: readonly string[] = PIE_CHART_FIELDS.map((field) => field.id);

/** Fields that steer the stage without ever becoming an attribute. */
export const PIE_LEVER_IDS: readonly string[] = PIE_CHART_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── The Code view ────────────────────────────────────────────────────────────

export const pieChartCode = ({ state, h }: PlaygroundCodeContext): string => {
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
  ];

  const seriesFields = PIE_CHART_FIELDS.filter(
    (field) => field.set === seriesSet && field.id !== "sweep",
  );

  const pieAttrs = [
    `data={${h.constName("rows")}}`,
    `name="${PIE_NAME}"`,
    ...h.props({ set: seriesSet, fields: seriesFields }),
  ];
  // The two arc props go one per line, like every other attribute, so the wide
  // element the emitter breaks does not carry a pair on a single line.
  if (sweepOf(state) === "270") {
    pieAttrs.push("startAngle={Math.PI / 4}", "sweepAngle={Math.PI * 1.5}");
  } else if (sweepOf(state) === "180") {
    pieAttrs.push("startAngle={(Math.PI * 3) / 2}", "sweepAngle={Math.PI}");
  }

  const title = h.element(
    "Chart.Title",
    [`title="${CHART_TITLE}"`, `subtitle="${subtitleOf(state)}"`],
    2,
  );
  const pie = h.element("Chart.Pie", pieAttrs, 2);

  const chrome = [
    h.element(
      "Chart.Legend",
      legendOf(state) === "bottom" ? [`position="bottom"`] : [],
      2,
    ),
    ...(tooltipShownOf(state)
      ? [h.element("Chart.Tooltip", h.props({ set: tooltipSet }), 2)]
      : []),
    ...(badgesShownOf(state) ? [h.element("Chart.AxisBadges", [], 2)] : []),
    ...(pillsShownOf(state)
      ? [h.element("Chart.DataLabels", [`position="all"`], 2)]
      : []),
    ...(centerOf(state) && cutoutOf(state) > 0
      ? [
          h.element(
            "Chart.PieCenter",
            [
              `title="${CENTER_TITLE}"`,
              `subtitle="${CENTER_SUBTITLE}"`,
            ],
            2,
          ),
        ]
      : []),
    h.element("Chart.Hover", [], 2),
  ];

  const chart = h.element(rootTag, rootAttrs, 1, [title, pie, ...chrome].join("\n"));
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  return h.snippet({
    imports: ["Chart"],
    decls: [h.decl("rows")],
    body: h.demo(stage),
  });
};
