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
  chartBarCornerOptions,
  chartBarModeOptions,
  chartGridFadeOptions,
  chartGridOptions,
  chartLegendPositionOptions,
  chartRendererOptions,
  chartSegmentGapOptions,
  chartValuesOptions,
} from "../../shared/options";
import {
  BAR_SERIES,
  CHART_TITLE,
  GOAL_LABEL,
  GOAL_VALUE,
  ROWS_ARE_WRITTEN_BY_HAND,
  SHARED_STACK_ID,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  barRowsFor,
  type BarSeriesSpec,
} from "./barChartFixture";

/**
 * The Bar playground: one field list that produces the controls, the stage's props
 * and the source the Code view prints.
 *
 * The same discipline as the Line page: every field carries the default the **kit**
 * documents (`docDefault`) beside the value the stage opens on (`default`), so a
 * playground that likes rounded bars still prints `cornerRadius={8}` and a field
 * sitting on its documented default prints nothing at all. Anything with more than
 * one prop behind it — the axis chrome, the whole `animation` object, the value
 * pills, the target line — is a `prop: null` lever printed in `barChartCode`.
 *
 * Two fields exist to be wrong on purpose. `segmentGap` is read by the stacking
 * modes only, and `splitStacks` shows what a second `stackId` really does to a
 * stacked layout: nothing about where the bars are drawn.
 */

// ── Local option lists ───────────────────────────────────────────────────────

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: String(option.label ?? option.value ?? ""),
  }));

const loaderTypeOptions = [
  { label: "Skeleton", value: "skeleton" },
  { label: "Spinner", value: "spinner" },
  { label: "Progress", value: "progress" },
];

const hoverDimOptions = [
  { label: "No dimming", value: "1" },
  { label: "Soft", value: "0.7" },
  { label: "Strong", value: "0.4" },
];

const axesOptions = [
  { label: "Full axes", value: "all" },
  { label: "Labels only", value: "labels" },
  { label: "No axes", value: "none" },
];

/** `TooltipMode`, in the order the union declares them. */
const tooltipModeOptions = [
  { label: "Shared", value: "shared" },
  { label: "Follow", value: "follow" },
  { label: "Crosshair", value: "crosshair" },
];

const dataLabelsOptions = [
  { label: "Off", value: "none" },
  { label: "Endpoints", value: "last" },
  { label: "Every value", value: "all" },
];

/**
 * `ChartAnimationType`. Only `fade` and `sweep` are read by a bar series: the
 * other two names both end up growing the geometry out of the baseline, which is
 * what the labels say rather than what the union's names suggest.
 */
const animTypeOptions = [
  { label: "Grow", value: "grow" },
  { label: "Fade", value: "fade" },
  { label: "Sweep", value: "sweep" },
  { label: "Radial (grows like Grow)", value: "radial" },
];

/** The kit's own `EASING_PRESETS`, in the order `animation.ts` lists them. */
const easingOptions = [
  "easeOutQuart",
  "easeOutCubic",
  "easeInOutCubic",
  "easeInQuart",
  "easeOutBounce",
  "easeOutElastic",
  "linear",
].map((name) => ({ label: name, value: name }));

// ── Groups ───────────────────────────────────────────────────────────────────

export const BAR_CHART_GROUPS: PlaygroundGroup[] = [
  { id: "chart", title: "Chart", defaultOpen: true },
  { id: "series", title: "Series", defaultOpen: true },
  { id: "axes", title: "Axes" },
  { id: "layout", title: "Layout" },
  { id: "motion", title: "Motion" },
];

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints five.

export const BAR_CHART_FIELDS: PlaygroundField[] = [
  {
    id: "renderer",
    label: "Renderer",
    group: "chart",
    kind: "choice",
    options: choices(chartRendererOptions),
    default: "svg",
    prop: null,
  },
  {
    id: "mode",
    label: "Layout",
    group: "chart",
    kind: "choice",
    options: choices(chartBarModeOptions),
    default: "group",
    docDefault: "group",
    prop: "mode",
    set: "series",
  },
  {
    id: "splitStacks",
    label: "Cloud in its own stack",
    group: "chart",
    kind: "toggle",
    default: false,
    prop: null,
    when: (state) => state.mode !== "group",
  },
  {
    id: "values",
    label: "Show values",
    group: "chart",
    kind: "choice",
    options: choices(chartValuesOptions),
    default: "popup",
    prop: null,
  },
  {
    id: "tooltipMode",
    label: "Popup",
    group: "chart",
    kind: "choice",
    options: tooltipModeOptions,
    default: "shared",
    docDefault: "shared",
    prop: "mode",
    set: "tooltip",
    when: (state) => state.values !== "y-axis",
  },
  {
    id: "hoverDim",
    label: "Dim the rest",
    group: "chart",
    kind: "choice",
    options: hoverDimOptions,
    valueType: "number",
    default: "1",
    docDefault: "1",
    prop: "hoverDim",
    set: "root",
  },
  {
    id: "loading",
    label: "Loading",
    group: "chart",
    kind: "toggle",
    default: false,
    prop: "loading",
    set: "root",
  },
  {
    id: "loaderType",
    label: "Loader kind",
    group: "chart",
    kind: "choice",
    options: loaderTypeOptions,
    default: "skeleton",
    docDefault: "skeleton",
    prop: "loaderType",
    set: "root",
    when: (state) => state.loading === true,
  },
  {
    id: "corner",
    label: "Bar corners",
    group: "series",
    kind: "choice",
    options: choices(chartBarCornerOptions),
    valueType: "number",
    default: "8",
    docDefault: "0",
    prop: "cornerRadius",
    set: "series",
  },
  {
    id: "segmentGap",
    label: "Segment gap",
    group: "series",
    kind: "choice",
    options: choices(chartSegmentGapOptions),
    valueType: "number",
    default: "3",
    docDefault: "0",
    prop: "segmentGap",
    set: "series",
    when: (state) => state.mode !== "group",
  },
  {
    id: "labels",
    label: "Value pills",
    group: "series",
    kind: "choice",
    options: dataLabelsOptions,
    default: "none",
    docDefault: "none",
    prop: null,
  },
  {
    id: "red",
    label: "Q3 services in the red",
    group: "series",
    kind: "toggle",
    default: false,
    prop: null,
  },
  {
    id: "goal",
    label: "Target line",
    group: "series",
    kind: "toggle",
    default: false,
    prop: null,
  },
  {
    id: "axes",
    label: "Axis chrome",
    group: "axes",
    kind: "choice",
    options: axesOptions,
    default: "all",
    prop: null,
  },
  {
    id: "grid",
    label: "Gridlines",
    group: "axes",
    kind: "choice",
    options: choices(chartGridOptions),
    default: "solid",
    docDefault: "solid",
    prop: null,
  },
  {
    id: "gridFade",
    label: "Grid opacity",
    group: "axes",
    kind: "choice",
    options: choices(chartGridFadeOptions),
    valueType: "number",
    default: "1",
    docDefault: "1",
    prop: "gridOpacity",
    set: "axis",
  },
  {
    id: "height",
    label: "Height",
    group: "layout",
    kind: "number",
    default: 380,
    docDefault: 400,
    min: 240,
    max: 640,
    step: 20,
    prop: "height",
    set: "root",
  },
  {
    id: "legend",
    label: "Legend",
    group: "layout",
    kind: "choice",
    options: choices(chartLegendPositionOptions),
    default: "top",
    docDefault: "top",
    prop: null,
  },
  {
    id: "animate",
    label: "Animate",
    group: "motion",
    kind: "toggle",
    default: true,
    prop: null,
  },
  {
    id: "animType",
    label: "Entrance",
    group: "motion",
    kind: "choice",
    options: animTypeOptions,
    default: "grow",
    docDefault: "grow",
    prop: null,
    when: (state) => state.animate === true,
  },
  {
    id: "easing",
    label: "Easing",
    group: "motion",
    kind: "choice",
    options: easingOptions,
    default: "easeOutQuart",
    docDefault: "easeOutQuart",
    prop: null,
    when: (state) => state.animate === true,
  },
  {
    id: "duration",
    label: "Duration",
    group: "motion",
    kind: "number",
    default: 1000,
    docDefault: 1000,
    min: 0,
    max: 3000,
    step: 100,
    prop: null,
    when: (state) => state.animate === true,
  },
];

// ── The printed rows ─────────────────────────────────────────────────────────
// The state's own rows, printed as the literal the stage is drawn from, so the
// snippet cannot disagree with the pixels: flipping the red control moves both.

const rowsSource = (red: boolean): string => {
  const lines = barRowsFor(red)
    .map(
      (row) =>
        `  { category: "${row.category}", cloud: ${row.cloud}, licensing: ${row.licensing}, services: ${row.services} },`,
    )
    .join("\n");
  // The emitter writes `const quarters = ` in front of this, so the source is the
  // literal and nothing else: a declaration here would print the name twice.
  return `[\n${lines}\n]`;
};

// ── Readers ──────────────────────────────────────────────────────────────────
// The stage reads these, and so does the Code view: one source for both.

const str = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : fallback;
};
const num = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};
const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

export const rendererOf = (state: PlaygroundState): "svg" | "canvas" =>
  str(state, "renderer", "svg") === "canvas" ? "canvas" : "svg";
export const modeOf = (state: PlaygroundState): "group" | "stack" | "percent" => {
  const value = str(state, "mode", "group");
  return value === "stack" || value === "percent" ? value : "group";
};
export const stackedOf = (state: PlaygroundState): boolean => modeOf(state) !== "group";
export const splitStacksOf = (state: PlaygroundState): boolean =>
  flag(state, "splitStacks") && stackedOf(state);
export const valuesOf = (state: PlaygroundState): string => str(state, "values", "popup");
export const tooltipModeOf = (state: PlaygroundState): string =>
  str(state, "tooltipMode", "shared");
export const hoverDimOf = (state: PlaygroundState): number =>
  Number(str(state, "hoverDim", "1"));
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): "skeleton" | "spinner" | "progress" => {
  const value = str(state, "loaderType", "skeleton");
  return value === "spinner" || value === "progress" ? value : "skeleton";
};
export const cornerOf = (state: PlaygroundState): number =>
  Number(str(state, "corner", "8"));
export const segmentGapOf = (state: PlaygroundState): number =>
  Number(str(state, "segmentGap", "3"));
export const labelsOf = (state: PlaygroundState): "none" | "last" | "all" => {
  const value = str(state, "labels", "none");
  return value === "last" || value === "all" ? value : "none";
};
export const redOf = (state: PlaygroundState): boolean => flag(state, "red");
export const goalOf = (state: PlaygroundState): boolean => flag(state, "goal");
export const axesOf = (state: PlaygroundState): string => str(state, "axes", "all");
export const gridOf = (state: PlaygroundState): string => str(state, "grid", "solid");
export const gridFadeOf = (state: PlaygroundState): number =>
  Number(str(state, "gridFade", "1"));
export const heightOf = (state: PlaygroundState): number => num(state, "height", 380);
export const legendOf = (state: PlaygroundState): "top" | "bottom" =>
  str(state, "legend", "top") === "bottom" ? "bottom" : "top";
export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string => str(state, "animType", "grow");
export const easingOf = (state: PlaygroundState): string =>
  str(state, "easing", "easeOutQuart");
export const durationOf = (state: PlaygroundState): number => num(state, "duration", 1000);

/** What the title says, which is also what the plot element is named by. */
export const subtitleOf = (state: PlaygroundState): string =>
  rendererOf(state) === "canvas" ? SUBTITLE_CANVAS : SUBTITLE_SVG;

/**
 * The `stackId` the stage passes this series, or nothing when the layout is grouped
 * and the prop would be doing nothing but scoping the band division.
 */
export const stackIdOf = (
  state: PlaygroundState,
  spec: BarSeriesSpec,
): string | undefined => {
  if (!stackedOf(state)) return undefined;
  if (splitStacksOf(state) && spec.alone) return spec.stackId;
  return SHARED_STACK_ID;
};

/**
 * The `animation` value exactly as it prints: nothing at all when every motion
 * field sits on the kit's default, so the stage and the snippet leave the object
 * out for the same reason the kit does.
 */
export const animationOf = (state: PlaygroundState): ChartAnimation | false | undefined => {
  if (!animateOf(state)) return false;
  const entries: Record<string, string | number> = {};
  if (animTypeOf(state) !== "grow") entries.type = animTypeOf(state);
  if (easingOf(state) !== "easeOutQuart") entries.easing = easingOf(state);
  if (durationOf(state) !== 1000) entries.duration = durationOf(state);
  return Object.keys(entries).length > 0 ? (entries as ChartAnimation) : undefined;
};

/** Which value chrome the values control asks for. */
export const tooltipShownOf = (state: PlaygroundState): boolean =>
  valuesOf(state) === "popup" || valuesOf(state) === "both";
export const badgesShownOf = (state: PlaygroundState): boolean =>
  valuesOf(state) === "y-axis" || valuesOf(state) === "both";
export const pillsShownOf = (state: PlaygroundState): boolean => labelsOf(state) !== "none";

/** The axis attributes the grid and chrome levers write on both axes. */
export const axisAttrsOf = (state: PlaygroundState): string[] => {
  const attrs: string[] = [];
  if (gridOf(state) === "off") attrs.push("grid={false}");
  if (gridOf(state) === "dashed") attrs.push('gridDash="dashed"');
  const fade = gridFadeOf(state);
  if (fade !== 1) attrs.push(`gridOpacity={${fade}}`);
  if (axesOf(state) === "labels") attrs.push("axisLine={false}");
  return attrs;
};

/** The replay key: the entrance only runs on a mount, so these changes remount. */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    modeOf(state),
    String(heightOf(state)),
    String(animateOf(state)),
    animateOf(state) ? animTypeOf(state) : "-",
    animateOf(state) ? easingOf(state) : "-",
    animateOf(state) ? String(durationOf(state)) : "-",
  ].join("|");

// ── The config ───────────────────────────────────────────────────────────────

export const BAR_CHART_CONFIG: PlaygroundConfig = {
  groups: BAR_CHART_GROUPS,
  fields: BAR_CHART_FIELDS,
  data: [
    {
      id: "rows",
      constName: "quarters",
      prop: null,
      label: CHART_TITLE,
      note: ROWS_ARE_WRITTEN_BY_HAND,
      value: (state) => barRowsFor(redOf(state)),
      emit: "source",
      source: (state) => rowsSource(redOf(state)),
    },
  ],
};

/** The field ids that belong to each element, for the tests. */
export const BAR_FIELD_IDS = BAR_CHART_FIELDS.map((field) => field.id);
export const BAR_LEVER_IDS = BAR_CHART_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── Emission ─────────────────────────────────────────────────────────────────

export const barChartCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";

  const rootAttrs = [
    ...h.props({ set: "root" }),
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

  const title = h.element(
    "Chart.Title",
    [`title="${CHART_TITLE}"`, `subtitle="${subtitleOf(state)}"`],
    2,
  );

  const bars = BAR_SERIES.map((spec) =>
    h.element(
      "Chart.Bar",
      [
        "data={quarters}",
        `name="${spec.name}"`,
        `color="${spec.color}"`,
        `valueYField="${spec.valueYField}"`,
        ...h.props({ set: "series" }),
        ...(() => {
          const stackId = stackIdOf(state, spec);
          return stackId === undefined ? [] : [`stackId="${stackId}"`];
        })(),
      ],
      2,
    ),
  );

  const axisAttrs = axisAttrsOf(state);
  const axes = [
    h.element("Chart.XAxis", axisAttrs, 2),
    h.element("Chart.YAxis", axisAttrs, 2),
  ];

  const chrome = [
    h.element(
      "Chart.Legend",
      legendOf(state) === "top" ? [] : [`position="${legendOf(state)}"`],
      2,
    ),
    ...(tooltipShownOf(state) ? [h.element("Chart.Tooltip", h.props({ set: "tooltip" }), 2)] : []),
    ...(badgesShownOf(state) ? [h.element("Chart.AxisBadges", [], 2)] : []),
    ...(pillsShownOf(state)
      ? [h.element("Chart.DataLabels", [`position="${labelsOf(state)}"`], 2)]
      : []),
    ...(goalOf(state)
      ? [
          h.element(
            "Chart.ReferenceLine",
            [`y={${GOAL_VALUE}}`, `label="${GOAL_LABEL}"`],
            2,
          ),
        ]
      : []),
    h.element("Chart.Hover", [], 2),
  ];

  const chart = h.element(
    rootTag,
    rootAttrs,
    1,
    [title, ...bars, ...axes, ...chrome].join("\n"),
  );
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  return h.snippet({
    imports: ["Chart"],
    decls: [h.decl("rows")],
    body: h.demo(stage),
  });
};
