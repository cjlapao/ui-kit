/**
 * The Funnel playground's fixture.
 *
 * A funnel is 256 lines of geometry with no scales in it: widths are cut from the values, the
 * trapezoids are placed by counting, and the only thing a stage owes the reader is its own polygon.
 * So this file is the geometry restated — not a picture of a funnel — and the stage and its tests
 * read the painted polygons and check them against these numbers. Where the kit's own answer is
 * what is being claimed (which value is the widest, what a gap says, what colour a connector took)
 * the claim is computed here from the same arithmetic the engine runs, so a change in the engine
 * fails a test instead of quietly making a sentence wrong.
 *
 * The four numbers worth knowing before reading anything else: the width scale is logarithmic
 * unless a caller asks for `linear`; the 0.22 floor is a share of the funnel column, not of the
 * first stage; the bright block tapers to 0.8 of itself (0.6 for the last); and the conversion
 * printed in a gap is between neighbours, never from the first stage to the last.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── What the stage writes into the document ──────────────────────────────────

export const STAGE_ATTR = "data-funnel-stage";

export const PLOT_REPORT_ATTR = "data-funnel-plot-report";
export const STAGE_REPORT_ATTR = "data-funnel-stage-report";
export const RANK_REPORT_ATTR = "data-funnel-rank-report";
export const GAP_REPORT_ATTR = "data-funnel-gap-report";
export const LABEL_REPORT_ATTR = "data-funnel-label-report";
export const CARD_REPORT_ATTR = "data-funnel-card-report";
export const LEGEND_REPORT_ATTR = "data-funnel-legend-report";
export const ENTRANCE_REPORT_ATTR = "data-funnel-entrance-report";
export const PANEL_HINT_ATTR = "data-funnel-panel-hint";

// ── Selectors ────────────────────────────────────────────────────────────────

export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";

/** The one group the series writes, holding every polygon and every text. */
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";

/** Connectors, arrow, then stages — that is the order the series renders them in. */
export const POLYGON_SELECTOR = "g[data-chart-series] > polygon";

/** The figure inside a stage: 13 px, weight 600, always white. */
export const VALUE_TEXT_SELECTOR = 'g[data-chart-series] > text[font-size="13"]';

/** The conversion in a gap: 11 px, slate, to the right of the connector. */
export const GAP_TEXT_SELECTOR = 'g[data-chart-series] > text[font-size="11"]';

/** One leader per stage: a dashed line, a dot and the stage's own name. */
export const LEADER_GROUP_SELECTOR = "g[data-chart-series] > g";

export const LEADER_LINE_SELECTOR = "g[data-chart-series] > g > line";
export const LEADER_DOT_SELECTOR = "g[data-chart-series] > g > circle";
export const LEADER_TEXT_SELECTOR = "g[data-chart-series] > g > text";

export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
export const EMPTY_TEXT = "No data";

// ── Names the stage and its tests share ──────────────────────────────────────

export const CHART_TITLE = "Sign-up pipeline";
export const CHART_SUBTITLE = "Six steps, one column, counted down";
export const STAGE_ARIA_LABEL = "Funnel playground stage";
export const FUNNEL_NAME = "Sign-up pipeline";
export const SECOND_FUNNEL_NAME = "Sign-up pipeline, repeat visitors";
export const BAR_NAME = "Sessions behind the funnel";

/** The palette colour a lone funnel is painted with when nobody names one. */
export const PALETTE_FIRST = "#8b5cf6";

/** The kit's own `DEFAULT_SERIES_PALETTE`, in order. A second funnel in the same root takes the
 * next entry rather than the first one's colour. */
export const PALETTE: readonly string[] = [
  "#8b5cf6",
  "#60a5fa",
  "#34d399",
  "#f87171",
  "#fbbf24",
  "#2dd4bf",
];

/** The colour the palette hands to the series standing at this position. */
export const paletteColourOf = (paletteIndex: number): string =>
  PALETTE[paletteIndex % PALETTE.length] ?? PALETTE_FIRST;

/** What the root's hit test falls back to when no `colors` array was given. */
export const HIT_GREY = "#888888";

/** The colour every connector and the arrow are mixed toward, and by how much. */
export const DARK_TARGET = "#0b1220";
export const DARK_MIX = 0.42;

/** The stage colours the shipped examples reach for, in data order. */
export const STAGE_PALETTE = [
  "#7c5cf0",
  "#2f6fd0",
  "#12a5b8",
  "#0e9f6e",
  "#e0a520",
  "#e05252",
] as const;

export const CALLER_COLOUR = "#0ea5e9";
export const PALE_COLOUR = "#fde68a";
export const UNNAMED_COLOUR = "not-a-colour-at-all";

// ── The geometry's constants, read off the engine ───────────────────────────

/** The cap: the first six rows are considered, whatever the array holds. */
export const MAX_STAGES = 6;

/** The floor under any stage's width, as a share of the funnel column. */
export const MIN_WIDTH_RATIO = 0.22;

/** How far the bright block tapers: 0.8 of its own top, or 0.6 for the last. */
export const TAPER = 0.8;
export const LAST_TAPER = 0.6;

/** The arrow takes a tenth of the plot's height; each gap takes nine hundredths. */
export const ARROW_SHARE = 0.1;
export const GAP_SHARE = 0.09;

/** The funnel column is 62 % of the plot while the leaders are painted, 86 % without them. */
export const COLUMN_WITH_LABELS = 0.62;
export const COLUMN_WITHOUT_LABELS = 0.86;

/** The stage names sit this far right of the column, with a dot eight px before them. */
export const LABEL_OFFSET = 26;
export const DOT_OFFSET = 8;

/** The entrance: the whole group fades in while standing ten px under where it lands. */
export const RISE = 10;

// ── The row sets the stage can be handed ─────────────────────────────────────

export interface FunnelRow {
  name: string;
  value: number;
}

const row = (name: string, value: number): FunnelRow => ({ name, value });

/**
 * Each set is a different argument. `marketing` is the shipped data, and the argument it was
 * shipped to make — that the tail hits the floor — does not hold on it. `deep` is the one where
 * the floor does hold, under either scale. `rising` is the proof that widths are cut against the
 * largest value rather than the first, and `flat` is the proof that a log scale makes equal
 * numbers indistinguishable from each other.
 */
export const ROW_SETS: Record<string, FunnelRow[]> = {
  marketing: [
    row("Impressions", 3_600_000),
    row("Clicks", 83_100),
    row("Leads", 871),
    row("Trials", 342),
    row("Customers", 96),
    row("Renewals", 71),
  ],
  deep: [
    row("Opened", 1000),
    row("Read", 400),
    row("Clicked", 120),
    row("Replied", 30),
    row("Booked", 8),
    row("Closed", 2),
  ],
  rising: [
    row("Landed", 120),
    row("Signed up", 340),
    row("Activated", 96),
    row("Invited", 71),
    row("Returned", 40),
    row("Subscribed", 20),
  ],
  flat: [
    row("Monday", 250),
    row("Tuesday", 250),
    row("Wednesday", 250),
    row("Thursday", 250),
    row("Friday", 250),
  ],
  three: [row("Visited", 900), row("Signed up", 240), row("Subscribed", 60)],
  one: [row("Only step", 480)],
  dropped: [
    row("Impressions", 4200),
    row("Clicks", 0),
    row("Leads", 610),
    row("Trials", 180),
    row("Customers", 44),
    row("Renewals", 0),
  ],
  seven: [
    row("Saw the ad", 9000),
    row("Visited", 2400),
    row("Signed up", 610),
    row("Activated", 180),
    row("Referred", 22),
    row("Renewed", 9),
    row("Came back", 4),
  ],
  allZero: [row("Applied", 0), row("Interviewed", 0), row("Hired", 0)],
  empty: [],
};

/** The sets offered as controls, in the order the control lists them. */
export const ROW_SET_IDS: readonly string[] = [
  "marketing",
  "deep",
  "rising",
  "flat",
  "three",
  "one",
  "dropped",
  "seven",
  "allZero",
  "empty",
];

export const ROW_SET_LABELS: Record<string, string> = {
  marketing: "Six steps, three and a half million apart",
  deep: "Six steps down to two",
  rising: "The second step bigger than the first",
  flat: "Five steps, all the same size",
  three: "Three steps",
  one: "A single step",
  dropped: "Two steps that were never counted",
  seven: "Seven rows, six of them seen",
  allZero: "Nothing converted anywhere",
  empty: "No rows at all",
};

/**
 * What the kit keeps of an array: the first six rows, then only the ones whose value is a positive
 * finite number. Both halves matter — the cap is applied before the filter, so a dropped row in the
 * first six means fewer than six stages and no compensation from the seventh row.
 */
export const visibleRowsOf = (rows: FunnelRow[]): FunnelRow[] =>
  rows
    .slice(0, MAX_STAGES)
    .filter((entry) => Number.isFinite(entry.value) && entry.value > 0);

// ── The widths, restated ─────────────────────────────────────────────────────

/** The kit's own width scale: logarithmic unless a caller names `linear`. */
export const ratioOf = (
  value: number,
  values: number[],
  scale: "linear" | "log",
): number => {
  const max = Math.max(...values);
  if (scale === "linear") return max > 0 ? value / max : 0;
  const logMax = Math.log10(1 + max);
  return logMax > 0 ? Math.log10(1 + value) / logMax : 0;
};

export interface StageShape {
  /** The stage's own share of the funnel column, floor included. */
  share: number;
  /** Its top edge as a share of its own width, before the taper. */
  top: number;
  /** The bottom edge, which is 0.8 of the top, or 0.6 for the last stage. */
  bottom: number;
  value: number;
  name: string;
  index: number;
}

/**
 * Width per stage, as a share of the funnel column: the scale's ratio, with the floor taken as a
 * share of the same column. The floor is not relative to the widest stage, which is why a
 * `minWidthRatio` of 1 makes every stage the same width instead of every stage as wide as the top.
 */
export const stageShapesOf = (
  rows: FunnelRow[],
  scale: "linear" | "log",
  minWidthRatio: number,
): StageShape[] => {
  const visible = visibleRowsOf(rows);
  const values = visible.map((entry) => entry.value);
  return visible.map((entry, index) => {
    const raw = ratioOf(entry.value, values, scale);
    const share = Math.max(raw, minWidthRatio);
    const taper = index < visible.length - 1 ? TAPER : LAST_TAPER;
    return {
      share,
      top: share,
      bottom: share * taper,
      value: entry.value,
      name: entry.name,
      index,
    };
  });
};

/** The widest stage's own share, which is what the stage's report divides by. */
export const widestShareOf = (shapes: StageShape[]): number =>
  shapes.reduce((best, shape) => Math.max(best, shape.share), 0);

/**
 * How many stages were painted at the floor rather than at the width their own value earned. A
 * stage whose value happens to want exactly the floor width is counted too: what is being counted
 * is the width on screen, not the arithmetic behind it.
 */
export const clampedCountOf = (
  rows: FunnelRow[],
  scale: "linear" | "log",
  minWidthRatio: number,
): number => {
  if (minWidthRatio <= 0) return 0;
  const visible = visibleRowsOf(rows);
  const values = visible.map((entry) => entry.value);
  return visible.filter(
    (entry) => ratioOf(entry.value, values, scale) <= minWidthRatio + 1e-9,
  ).length;
};

/** The order the values would demand, as stage indices from widest down. */
export const rankOrderOf = (shapes: StageShape[]): number[] =>
  shapes
    .map((shape, index) => ({ share: shape.share, index }))
    .sort((a, b) => b.share - a.share)
    .map((entry) => entry.index);

// ── The conversion, restated ─────────────────────────────────────────────────

/**
 * One number per gap: a step over its own predecessor. Never the first step over the last, and
 * there is nothing in the kit that prints that either.
 */
export const conversionOf = (rows: FunnelRow[], index: number): number => {
  const visible = visibleRowsOf(rows);
  const upper = visible[index]?.value ?? 0;
  const lower = visible[index + 1]?.value ?? 0;
  return upper > 0 ? lower / upper : 0;
};

export const conversionTextsOf = (rows: FunnelRow[]): string[] => {
  const visible = visibleRowsOf(rows);
  const out: string[] = [];
  for (let index = 0; index < visible.length - 1; index++) {
    out.push(`${(conversionOf(rows, index) * 100).toFixed(1)}%`);
  }
  return out;
};

/** First step to last, which the chart never says out loud. */
export const endToEndOf = (rows: FunnelRow[]): string | null => {
  const visible = visibleRowsOf(rows);
  if (visible.length < 2) return null;
  const first = visible[0]?.value ?? 0;
  const last = visible[visible.length - 1]?.value ?? 0;
  return first > 0 ? `${((last / first) * 100).toFixed(1)}%` : null;
};

// ── Colour, restated ─────────────────────────────────────────────────────────

const hexToRgb = (hex: string): [number, number, number] | null => {
  let body = hex.replace("#", "");
  if (body.length === 3)
    body = body
      .split("")
      .map((each) => each + each)
      .join("");
  if (!/^[0-9a-f]{6}$/i.test(body)) return null;
  const n = Number.parseInt(body, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** The engine's own mix, which lets a non-hex string through untouched. */
export const mixHex = (hex: string, target: string, t: number): string => {
  if (!/^#[0-9a-f]{3,8}$/i.test(hex)) return hex;
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  if (!a || !b) return hex;
  const part = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${part(a[0] + (b[0] - a[0]) * t)}${part(a[1] + (b[1] - a[1]) * t)}${part(
    a[2] + (b[2] - a[2]) * t,
  )}`;
};

/** What a connector or the arrow is painted with. */
export const darkenOf = (hex: string): string => mixHex(hex, DARK_TARGET, DARK_MIX);

/** The colour each stage is painted with, given what the caller handed. */
export const stageColoursOf = (
  count: number,
  colour: string | undefined,
  colours: string[] | undefined,
  paletteIndex = 0,
): string[] => {
  const base = colour ?? paletteColourOf(paletteIndex);
  const table = colours && colours.length > 0 ? colours : Array(MAX_STAGES).fill(base);
  return Array.from({ length: count }, (_unused, index) => table[index] ?? table[0] ?? base);
};

// ── The two formatters the stage can be put on ───────────────────────────────

/** The kit's own `formatSI`, restated: note the lowercase k, and no separator under 10 000. */
export const kitSiOf = (value: number): string => {
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);
  const trim = (n: number) => {
    const text = n.toFixed(1);
    return text.endsWith(".0") ? text.slice(0, -2) : text;
  };
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${trim(value / 1_000)}k`;
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
};

/** The shipped examples' formatter, which capitalises its kilo — the one difference anyone sees. */
export const callerSiOf = (v: number): string =>
  v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : String(v);

// ── Reading the painted polygons ─────────────────────────────────────────────

export interface Polygon {
  /** Corner coordinates, in the order the kit wrote them. */
  points: [number, number][];
  fill: string;
}

export function polygonsOf(root: Element | null): Polygon[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll(POLYGON_SELECTOR)).map((node) => ({
    points: parsePoints(node.getAttribute("points") ?? ""),
    fill: node.getAttribute("fill") ?? "",
  }));
}

/** Every series group the kit wrote, in the order the caller declared its series. */
export function seriesGroupsOf(root: Element | null): Element[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll(SERIES_GROUP_SELECTOR));
}

/** The group of the series declared first, which is the only funnel the kit consults. */
export function seriesGroupOf(root: Element | null): Element | null {
  return seriesGroupsOf(root)[0] ?? null;
}

export function parsePoints(written: string): [number, number][] {
  return written
    .trim()
    .split(/\s+/)
    .filter((chunk) => chunk.length > 0)
    .map((chunk) => {
      const parts = chunk.split(",");
      return [Number(parts[0]), Number(parts[1])] as [number, number];
    });
}

/**
 * The stages are the last `count` polygons: the series writes the connectors, then the arrow, then
 * the stages, so counting from the end is the only way to pick them out that does not depend on
 * colour — a stage and a connector can be handed the same colour by a caller.
 */
export function stagesOf(root: Element | null, count: number): Polygon[] {
  const all = polygonsOf(root);
  return all.slice(Math.max(0, all.length - count));
}

export function connectorsOf(
  root: Element | null,
  stageCount: number,
  arrowOn: boolean,
): Polygon[] {
  const all = polygonsOf(root);
  const gaps = Math.max(0, stageCount - 1);
  return all.slice(0, all.length - stageCount).slice(0, gaps + (arrowOn ? 1 : 0));
}

/** The top edge of a trapezoid, in px, out of its own two top corners. */
export const topWidthOf = (polygon: Polygon): number =>
  (polygon.points[1]?.[0] ?? 0) - (polygon.points[0]?.[0] ?? 0);

/** The bottom edge, which the taper makes narrower than the top by design. */
export const bottomWidthOf = (polygon: Polygon): number =>
  (polygon.points[2]?.[0] ?? 0) - (polygon.points[3]?.[0] ?? 0);

export const centreOf = (polygon: Polygon): { x: number; y: number } => {
  const xs = polygon.points.map((point) => point[0]);
  const ys = polygon.points.map((point) => point[1]);
  return {
    x: xs.reduce((sum, value) => sum + value, 0) / (xs.length || 1),
    y: ys.reduce((sum, value) => sum + value, 0) / (ys.length || 1),
  };
};

/** The engine's own point-in-convex-polygon test, restated so a test can aim with it. */
export function pointInPolygon(
  px: number,
  py: number,
  poly: [number, number][],
): boolean {
  let sign = 0;
  for (let index = 0; index < poly.length; index++) {
    const [x1, y1] = poly[index] ?? [0, 0];
    const [x2, y2] = poly[(index + 1) % poly.length] ?? [0, 0];
    const cross = (x2 - x1) * (py - y1) - (y2 - y1) * (px - x1);
    if (cross !== 0) {
      const s = Math.sign(cross);
      if (sign === 0) sign = s;
      else if (s !== sign) return false;
    }
  }
  return true;
}

export function textValues(root: Element | null, selector: string): string[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll(selector)).map(
    (node) => node.textContent ?? "",
  );
}

/** `translate(0 10)` is how the entrance writes the rise; an absent one is the settled chart. */
export function transformOf(node: Element | null): string {
  return node?.getAttribute("transform") ?? "";
}

export function groupOpacityOf(node: Element | null): string {
  const written = node?.getAttribute("style") ?? "";
  const found = /opacity:\s*([^;]+)/.exec(written);
  return found ? found[1].trim() : "";
}

export function attributeOf(node: Element | null | undefined, name: string): string {
  return node?.getAttribute(name) ?? "";
}

/** Whatever a node was written with for `fill`, straight off the element. */
export const fillOf = (node: Element | null | undefined): string =>
  attributeOf(node, "fill");

/**
 * A colour as the browser wrote it back out. A style attribute comes through jsdom normalised —
 * `#8b5cf6` in, `rgb(139, 92, 246)` out — while an SVG `fill` attribute keeps what the kit wrote,
 * so the two are only comparable after this.
 */
export function normaliseColour(written: string): string {
  const rgb = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(written.trim());
  if (!rgb) return written.trim().toLowerCase();
  const parts = [rgb[1], rgb[2], rgb[3]].map((part) =>
    Number(part).toString(16).padStart(2, "0"),
  );
  return `#${parts.join("")}`;
}

export interface CardReading {
  present: boolean;
  header: string;
  names: string[];
  swatches: string[];
  figures: string[];
}

/**
 * The card as the kit wrote it. The card is HTML laid out by hand rather than SVG: a header `<div>`,
 * then one `<div>` per hovered item holding a round dot, the item's name and its figure. The name
 * span is the quiet one and the figure the bold tabular one, which is what tells them apart — a
 * scraper that looks for the bold text alone reads the number as the name.
 */
export function cardReading(root: Element | null): CardReading {
  const card = root?.querySelector(CARD_SELECTOR) ?? null;
  if (!card) return { present: false, header: "", names: [], swatches: [], figures: [] };
  const divs = Array.from(card.querySelectorAll("div"));
  const swatches: string[] = [];
  const names: string[] = [];
  const figures: string[] = [];
  for (const row of divs) {
    const spans = Array.from(row.children).filter(
      (child) => child.tagName.toLowerCase() === "span",
    );
    const dot = spans.find((span) =>
      /border-radius:\s*999px/.test(span.getAttribute("style") ?? ""),
    );
    if (!dot) continue;
    const written = dot.getAttribute("style") ?? "";
    swatches.push(normaliseColour(/background:\s*([^;]+)/.exec(written)?.[1]?.trim() ?? ""));
    const figure = spans.find((span) =>
      /tabular-nums/.test(span.getAttribute("style") ?? ""),
    );
    figures.push((figure?.textContent ?? "").trim());
    const named = spans.find((span) => span !== dot && span !== figure);
    names.push((named?.textContent ?? "").trim());
  }
  const header = divs[0] ? (divs[0].textContent ?? "").trim() : "";
  return { present: true, header, names, swatches, figures };
}

export interface ChipReading {
  label: string;
  pressed: boolean;
  glyph: string;
  colour: string;
}

/** What the legend chip says about itself: its words, its glyph, its colour. */
export function chipsOf(root: Element | null): ChipReading[] {
  if (!root) return [];
  return Array.from(root.querySelectorAll(LEGEND_BUTTON_SELECTOR)).map((button) => {
    const svg = button.querySelector("svg");
    const drawn = svg
      ? Array.from(svg.children)
          .map((node) => node.tagName.toLowerCase())
          .join("+")
      : "";
    const swatch = button.querySelector("span");
    const written = swatch?.getAttribute("style") ?? "";
    const painted = Array.from(svg?.children ?? [])
      .map((node) => node.getAttribute("stroke") ?? node.getAttribute("fill") ?? "")
      .find((value) => value !== "") ?? "";
    return {
      label: (button.textContent ?? "").trim(),
      pressed: button.getAttribute("aria-pressed") === "true",
      glyph: drawn,
      colour: normaliseColour(
        /background(?:-color)?:\s*([^;]+)/.exec(written)?.[1]?.trim() ?? painted,
      ),
    };
  });
}

// ── The prop tables ──────────────────────────────────────────────────────────

/**
 * Every row here was checked against `props.ts` and against the file that reads the field. Where
 * the interface documents a default the code does not apply, the row says what actually happens
 * instead of repeating the comment.
 */
export const FUNNEL_ROOT_TABLE: PropDoc[] = [
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the plot is measured against. The funnel needs the height badly: stage height, the gaps and the arrow are all shares of it, so a short box makes short stages rather than a squeezed funnel.",
  },
  {
    name: "animation",
    type: "false | { duration?, easing?, type? }",
    default: "on",
    description:
      "One entrance for this series, whatever type is named: the group fades in while standing ten px under where it lands. duration and easing do move that fade; type is not read by the funnel at all.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "undefined",
    description:
      "With loaderType skeleton the plot is replaced; with spinner or progress the funnel keeps painting and the loader is laid over it. The box carries aria-busy for all three.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Only the skeleton removes the polygons from the document. The other two are overlays, and the chart underneath is the finished chart.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "Stepped back for a series the hovered card does not mention. A funnel alone in a root is always mentioned by its own hit test, so alone it can never be dimmed; a funnel sharing a root with a cartesian series can.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The name the image is announced under, unless a Chart.Title is mounted, whose title wins.",
  },
];

export const FUNNEL_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "unknown[]",
    description:
      "The stages, in the order they should fall. The first six rows are considered and rows whose value is not a positive finite number are dropped after the cap, so an array of eight gives six stages at most and a zero in the first six means fewer.",
  },
  {
    name: "categoryField",
    type: "string | fn",
    default: '"name"',
    description:
      "Where the stage's own label comes from. It is what the leader to the right prints and what the card's header says.",
  },
  {
    name: "valueField",
    type: "string | fn",
    default: '"value"',
    description:
      "Where the stage's number comes from. It decides the width, the figure inside the stage and both sides of every conversion.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The series name. A named funnel puts this on every card row instead of the stage's label, so the stage survives only in the card's header.",
  },
  {
    name: "color",
    type: "string",
    default: "palette",
    description:
      "One colour for every stage, and the base the connectors and the arrow are darkened from. Unnamed, the kit takes the first palette entry, violet.",
  },
  {
    name: "colors",
    type: "string[]",
    description:
      "One colour per stage, by stage index. Given, the series colour paints no polygon at all, and the legend chip keeps showing it anyway.",
  },
  {
    name: "scale",
    type: '"linear" | "log"',
    default: '"log"',
    description:
      "How a value becomes a width. The default is logarithmic, so widths are proportional to log of one plus the value, not to the value: the shipped six-step data paints its last stage at 28 percent of the first, where the values are 50 000 times apart.",
  },
  {
    name: "minWidthRatio",
    type: "number",
    default: "0.22",
    description:
      "The floor under any stage's width, taken as a share of the funnel column rather than of the widest stage. At 1 every stage is the same width; at 0 a stage can be painted with no area at all and still be pointed at.",
  },
  {
    name: "showLabels",
    type: "boolean",
    default: "true",
    description:
      "The stage names on their dotted leaders. Switching them off also widens the column from 62 to 86 percent of the plot, so the trapezoids get fatter when the words go away.",
  },
  {
    name: "showValues",
    type: "boolean",
    default: "true",
    description:
      "The figure inside each stage, centred on the column and always painted white, in both themes and whatever the stage is painted with.",
  },
  {
    name: "showConversion",
    type: "boolean",
    default: "true",
    description:
      "One percentage per gap, each one a step over its own predecessor to one decimal. Nothing in the kit prints the first stage over the last.",
  },
  {
    name: "arrow",
    type: "boolean",
    default: "true",
    description:
      "The dark block under the last stage. It is not decoration alone: it takes a tenth of the plot's height, so switching it off makes every stage taller.",
  },
  {
    name: "valueFormat",
    type: "fn",
    default: "formatSI",
    description:
      "What the figure inside a stage says. The kit's own formatter writes a lowercase k from 10 000 up and a capital M from a million up.",
  },
  {
    name: "id",
    type: "string",
    description:
      "The name the root routes the chip and the pointer under. Two funnels handed the same id are one series to the root: hiding one hides both.",
  },
  {
    name: "animation",
    type: "false | ChartAnimation",
    description:
      "Accepted and never looked at. Nothing in the chart tree reads an entrance off a series; the only object that reaches the funnel is the one on the root, and even that is read as a switch.",
  },
];

export const FUNNEL_FEATURES_TABLE: PropDoc[] = [
  {
    name: "Chart.Legend orientation",
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "Which way the chips run. A funnel gets one chip, not one per stage, and the chip's glyph is the line-and-dot one a line chart gets, because a funnel is not in the list of kinds with their own shape.",
  },
  {
    name: "Chart.Tooltip mode",
    type: '"shared" | "follow" | "crosshair"',
    default: '"shared"',
    description:
      "A funnel's hit test hands over one row at a time, so all three settings show the same single row. follow reduces the empty list while nothing is hovered and throws.",
  },
  {
    name: "Chart.Tooltip itemFormat",
    type: "(value, name) => string",
    description:
      "The figure on the card row. It is handed the series name, not the stage's label, which is the only way to see that difference from outside.",
  },
  {
    name: "Chart.Tooltip headerFormat",
    type: "(rawX) => string",
    description:
      "The line above the rows. For a funnel the value it is handed is the stage's own label.",
  },
  {
    name: "Chart.Hover",
    type: "component",
    description:
      "The transparent rectangle that catches the pointer. Without it the funnel answers nothing, however well its polygons were cut.",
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

const ENGINE = "react/src/components/chart/engine/series/funnel.ts";
const SERIES = "react/src/components/chart/react/series/FunnelSeries.tsx";
const ROOT = "react/src/components/chart/react/ChartRoot.tsx";
const UTILS = "react/src/components/chart/react/series-utils.ts";
const LEGEND = "react/src/components/chart/react/features/Legend.tsx";

export const FUNNEL_ENGINE_EXCERPTS: Excerpt[] = [
  {
    from: `${ENGINE} — which rows survive to become stages, and the order the cap and the filter happen in`,
    filename: ENGINE,
    code: lines(
      "  const maxStages = opts.maxStages ?? FUNNEL_MAX_STAGES;",
      "  const all = items.slice(0, maxStages).filter((it) => it.value > 0);",
      "  const n = all.length;",
      "  if (n === 0 || area.width <= 0 || area.height <= 0) return null;",
    ),
  },
  {
    from: `${ENGINE} — the width of a stage, cut against the largest value on a scale nobody asked to be logarithmic`,
    filename: ENGINE,
    code: lines(
      '  const vMax = Math.max(...all.map((it) => it.value));',
      '  // Default "log": funnels are steep by nature; log widths keep the',
      '  // tail legible and distinct. "linear" is strictly proportional.',
      "  const logMax = Math.log10(1 + vMax);",
      "  const ratio = (v: number) =>",
      '    opts.scale === "linear"',
      "      ? v / vMax",
      "      : Math.log10(1 + v) / (logMax > 0 ? logMax : 1);",
      "  const widths = all.map((it) =>",
      "    Math.max(funnelMaxW * ratio(it.value), funnelMaxW * minWidthRatio),",
      "  );",
    ),
  },
  {
    from: `${ENGINE} — the floor is a share of the column, and the column is only 62 % of the plot while the names are painted`,
    filename: ENGINE,
    code: lines(
      "  const funnelMaxW = area.width * (showLabels ? 0.62 : 0.86);",
      "  const cx = area.x + funnelMaxW / 2;",
    ),
  },
  {
    from: `${ENGINE} — the taper every bright block carries, and the block doing the steep part`,
    filename: ENGINE,
    code: lines(
      "    // Gentle taper on the bright block; the dark connector does the",
      "    // steep taper down to the next stage's width (reference look).",
      "    const bw = w * (i < n - 1 ? 0.8 : 0.6);",
    ),
  },
];

export const FUNNEL_SERIES_EXCERPTS: Excerpt[] = [
  {
    from: `${UTILS} — what the descriptor keeps of the caller's array, before the engine ever sees it`,
    filename: UTILS,
    code: lines(
      "    const items = data",
      "      .slice(0, 6)",
      "      .map((item, i) => {",
      "        const v = valAcc(item, i);",
      "        return {",
      "          label: String(catAcc(item, i)),",
      "          value: v == null || !Number.isFinite(v as number) ? 0 : (v as number),",
      "        };",
      "      })",
      "      .filter((it) => it.value > 0);",
    ),
  },
  {
    from: `${SERIES} — the whole entrance, which is one fade and one rise and never looks at which type was named`,
    filename: SERIES,
    code: lines(
      "  const settled = progress >= 1 || animationsDisabled;",
      "  const p = settled ? 1 : progress;",
      "  const rise = (1 - p) * 10;",
      "    <g",
      "      data-chart-series={seriesId}",
      "      style={{ opacity: groupOpacity * p }}",
      "      transform={`translate(0 ${rise})`}",
      "    >",
    ),
  },
  {
    from: `${SERIES} — the figure inside a stage, centred on the column and painted white whatever the stage is painted with`,
    filename: SERIES,
    code: lines(
      "            textAnchor=\"middle\"",
      "            dominantBaseline=\"middle\"",
      "            fontSize={13}",
      "            fontWeight={600}",
      "            fill=\"#fff\"",
      "            pointerEvents=\"none\"",
    ),
  },
  {
    from: `${SERIES} — what a gap says, and the one decimal it says it to`,
    filename: SERIES,
    code: lines(
      '            textAnchor="start"',
      '            dominantBaseline="middle"',
      "            fontSize={11}",
      '            fill={isDark ? "rgba(148,163,184,0.9)" : "rgba(100,116,139,0.95)"}',
      '            pointerEvents="none"',
      "          >",
      "            {(cn.conversion * 100).toFixed(1)}%",
      "          </text>",
    ),
  },
];

export const FUNNEL_ROOT_EXCERPTS: Excerpt[] = [
  {
    from: `${ROOT} — the pointer is answered by polygon containment, and only while nothing cartesian is in the way`,
    filename: ROOT,
    code: lines(
      "      // Funnel: point-in-polygon over the bright stage trapezoids.",
      "      if (funnelVisible.length > 0 && cartVisible.length === 0) {",
      "        const s = funnelVisible[0];",
      "        if (!funnelLayout) return null;",
      "        for (const stg of funnelLayout.stages) {",
    ),
  },
  {
    from: `${ROOT} — the colour the card is painted with, which is not taken from the stage the pointer landed on`,
    filename: ROOT,
    code: lines(
      "          if (!pointInPolygon(px, py, stg.points)) continue;",
      "          const color =",
      '            s.descriptor.funnelColors?.[stg.index] ?? s.color ?? "#888888";',
    ),
  },
  {
    from: `${ROOT} — when the box says it has no data, which is not when nothing converts`,
    filename: ROOT,
    code: lines(
      "  const isEmpty =",
      "    summary.series.length === 0 ||",
      "    summary.series.every(",
      '      (d) => (d.type === "gauge" ? false : d.data.length === 0),',
      "    );",
    ),
  },
  {
    from: `${LEGEND} — the shape a chip is given, chosen by kind, with no entry for a funnel`,
    filename: LEGEND,
    code: lines(
      '    let swatch: Entry["swatch"] = "line";',
      "    let dash: number[] | null | undefined;",
      '    if (d.type === "bar") swatch = "bar";',
      '    else if (d.type === "polar") swatch = "bar";',
      '    else if (d.type === "pie" || d.type === "scatter") swatch = "circle";',
      '    else if (d.type === "candlestick") swatch = "candle";',
      "    else if (d.fillOpacity) swatch = \"area\";",
      "    else swatch = \"line\";",
    ),
  },
];

// ── The panel's plain-language column ────────────────────────────────────────

export const HINT_LEAD =
  "A funnel is drawn from the values alone: no scale, no axis, no categories. Every width below is a share of one column, and the column belongs to the largest value in the first six rows.";

export const HINT_LOG =
  "The widths are logarithmic unless this panel says otherwise, so a stage of 71 next to a stage of 3.6 million is a quarter of its width rather than a hair of it. Switch the scale to linear and the tail collapses onto the floor.";

export const HINT_LINEAR =
  "On the linear scale a width is the value over the largest value, which for these rows puts every stage but the top one under the floor — so the picture becomes one wide cap over a stack of identical slabs.";

export const HINT_FLOOR = (share: string) =>
  `The floor is 22 percent of the funnel column, not of the widest stage, and it is holding ${share} of the stages up right now. A stage held up by the floor is the same width as any other stage held up by it, however far apart their values are.`;

export const HINT_NO_FLOOR =
  "Nothing is touching the floor on these rows at this scale: every stage is being painted at the width its own value earned.";

export const HINT_TAPER =
  "Each bright block is a trapezoid, not a rectangle: it narrows to four fifths of its own top edge, or three fifths for the last one. The steep part of the funnel is the dark connector's job, and its colour is the stage's colour mixed 42 percent toward near-black.";

export const HINT_GAP = (count: string) =>
  `The percentages in the gaps are neighbours: each is one stage over the one above it, to one decimal. ${count} gaps, and none of them is the first stage over the last — the kit never prints that number.`;

export const HINT_ARROW_TALLER =
  "The arrow at the bottom takes a tenth of the plot's height, and each gap a nine-hundredth. Switch the arrow off and every stage gets taller, which is the one piece of decoration in this chart that is load-bearing.";

export const HINT_LABELS_WIDER =
  "The stage names are not painted over the plot but beside it, and while they are painted the column only gets 62 percent of the width. Switch them off and the trapezoids get fatter, because the column grows to 86 percent.";

export const HINT_WHITE_FIGURES =
  "The figure inside a stage is centred on the column and painted white in both themes, with no test of whether it fits. Pick a pale stage colour and the number is white text on a pale stage.";

export const HINT_DROPPED = (count: string) =>
  `${count} of the rows this set carries never became a stage: the first six rows are counted, then the ones whose value is not a positive number are dropped, in that order. A seventh row waits its turn forever.`;

export const HINT_EMPTY =
  "There is no data at all here, and the kit says so in English: the words are a literal, with nothing to translate and no prop to change them.";

export const HINT_ZERO_NOT_EMPTY =
  "Every value in this set is zero, so nothing is painted — and the empty-state words do not appear either, because they answer an empty array rather than an array nobody converted from.";

export const HINT_CARD =
  "The pointer is answered by containment in the bright trapezoids only. The gaps answer nothing, the connectors answer nothing, and the arrow at the bottom — the one thing that looks like a button — answers nothing.";

export const HINT_CARD_NAMED =
  "A named funnel puts its own name on the card row and leaves the stage's label to the header, so a card over a named funnel reads as the series twice over.";

export const HINT_CARD_DOT =
  "The card's colour dot is not read off the polygon the pointer was inside. It is taken from the caller's colors array by stage index, and failing that from the series colour the root resolved for the funnel as a whole — which agrees with the stages only because a funnel without a colors array paints every stage with that same colour. The grey the root keeps for itself is written into the hit test and cannot be reached by a funnel at all.";

export const HINT_CARD_SILENT =
  "Nothing answered the pointer here, and the stage says why rather than hiding it: this root has something cartesian in it, and a funnel is only asked when there is nothing else to ask.";

export const HINT_CARD_SECOND =
  "A second Chart.Funnel in one root is the first one again: the series takes the first funnel out of the registry and paints from that descriptor, id included, so the extra element wears the first series' colours and its own data, name and colours go unread. An explicit id is the only thing that makes it look itself up. Its legend chip names a descriptor the painter never consults, which is why pressing it changes nothing on screen.";

export const HINT_CARD_NO_HOVER =
  "The card is a sibling of the painted chart, not a part of the series: the root only lays a rectangle over the plot to catch the pointer when a hover element is mounted beside it, so switching that switch off leaves the funnel drawn exactly as it was and entirely mute.";

export const HINT_LEGEND =
  "The legend lists the funnel once, with the line-and-dot glyph a line chart's chip gets: the shape is chosen by chart kind and a funnel is not in the list. Its colour is the series colour, which a colors array leaves unpainted.";

export const HINT_HIDDEN =
  "The chip steps the whole series back to zero opacity rather than taking it out of the document, so a hidden funnel is still six polygons in the tree, invisible.";

export const HINT_LOADING =
  "A skeleton replaces the plot; a spinner or a progress bar is laid over a funnel that is still painted underneath. The box carries aria-busy either way, and the only words any of them puts in front of a reader are the shared spinner's own.";

export const HINT_ENTRANCE =
  "There is one entrance here: the group fades in while standing ten px under where it lands. The geometry is cut at full size before the fade starts, so mid-entrance the stages are already at their final widths, and naming a different type changes nothing a funnel can see.";

export const HINT_ENTRANCE_OFF =
  "The entrance was switched off, so the group sits where it lands at full opacity from the first frame — the only reliable way to measure anything on this chart.";

export const HINT_CANVAS =
  "On canvas the same geometry is painted by hand, one polygon at a time, and there is no group to read an opacity off: the stage stops reporting the fade rather than inventing one.";

export const HINT_DIM =
  "hoverDim cannot step a lone funnel back: the dimming asks whether the hovered card mentions this series, and a funnel's own hit test always mentions its own. Put a bar in the same root and the funnel starts dimming.";

// ── Internationalization ─────────────────────────────────────────────────────

export const FUNNEL_TRANSLATED_BY_CALLER: string[] = [
  "the stage labels, which are strings from the caller's own data",
  "the chart title and subtitle, which the caller hands to Chart.Title",
  "the series name, which is what a named funnel puts on every card row",
  "anything a caller decides to write through valueFormat, headerFormat or itemFormat",
];

export const FUNNEL_ENGLISH_ONLY: string[] = [
  "the empty-state words, which are the literal No data",
  "the percent sign on every conversion, and the one decimal place it is given",
  "the kit's own compact figures, where 10 000 up is written with a lowercase k",
];

export const FUNNEL_NEVER_IN_CATALOG: string[] = [
  "No data",
  "Sign-up pipeline",
  "Impressions",
  "Renewals",
];

export const SPINNER_LOADING_KEY = "kit.spinner.loading";
export const SPINNER_LOADING_EN = "Loading";
export const SPINNER_LOADING_DE = "Wird geladen";
