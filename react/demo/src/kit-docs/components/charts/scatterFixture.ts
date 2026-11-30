/**
 * The Scatter & Bubble playground's own truth: the rows the stage paints, the arithmetic the kit's
 * engine runs over them, the readers that take the painted document apart, and the sentences the page
 * and the panel print.
 *
 * Two things here are deliberately not copies of the kit. The radius maths is a *mirror* of
 * `computeScatterGeometry`, written out so a test can hold the painted document against it — and the
 * mirror is where the page's own honesty lives, because the kit's radii are linear in the square root
 * of a value's position between the smallest and the largest size in its own series, which is not the
 * same statement as "area is proportional to size". The other half is that every number a report
 * quotes is read back out of the DOM: the `<path>` strings, the `g[data-chart-series]` groups, the
 * card's HTML, the tick labels. Nothing in this file is allowed to claim a pixel it did not measure.
 */
import type { ReactNode } from "react";
import { scatterAlpha, scatterBeta, scatterGamma } from "./data";

// ── Handles the tests reach the stage by ──────────────────────────────────────

export const STAGE_ATTR = "data-scatter-stage";

export const PLOT_REPORT_ATTR = "data-scatter-plot-report";
export const MARK_REPORT_ATTR = "data-scatter-mark-report";
export const SIZE_REPORT_ATTR = "data-scatter-size-report";
export const AXIS_REPORT_ATTR = "data-scatter-axis-report";
export const CARD_REPORT_ATTR = "data-scatter-card-report";
export const LEGEND_REPORT_ATTR = "data-scatter-legend-report";
export const POINTER_REPORT_ATTR = "data-scatter-pointer-report";
export const RULE_REPORT_ATTR = "data-scatter-rule-report";
export const ENTRANCE_REPORT_ATTR = "data-scatter-entrance-report";
export const LOADER_REPORT_ATTR = "data-scatter-loader-report";
export const PANEL_HINT_ATTR = "data-scatter-panel-hint";

export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
export const MARKER_SELECTOR = "g[data-chart-series] > path.chart-scatter-point";
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
export const XAXIS_SELECTOR = '[data-chart-feature="xaxis"]';
export const YAXIS_SELECTOR = '[data-chart-feature^="yaxis"]';
export const YRIGHTAXIS_SELECTOR = '[data-chart-feature="yaxis-right"]';

/** The theme's subtle text: the colour an axis writes its own title in, and not the one it ticks in. */
export const SUBTLE_TEXT = "#9ca3af";
export const REFLINE_SELECTOR = '[data-chart-feature="refline"]';
export const REFBAND_SELECTOR = '[data-chart-feature="refband"]';
export const BAR_GROUP_SELECTOR = "g[data-chart-series] > rect";
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
export const OVERLAY_SELECTOR = "[role='status']";

/** The empty-state words, written into the root as JSX text with no key behind them. */
export const EMPTY_TEXT = "No data";

// ── What the stage is called, and by whom ─────────────────────────────────────

/** The title the generic scatter panel shipped with; the stage keeps it. */
export const CHART_TITLE = "Signal clusters";
export const SVG_SUBTITLE = "SVG renderer";
export const CANVAS_SUBTITLE = "Canvas renderer";
export const STAGE_ARIA_LABEL = "Playground chart";

/** The three cluster names the shipped panel gave its series. */
export const CLUSTER_NAMES: readonly string[] = ["Alpha", "Beta", "Gamma"];

/** The three colours the shipped panel passed, in cluster order. */
export const SHIPPED_COLOURS: readonly string[] = [
  "#8b5cf6",
  "#34d399",
  "#60a5fa",
];

/** The kit's own palette, for what an uncoloured cluster is painted with. */
export const PALETTE: readonly string[] = [
  "#8b5cf6",
  "#60a5fa",
  "#34d399",
  "#f87171",
  "#fbbf24",
  "#2dd4bf",
  "#f472b6",
  "#fb923c",
];
export const PALETTE_FIRST = PALETTE[0];
export const PALETTE_SECOND = PALETTE[1];

/** A tone name the kit does know, and one it does not. */
export const TOKEN_COLOUR = "teal";
export const TOKEN_COLOUR_HEX = "#14b8a6";
export const UNKNOWN_COLOUR = "blurple";

/** The hovered bubble's own fill when the caller names one. */
export const HOVER_FILL = "#f59e0b";

/** The cluster name the name lever starts with, and the guest bar's name. */
export const CLUSTER_NAME = "Alpha";
export const GUEST_BAR_NAME = "Pipeline volume";

/**
 * The duplicate cluster is the first one wearing one extra word. The stage and the snippet have to
 * call it the same thing, so the name lives here rather than in two string literals.
 */
export const SAME_CLUSTER_NAME = `${CLUSTER_NAMES[0]} again`;

/**
 * The guest bar's own colour. It is the fifth tone of the kit's palette while the bar is only the
 * fourth series, so the snippet cannot leave it out and expect the same picture.
 */
export const GUEST_BAR_COLOUR = "#fbbf24";

// ── The rows ─────────────────────────────────────────────────────────────────

export interface ScatterRow {
  x: number | string | Date;
  y: number | null;
  size?: number | null;
}

export interface Cluster {
  name: string;
  rows: ScatterRow[];
}

export type RowSetId =
  | "three"
  | "two"
  | "one"
  | "single"
  | "broken"
  | "flat"
  | "wide"
  | "poison"
  | "none";

export const ROW_SET_IDS: readonly RowSetId[] = [
  "three",
  "two",
  "one",
  "single",
  "broken",
  "flat",
  "wide",
  "poison",
  "none",
];

export const ROW_SET_LABELS: Record<string, string> = {
  three: "Three clusters, as shipped",
  two: "Two clusters",
  one: "One cluster",
  single: "A single point",
  broken: "A cluster with rows that will not plot",
  flat: "A cluster where every size is the same",
  wide: "A cluster whose sizes span four orders",
  poison: "A cluster with one unreadable x",
  none: "No rows at all",
};

/** How the x column is filled, which is what decides the x scale. */
export type XKind = "number" | "log" | "time" | "words";
export const X_KIND_IDS: readonly XKind[] = ["number", "log", "time", "words"];

const BANDS: readonly string[] = ["Near", "Middle", "Far"];

const bandOfX = (x: number): string => (x < 30 ? BANDS[0] : x < 55 ? BANDS[1] : BANDS[2]);

/**
 * The day a row lands on when the x column holds dates. Deterministic in x, and struck at local noon
 * on purpose: the kit reads a date header with the local getters, so a row built at UTC midnight would
 * land on the day before in a western timezone and the mirror below could not agree with the painting.
 */
const dateOfX = (x: number): Date => new Date(2024, 0, 1 + Math.round(x), 12, 0, 0);

const asRow = (
  point: { x: number; y: number; size: number },
  kind: XKind,
): ScatterRow => {
  if (kind === "time") return { x: dateOfX(point.x), y: point.y, size: point.size };
  if (kind === "words") return { x: bandOfX(point.x), y: point.y, size: point.size };
  return { x: point.x, y: point.y, size: point.size };
};

/** The rows that will not plot: one dead y and three sizes the size scale has to swallow. */
export const BROKEN_ROWS: ScatterRow[] = [
  { x: 14, y: 70, size: 60 },
  { x: 26, y: null, size: 40 },
  { x: 38, y: 52, size: null },
  { x: 50, y: 44, size: 0 },
  { x: 62, y: 36, size: -12 },
  { x: 78, y: 66, size: 95 },
];

/**
 * The same cluster with one row whose x is not a number. The row itself is one row, but the linear
 * horizontal domain is the minimum and maximum of the column as it arrives, so the NaN is not
 * confined to it: every point in the group loses its place.
 */
export const POISON_ROWS: ScatterRow[] = [
  ...BROKEN_ROWS,
  { x: Number.NaN, y: 60, size: 30 },
];

/** A cluster whose size column never moves. */
export const FLAT_ROWS: ScatterRow[] = [
  { x: 18, y: 58, size: 40 },
  { x: 34, y: 66, size: 40 },
  { x: 46, y: 40, size: 40 },
  { x: 58, y: 72, size: 40 },
  { x: 70, y: 48, size: 40 },
];

/** The one point. */
export const SINGLE_ROWS: ScatterRow[] = [{ x: 40, y: 60, size: 50 }];

/**
 * One cluster whose sizes run from 1 to twelve thousand and whose y values are in the tens of
 * thousands. It exists for two claims: a value ratio of twelve thousand to one still paints the same
 * pair of areas as a ratio of two to one, and a figure this large is written by the kit's shorthand
 * with a lower-case k where a caller writing their own unit would have used a capital one.
 */
export const WIDE_SOURCE: readonly { x: number; y: number; size: number }[] = [
  { x: 6, y: 12_400, size: 1 },
  { x: 17, y: 18_900, size: 4 },
  { x: 28, y: 24_500, size: 30 },
  { x: 39, y: 31_200, size: 140 },
  { x: 50, y: 44_800, size: 700 },
  { x: 61, y: 52_600, size: 1_900 },
  { x: 72, y: 68_300, size: 4_400 },
  { x: 83, y: 79_100, size: 8_600 },
  { x: 94, y: 96_700, size: 12_000 },
];

export const WIDE_ROWS: ScatterRow[] = WIDE_SOURCE.map((point) => ({ ...point }));

const SOURCE: readonly { name: string; rows: { x: number; y: number; size: number }[] }[] = [
  { name: CLUSTER_NAMES[0], rows: scatterAlpha },
  { name: CLUSTER_NAMES[1], rows: scatterBeta },
  { name: CLUSTER_NAMES[2], rows: scatterGamma },
];

/** How many clusters a row set mounts, which is what the data sources hide themselves behind. */
export const clusterCountOf = (id: string): number => {
  if (id === "three") return 3;
  if (id === "two") return 2;
  if (id === "one") return 1;
  if (id === "single" || id === "broken" || id === "flat" || id === "wide" || id === "poison")
    return 1;
  return 0;
};

/**
 * The clusters the stage paints. Everything downstream — the preview, the printed rows and every
 * report — reads this one function, so a caption cannot disagree with the pixels by accident.
 */
export function clustersOf(id: string, kind: XKind): Cluster[] {
  const count = clusterCountOf(id);
  if (count === 0) return [];
  if (id === "broken") return [{ name: CLUSTER_NAMES[0], rows: BROKEN_ROWS }];
  if (id === "poison") return [{ name: CLUSTER_NAMES[0], rows: POISON_ROWS }];
  if (id === "flat") return [{ name: CLUSTER_NAMES[0], rows: FLAT_ROWS }];
  if (id === "single") return [{ name: CLUSTER_NAMES[0], rows: SINGLE_ROWS }];
  if (id === "wide")
    return [{ name: CLUSTER_NAMES[0], rows: WIDE_SOURCE.map((point) => asRow(point, kind)) }];
  return SOURCE.slice(0, count).map((each) => ({
    name: each.name,
    rows: each.rows.map((point) => asRow(point, kind)),
  }));
}

/** The column the size is read from, as the lever offers it. */
export const SIZE_FIELD_IDS: readonly string[] = ["size", "y", "throughput"];
export const SIZE_FIELD_LABELS: Record<string, string> = {
  size: "The size column",
  y: "The same column as the vertical axis",
  throughput: "A column the rows do not have",
};

/** The guest the page offers beside the clusters. */
export const GUEST_IDS: readonly string[] = ["off", "numbers", "words"];

export interface GuestBarRow {
  label: string;
  value: number;
  x: number;
}

export const GUEST_BAR_ROWS: GuestBarRow[] = [
  { label: BANDS[0], value: 118, x: 22 },
  { label: BANDS[1], value: 96, x: 47 },
  { label: BANDS[2], value: 64, x: 74 },
];

/** The column the guest bar reads its category from, per guest mode. */
export const guestBarFieldOf = (guest: string): "label" | "x" =>
  guest === "words" ? "label" : "x";

// ── The rules across the plot ────────────────────────────────────────────────

export const RULE_IDS: readonly string[] = ["off", "level", "sloped", "band"];

export const RULE_LABELS: Record<string, string> = {
  off: "Nothing across the plot",
  level: "A level the clusters are measured against",
  sloped: "A sloped rule between two data points",
  band: "A shaded band of the plot",
};

export const RULE_COLOUR = "#0d9488";
/** The band's own fill, which is a caller's colour laid over the plot. */
export const BAND_FILL = "#0ea5e9";
export const RULE_DASH = "4 4";

/**
 * The same four-and-four, written the way the JSX wants it. `RULE_DASH` is what the kit paints into
 * `stroke-dasharray`; a snippet that prints the one as the other would not even parse, so the two are
 * kept here as one pair and a test holds them to each other.
 */
export const RULE_DASH_ARRAY: readonly number[] = [4, 4];
export const LEVEL_Y = 50;

/** The axis titles the shipped frame wrote and the stage still writes. */
export const X_AXIS_LABEL = "X";
export const Y_AXIS_LABEL = "Y";
export const X_AXIS_LABEL_WORDS = "Group";
export const LEVEL_LABEL = "Benchmark";
export const SLOPED_FROM = { x: 12, y: 34 };
export const SLOPED_TO = { x: 82, y: 88 };
export const SLOPED_LABEL = "Trend";
export const BAND_FROM = 62;
export const BAND_TO = 84;
export const BAND_LABEL = "Comfort zone";

// ── The engine's arithmetic, mirrored ────────────────────────────────────────

/** The kit's own floors and ceilings for a marker's radius. */
export const KIT_MIN_SIZE = 6;
export const KIT_MAX_SIZE = 30;
/** The kit's own hover growth and hover brightening. */
export const KIT_HOVER_MULTIPLIER = 1.3;
export const KIT_HOVER_BRIGHTNESS = 1.1;
export const KIT_HOVER_FILL = "auto";
export const KIT_HIT_RADIUS = 2;
/** The 5 % the domain gets when no bar in the root anchors it to the ground. */
export const DOMAIN_PAD = 0.05;
/** How many ticks a continuous axis asks for when nobody says. */
export const DEFAULT_CONTINUOUS_TICKS = 6;

export const finiteYs = (rows: readonly ScatterRow[]): number[] =>
  rows
    .map((row) => row.y)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));

export const finiteSizes = (rows: readonly ScatterRow[]): number[] =>
  rows
    .map((row) => row.size)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));

/** Rows the geometry keeps: a y the engine will not throw away, and an x it can place. */
export const plottableRows = (rows: readonly ScatterRow[]): ScatterRow[] =>
  rows.filter(
    (row) =>
      typeof row.y === "number" &&
      Number.isFinite(row.y) &&
      !(typeof row.x === "number" && !Number.isFinite(row.x)),
  );

/**
 * The kit's radius ramp, written out: `t` is where the value sits between the smallest and the
 * largest size *of its own series*, and the radius is linear in `√t` between the two bounds. A
 * series with one distinct size gets the floor, and a value of zero gets the floor too — it is not
 * an invisible bubble, it is the smallest dot the kit owns.
 */
export function radiusOf(
  value: number | null | undefined,
  sizeMin: number,
  sizeMax: number,
  minSize = KIT_MIN_SIZE,
  maxSize = KIT_MAX_SIZE,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return minSize;
  if (!(sizeMax > sizeMin)) return minSize;
  const t = (value - sizeMin) / (sizeMax - sizeMin);
  const clamped = Math.max(0, Math.min(1, t));
  return minSize + (maxSize - minSize) * Math.sqrt(clamped);
}

/** The area a radius paints, in square pixels — what a reader means by "area is proportional". */
export const areaOf = (r: number): number => Math.PI * r * r;

/**
 * Whether the painted areas track the values they came from. A true area scale would keep the ratio
 * between two values; the kit's ramp keeps the ratio between the two bounds, whatever the data says.
 */
export function areaFaithfulness(
  rows: readonly ScatterRow[],
  field: string,
  minSize: number,
  maxSize: number,
): { valueRatio: number | null; areaRatio: number | null } {
  const values = field === "y" ? finiteYs(rows) : finiteSizes(rows);
  if (values.length < 2) return { valueRatio: null, areaRatio: null };
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  if (!(lo > 0) || !(hi > lo)) return { valueRatio: null, areaRatio: null };
  const rLo = radiusOf(lo, lo, hi, minSize, maxSize);
  const rHi = radiusOf(hi, lo, hi, minSize, maxSize);
  return { valueRatio: hi / lo, areaRatio: areaOf(rHi) / areaOf(rLo) };
}

/** The y domain `computeYDomain` settles on for clusters alone: the values, with 5 % of breathing room. */
export function yDomainOf(clusters: readonly Cluster[]): [number, number] {
  const values = clusters.flatMap((cluster) => finiteYs(cluster.rows));
  if (values.length === 0) return [0, 1];
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const pad = (max - min) * DOMAIN_PAD;
  return [min - pad, max + pad];
}

/** The same domain once a bar in the root has anchored it to the ground. */
export function barAnchoredDomain(
  clusters: readonly Cluster[],
  barValues: readonly number[],
): [number, number] {
  const values = [...clusters.flatMap((cluster) => finiteYs(cluster.rows)), ...barValues].filter(
    (value) => Number.isFinite(value),
  );
  if (values.length === 0) return [0, 1];
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  if (min > 0) min = 0;
  if (max < 0) max = 0;
  return [min, max];
}

/** The plot box, as the kit painted it into the hover layer. */
export interface PlotBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where a number lands on a linear x, given the box and the domain it was built from. */
export const expectedX = (value: number, domain: [number, number], box: PlotBox): number => {
  const span = domain[1] - domain[0];
  if (!(span > 0)) return box.x;
  return box.x + ((value - domain[0]) / span) * box.width;
};

/** Where a value lands on a log x: equal ratios, equal distances. */
export const expectedLogX = (value: number, domain: [number, number], box: PlotBox): number => {
  const lo = Math.log10(domain[0]);
  const hi = Math.log10(domain[1]);
  if (!(hi > lo) || !(value > 0)) return box.x;
  return box.x + ((Math.log10(value) - lo) / (hi - lo)) * box.width;
};

/** The centre of the nth of `n` bands, given the box. */
export const expectedBandX = (
  index: number,
  count: number,
  box: PlotBox,
): number => {
  if (count <= 0) return box.x;
  const band = box.width / count;
  return box.x + band * index + band / 2;
};

/** How far apart two values that are twice as far apart in ratio look on a log axis. */
export const logDistance = (
  from: number,
  to: number,
  box: PlotBox,
  domain: [number, number],
): number => Math.abs(expectedLogX(to, domain, box) - expectedLogX(from, domain, box));

// ── Reading the painted document ─────────────────────────────────────────────

const num = (node: Element, name: string): number =>
  Number(node.getAttribute(name) ?? "0");

const styleOf = (node: Element): string => node.getAttribute("style") ?? "";

const numberIn = (style: string, name: string): string | null => {
  const found = new RegExp(`${name}:\\s*([^;]+)`, "u").exec(style);
  return found ? found[1].trim() : null;
};

export const groupOpacityOf = (group: Element | null): string => {
  if (!group) return "";
  return numberIn(styleOf(group), "opacity") ?? "";
};

export const groupPointerEventsOf = (group: Element | null): string =>
  group === null ? "" : numberIn(styleOf(group), "pointer-events") ?? "";

export const seriesIdOf = (group: Element | null): string =>
  group?.getAttribute("data-chart-series") ?? "";

export const seriesIdsOf = (container: Element | null): string[] =>
  Array.from(container?.querySelectorAll(SERIES_GROUP_SELECTOR) ?? []).map((node) =>
    node.getAttribute("data-chart-series") ?? "",
  );

export interface PaintedMarker {
  /** Centre x, read back out of the path string. */
  x: number;
  /** Centre y. */
  y: number;
  /** The radius the path paints — the entrance included. */
  r: number;
  d: string;
  fill: string;
  fillOpacity: string | null;
  stroke: string | null;
  strokeWidth: string | null;
  filter: string | null;
  /** How many `M` commands the path opens: two is a cross, which has no area to fill. */
  strokes: number;
}

const NUMERIC = /-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/giu;

const pairList = (d: string): number[][] => {
  const out: number[][] = [];
  for (const command of d.split(/(?=[ML])/u)) {
    if (!command.startsWith("M") && !command.startsWith("L")) continue;
    const found = command.match(NUMERIC);
    if (!found || found.length < 2) continue;
    out.push([Number(found[0]), Number(found[1])]);
  }
  return out;
};

/**
 * The centre and radius out of a path string. The circle writes arcs and the other five write
 * absolute moves and lines, so each form is read on its own terms; the bbox centre is the marker's
 * position for all six, since every one of them is drawn symmetrically about it.
 */
export function parseMarker(d: string): { x: number; y: number; r: number } | null {
  const arc = /^M(-?[\d.]+),(-?[\d.]+)a(-?[\d.]+),/u.exec(d);
  if (arc) {
    const r = Number(arc[3]);
    return { x: Number(arc[1]) + r, y: Number(arc[2]), r };
  }
  const square = /^M(-?[\d.]+),(-?[\d.]+)h(-?[\d.]+)v(-?[\d.]+)/u.exec(d);
  if (square) {
    const w = Number(square[3]);
    const h = Number(square[4]);
    return { x: Number(square[1]) + w / 2, y: Number(square[2]) + h / 2, r: Math.abs(w) / 2 };
  }
  const pairs = pairList(d);
  if (pairs.length === 0) return null;
  const xs = pairs.map((pair) => pair[0]);
  const ys = pairs.map((pair) => pair[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
    r: (maxX - minX) / 2,
  };
}

export function markersOf(group: Element | null): PaintedMarker[] {
  if (!group) return [];
  return Array.from(group.querySelectorAll(MARKER_SELECTOR)).map((node) => {
    const d = node.getAttribute("d") ?? "";
    const parsed = parseMarker(d) ?? { x: 0, y: 0, r: 0 };
    const style = styleOf(node);
    return {
      ...parsed,
      d,
      fill: node.getAttribute("fill") ?? "",
      fillOpacity: node.getAttribute("fill-opacity"),
      stroke: node.getAttribute("stroke"),
      strokeWidth: node.getAttribute("stroke-width"),
      filter: numberIn(style, "filter"),
      strokes: (d.match(/M/gu) ?? []).length,
    };
  });
}

export const markerCountIn = (container: Element | null): number =>
  container?.querySelectorAll(MARKER_SELECTOR).length ?? 0;

export interface PaintedTick {
  label: string;
  x: number;
}

export function ticksOf(container: Element | null, selector: string): PaintedTick[] {
  if (!container) return [];
  const axis = container.querySelector(selector);
  if (!axis) return [];
  // An axis writes its own title into the same group as its ticks, in the theme's subtle colour.
  // A count of ticks that quietly included the title would be a number about the markup, not the
  // axis, so the title is left out here and tested for separately.
  return Array.from(axis.querySelectorAll("text"))
    .filter((node) => (node.getAttribute("fill") ?? "") !== SUBTLE_TEXT)
    .map((node) => ({
      label: (node.textContent ?? "").trim(),
      x: num(node, "x"),
    }));
}

export interface PaintedRule {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dash: string | null;
  stroke: string | null;
}

export function rulesOf(container: Element | null): PaintedRule[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll(`${REFLINE_SELECTOR} > line`)).map((node) => ({
    x1: num(node, "x1"),
    y1: num(node, "y1"),
    x2: num(node, "x2"),
    y2: num(node, "y2"),
    dash: node.getAttribute("stroke-dasharray"),
    stroke: node.getAttribute("stroke"),
  }));
}

export const ruleLabelOf = (container: Element | null): string => {
  const group = container?.querySelector(REFLINE_SELECTOR);
  const text = group?.querySelector("text");
  return (text?.textContent ?? "").trim();
};

export const bandPainted = (container: Element | null): boolean =>
  (container?.querySelectorAll(`${REFBAND_SELECTOR} > rect`).length ?? 0) > 0;

export const bandFillOf = (container: Element | null): string => {
  const rect = container?.querySelector(`${REFBAND_SELECTOR} > rect`);
  return rect?.getAttribute("fill") ?? "";
};

export interface Chip {
  name: string;
  pressed: string | null;
  colour: string | null;
  shapes: string[];
}

/** Legend chips as painted: the glyph, the name and the state. */
export function chipsOf(container: Element | null): Chip[] {
  return Array.from(container?.querySelectorAll(LEGEND_BUTTON_SELECTOR) ?? []).map((node) => ({
    name: (node.textContent ?? "").trim(),
    pressed: node.getAttribute("aria-pressed"),
    colour: node.querySelector("circle[fill]")?.getAttribute("fill") ?? null,
    shapes: Array.from(node.querySelectorAll("svg *"))
      .map((shape) => shape.tagName.toLowerCase())
      .filter((tag, index, all) => all.indexOf(tag) === index)
      .sort(),
  }));
}

export interface CardReading {
  header: string;
  rows: { name: string; figure: string; dot: string | null }[];
}

/** The card exactly as the kit wrote it, split into the three parts a claim can be made about. */
export function cardReading(container: Element | null): CardReading {
  const card = container?.querySelector(CARD_SELECTOR);
  if (!card) return { header: "", rows: [] };
  const header = (card.firstElementChild?.textContent ?? "").trim();
  const rows = Array.from(card.querySelectorAll("[style*='tabular-nums']")).map((figure) => {
    const row = figure.parentElement;
    const dot = row?.querySelector("span[style*='border-radius']") ?? null;
    const style = dot ? styleOf(dot) : "";
    const colour = /background:\s*([^;]+)/u.exec(style)?.[1]?.trim() ?? null;
    const nameSpan = row?.querySelector("span:not([style*='border-radius'])");
    return {
      name: (nameSpan?.textContent ?? "").trim(),
      figure: (figure.textContent ?? "").trim(),
      dot: colour === null ? null : normaliseColour(colour),
    };
  });
  return { header, rows };
}

export const normaliseColour = (colour: string): string => {
  const hex = colour.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/u.test(hex)) return hex;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/u.exec(hex);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*[\d.]+\s*)?\)$/u.exec(hex);
  if (rgb) {
    const part = (value: string): string =>
      Math.max(0, Math.min(255, Number(value)))
        .toString(16)
        .padStart(2, "0");
    return `#${part(rgb[1] ?? "0")}${part(rgb[2] ?? "0")}${part(rgb[3] ?? "0")}`;
  }
  return hex;
};

// ── The kit's own shorthand, mirrored ────────────────────────────────────────

const trimZero = (n: number): string => {
  const s = n.toFixed(1);
  return s.endsWith(".0") ? s.slice(0, -2) : s;
};

/** `formatSI`, which is what the card's figure is and what the axis labels fall back to. */
export function formatSI(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${trimZero(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trimZero(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${trimZero(value / 1_000)}k`;
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
}

/** The card's header for a numeric x: whole numbers plain, anything else rounded to 2 dp. */
export const headerOfNumber = (value: number): string =>
  Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);

// The kit spells the weekday out in a card header and abbreviates the month: `WEEKDAYS` and `MONTHS`
// in the engine's own scales, read together.
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** The card's header for a date x, in the kit's own English: weekday, month name, day, year. */
export function fullDateOf(date: Date): string {
  if (Number.isNaN(date.getTime())) return String(date);
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** A row written the way the Code view prints it. */
const valueLiteral = (value: unknown): string => {
  if (typeof value === "number")
    return Number.isFinite(value) ? String(value) : "Number.NaN";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return String(value);
  if (value instanceof Date)
    return `new Date(${value.getFullYear()}, ${value.getMonth()}, ${value.getDate()}, ${value.getHours()}, ${value.getMinutes()}, ${value.getSeconds()})`;
  return "undefined";
};

export const rowsLiteral = <R extends object>(rows: readonly R[]): string => {
  if (rows.length === 0) return "[]";
  const items = rows
    .map((row) => {
      const parts = Object.entries(row)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => `${key}: ${valueLiteral(value)}`);
      return `{ ${parts.join(", ")} }`;
    })
    .join(",\n  ");
  return `[\n  ${items}\n]`;
};

// ── The prop tables ──────────────────────────────────────────────────────────

export interface PropDoc {
  name: string;
  type: string;
  default?: string;
  description: ReactNode;
}

export const SCATTER_ROOT_TABLE: PropDoc[] = [
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the clusters are laid out in. Width comes from the container, which in a test environment has none, so the plot keeps the kit's own fallback width and every pixel a test measures is measured against that.",
  },
  {
    name: "axes",
    type: "boolean",
    default: "true",
    description:
      "Takes the cartesian chrome away and hands back the margins it reserved. The scales are built from the series, not from the chrome, so the bubbles stay exactly where they were and the pointer still answers.",
  },
  {
    name: "animation",
    type: "false | { duration, easing, type }",
    default: "undefined",
    description:
      "The only clock a scatter has. The radius is what grows; the position is settled before the first frame is painted, so a bubble is where it will finish from the first frame onward.",
  },
  {
    name: "loading / loaderType",
    type: "boolean / 'skeleton' | 'spinner' | 'progress'",
    description:
      "A skeleton stands where the plot would be, with no markers in the document to describe. A spinner or a progress bar is laid over a plot that has finished painting, so the clusters are still there underneath it.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "Clamped to 0…1 and applied to every series the pointer is not on — but a scatter is only asked about at all when every visible cartesian series is a scatter, so a bar in the same root takes the question away before it is asked.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The name the box is announced under when no title is mounted. The prop is called ariaLabel, not aria-label, and with a title mounted the title wins.",
  },
];

export const SCATTER_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "The rows. A row whose y is not a finite number, or whose x is a NaN, is not drawn and is not counted: no placeholder, no gap in the legend, no word to the caller.",
  },
  {
    name: "xField",
    type: "string | accessor",
    default: '"x"',
    description:
      "The horizontal column. Numbers give a linear scale, Dates give a time scale, and a column of strings gives a band scale — where every distinct word is one column and the numbers behind it are gone.",
  },
  {
    name: "yField",
    type: "string | accessor",
    default: '"y"',
    description:
      "The vertical column. Its domain is the values in it plus 5 % at each end; it is not anchored to zero unless something in the root counts as a bar.",
  },
  {
    name: "sizeField",
    type: "string | accessor",
    description:
      "The column that turns dots into bubbles. A column that does not exist is not an error: every marker then paints at minSize, which is what a single distinct size does as well.",
  },
  {
    name: "minSize / maxSize",
    type: "number",
    default: "6 / 30",
    description:
      "The two ends of the radius ramp. The radius is linear in the square root of where a value sits between the smallest and the largest size of its own series, so the ratio between the largest and smallest painted area is the ratio of these two numbers squared, whatever the data says. Nothing stops minSize being the larger of the two.",
  },
  {
    name: "markerShape",
    type: "'circle' | 'square' | 'triangle' | 'diamond' | 'cross' | 'star'",
    default: '"circle"',
    description:
      "Six shapes are documented and the painter answers to a seventh: anything it does not recognise, including the string none, paints the circle. A cross is two strokes and fills nothing, so with borderWidth at its default of zero it is invisible while still answering the pointer.",
  },
  {
    name: "color",
    type: "ChartColor",
    description:
      "A palette token, a CSS colour, or nothing. A name the kit does not know is not passed to the browser: it falls back to the palette slot for the series position, which is also what an unknown name and no colour at all have in common.",
  },
  {
    name: "opacity / fillOpacity",
    type: "number",
    default: "1 / 1",
    description:
      "Multiplied together into the fill of every marker that is not under the pointer. The marker that is under the pointer gets neither: its fill opacity is written as 1 whatever both props say.",
  },
  {
    name: "borderWidth / borderColor",
    type: "number / ChartColor",
    default: "0 / undefined",
    description:
      "The border is off by default and its colour, when there is one, is the series colour darkened by a third. A caller who sets a width and no colour gets that; a caller who sets a colour and no width gets nothing, because the width decides whether a stroke is written at all.",
  },
  {
    name: "pointHitRadius",
    type: "number",
    default: "2",
    description:
      "Added to the bubble's own radius before the distance is compared, and the distance is measured to the centre. The nearest centre among everything within reach wins, so a bubble buried inside a bigger one is picked when its centre is nearer.",
  },
  {
    name: "hoverRadiusMultiplier / hoverSize",
    type: "number / number",
    default: "1.3 / undefined",
    description:
      "What the hovered marker does to its radius. The fixed size wins over the multiplier outright, and the multiplier is applied to the bubble's own radius, so a small bubble grows by less than a big one.",
  },
  {
    name: "hoverBrightness",
    type: "number",
    default: "1.1",
    description:
      "A CSS brightness filter on the hovered marker, applied only when it is above 1 and only in the SVG painter. The canvas painter reads the prop and never applies it.",
  },
  {
    name: "hoverBackgroundColor",
    type: '"auto" | string',
    default: '"auto"',
    description:
      "The hovered marker's fill. Auto means the series colour, so with nothing set the only visible change on hover is the brightness filter and the radius. Its border is a separate pair of props whose width also defaults to zero.",
  },
  {
    name: "yFieldAxis",
    type: "'left' | 'right'",
    default: '"left"',
    description:
      "Puts the series on the second y scale, whose domain is worked out from the right-axis series only — so two clusters reading the same column can sit at different heights.",
  },
  {
    name: "name / id",
    type: "string",
    description:
      "The name is what the chip and the card's row say; with none the chip falls back to the automatic series id and the card's name slot is empty. The id is what the pointer names when it answers.",
  },
];

export const SCATTER_FEATURE_TABLE: PropDoc[] = [
  {
    name: "tickCount",
    type: "number",
    description:
      "On the x axis it reaches a linear, log or time scale — and does nothing at all to a band scale, which takes one tick per distinct word. On the y axis it is read by the axis, defaulting to 5.",
  },
  {
    name: "log",
    type: "boolean",
    description:
      "On either axis. On x it is honoured only for a numeric domain, and a zero or negative value is quietly dropped from the domain rather than being clamped. Ticks fall on powers of ten and those exactly on the domain bounds are dropped.",
  },
  {
    name: "format",
    type: "(tick) => string",
    description:
      "The caller's own way of writing a tick. It reaches the axis labels and nothing else — the card never runs it, and the card's figure is the kit's own shorthand unless itemFormat is given.",
  },
  {
    name: "label",
    type: "string",
    description:
      "The axis title. It is the caller's word, in the caller's language, and nothing measures it before writing it.",
  },
  {
    name: "x / y / x2 / y2",
    type: "number | Date | string",
    description:
      "On a reference line: a vertical rule from an x, a horizontal rule from a y, and a sloped segment when all four are given. On a band x the two-point rule is drawn between band centres, so its slope is a slope in categories.",
  },
  {
    name: "dash",
    type: "number[]",
    default: "[4, 4]",
    description:
      "The pattern, joined with spaces into the stroke-dasharray the browser paints. The default is the kit's, not the interface's — the interface leaves it undefined.",
  },
  {
    name: "mode",
    type: "'shared' | 'follow' | 'crosshair'",
    default: '"shared"',
    description:
      "On the card. A scatter answers with exactly one row whatever the mode, and follow is the mode that throws when it is mounted with nothing to reduce.",
  },
  {
    name: "rows / itemFormat / headerFormat",
    type: "(item) => … , (value, name) => string, (x) => string",
    description:
      "The card's three escape hatches, and the only way a bubble's size or x value ever reaches it: the default card names the series and quotes the y column through the kit's own shorthand.",
  },
  {
    name: "position",
    type: "'top' | 'bottom' | …",
    description:
      "On the legend. One chip per series, whatever the series holds: a cluster with a size channel gets the same single chip as a cluster of dots.",
  },
];

// ── The quotations ───────────────────────────────────────────────────────────

export interface Excerpt {
  from: string;
  filename: string;
  code: string;
}

const ENGINE = "react/src/components/chart/engine/series/scatter.ts";
const SERIES = "react/src/components/chart/react/series/ScatterSeries.tsx";
const ROOT = "react/src/components/chart/react/ChartRoot.tsx";
const UTILS = "react/src/components/chart/react/series-utils.ts";
const THEME = "react/src/components/chart/engine/theme.ts";
const TOOLTIP = "react/src/components/chart/react/features/Tooltip.tsx";
const XAXIS = "react/src/components/chart/react/features/XAxis.tsx";

/** Two spaces of indent, so an excerpt reads as a quotation and not as code. */
const lines = (...entries: string[]): string =>
  entries.map((entry) => `  ${entry}`).join("\n");

export const SCATTER_SERIES_EXCERPTS: Excerpt[] = [
  {
    from: `${UTILS} — what the descriptor keeps of the caller's props, and the two defaults the interface does not mention`,
    filename: UTILS,
    code: lines(
      "      scatterMinSize: sp.minSize,",
      "      scatterMaxSize: sp.maxSize,",
      "      scatterOpacity: sp.opacity,",
      "      scatterBorderWidth: sp.borderWidth ?? 0,",
      "      scatterBorderColor: sp.borderColor,",
      "      scatterHitRadius: sp.pointHitRadius ?? 2,",
      '      scatterHoverBackground: sp.hoverBackgroundColor ?? "auto",',
      "      fillOpacity: sp.fillOpacity,",
      "      markerShape: sp.markerShape,",
    ),
  },
  {
    from: `${SERIES} — the ramp, in the engine's own words, and the radius the hovered marker is given`,
    filename: SERIES,
    code: lines(
      "    const r = isHovered ? hoverR(pt.r) : pt.r;",
      "    const dPath = markerPath(markerShape, pt.x, pt.y, r);",
      "  const hoverR = (r: number) => (hoverSize != null ? hoverSize : r * hoverRadiusMultiplier);",
    ),
  },
  {
    from: `${SERIES} — what the painter writes per marker, including the hovered one, which is handed neither opacity nor fillOpacity`,
    filename: SERIES,
    code: lines(
      "            fill={isHovered ? hoverFill : seriesColor}",
      "            fillOpacity={isHovered ? 1 : fillOpacity * opacity}",
      "            stroke={isHovered && hoverBorder ? hoverBorder : borderWidth > 0 ? border : undefined}",
      "            strokeWidth={isHovered ? hoverBorderWidth : borderWidth > 0 ? borderWidth : undefined}",
      "            style={",
      "              isHovered && hoverBrightness > 1",
      "                ? { filter: `brightness(${hoverBrightness})` }",
      "                : undefined",
      "            }",
    ),
  },
  {
    from: `${SERIES} — the six documented shapes, the seventh the painter answers to, and the cross that has no area to fill`,
    filename: SERIES,
    code: lines(
      '    case "cross":',
      "      return `M${x - r},${y - r}L${x + r},${y + r}M${x + r},${y - r}L${x - r},${y + r}`;",
      "    case \"circle\":",
      "    default:",
      "      return `M${x - r},${y}a${r},${r} 0 1,0 ${r * 2},0" +
        "a${r},${r} 0 1,0 ${-r * 2},0Z`;",
    ),
  },
  {
    from: `${SERIES} — who the group fades: any series the pointer did not name, which is why the dimming needs a second cluster to exist`,
    filename: SERIES,
    code: lines(
      "  const dimmed =",
      "    !hidden &&",
      "    hover !== null &&",
      "    hoverDim < 1 &&",
      "    !hover.items.some((i) => i.seriesId === seriesId);",
    ),
  },
];

export const SCATTER_ENGINE_EXCERPTS: Excerpt[] = [
  {
    from: `${ENGINE} — the ramp itself, and the single-distinct-size case that lands on the floor`,
    filename: ENGINE,
    code: lines(
      "      if (sv !== null && sv !== undefined && Number.isFinite(sv as number)) {",
      "        const t =",
      "          sizeMax > sizeMin",
      "            ? (sv as number - sizeMin) / (sizeMax - sizeMin)",
      "            : 0;",
      "        r = minSize + (maxSize - minSize) * Math.sqrt(Math.max(0, Math.min(1, t)));",
      "      }",
    ),
  },
  {
    from: `${ENGINE} — which rows survive: a y that is not a number is dropped before the point is pushed, an x that is not finite after`,
    filename: ENGINE,
    code: lines(
      "    const yv = input.yAccessor(item, i);",
      "    if (yv === null || yv === undefined || !Number.isFinite(yv as number))",
      "      continue;",
      "    const x = xPixel(input.xScale, input.xAccessor(item, i));",
      "    if (!Number.isFinite(x)) continue;",
    ),
  },
  {
    from: `${ENGINE} — what the hit test actually compares, and what wins when two bubbles reach`,
    filename: ENGINE,
    code: lines(
      "    const d = Math.hypot(px - p.x, py - p.y);",
      "    if (d <= p.r + hitRadius && d < bestDist) {",
      "      bestDist = d;",
      "      best = i;",
      "    }",
    ),
  },
  {
    from: `${ENGINE} — the entrance: the position is already settled, only the radius is interpolated`,
    filename: ENGINE,
    code: lines(
      "  if (!prev) {",
      "    return {",
      "      points: next.points.map((p) => ({ x: p.x, y: p.y, r: p.r * t })),",
      "    };",
      "  }",
    ),
  },
];

export const SCATTER_ROOT_EXCERPTS: Excerpt[] = [
  {
    from: `${ROOT} — which x scale the clusters get, and the one case that ignores a tick count`,
    filename: ROOT,
    code: lines(
      '    if (xDomainValues.every((v) => typeof v === "string")) {',
      "      return createBandScale({",
      "        categories: orderedCategories(xDomainValues),",
      "        range,",
      "      });",
      "    }",
      "    const nums = xDomainValues.map((v) => Number(v));",
      "    if (summary.xAxisLog) {",
      "      const pos = nums.filter((v) => Number.isFinite(v) && v > 0);",
    ),
  },
  {
    from: `${ROOT} — the y domain, and the bar in the room that anchors it to the ground`,
    filename: ROOT,
    code: lines(
      "  if (hasBar) {",
      "    // Bars anchor at zero when the data is all positive/negative.",
      "    if (min > 0) min = 0;",
      "    if (max < 0) max = 0;",
      "  } else {",
      "    // Lines/candles: 5% breathing room.",
      "    const pad = (max - min) * 0.05;",
      "    min -= pad;",
      "    max += pad;",
      "  }",
    ),
  },
  {
    from: `${ROOT} — who is allowed to answer for a scatter, and what the pointer is told when it hits`,
    filename: ROOT,
    code: lines(
      "      const scatterVisible = visible.filter(",
      '        (s) => s.descriptor.type === "scatter",',
      "      );",
      "      if (",
      "        scatterVisible.length > 0 &&",
      "        cartVisible.length === scatterVisible.length &&",
      "        xScale &&",
      "        yScale &&",
      "        scatterLayout",
      "      ) {",
    ),
  },
  {
    from: `${ROOT} — the hit test runs on the settled geometry, which the entrance has not yet reached`,
    filename: ROOT,
    code: lines(
      "          const entry = scatterLayout.find((e) => e.id === s.descriptor.id);",
      "          if (!entry || s.hidden) continue;",
      "          const idx = hitTestScatter(",
      "            entry.geometry.points,",
      "            px,",
      "            py,",
      "            entry.hitRadius,",
      "          );",
    ),
  },
  {
    from: `${TOOLTIP} — the figure the card quotes, which is the y column through the kit's shorthand and nothing else`,
    filename: TOOLTIP,
    code: lines(
      "                  {props.itemFormat",
      "                    ? props.itemFormat(it.value, it.name ?? \"\")",
      "                    : it.valueMax !== undefined",
      "                      ? `${formatSI(it.value)}–${formatSI(it.valueMax)}`",
      "                      : formatSI(it.value)}",
    ),
  },
  {
    from: `${XAXIS} — a band axis takes its ticks from the categories and never asks for a number`,
    filename: XAXIS,
    code: lines(
      '  if ("bandWidth" in xScale) {',
      "    return xScale.domain.map((cat) => ({",
      "      x: xScale.center(cat),",
      "      label: cat,",
      "    }));",
      "  }",
      "  const cont = xScale;",
      "  const ticks = cont.ticks(props.tickCount);",
    ),
  },
  {
    from: `${THEME} — what a colour prop is allowed to be, and what an unknown name becomes`,
    filename: THEME,
    code: lines(
      "  const hex = TRUE_COLOR_HEX[input];",
      "  if (hex) {",
      "    return { stroke: hex, fill: hex, isGradient: false, base: hex };",
      "  }",
      "  if (looksLikeCssColor(input)) {",
      "    return { stroke: input, fill: input, isGradient: false, base: input };",
      "  }",
      "  return { stroke: fallback, fill: fallback, isGradient: false, base: fallback };",
    ),
  },
];

// ── The words, and who owns them ─────────────────────────────────────────────

export const SCATTER_TRANSLATED_BY_CALLER: string[] = [
  "the axis titles, which are whatever strings the caller hands to label",
  "the series names, which are what the chips and the card's rows say",
  "the reference line and band labels, which the caller writes and the kit places",
  "anything a caller writes through format, itemFormat, headerFormat or rows",
];

export const SCATTER_ENGLISH_ONLY: string[] = [
  "the empty-state words, which are the literal No data written into the root",
  "the k, M and B the kit's own shorthand puts on a large figure, with the lower-case k of the thousand",
  "the weekday and month names a date axis puts in a tick and in a card header",
  "the AM and PM a short time span is written with",
];

export const SCATTER_NEVER_IN_CATALOG: string[] = [
  "Alpha",
  "Beta",
  "Gamma",
  "Signal clusters",
  "Benchmark",
  "Trend",
  "Comfort zone",
  "Near",
  "Middle",
  "Far",
  "Pipeline volume",
];

export const SPINNER_LOADING_KEY = "kit.spinner.loading";
export const SPINNER_LOADING_EN = "Loading";
export const SPINNER_LOADING_DE = "Wird geladen";

// ── The keyboard ─────────────────────────────────────────────────────────────

export interface KeyboardBinding {
  keys: string[];
  action: string;
}

export const SCATTER_KEYBOARD: KeyboardBinding[] = [
  { keys: ["Tab"], action: "reaches the one control in the chart, a legend chip" },
  { keys: ["Enter"], action: "hides that cluster, or brings it back" },
  { keys: ["Space"], action: "does the same, because the chip is a real button" },
];

// ── The panel's plain language ───────────────────────────────────────────────

export const HINT_LEAD =
  "Every number below is measured off what the kit painted, not off the props that were set.";

export const HINT_EMPTY =
  "There are no rows, so the root paints its own words and there is no geometry to measure.";

export const HINT_SINGLE =
  "One bubble: the ramp has nothing to spread itself over, so it paints at the floor it was given.";

export const HINT_BROKEN =
  "Some of these rows cannot be plotted; the kit drops them without saying so, and the count below is what is left.";

export const HINT_FLAT =
  "Every size in this cluster is the same number, which the ramp reads as no range at all: every marker is painted at the floor, not at the ceiling.";

export const HINT_WIDE =
  "These sizes span four orders of magnitude. The painted areas do not: the ratio between the smallest and the largest bubble is fixed by the two bounds, and the sentence below measures it rather than repeating it.";

export const HINT_POISON =
  "One row of this cluster carries an x the axis cannot read. It does not go quietly: the horizontal domain is the smallest and the largest value of the column as it arrives, so the rest of the group leaves the plot with it and nothing in the document says why.";

export const HINT_DOTS =
  "The size channel is off, so there is no ramp: every marker sits at the floor of the radius range.";

export const HINT_MISSING_SIZE =
  "The size column named does not exist in these rows, which is read as no size channel at all rather than as a mistake.";

export const HINT_SAME_SIZE =
  "The size column is the one the vertical axis already reads, so the ramp is driven by the y values themselves.";

export const HINT_INVERTED =
  "The two radius bounds are the wrong way round and nothing checks them, so the biggest value paints the smallest marker.";

export const HINT_WORDS =
  "The x column holds words, so the axis is a band scale: every row lands on the centre of its own column and tickCount has nothing to say.";

export const HINT_TIME =
  "The x column holds dates, so the ticks and the card header are written by the kit's own English date formatters.";

export const HINT_LOG =
  "A log axis keeps equal ratios at equal distances, and drops any value that is not positive from the domain before it starts.";

export const HINT_Y_LOG =
  "The vertical axis is on a log scale, which needs a positive domain: a floor at or below zero is replaced by a tenth of the ceiling.";

export const HINT_CROSS =
  "A cross is two strokes with nothing between them: with the border at its default of zero there is nothing to see, and the pointer still answers for it.";

export const HINT_NONE_SHAPE =
  "The shape asked for is not one of the six. The painter answers to it the way it answers to anything it does not recognise: a circle.";

export const HINT_UNKNOWN_COLOUR =
  "That colour name is not in the kit's table and is not a CSS colour, so it is discarded and the palette slot for this series paints instead.";

export const HINT_TOKEN_COLOUR =
  "A tone name reaches the marker, the chip and the card's dot alike, because all three read the one colour the root resolved for the series.";

export const HINT_GUEST_WORDS =
  "The bar beside them contributes its own category column to the shared x domain, which is the moment an axis stops being a single numeric scale.";

export const HINT_GUEST_NUMBERS =
  "The bar shares the clusters' numeric column, so the x scale survives — and the domain, which counts a bar as an anchor, goes down to the ground.";

export const HINT_GUEST_OFF =
  "With nothing but clusters in the root, the pointer is allowed to answer for them.";

export const HINT_NO_HOVER =
  "There is no hover layer, so nothing catches the pointer and no card can be raised by any means.";

export const HINT_NO_CARD =
  "The pointer is caught but no card is mounted, so an answer exists and nothing says what it was.";

export const HINT_SINGLE_CLUSTER =
  "One cluster: hoverDim has nothing to dim, because the only series the pointer could name is the one it named.";

export const HINT_DIMMED =
  "The clusters the pointer did not name are held at the opacity the root was asked to push them to.";

export const HINT_AXES_OFF =
  "The axis chrome is gone and the margins with it, while the scales, the bubbles and the pointer are untouched.";

export const HINT_ARIA =
  "A title is mounted, so the box is announced under that and not under its own label.";

export const HINT_LOADER =
  "The loader is what the root shows instead of, or over, the plot.";

export const HINT_MOTION =
  "The radius is what grows; the centre of every bubble is already where it will finish.";

export const HINT_REDUCED =
  "The entrance is off, so every radius measured here is the settled one.";

export const HINT_SERIES_CLOCK =
  "The clock declared on the series itself is kept in the descriptor and never read: the root's clock is the only one a scatter obeys.";
