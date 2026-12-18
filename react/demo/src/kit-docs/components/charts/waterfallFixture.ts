/**
 * Everything the Waterfall stage and its two test files read the kit through.
 *
 * Nothing here is a restatement of what the page claims; each constant and each
 * function is a copy of what the kit does, taken from the file named beside it,
 * so that a change to the kit's arithmetic fails a test instead of quietly
 * making a caption agree with itself.
 *
 * The engine mirror is `computeWaterfallSteps` in
 * `react/src/components/chart/engine/series/waterfall.ts`, the painter mirror is
 * `react/src/components/chart/react/series/WaterfallSeries.tsx`, and the
 * descriptor mirror is the waterfall branch of `series-utils.ts`.
 */
import type { ReactNode } from "react";
import { waterfallArr, waterfallCarbon, waterfallEbitda, waterfallEu } from "./data";

// ── What the stage exposes for the tests to read ────────────────────────────

export const STAGE_ATTR = "data-waterfall-stage";

export const PLOT_REPORT_ATTR = "data-waterfall-plot-report";
export const BRIDGE_REPORT_ATTR = "data-waterfall-bridge-report";
export const BAR_REPORT_ATTR = "data-waterfall-bar-report";
export const LABEL_REPORT_ATTR = "data-waterfall-label-report";
export const CONNECTOR_REPORT_ATTR = "data-waterfall-connector-report";
export const CARD_REPORT_ATTR = "data-waterfall-card-report";
export const LEGEND_REPORT_ATTR = "data-waterfall-legend-report";
export const ENTRANCE_REPORT_ATTR = "data-waterfall-entrance-report";
export const LOADER_REPORT_ATTR = "data-waterfall-loader-report";
export const PANEL_HINT_ATTR = "data-waterfall-panel-hint";

export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
export const BAR_SELECTOR = "g[data-chart-series] > rect";
export const LAYER_GROUP_SELECTOR = "g[data-chart-series] > g";
export const LAYER_RECT_SELECTOR = "g[data-chart-series] > g > rect";
export const CONNECTOR_SELECTOR = "g[data-chart-series] > line";
export const LABEL_SELECTOR = 'g[data-chart-series] > text[font-size="11"]';
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
/** The two cartesian axis groups, as `XAxis` and `YAxis` mark themselves. */
export const AXIS_SELECTOR = '[data-chart-feature="xaxis"], [data-chart-feature^="yaxis"]';

/** The literal the root paints when it decides there is nothing to draw. */
export const EMPTY_TEXT = "No data";

// ── Names the caller hands the kit ──────────────────────────────────────────

export const CHART_TITLE = "ARR bridge by driver";
export const CHART_SUBTITLE =
  "Quarterly ARR moves through expansion, pricing, usage, churn, credits, reserve pressure and the close.";
export const STAGE_ARIA_LABEL = "Waterfall playground stage";
export const BRIDGE_NAME = "ARR bridge";
export const BAR_NAME = "Pipeline behind the bridge";

/**
 * The kit's own series palette, `DEFAULT_SERIES_PALETTE` in
 * `react/src/components/chart/engine/theme.ts`; `resolveSeriesColors` indexes it
 * by position and wraps past the end.
 */
export const PALETTE_FIRST = "#8b5cf6";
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
export const paletteColourOf = (paletteIndex: number): string =>
  PALETTE[paletteIndex % PALETTE.length];

/** The three route colours `WaterfallSeries` falls back to. */
export const DEFAULT_UP = "#10b981";
export const DEFAULT_DOWN = "#f43f5e";
export const DEFAULT_TOTAL = "#818cf8";

/** What the caller can name instead, through `colors`. */
export const CALLER_UP = "#0d9488";
export const CALLER_DOWN = "#be123c";
export const CALLER_TOTAL = "#4338ca";
/** A colour string handed to `color`, which the painter never looks at. */
export const STATIC_COLOUR = "#0ea5e9";
/** The colour the accessor route paints. */
export const ACCESSOR_COLOUR = "#a855f7";

/** The connector's own paint, from the painter. */
export const CONNECTOR_DASH = "3 3";

// ── The rows ─────────────────────────────────────────────────────────────────

export interface WfRow {
  name: string;
  value?: number;
  /** The kit's total test is `Boolean(...)`, so anything truthy is a total. */
  isTotal?: boolean | string | number;
  kind?: string;
  color?: string;
  core?: number;
  incr?: number;
}

export interface RowSet {
  id: string;
  label: string;
  rows: WfRow[];
  /** Whether this set's steps are carried by `core` + `incr` layers. */
  layered?: boolean;
  note: string;
}

/**
 * The four shipped sets are imported from `../data`, so the stage paints the
 * rows the examples paint; the rest exist to make the arithmetic observable.
 */
export const ROW_SETS: readonly RowSet[] = [
  {
    id: "arr",
    label: "ARR bridge",
    rows: waterfallArr as WfRow[],
    note: "an opening total, six floating drivers, a closing total",
  },
  {
    id: "eu",
    label: "EU revenue and spending",
    rows: waterfallEu as WfRow[],
    note: "four revenue steps, one of them exactly zero, a total, five spending steps, a deficit total",
  },
  {
    id: "carbon",
    label: "Carbon budget",
    rows: waterfallCarbon as WfRow[],
    note: "the set the horizontal example paints, rows each carrying their own colour",
  },
  {
    id: "ebitda",
    label: "EBITDA bridge",
    rows: waterfallEbitda as WfRow[],
    layered: true,
    note: "each step carried by a core and an incremental layer",
  },
  {
    id: "rising",
    label: "One step rises above the first",
    rows: [
      { name: "Open", value: 40, isTotal: true },
      { name: "Up", value: 90 },
      { name: "Down", value: -20 },
      { name: "Close", value: 110, isTotal: true },
    ],
    note: "a bridge whose tallest bar is not its opening total",
  },
  {
    id: "flat",
    label: "Every step the same",
    rows: [
      { name: "A", value: 7 },
      { name: "B", value: 7 },
      { name: "C", value: 7 },
    ],
    note: "nothing total, so the bridge only ever climbs",
  },
  {
    id: "untitled",
    label: "No total anywhere",
    rows: [
      { name: "First", value: 30 },
      { name: "Second", value: -12 },
      { name: "Third", value: 8 },
    ],
    note: "no row claims to be a total, so every bar floats from where the bridge stood",
  },
  {
    id: "falsy",
    label: "Totals that are not the word true",
    rows: [
      { name: "Open", value: 100, isTotal: "false" },
      { name: "Up", value: 20 },
      { name: "Flat", value: 0, isTotal: 0 },
      { name: "Close", value: 120, isTotal: 1 },
    ],
    note: "the total test is a truthiness test, so a row saying it is not a total is one anyway",
  },
  {
    id: "one",
    label: "A single step",
    rows: [{ name: "Alone", value: 55, isTotal: true }],
    note: "one bar, so there is no connector to draw",
  },
  {
    id: "zero",
    label: "Every step zero",
    rows: [
      { name: "One", value: 0 },
      { name: "Two", value: 0 },
    ],
    note: "zero-height bars, which the kit still lays out and still answers for",
  },
  {
    id: "empty",
    label: "No rows at all",
    rows: [],
    note: "the only state the kit calls empty",
  },
];

export const ROW_SET_IDS: readonly string[] = ROW_SETS.map((set) => set.id);
export const ROW_SET_LABELS: Record<string, string> = Object.fromEntries(
  ROW_SETS.map((set) => [set.id, set.label]),
);
export const rowsOf = (id: string): WfRow[] =>
  (ROW_SETS.find((set) => set.id === id) ?? ROW_SETS[0]).rows;
export const layeredOf = (id: string): boolean =>
  (ROW_SETS.find((set) => set.id === id) ?? ROW_SETS[0]).layered === true;

/** A row whose value the kit cannot read, to show what a non-finite step does. */
export const BROKEN_ROW: WfRow = { name: "Not a number", value: Number.NaN };

// ── The engine mirror: `computeWaterfallSteps` ──────────────────────────────

export interface WfLayer {
  name: string;
  value: number;
  color?: string;
}

export interface WfStep {
  category: string;
  delta: number;
  total: boolean;
  lo: number;
  hi: number;
  running: number;
  index: number;
  layers: WfLayer[] | null;
}

export interface BridgeOptions {
  /** How the kit decides a step is a total. */
  totalRule: "field" | "predicate" | "none";
  /** Whether the caller mounted `layersField`. */
  layers: boolean;
  /** The field the step value is read from. */
  valueField: "value" | "core";
}

const layersFor = (row: WfRow): WfLayer[] => [
  { name: "Core", value: row.core ?? 0 },
  { name: "Incremental", value: row.incr ?? 0 },
];

const isTotalBy = (row: WfRow, options: BridgeOptions): boolean => {
  if (options.totalRule === "none") return false;
  return Boolean(row.isTotal);
};

/**
 * The engine's own loop: data order is the bridge order, a total spans 0 →
 * value and resets the running total, anything else floats from where the
 * bridge stood, and a step carried by layers is worth their sum.
 */
export function stepsOf(rows: readonly WfRow[], options: BridgeOptions): WfStep[] {
  const steps: WfStep[] = [];
  let running = 0;
  rows.forEach((row, index) => {
    const total = isTotalBy(row, options);
    const layers = options.layers ? layersFor(row) : null;
    const raw = layers
      ? layers.reduce(
          (sum, layer) => sum + (Number.isFinite(layer.value) ? layer.value : 0),
          0,
        )
      : (row[options.valueField] ?? 0);
    const delta = Number.isFinite(raw) ? raw : 0;
    const lo = total ? 0 : running;
    const hi = total ? delta : running + delta;
    running = hi;
    steps.push({
      category: String(row.name),
      delta,
      total,
      lo,
      hi,
      running,
      index,
      layers,
    });
  });
  return steps;
}

export const kindsOf = (steps: readonly WfStep[]): ("total" | "down" | "up")[] =>
  steps.map((step) => (step.total ? "total" : step.delta < 0 ? "down" : "up"));

/**
 * The value domain the root builds: the spans, never the raw values, with
 * zero forced in because a waterfall is counted as a bar
 * (`ChartRoot.tsx` — "feed the spans (and the zero baseline) into the domain").
 */
export function domainOf(steps: readonly WfStep[]): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const step of steps) {
    min = Math.min(min, step.lo, step.hi);
    max = Math.max(max, step.lo, step.hi);
  }
  if (!Number.isFinite(min)) return [0, 1];
  if (min > 0) min = 0;
  if (max < 0) max = 0;
  if (min === max) return [min, min + 1];
  return [min, max];
}

/** Where the running total stands after a step: the connector's level. */
export const runningLevelOf = (steps: readonly WfStep[], index: number): number =>
  steps[index]?.hi ?? 0;

/** Layer segments, stacked from the step's own `lo` edge by signed value. */
export function layerSpansOf(step: WfStep): { start: number; end: number }[] {
  if (!step.layers) return [];
  let cursor = step.lo;
  return step.layers.map((layer) => {
    const start = cursor;
    cursor += layer.value;
    return { start, end: cursor };
  });
}

// ── The colour mirror ────────────────────────────────────────────────────────

export type ColourMode = "kit" | "trio" | "accessor" | "static";

/**
 * What a bar is painted with: the per-datum accessor if one was passed, else
 * the caller's trio, else the kit's own three. A string `color` appears in
 * none of these branches — the painter reads `waterfallColorAccessor` and
 * `waterfallColors`, and `descriptor.color` only ever reaches the legend and
 * the card.
 */
export function barColourOf(
  kind: "total" | "down" | "up",
  mode: ColourMode,
  row: WfRow,
): string {
  if (mode === "accessor") return row.color ?? ACCESSOR_COLOUR;
  if (mode === "trio")
    return kind === "total" ? CALLER_TOTAL : kind === "down" ? CALLER_DOWN : CALLER_UP;
  return kind === "total" ? DEFAULT_TOTAL : kind === "down" ? DEFAULT_DOWN : DEFAULT_UP;
}

/** The colour the chip and the card's dot carry: the series colour, whatever the bars wear. */
export const seriesColourOf = (mode: ColourMode, paletteIndex = 0): string =>
  mode === "static" ? STATIC_COLOUR : paletteColourOf(paletteIndex);

// ── The label mirror ─────────────────────────────────────────────────────────

/** `defaultLabel` in the painter, character for character. */
export const defaultLabelOf = (value: number): string =>
  `${value > 0 ? "+" : ""}${Number.isInteger(value) ? value : value.toFixed(2)}`;

/** The signed dollar form the ARR example uses for its own labels. */
export const currencyLabelOf = (value: number): string =>
  `${value > 0 ? "+" : ""}$${value}M`;

/** A label that keeps the sign the painter has already accounted for. */
export const signedLabelOf = (value: number): string =>
  `${value > 0 ? "+" : value < 0 ? "-" : ""}$${Math.abs(value)}M`;

/**
 * Where the painter puts a label: above the bar when the step is positive or
 * total, below it otherwise — measured off the GROWN rect, so mid-entrance the
 * label rides the bar that is still arriving.
 */
export const labelSideOf = (step: WfStep): "above" | "below" =>
  step.delta >= 0 || step.total ? "above" : "below";

// ── Reading the painted DOM ─────────────────────────────────────────────────

export interface PaintedBar {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  rx: number | null;
  opacity: string | null;
}

const num = (node: Element, name: string): number =>
  Number(node.getAttribute(name) ?? "0");

const styleOf = (node: Element): string => node.getAttribute("style") ?? "";

const opacityIn = (style: string): string | null => {
  const found = /opacity:\s*([^;]+)/u.exec(style);
  return found ? found[1].trim() : null;
};

/**
 * How far a painted node has come in. The series hands an `opacity` ATTRIBUTE to
 * each rect, label and connector — the entrance progress lands there, not in a
 * `style` string — while only the wrapping group carries a style. Read whichever
 * the node actually carries, so a bar mid-entrance and a bar at rest are told apart.
 */
const nodeOpacity = (node: Element): string | null =>
  node.getAttribute("opacity") ?? opacityIn(styleOf(node));

/** The rects the series wrote itself: one per unlayered step. */
export function barsOf(group: Element | null): PaintedBar[] {
  if (!group) return [];
  return Array.from(group.querySelectorAll(BAR_SELECTOR)).map((node) => ({
    x: num(node, "x"),
    y: num(node, "y"),
    width: num(node, "width"),
    height: num(node, "height"),
    fill: node.getAttribute("fill") ?? "",
    rx: node.hasAttribute("rx") ? num(node, "rx") : null,
    opacity: nodeOpacity(node),
  }));
}

/** The rects inside a layered step's own `<g>`, in the order painted. */
export function layerRectsOf(group: Element | null): PaintedBar[][] {
  if (!group) return [];
  return Array.from(group.querySelectorAll(LAYER_GROUP_SELECTOR)).map((host) =>
    Array.from(host.querySelectorAll(LAYER_RECT_SELECTOR)).map((node) => ({
      x: num(node, "x"),
      y: num(node, "y"),
      width: num(node, "width"),
      height: num(node, "height"),
      fill: node.getAttribute("fill") ?? "",
      rx: node.hasAttribute("rx") ? num(node, "rx") : null,
      opacity: nodeOpacity(node),
    })),
  );
}

export interface PaintedConnector {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dash: string | null;
  stroke: string | null;
  opacity: string | null;
}

export function connectorsOf(group: Element | null): PaintedConnector[] {
  if (!group) return [];
  return Array.from(group.querySelectorAll(CONNECTOR_SELECTOR)).map((node) => ({
    x1: num(node, "x1"),
    y1: num(node, "y1"),
    x2: num(node, "x2"),
    y2: num(node, "y2"),
    dash: node.getAttribute("stroke-dasharray"),
    stroke: node.getAttribute("stroke"),
    opacity: nodeOpacity(node),
  }));
}

export interface PaintedLabel {
  text: string;
  x: number;
  y: number;
  anchor: string | null;
  weight: string | null;
  opacity: string | null;
}

export function labelsOf(group: Element | null): PaintedLabel[] {
  if (!group) return [];
  return Array.from(group.querySelectorAll(LABEL_SELECTOR)).map((node) => ({
    text: (node.textContent ?? "").trim(),
    x: num(node, "x"),
    y: num(node, "y"),
    anchor: node.getAttribute("text-anchor"),
    weight: node.getAttribute("font-weight"),
    opacity: nodeOpacity(node),
  }));
}

/** The `<g>` opacity, which carries the entrance and the dim together. */
export const groupOpacityOf = (group: Element | null): string => {
  if (!group) return "";
  return opacityIn(styleOf(group)) ?? "";
};

export const groupPointerEventsOf = (group: Element | null): string => {
  if (!group) return "";
  const found = /pointer-events:\s*([^;]+)/u.exec(styleOf(group));
  return found ? found[1].trim() : "";
};

export const seriesIdOf = (group: Element | null): string =>
  group?.getAttribute("data-chart-series") ?? "";

export const seriesIdsOf = (container: Element | null): string[] =>
  Array.from(container?.querySelectorAll(SERIES_GROUP_SELECTOR) ?? []).map(
    (node) => node.getAttribute("data-chart-series") ?? "",
  );

/**
 * Fit a straight line between value space and the painted pixels, using the
 * bars themselves: the top edge of a bar is the mapped far end of its span and
 * the bottom edge is the mapped near end. If the kit painted from the raw
 * values rather than the running spans, the residuals blow up, which is what
 * the stage reports and the tests measure.
 */
export interface PixelFit {
  /** Pixels per unit of value, negative for a normal y axis. */
  slope: number;
  /** Pixel of value 0. */
  offset: number;
  /** Worst distance between a painted edge and the edge the spans predict. */
  maxError: number;
  /** How many bars the fit was solved from. */
  anchors: number;
}

export function fitOf(
  bars: readonly PaintedBar[],
  steps: readonly WfStep[],
  horizontal: boolean,
): PixelFit | null {
  const edges = bars
    .map((bar, index) => {
      const step = steps[index];
      if (!step) return null;
      const near = horizontal ? bar.x : bar.y;
      const far = horizontal ? bar.x + bar.width : bar.y + bar.height;
      const topValue = Math.max(step.lo, step.hi);
      const bottomValue = Math.min(step.lo, step.hi);
      const top = horizontal ? far : near;
      const bottom = horizontal ? near : far;
      return { top, bottom, topValue, bottomValue };
    })
    .filter((edge): edge is { top: number; bottom: number; topValue: number; bottomValue: number } =>
      edge !== null && Math.abs(edge.bottom - edge.top) > 1,
    );
  if (edges.length < 2) return null;
  const ordered = [...edges].sort(
    (left, right) => right.topValue - right.bottomValue - (left.topValue - left.bottomValue),
  );
  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  if (!first || !last) return null;
  const span = first.topValue - last.topValue;
  if (Math.abs(span) < 1e-9) return null;
  const slope = (first.top - last.top) / span;
  const offset = first.top - slope * first.topValue;
  let maxError = 0;
  for (const edge of edges) {
    maxError = Math.max(
      maxError,
      Math.abs(edge.top - (slope * edge.topValue + offset)),
      Math.abs(edge.bottom - (slope * edge.bottomValue + offset)),
    );
  }
  return { slope, offset, maxError, anchors: edges.length };
}

/** The value a painted pixel sits at, given a fit. */
export const valueAtPixel = (fit: PixelFit, pixel: number): number =>
  (pixel - fit.offset) / fit.slope;

/** The pixel a value sits at, given a fit. */
export const pixelOfValue = (fit: PixelFit, value: number): number =>
  fit.slope * value + fit.offset;

export interface Chip {
  name: string;
  pressed: string | null;
  colour: string | null;
  shapes: string[];
  struck: boolean;
}

/** Legend chips, read as painted rather than as configured. */
export function chipsOf(container: Element | null): Chip[] {
  return Array.from(container?.querySelectorAll(LEGEND_BUTTON_SELECTOR) ?? []).map(
    (node) => {
      const style = styleOf(node);
      return {
        name: (node.textContent ?? "").trim(),
        pressed: node.getAttribute("aria-pressed"),
        colour:
          node.querySelector("rect[fill]")?.getAttribute("fill") ??
          node.querySelector("circle[fill]")?.getAttribute("fill") ??
          node.querySelector("line[stroke]")?.getAttribute("stroke") ??
          null,
        shapes: Array.from(node.querySelectorAll("svg *"))
          .map((shape) => shape.tagName.toLowerCase())
          .filter((tag, index, all) => all.indexOf(tag) === index)
          .sort(),
        struck: /line-through/u.test(style),
      };
    },
  );
}

export interface CardReading {
  header: string;
  rows: { name: string; figure: string; dot: string | null }[];
}

/** The tooltip card as HTML the kit wrote, split into the parts that matter. */
export function cardReading(container: Element | null): CardReading {
  const card = container?.querySelector(CARD_SELECTOR);
  if (!card) return { header: "", rows: [] };
  const header = (card.firstElementChild?.textContent ?? "").trim();
  const rows = Array.from(card.querySelectorAll("[style*='tabular-nums']")).map(
    (figure) => {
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
    },
  );
  return { header, rows };
}

/** A colour as the browser would compute it, so hex and name compare fairly. */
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

// ── The prop tables ──────────────────────────────────────────────────────────

export interface PropDoc {
  name: string;
  type: string;
  default?: string;
  description: ReactNode;
}

export const WATERFALL_ROOT_TABLE: PropDoc[] = [
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the bridge is laid out in. Width comes from the container, which in a test environment has none, so the plot keeps the kit's own fallback width.",
  },
  {
    name: "axes",
    type: "boolean",
    default: "true",
    description:
      "Strips the cartesian axis chrome and takes back the margins the axes reserved. The scales, the hover and the card are untouched by it: a bridge with the axes off still paints every bar and still answers the pointer.",
  },
  {
    name: "animation",
    type: "false | { duration, easing, type }",
    default: "undefined",
    description:
      "The one clock this chart has. Handed nothing at all the kit grows linearly rather than easing out, and type only ever matters as the difference between arriving and arriving twice as faintly.",
  },
  {
    name: "loading / loaderType",
    type: "boolean / 'skeleton' | 'spinner' | 'progress'",
    description:
      "A skeleton stands in the root's place; a spinner or a progress bar is laid over a bridge that keeps painting underneath. The box says aria-busy for all three.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "Clamped to 0…1 and applied to a series the pointer is not on. Alone in a root a bridge has no sibling to dim, so it reads as nothing.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The name the box is announced under when no title is mounted. The prop is called ariaLabel, not aria-label.",
  },
];

export const WATERFALL_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "The steps, in bridge order. The order is the accumulation: nothing is sorted, and a step's base is wherever the running total stood when it arrived.",
  },
  {
    name: "categoryXField",
    type: "column name or fn",
    default: '"category"',
    description:
      "The band the bar stands on, and the only thing the pointer is resolved against.",
  },
  {
    name: "valueYField",
    type: "column name or fn",
    default: '"value"',
    description:
      "Read for the step value only when no layersField was passed. Once layers arrive the bar's height is the sum of the layers and this field is read for nothing.",
  },
  {
    name: "totalField",
    type: "column name or fn",
    description:
      "A truthy test naming the steps that anchor at zero and reset the running total to their own value. Without it every step floats, including the first.",
  },
  {
    name: "layersField",
    type: "column name or fn",
    description:
      "The layers a step is built from. The step is worth their sum, and each layer is painted from the previous layer's edge in the direction of its own sign.",
  },
  {
    name: "orientation",
    type: "'vertical' | 'horizontal'",
    default: "'vertical'",
    description:
      "Horizontal transposes the whole cartesian root, not just this series: any other bar in the box turns with it.",
  },
  {
    name: "colors",
    type: "{ up, down, total }",
    description:
      "The three route colours. Only these three exist, so a step is never painted by its own name or its row.",
  },
  {
    name: "color",
    type: "column name or fn",
    description:
      "A function here is read per datum and wins over the trio. A string here never reaches a bar at all: it lands in the legend chip and the card's dot, and the bars keep the colours they had.",
  },
  {
    name: "valueLabels",
    type: "boolean",
    default: "true",
    description:
      "The figure written beside each bar. Off, the bars are the only reading on the page.",
  },
  {
    name: "valueLabelFormat",
    type: "(delta, item, index) => string",
    description:
      "Handed the step value — the sum of the layers where there are layers — and the datum, never the running total the bar is standing on.",
  },
  {
    name: "connectors",
    type: "boolean",
    default: "false",
    description:
      "The dashed line from a step's far edge to the next bar's near edge, drawn at the running total the step left behind — the settled level, not the edge of a bar that is still growing.",
  },
  {
    name: "cornerRadius",
    type: "number",
    default: "0",
    description:
      "Clamped to half the bar's own width and height, and never applied to a layer rect: a layered step has square segments whatever this says.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The words the legend chip and the card's name slot carry. Left out, both fall back to the automatic series id, so the chip reads series-0.",
  },
  {
    name: "id",
    type: "string",
    description:
      "The handle the series matches itself to. Two bridges in one root without ids is one bridge painted twice: both groups answer to the automatic id series-0, and the second chip hides nothing.",
  },
  {
    name: "animation",
    type: "ChartAnimation",
    description:
      "Declared on the series and read by nobody; the root's animation is the only clock any bar obeys.",
  },
];

export const WATERFALL_FEATURE_TABLE: PropDoc[] = [
  {
    name: "Chart.Legend · orientation",
    type: "'horizontal' | 'vertical'",
    description:
      "One chip per bridge, addressing the series rather than the steps, and its swatch is a line: the legend has no case for a waterfall, so it falls through to the default.",
  },
  {
    name: "Chart.Tooltip · rows",
    type: "(item) => { label, value, color }[]",
    description:
      "Without it the card writes one row: the series name, which is empty when no name was passed, and the step value. The running total the bar is standing on appears nowhere in it.",
  },
  {
    name: "Chart.Tooltip · headerFormat",
    type: "(rawX) => string",
    description:
      "The header is the category the pointer snapped to, whatever the card's rows then say about it.",
  },
  {
    name: "Chart.Hover",
    type: "component",
    description:
      "Mounts the transparent rect that catches the pointer. Without it a bridge answers nothing, however clearly its bars are painted.",
  },
  {
    name: "Chart.XAxis · tickCount",
    type: "number",
    description:
      "Ignored on a band axis: the categories are the domain, so one tick stands for each step and nothing thins them.",
  },
  {
    name: "Chart.YAxis · domain",
    type: "[number, number]",
    description:
      "Left to itself the domain is the bridge's spans, not its step values, widened to include zero.",
  },
];

// ── The excerpts ─────────────────────────────────────────────────────────────
//
// Quotations, not paraphrases: every line below has to be found, byte-identical
// and apart from the two spaces of indent, in the file its `filename` names. The
// snippet test walks them.

export interface Excerpt {
  from: string;
  filename: string;
  code: string;
}

const ENGINE = "react/src/components/chart/engine/series/waterfall.ts";
const SERIES = "react/src/components/chart/react/series/WaterfallSeries.tsx";
const ROOT = "react/src/components/chart/react/ChartRoot.tsx";
const UTILS = "react/src/components/chart/react/series-utils.ts";
const LEGEND = "react/src/components/chart/react/features/Legend.tsx";

/** Two spaces of indent, so an excerpt reads as a quotation and not as code. */
const lines = (...entries: string[]): string =>
  entries.map((entry) => `  ${entry}`).join("\n");

export const WATERFALL_SERIES_EXCERPTS: Excerpt[] = [
  {
    from: `${UTILS} — what the descriptor keeps of the caller's props, including the two that go nowhere`,
    filename: UTILS,
    code: lines(
      '      color: typeof wp.color === "function" ? undefined : wp.color,',
      "      paletteIndex,",
      "      data,",
      "      xAccessor: (item, i) => xAccessor(item, i),",
      "      yAccessor: (_item, i) => steps[i]?.delta ?? 0,",
      '      waterfallOrientation: wp.orientation ?? "vertical",',
      "      waterfallColors: wp.colors,",
      "      waterfallColorAccessor:",
      '        typeof wp.color === "function"',
      "          ? (item, i) => (wp.color as (i: unknown, n: number) => string)(item, i)",
      "          : undefined,",
      "      waterfallValueLabels: wp.valueLabels ?? true,",
    ),
  },
  {
    from: `${UTILS} — the connectors have a default the interface does not document, and the corners have none at all`,
    filename: UTILS,
    code: lines(
      "      waterfallConnectors: wp.connectors ?? false,",
      "      waterfallCornerRadius: wp.cornerRadius,",
      "      waterfallSpans: spans,",
    ),
  },
  {
    from: `${SERIES} — the only colour routing a step gets: the accessor, then one of three named roles, then the kit's own`,
    filename: SERIES,
    code: lines(
      "      const baseColor =",
      "        (d.waterfallColorAccessor",
      "          ? d.waterfallColorAccessor(item, i)",
      "          : undefined) ??",
      "        (kind === \"total\"",
      "          ? d.waterfallColors?.total ?? DEFAULT_TOTAL",
      '          : kind === "down"',
      "            ? d.waterfallColors?.down ?? DEFAULT_DOWN",
      "            : d.waterfallColors?.up ?? DEFAULT_UP);",
    ),
  },
  {
    from: `${SERIES} — the entrance, which grows from the edge a step stands on rather than from the axis`,
    filename: SERIES,
    code: lines(
      "  const growAt = (b: WfBar, prog: number): GrownBar => {",
      "    if (!d || !vs) return { x: b.x, y: b.y, w: b.width, h: b.height };",
      "    const map = (v: number) => (vs as ContinuousScale).map(v);",
      "    // The bar grows from its start (lo) edge toward hi: up when hi > lo",
      "    // (vertical), right when hi > lo (horizontal).",
      "    const lo = d.waterfallSpans?.[b.index]?.[0] ?? 0;",
      "    const hi = d.waterfallSpans?.[b.index]?.[1] ?? 0;",
      "    if (!horizontal) {",
      "      const loY = map(lo);",
      "      const h = b.height * prog;",
      "      return hi >= lo",
      "        ? { x: b.x, y: loY - h, w: b.width, h }",
      "        : { x: b.x, y: loY, w: b.width, h };",
      "    }",
    ),
  },
  {
    from: `${SERIES} — a step with layers becomes a group of square segments; only a step without them gets a rounded rect`,
    filename: SERIES,
    code: lines(
      "        return (",
          "          <rect",
      "            key={b.index}",
      "            x={b.x}",
      "            y={b.y}",
      "            width={Math.max(0, b.width)}",
      "            height={Math.max(0, b.height)}",
      "            rx={r}",
      "            ry={r}",
      "            fill={b.color}",
      "            opacity={entranceOp}",
      "          />",
      "        );",
    ),
  },
];

export const WATERFALL_ENGINE_EXCERPTS: Excerpt[] = [
  {
    from: `${ENGINE} — the whole of the bridge: one running total, data order, and the two ways a step can start`,
    filename: ENGINE,
    code: lines(
      "  let running = 0;",
      "  input.data.forEach((item, index) => {",
      "    const isTotal = input.totalField ? Boolean(input.totalField(item, index)) : false;",
      "    const layers = input.layersField ? input.layersField(item, index) : undefined;",
      "    const delta = layers",
      "      ? layers.reduce((a, l) => a + (Number.isFinite(l.value) ? l.value : 0), 0)",
      "      : input.valueField(item, index);",
      "    const d = Number.isFinite(delta) ? delta : 0;",
      "    let lo: number;",
      "    let hi: number;",
      "    if (isTotal) {",
      "      // Total bar: 0 → value; the bridge continues from `value`.",
      "      lo = 0;",
      "      hi = d;",
      "      running = d;",
      "    } else {",
      "      lo = running;",
      "      hi = running + d;",
      "      running = hi;",
      "    }",
    ),
  },
  {
    from: `${ENGINE} — what the root is handed to build the value domain out of: the spans, never the deltas`,
    filename: ENGINE,
    code: lines(
      "    steps.push({",
      "      category: String(input.categoryField(item, index)),",
      "      delta: d,",
      "      total: isTotal,",
      "      layers,",
      "      lo,",
      "      hi,",
      "      running,",
      "      item,",
      "      index,",
      "    });",
      "  });",
      "  return { steps, spans: steps.map((s) => [s.lo, s.hi]) };",
    ),
  },
  {
    from: `${ROOT} — the domain, taken from the spans and then widened to the ground`,
    filename: ROOT,
    code: lines(
      '    if (d.type === "waterfall" && d.waterfallSpans) {',
      "      // Waterfall bars span the running-total range, not the deltas —",
      "      // feed the spans (and the zero baseline) into the domain.",
      "      for (const [lo, hi] of d.waterfallSpans) {",
      "        min = Math.min(min, lo);",
      "        max = Math.max(max, hi);",
      "      }",
      "      continue;",
      "    }",
    ),
  },
];

export const WATERFALL_ROOT_EXCERPTS: Excerpt[] = [
  {
    from: `${ROOT} — what the pointer resolves a sideways bar by, and what it hands the card`,
    filename: ROOT,
    code: lines(
      "        if (bestCat === null || bestDist > bandY.bandWidth) return null;",
      "        const items = cartVisible.flatMap((s) => {",
      "          const d = s.descriptor;",
      '          if (d.type !== "waterfall") return [];',
      "          for (let i = 0; i < d.data.length; i++) {",
      "            if (String(d.xAccessor(d.data[i], i)) !== bestCat) continue;",
      "            const v = d.yAccessor?.(d.data[i], i);",
      "            if (v === null || v === undefined || !Number.isFinite(v as number))",
      "              continue;",
      "            return [",
      "              {",
      "                seriesId: d.id,",
      "                name: d.name,",
      "                color: s.color,",
      "                value: v as number,",
    ),
  },
  {
    from: `${ROOT} — a bridge counts as a bar for the domain, so the axis is pulled down to the ground`,
    filename: ROOT,
    code: lines(
      "  if (hasBar) {",
      "    // Bars anchor at zero when the data is all positive/negative.",
      "    if (min > 0) min = 0;",
      "    if (max < 0) max = 0;",
      "  } else {",
    ),
  },
  {
    from: `${LEGEND} — the list of kinds with a glyph of their own, which a waterfall is not in`,
    filename: LEGEND,
    code: lines(
      '    if (d.type === "bar") swatch = "bar";',
      '    else if (d.type === "polar") swatch = "bar";',
      '    else if (d.type === "pie" || d.type === "scatter") swatch = "circle";',
      '    else if (d.type === "candlestick") swatch = "candle";',
      "    else if (d.fillOpacity) swatch = \"area\";",
      "    else swatch = \"line\";",
    ),
  },
];

// ── The words, and who owns them ─────────────────────────────────────────────

export const WATERFALL_TRANSLATED_BY_CALLER: string[] = [
  "the step labels, which are strings out of the caller's own rows",
  "the chart title and subtitle, which the caller hands to Chart.Title",
  "the series name, which is what a named bridge puts on its chip and its card",
  "anything a caller writes through valueLabelFormat, rows or headerFormat",
];

export const WATERFALL_ENGLISH_ONLY: string[] = [
  "the empty-state words, which are the literal No data written into the root",
  "the plus sign the kit's own figure puts on a step that went up",
  "the two decimal places the kit's own figure gives a step that is not a whole number",
];

export const WATERFALL_NEVER_IN_CATALOG: string[] = [
  "Open ARR",
  "Closing ARR",
  "Expansion",
  "Core",
  "Incremental",
  "Step",
  "Move",
];

export const SPINNER_LOADING_KEY = "kit.spinner.loading";
export const SPINNER_LOADING_EN = "Loading";
export const SPINNER_LOADING_DE = "Wird geladen";

// ── The keyboard ─────────────────────────────────────────────────────────────

export interface KeyboardBinding {
  keys: string[];
  action: string;
}

export const WATERFALL_KEYBOARD: KeyboardBinding[] = [
  { keys: ["Tab"], action: "reaches the one control in the chart, the legend chip" },
  { keys: ["Enter"], action: "hides the bridge, or brings it back" },
  { keys: ["Space"], action: "does the same, because the chip is a real button" },
];

// ── The panel's plain language ───────────────────────────────────────────────

export const HINT_LEAD =
  "A bridge is a running total told one bar at a time: each step knows where the bridge stood before it arrived, and only the steps named as totals are allowed to stand on the ground.";

export const HINT_NO_TOTALS =
  "With no total named, the first step floats from zero like any other, so the bridge starts in mid-air and nothing ever resets the running total.";

export const HINT_TOTALS =
  "The named steps are painted from the zero line and reset the running total to their own value, which is why a total is the only bar whose height is its value rather than its distance travelled.";

export const HINT_LAYERS =
  "A stepped bar built from layers is worth their sum, so the bar's height and the figure beside it both answer to the layers and not to the value field the box still carries.";

export const HINT_HORIZONTAL =
  "Turning the bridge sideways transposes the whole cartesian root rather than this series alone: the categories ride a band y axis and the values are laid out along x.";

export const HINT_STATIC_COLOUR =
  "A colour string on color is written into the box and never reaches a bar: the painter reads the accessor and the trio, and a string only lands on the chip and the card's dot, so the bars keep the greens, reds and indigos they had.";

export const HINT_ACCESSOR_COLOUR =
  "A function on color is read per datum and wins over the trio, which is the only way a bridge paints a bar in a colour nobody named as up, down or total.";

export const HINT_TRIO =
  "The trio is the whole vocabulary: a step is up, down or total, and there is no route from a row's own name to the colour of its bar.";

export const HINT_CONNECTORS =
  "The dashed lines are struck at the level each step left the running total at, which is why they sit at the settled height even while the bars are still climbing to it.";

export const HINT_NO_LABELS =
  "With the figures switched off the bridge carries no numbers at all: the axis ticks are the only words left, and a step's value exists only in the card the pointer raises.";

export const HINT_UNNAMED =
  "A bridge with no name is announced in the chip by its automatic id while the card's name slot goes blank, which is the same absence read two ways.";

export const HINT_SECOND =
  "A second bridge mounted without an id finds the first descriptor and paints it again, so both groups carry the same rows, the same name and the same series id — which is why one chip has everything to hide and the other has nothing to hide at all.";

export const HINT_GUEST =
  "A bar series beside the bridge is its own entry in the chips, yet the box paints it under the same automatic id as the bridge, so the first chip takes both groups out of the box and the second chip's press is answered by nothing.";

export const HINT_ARIA =
  "While a title stands over the plot it is the title the box is announced under, and the name written for the box only reaches the markup once the title is switched off.";

export const HINT_EMPTY =
  "No rows is the only state the kit calls empty, and it says so in English that no catalogue owns.";

export const HINT_ZERO =
  "Zero steps are not the empty state: the kit lays a bar for each of them with no height at all, writes a figure beside each, and still answers the pointer for each.";

export const HINT_LOADER =
  "A skeleton replaces the bridge; a spinner or a progress bar overlays it, so the bars keep their places underneath and only the box claims to be busy.";

export const HINT_MOTION =
  "Every bar grows from the edge it stands on; what the entrance type decides is only whether the group fades in while it grows, which is the whole of what fade buys over grow.";

export const HINT_REDUCED =
  "With motion switched off the bridge arrives finished on its first frame, which is the same reading the kit gives a reader whose system asks for no motion at all.";

export const HINT_AXES_OFF =
  "The axes are chrome: switching them takes the strip and the ticks and hands the margins back, and every bar stays exactly where the scales put it.";

export const HINT_DEFAULT =
  "Every step floats from where the bridge stood, which is the whole of what a bridge is: read the bars as distances, not as amounts.";
