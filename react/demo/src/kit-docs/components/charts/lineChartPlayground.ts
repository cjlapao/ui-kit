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
  chartGridFadeOptions,
  chartGridOptions,
  chartLegendPositionOptions,
  chartRendererOptions,
  chartValuesOptions,
} from "../../shared/options";
import {
  CHART_TITLE,
  LINE_DEFS,
  LINE_N,
  LINE_SERIES,
  LINE_START,
  LINE_WEEK,
  LINE_WALKS,
  LINE_WINDOW,
  lineChartMetrics,
} from "./lineChartFixture";

/**
 * The Line playground: one field list that produces the controls, the stage's
 * props and the source the Code view prints.
 *
 * Two conventions keep the three honest with each other. Every field carries the
 * default the **kit** documents (`docDefault`) as well as the value the stage
 * opens on (`default`), so a playground that likes a smooth curve still prints
 * `curve="smooth"` — the reader is never shown a line the component would not
 * have drawn by itself. And anything with more than one prop behind it — the area
 * fill, the axis chrome, the whole `animation` object — is a `prop: null` lever
 * whose printing lives in `lineChartCode`, next to the stage that renders it.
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

const areaFillOptions = [
  { label: "None", value: "off" },
  { label: "Flat", value: "flat" },
  { label: "Gradient", value: "gradient" },
];

const animTypeOptions = [
  { label: "Grow", value: "grow" },
  { label: "Fade", value: "fade" },
  { label: "Radial", value: "radial" },
  { label: "Sweep", value: "sweep" },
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

export const LINE_CHART_GROUPS: PlaygroundGroup[] = [
  { id: "chart", title: "Chart", defaultOpen: true },
  { id: "series", title: "Series", defaultOpen: true },
  { id: "axes", title: "Axes" },
  { id: "layout", title: "Layout" },
  { id: "motion", title: "Motion" },
];

// ── Fields ───────────────────────────────────────────────────────────────────
// `set` says which element a field's attribute lands on, so one list prints four.

export const LINE_CHART_FIELDS: PlaygroundField[] = [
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
    id: "curve",
    label: "Curve",
    group: "series",
    kind: "choice",
    options: choices(chartCurveOptions),
    default: "smooth",
    docDefault: "linear",
    prop: "curve",
    set: "series",
  },
  {
    id: "areaFill",
    label: "Area fill",
    group: "series",
    kind: "choice",
    options: areaFillOptions,
    default: "flat",
    prop: null,
  },
  {
    id: "markers",
    label: "Markers",
    group: "series",
    kind: "toggle",
    default: false,
    prop: "showMarkers",
    set: "series",
  },
  {
    id: "values",
    label: "Show values",
    group: "series",
    kind: "choice",
    options: choices(chartValuesOptions),
    default: "popup",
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
    id: "axes",
    label: "Axis chrome",
    group: "axes",
    kind: "choice",
    options: axesOptions,
    default: "all",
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
  {
    id: "streaming",
    label: "Stream a week every 5 s",
    group: "motion",
    kind: "toggle",
    default: false,
    prop: null,
  },
];

// ── The printed data ─────────────────────────────────────────────────────────
// Both blocks are assembled from the fixture's own arrays, so the snippet cannot
// disagree with the pixels: the anchors and the walk parameters below are the
// values `lineChartMetrics` was built from, printed rather than re-typed.

const anchorList = (anchors: readonly (readonly [number, number])[]): string =>
  `[${anchors.map(([i, v]) => `[${i}, ${v}]`).join(", ")}]`;

const metricsSource = `(() => {
  const WEEK = ${LINE_WEEK};
  const START = ${LINE_START};
  const N = ${LINE_N};
  const series = (anchors: [number, number][], wobble: number, wobbleFreq: number) => {
    const out: number[] = [];
    for (let i = 0; i < N; i++) {
      let v: number;
      if (i <= anchors[0][0]) v = anchors[0][1];
      else if (i >= anchors[anchors.length - 1][0]) v = anchors[anchors.length - 1][1];
      else {
        let k = 0;
        while (anchors[k + 1][0] < i) k++;
        const [i0, v0] = anchors[k];
        const [i1, v1] = anchors[k + 1];
        v = v0 + ((v1 - v0) * (i - i0)) / (i1 - i0);
      }
      // The wobble fades out at both ends, so the last value is the anchor itself.
      const fade = Math.min(1, Math.min(i, N - 1 - i) / 3);
      out.push(v + wobble * fade * Math.sin(i * wobbleFreq));
    }
    out[N - 1] = anchors[anchors.length - 1][1];
    return out;
  };
  const raw = {
${LINE_DEFS.map(
  (def) =>
    `    ${def.field}: series(${anchorList(def.anchors)}, ${def.wobble}, ${def.wobbleFreq}),`,
).join("\n")}
  };
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return Array.from({ length: N }, (_, i) => ({
    date: new Date(START + i * WEEK),
${LINE_DEFS.map((def) => `    ${def.field}: r1(raw.${def.field}[i]),`).join("\n")}
  }));
})()`;

const WEEK_TYPE =
  "type Week = { date: Date; arr: number; activation: number; retention: number; risk: number };";

const streamSource = `// The stream is a pure function of the array it extends, so this file draws the
// same week the playground is about to draw — nothing is rolled, nothing is
// guessed, and the same points in give the same points out.
const jitter = (seed: number) => {
  const x = Math.sin(seed + 1) * 43758.5453;
  return x - Math.floor(x);
};
const walk = (last: number, mid: number, vol: number, min: number, max: number, seed: number) => {
  const next = last + (mid - last) * 0.08 + (jitter(seed) - 0.5) * vol * 2;
  return Math.round(Math.min(max, Math.max(min, next)) * 10) / 10;
};
const WINDOW = ${LINE_WINDOW};

function appendWeek(points: Week[]): Week[] {
  const last = points[points.length - 1];
  const prev = points[points.length - 2] ?? last;
  const step = last.date.getTime() - prev.date.getTime() || ${LINE_WEEK};
  const seed = points.length;
  const next: Week = {
    date: new Date(last.date.getTime() + step),
${LINE_WALKS.map(
  (w) =>
    `    ${w.field}: walk(last.${w.field}, ${w.mid}, ${w.vol}, ${w.min}, ${w.max}, seed + ${w.offset}),`,
).join("\n")}
  };
  return points.length >= WINDOW ? [...points.slice(1), next] : [...points, next];
}`;

const streamEffect = `useEffect(() => {
  if (!streaming) return;
  const id = setInterval(() => setMetrics(appendWeek), 5000);
  return () => clearInterval(id);
}, [streaming]);`;

// ── Readers ──────────────────────────────────────────────────────────────────
// The stage and the printer call these; neither decides anything on its own.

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
export const curveOf = (state: PlaygroundState): string => str(state, "curve", "smooth");
export const areaFillOf = (state: PlaygroundState): "off" | "flat" | "gradient" => {
  const value = str(state, "areaFill", "flat");
  return value === "off" || value === "gradient" ? value : "flat";
};
export const markersOf = (state: PlaygroundState): boolean => flag(state, "markers");
export const valuesOf = (state: PlaygroundState): string => str(state, "values", "popup");
export const gridOf = (state: PlaygroundState): string => str(state, "grid", "solid");
export const axesOf = (state: PlaygroundState): string => str(state, "axes", "all");
export const heightOf = (state: PlaygroundState): number => num(state, "height", 380);
export const legendOf = (state: PlaygroundState): "top" | "bottom" =>
  str(state, "legend", "top") === "bottom" ? "bottom" : "top";
export const animateOf = (state: PlaygroundState): boolean => flag(state, "animate");
export const animTypeOf = (state: PlaygroundState): string => str(state, "animType", "grow");
export const easingOf = (state: PlaygroundState): string =>
  str(state, "easing", "easeOutQuart");
export const durationOf = (state: PlaygroundState): number => num(state, "duration", 1000);
export const streamingOf = (state: PlaygroundState): boolean => flag(state, "streaming");
export const loadingOf = (state: PlaygroundState): boolean => flag(state, "loading");
export const loaderTypeOf = (state: PlaygroundState): "skeleton" | "spinner" | "progress" => {
  const value = str(state, "loaderType", "skeleton");
  return value === "spinner" || value === "progress" ? value : "skeleton";
};
export const hoverDimOf = (state: PlaygroundState): number =>
  num(state, "hoverDim", Number(str(state, "hoverDim", "1")));
export const gridFadeOf = (state: PlaygroundState): number =>
  Number(str(state, "gridFade", "1"));

/** The height the plot element gets: the number, or the kit's own default. */
export const heightAttrOf = (state: PlaygroundState): number => heightOf(state);

/**
 * The `animation` value, exactly as it prints: nothing at all when every motion
 * field sits on the kit's default, so the stage and the snippet leave the object
 * out for the same reason.
 */
export const animationOf = (state: PlaygroundState): ChartAnimation | false | undefined => {
  if (!animateOf(state)) return false;
  const entries: Record<string, string | number> = {};
  if (animTypeOf(state) !== "grow") entries.type = animTypeOf(state);
  if (easingOf(state) !== "easeOutQuart") entries.easing = easingOf(state);
  if (durationOf(state) !== 1000) entries.duration = durationOf(state);
  return Object.keys(entries).length > 0 ? (entries as ChartAnimation) : undefined;
};

/** What the title says, which is also what the plot is named by. */
export const subtitleOf = (state: PlaygroundState): string =>
  rendererOf(state) === "canvas" ? "Canvas renderer" : "SVG renderer";

/** Fill opacity the area control asks for, or nothing when it is off. */
export const fillOpacityOf = (state: PlaygroundState): number | undefined =>
  areaFillOf(state) === "off" ? undefined : 0.35;
export const fillStyleOf = (state: PlaygroundState): "gradient" | undefined =>
  areaFillOf(state) === "gradient" ? "gradient" : undefined;

/** Which chrome the values control asks for. */
export const tooltipShownOf = (state: PlaygroundState): boolean =>
  valuesOf(state) === "popup" || valuesOf(state) === "both";
export const badgesShownOf = (state: PlaygroundState): boolean =>
  valuesOf(state) === "y-axis" || valuesOf(state) === "both";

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
    String(heightOf(state)),
    String(animateOf(state)),
    animateOf(state) ? animTypeOf(state) : "-",
    animateOf(state) ? easingOf(state) : "-",
    animateOf(state) ? String(durationOf(state)) : "-",
  ].join("|");

// ── The config ───────────────────────────────────────────────────────────────

export const LINE_CHART_CONFIG: PlaygroundConfig = {
  groups: LINE_CHART_GROUPS,
  fields: LINE_CHART_FIELDS,
  data: [
    {
      id: "metrics",
      constName: "lineMetrics",
      prop: null,
      label: CHART_TITLE,
      note: "70 weekly points from anchor interpolation plus a wobble that fades at both ends — deterministic, so the picture is reproducible",
      value: () => lineChartMetrics,
      emit: "source",
      source: () => metricsSource,
    },
  ],
};

/** The field ids that belong to each element, for the tests. */
export const LINE_FIELD_IDS = LINE_CHART_FIELDS.map((field) => field.id);
export const LINE_LEVER_IDS = LINE_CHART_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── Emission ─────────────────────────────────────────────────────────────────

export const lineChartCode = ({ state, h }: PlaygroundCodeContext): string => {
  const streaming = streamingOf(state);
  const rootTag = rendererOf(state) === "canvas" ? "Chart.Canvas" : "Chart.Svg";
  const dataRef = streaming ? "metrics" : "lineMetrics";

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

  const lines = LINE_SERIES.map((spec) =>
    h.element(
      "Chart.Line",
      [
        `data={${dataRef}}`,
        `name="${spec.name}"`,
        `color="${spec.color}"`,
        `valueYField="${spec.valueYField}"`,
        ...h.props({ set: "series" }),
        ...(spec.fills
          ? [
              ...(fillOpacityOf(state) === undefined
                ? []
                : [`fillOpacity={${fillOpacityOf(state)}}`]),
              ...(fillStyleOf(state) === undefined
                ? []
                : [`fillStyle="${fillStyleOf(state)}"`]),
            ]
          : []),
        ...(spec.lineStrokeWidth === undefined
          ? []
          : [`lineStrokeWidth={${spec.lineStrokeWidth}}`]),
        ...(spec.lineStyle === undefined ? [] : [`lineStyle="${spec.lineStyle}"`]),
      ],
      2,
    ),
  );

  const axisAttrs = axisAttrsOf(state);
  const xAxis = h.element("Chart.XAxis", axisAttrs, 2);
  const yAxis = h.element(
    "Chart.YAxis",
    ["domain={[50, 350]}", "tickCount={6}", ...axisAttrs],
    2,
  );

  const chrome = [
    h.element(
      "Chart.Legend",
      legendOf(state) === "top" ? [] : [`position="${legendOf(state)}"`],
      2,
    ),
    ...(tooltipShownOf(state) ? [h.element("Chart.Tooltip", [], 2)] : []),
    ...(badgesShownOf(state) ? [h.element("Chart.AxisBadges", [], 2)] : []),
    h.element("Chart.Hover", [], 2),
  ];

  const chart = h.element(
    rootTag,
    rootAttrs,
    1,
    [title, ...lines, xAxis, yAxis, ...chrome].join("\n"),
  );
  const stage = h.element("div", ['className="w-full max-w-4xl"'], 0, chart);

  const decls = [
    h.decl("metrics"),
    ...(streaming ? [WEEK_TYPE, streamSource] : []),
  ];

  const body = streaming
    ? [
        "export default function Demo() {",
        "  const [streaming, setStreaming] = useState(true);",
        "  const [metrics, setMetrics] = useState<Week[]>(lineMetrics);",
        "",
        h.indent(streamEffect, 2),
        "",
        "  return (",
        h.indent(stage, 2),
        "  );",
        "}",
      ].join("\n")
    : h.demo(stage);

  const printed = h.snippet({ imports: ["Chart"], decls, body });
  return streaming
    ? `import { useEffect, useState } from "react";\n${printed}`
    : printed;
};
