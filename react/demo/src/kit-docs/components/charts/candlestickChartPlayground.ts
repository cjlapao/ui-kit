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
  chartCandleVariantOptions,
  chartGridFadeOptions,
  chartGridOptions,
  chartLegendPositionOptions,
  chartRendererOptions,
  chartValuesOptions,
} from "../../shared/options";
import {
  AXIS_LABEL,
  CANDLE_NAME,
  CHART_TITLE,
  COMPACT_SESSIONS,
  SESSIONS,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
} from "./candlestickFixture";

/**
 * The Candlestick playground: one field list that produces the controls, the stage's
 * props and the source the Code view prints.
 *
 * Same discipline as the Bar, Line and Pie pages: every field carries the default the
 * **kit** documents (`docDefault`) beside the value the stage opens on (`default`), so
 * a field sitting on its documented default prints nothing and a stage that likes a
 * one-pixel body still prints `bodyWidth={0}`. Everything with more than one prop
 * behind it — the two direction colours, the four OHLC accessors, the axis chrome,
 * the whole `animation` object — is a `prop: null` lever printed by hand in
 * `candlestickCode`.
 *
 * Three fields exist to teach something rather than to be useful. `hoverDim` has
 * nothing to dim in a chart that holds one series. `ticks` is printed on both axes
 * although a categorical x axis ignores it. `loaderType` is consulted only once the
 * loading flag is set, which is why it sits beside that flag rather than hidden under
 * it. All three print what the kit actually reads.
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
 * The body width. Empty means the kit's own rule, which is sixty per cent of the
 * step and then a cap of fourteen pixels — so `Wide` is the one setting that can
 * outwit the cap, and `Hairline` is the width no doc comment mentions is possible.
 */
const bodyOptions: PlaygroundOption[] = [
  { label: "The kit's own", value: "" },
  { label: "Hairline", value: "0" },
  { label: "Narrow", value: "6" },
  { label: "Wide", value: "22" },
];

/**
 * The two direction colours. The kit's own pair is `emerald` and `red` as hue names,
 * which the theme resolves to Tailwind's 500 levels — the file's own `#34d399` and
 * `#f87171` initialisers are overwritten before anything is drawn.
 */
const colorOptions: PlaygroundOption[] = [
  { label: "Up emerald, down red", value: "kit" },
  { label: "Up red, down emerald", value: "inverted" },
  { label: "Up sky, down amber", value: "skyAmber" },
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
 * `ChartAnimationType`. A candle series reads `fade` and `sweep` by name; every other
 * name — `grow`, and `radial` too — raises the geometry out of the bottom of the
 * plot, which is what the labels below say rather than what the union's names
 * suggest.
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

export const CANDLESTICK_CHART_GROUPS: PlaygroundGroup[] = [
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

export const CANDLESTICK_CHART_FIELDS: PlaygroundField[] = [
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
    id: "variant",
    label: "Variant",
    kind: "choice",
    group: "series",
    options: choices(chartCandleVariantOptions),
    default: "candle",
    docDefault: "candle",
    prop: "variant",
    set: seriesSet,
  },
  {
    id: "body",
    label: "Body width",
    kind: "choice",
    group: "series",
    options: bodyOptions,
    default: "",
    // Not the "60% of the step" the doc comment stops at: the rule the code runs has
    // a cap in it, and the cap is what a reader meets on a wide box. Empty prints
    // nothing at all, which is the honest rendering of "ask the kit".
    docDefault: "",
    valueType: "number",
    prop: "bodyWidth",
    set: seriesSet,
  },
  {
    id: "colors",
    label: "Direction colours",
    kind: "choice",
    group: "series",
    options: colorOptions,
    default: "kit",
    // `color` is one object holding two hues, so it is printed by hand rather than
    // as an attribute this control could name.
    prop: null,
  },
  {
    id: "highlight",
    label: "Highlight the session",
    kind: "toggle",
    group: "series",
    default: true,
    docDefault: true,
    prop: "highlightSelected",
    set: seriesSet,
  },
  {
    id: "accessors",
    label: "Short field names",
    kind: "toggle",
    group: "series",
    default: false,
    // Not an attribute of its own: it swaps the rows for the same sessions under
    // single-letter keys, which is what puts four accessor props on the element.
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

export const variantOf = (state: PlaygroundState): "candle" | "hollow" | "ohlc" => {
  const variant = text(state, "variant", "candle");
  return variant === "hollow" || variant === "ohlc" ? variant : "candle";
};

/** The explicit body width, or null when the caller asks for the kit's own rule. */
export const bodyOf = (state: PlaygroundState): number | null => {
  const raw = text(state, "body", "");
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

export const colorsOf = (state: PlaygroundState): string =>
  text(state, "colors", "kit");

/** The pair the colour lever asks for, or null for the pair the kit already has. */
export const colorPairOf = (
  state: PlaygroundState,
): { up: string; down: string } | null => {
  const which = colorsOf(state);
  if (which === "inverted") return { up: "red", down: "emerald" };
  if (which === "skyAmber") return { up: "sky", down: "amber" };
  return null;
};

export const highlightOf = (state: PlaygroundState): boolean =>
  flag(state, "highlight");
export const compactOf = (state: PlaygroundState): boolean => flag(state, "accessors");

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

export const badgesShownOf = (state: PlaygroundState): boolean => {
  const values = valuesOf(state);
  return values === "y-axis" || values === "both";
};

/** The rows the stage draws and the Code view prints: same sessions, two shapes. */
export const rowsOf = (state: PlaygroundState): readonly unknown[] =>
  compactOf(state) ? COMPACT_SESSIONS : SESSIONS;

/**
 * The axis attributes both axes are handed. The two levers of this group are here
 * rather than in the field list because each stands for a prop of its own — and the
 * x axis reads none of them once the sessions are labelled by day, which is the
 * point the page makes about the gridlines.
 */
export const axisAttrsOf = (state: PlaygroundState): string[] => {
  const attrs: string[] = [];
  if (gridOf(state) === "off") attrs.push("grid={false}");
  if (gridOf(state) === "dashed") attrs.push('gridDash="dashed"');
  if (axesOf(state) === "labels") attrs.push("axisLine={false}");
  return attrs;
};

/** The four OHLC accessors, printed only when the rows carry single-letter keys. */
export const accessorAttrs = (state: PlaygroundState): string[] =>
  compactOf(state)
    ? [
        'openField="o"',
        'highField="h"',
        'lowField="l"',
        'closeField="c"',
      ]
    : [];

/** Changing any of these remounts the stage, so the entrance replays. */
export const replayKeyOf = (state: PlaygroundState): string =>
  [
    rendererOf(state),
    variantOf(state),
    bodyOf(state) ?? "auto",
    colorsOf(state),
    highlightOf(state) ? 1 : 0,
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

export const CANDLESTICK_CHART_CONFIG: PlaygroundConfig = {
  groups: CANDLESTICK_CHART_GROUPS,
  fields: CANDLESTICK_CHART_FIELDS,
  data: [
    {
      id: "rows",
      constName: "sessions",
      // The element prints it by hand: a candlestick takes one array and the
      // reader should see the four prices of every session next to the candles.
      prop: null,
      when: (state) => !compactOf(state),
      label: "The sessions the chart is drawn from",
      note: "twelve trading days, written down rather than generated, so every candle can be checked against its row",
      emit: "source",
      value: () => SESSIONS,
      source: () =>
        `[\n${SESSIONS.map(
          (row) =>
            `  { category: "${row.category}", open: ${row.open}, high: ${row.high}, low: ${row.low}, close: ${row.close} },`,
        ).join("\n")}\n]`,
    },
    {
      id: "short",
      constName: "shortSessions",
      prop: null,
      when: (state) => compactOf(state),
      label: "The same sessions under single-letter keys",
      note: "one market, five shorter names — the only reason the four OHLC accessors ever appear in an example",
      emit: "source",
      value: () => COMPACT_SESSIONS,
      source: () =>
        `[\n${COMPACT_SESSIONS.map(
          (row) =>
            `  { category: "${row.category}", o: ${row.o}, h: ${row.h}, l: ${row.l}, c: ${row.c} },`,
        ).join("\n")}\n]`,
    },
  ],
};

export const CANDLESTICK_CHART_FIELD_IDS: readonly string[] = CANDLESTICK_CHART_FIELDS.map(
  (field) => field.id,
);

/** Fields that steer the stage without ever becoming an attribute. */
export const CANDLESTICK_CHART_LEVER_IDS: readonly string[] = CANDLESTICK_CHART_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── The Code view ────────────────────────────────────────────────────────────

export const candlestickCode = ({ state, h }: PlaygroundCodeContext): string => {
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const compact = compactOf(state);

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

  const pair = colorPairOf(state);
  const candleAttrs = [
    `data={${h.constName(compact ? "short" : "rows")}}`,
    `name="${CANDLE_NAME}"`,
    ...h.props({ set: seriesSet }),
    ...(pair
      ? [
          `color={${h.object([
            `up: "${pair.up}"`,
            `down: "${pair.down}"`,
          ])}}`,
        ]
      : []),
    ...accessorAttrs(state),
  ];

  const title = h.element(
    "Chart.Title",
    [`title="${CHART_TITLE}"`, `subtitle="${subtitleOf(state)}"`],
    2,
  );
  const candlestick = h.element("Chart.Candlestick", candleAttrs, 2);

  const axisAttrs = [...h.props({ set: axisSet }), ...axisAttrsOf(state)];
  const axes = [
    h.element("Chart.XAxis", axisAttrs, 2),
    h.element(
      "Chart.YAxis",
      axisLabelOf(state) ? [...axisAttrs, `label="${AXIS_LABEL}"`] : axisAttrs,
      2,
    ),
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
    ...(badgesShownOf(state) ? [h.element("Chart.AxisBadges", [], 2)] : []),
    h.element("Chart.Hover", [], 2),
  ];

  const chart = h.element(rootTag, rootAttrs, 1, [
    title,
    candlestick,
    ...axes,
    ...chrome,
  ].join("\n"));
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  return h.snippet({
    imports: ["Chart"],
    decls: [h.decl(compact ? "short" : "rows")],
    body: h.demo(stage),
  });
};
