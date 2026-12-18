/**
 * The Bar page's ground truth: every string the page prints, every attribute the
 * tests scrape, and the fixture the stage renders and the Code view prints.
 *
 * Two rules hold here. The rows below are the playground's own — the same four
 * quarters the panel drew before this page moved onto the engine, with `cost`
 * kept as `revenue − profit` so a stacked Cost+Profit column reaches exactly the
 * Revenue column's height and the arithmetic can be checked by eye. And nothing in
 * a reader-facing string carries a source citation: `label-citations.mjs`
 * enforces that across the page, and the snippet test re-checks it here.
 */

import type { PropDoc } from "../../shared/A11ySections";

// ── Stage hooks ──────────────────────────────────────────────────────────────
// The stage keeps the chart exactly as the playground drew it before this page
// moved onto the engine: one chart, no caption, no frame. These attributes are
// invisible; they are where the readouts hang and what the tests scrape.

export const STAGE_ATTR = "data-bar-chart-stage";
export const SERIES_REPORT_ATTR = "data-bar-chart-series-report";
export const LAYOUT_REPORT_ATTR = "data-bar-chart-layout-report";
export const MARKS_REPORT_ATTR = "data-bar-chart-marks-report";
export const HOVER_REPORT_ATTR = "data-bar-chart-hover-report";
export const TICKS_REPORT_ATTR = "data-bar-chart-ticks-report";
export const ROWS_REPORT_ATTR = "data-bar-chart-rows-report";
export const PANEL_HINT_ATTR = "data-bar-chart-panel-hint";

/** What the plot element is, per renderer — scraped, never asserted from memory. */
export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
/** One `<g>` per registered bar series, tagged with the id the legend uses too. */
export const BAR_GROUP_SELECTOR = "g[data-chart-series]";
/** The rects inside those groups — the SVG renderer's only bar marks. */
export const BAR_RECT_SELECTOR = "g[data-chart-series] rect";

export const CHART_TITLE = "Revenue by line";
export const SUBTITLE_SVG = "SVG renderer";
export const SUBTITLE_CANVAS = "Canvas renderer";

/** The target the ReferenceLine control draws, and the words on it. */
export const GOAL_VALUE = 550;
export const GOAL_LABEL = "Target";

// ── The three series ─────────────────────────────────────────────────────────
// One description drives the stage, the Code view and the readouts. `stackId` is
// what the two stack groups are called when the split control is on; with it off
// every series is given `SHARED_STACK_ID`, which is the mistake worth seeing.

export interface BarSeriesSpec {
  readonly name: string;
  readonly color: string;
  readonly valueYField: string;
  /** The stack group this series joins once the layout is stack or percent. */
  readonly stackId: string;
  /** The one series the split control keeps out of the Cost+Profit stack. */
  readonly alone?: boolean;
}

export const SHARED_STACK_ID = "pnl";

export const BAR_SERIES: readonly BarSeriesSpec[] = [
  { name: "Cloud", color: "violet", valueYField: "cloud", stackId: "cloud", alone: true },
  { name: "Licensing", color: "sky", valueYField: "licensing", stackId: SHARED_STACK_ID },
  { name: "Services", color: "emerald", valueYField: "services", stackId: SHARED_STACK_ID },
];

// ── The rows ─────────────────────────────────────────────────────────────────
// Three product lines over four quarters. The three fields of a row are the
// whole quarter: a stacked column tops at their sum, which is the one number a
// reader can add up by hand and check the column against.

export interface BarQuarter {
  readonly category: string;
  readonly cloud: number;
  readonly licensing: number;
  readonly services: number;
}

export const BAR_QUARTERS: readonly BarQuarter[] = [
  { category: "Q1", cloud: 180, licensing: 140, services: 100 },
  { category: "Q2", cloud: 205, licensing: 150, services: 131 },
  { category: "Q3", cloud: 231, licensing: 158, services: 123 },
  { category: "Q4", cloud: 268, licensing: 165, services: 171 },
];

/** The same four quarters with Q3's services line written at a loss. */
export const BAR_QUARTERS_RED: readonly BarQuarter[] = [
  { category: "Q1", cloud: 180, licensing: 140, services: 100 },
  { category: "Q2", cloud: 205, licensing: 150, services: 131 },
  { category: "Q3", cloud: 231, licensing: 158, services: -58 },
  { category: "Q4", cloud: 268, licensing: 165, services: 171 },
];

export const RED_CATEGORY = "Q3";
export const RED_SERIES = "Services";
export const RED_VALUE = -58;

/** What the printed source says about where these numbers came from. */
export const ROWS_ARE_WRITTEN_BY_HAND =
  "three product lines per quarter, typed here rather than derived, so the stacked column's top is the sum a reader can do in their head";

/** The rows the stage draws for a given state, and the Code view prints. */
export const barRowsFor = (red: boolean): BarQuarter[] => [
  ...(red ? BAR_QUARTERS_RED : BAR_QUARTERS),
];

/** What the columns add up to, for the readouts. */
export const barTotal = (rows: readonly BarQuarter[]): number =>
  rows.reduce((sum, row) => sum + row.cloud + row.licensing + row.services, 0);

// ── The prop tables ──────────────────────────────────────────────────────────
// Every row is a name the interface declares, and every default is the one the
// doc comment above that name states.

export const BAR_ROOT_TABLE: PropDoc[] = [
  {
    name: "children",
    type: "ReactNode",
    description:
      "The series and the chrome children. Nothing on the root lists them: the root inspects its children once and reads the series, the axes, the legend and the hover flags out of what it finds.",
  },
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "Pixels, and the only size the root takes. The width is measured from the container, so the chart needs a sized parent rather than a width prop.",
  },
  {
    name: "animation",
    type: "ChartAnimation | false",
    default: "{ type: \"grow\" }",
    description:
      "Entrance timing: `duration` of 1000 ms, `easing` of easeOutQuart, `type` of grow, which for a bar means growing out of the baseline rather than fading up. `false` switches every animation off.",
  },
  {
    name: "loading",
    type: "boolean | ReactNode",
    description:
      "A boolean takes the built-in state, a node your own. It also sets `aria-busy` on the wrapper, which is the only thing a reader is told.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "The skeleton replaces the chart, because with no data there is nothing to paint beneath it; the other two render the chart under a kit `Loader` overlay, which does carry `role=\"status\"`.",
  },
  {
    name: "loaderProgress",
    type: "number",
    default: "0",
    description:
      "Only read by the progress kind, which is the one loader that can say how far along it is.",
  },
  {
    name: "axes",
    type: "boolean",
    default: "true",
    description:
      "Tile mode. False renders no axis children and hands the reserved axis margins back to the plot; the scales, the hover and the tooltips are untouched, so the geometry stays exact.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "The opacity the non-hovered series' groups drop to while a tooltip is up. Below 1 it reads as a spotlight over the hovered category.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The interface says it plainly: the label used when no `Chart.Title` is present. With a title on the chart the title wins, so this prop is a fallback, not an override.",
  },
  {
    name: "theme",
    type: '"auto" | "light" | "dark"',
    default: '"auto"',
    description:
      "The token set the gridlines, tick labels and tooltip card are drawn from. `auto` follows the kit theme rather than a media query of its own.",
  },
  {
    name: "margin",
    type: "ChartMargins",
    description:
      "top / right / bottom / left in px, for when the axis labels need more room than the root reserves for them.",
  },
  {
    name: "sync",
    type: "boolean",
    description:
      "Opt in to hover sync with the other `sync` charts in a `Chart.Group`: one pointer drives the crosshair and tooltip on all of them at the same category, keyed on the shared categorical value rather than on pixels.",
  },
];

export const BAR_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "The rows this series draws, one per category. The array is the series' own, so two series may read different fields of the same rows.",
  },
  {
    name: "categoryXField",
    type: "Accessor<T, string | number>",
    default: '"category"',
    description:
      "The x field. Left out, it is read off the first row: `category` when that row has one, otherwise `date`, otherwise `x`. Bars need a category scale — a Date turns the x scale into a time scale, which has no band width, and the series draws nothing at all.",
  },
  {
    name: "valueYField",
    type: "Accessor<T, number>",
    default: '"value"',
    description:
      "The height of the bar. A missing or non-finite value becomes 0 rather than a gap, so a typo in a field name draws a flat chart instead of an error.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The label on the legend entry, and the label in the tooltip row. Yours to translate: the chart does not know what Revenue means.",
  },
  {
    name: "id",
    type: "string",
    description:
      "The stable identity the legend, the dimming and the stack order are keyed on. Left out it is derived from the data signature, which is why two identical series collapse into one legend entry.",
  },
  {
    name: "color",
    type: "ChartColor",
    description:
      "A TrueColor tone name (`violet`, `sky`, `emerald`), a gradient, or any CSS colour; an unknown name falls back to the palette rather than to a broken fill.",
  },
  {
    name: "mode",
    type: "BarMode",
    default: '"group"',
    description:
      "`group` divides each category's band between the series, `stack` runs each series from the top of the one below and takes the whole band on its own, `percent` normalizes each category to 100 of its own total. `group` is the default, and the only mode in which `segmentGap` is never read.",
  },
  {
    name: "stackId",
    type: "string",
    default: '"default"',
    description:
      "Which stack a series joins in stack and percent modes, with the render order as the stack order. It also scopes the band division in `group` mode, so a series given an id the others do not share is measured as the only member of its group and takes the whole band. Separate ids do not sit side by side when stacking: a stacked bar takes the full band whatever its id, so a second stack group paints over the first.",
  },
  {
    name: "orientation",
    type: "BarOrientation",
    default: '"vertical"',
    description:
      "`vertical` draws columns. `horizontal` measures the length along the other axis inside the geometry and moves nothing else: the root's transposition flag is computed from the waterfall alone, so a horizontal bar still takes its categories from the band scale and its values from the linear one, keeps its value ticks on the y axis and its category labels on the x axis, and is sized by the pixel range of the scale it did not move to. The kit's own horizontal chart is the waterfall.",
  },
  {
    name: "cornerRadius",
    type: "number",
    default: "0",
    description:
      "Rounded bar corners in px, clamped to half the bar's width and half its height, which is why a big value on a thin bar reads as a half-circle rather than a capsule.",
  },
  {
    name: "segmentGap",
    type: "number",
    default: "0",
    description:
      "Pixels shaved out of each stacked segment so the stack reads as separate pills, skipped entirely when a segment would be left under 2 px. In `group` mode it is ignored before it is ever read.",
  },
  {
    name: "animation",
    type: "ChartAnimation",
    description: "Per-series entrance override on top of the root's.",
  },
];

export const BAR_CHROME_TABLE: PropDoc[] = [
  {
    name: "Chart.XAxis · grid",
    type: "boolean",
    default: "true",
    description: "The rules the axis draws between itself and the far edge.",
  },
  {
    name: "Chart.XAxis · gridDash",
    type: '"solid" | "dashed"',
    default: '"solid"',
    description: "The dash of those rules. A band scale has no rules to draw, so the x axis draws none over categories.",
  },
  {
    name: "Chart.XAxis · gridOpacity",
    type: "number",
    default: "1",
    description: "How present the gridlines are, per axis rather than for the chart as a whole.",
  },
  {
    name: "Chart.XAxis · axisLine",
    type: "boolean",
    default: "true",
    description: "The rule along the axis itself, separate from the gridlines.",
  },
  {
    name: "Chart.XAxis · labels",
    type: "boolean",
    default: "true",
    description: "The category labels — Q1 through Q4 here — drawn from the band scale, one per category.",
  },
  {
    name: "Chart.XAxis · tickCount",
    type: "number",
    description:
      "How many ticks to ask the scale for. The x axis is a band scale over the categories here, so the count belongs to the value axis and asking this one changes nothing.",
  },
  {
    name: "Chart.YAxis · domain",
    type: "[number, number]",
    description:
      "The value range. Left out, the scale is built from the data and made nice — and for bars the bottom is pinned at 0 whatever the rows say, while a line chart gets 5% of breathing room instead.",
  },
  {
    name: "Chart.YAxis · tickCount",
    type: "number",
    default: "5",
    description:
      "How many ticks to ask the linear scale for; five is what it is asked for when nothing is asked of it.",
  },
  {
    name: "Chart.YAxis · labels",
    type: "boolean",
    default: "true",
    description:
      "The value labels, run through the compact number format. Turning them off with the axis line off is how the reference chart keeps a clean field.",
  },
  {
    name: "Chart.Legend · position",
    type: '"top" | "bottom"',
    default: '"top"',
    description:
      "Above the plot or below it. `orientation=\"vertical\"` puts the entries on the right instead, pinned there whatever the margins do.",
  },
  {
    name: "Chart.Legend · renderEntry",
    type: "(entry) => ReactNode",
    description:
      "Your own entry content. The entry hands back `swatch: \"bar\"` for a bar series, which the built-in entry draws as a small rounded square rather than the line-and-dot it draws for a line.",
  },
  {
    name: "Chart.Tooltip · mode",
    type: "TooltipMode",
    default: '"shared"',
    description:
      "`shared` lists every series at the hovered category, which is what a grouped or stacked chart wants; `follow` puts the card under the pointer and `crosshair` pins it to the crosshair line.",
  },
  {
    name: "Chart.Tooltip · itemFormat",
    type: "(value, name) => string",
    description: "The value in each tooltip row. Yours, and yours to translate.",
  },
  {
    name: "Chart.AxisBadges · mode",
    type: '"hover" | "endpoints" | "both"',
    default: '"hover"',
    description:
      "Pills on the axis: while the pointer is over the plot, always at each series' last value, or the second when idle swapping to the first under the pointer.",
  },
  {
    name: "Chart.DataLabels · position",
    type: "DataLabelPosition",
    default: '"none"',
    description:
      "The value pills, rendered as HTML over the plot from the root's series endpoints. `none` renders nothing at all, and on a cartesian chart `all` and `last` are the same call: the component takes the endpoints either way.",
  },
  {
    name: "Chart.DataLabels · formatter",
    type: "(value, seriesName) => string",
    description:
      "What the pill says. Left out it is the compact number format, the same one the axis labels go through.",
  },
  {
    name: "Chart.ReferenceLine · y",
    type: "number",
    description:
      "A horizontal rule at a value, in data units, so it rides the value scale rather than the pixels.",
  },
  {
    name: "Chart.ReferenceLine · label",
    type: "string",
    description:
      "The words drawn against the rule. The kit puts them there and nowhere else: no dictionary is consulted on the way.",
  },
  {
    name: "Chart.ReferenceLine · labelPosition",
    type: '"start" | "end" | "center"',
    description: "Which end of the rule carries the label. The label is your string.",
  },
  {
    name: "Chart.ReferenceLine · dash",
    type: "number[]",
    default: "[4, 4]",
    description: "The dash pattern, as it comes out of the canvas and the svg stroke.",
  },
  {
    name: "Chart.Hover · onHover",
    type: "(state) => void",
    description:
      "The child that draws nothing and arms everything: its presence is what switches hover on, and this is where a page reads the hovered items out of the pointer.",
  },
];

// ── Excerpts ─────────────────────────────────────────────────────────────────
// Quoted line by line out of the files named, so the page can be checked against
// them rather than against anyone's memory of them.

export interface BarExcerpt {
  title: string;
  filename: string;
  code: string;
}

export const BAR_EXCERPTS: readonly BarExcerpt[] = [
  {
    title: "The three layouts, in the engine's own words",
    filename: "react/src/components/chart/engine/series/bar.ts",
    code: `export type BarMode = "group" | "stack" | "percent";
export type BarOrientation = "vertical" | "horizontal";`,
  },
  {
    title: "Positives and negatives grow away from zero independently",
    filename: "react/src/components/chart/engine/series/bar.ts",
    code: `// Positive and negative stacks grow away from zero independently.
let posBase = 0;
let negBase = 0;
if (v >= 0) {
  start = posBase;
  end = posBase + v;
  posBase = end;
} else {
  end = negBase;
  start = negBase + v;
  negBase = start;
}`,
  },
  {
    title: "Percent normalizes each category against its own total",
    filename: "react/src/components/chart/engine/series/bar.ts",
    code: `if (mode === "percent" && total !== 0) {
  start = (start / total) * 100;
  end = (end / total) * 100;
}`,
  },
  {
    title: "Where the baseline comes from when zero is off the chart",
    filename: "react/src/components/chart/engine/series/bar.ts",
    code: `const baseline =
  input.baselinePixel ??
  (zeroInDomain
    ? valueScale.map(0)
    : Number(valueScale.domain[0]) < 0
      ? valueScale.map(valueScale.domain[1])
      : valueScale.map(valueScale.domain[0]));`,
  },
  {
    title: "Grouped bars divide the band; stacked bars take all of it",
    filename: "react/src/components/chart/engine/series/bar.ts",
    code: `const slot = categoryScale.bandWidth / Math.max(1, groupCount);
const width = grouped ? slot : categoryScale.bandWidth;`,
  },
  {
    title: "The stack is coordinated over the siblings that share a stackId",
    filename: "react/src/components/chart/react/series/BarSeries.tsx",
    code: `const siblings = ctx.series.filter(
  (s) =>
    s.descriptor.type === "bar" &&
    (s.descriptor.stackId ?? "default") === stackId &&
    (s.descriptor.barMode ?? "group") !== "group",
);`,
  },
  {
    title: "A segment gap only exists between stacked segments",
    filename: "react/src/components/chart/react/series/BarSeries.tsx",
    code: `// Stacked/percent: shrink each segment by the pixel gap so the stack
// reads as separate rounded pills (gap clamped to keep ≥2px bars).
const gap = mode === "group" ? 0 : d.segmentGap ?? 0;
if (b.height <= gap + 2) return b;`,
  },
  {
    title: "Corners are clamped to half the bar, in both renderers",
    filename: "react/src/components/chart/react/series/BarSeries.tsx",
    code: `const r =
  corner > 0
    ? Math.min(corner, b.width / 2, b.height / 2)
    : 0;`,
  },
  {
    title: "Bars anchor their domain at zero; lines get breathing room",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `if (hasBar) {
  // Bars anchor at zero when the data is all positive/negative.
  if (min > 0) min = 0;
  if (max < 0) max = 0;
} else {
  // Lines/candles: 5% breathing room.`,
  },
  {
    title: "A stack scales to the category's total, not to a series value",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `// Stacked bar groups contribute their per-category TOTALS to the domain —
// individual series values only reach ~1/5 of the stacked height, so
// using them clips the stack tops.
if (d !== stackGroup[0]) continue;
const percent = d.barMode === "percent";
min = Math.min(min, percent ? 0 : total);
max = Math.max(max, percent ? 100 : total);`,
  },
  {
    title: "Only the waterfall is transposed",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: `const transposed =
  cartesianSeries.some(
    (d) => d.type === "waterfall" && d.waterfallOrientation === "horizontal",
  );`,
  },
  {
    title: "…and the value scale follows that one flag",
    filename: "react/src/components/chart/react/series-common.ts",
    code: `// Transposed cartesian (horizontal waterfall): values ride the x scale.
if (ctx.transposed) {
  const xs = ctx.xScale;
  return xs && !("bandWidth" in xs) ? (xs as ContinuousScale) : null;
}`,
  },
  {
    title: "The legend knows a bar from a line",
    filename: "react/src/components/chart/react/features/Legend.tsx",
    code: `if (d.type === "bar") swatch = "bar";
else if (d.type === "polar") swatch = "bar";`,
  },
  {
    title: "Value pills are HTML over the plot, and nothing renders without a position",
    filename: "react/src/components/chart/react/features/DataLabels.tsx",
    code: `const position = props.position ?? "none";
if (position === "none") return null;`,
  },
  {
    title: "On a cartesian chart, all and last are the same call today",
    filename: "react/src/components/chart/react/features/DataLabels.tsx",
    code: `const endpoints =
  position === "all" ? seriesEndpoints : seriesEndpoints; // v1: endpoints`,
  },
];

/** The excerpts that belong to the renderer and the entrance specifically. */
export const BAR_RENDERER_EXCERPTS: readonly BarExcerpt[] = [
  {
    title: "The entrance grows out of the baseline, not out of the axis",
    filename: "react/src/components/chart/react/series/BarSeries.tsx",
    code: `// entrance: grow from the baseline (full when the entrance reveal is
// handled by a fade or a wipe instead of a geometry grow)
return orientation === "vertical"
  ? { x: b.x, y: baseline + (b.y - baseline) * p, width: b.width, height: b.height * p }`,
  },
  {
    title: "The sweep wipes left to right whatever the orientation",
    filename: "react/src/components/chart/react/series/BarSeries.tsx",
    code: `<clipPath id={clipId}>
  <rect
    x={area.x}
    y={0}
    width={area.width * Math.max(0.001, entranceP)}
    height={area.y + area.height}
  />
</clipPath>`,
  },
  {
    title: "The canvas rounds corners only when the canvas can",
    filename: "react/src/components/chart/react/series/BarSeries.tsx",
    code: `if (r > 0 && typeof rr.roundRect === "function") {
  c.beginPath();
  rr.roundRect(b.x, b.y, b.width, b.height, r);
  c.fill();
} else {
  c.fillRect(b.x, b.y, b.width, b.height);
}`,
  },
];

// ── Internationalization ─────────────────────────────────────────────────────
// Which English the chart writes itself, and which English belongs to the page.

export const BAR_TRANSLATED_BY_CALLER: readonly string[] = [
  "the category labels — Q1 to Q4 are values in the reader's own rows",
  "the series names — Cloud, Licensing and Services are strings this page passes",
  "the title and subtitle, which the page composes",
  "the reference line's label, which is a prop the caller types",
  "the tooltip's rows, whose text comes back from itemFormat",
  "the data-label pills, whose text comes back from formatter",
];

export const BAR_ENGLISH_ONLY: readonly string[] = [
  "the axis tick numbers, which go through the compact format that reaches k at 10 000",
  "the data-label pills, which go through that same format when no formatter is passed",
  "No data, the empty-state line",
  "Chart failed to render, the built-in error line",
  "the built-in Loader's own strings under the spinner and progress kinds",
];

export const BAR_NEVER_IN_CATALOG =
  "No bar namespace exists in the built-in catalog: the only entry whose English contains the word chart belongs to Gantt.";

// ── Panel hint ───────────────────────────────────────────────────────────────

export const HINT_LEAD =
  "The readouts below the chart are scraped off the live DOM, not from the state above: the series groups carry the same data-chart-series ids the legend buttons toggle.";

export const HINT_STACK_SPLIT =
  "Cloud is in a stack of its own now, and the column has not split in two: a stacked bar takes the whole band whatever its stackId, so the Licensing + Services stack paints over it.";

export const HINT_STACK_SHARED =
  "All three lines share one stackId, so the column tops at the quarter's total — the three numbers of the row added up.";

export const HINT_PERCENT =
  "Percent normalizes each stack group against its own total, which is why the value axis reads 0 to 100 and each column is full height whatever the quarter.";

export const HINT_RED =
  "Q3's services line is a loss. Grouped, the value axis takes it into the domain, the zero line moves up and the bar hangs beneath it inside the plot. Stacked, the domain comes from the stack's total, which is still positive, so zero stays at the bottom of the plot and the segment spills out under the axis.";

export const HINT_LOADING =
  "The skeleton is the chart's absence, aria-hidden and all; the spinner and progress kinds leave the bars painted under a Loader that does have role=\"status\".";
