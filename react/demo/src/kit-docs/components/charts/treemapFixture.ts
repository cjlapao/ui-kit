/**
 * The Treemap playground's fixture: the rows the stage paints, the arithmetic the page claims, and
 * the scrapers both read out of the painted document.
 *
 * A treemap is the kit's only layout chart: no scales, no axes, no category list. `squarifyArea`
 * divides the plot box among the readings so that the painted area is proportional to the value, and
 * `computeTreemapLayout` first divides it among the groups by group total and cuts a header band out
 * of each region. Everything below is a restatement of those two functions plus the series' own
 * painting rules — the inset, the corner clamp, the label gates, the stagger — so that the stage can
 * compare what the browser was given against what the engine said, rather than against a number
 * typed in here.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Handle attributes ────────────────────────────────────────────────────────

export const STAGE_ATTR = "data-treemap-stage";
export const PLOT_REPORT_ATTR = "data-treemap-plot-report";
export const TILE_REPORT_ATTR = "data-treemap-tile-report";
export const LABEL_REPORT_ATTR = "data-treemap-label-report";
export const HEADER_REPORT_ATTR = "data-treemap-header-report";
export const CARD_REPORT_ATTR = "data-treemap-card-report";
export const LEGEND_REPORT_ATTR = "data-treemap-legend-report";
export const POINTER_REPORT_ATTR = "data-treemap-pointer-report";
export const ENTRANCE_REPORT_ATTR = "data-treemap-entrance-report";
export const LOADER_REPORT_ATTR = "data-treemap-loader-report";
export const PANEL_HINT_ATTR = "data-treemap-panel-hint";

/** What the readouts say when the series painted nothing at all. */
export const NOTHING_PAINTED = "nothing was painted";

// ── Selectors ────────────────────────────────────────────────────────────────

export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
// The overlay the root hangs over a chart that says it is busy is the shared `Loader`, and the only
// handle it offers is the role it publishes — it carries no `data-chart-feature` of its own.
export const LOADER_SELECTOR = "[role='status']";
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
/** The root's own empty state: a literal, not a component the caller can name. */
export const emptyTextOf = (root: Element | null): string | null => {
  for (const node of Array.from(root?.querySelectorAll("div") ?? [])) {
    if (node.childElementCount > 0) continue;
    const text = (node.textContent ?? "").trim();
    if (text === NO_DATA_TEXT) return text;
  }
  return null;
};

/**
 * The tiles are the series group's children that carry an `opacity` attribute — the header groups
 * are plain `<g>`s and the corner clusters live inside a tile, never beside one.
 */
export const TILE_GROUP_SELECTOR = `${SERIES_GROUP_SELECTOR} > g[opacity]`;
export const HEADER_GROUP_SELECTOR = `${SERIES_GROUP_SELECTOR} > g:not([opacity])`;
export const BAND_RECT_SELECTOR = "rect[fill='rgba(17,24,39,0.88)']";
export const PILL_RECT_SELECTOR = "rect[rx='7']";
export const CORNER_VALUE_SELECTOR = "text[font-size='10'][font-weight='500']";
export const TITLE_TEXT_SELECTOR = "text[font-size='11'][font-weight='600']";
export const CENTRE_LABEL_SELECTOR = "text[font-size='11'][font-weight='500']";
export const HEADER_TEXT_SELECTOR = "text[font-size='10'][font-weight='600']";

// ── Words the stage and the page share ───────────────────────────────────────

export const TREEMAP_FILENAME = "TreemapChart.tsx";
export const CHART_TITLE = "Land held, by category";
export const CHART_ARIA = "Treemap of land held by category";
export const CHART_SUBTITLE = "the painted area is the reading";
export const TREEMAP_NAME = "Holdings";
export const GROUP_WORD = "Division";

export const SPINNER_LOADING_KEY = "kit.spinner.loading";
export const SPINNER_LOADING_EN = "Loading";
export const SPINNER_LOADING_DE = "Wird geladen";
export const NO_DATA_TEXT = "No data";

export const PALETTE_FIRST = "#8b5cf6";
export const PALETTE_SECOND = "#60a5fa";

/** Tile fills the caller can hand the series, in order. */
export const TILE_COLOURS = [
  "#0f766e",
  "#1d4ed8",
  "#7c3aed",
  "#b45309",
  "#be123c",
  "#166534",
] as const;

/** A tone name the theme resolves for the chip and the card but not for the tile. */
export const TONE_NAME = "rose";
export const TONE_HEX = "#f43f5e";
/** A plain CSS colour name, which the tile fill accepts untouched. */
export const PLAIN_COLOUR = "seagreen";

// ── The kit's own numbers ────────────────────────────────────────────────────

export const DEFAULT_GAP = 2;
export const DEFAULT_HEADER_HEIGHT = 18;
/** The height the SVG painter strikes a header band at, whatever was asked for. */
export const PAINTED_HEADER_HEIGHT = 14;
export const LABEL_MIN_WIDTH = 34;
export const LABEL_MIN_HEIGHT = 20;
export const CORNER_MIN_WIDTH = 46;
export const CORNER_MIN_HEIGHT = 40;
export const DEFAULT_CORNER_RADIUS = 0;
export const STAGGER_RATE = 1.4;
export const STAGGER_STEP = 0.04;
export const STAGGER_SPAN = 0.9;
export const STAGGER_MIN = 0.01;
export const ARRIVAL_SCALE = 0.6;
export const KIT_DURATION = 1000;
export const KIT_UNSET_EASING = "linear";
export const KIT_OBJECT_EASING = "easeOutQuart";
export const KIT_ANIM_TYPE = "grow";
export const HOVER_STROKE_LIGHT = "rgba(17,24,39,0.6)";
export const PILL_UP_FILL = "rgba(16,185,129,0.18)";
export const PILL_DOWN_FILL = "rgba(239,68,68,0.18)";

// ── Rows ─────────────────────────────────────────────────────────────────────

export interface TileRow {
  name: string;
  value: number;
  /** The second word field: what `categoryField` can be pointed at. */
  code: string;
  /** The second number field: what `valueField` can be pointed at. */
  weight: number;
  group?: string;
  change?: number;
}

export interface TileSet {
  label: string;
  note: string;
  rows: TileRow[];
}

const row = (
  name: string,
  value: number,
  extra: Partial<TileRow> = {},
): TileRow => ({
  name,
  value,
  code: name.slice(0, 3).toUpperCase(),
  weight: value * 3 + 1,
  ...extra,
});

export const TILE_SETS: Record<string, TileSet> = {
  land: {
    label: "Land held — six categories",
    note: "six readings, no grouping: one region, no header, the largest tile in the corner the layout starts at",
    rows: [
      row("Asia", 45),
      row("Africa", 28),
      row("Europe", 22),
      row("North America", 18),
      row("South America", 10),
      row("Oceania", 4),
    ],
  },
  regions: {
    label: "Three divisions, nine teams",
    note: "grouped: the regions themselves are squarified by division total, and each keeps a header band above its own tiles",
    rows: [
      row("Frontend", 42, { group: "Atlantic" }),
      row("Backend", 34, { group: "Atlantic" }),
      row("DevOps", 28, { group: "Atlantic" }),
      row("Survey", 21, { group: "Pacific" }),
      row("Buoyancy", 17, { group: "Pacific" }),
      row("Rigging", 9, { group: "Pacific" }),
      row("Charts", 26, { group: "Inland" }),
      row("Canals", 12, { group: "Inland" }),
      row("Locks", 5, { group: "Inland" }),
    ],
  },
  stocks: {
    label: "Six tickers with a day move",
    note: "the stock-tile layout: the tiles are named from a second field, carry a corner figure, and a signed reading buys a pill",
    rows: [
      row("AAPL", 2.9, { change: 1.2 }),
      row("GOOGL", 1.7, { change: 2.1 }),
      row("AMZN", 1.6, { change: -1.5 }),
      row("MSFT", 2.8, { change: 0.4 }),
      row("NVDA", 2.2, { change: -0.7 }),
      row("TSLA", 0.9, { change: 0 }),
    ],
  },
  equal: {
    label: "Six equal readings",
    note: "every reading the same, so the layout has no reason to prefer any tile and the aspect test never improves",
    rows: [row("One", 10), row("Two", 10), row("Three", 10), row("Four", 10), row("Five", 10), row("Six", 10)],
  },
  sparse: {
    label: "Two categories recorded nothing",
    note: "a reading of nought is still a row: it is laid out, given a zero-width rect, and then never painted or hit at all",
    rows: [
      row("Harbour", 30),
      row("Quarry", 0),
      row("Orchard", 24),
      row("Depot", 14),
      row("Marsh", 0),
      row("Common", 8),
      row("Ridge", 5),
      row("Levee", 2),
    ],
  },
  blank: {
    label: "Every reading at nought",
    note: "the rows are all there, so the chart is not empty — and the layout has no area to divide, so nothing is painted at all",
    rows: [row("Alpha", 0), row("Beta", 0), row("Gamma", 0), row("Delta", 0), row("Epsilon", 0)],
  },
  single: {
    label: "One category, the whole box",
    note: "one reading, one region, no header: the single tile is the plot",
    rows: [row("Everything", 40)],
  },
  many: {
    label: "Twenty-four hours",
    note: "twenty-four tiles: the stagger runs out of clock before the late ones arrive, and a wide gap starts eating tiles whole",
    rows: Array.from({ length: 24 }, (_, i) => row(`Hour ${i + 1}`, 30 - i)),
  },
  odd: {
    label: "A negative reading in the set",
    note: "a reading below nought is not refused: it is subtracted from the total the box is divided by, which makes every other tile larger",
    rows: [
      row("Gain", 26),
      row("Write-off", -14),
      row("Hold", 18),
      row("Flat", 0),
      row("Drift", 7),
    ],
  },
};

export const TILE_SET_IDS = Object.keys(TILE_SETS);

/** The default set: the one the page is read with. */
export const DEFAULT_SET = "land";

// ── The engine's arithmetic, restated ────────────────────────────────────────

/** Sum of the readings, non-finite ones counted as nought — what the box is divided by. */
export const totalOf = (values: readonly number[]): number =>
  values.reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0);

/** The layout's own `total`: negative readings subtract, and a total at or under nought paints nothing. */
export const layoutTotalOf = (values: readonly number[]): number => totalOf(values);

/** The readings the layout is handed, in data order — the layout sorts them itself. */
export const valuesOf = (rows: readonly TileRow[]): number[] =>
  rows.map((r) => (Number.isFinite(r.value) ? r.value : 0));

/** The readings per group, in the order the groups first appear — what decides the region sizes. */
export const groupTotalsOf = (
  rows: readonly TileRow[],
  values: readonly number[],
): { name: string; total: number; count: number }[] => {
  const out: { name: string; total: number; count: number }[] = [];
  rows.forEach((row, i) => {
    const name = row.group ?? "";
    const found = out.find((g) => g.name === name);
    if (found) {
      found.total += values[i] ?? 0;
      found.count += 1;
    } else {
      out.push({ name, total: values[i] ?? 0, count: 1 });
    }
  });
  return out;
};

/**
 * The area a tile should cover, from the engine's own scaling: `scale = w·h / total`, so a reading
 * of `v` is handed `v · scale` square pixels — before the gap is shaved off it.
 */
export const expectedAreaOf = (
  value: number,
  values: readonly number[],
  area: { width: number; height: number },
): number => {
  const total = totalOf(values);
  if (total <= 0 || area.width <= 0 || area.height <= 0) return 0;
  return (value * area.width * area.height) / total;
};

/** The area of a painted rect, negative widths counted as nought the way the painter clamps them. */
export const areaOf = (rect: PaintedRect): number =>
  Math.max(rect.width, 0) * Math.max(rect.height, 0);

/**
 * The order the series appends tiles to the document: the engine lays out each region's tiles in
 * descending order and then scatters them back to the order the rows arrived in, and the regions
 * themselves come out largest-total first.
 */
export const layoutOrderOf = (rows: readonly TileRow[]): number[] => {
  const groups: string[] = [];
  rows.forEach((r) => {
    const g = r.group ?? "";
    if (!groups.includes(g)) groups.push(g);
  });
  const out: number[] = [];
  for (const g of groups) {
    rows.forEach((row, i) => {
      if ((row.group ?? "") === g) out.push(i);
    });
  }
  return out;
};

/**
 * How far a tile's share of the painted grid has drifted from its share of the readings. The layout
 * divides exactly, so anything above zero is taken by the gap shaved off the painted rect and, when
 * the rows are grouped, by the header band cut off the top of each region first.
 */
export interface ShareReading {
  worst: number;
  index: number;
  sharePainted: number;
  shareValue: number;
}

export const shareReadingOf = (
  rects: readonly PaintedRect[],
  values: readonly number[],
): ShareReading | null => {
  const painted = rects.map((rect) => areaOf(rect));
  const paintedTotal = painted.reduce((a, b) => a + b, 0);
  const valueTotal = totalOf(values);
  if (paintedTotal <= 0 || valueTotal <= 0 || rects.length === 0) return null;
  let worst = 0;
  let index = 0;
  let sharePainted = 0;
  let shareValue = 0;
  rects.forEach((_, i) => {
    const sp = (painted[i] ?? 0) / paintedTotal;
    const sv = (values[i] ?? 0) / valueTotal;
    const gap = Math.abs(sp - sv);
    if (gap > worst) {
      worst = gap;
      index = i;
      sharePainted = sp;
      shareValue = sv;
    }
  });
  return { worst, index, sharePainted, shareValue };
};

/** The label painted inside a tile group, or the empty string when the tile got none. */
export const paintedLabelOf = (group: Element | null): string => {
  const text = group?.querySelector("text");
  return text ? textOf(text) : "";
};

/** The box the tiles live in, from the rect the hover layer lays over the plot. */
export interface PlotArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const plotAreaOf = (root: Element | null): PlotArea | null => {
  const rect = root?.querySelector(HOVER_RECT_SELECTOR);
  if (!rect) return null;
  const num = (name: string): number => Number(rect.getAttribute(name) ?? 0);
  return { x: num("x"), y: num("y"), width: num("width"), height: num("height") };
};

/** The series' own group, or `null` while the loader stands in the root's place. */
export const seriesGroupOf = (root: Element | null): Element | null =>
  root?.querySelector(SERIES_GROUP_SELECTOR) ?? null;

/** Painted rect of a tile, read off its `rect` element. */
export interface PaintedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const rectOf = (element: Element | null): PaintedRect | null => {
  const rect = element?.querySelector("rect");
  if (!rect) return null;
  const num = (name: string): number => Number(rect.getAttribute(name) ?? NaN);
  return { x: num("x"), y: num("y"), width: num("width"), height: num("height") };
};

export const tileGroupsOf = (root: Element | null): Element[] =>
  Array.from(root?.querySelectorAll(TILE_GROUP_SELECTOR) ?? []);

export const tileRectsOf = (root: Element | null): PaintedRect[] =>
  tileGroupsOf(root)
    .map((group) => rectOf(group))
    .filter((rect): rect is PaintedRect => rect !== null);

export const headerGroupsOf = (root: Element | null): Element[] =>
  Array.from(root?.querySelectorAll(HEADER_GROUP_SELECTOR) ?? []);

export const bandRectsOf = (root: Element | null): PaintedRect[] =>
  Array.from(root?.querySelectorAll(BAND_RECT_SELECTOR) ?? []).map(
    (rect) =>
      ({
        x: Number(rect.getAttribute("x") ?? 0),
        y: Number(rect.getAttribute("y") ?? 0),
        width: Number(rect.getAttribute("width") ?? 0),
        height: Number(rect.getAttribute("height") ?? 0),
      }) as PaintedRect,
  );

export const fillOf = (element: Element | null): string =>
  element?.querySelector("rect")?.getAttribute("fill") ?? "";

/**
 * How opaque a group is. The tile groups carry the entrance as an `opacity`
 * attribute; the series group carries the legend's hide and the hover layer's
 * dim as an inline style, so both are read.
 */
export const opacityOf = (group: Element | null): number => {
  if (!group) return 1;
  const inline = (group as HTMLElement).style?.opacity;
  const raw = inline && inline !== "" ? inline : group.getAttribute("opacity");
  return raw === null || raw === undefined || raw === "" ? 1 : Number(raw);
};

export const textOf = (element: Element | null): string =>
  (element?.textContent ?? "").trim();

/**
 * The inset the series paints: the layout rect shrunk by half the gap on every side, clamped at
 * nought — which is how a tile narrower than the gap disappears without being removed.
 */
export const insetOf = (rect: PaintedRect, gap: number): PaintedRect => ({
  x: rect.x + gap / 2,
  y: rect.y + gap / 2,
  width: Math.max(rect.width - gap, 0),
  height: Math.max(rect.height - gap, 0),
});

/** The corner radius the series actually strikes, clamped by the tile it rounds. */
export const clampedRadiusOf = (radius: number, rect: PaintedRect): number =>
  Math.min(radius, rect.width / 2, rect.height / 2);

/** Whether the tile is big enough to be named at all. */
export const carriesLabel = (rect: PaintedRect): boolean =>
  rect.width > LABEL_MIN_WIDTH && rect.height > LABEL_MIN_HEIGHT;

/** Whether the tile is big enough for the stock-tile corner cluster. */
export const carriesCorner = (rect: PaintedRect): boolean =>
  rect.width > CORNER_MIN_WIDTH && rect.height > CORNER_MIN_HEIGHT;

/** The header band's height for a layout of `groups` regions, as the engine cuts it. */
export const headerHeightOf = (
  asked: number,
  regionHeight: number,
  groups: number,
): number => (groups === 1 ? 0 : Math.min(asked, regionHeight / 2));

/**
 * A tile's own entrance progress: the root hands one `progress` to the whole series and the series
 * stagger by layout position, so a late tile is still arriving when the clock has run out.
 */
export const tileProgress = (progress: number, index: number): number => {
  if (progress >= 1) return 1;
  return Math.max(
    0,
    Math.min(1, (progress * STAGGER_RATE - index * STAGGER_STEP) / STAGGER_SPAN),
  );
};

/** The first index that cannot finish arriving before the clock reaches one. */
export const lastArrivingIndex = (): number => {
  let index = 0;
  while (tileProgress(0.999, index + 1) < 1 && index < 500) index += 1;
  return index;
};

/** How many tiles are in the document at all at a given progress: the series drops a tile below the
 * stagger's own floor rather than painting it invisible. */
export const arrivingCount = (progress: number, count: number): number => {
  let visible = 0;
  for (let i = 0; i < count; i++) if (tileProgress(progress, i) > STAGGER_MIN) visible += 1;
  return visible;
};

/** The scale a tile is drawn at mid-arrival. */
export const arrivalScaleOf = (progress: number, index: number): number => {
  const lp = tileProgress(progress, index);
  return lp < 1 ? ARRIVAL_SCALE + (1 - ARRIVAL_SCALE) * lp : 1;
};

/** The pill text the series writes when the caller gives no formatter. */
export const pillTextOf = (change: number | undefined): string | null =>
  change === undefined || change === 0 ? null : `${Math.abs(change)}%`;

/**
 * The card's default value text, restated from the engine's `formatSI`: thousands and above get a
 * suffix at one decimal with a trailing nought trimmed, and a fraction keeps two decimals.
 */
export const cardValueOf = (value: number): string => {
  if (!Number.isFinite(value)) return String(value);
  const trim = (n: number): string => {
    const text = n.toFixed(1);
    return text.endsWith(".0") ? text.slice(0, -2) : text;
  };
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${trim(value / 1_000)}k`;
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
};

// ── Legend and card readers ──────────────────────────────────────────────────

export interface ChipReading {
  name: string;
  colour: string;
  pressed: string;
  swatch: string;
}

/** A chip's colour comes from its own swatch, not from the tiles under it. */
export const chipsOf = (root: Element | null): ChipReading[] =>
  Array.from(root?.querySelectorAll(LEGEND_BUTTON_SELECTOR) ?? []).map((button) => {
    // The first shape the swatch is built from, in document order: a treemap's
    // chip draws a rule with a dot riding on it, so the rule comes first.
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

export interface CardReading {
  header: string;
  rows: { name: string; value: string; colour: string }[];
}

/** The card the pointer raises: a header from the answered label and one row per item. */
export const cardOf = (root: Element | null): CardReading | null => {
  const card = root?.querySelector(CARD_SELECTOR);
  if (!card) return null;
  const boxes = Array.from(card.children);
  const header = boxes[0] && !boxes[0].querySelector("span") ? textOf(boxes[0]) : "";
  // A row is a line of the card that carries spans; the heading above them does not.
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

// ── Prop tables ──────────────────────────────────────────────────────────────

export const TREEMAP_ROOT_TABLE: PropDoc[] = [
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the layout is cut inside. Only the height moves in these tests: jsdom lays the width out at the root's own fallback, so every tile is measured against a plot of that width.",
  },
  {
    name: "animation",
    type: "false | { duration, easing, type }",
    description:
      "The root's clock. Handed false the whole chart arrives finished; handed nothing it runs for a second on an ease-out quart — and this is the only animation prop a treemap listens to.",
  },
  {
    name: "loading",
    type: "boolean",
    description:
      "A skeleton replaces the painted root; a spinner or a progress bar is laid over a chart that keeps painting underneath. The box reports itself busy for all three.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Which of those two shapes the loader takes. Only the skeleton takes the tiles out of the document.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "How far a series steps back while another is answered. A treemap is one series, so on its own this changes nothing: the dim arrives when a second series shares the root.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The image's accessible name. Read every render, so renaming the chart repaints the label rather than replaying the entrance.",
  },
  {
    name: "renderer",
    type: '"svg" | "canvas"',
    default: '"svg"',
    description:
      "Chosen by which element the caller writes. Canvas registers one draw function and returns nothing to the tree, so on it none of these readouts can be measured — and one thing really does go missing there: the canvas painter writes the group header words and never fills the strip behind them, which the SVG path strikes as a fourteen-pixel rect.",
  },
];

export const TREEMAP_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "The rows. A row is never dropped: a reading of nought is laid out with a zero-size rect and then skipped by the painter and by the hit test alike, and a row missing its value field reads as nought.",
  },
  {
    name: "categoryField",
    type: "column name or fn",
    default: '"name"',
    description:
      "The tile's word. The name is printed inside the tile only when the tile is wide and tall enough for it; below that the label is dropped rather than clipped.",
  },
  {
    name: "valueField",
    type: "column name or fn",
    default: '"value"',
    description:
      "The reading that buys the area. Point it at a field the rows do not carry and every reading becomes nought: the rows are still mounted, and the plot is empty.",
  },
  {
    name: "groupField",
    type: "column name or fn",
    description:
      "Clusters the tiles into regions, squarified among themselves by division total. One division is not a grouping at all: the header band is cut only when there is more than one region, whatever height was asked for.",
  },
  {
    name: "color",
    type: "string",
    description:
      "The uniform tile fill, used untouched — the tile is not run through the theme's tone table, so a tone name paints nothing while the chip beside it shows the tone. A function here is the per-tile callback; as a plain string it loses to colors.",
  },
  {
    name: "colors",
    type: "string[]",
    description:
      "Per-tile fills by data order, cycled. Asked alongside color, this is the one the painter obeys, whatever the declaration says about which beats which.",
  },
  {
    name: "colorAccessor",
    type: "(item, index) => string | undefined",
    description:
      "Declared on the interface and read by nothing: the descriptor never looks at it, so the per-tile callback has to be handed as color. The stage proves it by handing one and watching the palette stay.",
  },
  {
    name: "showLabels",
    type: "boolean",
    default: "true",
    description:
      "Names inside the tiles. A treemap names its tiles unless the caller says otherwise — the opposite of the rose, which borrows its mode.",
  },
  {
    name: "labelFormat",
    type: "(label, item, index) => string",
    description:
      "Rewrites the word before it is painted. It is also what the stock-tile corner cluster prints, so one formatter decides both the centred name and the top-left title.",
  },
  {
    name: "valueLabels",
    type: "boolean",
    default: "false",
    description:
      "The stock-tile layout: the title moves to the top-left and the figure goes to the bottom-left corner. Needs a wider and taller tile than the plain label does, and when the tile is too small for it the whole cluster is dropped — figure, title and pill together.",
  },
  {
    name: "valueLabelFormat",
    type: "(value, item, index) => string",
    default: "String(v)",
    description:
      "The corner figure. Left out, the reading is written with String, so 2.9 arrives as 2.9 and 0.9 as 0.9 — no thousands separators and no unit.",
  },
  {
    name: "deltaField",
    type: "column name or fn",
    description:
      "A signed reading that buys a pill under the title: green and up, red and down. A row with no such field gets no pill, and neither does a row whose reading is exactly nought.",
  },
  {
    name: "deltaFormat",
    type: "(value, item, index) => string",
    default: "`${Math.abs(v)}%`",
    description:
      "The pill's text. The default assumes the reading was a percentage and strips the sign — the glyph is what says which way it went.",
  },
  {
    name: "gap",
    type: "number",
    default: "2",
    description:
      "Pixels shaved off every tile, half on each side. It is taken from the painted rect, not from the layout, so past about half a tile's width the tile is clamped to nought and vanishes rather than thinning.",
  },
  {
    name: "cornerRadius",
    type: "number",
    default: "0",
    description:
      "Rounded tile corners in pixels, clamped to half the tile's smaller side — a radius asked for past that is not an error, it just stops meaning anything to the small tiles.",
  },
  {
    name: "groupHeaderHeight",
    type: "number",
    default: "18",
    description:
      "The band cut off the top of each region, clamped to half the region's height. What is painted is a band fourteen pixels tall however many were asked for, so the number moves the tiles without deciding how far the dark strip reaches.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The series name, and the word the card's row is labelled with: name the series and every tile in the chart answers with that one word. Left out — which is what all four shipped examples do — the row falls back to the answered tile's own label.",
  },
  {
    name: "id",
    type: "string",
    description:
      "The chip's and the card's routing key, defaulted to the series' position in the root. Two treemaps in one root therefore get two chips and two distinct ids, and the pointer still only ever asks the first of them, because the root reads <series>[0] and stops.",
  },
  {
    name: "animation",
    type: "boolean | 'grow' | 'fade'",
    description:
      "Read by nobody. The series stores it on the descriptor and the painter never asks, so the treemap's entrance belongs to the root alone and this prop cannot switch it off, slow it down or change its kind.",
  },
];

export const TREEMAP_FEATURES_TABLE: PropDoc[] = [
  {
    name: "Chart.Legend",
    type: "one chip per series",
    description:
      "A treemap is one series, so it gets one chip — struck as a thin line, the swatch for a series with no fill, whatever the tiles underneath look like. Pressing it hides every tile at once, because the hiding is per series and not per tile.",
  },
  {
    name: "Chart.Tooltip",
    type: "the card over the plot",
    description:
      "Headed by the answered tile's own label and answered by one row. The row's colour is the series' resolved colour, not the tile's fill, so in palette mode the dot matches none of the tiles.",
  },
  {
    name: "Chart.Hover",
    type: "the rect that catches the pointer",
    description:
      "Without it the root never gets the transparent rect over the plot, which means no card, no stroke on the answered tile — and in these tests no way to measure the box the layout was cut inside.",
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

const SERIES_FILE = "react/src/components/chart/react/series/TreemapSeries.tsx";
const ENGINE_FILE = "react/src/components/chart/engine/series/treemap.ts";
const ROOT_FILE = "react/src/components/chart/react/ChartRoot.tsx";
const UTILS_FILE = "react/src/components/chart/react/series-utils.ts";
const LEGEND_FILE = "react/src/components/chart/react/features/Legend.tsx";

export const TREEMAP_SERIES_EXCERPTS: Excerpt[] = [
  {
    from: `${SERIES_FILE} — the gap is shaved off the painted rect and the radius is clamped by the tile it rounds`,
    filename: SERIES_FILE,
    code: lines(
      "        inset: {",
      "          x: r.x + gap / 2,",
      "          y: r.y + gap / 2,",
      "          width: Math.max(r.width - gap, 0),",
      "          height: Math.max(r.height - gap, 0),",
      "        },",
    ),
  },
  {
    from: `${SERIES_FILE} — a tile too small for its name is not given a smaller name, it is given none`,
    filename: SERIES_FILE,
    code: lines(
      "            {showLabels && !corner && r.width > 34 && r.height > 20 && (",
      "              <text",
    ),
  },
  {
    from: `${SERIES_FILE} — the stagger the root's one clock is spread across, and the floor a tile is dropped below`,
    filename: SERIES_FILE,
    code: lines(
      "  if (progress >= 1) return 1;",
      "  return Math.max(0, Math.min(1, (progress * 1.4 - idx * 0.04) / 0.9));",
    ),
  },
];

export const TREEMAP_ENGINE_EXCERPTS: Excerpt[] = [
  {
    from: `${ENGINE_FILE} — the box is divided by the sum of the readings, which is how a negative reading makes the others larger`,
    filename: ENGINE_FILE,
    code: lines(
      "  const total = values.reduce((a, b) => a + b, 0);",
      "  if (total <= 0 || area.width <= 0 || area.height <= 0) {",
      "    for (let i = 0; i < n; i++) out[i] = { x: area.x, y: area.y, width: 0, height: 0 };",
      "    return out;",
      "  }",
      "  // Scale so that the whole area is filled exactly.",
      "  const scale = (area.width * area.height) / total;",
    ),
  },
  {
    from: `${ENGINE_FILE} — one region keeps no header whatever the caller asked for, and a band never takes more than half its region`,
    filename: ENGINE_FILE,
    code: lines(
      "    const hh = n === 1 ? 0 : Math.min(headerHeight, region.height / 2);",
      "    const body: Rect =",
      "      hh > 0",
      "        ? { x: region.x, y: region.y + hh, width: region.width, height: Math.max(region.height - hh, 0) }",
      "        : { ...region };",
    ),
  },
  {
    from: `${ENGINE_FILE} — the gaps between tiles are not hoverable, and a zero-size tile is not in the hit test either`,
    filename: ENGINE_FILE,
    code: lines(
      "    for (let t = 0; t < gr.tiles.length; t++) {",
      "      const c = gr.tiles[t];",
      "      if (c.width <= 0 || c.height <= 0) continue;",
    ),
  },
];

export const TREEMAP_ROOT_EXCERPTS: Excerpt[] = [
  {
    from: `${ROOT_FILE} — the treemap is only asked when nothing cartesian is mounted, and only the first treemap is ever asked`,
    filename: ROOT_FILE,
    code: lines(
      "      if (treemapVisible.length > 0 && cartVisible.length === 0) {",
      "        const s = treemapVisible[0];",
    ),
  },
  {
    from: `${ROOT_FILE} — the answered tile keeps its own label for the card's heading and gives the series' name to the row`,
    filename: ROOT_FILE,
    code: lines(
      "            rawX: it.label,",
      "            items: [",
      "              {",
      "                seriesId: d.id,",
      "                name: d.name ?? it.label,",
    ),
  },
  {
    from: `${UTILS_FILE} — the per-tile callback is taken from color, and the prop named for it is never read`,
    filename: UTILS_FILE,
    code: lines(
      "      treemapColorAccessor:",
      "        typeof tp.color === \"function\"",
      "          ? (item, i) => (tp.color as unknown as (i: unknown, n: number) => string)(item, i)",
      "          : undefined,",
    ),
  },
  {
    from: `${LEGEND_FILE} — a treemap is not a pie, so it gets one chip, and the swatch is the one for a line`,
    filename: LEGEND_FILE,
    code: lines(
      "    if (d.type === \"bar\") swatch = \"bar\";",
      "    else if (d.type === \"polar\") swatch = \"bar\";",
      "    else if (d.type === \"pie\" || d.type === \"scatter\") swatch = \"circle\";",
    ),
  },
];

// ── Internationalisation ─────────────────────────────────────────────────────

export const TREEMAP_TRANSLATED_BY_CALLER: readonly [string, string] = [
  "Everything a reader of a treemap actually reads is a string the caller wrote. The tile names come from the rows, the group headers are the caller's group values pushed through toUpperCase, and the corner figure and the pill are the caller's formatters — so the caller owns the language of the whole chart, and can hand it a dictionary or a translated column.",
  "The kit's own contribution is the shape around those strings: the title and subtitle elements are the caller's children, and the card's header is a rendering of the answered label, run through the caller's headerFormat if there is one. Nothing in the treemap tree asks for a locale.",
] as const;

export const TREEMAP_ENGLISH_ONLY: readonly [string, string, string] = [
  "One English string does appear, and it belongs to the root rather than to the chart: a chart handed rows whose readings are all nought is not empty, so it paints nothing and says nothing, while a chart with no rows at all is answered by the literal No data written into the root.",
  "The kit also writes the direction of a delta without asking anybody: the pill's text is the absolute value with a percent sign bolted on, and its arrow is the ▲ and ▼ glyphs chosen in the painter, so the sign is Unicode rather than words and the unit is English-free and wrong for anything that was not a percentage.",
  "What the kit uppercases it uppercases with the locale-free form: a group value of straße becomes STRASSE in the band, not STRAßE, because the series calls toUpperCase with no argument and the browser picks the rules.",
] as const;

export const TREEMAP_NEVER_IN_CATALOG: readonly [string, string] = [
  "Nothing in this chart reaches a translation table. There is no useTranslation in the treemap's own file, no message id passed to a formatter, and no string the caller can ask the kit to translate on their behalf.",
  "The one string that is translated in the neighbourhood is the loader's — kit.spinner.loading, Loading in English and Wird geladen in German — and it is the shared spinner's own, three components up, not the treemap's.",
] as const;

// ── Panel hints ──────────────────────────────────────────────────────────────

export const HINT_LEAD =
  "Every reading below is measured out of the painted document: the tiles' own rects, the header bands, the card the pointer raises and the chip the legend writes.";

export const HINT_TILES =
  "A treemap's area is the reading — the box is divided by the sum of the readings, so the number that decides a tile's size is the total of the set rather than the largest row in it.";

export const HINT_ORDER =
  "The layout sorts the readings descending before it cuts, and hands the rects back in data order: the largest tile is always in the corner the algorithm starts at, whatever order the rows arrived in.";

export const HINT_LABELS =
  "A name is printed inside a tile only when the tile clears thirty-four pixels wide and twenty tall; below that the label is dropped rather than shrunk, which is why a wide flat strip of a tile can be an anonymous one.";

export const HINT_CORNER =
  "The corner cluster asks for more room than the plain label does — forty-six by forty — and when the tile fails it the title, the figure and the pill all go together.";

export const HINT_HEADER =
  "The header band is cut from the region by the engine and painted fourteen pixels tall by the series, so asking for thirty moves the tiles down without making the dark strip any taller.";

export const HINT_COLOUR =
  "The tile fill is the caller's string, untouched: the palette by position, or colors, or color — and colors is the one that wins when both are handed.";

export const HINT_CARD =
  "The card's heading is the answered tile's label and its row is named after the series, so a series with a name answers every tile in the chart with that one word.";

export const HINT_LEGEND =
  "One chip for the whole chart, because a treemap is one series: pressing it hides every tile at once and leaves the rects standing in the document.";

export const HINT_POINTER =
  "The pointer is answered by a point inside a tile only: the gaps are not hoverable, a tile with no area cannot be hit, and the header band answers with the group's total instead.";

export const HINT_ENTRANCE =
  "The stagger spreads one clock across the tiles by layout position, so the late ones are still arriving when the clock runs out — and the series' own animation prop is read by nothing, so only the root's can switch it off.";

export const HINT_LOADING =
  "The skeleton stands in the root's place and takes the tiles with it; a spinner or a progress bar lies over a chart that is still painted underneath.";

export const HINT_CANVAS =
  "On canvas the series registers one draw function and returns nothing to the tree, so the readouts can only say what the painter was told, not what landed in the document.";

export const HINT_GROUPS =
  "Grouping is a layout inside a layout: the regions are squarified by division total and each division's tiles are squarified again inside what is left, below a band cut off the top.";
