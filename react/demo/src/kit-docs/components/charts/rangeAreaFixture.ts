/**
 * Everything the Range Area playground, its stage and its tests agree on: the
 * fourteen days the corridor is drawn from, the words the stage writes back
 * after reading the DOM, the prop tables and the source excerpts the page prints.
 *
 * Two rules hold the file honest. Nothing here cites a line number — a reader
 * follows a claim by opening the file, not by following a coordinate. And every
 * number a test asserts is a number the kit itself produced in the browser, from
 * rows written down here rather than generated.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Stage wiring ─────────────────────────────────────────────────────────────

export const STAGE_ATTR = "data-range-stage";

/** The read-back lines under the chart, one per aspect the tests pin. */
export const DAYS_REPORT_ATTR = "data-range-days-report";
export const PLOT_REPORT_ATTR = "data-range-plot-report";
export const PAINT_REPORT_ATTR = "data-range-paint-report";
export const AXES_REPORT_ATTR = "data-range-axes-report";
export const LEGEND_REPORT_ATTR = "data-range-legend-report";
export const HOVER_REPORT_ATTR = "data-range-hover-report";
export const PANEL_HINT_ATTR = "data-range-panel-hint";

/** The plot element, whichever renderer is painting. */
export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
/** What `loading` puts in the chart's place. */
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
/** The legend chip, which reports whether its series is showing. */
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
export const Y_AXIS_SELECTOR = "[data-chart-feature='yaxis-left']";
export const RIGHT_AXIS_SELECTOR = "[data-chart-feature='yaxis-right']";
export const X_AXIS_SELECTOR = "[data-chart-feature='xaxis']";
/** The card the pointer raises over the snapped day. */
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
/** The readout the value axis prints for the last point. */
export const BADGE_SELECTOR = "[data-chart-feature='axis-badges'] div";

// ── Scraping the shapes the kit drew ─────────────────────────────────────────
// A range area is three paths and a couple of circles, and two of those shapes
// belong to the machinery rather than to the data: the rect inside the `<clipPath>`
// and the stops inside the `<linearGradient>`, both of which live under `<defs>`.
// The scrapers below say which is which by structure, so the stage's sentences and
// the tests count the same nodes rather than two similar ones.

const tagName = (node: Element): string => node.tagName.toLowerCase();

/** True when `node` sits under a `<defs>` or under a group that takes no pointers. */
const isMachinery = (node: Element, series: Element): boolean => {
  let parent = node.parentElement;
  while (parent && parent !== series) {
    const tag = tagName(parent);
    if (tag === "defs") return true;
    if (tag === "g" && parent.hasAttribute("pointer-events")) return true;
    parent = parent.parentElement;
  }
  return false;
};

export interface BandShapes {
  /** The filled corridor: the one path that is not drawn with `fill="none"`. */
  readonly band: Element | null;
  /** The two edge strokes, upper first, as the series writes them. */
  readonly edges: Element[];
  /** The dots over the hovered day's two edges — empty without a pointer. */
  readonly dots: Element[];
  /** The gradient the band is filled with, when the fill is a gradient. */
  readonly gradient: Element | null;
  /** The rect the reveal clips the band with. */
  readonly clip: Element | null;
}

/** The corridor's shapes, from the first series group under `root`. */
export const bandShapes = (root: ParentNode): BandShapes => {
  const series = root.querySelector(SERIES_GROUP_SELECTOR);
  const edges: Element[] = [];
  let band: Element | null = null;
  if (series) {
    series.querySelectorAll("path").forEach((path) => {
      if (isMachinery(path, series)) return;
      if (path.getAttribute("fill") === "none") edges.push(path);
      else if (band === null) band = path;
    });
  }
  const dots = series
    ? Array.from(series.querySelectorAll("circle")).filter(
        (circle) => !isMachinery(circle, series),
      )
    : [];
  return {
    band,
    edges,
    dots,
    gradient: series?.querySelector("defs linearGradient") ?? null,
    clip: series?.querySelector("defs clipPath rect") ?? null,
  };
};

/** How many straight runs a linear edge path is made of, gaps and all. */
export const subpathsOf = (path: Element | null): number =>
  path ? (path.getAttribute("d") ?? "").split("M").length - 1 : 0;

/** How many segments a linear edge path joins together: its points, minus one. */
export const segmentsOf = (path: Element | null): number =>
  path ? (path.getAttribute("d") ?? "").split("L").length - 1 : 0;

/** The value axis' gridlines: the only lines in that group which can fade. */
export const gridlines = (axis: Element | null | undefined): Element[] =>
  Array.from(axis?.querySelectorAll("line") ?? []).filter((line) =>
    line.hasAttribute("stroke-opacity"),
  );

/** The value axis' tick text. The unit is a text too, but a rotated one. */
export const tickTexts = (axis: Element | null | undefined): string[] =>
  Array.from(axis?.querySelectorAll("text") ?? [])
    .filter((node) => !node.hasAttribute("transform"))
    .map((node) => (node.textContent ?? "").trim());

// ── The picture ──────────────────────────────────────────────────────────────

export const CHART_TITLE = "Cold snap";
export const SUBTITLE_SVG = "SVG renderer";
export const SUBTITLE_CANVAS = "Canvas renderer";

/** The unit the page writes under the value axis; the kit never supplies one. */
export const AXIS_LABEL = "degrees Celsius";

/** The one series, and the words on its legend chip. */
export const BAND_NAME = "Night to day";

export interface Day {
  category: string;
  min: number;
  max: number;
}

/** A day whose low may be missing: the shape the rows keep once a night is blank. */
export interface HoledDay {
  category: string;
  min: number | null;
  max: number;
}

/** The same days under the two shorter names the accessor props ask for. */
export interface ShortDay {
  category: string;
  lo: number | null;
  hi: number;
}

/**
 * Fourteen days of a thaw, written down rather than generated: the low is
 * overnight and the high is mid-afternoon, so every corridor on the screen can be
 * checked against its row. One night — Mar 13 — has no low at all.
 */
export const DAYS: readonly Day[] = [
  { category: "Mar 03", min: 3.4, max: 9.8 },
  { category: "Mar 04", min: 2.1, max: 8.6 },
  { category: "Mar 05", min: 4.0, max: 12.3 },
  { category: "Mar 06", min: 5.7, max: 14.1 },
  { category: "Mar 07", min: 1.2, max: 7.4 },
  { category: "Mar 08", min: -0.6, max: 5.2 },
  { category: "Mar 09", min: 0.8, max: 6.9 },
  { category: "Mar 10", min: 2.6, max: 10.4 },
  { category: "Mar 11", min: 4.9, max: 13.7 },
  { category: "Mar 12", min: 6.3, max: 16.2 },
  { category: "Mar 13", min: 5.1, max: 15.4 },
  { category: "Mar 14", min: 3.2, max: 11.8 },
  { category: "Mar 15", min: 1.9, max: 9.1 },
  { category: "Mar 16", min: 2.8, max: 10.6 },
];

/** The day whose low is missing, and the low it would have had. */
export const HOLED_DAY = "Mar 13";
export const HOLED_LOW = 5.1;

/** The same fourteen days with the widest one's low left out. */
export const HOLED_DAYS: readonly HoledDay[] = DAYS.map((day) => ({
  category: day.category,
  min: day.category === HOLED_DAY ? null : day.min,
  max: day.max,
}));

/** The same fourteen days under `lo` and `hi`, hole and all. */
const shortDays = (holed: boolean): readonly ShortDay[] =>
  (holed ? HOLED_DAYS : DAYS).map((day) => ({
    category: day.category,
    lo: day.min,
    hi: day.max,
  }));

export const SHORT_DAYS: readonly ShortDay[] = shortDays(false);
export const SHORT_HOLED_DAYS: readonly ShortDay[] = shortDays(true);

/** The two days the corridor is widest and narrowest, and what they measure. */
export const WIDEST_DAY = "Mar 13";
export const NARROWEST_DAY = "Mar 08";

/** The bottom of the corridor and its top, which together decide the value axis. */
export const COLDEST_DAY = "Mar 08";
export const WARMEST_DAY = "Mar 12";
export const LOWEST_LOW = -0.6;
export const HIGHEST_HIGH = 16.2;

/** The last row, whose high is what the value-axis badge prints. */
export const LAST_DAY = "Mar 16";
export const LAST_HIGH_TEXT = "10.6";

/** The palette's first colour, which is what an unnamed series is drawn in. */
export const VIOLET_HEX = "#8b5cf6";
/** Two TrueColor names the kit knows, and the hex each one answers with. */
export const SKY = "sky";
export const SKY_HEX = "#0ea5e9";
export const AMBER = "amber";
export const AMBER_HEX = "#f59e0b";
/** A tone the kit has never heard of, which must not become broken CSS. */
export const UNKNOWN_TONE = "periwinkle";

export const dayAt = (index: number): Day => {
  const day = DAYS[index];
  if (!day) throw new Error(`no day at index ${index}`);
  return day;
};

export const dayNamed = (category: string): Day => {
  const day = DAYS.find((each) => each.category === category);
  if (!day) throw new Error(`no day named ${category}`);
  return day;
};

export const spreadOf = (day: Day): number =>
  Math.round((day.max - day.min) * 10) / 10;

export const widestSpread = (): number =>
  Math.max(...DAYS.map((day) => day.max - day.min));

export const narrowestSpread = (): number =>
  Math.min(...DAYS.map((day) => day.max - day.min));

export const lowestLow = (): number => Math.min(...DAYS.map((day) => day.min));

export const highestHigh = (): number => Math.max(...DAYS.map((day) => day.max));

/** The days the corridor is drawn across, and the two that bound the axis. */
export const daysReportLine = (holed: boolean, compact: boolean): string =>
  `${DAYS.length} days, ${DAYS[0].category} to ${DAYS[DAYS.length - 1].category}: ` +
  `the lows bottom at ${lowestLow()} and the highs peak at ${highestHigh()}` +
  `${holed ? `, ${HOLED_DAY} missing its low` : ""}` +
  `${compact ? ", under two shorter field names" : ""}`;

// ── Prop tables ──────────────────────────────────────────────────────────────
// Every row below is a prop the kit declares; the snippet test refuses to print
// an attribute that is not one of them.

export const RANGE_ROOT_TABLE: PropDoc[] = [
  {
    name: "Chart.Svg · height",
    type: "number",
    default: "400",
    description:
      "Height of the box in px. The plot fills it; the title, legend and caption sit outside it.",
  },
  {
    name: "Chart.Svg / Chart.Canvas",
    type: '"svg" | "canvas"',
    default: '"svg"',
    description:
      "Which painter draws the series. Both share one layout and one set of descriptors; canvas paints the corridor on a bitmap.",
  },
  {
    name: "Chart.Svg · animation",
    type: "false | ChartAnimation",
    description:
      "false switches the entrances off. An object sets type, easing and duration for the whole chart.",
  },
  {
    name: "Chart.Svg · loading",
    type: "boolean",
    default: "false",
    description:
      "Replaces the picture with the skeleton, spinner or progress loader, aria-hidden, and takes the title and legend with it.",
  },
  {
    name: "Chart.Svg · loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Which of the three loaders stands in for the chart. The skeleton is the chart's absence; the other two overlay it.",
  },
  {
    name: "Chart.Svg · axes",
    type: "boolean",
    default: "true",
    description:
      "false leaves both axes out of the picture even though the children ask for them.",
  },
  {
    name: "Chart.Svg · hoverDim",
    type: "number",
    default: "1",
    description:
      "The opacity the series the pointer is not over are drawn at. One corridor means there is never such a series, so the number moves and nothing on the screen answers.",
  },
  {
    name: "Chart.Svg · ariaLabel",
    type: "string",
    description:
      "The accessible name of the plot, used only when no Chart.Title names the chart first.",
  },
];

export const RANGE_SERIES_TABLE: PropDoc[] = [
  {
    name: "Chart.RangeArea · data",
    type: "T[]",
    description:
      "One row per point along the x axis, in the order they should be drawn.",
  },
  {
    name: "Chart.RangeArea · categoryXField",
    type: "string | (item, index) => number | Date | string",
    default: '"category"',
    description:
      "The column naming each point. A categorical field puts the point at the centre of its band.",
  },
  {
    name: "Chart.RangeArea · minYField",
    type: "string | (item, index) => number | null",
    default: '"min"',
    description:
      "The lower edge of the corridor. Both edges have to be a number for the point to exist.",
  },
  {
    name: "Chart.RangeArea · maxYField",
    type: "string | (item, index) => number | null",
    default: '"max"',
    description:
      "The upper edge, smoothed independently of the lower one by the same curve.",
  },
  {
    name: "Chart.RangeArea · name",
    type: "string",
    description:
      "The series name, on the legend chip and as the heading of the corridor's tooltip row.",
  },
  {
    name: "Chart.RangeArea · id",
    type: "string",
    description:
      "Stable series id. Without one the series answers to its position in the tree.",
  },
  {
    name: "Chart.RangeArea · color",
    type: "string | GradientColor",
    description:
      "The two edges' stroke and, unless fillColor says otherwise, the band's colour too: a hex, a TrueColor name, or a gradient object.",
  },
  {
    name: "Chart.RangeArea · curve",
    type: "LineCurve",
    default: '"linear"',
    description:
      "How each edge is joined: straight, smoothed, or one of the three step shapes.",
  },
  {
    name: "Chart.RangeArea · showEdges",
    type: "boolean",
    default: "true",
    description:
      "Stroke the two edges in the series colour. Off leaves the corridor to the fill alone.",
  },
  {
    name: "Chart.RangeArea · edgeStrokeWidth",
    type: "number",
    default: "2",
    description:
      "The edges' stroke width in px, drawn with round joins and round caps.",
  },
  {
    name: "Chart.RangeArea · connectNulls",
    type: '"gap" | "connect" | "zero"',
    default: '"gap"',
    description:
      "How to treat a point with a missing edge. A corridor cannot be anchored where one of its edges is missing, so all three answers break the band.",
  },
  {
    name: "Chart.RangeArea · yFieldAxis",
    type: '"left" | "right"',
    default: '"left"',
    description:
      "Which value axis the corridor is measured on. A series that asks for the right hand gets a right scale whether or not anyone draws it, and the left axis is left with the series that stayed.",
  },
  {
    name: "Chart.RangeArea · maxDataPoints",
    type: "number",
    description:
      "A budget for plotted points. Above it the rows are thinned by a stride, and the last row is kept whatever the budget says.",
  },
  {
    name: "Chart.RangeArea · fillStyle",
    type: '"flat" | "gradient"',
    default: '"gradient"',
    description:
      "A flat colour at an opacity, or the same colour fading to nothing across the plot.",
  },
  {
    name: "Chart.RangeArea · fillColor",
    type: "string",
    description:
      "The band's colour, when it should not be the series colour it is drawn with.",
  },
  {
    name: "Chart.RangeArea · fillOpacity",
    type: "number",
    default: "0.4",
    description:
      "How solid the band is: the opacity itself when flat, the starting stop when a gradient. Zero leaves no band at all.",
  },
  {
    name: "Chart.RangeArea · fillDirection",
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "Which way a gradient fades, across the plot area rather than across the corridor.",
  },
  {
    name: "Chart.RangeArea · animation",
    type: "ChartAnimation",
    description:
      "This series' own entrance, over the chart's.",
  },
];

export const RANGE_AXIS_TABLE: PropDoc[] = [
  {
    name: "Chart.XAxis · grid",
    type: "boolean",
    default: "true",
    description:
      "Gridlines across the plot from this axis. A categorical field prints one label per row and no vertical lines at all.",
  },
  {
    name: "Chart.XAxis · gridDash",
    type: '"solid" | "dashed"',
    default: '"solid"',
    description:
      "The dashed treatment of those lines, the kit's own four-three pattern.",
  },
  {
    name: "Chart.XAxis · tickCount",
    type: "number",
    default: "5",
    description:
      "How many labels to ask the scale for. It answers with a nice set, which is not always that many.",
  },
  {
    name: "Chart.XAxis · axisLine",
    type: "boolean",
    default: "true",
    description:
      "false leaves the axis' own rule out and keeps its labels. Both axes answer it, so the stage turns the two lines off together.",
  },
  {
    name: "Chart.YAxis · grid",
    type: "boolean",
    default: "true",
    description:
      "The horizontal lines the corridor is read against.",
  },
  {
    name: "Chart.YAxis · gridOpacity",
    type: "number",
    default: "1",
    description:
      "How faint those lines are, 0 to 1. The axis' own baseline is not faded with them.",
  },
  {
    name: "Chart.YAxis · tickCount",
    type: "number",
    default: "5",
    description:
      "How many values to print down the axis. The scale rounds the answer.",
  },
  {
    name: "Chart.YAxis · label",
    type: "string",
    description:
      "The unit printed along the axis, rotated out of the tick text. There is no default: no caller, no unit.",
  },
  {
    name: "Chart.YAxis · format",
    type: "(tick: number) => string",
    description:
      "Replaces the tick text wholesale. Without it the numbers are the kit's own compact form, with no unit and no thousands separator.",
  },
  {
    name: "Chart.YAxis · axis",
    type: '"left" | "right"',
    default: '"left"',
    description:
      "Which side the axis prints on. The scale itself exists as soon as a series asks to be measured there; this child decides whether anybody is told.",
  },
  {
    name: "Chart.Legend · position",
    type: '"top" | "bottom"',
    default: '"top"',
    description:
      "Which edge of the box the chips are pinned to.",
  },
  {
    name: "Chart.Tooltip · mode",
    type: '"shared" | "follow" | "crosshair"',
    default: '"shared"',
    description:
      "How the card follows the pointer. Every mode reports the same corridor: the low and the high, joined.",
  },
  {
    name: "Chart.Tooltip · itemFormat",
    type: "(value, name) => string",
    description:
      "The text of a tooltip row. Given, it replaces the two-number form the corridor would otherwise print.",
  },
  {
    name: "Chart.AxisBadges · mode",
    type: '"hover" | "endpoints" | "both"',
    default: '"hover"',
    description:
      "When the pills beside the value axis exist at all. Endpoints keeps one pinned with the last finite upper edge of the series; there is no format prop to hand it.",
  },
  {
    name: "Chart.Title · title",
    type: "string",
    description:
      "The heading above the plot, and the plot's accessible name.",
  },
  {
    name: "Chart.Title · subtitle",
    type: "string",
    description:
      "The line under the heading. The caller writes it; the kit has no words of its own for the renderer.",
  },
];

// ── Excerpts ─────────────────────────────────────────────────────────────────
// Lines quoted from the kit, printed as they are in the file.

export interface RangeExcerpt {
  /** Where the reader should look, in the kit's own terms. */
  readonly from: string;
  readonly filename: string;
  readonly code: string;
}

const SERIES_FILE = "react/src/components/chart/react/series/RangeAreaSeries.tsx";
const UTILS_FILE = "react/src/components/chart/react/series-utils.ts";
const GEOMETRY_FILE = "react/src/components/chart/engine/series/rangeArea.ts";
const FILL_FILE = "react/src/components/chart/react/series/AreaFill.tsx";
const LEGEND_FILE = "react/src/components/chart/react/features/Legend.tsx";
const TOOLTIP_FILE = "react/src/components/chart/react/features/Tooltip.tsx";

export const RANGE_SERIES_EXCERPTS: RangeExcerpt[] = [
  {
    from: "the two edge fields, and the names they fall back to",
    filename: UTILS_FILE,
    code: [
      "·· const minField = rp.minYField ?? \"min\";",
      "·· const maxField = rp.maxYField ?? \"max\";",
    ].join("\n"),
  },
  {
    from: "the defaults the rest of the corridor answers to",
    filename: UTILS_FILE,
    code: [
      "·· curve: rp.curve ?? \"linear\",",
      "·· rangeShowEdges: rp.showEdges ?? true,",
      "·· rangeEdgeStrokeWidth: rp.edgeStrokeWidth ?? 2,",
      "·· connectNulls: rp.connectNulls ?? \"gap\",",
      "·· yFieldAxis: rp.yFieldAxis ?? \"left\",",
    ].join("\n"),
  },
  {
    from: "the fill's own defaults, and the opacity that decides whether it exists",
    filename: UTILS_FILE,
    code: [
      "·· fillStyle: rp.fillStyle ?? \"gradient\",",
      "·· fillColor: rp.fillColor,",
      "·· fillOpacity: rp.fillOpacity ?? 0.4,",
      "·· fillDirection: rp.fillDirection ?? \"vertical\",",
    ].join("\n"),
  },
  {
    from: "a point only exists when both edges do",
    filename: SERIES_FILE,
    code: [
      "··       const missingMin =",
      "··         rawMin == null || !Number.isFinite(rawMin as number);",
      "··       const missingMax =",
      "··         rawMax == null || !Number.isFinite(rawMax as number);",
    ].join("\n"),
  },
  {
    from: "the budget that thins the rows, stride by stride",
    filename: SERIES_FILE,
    code: [
      "··       if (d.maxDataPoints && points.length > d.maxDataPoints) {",
      "··         points = decimate(points, d.maxDataPoints);",
      "··       }",
    ].join("\n"),
  },
  {
    from: "the spec the band is painted from",
    filename: SERIES_FILE,
    code: [
      "··       if (fillOpacity > 0) {",
      "··         const base =",
      "··           colorObj !== null",
      "··             ? colorObj.stops[0]?.color ?? seriesColor",
      "··             : seriesColor;",
      "··         fillSpec = {",
      "··           style: d.fillStyle ?? \"gradient\",",
      "··           color: d.fillColor ?? base,",
      "··           opacity: fillOpacity,",
      "··           direction: d.fillDirection ?? \"vertical\",",
      "··         };",
      "··       }",
    ].join("\n"),
  },
  {
    from: "the band, then the two edges, all inside the reveal's clip",
    filename: SERIES_FILE,
    code: [
      "··       <g clipPath={`url(#${clipId})`}>",
      "··         {spec && g.bandPath && (",
      "··           <path",
      "··             d={g.bandPath}",
      "··             fill={spec.style === \"gradient\" ? `url(#${fillGradId})` : spec.color}",
      "··           <path",
      "··             d={g.upperPath}",
      "··             fill=\"none\"",
      "··             stroke={seriesColor}",
      "··             strokeWidth={edgeStrokeWidth}",
    ].join("\n"),
  },
  {
    from: "the dots the pointer raises on both edges",
    filename: SERIES_FILE,
    code: [
      "··       <g pointerEvents=\"none\">",
      "··           <circle",
      "··             cx={hover!.x}",
      "··             cy={hoverDots.yLo}",
      "··             r={3.5}",
      "··             fill={seriesColor}",
      "··             stroke={theme.crosshairColor}",
    ].join("\n"),
  },
  {
    from: "one flag for two entrances: what rises, what fades",
    filename: SERIES_FILE,
    code: [
      "··   const full = entrance && (animType === \"fade\" || animType === \"sweep\");",
      "··   const g = entrance",
      "··     ? full",
      "··       ? final",
      "··       : entranceFrame(final, animationsDisabled ? 1 : progress, baselineY, curve)",
      "··     : frameRangeAreaGeometry(final, prev, progress, curve);",
    ].join("\n"),
  },
  {
    from: "a missing edge is a gap whatever connectNulls says",
    filename: GEOMETRY_FILE,
    code: [
      "··  * How to treat missing edges. Range areas only support \"gap\" semantics",
      "··  * (a band can't be anchored where either edge is missing); \"connect\"",
      "··  * and \"zero\" fall back to gaps.",
      "·· function isMissing(v: number | null): v is null {",
      "··   return v === null || v === undefined || Number.isNaN(v as number);",
      "·· }",
      "··   for (const p of points) {",
      "··     const missing = isMissing(p.yMin) || isMissing(p.yMax);",
      "··     if (missing) {",
      "··       bandPts.push({ x: p.x, y0: 0, y1: 0, gap: true });",
      "··       upperPts.push({ x: p.x, y: 0, gap: true });",
      "··       lowerPts.push({ x: p.x, y: 0, gap: true });",
      "··       continue;",
      "··     }",
    ].join("\n"),
  },
  {
    from: "the gradient, which spans the plot rather than the corridor",
    filename: FILL_FILE,
    code: [
      "··       <linearGradient",
      "··         id={id}",
      "··         x1={vertical ? 0 : area.x}",
      "··         y1={vertical ? area.y : 0}",
      "··         x2={vertical ? 0 : area.x + area.width}",
      "··         y2={vertical ? area.y + area.height : 0}",
      "··         gradientUnits=\"userSpaceOnUse\"",
      "··       >",
      "··       <stop offset=\"0\" stopColor={spec.color} stopOpacity={spec.opacity} />",
      "··       <stop offset=\"1\" stopColor={spec.color} stopOpacity={0} />",
    ].join("\n"),
  },
  {
    from: "the chip's swatch, which follows the fill rather than the series kind",
    filename: LEGEND_FILE,
    code: [
      "··     else if (d.type === \"candlestick\") swatch = \"candle\";",
      "··     else if (d.fillOpacity) swatch = \"area\";",
      "··     else swatch = \"line\";",
    ].join("\n"),
  },
  {
    from: "the two numbers a corridor reports, joined",
    filename: TOOLTIP_FILE,
    code: [
      "··                   {props.itemFormat",
      "··                     ? props.itemFormat(it.value, it.name ?? \"\")",
      "··                     : it.valueMax !== undefined",
      "··                       ? `${formatSI(it.value)}–${formatSI(it.valueMax)}`",
      "··                       : formatSI(it.value)}",
    ].join("\n"),
  },
];

export const RANGE_ROOT_EXCERPTS: RangeExcerpt[] = [
  {
    from: "the value axis is built from both edges of every day",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: [
      "··     if (d.type === \"rangeArea\" && d.rangeMinAccessor && d.rangeMaxAccessor) {",
      "··       // Bands span min→max per point (like candles span low→high).",
      "··       const lo = d.rangeMinAccessor(d.data[i], i);",
      "··       const hi = d.rangeMaxAccessor(d.data[i], i);",
      "··       for (const v of [lo, hi]) {",
      "··         if (v === null || v === undefined || !Number.isFinite(v as number))",
      "··           continue;",
    ].join("\n"),
  },
  {
    from: "a day with one edge missing is not the day the pointer snaps to",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: [
      "··               const lo = d.rangeMinAccessor(d.data[i], i);",
      "··               const hi = d.rangeMaxAccessor(d.data[i], i);",
      "··               if (",
      "··                 lo === null ||",
      "··                 hi === null ||",
      "··                 !Number.isFinite(lo as number) ||",
      "··               )",
      "··                 continue;",
    ].join("\n"),
  },
  {
    from: "the axis badge reads the upper edge of the last point",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: [
      "··         const v =",
      "··           d.type === \"candlestick\"",
      "··             ? d.closeAccessor?.(d.data[i], i)",
      "··             : d.type === \"rangeArea\"",
      "··               ? d.rangeMaxAccessor?.(d.data[i], i)",
      "··               : d.yAccessor?.(d.data[i], i);",
    ].join("\n"),
  },
  {
    from: "the one place a corridor asks which scale to be drawn on",
    filename: "react/src/components/chart/react/series-common.ts",
    code: [
      "··   return d.yFieldAxis === \"right\" && ctx.rightYScale",
      "··     ? ctx.rightYScale",
      "··     : (ctx.yScale as ContinuousScale | null);",
    ].join("\n"),
  },
  {
    from: "who decides that a right-hand scale exists at all",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: [
      "··   const needsRightYAxis =",
      "··     summary.yAxisRight || cartesianSeries.some((d) => d.yFieldAxis === \"right\");",
      "··   const rightSeries = useMemo(",
      "··     () => cartesianSeries.filter((d) => d.yFieldAxis === \"right\"),",
      "··     [cartesianSeries],",
      "··   );",
      "··     if (!needsRightYAxis || rightSeries.length === 0) return null;",
    ].join("\n"),
  },
  {
    from: "the domain the left axis is left with, and the number it answers with",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: [
      "··   const leftYDomain = useMemo(",
      "··     () =>",
      "··       computeYDomain(",
      "··         cartesianSeries.filter((d) => d.yFieldAxis !== \"right\"),",
      "··         hiddenIds,",
      "··         summary.yAxisLeft.domain,",
      "··       ),",
      "··   if (visible.length === 0) return [0, 1];",
    ].join("\n"),
  },
];

// ── Internationalization ─────────────────────────────────────────────────────
// Which English the chart writes itself, and which English belongs to the page.

export const RANGE_TRANSLATED_BY_CALLER: readonly string[] = [
  "the day labels — Mar 03 and the rest are strings in the reader's own rows",
  "the series name, which the page passes and the legend chip and tooltip row repeat",
  "the title and subtitle, which the page composes",
  "the unit along the value axis, which exists only if someone writes it as a label prop",
  "the tick text, whenever a format function is supplied for it",
  "the tooltip row, whenever an itemFormat is supplied for it",
];

export const RANGE_ENGLISH_ONLY: readonly string[] = [
  "the corridor's own tooltip text, which is two numbers joined by an en dash and nothing else",
  "the compact SI text on the value-axis ticks, when no format is supplied",
  "the axis badge, which prints the same rounded number as the upper edge and has no format prop either",
  "No data, the empty-state line",
  "Chart failed to render, the built-in error line",
];

export const RANGE_NEVER_IN_CATALOG =
  "No range, band, corridor or envelope namespace exists in the built-in catalog, and the series itself asks for nothing: it draws no words. The only key this chart can ever reach belongs to the spinner three levels up, and it is a shared one.";

// ── Panel hint ───────────────────────────────────────────────────────────────

export const HINT_LEAD =
  "Each sentence below the chart is read back off the DOM the kit painted, not from the control state above: the band path and its fill, the two edge strokes, the gradient's own stops and the axes' tick labels.";

export const HINT_BAND =
  "The corridor is one closed path between the two edges, each smoothed on its own by the curve, with the two edges stroked over it in the series colour — three shapes, drawn inside the group the reveal clips.";

export const HINT_FLAT =
  "A flat band is that path painted in one colour with an opacity on the path itself; a gradient paints the same path with a reference to a gradient whose stops run from this opacity down to nothing, across the plot rather than across the corridor.";

export const HINT_NOBAND =
  "An opacity of nothing is not a transparent band. The band is the only shape the opacity gates, so what is left on the screen is the two edges on their own — and the legend chip notices: its swatch is drawn as a line, because the swatch follows the fill rather than the kind of series it stands for.";

export const HINT_EDGES =
  "The two edges are stroked in the series colour with round joins and round caps, whatever the fill is doing. Take them out and the corridor is the fill alone, which is the one case where a colour nobody can see is a real problem.";

export const HINT_GAP =
  "A day exists as a point only when both of its edges are numbers. The missing one becomes a gap in all three shapes at once, which is why the band comes back as two subpaths and the edge as two runs — and why it is not the day the pointer snaps to, the tooltip having nothing to say about a corridor with one side missing.";

export const HINT_POINTS =
  "The point budget is a stride, not a scissors: every nth row is kept and the last row is kept whatever the count says, so the drawn series can come out one point over the number you asked for.";

export const HINT_NAME =
  "One chip for one corridor. The name on it is the one the page passed, and the swatch is painted in the series colour — the same colour the two edges are stroked with, so the chip is a legend and a colour sample at once.";

export const HINT_VALUES =
  "The pointer snaps to the nearest day by its x, and the row it prints is the low and the high joined by an en dash — no word, no unit, and an itemFormat replaces both numbers at once.";

export const HINT_BADGE =
  "The pill beside the value axis is not the card's other half. It walks back from the last row until it finds a finite upper edge, prints that one number rounded to a decimal by the component itself, and is pinned outside the plot with a physical left; the card prints two numbers, and the low never appears on the axis.";

export const HINT_AXES =
  "With day labels along the bottom the x axis prints one label per row at the centre of its band and draws no vertical gridlines at all; the only gridlines in the picture are the y axis's. Both edges of every day are what the value axis is scaled to, so the axis reaches a little past the coldest night and the warmest afternoon.";

export const HINT_LOADING =
  "The skeleton is the chart's absence, aria-hidden and all — and it takes the title and the legend out with it, so there is not even a chip to press. The spinner and progress kinds leave the corridor painted under a Loader that does have role=\"status\": the progress one stays empty until a title and a message are passed to it, the spinner one arrives carrying the kit's own translated word on the ring.";

/** The catalog key the loading spinner's ring is labelled with. */
export const SPINNER_LOADING_KEY = "kit.spinner.loading";

export const HINT_ACCESSORS =
  "The same fourteen days under two shorter names, which is the only way the two edge accessors ever appear in an example: left out, they are read as min and max — and a column the rows do not have is read as undefined, which every point fails the both-edges test on, so the corridor simply is not drawn.";

export const HINT_RIGHT =
  "Asking for the right-hand scale does not need a right-hand axis: the root builds one as soon as a series says it is measured there, so the corridor moves across and the left axis goes on printing the domain it has been left with — zero to one, the answer it gives when no series is measured on it.";
