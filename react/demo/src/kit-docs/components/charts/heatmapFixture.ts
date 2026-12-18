/**
 * The Heatmap playground's fixture: the cell lists the stage paints, the arithmetic the page claims,
 * and the scrapers that read both back out of the painted document.
 *
 * A heatmap has no scales at all. `computeHeatmapCells` indexes a flat list of cells into a rows ×
 * cols grid, `computeHeatmapLayout` carves the plot box into a row-label gutter, the grid, a
 * column-label row and a legend strip, and `sampleColorStops` maps a value onto a multi-stop scale.
 * The series then paints what those three said, with its own gates on top: the gap shaved off the
 * rect, the radius clamped by the cell it rounds, the centre words dropped below 30 × 18, the
 * stagger that decides which cells exist at all.
 *
 * Everything below is a restatement of that maths, written from the source rather than imported from
 * it, so that a divergence between the painted grid and the arithmetic is a test failure instead of a
 * shared mistake. Nothing here is allowed to be the source of a number the stage asserts: the stage
 * reads the DOM and compares it against these functions.
 */
import type { KeyboardBinding, PropDoc } from "../../shared/A11ySections";

// ── Handle attributes ────────────────────────────────────────────────────────

export const STAGE_ATTR = "data-heatmap-stage";
export const PLOT_REPORT_ATTR = "data-heatmap-plot-report";
export const GRID_REPORT_ATTR = "data-heatmap-grid-report";
export const RAMP_REPORT_ATTR = "data-heatmap-ramp-report";
export const WORDS_REPORT_ATTR = "data-heatmap-words-report";
export const CARD_REPORT_ATTR = "data-heatmap-card-report";
export const LEGEND_REPORT_ATTR = "data-heatmap-legend-report";
export const POINTER_REPORT_ATTR = "data-heatmap-pointer-report";
export const PILL_REPORT_ATTR = "data-heatmap-pill-report";
export const ENTRANCE_REPORT_ATTR = "data-heatmap-entrance-report";
export const LOADER_REPORT_ATTR = "data-heatmap-loader-report";
export const PANEL_HINT_ATTR = "data-heatmap-panel-hint";

// ── Pieces of the painted document ───────────────────────────────────────────

export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
export const LOADER_SELECTOR = "[role='status']";
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
/** One painted cell: the group the series writes per cell, carrying its arrival opacity. */
export const CELL_GROUP_SELECTOR = `${SERIES_GROUP_SELECTOR} > g[opacity]`;
/** A pill: a plain group under the series group, with the rounded rect and its single word. */
export const PILL_GROUP_SELECTOR = `${SERIES_GROUP_SELECTOR} > g:not([opacity])`;
/** Centre words are eleven pixels at weight 600; the tier under them is nine at 500. */
export const VALUE_WORD_SELECTOR = "text[font-size='11'][font-weight='600']";
export const TIER_WORD_SELECTOR = "text[font-size='9'][font-weight='500']";
/** Row labels are the only right-aligned words; column labels hang at eleven, ramp ticks at ten. */
export const ROW_WORD_SELECTOR = "text[text-anchor='end'][font-size='11']";
export const COL_WORD_SELECTOR = "text[dominant-baseline='hanging'][font-size='11']";
export const RAMP_TICK_SELECTOR = "text[dominant-baseline='hanging'][font-size='10']";
/**
 * The stops of the gradient the strip is filled from. `linearGradient` cannot be written into a CSS
 * type selector — an HTML document compares a type selector against the lowercase local name, and the
 * element's is camelCase — so the stops are taken by their own tag and checked back to their gradient.
 */
export const RAMP_STOP_SELECTOR = "stop";
/**
 * Colours read out of an inline style come back through jsdom as `rgb(…)`, and a caption that prints
 * one looks — and reads — like scaffolding, so the stage prints the hex form instead.
 */
export const hexOf = (colour: string): string => {
  const value = colour.trim().toLowerCase();
  const parts = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(value);
  if (!parts) return value;
  const to = (piece: string): string => Number(piece).toString(16).padStart(2, "0");
  return `#${to(parts[1])}${to(parts[2])}${to(parts[3])}`;
};

/** An empty slot is still a rect: the series writes it with a transparent fill. */
export const EMPTY_SLOT_FILL = "transparent";
/** The ring the answered cell takes, in a light theme, at 1.5 px. */
export const HOVER_STROKE = "rgba(17,24,39,0.6)";
/** A pill's own two colours, chosen by its tone rather than by the ramp. */
export const PILL_RED = "#ef4444";
export const PILL_AMBER = "#f59e0b";
/** A pill's height is fixed and its width comes from the length of its label. */
export const PILL_HEIGHT = 18;
export const PILL_RADIUS = 9;
export const pillWidthOf = (label: string): number => label.length * 5.4 + 16;

export const CHART_TITLE = "Sensor drift by hall";
export const CHART_SUBTITLE = "one cell per hall and hour";
export const CHART_ARIA = "Heatmap of sensor drift by hall and hour";
export const SERIES_NAME = "Drift";
export const HEATMAP_FILENAME = "HeatmapChart.tsx";

// ── The cell lists ───────────────────────────────────────────────────────────

export interface CellRow {
  /** The row category the kit reads by default. */
  row: string;
  /** The column category the kit reads by default. */
  col: string;
  /** The reading, or null where the datum says so itself. */
  value: number | null;
  /** A second word for the rows, with a first-seen order of its own. */
  site: string;
  /** A second word for the columns. */
  band: string;
  /** A second number, so a reader can point the value at something else. */
  level: number | null;
}

type Tuple = [string, string, number | null];

/** Cells from tuples, with the fields the reader can point the grid at derived from them. */
const mkCells = (tuples: Tuple[], sites: Record<string, string>): CellRow[] =>
  tuples.map(([row, col, value]) => ({
    row,
    col,
    value,
    site: sites[row] ?? row.toUpperCase(),
    band: `${col.toLowerCase()}-band`,
    level: value === null ? null : Math.round(value * 2),
  }));

/** The two lists the sensors set implies — first-seen order, which is what the kit derives. */
export const SENSOR_ROWS = ["Hall A", "Hall B", "Loading bay", "Roof array"] as const;
export const SENSOR_COLS = ["06:00", "09:00", "12:00", "15:00", "18:00"] as const;

const SENSORS: CellRow[] = mkCells(
  [
    ["Hall A", "06:00", 8],
    ["Hall A", "09:00", 21],
    ["Hall A", "12:00", 47],
    ["Hall A", "15:00", 62],
    ["Hall A", "18:00", 35],
    ["Hall B", "06:00", 12],
    ["Hall B", "09:00", 26],
    // The kit never sees this pair at all: the slot is a gap, not a reading of nought.
    ["Hall B", "15:00", null],
    ["Hall B", "18:00", 44],
    ["Loading bay", "06:00", 31],
    ["Loading bay", "09:00", 55],
    ["Loading bay", "12:00", 94],
    ["Loading bay", "15:00", 71],
    ["Loading bay", "18:00", 58],
    ["Roof array", "06:00", 3],
    ["Roof array", "09:00", null],
    ["Roof array", "12:00", 18],
    ["Roof array", "15:00", 9],
    ["Roof array", "18:00", 5],
    // A second datum for a pair the grid already holds: the kit keeps the first it met.
    ["Hall B", "12:00", 33],
    ["Hall B", "12:00", 99],
  ],
  { "Hall A": "HA-01", "Hall B": "LB-02", "Loading bay": "RB-03", "Roof array": "HA-04" },
);

const POSITIVE: CellRow[] = mkCells(
  [
    ["North", "Q1", 12],
    ["North", "Q2", 19],
    ["North", "Q3", 27],
    ["North", "Q4", 33],
    ["South", "Q1", 14],
    ["South", "Q2", 22],
    ["South", "Q3", 31],
    ["South", "Q4", 48],
    ["East", "Q1", 16],
    ["East", "Q2", 18],
    ["East", "Q3", 24],
    ["East", "Q4", 29],
  ],
  { North: "N-1", South: "S-2", East: "E-3" },
);

const FLAT: CellRow[] = mkCells(
  [
    ["Rig 1", "Day 1", 7],
    ["Rig 1", "Day 2", 7],
    ["Rig 1", "Day 3", 7],
    ["Rig 2", "Day 1", 7],
    ["Rig 2", "Day 2", 7],
    ["Rig 2", "Day 3", 7],
    ["Rig 3", "Day 1", 7],
    ["Rig 3", "Day 2", 7],
    ["Rig 3", "Day 3", 7],
  ],
  { "Rig 1": "R-1", "Rig 2": "R-2", "Rig 3": "R-3" },
);

const SIGNED: CellRow[] = mkCells(
  [
    ["Drift", "Mon", -20],
    ["Drift", "Tue", -6],
    ["Drift", "Wed", 4],
    ["Drift", "Thu", 17],
    ["Slip", "Mon", -13],
    ["Slip", "Tue", 0],
    ["Slip", "Wed", 9],
    ["Slip", "Thu", 20],
    ["Grip", "Mon", -2],
    ["Grip", "Tue", 6],
    ["Grip", "Wed", -9],
    ["Grip", "Thu", 11],
  ],
  { Drift: "D-01", Slip: "S-02", Grip: "G-03" },
);

const CROWDED: CellRow[] = mkCells(
  Array.from({ length: 12 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => [`S${r + 1}`, `C${c + 1}`, ((r * 7 + c * 11) % 97) + 3] as Tuple),
  ).flat(),
  Object.fromEntries(Array.from({ length: 12 }, (_, r) => [`S${r + 1}`, `ST-${r + 1}`])),
);

const SPARSE: CellRow[] = mkCells(
  [
    ["Wing 1", "00-04", 18],
    ["Wing 1", "08-12", 46],
    ["Wing 1", "16-20", 12],
    ["Wing 2", "00-04", 7],
    ["Wing 2", "12-16", 39],
    ["Wing 2", "20-24", 21],
    ["Wing 3", "04-08", 25],
    ["Wing 3", "08-12", 63],
    ["Wing 3", "20-24", 4],
    ["Wing 4", "00-04", 30],
    ["Wing 4", "08-12", 15],
    ["Wing 4", "16-20", 52],
  ],
  { "Wing 1": "W-01", "Wing 2": "W-02", "Wing 3": "W-03", "Wing 4": "W-04" },
);

export interface MatrixSet {
  label: string;
  note: string;
  cells: CellRow[];
}

export const MATRIX_SETS: Record<string, MatrixSet> = {
  sensors: {
    label: "Four halls, five hours",
    note: "two slots the datum itself leaves empty, and one pair handed over twice with a different reading each time",
    cells: SENSORS,
  },
  positive: {
    label: "Quarters, none of them nought",
    note: "every reading is above nought, which is the case the scale says something surprising about",
    cells: POSITIVE,
  },
  flat: {
    label: "Nine rigs, one reading",
    note: "one reading repeated: the case that pins the scale’s low end to nought and leaves every cell at the very top of the ramp",
    cells: FLAT,
  },
  signed: {
    label: "Three faults, both sides of nought",
    note: "the only set whose low end the kit is willing to take from the data",
    cells: SIGNED,
  },
  crowded: {
    label: "Twelve stations, nine bands",
    note: "so many cells in the box that a centre word would have nowhere to stand",
    cells: CROWDED,
  },
  sparse: {
    label: "Four wings, half the hours missing",
    note: "a grid held together by empty slots",
    cells: SPARSE,
  },
  none: {
    label: "An array that came back empty",
    note: "nothing to index at all, which is the one case the kit prints a word of its own for",
    cells: [],
  },
};

export const DEFAULT_SET = "sensors";

/** The set's rows in the order the data lists them, which is the order the grid derives. */
export const cellsOf = (id: string): CellRow[] => MATRIX_SETS[id].cells.map((cell) => ({ ...cell }));

/** The kit's own order of first appearance, restated for a given field. */
export const firstSeenOf = (cells: CellRow[], field: "row" | "col" | "site" | "band"): string[] => {
  const seen: string[] = [];
  for (const cell of cells) {
    const key = String(cell[field]);
    if (!seen.includes(key)) seen.push(key);
  }
  return seen;
};

// ── The colour scale, restated ───────────────────────────────────────────────

export const KIT_STOPS = ["#dbeafe", "#3b82f6", "#7c3aed"];
export const TWO_STOPS = ["#f8fafc", "#0f766e"];
export const FOUR_STOPS = ["#fff7ed", "#fbbf24", "#ef4444", "#7f1d1d"];

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const channel = (v: number): string =>
  Math.round(Math.max(0, Math.min(255, v)))
    .toString(16)
    .padStart(2, "0");

/** Piecewise-linear RGB across the stops at equal intervals, clamped at both ends. */
export const sampleStops = (stops: string[], t: number): string => {
  if (stops.length === 0) return "#888888";
  if (stops.length === 1) return stops[0];
  const tt = Math.max(0, Math.min(1, t));
  const seg = tt * (stops.length - 1);
  const i = Math.min(Math.floor(seg), stops.length - 2);
  const f = seg - i;
  const a = hexToRgb(stops[i]);
  const b = hexToRgb(stops[i + 1]);
  return `#${channel(a[0] + (b[0] - a[0]) * f)}${channel(a[1] + (b[1] - a[1]) * f)}${channel(
    a[2] + (b[2] - a[2]) * f,
  )}`;
};

const luminance = (hex: string): number => {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrastWord = (hex: string): string => (luminance(hex) >= 0.4 ? "#0b1020" : "#ffffff");

/**
 * The domain the descriptor carries when nobody hands one over, in the order the kit does it: the
 * engine walks the cells, and if every reading it met sits above nought it drops the low end to
 * nought, and only then does the plumbing ask whether the two ends came out the same — which is why
 * a matrix of nothing but sevens gets a scale of 0 to 7 rather than the 0 to 1 a caller might expect.
 */
export const autoRangeOf = (values: (number | null)[]): [number, number] => {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v === null || !Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!Number.isFinite(min)) {
    min = 0;
    max = 0;
  } else if (min > 0) {
    min = 0;
  }
  return min === max ? [0, 1] : [min, max];
};

/** The true spread of a set, before the kit pins anything. */
export const trueRangeOf = (values: (number | null)[]): [number, number] => {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v === null || !Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!Number.isFinite(min)) return [0, 0];
  return [min, max];
};

export const fillForOf = (value: number, min: number, max: number, stops: string[]): string =>
  sampleStops(stops, (value - min) / (max - min || 1));

// ── The layout, restated ─────────────────────────────────────────────────────

export const COL_LABEL_HEIGHT = 24;
export const LEGEND_HEIGHT = 40;
export const GAP_DEFAULT = 3;
export const RADIUS_DEFAULT = 3;
export const LEGEND_TICKS_DEFAULT = 3;
/** A centre word needs thirty across and eighteen down, or the series writes no word at all. */
export const WORD_MIN_WIDTH = 30;
export const WORD_MIN_HEIGHT = 18;

export const gutterOf = (
  rows: string[],
  rowLabels: boolean,
  asked: number | null,
): number => {
  if (asked !== null) return asked;
  if (!rowLabels) return 0;
  const longest = rows.reduce((best, row) => Math.max(best, row.length), 0);
  return longest * 6.4 + 10;
};

export interface ExpectedLayout {
  gridX: number;
  gridY: number;
  gridW: number;
  gridH: number;
  cellW: number;
  cellH: number;
  legendY: number | null;
}

export const layoutOf = (input: {
  x: number;
  y: number;
  width: number;
  height: number;
  gutter: number;
  cols: number;
  rows: number;
  colLabels: boolean;
  legend: boolean;
}): ExpectedLayout => {
  const bottom =
    (input.colLabels ? COL_LABEL_HEIGHT : 0) + (input.legend ? LEGEND_HEIGHT : 0);
  const gridW = Math.max(input.width - input.gutter, 1);
  const gridH = Math.max(input.height - bottom, 1);
  return {
    gridX: input.x + input.gutter,
    gridY: input.y,
    gridW,
    gridH,
    cellW: gridW / Math.max(input.cols, 1),
    cellH: gridH / Math.max(input.rows, 1),
    legendY: input.legend ? input.y + gridH + (input.colLabels ? COL_LABEL_HEIGHT : 0) : null,
  };
};

/** The series' own stagger: rows walk, columns trail them at a third the pace. */
export const cellProgressOf = (
  progress: number,
  rowIdx: number,
  colIdx: number,
  colsCount: number,
): number => {
  if (progress >= 1) return 1;
  const order = rowIdx + colIdx * 0.35;
  const window = Math.max(colsCount + 8, 12) * 0.35;
  return Math.max(0, Math.min(1, (progress * (window + 4) - order * 0.35) / 3));
};

/** Below this the cell is not written at all, in either painter. */
export const ARRIVAL_FLOOR = 0.01;
/** A cell that has not arrived is scaled to this and grows from it. */
export const ARRIVAL_SCALE = 0.55;

/** The ramp's own tick wording, including the English shortening above a thousand. */
export const tickWordOf = (v: number): string => {
  if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
};

/** What the series prints when nobody hands it a formatter. */
export const bareWordOf = (value: number): string => value.toFixed(2);

/** The answer the page's own tier callback gives, restated so the stage can predict the words. */
export const tierWordOf = (value: number): string =>
  value >= 50 ? "high" : value >= 20 ? "mid" : "low";

/** The same callback as the line the Code view prints. */
export const TIER_EXPR = `tierLabel={(value) => (value >= 50 ? "high" : value >= 20 ? "mid" : "low")}`;

/** The value formatter the Code view prints, and the word it produces. */
export const VALUE_FORMAT_EXPR = "valueLabelFormat={(value) => `${value.toFixed(1)} u`}";
export const formattedWordOf = (value: number): string => `${value.toFixed(1)} u`;

/** The card formatter the Code view prints, and the word it produces. */
export const ITEM_FORMAT_EXPR = "itemFormat={(value) => `${value} units`}";
/**
 * The figure the card prints for an item. Without the caller's `itemFormat` the card runs the reading
 * through `formatSI`, which is the SIBLING rule to the strip's tick label, not the same one: this one
 * only reaches for a `k` at ten thousand, where the strip's words reach for one at a thousand.
 */
const trimZeroOf = (n: number): string => {
  const s = n.toFixed(1);
  return s.endsWith(".0") ? s.slice(0, -2) : s;
};

const formatSIOf = (value: number): string => {
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${trimZeroOf(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trimZeroOf(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${trimZeroOf(value / 1_000)}k`;
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
};

export const cardFigureOf = (value: number, formatted: boolean): string =>
  formatted ? `${value} units` : formatSIOf(value);

export const clampedRadiusOf = (radius: number, w: number, h: number): number =>
  Math.min(radius, w / 2, h / 2);

// ── Scrapers: everything read out of the painted document ────────────────────

export const stageOf = (root: ParentNode): HTMLElement => {
  const node = root.querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

export const cellGroupsOf = (root: ParentNode): Element[] =>
  Array.from(root.querySelectorAll(CELL_GROUP_SELECTOR));

export const rectOfCell = (cell: Element): Element | null => cell.querySelector("rect");

export const attrOf = (node: Element | null | undefined, name: string): string | null =>
  node?.getAttribute(name) ?? null;

export const numberAttrOf = (node: Element | null | undefined, name: string): number | null => {
  const raw = attrOf(node, name);
  if (raw === null || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

export const wordsOf = (root: ParentNode, selector: string): string[] =>
  Array.from(root.querySelectorAll(selector)).map((node) => textOf(node));

export const textOf = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").trim();

export const cellGroupsFor = (root: ParentNode, rowIdx: number, colIdx: number, cols: number): Element | null =>
  cellGroupsOf(root)[rowIdx * cols + colIdx] ?? null;

export const rampStopsOf = (root: ParentNode): string[] =>
  Array.from(root.querySelectorAll(RAMP_STOP_SELECTOR))
    .filter((stop) => (stop.parentElement?.tagName ?? "").toLowerCase() === "lineargradient")
    .map((stop) =>
      (stop.getAttribute("stop-color") ?? stop.getAttribute("stopColor") ?? "").toLowerCase(),
    );

export const pillGroupsOf = (root: ParentNode): Element[] =>
  Array.from(root.querySelectorAll(PILL_GROUP_SELECTOR)).filter(
    (group) => group.querySelector("rect[rx='9']") !== null,
  );

export interface ChipReading {
  name: string;
  colour: string;
  pressed: string;
  swatch: string;
}

/** The legend's chips: the series' word, the shape of its swatch and whether it is raised. */
export const chipsOf = (root: ParentNode): ChipReading[] =>
  Array.from(root.querySelectorAll(LEGEND_BUTTON_SELECTOR)).map((button) => {
    const mark = Array.from(button.querySelectorAll("rect, circle, line"))[0];
    const swatch = mark ? mark.tagName.toLowerCase() : "none";
    const colour = (mark?.getAttribute("fill") ?? mark?.getAttribute("stroke") ?? "").trim();
    return {
      name: (button.textContent ?? "").trim(),
      colour,
      pressed: button.getAttribute("aria-pressed") ?? "",
      swatch,
    };
  });

export const chipOf = (root: ParentNode): HTMLElement | null =>
  root.querySelector<HTMLElement>(LEGEND_BUTTON_SELECTOR);

export interface CardReading {
  header: string;
  rows: { name: string; value: string; colour: string }[];
}

/** The card the pointer raises: a header from the column and one row for the cell. */
export const cardOf = (root: ParentNode): CardReading | null => {
  const card = root.querySelector<HTMLElement>(CARD_SELECTOR);
  if (!card) return null;
  const boxes = Array.from(card.children);
  const header = boxes[0] && !boxes[0].querySelector("span") ? textOf(boxes[0]) : "";
  const rows = boxes
    .filter((rowEl) => rowEl.querySelectorAll("span").length > 0)
    .map((rowEl) => {
      const spans = Array.from(rowEl.querySelectorAll("span"));
      const dot = rowEl.querySelector("span[style*='border-radius']");
      return {
        name: spans[1] ? textOf(spans[1]) : textOf(spans[0] ?? rowEl),
        value: spans.length > 1 ? textOf(spans[spans.length - 1]) : "",
        colour: dot?.getAttribute("style")?.match(/background:\s*([^;]+)/)?.[1]?.trim() ?? "",
      };
    });
  return { header, rows };
};

export const seriesGroupOf = (root: ParentNode): Element | null =>
  root.querySelector(SERIES_GROUP_SELECTOR);

export const opacityOf = (node: Element | null | undefined): string | null => {
  if (!node) return null;
  const inline = String(node.getAttribute("style") ?? "");
  const match = /opacity:\s*([^;]+)/.exec(inline);
  if (match) return match[1].trim();
  return node.getAttribute("opacity");
};

/** The pointer layer the hover element writes; it sits outside the series group. */
export const hoverRectOf = (root: ParentNode): Element | null => {
  const plot = root.querySelector(PLOT_SELECTOR);
  if (!plot) return null;
  for (const rect of Array.from(plot.querySelectorAll("rect"))) {
    if ((rect.getAttribute("fill") ?? "") !== EMPTY_SLOT_FILL) continue;
    if (rect.closest(SERIES_GROUP_SELECTOR)) continue;
    return rect;
  }
  return null;
};

// ── The panel's own sentences ────────────────────────────────────────────────

export const HINT_LEAD =
  "a heatmap has no scales to configure: the grid, the ramp and the words are the whole of it, and the kit computes every one of them from the cells you hand it";

export const HINT_ORDER = (rows: number, cols: number, handed: boolean): string =>
  handed
    ? `the grid is ${rows} rows by ${cols} columns, cut from the lists the reader handed, which is what decides both the order and which readings the scale ever hears about: a category left out of a list loses its cells and its readings together, and a category in a list that the data never mentions is a row of nothing`
    : `the grid is ${rows} rows by ${cols} columns, cut from the order the rows and columns were first seen in the data rather than sorted, and nothing here is passed as an explicit row or column list`;

export type RangeMode = "given" | "empty" | "zero-flat" | "single" | "pinned" | "true";

export const HINT_RANGE = (low: number, high: number, mode: RangeMode): string =>
  mode === "given"
    ? `the scale was handed ${low} to ${high}, so a reading below the first end is painted the palest colour on the strip and one above the second is painted the deepest: neither is thrown away, both are simply off the scale the caller chose, and the two of them come out looking alike`
    : mode === "empty"
      ? `the grid kept no reading at all for the scale to run between, so the two ends come out as 0 and 1 and the strip words itself over a matrix that says nothing`
      : mode === "zero-flat"
        ? `every reading the grid kept is nought, so the two ends collapse and the kit hands the scale 0 and 1: every cell wears the colour the strip only reaches at its right end, and the strip says 0 to 1`
        : mode === "single"
          ? `every reading the grid kept is the same number above nought, so the low end is pinned to nought, every cell lands at the very top of the ramp, and the strip reads 0 to ${high} with only its right-hand colour ever worn`
          : mode === "pinned"
            ? `nobody handed the scale a range, so its low end is nought even though the smallest reading here is above it: the palest colour on the ramp is one no cell in this grid ever wears, and the scale runs to ${high}`
            : `the scale runs from ${low} to ${high}, which is the spread of the cells the grid kept, so the palest and the deepest colour on the strip are both worn by at least one cell`;

export const HINT_NULLS = (asked: boolean): string =>
  asked
    ? "an empty slot is given a fill of its own, but it is still the same rect the kit wrote without it, and the pointer never answers for it"
    : "an empty slot is written as a rect with a transparent fill, so the grid keeps its shape in the document even where there is nothing to read";

export const HINT_WORDS = (on: boolean, tier: boolean): string =>
  on
    ? tier
      ? "the centre carries the reading and the tier under it, and a tier is only ever painted under a reading that fit: a cell too small for the first is too small for the second, and neither is shrunk to make room"
      : "the centre carries the reading, and a cell too small for it is left silent rather than given a smaller word — the gate is on the painted size of the cell, so it moves with the gap, the gutter and the ramp"
    : "no centre words are asked for, so every rect carries a colour and nothing else; the tier is not available on its own, and asking for it buys a grid of silence";

export const HINT_RAMP = (low: number, high: number, ticks: number): string =>
  `the strip is eleven samples of the same function the cells are filled with, and the ${ticks} words under it name ${low} at one end and ${high} at the other, whatever the cells in between say`;

export const HINT_CARD = (named: boolean): string =>
  named
    ? "the series was given a name, and that name is what the card puts where the row label would stand: the row the cell sits in never reaches the card at all"
    : "the card is headed by the column the cell sits in and its single row is named for the row, while the colour beside it is the series colour and never the colour of the cell";

export const HINT_POINTER = (answered: boolean): string =>
  answered
    ? "the grid is hit by arithmetic on the cell grid, not by the rects: a point inside the gap between two cells still belongs to a cell, and a point on an empty slot answers nothing at all"
    : "nothing answers the pointer, because the grid is only hit-tested while no cartesian series shares the root";

export const HINT_PILL = (painted: number, asked: number): string =>
  asked === 0
    ? "no pill is asked for"
    : painted === asked
      ? "every pill found the row and column it was anchored to, and each is a rounded rect with one word in it, clamped inside the grid"
      : `${asked - painted} of the ${asked} pills were anchored on a row or column this grid does not hold, and they were dropped without a word about it`;

export const HINT_ENTRANCE = (mode: string, total: number): string =>
  mode === "off"
    ? "the entrance was switched off at the root, so the cells arrive written rather than drawn and there is no clock to watch: the same picture in the first frame as in the last"
    : `the clock is the root's alone, and it walks the grid row-major with the columns trailing at a third the pace: a cell that has not arrived yet is left out of the document altogether rather than drawn faint, and the pointer is answered from the index the kit built before the first frame, so an early pointer reaches a cell that is not yet on screen — of the ${total} cells in this grid the series has one entrance only, scaling and fading at once, whatever the root was asked to do`;

export const HINT_LOADING = (type: string, up: boolean): string =>
  !up
    ? "the loader is down and the grid is in the document"
    : type === "skeleton"
      ? "a skeleton stands in the root's place: the grid is not in the document while it is up"
      : "the grid stays painted underneath and the loader is laid over it, with the box around the whole thing saying aria-busy";

export const HINT_GUTTER = (asked: number | null, longest: number, painted: number): string => {
  const derived = Math.round((longest * 6.4 + 10) * 10) / 10;
  return asked === null
    ? `the gutter is ${painted} wide because the longest row label is ${longest} characters and the kit multiplies that by 6.4 and adds 10`
    : `the gutter was given ${asked}, which is what the grid now starts at: left to the labels themselves the kit would have made it ${derived} for a longest word of ${longest} characters, and nothing clamps a gutter the caller wrote`;
};

export const NOTHING_PAINTED = "nothing was painted";

// ── The API tables ───────────────────────────────────────────────────────────

const SERIES_FILE = "react/src/components/chart/react/series/HeatmapSeries.tsx";
const ENGINE_FILE = "react/src/components/chart/engine/series/heatmap.ts";
const ROOT_FILE = "react/src/components/chart/react/ChartRoot.tsx";
const UTILS_FILE = "react/src/components/chart/react/series-utils.ts";
const LEGEND_FILE = "react/src/components/chart/react/features/Legend.tsx";
const TOOLTIP_FILE = "react/src/components/chart/react/features/Tooltip.tsx";

export const HEATMAP_ROOT_TABLE: PropDoc[] = [
  {
    name: "height",
    type: "number",
    default: "400",
    description: "the box the grid is carved out of; the gutter, the column row and the strip are taken out of it before a cell is sized",
  },
  {
    name: "ariaLabel",
    type: "string",
    description: "what the box is announced as when no title is mounted — the title wins if both are there",
  },
  {
    name: "loading",
    type: "boolean | ReactNode",
    default: "false",
    description: "a boolean is answered by loaderType; a node is a legacy overlay of the caller's own",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    description: "only 'skeleton' takes the grid out of the document; the other two are laid over a grid that keeps painting, and with nothing given the loader picks its own spinner",
  },
  {
    name: "animation",
    type: "false | ChartAnimation",
    description: "the one clock any of this runs on; false hands every cell a finished frame, and the type inside the object is never read by this series",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description: "clamped to 0–1 and applied to the whole series group, which for a heatmap means the grid and its labels and its pills dim together",
  },
  {
    name: "renderer",
    type: "not a prop",
    description: "written by Chart.Svg and Chart.Canvas; the canvas branch paints the same grid with the same arithmetic and shares no element with the svg one",
  },
];

export const HEATMAP_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description: "one datum per cell, not one per row: a 4 × 5 grid is twenty entries, and a pair the list never mentions is an empty slot",
  },
  {
    name: "rows / cols",
    type: "string[]",
    description: "the categories in display order; derived from the order of first appearance when omitted, and a category left out of the list loses its cells and its readings from the scale",
  },
  {
    name: "categoryYField / categoryXField / valueField",
    type: "column name or fn",
    default: '"row" / "col" / "value"',
    description: "the three accessors; a value that is missing or not finite is an empty slot, and the first datum for a pair wins over any later one",
  },
  {
    name: "colorStops",
    type: "string[]",
    default: '["#dbeafe", "#3b82f6", "#7c3aed"]',
    description: "sampled as piecewise-linear RGB at equal intervals, so three stops is two segments and a single stop is one flat colour whatever the readings say",
  },
  {
    name: "domain",
    type: "[number, number]",
    default: "the matrix's own spread, with the low end pinned to nought",
    description: "the doc comment says data min/max; the code takes the min over the cells the grid kept, sends it to 0 whenever it is positive, and falls back to 0–1 when low and high are the same number",
  },
  {
    name: "nullColor",
    type: "string",
    description: "the fill for an empty slot; without it the slot is still a rect, with a transparent fill, and the canvas painter skips it entirely",
  },
  {
    name: "valueLabels",
    type: "boolean",
    default: "false",
    description: "the reading in the middle of the cell, formatted through valueLabelFormat or two decimals — and only when the cell measures more than 30 across and 18 down",
  },
  {
    name: "valueLabelFormat",
    type: "(value, item, index) => string",
    default: "two decimals",
    description: "handed the cell's own reading, its raw datum and the datum's index in the list",
  },
  {
    name: "tierLabel",
    type: "(value, item, index) => string | null",
    description: "the second line under the reading, painted at nine pixels and 72% opacity — and only under a reading that was painted, so it never appears on its own",
  },
  {
    name: "cellGap",
    type: "number",
    default: "3",
    description: "shaved off the painted rect, half a side each way, while the hit test keeps using the undimmed cell grid",
  },
  {
    name: "cornerRadius",
    type: "number",
    default: "3",
    description: "clamped by the cell it rounds, at half the smaller side",
  },
  {
    name: "rowLabels / colLabels",
    type: "boolean",
    default: "true / true",
    description: "the left gutter and the row under the grid; switching the row labels off also takes the gutter away, and the grid widens into it",
  },
  {
    name: "rowLabelWidth",
    type: "number",
    default: "longest label × 6.4 + 10",
    description: "a guess the kit makes in pixels, which is what the grid's left edge and every cell width are computed from",
  },
  {
    name: "showLegend",
    type: "boolean",
    default: "true",
    description: "the strip under the grid; it is a picture of the scale, not of the cells, and switching it off gives its height back to the rows",
  },
  {
    name: "legendTicks",
    type: "number",
    default: "3",
    description: "evenly spaced words along the strip, one at each end and none in between at 2, and one in the middle at 1",
  },
  {
    name: "annotations",
    type: "HeatmapAnnotation[]",
    description: "pills anchored to a row and a col; an anchor the grid does not hold is dropped silently, and the pill's width comes from the length of its own label",
  },
  {
    name: "name",
    type: "string",
    description: "the legend chip's word, and the word the card puts where the row label would stand",
  },
  {
    name: "color",
    type: "ChartColor",
    description: "the chip's swatch and the card's colour; the cells never look at it, because their fills come from the ramp",
  },
  {
    name: "animation",
    type: "boolean | 'grow' | 'fade'",
    description: "declared on the series props and read by nobody: the clock is the root's, and this series has one entrance that scales and fades a cell at once",
  },
];

export const HEATMAP_FEATURES_TABLE: PropDoc[] = [
  {
    name: "Chart.Legend",
    type: "element",
    description: "one chip for a heatmap, with a line swatch in the series colour and the series name; clicking it puts the whole group at opacity 0 and stops it taking the pointer, without removing a single cell from the document",
  },
  {
    name: "Chart.Tooltip",
    type: "element",
    description: "a card with one row per answered cell; its headerFormat is handed the column and its itemFormat the reading and the card's word for the row",
  },
  {
    name: "Chart.Hover",
    type: "element",
    description: "the element that mounts the rect catching the pointer; without it nothing is hit, and the grid is only hit-tested while no cartesian series is in the root",
  },
  {
    name: "Chart.Title",
    type: "element",
    description: "the words above the plot, and the string the box is announced as once it exists",
  },
];

// ── Excerpts ─────────────────────────────────────────────────────────────────

export interface Excerpt {
  from: string;
  filename: string;
  code: string;
}

const lines = (...entries: string[]): string =>
  entries.map((entry) => `  ${entry}`).join("\n");

export const HEATMAP_SERIES_EXCERPTS: Excerpt[] = [
  {
    from: `${SERIES_FILE} — the domain the cells are coloured against, and the fallback when nobody hands one over`,
    filename: SERIES_FILE,
    code: lines(
      "  const [min, max] = me.heatmapRange ?? [0, 1];",
      "  const stops = me.heatmapColorStops ?? DEFAULT_STOPS;",
      "  const span = max - min || 1;",
    ),
  },
  {
    from: `${SERIES_FILE} — the gap is shaved off the rect, the radius is clamped by the cell, and a cell too small for its reading is given none`,
    filename: SERIES_FILE,
    code: lines(
      "        const txt = hasValue && valueLabels && w > 30 && h > 18",
      "          ? valueFmt",
      "            ? valueFmt(cell.value as number, cell.data, cell.index)",
      "            : (cell.value as number).toFixed(2)",
      "          : null;",
    ),
  },
  {
    from: `${SERIES_FILE} — an empty slot is still written, with the fill the caller asked for or a transparent one`,
    filename: SERIES_FILE,
    code: lines(
      "        const fill = hasValue ? colorFor(cell.value as number) : nullColor ?? \"transparent\";",
    ),
  },
];

export const HEATMAP_ENGINE_EXCERPTS: Excerpt[] = [
  {
    from: `${ENGINE_FILE} — the first datum for a pair wins, and the scale's ends are taken from the cells the grid kept`,
    filename: ENGINE_FILE,
    code: lines(
      "    if (!byKey.has(key)) {",
      "      byKey.set(key, value);",
      "      byData.set(key, { data: item, index: i });",
      "    }",
    ),
  },
  {
    from: `${ENGINE_FILE} — where a positive minimum goes, which is why the palest colour on the ramp belongs to a reading the grid never had`,
    filename: ENGINE_FILE,
    code: lines(
      "  if (!Number.isFinite(min)) {",
      "    min = 0;",
      "    max = 0;",
      "  } else if (min > 0) {",
      "    min = 0;",
      "  }",
    ),
  },
  {
    from: `${ENGINE_FILE} — the strip and the cells are the same function sampled at the same places`,
    filename: ENGINE_FILE,
    code: lines(
      "  const tt = Math.max(0, Math.min(1, t));",
      "  const seg = tt * (stops.length - 1);",
      "  const i = Math.min(Math.floor(seg), stops.length - 2);",
    ),
  },
];

export const HEATMAP_ROOT_EXCERPTS: Excerpt[] = [
  {
    from: `${ROOT_FILE} — the grid is hit by arithmetic on the cell layout, and only while nothing cartesian is in the root`,
    filename: ROOT_FILE,
    code: lines(
      "      if (heatmapVisible.length > 0 && cartVisible.length === 0) {",
      "        const s = heatmapVisible[0];",
      "        const d = s.descriptor;",
    ),
  },
  {
    from: `${ROOT_FILE} — what the card is told about a cell, including the word it calls the row`,
    filename: ROOT_FILE,
    code: lines(
      "          rawX: cell.col,",
      "          items: [",
      "            {",
      "              seriesId: d.id,",
      "              name: d.name ?? cell.row,",
    ),
  },
  {
    from: `${UTILS_FILE} — the range the descriptor carries, which is not what the prop's own doc comment says`,
    filename: UTILS_FILE,
    code: lines(
      "      heatmapRange: hp.domain ?? (min === max ? [0, 1] : [min, max]),",
    ),
  },
];

// ── Keyboard and language ────────────────────────────────────────────────────

export const HEATMAP_KEYBOARD: KeyboardBinding[] = [
  { keys: ["Tab"], action: "reaches the legend chip, the only control in this chart's own tree" },
  { keys: ["Enter"], action: "presses the focused chip, which puts the grid at opacity 0 without removing it" },
  { keys: ["Space"], action: "presses the focused chip, the same answer as Enter" },
];

/** Nothing in the chart tree answers a key: asserted by a scan of every non-test source file. */
export const NO_KEY_HANDLER = "onKeyDown|onKeyUp|onKeyPress|tabIndex";

// ── Internationalisation ─────────────────────────────────────────────────────

export const SPINNER_LOADING_KEY = "kit.spinner.loading";
export const SPINNER_LOADING_EN = "Loading";
export const SPINNER_LOADING_DE = "Wird geladen";
export const NO_DATA_TEXT = "No data";

export const HEATMAP_TRANSLATED_BY_CALLER: readonly [string, string] = [
  "Everything a reader of a heatmap actually reads is a string the caller wrote: the row words and the column words come out of the cells untouched — no case change, no trimming, no locale — the title and the announced name are the caller's, the tier under a reading is the caller's callback, and the card's figure is the caller's itemFormat. A caller with a dictionary hands the kit a translated column and the whole grid follows.",
  "The kit's own contribution is shape, not words: where a word is put, how large it is, and what colour it is allowed to be. Even the centre reading is the caller's number the kit has not decided anything about — it is the raw value with toFixed(2) applied unless the caller says otherwise, which is a shape decision wearing a word's clothes.",
] as const;

export const HEATMAP_ENGLISH_ONLY: readonly [string, string, string] = [
  "Two English strings are written by this series. The first is the shortening on the ramp: a range reaching a thousand is divided by it and given a lower-case k, so a German reader sees 2,5k where the caller would have written 2.500. The second is the reading in the middle of a cell when no formatter was handed — the value put through toFixed with two decimals, a decimal point and no unit, for a matrix whose readings might be degrees, minutes or percent.",
  "The direction of a tier is not the kit's either, and that is the honest answer: the tier is a callback, so the words high and mid in this playground are the demo's English, not the kit's, and a kit that ships a tierLabel of INDEP, WEAK, MOD, STRONG in its own example is writing its own English into the grid one string at a time.",
  "What the kit uppercases, it does not uppercase at all: unlike the treemap's band, a heatmap never rewrites a caller's word — straße stays straße in the gutter, and the truncation a long row word suffers is a matter of the gutter being guessed at 6.4 pixels per character, not of the kit deciding anything about the word.",
] as const;

export const HEATMAP_NEVER_IN_CATALOG: readonly [string, string] = [
  "Nothing in this chart reaches a translation table. There is no useTranslation in the series's own file, no message id passed to a formatter, and no string the caller can ask the kit to translate on their behalf — and the empty-matrix case that most begs for one is the one the kit does not answer.",
  "The literal No data the root writes for a chart with no series data is not in that table either, and it is worth knowing which heatmaps never reach it: a matrix of nothing but empty slots still has cells, so it is not empty, the cover never stands, and the reader is left with a grid of transparent rects and a ramp saying 0 to 1.",
] as const;

// ── Source lines the tests grep for ──────────────────────────────────────────

export const SOURCE = {
  series: SERIES_FILE,
  engine: ENGINE_FILE,
  root: ROOT_FILE,
  utils: UTILS_FILE,
  legend: LEGEND_FILE,
  tooltip: TOOLTIP_FILE,
};
