/**
 * Everything the Radar playground, its stage and its tests agree on: the eight axes the
 * polygons are drawn on, the words the stage writes back after reading the DOM, the prop
 * tables and the source excerpts the page prints.
 *
 * Two rules hold the file honest. Nothing here cites a line number — a reader follows a
 * claim by opening the file, not by following a coordinate. And every number a test
 * asserts is a number the kit itself produced in the browser, from rows written down
 * here rather than generated.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Stage wiring ─────────────────────────────────────────────────────────────

export const STAGE_ATTR = "data-radar-stage";

/** The read-back lines under the chart, one per aspect the tests pin. */
export const AXES_REPORT_ATTR = "data-radar-axes-report";
export const POLY_REPORT_ATTR = "data-radar-poly-report";
export const GRID_REPORT_ATTR = "data-radar-grid-report";
export const MARKER_REPORT_ATTR = "data-radar-marker-report";
export const LEGEND_REPORT_ATTR = "data-radar-legend-report";
export const POINTER_REPORT_ATTR = "data-radar-pointer-report";
export const PANEL_HINT_ATTR = "data-radar-panel-hint";
export const PLOT_REPORT_ATTR = "data-radar-plot-report";

/** The plot element, whichever renderer is painting. */
export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
/** The layer the root paints the rings, the spokes and both sets of labels into. */
export const GRID_LAYER_SELECTOR = "[data-chart-layer='radar-grid']";
/** One polygon, its outline and its vertex dots. */
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
/** What `loading` puts in the chart's place. */
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
/** The legend chip, which reports whether its polygon is showing. */
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
/** The card the pointer raises over the snapped axis. */
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
/** The invisible rect the svg painter puts over the plot to catch the pointer. */
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";

// ── Scraping the shapes the kit drew ─────────────────────────────────────────
// A radar polygon is a filled path, an outlined path and a row of vertex dots, and the
// two paths share a `d` — so the only thing that tells them apart is the fill. The grid
// layer holds `rings` closed paths, one spoke per axis and two sets of text.

/** The polygon's shapes inside one series group. */
export interface PolygonShapes {
  /** The path drawn with a fill: the polygon itself. Null when the fill is off. */
  polygon: Element | null;
  /** The path drawn with `fill="none"`: the outline that traces the polygon. */
  outline: Element | null;
  /** The vertex dots, which the kit draws one per answered axis. */
  markers: Element[];
  /** The dot the pointer leaves behind, painted only while something is hovered. */
  hoverDots: Element[];
  /** The goal dot, which is the circle inside the pointer-transparent group. */
  goal: Element | null;
  /** The word printed beside the goal dot, if any. */
  goalText: string;
  /** Whether the goal dot and its word are wrapped in a pointer-transparent group. */
  goalWrapped: boolean;
}

/**
 * Read one `g[data-chart-series]` apart into the shapes it holds. The three kinds of circle
 * are told apart by where they sit rather than by their radius: the goal dot is the one the
 * kit wraps in a group that takes no pointers, the hover dot carries that property on itself,
 * and everything else is a vertex the polygon passed through.
 */
export function polygonShapes(group: Element | null): PolygonShapes {
  const paths = Array.from(group?.querySelectorAll("path") ?? []);
  const circles = Array.from(group?.querySelectorAll("circle") ?? []);
  const holder = group?.querySelector('g[pointer-events="none"]') ?? null;
  const goal = holder ? (holder.querySelector("circle") ?? null) : null;
  const hoverDots = circles.filter(
    (node) => node.getAttribute("pointer-events") === "none",
  );
  const markers = circles.filter((node) => node !== goal && !hoverDots.includes(node));
  return {
    polygon: paths.find((node) => node.getAttribute("fill") !== "none") ?? null,
    outline: paths.find((node) => node.getAttribute("fill") === "none") ?? null,
    markers,
    hoverDots,
    goal,
    goalText: (holder?.querySelector("text")?.textContent ?? "").trim(),
    goalWrapped: !!goal && holder?.getAttribute("pointer-events") === "none",
  };
}

/** The grid layer's rings, spokes and both sets of labels. */
export interface GridShapes {
  rings: Element[];
  spokes: Element[];
  ringTicks: string[];
  axisNames: string[];
}

/** Read the grid layer apart. A missing layer is an empty grid, which is its own answer. */
export function gridShapes(root: Element | null): GridShapes {
  const layer = root?.querySelector(GRID_LAYER_SELECTOR) ?? null;
  return {
    rings: Array.from(layer?.querySelectorAll("path") ?? []),
    spokes: Array.from(layer?.querySelectorAll("line") ?? []),
    ringTicks: Array.from(layer?.querySelectorAll("text[font-size='10']") ?? []).map(
      (node) => (node.textContent ?? "").trim(),
    ),
    axisNames: Array.from(layer?.querySelectorAll("text[font-size='11']") ?? [])
      .map((node) => (node.textContent ?? "").trim())
      .filter((text) => !/^\d/.test(text)),
  };
}

/** How many separate runs a `d` is made of. */
export function subpathsOf(path: Element | null): number {
  const d = path?.getAttribute("d") ?? "";
  return d ? d.split("M").length - 1 : 0;
}

/** Whether a `d` ends closed, which is the kit's answer to "every axis answered". */
export function closedOf(path: Element | null): boolean {
  return (path?.getAttribute("d") ?? "").trim().endsWith("Z");
}

/** The straight runs a closed polygon is made of, counting the closing edge too. */
export function edgesOf(path: Element | null): number {
  const d = (path?.getAttribute("d") ?? "").replace(/Z$/, "");
  return d ? d.split(/L|M/).length - 1 : 0;
}

// ── The words the stage and the tests share ──────────────────────────────────

export const CHART_TITLE = "Enterprise readiness";
export const SUBTITLE_SVG = "SVG renderer";
export const SUBTITLE_CANVAS = "Canvas renderer";
export const STAGE_ARIA_LABEL = "Playground chart";

export const LAUNCH_NAME = "Launch build";
export const TARGET_NAME = "Target bar";
export const BENCHMARK_NAME = "Buyer benchmark";

/** The gate printed beside the target bar's dot. */
export const GOAL = 80;
export const GOAL_LABEL = `Launch-ready ≥ ${GOAL} pts`;

/** The axis whose value the playground takes away to show what a gap does. */
export const HOLE_AXIS = "RPO drills";
/** The single axis left answered when the playground shows a lone vertex. */
export const LONE_AXIS = "Admin guardrails";
/** The axis whose benchmark value the playground pushes past the outer ring. */
export const OVER_AXIS = "Support SLA";
export const OVER_VALUE = 130;

/** The theme's own colours, which is what the polygons are painted with. */
export const VIOLET = "violet";
export const VIOLET_HEX = "#8b5cf6";
export const TEAL = "teal";
export const TEAL_HEX = "#14b8a6";
export const AMBER = "amber";
export const AMBER_HEX = "#f59e0b";
export const UNKNOWN_TONE = "periwinkle";

// ── The rows the chart is drawn from ─────────────────────────────────────────
// Eight axes, 0–100 points, three answers per axis. The same eight rows the shipped
// "Enterprise readiness gaps" example draws, so the playground and the example under it
// are talking about the same audit.

export interface ReadinessRow {
  axis: string;
  launch: number | null;
  target: number | null;
  benchmark: number | null;
}

export const READINESS: ReadinessRow[] = [
  { axis: "SSO", launch: 88, target: 97, benchmark: 95 },
  { axis: "Data residency", launch: 78, target: 93, benchmark: 88 },
  { axis: "Audit exports", launch: 82, target: 95, benchmark: 97 },
  { axis: "Key rotation", launch: 55, target: 88, benchmark: 75 },
  { axis: "RPO drills", launch: 48, target: 90, benchmark: 62 },
  { axis: "Admin guardrails", launch: 58, target: 85, benchmark: 78 },
  { axis: "Procurement", launch: 72, target: 88, benchmark: 92 },
  { axis: "Support SLA", launch: 76, target: 90, benchmark: 85 },
];

/** Rows whose answers carry two-letter names, for the accessor lever. */
export interface ShortRow {
  a: string;
  l: number | null;
  t: number | null;
  b: number | null;
}

export const SHORT_READINESS: ShortRow[] = READINESS.map((row) => ({
  a: row.axis,
  l: row.launch,
  t: row.target,
  b: row.benchmark,
}));

/** One audit answer missing: the polygon stops short and never closes. */
export const HOLED_READINESS: ReadinessRow[] = READINESS.map((row) =>
  row.axis === HOLE_AXIS ? { ...row, launch: null } : row,
);

export const SHORT_HOLED_READINESS: ShortRow[] = HOLED_READINESS.map((row) => ({
  a: row.axis,
  l: row.launch,
  t: row.target,
  b: row.benchmark,
}));

/** Only one answer left: a vertex the polygon cannot reach, and nothing to join it to. */
export const LONE_READINESS: ReadinessRow[] = READINESS.map((row) =>
  row.axis === LONE_AXIS ? { ...row, target: null, benchmark: null } : { ...row, launch: null },
);

export const SHORT_LONE_READINESS: ShortRow[] = LONE_READINESS.map((row) => ({
  a: row.axis,
  l: row.launch,
  t: row.target,
  b: row.benchmark,
}));

/** Two axes: not a polygon, and the kit says so by drawing nothing. */
export const TWO_AXIS_READINESS: ReadinessRow[] = READINESS.slice(0, 2);

export const SHORT_TWO_AXIS_READINESS: ShortRow[] = TWO_AXIS_READINESS.map((row) => ({
  a: row.axis,
  l: row.launch,
  t: row.target,
  b: row.benchmark,
}));

/** One answer past the outer ring, which the kit pins to the rim rather than outside it. */
export const OVER_READINESS: ReadinessRow[] = READINESS.map((row) =>
  row.axis === OVER_AXIS ? { ...row, benchmark: OVER_VALUE } : row,
);

export const SHORT_OVER_READINESS: ShortRow[] = OVER_READINESS.map((row) => ({
  a: row.axis,
  l: row.launch,
  t: row.target,
  b: row.benchmark,
}));

/** A ninth axis only the first polygon knows about, which every polygon gets anyway. */
export const EXTRA_AXIS_ROW: ReadinessRow = {
  axis: "Escrow",
  launch: 64,
  target: null,
  benchmark: null,
};

export const EXTRA_READINESS: ReadinessRow[] = [...READINESS, EXTRA_AXIS_ROW];

export const SHORT_EXTRA_READINESS: ShortRow[] = EXTRA_READINESS.map((row) => ({
  a: row.axis,
  l: row.launch,
  t: row.target,
  b: row.benchmark,
}));

/**
 * The two shapes a row arrives in: the audit written out, and the same audit under the
 * two-letter names the caller's rows really carry. Every reading helper below takes either.
 */
export type AnyRow = ReadinessRow | ShortRow;

const shortOf = (row: AnyRow): row is ShortRow => "a" in row;

export const axisOf = (row: AnyRow): string => (shortOf(row) ? row.a : row.axis);
export const launchOf = (row: AnyRow): number | null => (shortOf(row) ? row.l : row.launch);
export const targetOf = (row: AnyRow): number | null => (shortOf(row) ? row.t : row.target);
export const benchmarkOf = (row: AnyRow): number | null =>
  shortOf(row) ? row.b : row.benchmark;

/** Every answer on one row, in the order the polygons were registered. */
export const answersOf = (row: AnyRow): (number | null)[] => [
  launchOf(row),
  targetOf(row),
  benchmarkOf(row),
];

// ── Numbers the tests read out of those rows rather than typing in ───────────

export const AXIS_NAMES: string[] = READINESS.map((row) => row.axis);

export const dayNamed = (rows: AnyRow[], axis: string): AnyRow => {
  const found = rows.find((row) => axisOf(row) === axis);
  if (!found) throw new Error(`no axis "${axis}"`);
  return found;
};

/** The biggest answer across every polygon, which is what the outer ring is set by. */
export function highestAnswer(rows: AnyRow[]): number {
  let max = 0;
  for (const row of rows) {
    for (const value of answersOf(row)) {
      if (typeof value === "number" && Number.isFinite(value)) max = Math.max(max, value);
    }
  }
  return max;
}

/** The weakest launch answer, which is the axis the audit is really about. */
export function weakestLaunchAxis(rows: AnyRow[]): string {
  let weakest = axisOf(rows[0]);
  let low = Number.POSITIVE_INFINITY;
  for (const row of rows) {
    const value = launchOf(row);
    if (typeof value === "number" && value < low) {
      low = value;
      weakest = axisOf(row);
    }
  }
  return weakest;
}

export function weakestLaunchValue(rows: AnyRow[]): number {
  return launchOf(dayNamed(rows, weakestLaunchAxis(rows))) ?? Number.NaN;
}

/** The widest gap between what shipped and what was promised. */
export function widestGapAxis(rows: AnyRow[]): string {
  let widest = axisOf(rows[0]);
  let gap = -1;
  for (const row of rows) {
    const launch = launchOf(row);
    const target = targetOf(row);
    if (typeof launch !== "number" || typeof target !== "number") continue;
    const here = target - launch;
    if (here > gap) {
      gap = here;
      widest = axisOf(row);
    }
  }
  return widest;
}

export function widestGapValue(rows: AnyRow[]): number {
  const row = dayNamed(rows, widestGapAxis(rows));
  return (targetOf(row) ?? 0) - (launchOf(row) ?? 0);
}

/** The ring labels the kit prints when nobody gives it a format, in axis order. */
export function ringTicksOf(domainMax: number, rings: number): string[] {
  const out: string[] = [];
  for (let k = 1; k <= rings; k++) {
    const value = (domainMax * k) / rings;
    out.push(String(Math.round(value * 10) / 10));
  }
  return out;
}

/** The kit's own nice outer ring: the first round step whose `rings` multiple covers `max`. */
export function niceRadarMaxOf(max: number, rings: number): number {
  if (!Number.isFinite(max) || max <= 0) return rings;
  const raw = max / rings;
  const pow = 10 ** Math.floor(Math.log10(raw));
  for (const c of [1, 2, 2.5, 5, 10]) {
    const step = c * pow;
    if (step * rings >= max) return step * rings;
  }
  return 10 * pow * rings;
}

/**
 * The line the stage prints under the chart naming the axes it can see. The list is the
 * first polygon's rows whatever the other two say, which is the rule the kit runs on.
 */
export function axesReportLine(rows: AnyRow[]): string {
  const names = rows.map((row) => axisOf(row));
  return `${names.length} axes from ${names[0]} round to ${names[names.length - 1]}`;
}

// ── Prop tables ──────────────────────────────────────────────────────────────
// Every row below is a member of the interface the kit declares, checked by
// `radarSnippet.test.ts` against the source: no row for a prop that does not exist, no
// existing prop left undocumented, and the documented default is the kit's own.

/** `<Chart.Svg>` / `<Chart.Canvas>` — what the playground actually sets. */
export const RADAR_ROOT_TABLE: PropDoc[] = [
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the polar space is cut out of. The radius is half the shorter side less a margin, so a wide box buys nothing: the rings stop at the top and bottom.",
  },
  {
    name: "Chart.Svg / Chart.Canvas",
    type: "component",
    description:
      "The painter. Both take the same children. The canvas one registers a draw function per polygon and paints axes, rings and spokes itself, which is why switching to it empties the document of shapes and leaves the legend standing.",
  },
  {
    name: "animation",
    type: "ChartAnimation | false",
    description:
      "The entrance. A radar's entrance scales every vertex out from the centre rather than sweeping sideways, so a half-finished polygon is a small polygon; with the fade kind it is a faint one at full size.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Asks for the built-in loader. With the default kind the polygon, the grid and the legend are all replaced by one pulsing placeholder; the other two kinds leave the chart painted underneath an overlay.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Which of the three loading answers the chart gets, and the only one of them that speaks a translated word. Under the skeleton kind the loader props are not merely hidden, they are never read.",
  },
  {
    name: "axes",
    type: "boolean",
    default: "true",
    description:
      "The cartesian chrome switch. A radar has no cartesian chrome to take away, so switching it off removes nothing visible and only reclaims the margins the axes would have reserved — which makes the rings larger.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The name put on the image the chart is, and it is read only when the chart has no title. A chart with a title ignores this prop whatever it says.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "How faint the other polygons go while a tooltip is up. Nothing dims while the pointer is elsewhere, which in a headless browser is always.",
  },
];

/** `<Chart.Radar>` — every member of `RadarSeriesProps`. */
export const RADAR_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "One row per axis, in the order the axes go round. The first polygon to register decides the order for all of them.",
  },
  {
    name: "axisField",
    type: "Accessor<T, string>",
    default: '"axis"',
    description:
      "The name printed outside each spoke. Read from the first polygon's rows only, and repeated names are counted once.",
  },
  {
    name: "valueYField",
    type: "Accessor<T, number | null | undefined>",
    description:
      "This polygon's answer on each axis, read row by row in the order the first polygon laid the axes out — by index, not by name. The declaration calls it required; the registry reads a column called value when it is absent.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The legend chip's word and the tooltip row's word. Left out, the chip falls back to the polygon's id, so an unnamed polygon is still a chip — it is just called series- and the position.",
  },
  {
    name: "id",
    type: "string",
    description:
      "The stable name the polygon is hidden and dimmed by. Left out, it is an index, which moves if a polygon is added before it.",
  },
  {
    name: "color",
    type: "ChartColor",
    description:
      "Outline, vertex dots, goal dot and fill together. A tone the theme does not know falls back to the palette rather than to nothing.",
  },
  {
    name: "lineDash",
    type: "number[]",
    description:
      "The dash pattern of the outline, and the one thing that tells a target bar from a measurement. The fill under it is not dashed.",
  },
  {
    name: "lineStrokeWidth",
    type: "number",
    default: "2",
    description: "The outline's weight in px.",
  },
  {
    name: "showMarkers",
    type: "boolean",
    default: "true",
    description:
      "A dot on every answered vertex. The dots are placed whether or not the outline reached them, so a lone vertex is a dot with nothing joining it.",
  },
  {
    name: "markerSize",
    type: "number",
    default: "3",
    description: "The radius of those dots in px.",
  },
  {
    name: "goal",
    type: "number",
    description:
      "A dot on the first axis at this height, on the twelve o'clock spoke whatever the data says. It is pinned inside the outer ring: an answer past the ring lands on the rim rather than outside it.",
  },
  {
    name: "goalLabel",
    type: "string",
    description:
      "The word printed beside that dot, ten pixels to the right and eighteen below, in the polygon's own colour.",
  },
  {
    name: "fillStyle",
    type: '"flat" | "gradient"',
    default: '"flat"',
    description:
      "A flat wash at the fill opacity, or a radial gradient that is transparent at the centre and the fill opacity at the rim — so the middle of the chart is the one place a polygon never colours.",
  },
  {
    name: "fillColor",
    type: "string",
    description: "The wash's colour, which is the outline's colour until someone says otherwise.",
  },
  {
    name: "fillOpacity",
    type: "number",
    default: "0.18",
    description:
      "How solid the wash is. At zero there is no wash at all, and the legend chip's swatch becomes a line and a dot, because the swatch is chosen by the fill rather than by the kind of chart.",
  },
  {
    name: "animation",
    type: "ChartAnimation",
    description:
      "This polygon's entrance, overriding the root's — including turning it off while the others still arrive.",
  },
];

/** `<Chart.RadarAxis>` — every member of `RadarAxisProps`. */
export const RADAR_AXIS_TABLE: PropDoc[] = [
  {
    name: "rings",
    type: "number",
    default: "4",
    description:
      "How many concentric polygons to draw, and how many steps to divide the outer ring into. The spokes are drawn once per axis regardless.",
  },
  {
    name: "domainMax",
    type: "number",
    description:
      "The value at the outer ring. Left out, the kit takes the biggest answer across every polygon — hidden ones included — and rounds it up to a step that divides the ring count, so the outer ring is never a ragged number.",
  },
  {
    name: "tickFormat",
    type: "(value: number) => string",
    description:
      "Replaces the ring labels wholesale. Left out, each label is its own value rounded to one decimal, with no unit and no separator anyone gets to choose.",
  },
  {
    name: "showAxisLabels",
    type: "boolean",
    default: "true",
    description:
      "The names outside the rim. Taken away, the spokes still point at their axes and only the reader is left to work out which is which.",
  },
  {
    name: "gridStyle",
    type: "GridStyle",
    default: '"solid"',
    description:
      "The ring and spoke stroke. Dashed is four on three off, dotted one on three off, and the two are drawn with the same answer so they always agree.",
  },
  {
    name: "gridWidth",
    type: "number",
    default: "1",
    description: "The weight of the grid, in px, for rings and spokes alike.",
  },
  {
    name: "gridColor",
    type: "string",
    description: "The colour of the grid, which is the theme's grid colour until someone names one.",
  },
  {
    name: "gridOpacity",
    type: "number",
    default: "1",
    description:
      "How solid the grid is. The spokes are drawn at 55% of it, so the rings are always the thing that survives a fade.",
  },
];

// ── The two rules the page reads straight out of the source ──────────────────

export interface RadarExcerpt {
  /** What the lines settle, in the page's own words. */
  from: string;
  /** The file the lines were copied out of, relative to the repository root. */
  filename: string;
  /** The lines, each marked with the two dots that say "quoted, not written". */
  code: string;
}

const SERIES_FILE = "react/src/components/chart/react/series/RadarSeries.tsx";
const UTILS_FILE = "react/src/components/chart/react/series-utils.ts";
const LEGEND_FILE = "react/src/components/chart/react/features/Legend.tsx";
const RADAR_AXIS_FILE = "react/src/components/chart/react/features/RadarAxis.tsx";
const ENGINE_FILE = "react/src/components/chart/engine/series/radar.ts";
const ROOT_FILE = "react/src/components/chart/react/ChartRoot.tsx";

/**
 * The lines the page quotes rather than paraphrases. Every one of them is checked, with
 * its whitespace removed and nothing else, against the file it claims to come from — by
 * `radarSnippet.test.ts`, which reads the same files from disk.
 */
export const RADAR_SERIES_EXCERPTS: RadarExcerpt[] = [
  {
    from: "what every polygon answers to when the caller says nothing",
    filename: SERIES_FILE,
    code: [
      "·· lineWidth = d.lineStrokeWidth ?? 2;",
      "·· markerSize = d.markerSize ?? 3;",
      "·· fillOpacity = d.fillOpacity ?? 0.18;",
      "·· fillStyle = d.fillStyle ?? \"flat\";",
      "·· fillColor = d.fillColor ?? seriesColor;",
    ].join("\n"),
  },
  {
    from: "the two conditions under which a wash is painted at all",
    filename: SERIES_FILE,
    code: [
      "·· const fillActive = fillOpacity > 0 && final !== null;",
      "·· if (final === null) return null;",
    ].join("\n"),
  },
  {
    from: "where the goal dot is put, whatever the data says",
    filename: SERIES_FILE,
    code: [
      "·· const r = Math.max(0, Math.min(1, goal / radar.domainMax)) * radar.R;",
      "·· const a = radarAngle(0, axisCount);",
    ].join("\n"),
  },
  {
    from: "the dash, which reaches the outline and nowhere else",
    filename: SERIES_FILE,
    code: ["·· strokeDasharray={lineDash?.join(\" \")}"].join("\n"),
  },
  {
    from: "what the registry writes for the props a caller leaves out",
    filename: UTILS_FILE,
    code: [
      "·· const axisField = rp.axisField ?? \"axis\";",
      "·· const valueField = rp.valueYField ?? \"value\";",
      "·· lineDash: rp.lineDash ?? null,",
      "·· lineStrokeWidth: rp.lineStrokeWidth ?? 2,",
      "·· radarShowMarkers: rp.showMarkers ?? true,",
      "·· markerSize: rp.markerSize ?? 3,",
      "·· radarGoal: rp.goal,",
      "·· radarGoalLabel: rp.goalLabel,",
    ].join("\n"),
  },
  {
    from: "the name a chip carries when the caller does not supply one",
    filename: UTILS_FILE,
    code: ["·· const id = (p.id as string | undefined) ?? `series-${index}`;"].join(
      "\n",
    ),
  },
  {
    from: "how a chip decides what its swatch looks like",
    filename: LEGEND_FILE,
    code: [
      "·· else if (d.fillOpacity) swatch = \"area\";",
      "·· else swatch = \"line\";",
      "·· name: d.name ?? d.id,",
    ].join("\n"),
  },
];

export const RADAR_ENGINE_EXCERPTS: RadarExcerpt[] = [
  {
    from: "where the first axis points, and where the rest follow",
    filename: ENGINE_FILE,
    code: ["·· return -Math.PI / 2 + (i * 2 * Math.PI) / n;"].join("\n"),
  },
  {
    from: "an answer past the outer ring is stopped at the ring",
    filename: ENGINE_FILE,
    code: [
      "·· const r = Math.max(0, Math.min(1, (v as number) / domainMax)) * R;",
    ].join("\n"),
  },
  {
    from: "when the polygon closes, and when it is left as runs",
    filename: ENGINE_FILE,
    code: [
      "·· if (byAxis.size === axisCount) {",
      "·· if (run.length >= 2) {",
      "·· hasGaps: points.length !== n,",
    ].join("\n"),
  },
  {
    from: "the labels that ride the twelve o\'clock spoke, seven pixels to its left",
    filename: ENGINE_FILE,
    code: [
      "·· x: cx - 7,",
      "·· text: format ? format(v) : String(Math.round(v * 10) / 10),",
    ].join("\n"),
  },
];

export const RADAR_ROOT_EXCERPTS: RadarExcerpt[] = [
  {
    from: "the only rule the kit enforces about a radar, enforced by silence",
    filename: ROOT_FILE,
    code: [
      "·· if (axes.length < 3) return null; // need ≥3 axes for a polygon",
    ].join("\n"),
  },
  {
    from: "every polygon sets the outer ring, the ones the legend hid included",
    filename: ROOT_FILE,
    code: [
      "·· for (const d of radarSeries) {",
      "·· const v = d.radarAccessor?.(d.data[i], i);",
      "·· max = Math.max(max, v as number);",
      "·· domainMax = niceRadarMax(max, rings);",
    ].join("\n"),
  },
  {
    from: "how large the rings are allowed to be in the box they were given",
    filename: ROOT_FILE,
    code: [
      "·· const R = Math.max(10, Math.min(area.width, area.height) / 2 - 48);",
    ].join("\n"),
  },
  {
    from: "the spokes are the rings at a fraction nobody can tune",
    filename: ROOT_FILE,
    code: ["·· opacity={0.55 * radarGridSpec.opacity}"].join("\n"),
  },
  {
    from: "how far outside the rim the axis names are put",
    filename: ROOT_FILE,
    code: ["·· const lx = radarGrid.cx + (radarGrid.R + 14) * cos;"].join("\n"),
  },
  {
    from: "how far the pointer may stray from a spoke and still be taken for it",
    filename: ROOT_FILE,
    code: ["·· if (Math.hypot(dx, dy) > R * 1.15) return null;"].join("\n"),
  },
  {
    from: "the element that configures the grid and paints none of it",
    filename: RADAR_AXIS_FILE,
    code: [
      "·· export function RadarAxis(_props: RadarAxisProps = {}) {",
      "·· return null;",
      "·· }",
    ].join("\n"),
  },
];

// ── Internationalization ─────────────────────────────────────────────────────

/** Words the page claims the caller owns. */
export const RADAR_TRANSLATED_BY_CALLER: string[] = [
  "The axis names round the rim are rows of the caller's data.",
  "The polygon names on the chips are the caller's `name` props.",
  "The ring labels are whatever the caller's `tickFormat` returns.",
  "The goal word is the caller's `goalLabel`.",
  "The title and subtitle are the caller's `Chart.Title` children.",
];

/** Words the page claims are the kit's own English, not the catalog's. */
export const RADAR_ENGLISH_ONLY: string[] = [
  "An unnamed polygon’s chip is named for its id, which the kit makes from the word series and the polygon’s position.",
  "The name of a row whose axis field comes back empty is its index, in place of a name.",
  "A ring label nobody formats is its own number rounded to a decimal.",
  "The empty chart says No data.",
  "The failed chart says Chart failed to render.",
];

/** The one sentence a locale can change under this chart. */
export const RADAR_NEVER_IN_CATALOG =
  "A radar writes no sentence of its own that a locale could translate. The only key this chart can ever reach belongs to the spinner three levels up, and it is a shared one.";

/** The loading ring's word, which is the kit's and lives in the built-in catalog. */
export const SPINNER_LOADING_KEY = "kit.spinner.loading";

// ── The sentences under the chart ────────────────────────────────────────────

export const HINT_LEAD = "Everything said here was read out of the elements the kit painted just now.";
export const HINT_GRID =
  "The rings and the spokes are the root's, drawn once for the whole chart, and the spokes are fainter than the rings by a fixed fraction.";
export const HINT_AXES =
  "The axes are the rows of the first polygon, read once and deduplicated; everything else is measured against them.";
export const HINT_POLY =
  "One polygon is one closed path: it closes only when every axis was answered.";
export const HINT_NOFILL =
  "With the wash taken away nothing is filled, and the chip's swatch changes to a line and a dot because the swatch follows the fill, not the chart.";
export const HINT_GRADIENT =
  "A gradient wash is transparent at the centre and solid at the rim, so the middle of the chart stays empty however big the polygon is.";
export const HINT_MARKERS =
  "The vertex dots are placed per answered axis, whether or not the outline ever reached them.";
export const HINT_GOAL =
  "The goal dot sits on the twelve o'clock spoke at its own height, and the spokes belong to the grid rather than to the polygon it belongs to.";
export const HINT_GAP =
  "Where an answer is missing the polygon stops short and never closes, and the spokes keep pointing at the axis nobody answered.";
export const HINT_LONE =
  "A single answered axis between two gaps is a dot with nothing joining it: a run of one is not drawn at all.";
export const HINT_TWO =
  "Two axes are not a polygon, and the kit's answer is to draw no polygon, no rings and no spokes.";
export const HINT_OVER =
  "An answer past the outer ring is pinned to the rim rather than drawn outside it.";
export const HINT_EXTRA =
  "The axis list comes from the first polygon only, so an axis only another polygon knows is still drawn, with nobody answering it.";
export const HINT_ACCESSORS =
  "The rows are the same eight audits under two shorter names, read through the two accessors instead of by field name.";
export const HINT_LOADING =
  "Under the skeleton kind the rings, the polygons and the chips are all gone; the progress kind announces an empty region and the spinner arrives carrying the kit's own translated word on the ring.";
export const HINT_CANVAS =
  "The canvas painter keeps no shapes in the document to count, so every shape claim below reads nothing; the chips are HTML and stay.";
