/**
 * The Line page's ground truth: every string the page prints, every attribute the
 * tests scrape, and the fixture the stage renders and the Code view prints.
 *
 * Two rules hold here. The generator below is a **port**, not a re-telling: it is
 * the same arithmetic as `data.ts`, and `lineChartPreview.test.tsx` proves the
 * port still lands on the same 70 points, so the Code view may print it as the
 * thing that made the picture. And nothing in a reader-facing string carries a
 * source citation — `label-citations.mjs` enforces that across the page.
 */

import type { PropDoc } from "../../shared/A11ySections";

// ── Stage hooks ──────────────────────────────────────────────────────────────
// The stage keeps the chart exactly as the playground drew it before this page
// moved onto the engine: one chart, no caption, no frame. These attributes are
// invisible; they are where the readouts hang and what the tests scrape.

export const STAGE_ATTR = "data-line-chart-stage";
export const SERIES_REPORT_ATTR = "data-line-chart-series-report";
export const MARKS_REPORT_ATTR = "data-line-chart-marks-report";
export const HOVER_REPORT_ATTR = "data-line-chart-hover-report";
export const POINTS_REPORT_ATTR = "data-line-chart-points-report";
export const PANEL_HINT_ATTR = "data-line-chart-panel-hint";

/** What the plot element is, per renderer — scraped, never asserted from memory. */
export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";

export const CHART_TITLE = "Growth metrics";
export const SUBTITLE_SVG = "SVG renderer";
export const SUBTITLE_CANVAS = "Canvas renderer";

// ── The three series ─────────────────────────────────────────────────────────
// One description drives the stage, the Code view and the readouts. The stage
// paints three lines out of one array; the fill belongs to the first one, which
// is why `fills` is a flag and not a per-series guess.

export interface LineSeriesSpec {
  readonly name: string;
  readonly color: string;
  readonly valueYField: string;
  readonly lineStyle?: "dashed" | "dotted";
  readonly lineStrokeWidth?: number;
  /** The one series the Area fill control paints. */
  readonly fills?: boolean;
}

export const LINE_SERIES: readonly LineSeriesSpec[] = [
  {
    name: "Expansion ARR",
    color: "violet",
    valueYField: "arr",
    lineStrokeWidth: 2.5,
    fills: true,
  },
  {
    name: "Week 8 retention",
    color: "emerald",
    valueYField: "retention",
    lineStyle: "dashed",
  },
  {
    name: "Support risk",
    color: "red",
    valueYField: "risk",
    lineStyle: "dotted",
  },
];

// ── The fixture, ported from data.ts ─────────────────────────────────────────
// 70 weekly points built by interpolating between named anchors and adding a
// sine wobble that fades out at both ends, so the last value of every series is
// exactly the anchor the badges and the legend show. No randomness: the Code view
// prints these lines as the reason the picture looks like it does.

export interface LineChartPoint {
  date: Date;
  arr: number;
  activation: number;
  retention: number;
  risk: number;
}

export const LINE_DAY_MS = 86_400_000;
export const LINE_WEEK = 7 * LINE_DAY_MS;
export const LINE_START = Date.UTC(2024, 0, 5);
export const LINE_N = 70;

type Anchor = readonly [number, number];

/** One series of the fixture: its field, the anchors it climbs between, its wobble. */
export interface LineSeriesDef {
  readonly field: "arr" | "activation" | "retention" | "risk";
  readonly anchors: readonly Anchor[];
  readonly wobble: number;
  readonly wobbleFreq: number;
}

/**
 * The four anchor tracks, in the order `data.ts` writes them. The Code view
 * prints these same arrays, so the numbers in the snippet are the numbers the
 * stage is painted from — one list, two renderings.
 */
export const LINE_DEFS: readonly LineSeriesDef[] = [
  {
    field: "arr",
    anchors: [
      [0, 100],
      [14, 102],
      [28, 104],
      [42, 106],
      [43, 107], // the week before the pricing lift
      [44, 158],
      [45, 204],
      [47, 208],
      [58, 206],
      [69, 205],
    ],
    wobble: 1.1,
    wobbleFreq: 1.7,
  },
  {
    field: "activation",
    anchors: [
      [0, 100],
      [12, 112],
      [24, 128],
      [38, 146],
      [52, 159],
      [69, 171],
    ],
    wobble: 0.7,
    wobbleFreq: 1.7,
  },
  {
    field: "retention",
    anchors: [
      [0, 100],
      [10, 97],
      [22, 92],
      [34, 97],
      [46, 104],
      [58, 112],
      [69, 118],
    ],
    wobble: 0.8,
    wobbleFreq: 1.7,
  },
  {
    field: "risk",
    anchors: [
      [0, 100],
      [8, 107],
      [18, 118],
      [26, 120], // the mid-2024 hump
      [38, 100],
      [43, 82], // the Nov-2024 dip
      [52, 99], // "Risk burn cooling / 99 index"
      [60, 94],
      [69, 88],
    ],
    wobble: 0.8,
    wobbleFreq: 1.9,
  },
];

function series(
  anchors: readonly Anchor[],
  wobble: number,
  wobbleFreq: number,
): number[] {
  const out: number[] = [];
  for (let i = 0; i < LINE_N; i++) {
    let v: number;
    if (i <= anchors[0][0]) {
      v = anchors[0][1];
    } else if (i >= anchors[anchors.length - 1][0]) {
      v = anchors[anchors.length - 1][1];
    } else {
      let k = 0;
      while (anchors[k + 1][0] < i) k++;
      const [i0, v0] = anchors[k];
      const [i1, v1] = anchors[k + 1];
      v = v0 + ((v1 - v0) * (i - i0)) / (i1 - i0);
    }
    // Wobble vanishes at the endpoints so the final values are exact.
    const fade = Math.min(1, Math.min(i, LINE_N - 1 - i) / 3);
    out.push(v + wobble * fade * Math.sin(i * wobbleFreq));
  }
  // Pin the exact endpoint the legend badge shows.
  out[LINE_N - 1] = anchors[anchors.length - 1][1];
  return out;
}

const raw: Record<LineSeriesDef["field"], number[]> = {
  arr: [],
  activation: [],
  retention: [],
  risk: [],
};
for (const def of LINE_DEFS) {
  raw[def.field] = series(def.anchors, def.wobble, def.wobbleFreq);
}

const r1 = (v: number) => Math.round(v * 10) / 10;

/** The 70 weekly points the stage and the snippet share. */
export const lineChartMetrics: LineChartPoint[] = Array.from(
  { length: LINE_N },
  (_, i) => ({
    date: new Date(LINE_START + i * LINE_WEEK),
    arr: r1(raw.arr[i]),
    activation: r1(raw.activation[i]),
    retention: r1(raw.retention[i]),
    risk: r1(raw.risk[i]),
  }),
);

/** How many points the streaming window holds before the oldest is dropped. */
export const LINE_WINDOW = LINE_N;

// ── Streaming ────────────────────────────────────────────────────────────────
// The stream has to be printable, so it may not use Math.random(): every value
// is a pure function of the array it extends, which is what lets the Code view
// show the reader the exact line the stage is about to draw.

/** Deterministic pseudo-uniform in [0,1) — a sine hash, reproducible to the digit. */
export const jitter = (seed: number): number => {
  const x = Math.sin(seed + 1) * 43758.5453;
  return x - Math.floor(x);
};

/** Mean-reverting walk: drift back toward `mid`, plus seeded jitter, clamped. */
export const walk = (
  last: number,
  mid: number,
  vol: number,
  min: number,
  max: number,
  seed: number,
): number => {
  const next = last + (mid - last) * 0.08 + (jitter(seed) - 0.5) * vol * 2;
  return r1(Math.min(max, Math.max(min, next)));
};

/** How each field walks when the stream brings a new week in. */
export interface LineWalk {
  readonly field: LineSeriesDef["field"];
  readonly mid: number;
  readonly vol: number;
  readonly min: number;
  readonly max: number;
  /** Offsets the seed per field, so four series do not walk in lockstep. */
  readonly offset: number;
}

export const LINE_WALKS: readonly LineWalk[] = [
  { field: "arr", mid: 200, vol: 22, min: 60, max: 330, offset: 0 },
  { field: "activation", mid: 55, vol: 8, min: 30, max: 85, offset: 11 },
  { field: "retention", mid: 75, vol: 5, min: 55, max: 92, offset: 23 },
  { field: "risk", mid: 95, vol: 12, min: 55, max: 140, offset: 37 },
];

/** The point that arrives when the stream ticks: one week after the last. */
export const nextLinePoint = (points: readonly LineChartPoint[]): LineChartPoint => {
  const last = points[points.length - 1];
  const prev = points[points.length - 2] ?? last;
  // LINE_WEEK, not 7 days of wall clock: the fixture's own cadence.
  const step = last.date.getTime() - prev.date.getTime() || LINE_WEEK;
  const seed = points.length;
  const next = { ...last, date: new Date(last.date.getTime() + step) };
  for (const w of LINE_WALKS) {
    next[w.field] = walk(last[w.field], w.mid, w.vol, w.min, w.max, seed + w.offset);
  }
  return next;
};

/** The array the stage holds after one tick — window slides at `LINE_WINDOW`. */
export const streamOnce = (
  points: readonly LineChartPoint[],
): LineChartPoint[] => {
  const next = nextLinePoint(points);
  return points.length >= LINE_WINDOW
    ? [...points.slice(1), next]
    : [...points, next];
};

// ── Props tables ─────────────────────────────────────────────────────────────
// Every default below is the default the kit's own props.ts documents or the code
// applies; `lineChartSnippet.test.ts` refuses to let a row drift from what the
// Code view can print.

export const LINE_ROOT_TABLE: PropDoc[] = [
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "Chart height in px. The width follows the container, so the stage's `max-w-4xl` is what sets the aspect.",
  },
  {
    name: "animation",
    type: "ChartAnimation | false",
    default: "{ type: \"grow\" }",
    description:
      "Entrance timing: `duration` of 1000 ms, `easing` of easeOutQuart, `type` of grow, which for a line means drawing in rather than fading up. `false` switches every animation off.",
  },
  {
    name: "loading",
    type: "boolean | ReactNode",
    description:
      "true paints the built-in chart-shaped skeleton; a node replaces the chart with your own markup.",
  },
  {
    name: "loaderType",
    type: "\"skeleton\" | \"spinner\" | \"progress\"",
    default: "\"skeleton\"",
    description:
      "Which built-in loader `loading === true` gets. The other two render the chart beneath a kit Loader.",
  },
  {
    name: "loaderTitle / loaderMessage / loaderProgress / loaderColor",
    type: "ReactNode / ReactNode / number / SpinnerColor",
    default: "progress 0, tone blue",
    description:
      "The wording and the bar for the spinner and progress kinds. Nothing here is translated by the kit.",
  },
  {
    name: "axes",
    type: "boolean",
    default: "true",
    description:
      "Tile mode. false makes the axis children render nothing and the plot reclaims their margins; scales, hover and tooltips keep working.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "Opacity for the series the pointer is not on while a tooltip is open. 1 is off.",
  },
  {
    name: "ariaLabel",
    type: "string",
    default: "\"Chart\"",
    description:
      "The accessible name — but a Chart.Title's title outranks it, and \"Chart\" is what is left when neither is given.",
  },
  {
    name: "theme",
    type: "\"auto\" | \"light\" | \"dark\"",
    default: "\"auto\"",
    description: "\"auto\" follows the kit theme; marks paint with SVG attributes, never with Tailwind classes.",
  },
  {
    name: "error",
    type: "boolean | ReactNode",
    description:
      "true prints the kit's own English \"Chart failed to render\"; pass a node to put your own words there.",
  },
  {
    name: "sync",
    type: "boolean",
    default: "false",
    description:
      "Broadcasts the hovered category to sibling charts in a Chart.Group, keyed on the shared x value rather than the pixel.",
  },
  {
    name: "margin",
    type: "ChartMargins",
    description: "Plot margins. Left out, the layout derives them from the children it was given.",
  },
  {
    name: "children",
    type: "ReactNode",
    description: "Series and chrome: Chart.Line, Chart.XAxis, Chart.YAxis, Chart.Legend, Chart.Tooltip, Chart.AxisBadges, Chart.Hover, Chart.Title.",
  },
];

export const LINE_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description: "The rows. Every series here reads the same 70-row array and picks a different field.",
  },
  {
    name: "categoryXField",
    type: "Accessor<T, number | Date | string>",
    description:
      "The x field. Left out, it is read off the first row: \"category\" when that row has one, otherwise \"date\", otherwise \"x\". A Date turns the x scale into a time scale, which is what makes the axis print \"Mar 2024\" instead of 0..69.",
  },
  {
    name: "valueYField",
    type: "Accessor<T, number | null | undefined>",
    default: "\"value\"",
    description: "The y field. null or undefined breaks the line where the gap is.",
  },
  { name: "name", type: "string", description: "Legend entry and tooltip row label." },
  { name: "id", type: "string", description: "Stable series id; left out, an auto index is used." },
  {
    name: "color",
    type: "ChartColor",
    description: "Tone name, hex, or a gradient object. Unset, the last-resort paint is #8b5cf6.",
  },
  {
    name: "curve",
    type: "LineCurve",
    default: "\"linear\"",
    description:
      "Interpolation: linear, smooth, spline, step, step-before, step-after. The playground opens on smooth, which is why the snippet prints it.",
  },
  {
    name: "fillOpacity",
    type: "number",
    default: "0",
    description: "Above 0 fills the area under the line. 0.35 is the reference demo's weight.",
  },
  {
    name: "fillStyle",
    type: "\"flat\" | \"gradient\"",
    default: "\"flat\"",
    description:
      "Flat paint, or a fade from the series colour to transparent. `areaGradient` is the deprecated alias and wins over this when true.",
  },
  {
    name: "fillColor / fillDirection",
    type: "string / \"vertical\" | \"horizontal\"",
    default: "series colour, vertical",
    description: "What the fill is painted with and which way the gradient runs.",
  },
  {
    name: "fillBaseline / fillBaselineField",
    type: "\"zero\" | \"field\" / Accessor",
    default: "\"zero\"",
    description: "\"field\" closes the fill against another field's curve — the band between two lines.",
  },
  {
    name: "lineStrokeWidth",
    type: "number",
    default: "2",
    description: "Stroke width in px. The stage's ARR line runs 2.5 to sit above the other two.",
  },
  {
    name: "lineStyle / lineDash",
    type: "\"solid\" | \"dashed\" | \"dotted\" / number[]",
    default: "solid",
    description: "Named dash styles, or a pattern of your own. lineDash wins when both are given.",
  },
  {
    name: "showMarkers",
    type: "boolean",
    default: "false",
    description: "Draws a marker at every plotted point.",
  },
  {
    name: "markerShape / markerSize",
    type: "MarkerShape / number",
    default: "\"circle\", 3.5",
    description: "circle, square, triangle, diamond, cross or star, at a radius in px.",
  },
  {
    name: "connectNulls",
    type: "\"gap\" | \"connect\" | \"zero\"",
    default: "\"gap\"",
    description: "What a null does to the line: break it, bridge it, or drop it to the baseline.",
  },
  {
    name: "yFieldAxis",
    type: "\"left\" | \"right\"",
    default: "\"left\"",
    description: "\"right\" plots the series against the second y-axis, which needs a Chart.YAxis with axis=\"right\".",
  },
  {
    name: "maxDataPoints",
    type: "number",
    description: "Cap on plotted points, decimated by stride. The Curves example uses 16 so the shapes stay readable.",
  },
  {
    name: "animation",
    type: "ChartAnimation",
    description: "Per-series entrance override on top of the root's.",
  },
];

export const LINE_CHROME_TABLE: PropDoc[] = [
  {
    name: "Chart.Title · title / subtitle",
    type: "string / string",
    description:
      "The header. `title` also becomes the plot's accessible name, outranking the root's ariaLabel.",
  },
  {
    name: "Chart.Title · centered",
    type: "boolean",
    default: "true",
    description: "Centres the header, which the demos do.",
  },
  {
    name: "Chart.XAxis · tickCount",
    type: "number",
    description:
      "How many ticks to ask the scale for; the linear scale answers six when nothing is asked of it.",
  },
  {
    name: "Chart.XAxis · grid / gridDash / gridStyle / gridWidth / gridColor / gridOpacity",
    type: "boolean / \"solid\" | \"dashed\" / GridStyle / number / string / number",
    default: "true, solid, 1 px, theme grid, 1",
    description:
      "Vertical gridlines. gridOpacity is the intensity dial; the playground's Grid fade control writes it on both axes at once.",
  },
  {
    name: "Chart.XAxis · axisLine / labels",
    type: "boolean / boolean",
    default: "true, true",
    description: "The domain line under the ticks and the tick labels. The Labels-only setting turns off the first.",
  },
  {
    name: "Chart.XAxis · format",
    type: "(tick: number | Date) => string",
    description:
      "Your own tick label. Left out on a time axis the engine picks \"Mar 2024\" or \"5 Nov\" from the visible span, in English.",
  },
  {
    name: "Chart.XAxis · log",
    type: "boolean",
    default: "false",
    description: "Log-10 scale on a numeric domain.",
  },
  {
    name: "Chart.YAxis · axis / domain / tickCount / label",
    type: "\"left\" | \"right\" / [number, number] / number / string",
    default: "left, auto domain, tickCount 5",
    description:
      "The stage pins domain to [50, 350] so the three series keep their relative weight while the stream moves. Horizontal gridlines come from this axis alone, and only on the left — a right-hand axis never draws any.",
  },
  {
    name: "Chart.YAxis · grid / gridOpacity / gridDash / axisLine / labels / log / format",
    type: "as Chart.XAxis",
    default: "true, 1, solid, true, true, false",
    description: "The same dial on the horizontal lines, plus a number-only formatter.",
  },
  {
    name: "Chart.Legend · position / orientation",
    type: "\"top\" | \"bottom\" / \"horizontal\" | \"vertical\"",
    default: "\"top\", horizontal",
    description:
      "Where the row sits — the layout only distinguishes top from bottom, and a vertical legend is pinned to the right. Each entry is a real button: Tab to it, Enter or Space hides that series and strikes its label through.",
  },
  {
    name: "Chart.Legend · renderEntry",
    type: "(entry) => ReactNode",
    description: "Replaces the swatch-and-label chip with your own markup, entry by entry.",
  },
  {
    name: "Chart.Tooltip · mode",
    type: "\"shared\" | \"follow\" | \"crosshair\"",
    default: "\"shared\"",
    description: "One card listing every series at the hovered category, or one card per series, or the crosshair variant.",
  },
  {
    name: "Chart.Tooltip · itemFormat / headerFormat / rows / children",
    type: "functions / ReactNode",
    description:
      "Who owns the words inside the card: each value, the date header, the row set, or the whole card body. The card is positioned by pixel, so it follows the pointer rather than the text direction.",
  },
  {
    name: "Chart.AxisBadges · mode",
    type: "\"hover\" | \"endpoints\" | \"both\"",
    default: "\"hover\"",
    description:
      "Pills pinned outside the plot: only while the pointer is over it, always at each series' last value, or endpoints that swap to the hovered value.",
  },
  {
    name: "Chart.Hover · onHover",
    type: "(state: unknown) => void",
    description: "The hovered items, as the engine sees them. Also what arms the pointer overlay.",
  },
];

// ── Excerpts ─────────────────────────────────────────────────────────────────
// Verbatim, because the page is quoting the kit rather than describing it.
// `lineChartSnippet.test.ts` re-reads each file and checks the lines are still there.

export interface LineExcerpt {
  readonly title: string;
  readonly filename: string;
  readonly code: string;
}

export const LINE_EXCERPTS: readonly LineExcerpt[] = [
  {
    title: "The plot is one image, and the title names it",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `const aria = summary.title ?? ariaLabel ?? "Chart";

<svg
  width={width}
  height={height}
  viewBox={\`0 0 \${width} \${height}\`}
  role="img"
  aria-label={aria}
  style={{ display: "block" }}
>`,
  },
  {
    title: "The canvas renderer says the same thing",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `<canvas
  ref={canvasRef}
  role="img"
  aria-label={aria}
  style={{
    display: "block",
    cursor: hoverEnabled ? "crosshair" : "default",
  }}
  onPointerMove={handlePointerMove}
  onPointerLeave={handlePointerLeave}
/>`,
  },
  {
    title: "Hover is a transparent rect over the plot",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `{hoverEnabled && (
  <rect
    x={area.x}
    y={area.y}
    width={area.width}
    height={area.height}
    fill="transparent"
    style={{ cursor: "crosshair" }}
    onPointerMove={handlePointerMove}
    onPointerLeave={handlePointerLeave}
  />
)}`,
  },
  {
    title: "The legend is the only keyboard surface in the chart",
    filename: "react/src/components/chart/react/features/Legend.tsx",
    code: `<button
  key={e.id}
  type="button"
  aria-pressed={!e.hidden}
  onClick={() => toggleSeries(e.id)}
  style={{
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    border: "none",
    background: "transparent",
    padding: "2px 0",
    cursor: "pointer",
    opacity: e.hidden ? 0.55 : 1,
    fontFamily: "inherit",
  }}
>`,
  },
  {
    title: "Where the entrance values come from",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `const animationsDisabled = animation === false || prefersReducedMotion();
const duration = animation ? (animation.duration ?? 1000) : 1000;
const easingName = animation ? (animation.easing ?? "easeOutQuart") : "linear";
const animType: ChartAnimationType =`,
  },
  {
    title: "A line's own defaults, read at render",
    filename: "react/src/components/chart/react/series/LineSeries.tsx",
    code: `let curve: LineCurve = "linear";
let fillOpacity = 0;
let lineStrokeWidth = 2;
let lineDash: number[] | null | undefined;
let showMarkers = false;
let markerSize = 3.5;
let markerShape: MarkerShape = "circle";
let seriesColor = "#8b5cf6";`,
  },
  {
    title: "Time ticks are English, in the viewer's own time zone",
    filename: "react/src/components/chart/engine/scales.ts",
    code: `export function formatTimeTick(date: Date, spanMs: number): string {
  const isJan1 = date.getMonth() === 0 && date.getDate() === 1;
  const year = date.getFullYear();
  if (spanMs < 2 * MS_DAY) {
    const h = date.getHours();
    const m = date.getMinutes();
    const ampm = h >= 12 ? "PM" : "AM";`,
  },
  {
    title: "The tooltip header, in English, from the same tables",
    filename: "react/src/components/chart/engine/scales.ts",
    code: `export function formatFullDate(value: number | Date): string {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return \`\${WEEKDAYS[d.getDay()]}, \${MONTHS[d.getMonth()]} \${d.getDate()}, \${d.getFullYear()}\`;
}`,
  },
  {
    title: "The one sentence the chart says for itself",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `const defaultErrorNode = (
  <span style={{ color: "#f87171", fontSize: 13 }}>Chart failed to render</span>
);`,
  },
  {
    title: "The skeleton is decoration, not content",
    filename: "react/src/components/chart/react/series/ChartSkeleton.tsx",
    code: `data-chart-loading="skeleton"
aria-hidden="true"`,
  },
  {
    title: "Reduced motion is enforced twice over",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `"@media (prefers-reduced-motion: reduce) { .dsh-chart-anim, [data-chart-loading] { animation: none !important; } }";`,
  },
  {
    title: "Axis chrome is opt-out, one prop at a time",
    filename: "react/src/components/chart/react/features/XAxis.tsx",
    code: `if (props.grid !== false && !("bandWidth" in xScale)) {
if (props.axisLine !== false) {
if (props.labels !== false) {`,
  },
];

/** The excerpts that belong to the renderer question specifically. */
export const LINE_RENDERER_EXCERPTS: readonly LineExcerpt[] = [
  {
    title: "The crosshair line is drawn by the SVG branch only",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `{hover && !radarLayout && !polarLayout && xScale && yScale && (
  <line
    x1={hover.x}
    x2={hover.x}
    y1={area.y}
    y2={area.y + area.height}
    stroke={tokens.crosshairColor}
    strokeWidth={1}
    strokeDasharray="3 3"
    pointerEvents="none"
  />
)}`,
  },
  {
    title: "Both renderers still pop the hovered point",
    filename: "react/src/components/chart/react/series/LineSeries.tsx",
    code: `{hoverDot && (
  <circle
    cx={hover!.x}
    cy={hoverDot.y}
    r={markerSize + 2.5}
    fill={seriesColor}
    stroke={theme.crosshairColor}
    strokeWidth={1.5}
    pointerEvents="none"
  />
)}`,
  },
  {
    title: "Hover is a child that draws nothing and arms everything",
    filename: "react/src/components/chart/react/features/Hover.tsx",
    code: `/**
 * <Chart.Hover> — declarative flag enabling pointer hover.
 * Renders nothing; the root reads its presence via child inspection and
 * exposes the hovered items through the context (and onHover).
 */`,
  },
  {
    title: "What the chart says when there is nothing to plot",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `{!loadingNode && !errorNode && !showSkeleton && isEmpty && (
  <div style={{ ...stateOverlayStyle, color: tokens.emptyText, fontSize: 13 }}>
    No data
  </div>
)}`,
  },
];

// ── Internationalization facts ───────────────────────────────────────────────
// What the reader must translate, and what the chart will not translate for them.

export const LINE_TRANSLATED_BY_CALLER: readonly string[] = [
  "Chart.Title's title and subtitle",
  "each series' name (legend entry and tooltip row)",
  "Chart.XAxis label and Chart.YAxis label",
  "Chart.XAxis format and Chart.YAxis format",
  "Chart.Tooltip headerFormat, itemFormat and rows",
  "Chart.Caption text",
  "the error and loader nodes",
];

export const LINE_ENGLISH_ONLY: readonly string[] = [
  "the month table in engine/scales.ts — ticks read \"Mar 2024\" and \"5 Nov\"",
  "the weekday table — a tooltip header reads \"Friday, Mar 1, 2024\"",
  "the sub-day clock, which prints 12-hour times with AM and PM",
  "the compact number suffixes — k from ten thousand up, then M and B, always with a \".\" decimal point",
  "\"Chart failed to render\", the built-in error line",
  "\"No data\", the empty-state line",
];

export const LINE_NEVER_IN_CATALOG =
  "grep for \"chart\" in the built-in English catalog finds one hit, and it belongs to Gantt; the chart contributes nothing to it.";

// ── Panel hint ───────────────────────────────────────────────────────────────

export const HINT_LEAD =
  "Three lines over one 70-week array, so the only thing the controls change is how the same numbers are drawn.";

export const HINT_STREAM_ON =
  "Streaming is on: every five seconds a new week walks in and the oldest drops out of the window.";

export const HINT_STREAM_OFF =
  "Streaming is off, so the picture is still and the snippet has no interval to explain.";

export const HINT_LOADING =
  "The chart is showing its loading state — with the skeleton kind the plot is not in the DOM at all, only a chart-shaped placeholder marked aria-hidden.";
