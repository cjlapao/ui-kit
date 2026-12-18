/**
 * The Combo playground's fixture: the rows the stage paints and the Code view
 * declares, the copy the panel reads, and the measurements the readouts quote.
 *
 * There is no `Chart.Combo` to document — the kit has no such component. A combo
 * is several cartesian series mounted in one root, so everything on this page is
 * about what those series have to agree on: the x positions they share, the value
 * scale each one is drawn against, the chip that addresses a single series among
 * several, and the card that lists one answer per series.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Stage plumbing ───────────────────────────────────────────────────────────

export const STAGE_ATTR = "data-combo-stage";
export const PLOT_REPORT_ATTR = "data-combo-plot-report";
export const CATEGORY_REPORT_ATTR = "data-combo-category-report";
export const SCALE_REPORT_ATTR = "data-combo-scale-report";
export const MARK_REPORT_ATTR = "data-combo-mark-report";
export const CARD_REPORT_ATTR = "data-combo-card-report";
export const LEGEND_REPORT_ATTR = "data-combo-legend-report";
export const DIM_REPORT_ATTR = "data-combo-dim-report";
export const ENTRANCE_REPORT_ATTR = "data-combo-entrance-report";
export const PANEL_HINT_ATTR = "data-combo-panel-hint";

export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
export const X_AXIS_SELECTOR = "g[data-chart-feature='xaxis']";
export const LEFT_AXIS_SELECTOR = "g[data-chart-feature='yaxis-left']";
export const RIGHT_AXIS_SELECTOR = "g[data-chart-feature='yaxis-right']";
/** The dashed vertical the root strikes through the plot whenever it has a hover. */
export const CROSSHAIR_SELECTOR = "line[stroke-dasharray='3 3']";
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
/** The one circle a line series adds: the dot it parks on the hovered point. */
export const HOVER_DOT_SELECTOR = "g[data-chart-series] > circle";

export const COMBO_FILENAME = "ComboChart.tsx";

// ── Reader-facing copy ───────────────────────────────────────────────────────

export const CHART_TITLE = "Twelve months, drawn together";
export const CHART_ARIA = "Combo chart of the monthly series";

export const KITS_OWN_NAME = "Chart";

/** What a series' value means, in the words the axis and the card print. */
export const UNIT_LABELS: Record<string, string> = {
  money: "Pounds booked",
  count: "Units",
  twh: "Demand (TWh)",
  celsius: "Mean temperature (°C)",
  spend: "Ad spend",
  customers: "New customers",
};

export const KIT_TICK_COUNT = 5;
export const KIT_DURATION = 1000;
export const KIT_UNSET_EASING = "linear";
export const KIT_OBJECT_EASING = "easeOutQuart";
export const KIT_DASHES: Record<string, string> = {
  solid: "no dashes",
  dashed: "6 4",
  dotted: "2 4",
};
export const PALETTE_FIRST = "#8b5cf6";
export const PALETTE_SECOND = "#60a5fa";
export const PALETTE_THIRD = "#34d399";
export const PALETTE_FOURTH = "#f87171";
export const KNOWN_TONE = "sky";
export const KNOWN_TONE_HEX = "#0ea5e9";
export const UNKNOWN_TONE = "seagreen";
export const CROSSHAIR_STROKE = "#9ca3af";
export const SPINNER_LOADING_KEY = "kit.spinner.loading";
export const SPINNER_LOADING_EN = "Loading";
export const SPINNER_LOADING_DE = "Wird geladen";

export const HINT_LEAD =
  "Nothing here is a combo component: the root is handed several cartesian series and they share what they can. The controls below change the children of one <Chart.Svg>, and the Code view prints exactly that list.";
export const HINT_RECIPES =
  "A recipe is a list of series written in order. The kit names them after the order it finds them in, so the chip you click and the row in the card are tied to that position, not to a name you chose.";
export const HINT_SHAPE =
  "The shape lever stretches the second list only. The kit builds the x positions from every cartesian series it was given, so extra months at the end of one list widen the axis for all of them.";
export const HINT_AXES =
  "The left scale is built from every series that stays on the left; the second series can be moved onto its own scale, which is what makes a second axis worth having.";
export const HINT_SCALE =
  "A bar anywhere drags the left domain down to include zero, and a line on its own gets breathing room above and below instead. Hide the bars from the legend and watch the bottom of the axis move.";
export const HINT_MARKS =
  "Bars take a slot each within a band, a line puts one vertex at the middle of each band, and markers sit on the same middle — that is why a marker can be read straight off the line it belongs to.";
export const HINT_CARD =
  "The card lists one row per series that has an answer at the hovered position, in the order the series are written, each in its own colour. A series whose value there is missing simply does not appear.";
export const HINT_LEGEND =
  "One chip per series. A chip is a button: it carries the series name and says whether its series is showing, and pressing it takes that series out of the chart and out of the axis.";
export const HINT_DIM =
  "The dimming lever is honest only when a series has nothing at the hovered position: the card collects every series that has an answer there, and a series in the card is not dimmed.";
export const HINT_ENTRANCE =
  "The clock that drives the entrance is keyed on each series' name, how many rows it has, its first row and its last row, plus which series are hidden. A value in the middle of a list is not in that key.";
export const HINT_LOADING =
  "The loader covers the plot and the readouts can only say what is in the document while it is up — which for the marks is nothing.";
export const HINT_TITLE =
  "The whole chart is one image to a screen reader, and its name is the title, falling back to the label you give and then to a fixed word.";
export const HINT_CANVAS =
  "On canvas none of this is in the document: the series registers a draw function and returns nothing to the tree, so the readouts can only report what the painter was told to stroke.";

// ── The rows ─────────────────────────────────────────────────────────────────

export const MONTHS: readonly string[] = [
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

/** Two months past the end, which only the second list ever gets. */
export const EXTRA_MONTHS: readonly string[] = ["Jan 25", "Feb 25"];

/** The row of the second list whose value the gap shape removes. */
export const GAP_INDEX = 5;

export type ComboRow = Record<string, string | number | null>;

const COLUMN_VALUES: Record<string, readonly number[]> = {
  revenue: [282, 309, 301, 345, 378, 371, 407, 441, 426, 466, 515, 554],
  budget: [310, 312, 318, 330, 342, 355, 370, 385, 400, 420, 445, 475],
  demand: [29.1, 26.8, 24.0, 20.6, 18.2, 16.9, 16.3, 16.7, 18.7, 22.3, 25.9, 28.6],
  temp: [5.1, 6.4, 10.9, 15.6, 20.4, 24.8, 28.6, 27.4, 22.6, 16.8, 11.2, 5.6],
  compute: [41, 51, 57, 63, 69, 75, 82, 92, 88, 96, 104, 118],
  storage: [15, 18, 21, 25, 29, 33, 38, 44, 41, 47, 52, 61],
  network: [12, 15, 17, 19, 21, 24, 27, 31, 29, 33, 36, 42],
  total: [68, 84, 95, 107, 119, 132, 147, 167, 158, 176, 192, 221],
  target: [118, 132, 147, 161, 175, 189, 204, 218, 232, 246, 261, 275],
  actual: [110, 140, 136, 168, 166, 198, 195, 227, 221, 251, 246, 283],
  signups: [64, 71, 83, 79, 96, 104, 118, 111, 127, 133, 148, 162],
  spend: [9200, 10400, 11800, 13100, 15300, 17200, 19500, 21400, 23600, 25800, 28100, 30300],
  customers: [142, 164, 196, 219, 247, 274, 301, 328, 352, 384, 415, 438],
  margin: [18, 21, 19, 24, 26, 28, 31, 34, 33, 36, 39, 44],
};

/** The two extra rows' values, per column the second list may read. */
const EXTRA_VALUES: Record<string, number> = {
  budget: 486,
  temp: 3.2,
  total: 238,
  actual: 269,
  customers: 461,
  spend: 32400,
  margin: 46,
};

/**
 * The rows a series is drawn from.
 *
 * `extended` adds the two months past the end to the list it is asked for, and
 * `gap` takes the value out of one middle row rather than the row itself, so the
 * position stays on the axis while the series has nothing to say there.
 */
export const comboRowsOf = (
  columns: readonly string[],
  shape: string,
  stretch: boolean,
): ComboRow[] => {
  const months =
    shape === "extended" && stretch
      ? [...MONTHS, ...EXTRA_MONTHS]
      : MONTHS;
  return months.map((month, index) => {
    const row: ComboRow = { category: month };
    for (const column of columns) {
      const values = COLUMN_VALUES[column] ?? [];
      const extra = EXTRA_VALUES[column];
      const stretched =
        shape === "extended" && stretch && index >= MONTHS.length;
      const gapped =
        shape === "gap" && stretch && index === GAP_INDEX;
      if (gapped) {
        row[column] = null;
      } else if (stretched) {
        row[column] = extra ?? values[values.length - 1] ?? 0;
      } else {
        row[column] = values[index] ?? 0;
      }
    }
    return row;
  });
};

/** The same rows as the literal the Code view declares, one row per line. */
export const rowsLiteral = (rows: readonly ComboRow[]): string => {
  if (rows.length === 0) return "[]";
  const lines = rows.map((row) => {
    const entries = Object.entries(row).map(([key, value]) =>
      typeof value === "string" ? `${key}: "${value}"` : `${key}: ${value}`,
    );
    return `  { ${entries.join(", ")} },`;
  });
  return `[\n${lines.join("\n")}\n]`;
};

// ── The recipes ──────────────────────────────────────────────────────────────

export interface ComboSeriesSpec {
  /** Which cartesian child this series is. */
  kind: "bar" | "line" | "scatter";
  /** The name the chip and the card both print. */
  name: string;
  /** The column carrying its value. */
  valueField: string;
  /** Scatter only: the column its x is read from. */
  xField?: string;
  /** True for the series the shape lever stretches and the axis lever moves. */
  second?: boolean;
}

export interface ComboRecipe {
  label: string;
  note: string;
  subtitle: string;
  /** The columns the rows carry, so the printed literal holds nothing unused. */
  columns: readonly string[];
  series: readonly ComboSeriesSpec[];
  /** The series the second-axis lever moves; a line or a scatter. */
  axisTarget?: string;
  /** What the left axis is counting, in the words the axis label prints. */
  leftUnit?: string;
  rightUnit?: string;
}

export const COMBO_RECIPES: Record<string, ComboRecipe> = {
  revenue: {
    label: "Columns and a plan line",
    note: "columns for what was booked with the plan drawn over them on the same scale",
    subtitle: "What was booked each month, with the plan it was measured against",
    columns: ["revenue", "budget"],
    series: [
      { kind: "bar", name: "Revenue", valueField: "revenue" },
      { kind: "line", name: "Budget", valueField: "budget", second: true },
    ],
    axisTarget: "Budget",
    leftUnit: "money",
  },
  dual: {
    label: "Two units, two scales",
    note: "demand in tonnes on the left and mean temperature on a scale of its own",
    subtitle: "Demand in tonnes against the mean temperature it moved with",
    columns: ["demand", "temp"],
    series: [
      { kind: "bar", name: "Demand", valueField: "demand" },
      { kind: "line", name: "Mean temp", valueField: "temp", second: true },
    ],
    axisTarget: "Mean temp",
    leftUnit: "twh",
    rightUnit: "celsius",
  },
  cloud: {
    label: "A stack with its total",
    note: "three services written as columns over the same months, with the monthly total drawn over them",
    subtitle: "Three services each month, with the monthly total drawn over them",
    columns: ["compute", "storage", "network", "total"],
    series: [
      { kind: "bar", name: "Compute", valueField: "compute" },
      { kind: "bar", name: "Storage", valueField: "storage" },
      { kind: "bar", name: "Network", valueField: "network" },
      { kind: "line", name: "Total", valueField: "total", second: true },
    ],
    axisTarget: "Total",
    leftUnit: "money",
  },
  target: {
    label: "A plan and its markers",
    note: "the plan as a line with the delivered units as markers on the same positions",
    subtitle: "The plan as a line, the delivered units as markers on the same months",
    columns: ["target", "actual"],
    series: [
      { kind: "line", name: "Target", valueField: "target" },
      { kind: "scatter", name: "Actual", valueField: "actual", second: true },
    ],
    axisTarget: "Actual",
    leftUnit: "count",
  },
  campaigns: {
    label: "Two numbers, no months",
    note: "a cloud of campaign points plotted on two numeric scales, with nothing categorical in it",
    subtitle: "Each point is one campaign, plotted by what it cost and what it brought",
    columns: ["spend", "customers"],
    series: [
      { kind: "scatter", name: "Campaigns", valueField: "customers", xField: "spend", second: true },
    ],
    axisTarget: "Campaigns",
    leftUnit: "customers",
  },
  mixed: {
    label: "One list, two kinds of x",
    note: "columns on month names with a marker series plotted by a number rather than by a month",
    subtitle: "Signups by month with ad spend plotted by its own number, which is where the shared axis breaks",
    columns: ["signups", "spend", "margin"],
    series: [
      { kind: "bar", name: "Signups", valueField: "signups" },
      {
        kind: "scatter",
        name: "Ad spend",
        valueField: "margin",
        xField: "spend",
        second: true,
      },
    ],
    axisTarget: "Ad spend",
    leftUnit: "count",
  },
};

export const COMBO_RECIPE_IDS = Object.keys(COMBO_RECIPES);

/** The rows one series of a recipe is drawn from. */
export const seriesRowsOf = (
  recipe: ComboRecipe,
  spec: ComboSeriesSpec,
  shape: string,
): ComboRow[] => {
  // The numeric cloud is its own list: it is never monthed, so the shape lever
  // stretches it by adding points instead of months.
  const columns =
    spec.kind === "scatter" && spec.xField
      ? [spec.xField, spec.valueField]
      : recipe.columns;
  return comboRowsOf(columns, shape, spec.second === true);
};

/** Every column any series of the recipe reads, for the printed literal. */
export const recipeColumnsOf = (recipe: ComboRecipe): string[] => {
  const out: string[] = [];
  for (const spec of recipe.series) {
    const columns =
      spec.kind === "scatter" && spec.xField
        ? [spec.xField, spec.valueField]
        : [spec.valueField];
    for (const column of columns) if (!out.includes(column)) out.push(column);
  }
  return out;
};

/** The kit's own fallback name for the series at a position. */
export const autoIdOf = (position: number): string => `series-${position}`;

// ── What the stage measures ──────────────────────────────────────────────────

export interface PlotBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The plot box, from whatever the kit actually put in the document.
 *
 * The hover layer's own rect carries it, but that rect is only mounted while the
 * hover element is present and the loader is down; without it the left axis's
 * gridlines are the next thing that knows where the plot begins and ends.
 */
export const plotBoxOf = (root: Element | null): PlotBox | null => {
  const rect = root?.querySelector(HOVER_RECT_SELECTOR);
  if (rect) {
    const width = Number(rect.getAttribute("width"));
    const height = Number(rect.getAttribute("height"));
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      return {
        x: Number(rect.getAttribute("x")),
        y: Number(rect.getAttribute("y")),
        width,
        height,
      };
    }
  }
  const grid = Array.from(
    root?.querySelectorAll(`${LEFT_AXIS_SELECTOR} > line`) ?? [],
  ).filter((line) => line.getAttribute("x1") !== line.getAttribute("x2"));
  if (grid.length === 0) return null;
  const x1s = grid.map((line) => Number(line.getAttribute("x1")));
  const x2s = grid.map((line) => Number(line.getAttribute("x2")));
  const ys = grid.map((line) => Number(line.getAttribute("y1")));
  const left = Math.min(...x1s);
  const right = Math.max(...x2s);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  return { x: left, y: top, width: right - left, height: bottom - top };
};

export const seriesGroupsOf = (root: Element | null): Element[] =>
  Array.from(root?.querySelectorAll(SERIES_GROUP_SELECTOR) ?? []);

/** The ids the kit gave the series, in the order the marks appear. */
export const seriesIdsOf = (root: Element | null): string[] =>
  seriesGroupsOf(root).map(
    (group) => group.getAttribute("data-chart-series") ?? "",
  );

export interface BarRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const barRectsOf = (group: Element | null): BarRect[] =>
  Array.from(group?.querySelectorAll("rect") ?? []).map((rect) => ({
    x: Number(rect.getAttribute("x")),
    y: Number(rect.getAttribute("y")),
    width: Number(rect.getAttribute("width")),
    height: Number(rect.getAttribute("height")),
  }));

/** Every path a series paints, in document order. */
export const pathsOf = (group: Element | null): SVGPathElement[] =>
  Array.from(group?.querySelectorAll("path") ?? []);

/**
 * The stroke itself: of the paths carrying no fill, the one with the longest
 * `d`. A marker path is a handful of commands; the line is one per point.
 */
export const strokePathOf = (group: Element | null): SVGPathElement | null => {
  let best: SVGPathElement | null = null;
  for (const path of pathsOf(group)) {
    if (path.getAttribute("fill") !== "none" || !path.getAttribute("stroke")) {
      continue;
    }
    const d = path.getAttribute("d") ?? "";
    if (!best || d.length > (best.getAttribute("d") ?? "").length) best = path;
  }
  return best;
};

/** The numbers a path's `d` is made of, in order. */
const numbersOf = (d: string): number[] =>
  (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

/**
 * The vertices of a line's own stroke path: pairs off the `d`, which the engine
 * writes as `M x,y L x,y …`.
 */
export const lineVerticesOf = (group: Element | null): { x: number; y: number }[] => {
  const path = strokePathOf(group);
  const d = path?.getAttribute("d") ?? "";
  if (d.length === 0) return [];
  const numbers = numbersOf(d);
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    out.push({ x: numbers[i], y: numbers[i + 1] });
  }
  return out;
};

/**
 * Where a marker sits, read out of the path the kit struck for it.
 *
 * A circle's path starts one radius to the left of the centre and a square's one
 * radius left and up, so both are shifted back; anything else is averaged over
 * the numbers its path carries, which is the centre for the shapes the kit draws
 * symmetrically.
 */
export const markerCentresOf = (
  group: Element | null,
  shape: string,
  size: number,
): { x: number; y: number }[] => {
  const stroke = strokePathOf(group);
  const out: { x: number; y: number }[] = [];
  for (const path of pathsOf(group)) {
    if (path === stroke) continue;
    const d = path.getAttribute("d") ?? "";
    if (d.length === 0) continue;
    const numbers = numbersOf(d);
    if (numbers.length < 2) continue;
    if (shape === "circle") out.push({ x: numbers[0] + size, y: numbers[1] });
    else if (shape === "square")
      out.push({ x: numbers[0] + size, y: numbers[1] + size });
    else {
      const xs = numbers.filter((_, index) => index % 2 === 0);
      const ys = numbers.filter((_, index) => index % 2 === 1);
      out.push({
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
      });
    }
  }
  return out;
};

/** The labels an axis printed, top tick first as the document holds them. */
export const axisTextsOf = (axisGroup: Element | null): string[] =>
  Array.from(axisGroup?.querySelectorAll("text") ?? []).map((text) =>
    (text.textContent ?? "").trim(),
  );

/** The gridlines an axis struck, not counting the domain line. */
export const gridCountOf = (axisGroup: Element | null): number =>
  Array.from(axisGroup?.querySelectorAll("line") ?? []).filter(
    (line) => line.getAttribute("x1") !== line.getAttribute("x2"),
  ).length;

export interface Chip {
  name: string;
  pressed: boolean;
  shape: string;
  color: string;
  dash: string;
}

/** The chips the legend struck, with the shape and colour it gave each one. */
export const chipsOf = (root: Element | null): Chip[] =>
  Array.from(root?.querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR) ?? []).map(
    (button) => {
      const svg = button.querySelector("svg");
      const rect = svg?.querySelector("rect") ?? null;
      const line = svg?.querySelector("line") ?? null;
      const circle = svg?.querySelector("circle") ?? null;
      let shape = "nothing";
      let color = "";
      if (rect && rect.getAttribute("opacity") === "0.5") {
        shape = "band";
        color = rect.getAttribute("fill") ?? "";
      } else if (rect) {
        shape = "patch";
        color = rect.getAttribute("fill") ?? "";
      } else if (line) {
        shape = "line";
        color = line.getAttribute("stroke") ?? "";
      } else if (circle) {
        shape = "dot";
        color = circle.getAttribute("fill") ?? "";
      }
      return {
        name: (button.textContent ?? "").trim(),
        pressed: button.getAttribute("aria-pressed") === "true",
        shape,
        color,
        dash: line?.getAttribute("stroke-dasharray") ?? "",
      };
    },
  );

export interface CardRow {
  name: string;
  value: string;
}

export interface Card {
  header: string;
  rows: CardRow[];
  /** The colour each row was given, which this environment will not show. */
  colourHidden: boolean;
}

/**
 * The card the pointer summoned: the line heading it and one row per series.
 *
 * The row's own swatch takes its colour from an inline `background` shorthand,
 * which jsdom keeps out of the style attribute entirely — so the readout says so
 * rather than quoting a colour it cannot see, and the colour a chip's swatch was
 * given is read from the chip instead, where it is a real attribute.
 */
export const cardOf = (root: Element | null): Card | null => {
  const card = root?.querySelector(CARD_SELECTOR);
  if (!card) return null;
  const blocks = Array.from(card.children);
  const headerNode = blocks[0];
  const isHeader =
    headerNode !== undefined &&
    (headerNode.textContent ?? "").trim().length > 0 &&
    headerNode.querySelector("span") === null;
  const rows: CardRow[] = Array.from(isHeader ? blocks.slice(1) : blocks).map(
    (row) => {
      const spans = Array.from(row.querySelectorAll("span"));
      // The swatch span is the first of the three and holds no text; the name
      // and the figure follow it. A row built for the multi-line variant holds
      // its own head, so fall back to the spans in the order they come.
      const named = spans.filter(
        (span) => (span.textContent ?? "").trim().length > 0,
      );
      return {
        name: (named[0]?.textContent ?? "").trim(),
        value: (named[named.length - 1]?.textContent ?? "").trim(),
      };
    },
  );
  const dotCarriesColour = Array.from(card.querySelectorAll("span")).some(
    (span) => (span.getAttribute("style") ?? "").includes("background"),
  );
  return {
    header: isHeader ? (headerNode.textContent ?? "").trim() : "",
    rows,
    colourHidden: !dotCarriesColour,
  };
};

/** The opacity a series group is carrying, read off its style attribute. */
export const groupOpacityOf = (group: Element | null): string => {
  const style = group?.getAttribute("style") ?? "";
  return style.match(/opacity:\s*([-\d.]+)/)?.[1] ?? "";
};

/** The dashed vertical the root strikes through the plot while it has a hover. */
export const crosshairXOf = (root: Element | null): string =>
  root?.querySelector(CROSSHAIR_SELECTOR)?.getAttribute("x1") ?? "";

/** The dot a line series parks on the hovered point, if one is up. */
export const hoverDotOf = (
  root: Element | null,
): { x: string; y: string; color: string } | null => {
  const dot = root?.querySelector(HOVER_DOT_SELECTOR);
  if (!dot) return null;
  return {
    x: dot.getAttribute("cx") ?? "",
    y: dot.getAttribute("cy") ?? "",
    color: dot.getAttribute("fill") ?? "",
  };
};

/** The signature the kit's own clock is keyed on, restated from the rows. */
export const dataSigOf = (
  ids: readonly string[],
  lists: readonly (readonly ComboRow[])[],
  hidden: readonly string[],
): string => {
  const parts = lists.map((rows, index) => {
    const first = rows.length > 0 ? JSON.stringify(rows[0]) : "null";
    const last =
      rows.length > 0 ? JSON.stringify(rows[rows.length - 1]) : "null";
    return `${ids[index] ?? ""}:${rows.length}:${first}:${last}`;
  });
  return `${parts.join("|")}##${[...hidden].sort().join(",")}`;
};

// ── The API tables the page prints ───────────────────────────────────────────

export const COMBO_ROOT_TABLE: PropDoc[] = [
  {
    name: "Chart.Svg / Chart.Canvas",
    type: "component",
    description:
      "The painter every combo shares. There is no combo component to reach for: the root is handed a list of cartesian children and works out the scales, the positions and the chip list from them, so a combo is a normal chart whose children happen to be of more than one kind.",
  },
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the plot is carved out of, title, legend and caption bands included. Every series is laid out inside what is left, so a shorter box compresses the bars and the line together rather than one of them.",
  },
  {
    name: "axes",
    type: "boolean",
    default: "true",
    description:
      "Switches both value axes off at once. The right-hand margin is only reserved while the axes are on, so a chart with a series on the second scale and the axes off scales that series to a scale nobody drew and keeps no room for.",
  },
  {
    name: "ariaLabel",
    type: "string",
    default: "unset",
    description:
      "The name the whole chart is announced under. It is the second choice, not the first: a title written on the chart wins over it, and with neither the tree falls back to one fixed word for a chart of any kind.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "The opacity a series drops to while another is under the pointer, with 1 meaning off. What counts as another is per series: a series with an answer at the hovered position is in the card, and a series in the card is never dimmed — which in a combo means the row of answers you are reading is also the list of things that stay lit.",
  },
  {
    name: "animation",
    type: "false | { duration; easing; type }",
    default: "unset",
    description:
      "The entrance. false stops it entirely. The clock that drives it is keyed on each series' name, row count, first row and last row plus which series are hidden, so a value in the middle of a list can change without a replay while a hidden chip being clicked restarts it.",
  },
  {
    name: "loading / loaderType",
    type: "boolean / skeleton | spinner | progress",
    default: "false / skeleton",
    description:
      "Puts a loader on the chart, and which one decides what is left of the plot: the skeleton stands where the marks, the title and the legend were, so anything measuring the bars has to say it saw nothing rather than report a chart with no bars, while the spinner and the progress bar are laid over a chart that is still painted underneath. The box around the whole thing is marked busy for any of the three.",
  },
];

export const COMBO_BAR_TABLE: PropDoc[] = [
  {
    name: "Chart.Bar",
    type: "component",
    description:
      "One column per row, struck inside the band its category owns. It has no second-axis prop at all: a bar is drawn against the left scale and nothing moves it, so a combo whose right-hand series is a bar is a combo with one scale.",
  },
  {
    name: "data / categoryXField / valueYField",
    type: "unknown[] / column name or fn / column name or fn",
    default: "— / category / value",
    description:
      "The rows and the two columns they are read through. Every value is read from the row it belongs to rather than by position, so a list that runs longer than its neighbours adds positions the other series simply have no answer for.",
  },
  {
    name: "mode",
    type: "group | stack | percent",
    default: "group",
    description:
      "How the columns of a band are shared. Grouped columns split the band between the series that are showing — the line and the markers take no slot, so the columns stay centred under the vertex they share a position with.",
  },
  {
    name: "stackId",
    type: "string",
    default: "default",
    description:
      "Which columns pile on each other. Bars written with the same one share a column; give each its own and every one of them is its own group, so they are drawn full width on top of each other and only the last is visible.",
  },
  {
    name: "cornerRadius",
    type: "number",
    default: "unset",
    description:
      "The rounded cap on a column, clamped to half of whatever the column ended up being — so a lever that asks for more roundness than the column is wide gets the column's own half, not the number typed in.",
  },
  {
    name: "segmentGap",
    type: "number",
    default: "unset",
    description:
      "The slit between two stacked segments, in pixels. It only bites in the stacked modes; a grouped chart has no segments to separate.",
  },
  {
    name: "color",
    type: "string | gradient",
    default: "palette by position",
    description:
      "The column's colour and, with it, its chip's swatch. A name the kit does not know is not an error: the palette entry for that series' position is used instead, so a mistyped colour paints a colour nobody chose.",
  },
];

export const COMBO_LINE_TABLE: PropDoc[] = [
  {
    name: "Chart.Line",
    type: "component",
    description:
      "One vertex per row at the centre of the band its category owns, joined in the order the rows are written rather than in the order the axis sorted them.",
  },
  {
    name: "yFieldAxis",
    type: "left | right",
    default: "left",
    description:
      "Which scale this line is measured against. right is what makes the second scale exist at all: a written axis element alone reserves the room for a scale and draws nothing in it, and a line moved across with no element written still gets its own scale, drawn against nothing.",
  },
  {
    name: "connectNulls",
    type: "gap | connect | zero",
    default: "gap",
    description:
      "What a row with no value does to the stroke. gap breaks it, which also takes the line out of the card at that position — the position stays on the axis, and the series has nothing to say there.",
  },
  {
    name: "showMarkers / markerShape / markerSize",
    type: "boolean / shape / number",
    default: "unset / circle / 3.5",
    description:
      "The dots at the vertices. They are struck as paths, not circles, and the dot the root parks on the hovered point is a separate element that sits at the hovered position rather than at the vertex it belongs to.",
  },
  {
    name: "lineStyle / lineDash",
    type: "solid | dashed | dotted / number[]",
    default: "solid / null",
    description:
      "The dash, which the chip's swatch carries too: a dashed line is drawn dashed in the legend as well, and a pattern written by hand wins over the named style.",
  },
  {
    name: "fillOpacity / fillStyle / fillColor",
    type: "number / flat | gradient / string",
    default: "0 / flat / series colour",
    description:
      "The area under the stroke. Anything above zero also changes the chip: the swatch becomes the half-covered band an area series is given, so a soft fill is announced in the legend before it is noticed on the plot.",
  },
  {
    name: "maxDataPoints",
    type: "number",
    default: "unset",
    description:
      "A cap on the plotted points, thinned by stride. It thins what is drawn, not the rows, so the card can still answer for a position whose vertex was thinned away.",
  },
];

export const COMBO_SCATTER_TABLE: PropDoc[] = [
  {
    name: "Chart.Scatter",
    type: "component",
    description:
      "One marker per row. On a categorical axis it is placed at the centre of the band its own x names, which is the same centre the line above it uses; on a numeric one it is plotted as a number.",
  },
  {
    name: "xField / yField",
    type: "column name or fn / column name or fn",
    default: "x / y",
    description:
      "The two columns it reads, and the more dangerous pair in a combo. The x column decides what kind of axis the whole chart gets: the kit builds a band scale only when every x value every cartesian series produced is a string. Ask it to number a cloud of markers while the columns are still named by month and the shared scale is built out of both kinds at once — a range of neither kind — and nothing in the chart arrives: the columns' group is never written at all, the markers' group is written and strikes no path, and the strip under the plot keeps its line and loses every label.",
  },
  {
    name: "minSize / maxSize / sizeField",
    type: "number / number / column name or fn",
    default: "6 / 30 / unset",
    description:
      "The marker radius, and the column that sizes it. The radius is proportional to the square root of the value, mapped between the two bounds — and a series whose size column never varies is rendered at the small bound, not somewhere in the middle.",
  },
  {
    name: "yFieldAxis",
    type: "left | right",
    default: "left",
    description:
      "The scale the markers are measured against. A chart whose only series is moved to the right leaves the left scale with nothing in it, which the kit resolves to zero to one rather than refusing to draw.",
  },
  {
    name: "markerShape / opacity / fillOpacity / borderWidth",
    type: "shape / number / number / number",
    default: "circle / 1 / 1 / 0",
    description:
      "How a marker is struck. A cross is drawn in outline rather than filled, so its colour arrives as a stroke where every other shape carries it as a fill.",
  },
];

export const COMBO_FEATURES_TABLE: PropDoc[] = [
  {
    name: "Chart.XAxis",
    type: "component",
    description:
      "The strip under the plot. Its line, its ticks and its labels are drawn by this element and by nothing else: a combo that writes no axis element still pays for the margin it would have stood in and shows no label in it. On a category axis it prints one label per category, so the tick count is ignored here — that count only reaches a numeric axis.",
  },
  {
    name: "Chart.YAxis",
    type: "component",
    description:
      "The value axis, drawn by this element alone: with no left element written the chart keeps its left margin and strikes no ticks in it. Only the left one ever draws gridlines — asked for on the right and it still draws none. Its tick count reaches the scale itself, so the numbers are struck on a rounded domain; the right scale is not rounded, which is why its top tick usually sits below the top of the plot.",
  },
  {
    name: "axis / label / tickCount / format / domain / log",
    type: "left | right / string / number / fn / [min, max] / boolean",
    default: "left / unset / 5 / SI / unset / false",
    description:
      "What one axis element carries. A second left element does not give you two left axes: the last one written is the one whose count, domain and log setting reach the scale, while both are drawn with their own labels and formatter.",
  },
  {
    name: "Chart.Legend",
    type: "component",
    description:
      "One button per series, addressed by the id the kit gave it rather than by its name. Two series with no name of their own still get two chips, because the fallback name is the id.",
  },
  {
    name: "orientation / position / renderEntry",
    type: "horizontal | vertical / top | bottom / fn",
    default: "horizontal / top / unset",
    description:
      "Where the row of chips sits and what each one holds. Vertical is a column aligned to the far edge, not a row on the side of the plot.",
  },
  {
    name: "Chart.Tooltip",
    type: "component",
    description:
      "The card. In a combo it collects one row per series that has an answer at the hovered position, in the order the series are written, and its heading is that position. It is not what makes the chart respond to the pointer — the hover element is — so removing it leaves the crosshair and the dots in place.",
  },
  {
    name: "mode / itemFormat / headerFormat / rows",
    type: "shared | follow | crosshair / fn / fn / fn",
    default: "shared / SI / the position itself / unset",
    description:
      "The card's own settings. Two of the three values of mode are the same setting: shared and crosshair both keep every row, and the dashed vertical through the plot is struck for any hover in either of them, so it is not this element's doing. The third is a different matter: follow picks its one row by reducing over the rows the pointer is holding before it has established that the pointer is holding anything, so while the pointer is elsewhere it throws and takes the whole chart down with it. This stage therefore never mounts that mode and says so; the Code view still prints what the lever asks for.",
  },
  {
    name: "Chart.Hover",
    type: "component",
    description:
      "The element that lets the pointer in: it renders nothing itself, and without it the root ignores pointer moves, so the card, the crosshair and the dots are all silent — which is the one lever on this page that changes nothing about what is painted until the mouse arrives.",
  },
  {
    name: "Chart.Title / Chart.Caption",
    type: "component",
    description:
      "Written above and below the plot as HTML rather than as marks inside the image. The title is also what the chart is announced as, ahead of any label written on the root.",
  },
];

// ── The excerpts the page quotes ─────────────────────────────────────────────

export interface Excerpt {
  from: string;
  filename: string;
  code: string;
}

const lines = (...entries: string[]): string =>
  entries.map((entry) => `  ${entry}`).join("\n");

export const COMBO_AXIS_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — the shared positions, built from every cartesian series and only as a band scale when every x is a string",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "    if (xDomainValues.every((v) => typeof v === \"string\")) {",
      "      return createBandScale({",
      "        categories: orderedCategories(xDomainValues),",
      "        range,",
      "      });",
      "    }",
    ),
  },
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — the order the positions come out in, which is the order the series were written",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "function orderedCategories(values: (number | Date | string)[]): string[] {",
      "  const seen = new Set<string>();",
      "  const out: string[] = [];",
      "  for (const v of values) {",
      "    const s = String(v);",
      "    if (!seen.has(s)) {",
      "      seen.add(s);",
      "      out.push(s);",
      "    }",
      "  }",
      "  return out;",
      "}",
    ),
  },
];

export const COMBO_CARD_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — one answer per series at the hovered position, in the order the series were written",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "        const items = cartVisible.flatMap((s) => {",
      "          const d = s.descriptor;",
      "          for (let i = 0; i < d.data.length; i++) {",
      "            if (String(d.xAccessor(d.data[i], i)) !== bestCat) continue;",
    ),
  },
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — where the card and its crosshair are anchored",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "        if (items.length === 0) return null;",
      "        return {",
      "          x: band.center(bestCat),",
      "          items,",
      "          rawX: bestCat,",
      "          y: items[0].y,",
    ),
  },
  {
    from:
      "react/src/components/chart/react/features/Tooltip.tsx — the only mode the card answers",
    filename: "react/src/components/chart/react/features/Tooltip.tsx",
    code: lines(
      "  const items: HoverItem[] =",
      "    tooltipMode === \"follow\"",
    ),
  },
];

export const COMBO_A11Y_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/react/features/Legend.tsx — the chip, which is a button that knows which series it stands for",
    filename: "react/src/components/chart/react/features/Legend.tsx",
    code: lines(
      "      <button",
      "        key={e.id}",
      "        type=\"button\"",
      "        aria-pressed={!e.hidden}",
      "        onClick={() => toggleSeries(e.id)}",
    ),
  },
  {
    from:
      "react/src/components/chart/react/series-common.ts — why a combo dims nothing you are looking at",
    filename: "react/src/components/chart/react/series-common.ts",
    code: lines(
      "  if (!hover || hoverDim >= 1) return 1;",
      "  if (hover.items.some((i) => i.seriesId === seriesId)) return 1;",
      "  return hoverDim;",
    ),
  },
];
