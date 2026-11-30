/**
 * Synced charts — the fixture the playground, the stage and both tests share.
 *
 * The page is about two charts agreeing with each other, so the fixture is
 * mostly *measurement*: everything a claim rests on is either read back out of
 * the document the kit painted, or restated here from the kit's own arithmetic
 * and checked against the document. Nothing in here invents a number the kit
 * did not write.
 *
 * The three things worth naming up front, because the tests keep coming back to
 * them and they are all read off `react/src/components/chart/react/`:
 *
 *   1. `Chart.Group` holds a `Map` of members and hands a broadcast to every
 *      member **except the one that sent it**, so the chart under the pointer is
 *      never the chart being told what to show.
 *   2. A member applies an inbound category with its own band scale and a
 *      hand-written y — the vertical middle of its own plot — so the card it
 *      paints is aimed at no reading at all.
 *   3. Membership is `sync && group`, and listening additionally needs an x
 *      scale. A radar, a heatmap or a pie has no x scale, so those members can
 *      talk and cannot listen. And a member whose hit test yields nothing —
 *      outside a pie ring, outside a heatmap grid, or a gauge, which sends
 *      `rawX: undefined` outright — sends `null`, which every sibling reads as
 *      "clear", so pointing at dead air switches the neighbours off.
 */
import type { KeyboardBinding, PropDoc } from "../../shared/A11ySections";

// ── What the tests look for in the document ──────────────────────────────────

export const STAGE_ATTR = "data-synced-stage";
export const CELL_A_ATTR = "data-synced-cell-a";
export const CELL_B_ATTR = "data-synced-cell-b";
export const CELL_C_ATTR = "data-synced-cell-c";
export const GROUP_REPORT_ATTR = "data-synced-group-report";
export const A_REPORT_ATTR = "data-synced-a-report";
export const B_REPORT_ATTR = "data-synced-b-report";
export const C_REPORT_ATTR = "data-synced-c-report";
export const PAIR_REPORT_ATTR = "data-synced-pair-report";
export const SCOPE_REPORT_ATTR = "data-synced-scope-report";
export const PANEL_HINT_ATTR = "data-synced-panel-hint";

export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
/** The pointer layer the kit mounts only when `<Chart.Hover />` is a child. */
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
export const CANVAS_SELECTOR = "canvas[role='img']";
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
/** The root's own crosshair: the only hover mark that ignores `hoverEnabled`. */
export const CROSSHAIR_SELECTOR = "line[stroke-dasharray='3 3']";
export const X_AXIS_SELECTOR = "g[data-chart-feature='xaxis']";
export const Y_AXIS_SELECTOR = "g[data-chart-feature='yaxis-left']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";

export const SYNCED_FILENAME = "SyncedCharts.tsx";
/**
 * Each member is announced as its own image, so each gets a name of its own —
 * which is also the page's point: three charts in one group are three images,
 * and no announcement is shared between them.
 */
export const ariaLabelFor = (name: string): string => `${name} over the shared categories`;

/**
 * What the caller writes to name a member. The prop is `ariaLabel`, camel case:
 * the root destructures that one and drops the hyphenated `aria-label` React
 * would otherwise have put on its container, so the name a reader hears comes
 * from `ariaLabel` — or, if the chart has a title, from the title, which the
 * root prefers; with neither, from the kit's own word below.
 */
export const ARIA_PROP = "ariaLabel";

/** The English the kit says for itself, with no key and no prop to change it. */
export const KIT_EMPTY_WORDS = "No data";
/**
 * The accessible name the root falls back to when the chart has neither a title
 * nor a label of its own — and the title wins over the label, which is the
 * precedence worth knowing: `summary.title ?? ariaLabel ?? "Chart"`.
 */
export const KIT_ARIA_FALLBACK = "Chart";

// ── Kit facts, each one a line of source rather than a memory ────────────────

/** `ChartRoot.tsx` — the animation object's own default duration. */
export const KIT_DURATION = 1000;
/** No `animation` object at all and the clock runs linearly. */
export const KIT_UNSET_EASING = "linear";
/** An `animation` object with no `easing` named lands on this. */
export const KIT_OBJECT_EASING = "easeOutQuart";
/** The default `Chart.Tooltip` mode. */
export const KIT_CARD_MODE = "shared";
/** The crosshair's own stroke, which the root paints whatever the caller asked for. */
export const CROSSHAIR_STROKE = "#9ca3af";
/** The palette the kit hands series with no colour of their own. */
export const PALETTE_FIRST = "#8b5cf6";
export const PALETTE_SECOND = "#60a5fa";
export const PALETTE_THIRD = "#34d399";

export const A_NAME_DEFAULT = "High temperature";
export const B_NAME_DEFAULT = "Rainfall";
export const C_NAME = "Night wind";
export const A_HEIGHT = 250;
export const B_HEIGHT = 250;
export const C_HEIGHT = 250;

// ── The rows ─────────────────────────────────────────────────────────────────

/**
 * One row type for the two cartesian charts and the third chart. `label` is a
 * name for the `months` and `quarters` settings and a plain number for the
 * `numbers` setting, which is what decides whether the root builds a band scale
 * or a continuous one — and therefore whether a broadcast can be answered.
 */
export interface SyncedRow {
  label: string | number;
  temp: number;
  rain: number;
  wind: number;
}

export const MONTH_LABELS = [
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
] as const;

export const QUARTER_LABELS = ["Q1", "Q2", "Q3", "Q4"] as const;

/** The figures behind the twelve monthly rows, in month order. */
const TEMPS = [8, 10, 14, 19, 24, 28, 31, 30, 26, 20, 13, 9];
const RAINS = [78, 64, 58, 52, 46, 38, 24, 28, 44, 62, 74, 82];
const WINDS = [22, 20, 18, 15, 12, 10, 9, 11, 14, 18, 21, 24];

/** Four quarters, each the mean of its three months — the same rows, coarser. */
const quarterValues = (values: number[]): number[] =>
  [0, 1, 2, 3].map(
    (quarter) =>
      Math.round(
        (values[quarter * 3] + values[quarter * 3 + 1] + values[quarter * 3 + 2]) / 3,
      ),
  );

export const QUARTER_TEMPS = quarterValues(TEMPS);
export const QUARTER_RAINS = quarterValues(RAINS);
export const QUARTER_WINDS = quarterValues(WINDS);

/** The twelve monthly rows the charts are painted with, in order. */
export const MONTHLY_ROWS: SyncedRow[] = MONTH_LABELS.map((label, index) => ({
  label,
  temp: TEMPS[index],
  rain: RAINS[index],
  wind: WINDS[index],
}));

/** The same twelve rows counted `1…12` instead of named. */
export const NUMBERED_ROWS: SyncedRow[] = MONTH_LABELS.map((_label, index) => ({
  label: index + 1,
  temp: TEMPS[index],
  rain: RAINS[index],
  wind: WINDS[index],
}));

export const QUARTER_ROWS: SyncedRow[] = QUARTER_LABELS.map((label, index) => ({
  label,
  temp: QUARTER_TEMPS[index],
  rain: QUARTER_RAINS[index],
  wind: QUARTER_WINDS[index],
}));

/** Rows counted from `1` while the first chart is still naming its months. */
export const MISMATCH_ROWS: SyncedRow[] = NUMBERED_ROWS.map((row) => ({ ...row }));

/** The second chart, three months short of the first. */
export const GAPS_ROWS: SyncedRow[] = MONTHLY_ROWS.filter(
  (row) => row.label !== "Mar" && row.label !== "Apr" && row.label !== "May",
);

/** The second chart, cut after June. */
export const SHORT_ROWS: SyncedRow[] = MONTHLY_ROWS.slice(0, 6);

/** The heatmap's cells: months down, hours across, one value per cell. */
export interface SolarCell {
  month: string;
  hour: string;
  value: number;
}

export const SOLAR_HOURS = ["08", "10", "12", "14", "16", "18"] as const;

const SOLAR_PEAK = [96, 132, 214, 286, 332, 310, 348, 336, 268, 190, 122, 74];

/** Deterministic — a fixture that wobbled would paint pixels the code view cannot name. */
export const SOLAR_CELLS: SolarCell[] = MONTH_LABELS.flatMap((month, monthIndex) =>
  SOLAR_HOURS.map((hour, hourIndex) => ({
    month,
    hour,
    value: Math.max(
      0,
      Math.round(
        SOLAR_PEAK[monthIndex] *
          [0.35, 0.62, 1, 0.94, 0.66, 0.28][hourIndex] -
          hourIndex * 4,
      ),
    ),
  })),
);

// ── Readers: state → the value the preview and the snippet share ─────────────

export type CoverageKind = "same" | "gaps" | "short" | "empty";
export type SeriesKind = "line" | "bar" | "radar" | "heatmap" | "pie";

/** The rows the first chart is painted with. */
export const rowsOf = (categories: string): SyncedRow[] =>
  categories === "quarters"
    ? QUARTER_ROWS
    : categories === "numbers"
      ? NUMBERED_ROWS
      : MONTHLY_ROWS;

/** The rows the second chart is painted with, once coverage and mismatch apply. */
export const secondRowsOf = (categories: string, coverage: string, mismatch: boolean): SyncedRow[] => {
  if (coverage === "empty") return [];
  const base = mismatch && categories === "months" ? MISMATCH_ROWS : rowsOf(categories);
  if (coverage === "gaps") return base.filter((row) => GAPS_ROWS.some((kept) => kept.label === row.label));
  if (coverage === "short") return SHORT_ROWS.filter((row) => base.some((kept) => kept.label === row.label));
  return base;
};

/** The labels a chart was actually given, in order. */
export const labelsOf = (rows: readonly SyncedRow[]): (string | number)[] =>
  rows.map((row) => row.label);

/** The category a chart is being told to show, as its own scale would name it. */
export const categoryText = (value: string | number): string => String(value);

/** A value from the monthly rows, by column and position. */
export const valueAt = (column: "temp" | "rain" | "wind", label: string | number): number | null => {
  const row = MONTHLY_ROWS.find((candidate) => candidate.label === label);
  return row ? row[column] : null;
};

/** The heatmap's cell for one month and hour, as the kit reads it. */
export const cellValue = (month: string, hour: string): number | null => {
  const cell = SOLAR_CELLS.find((candidate) => candidate.month === month && candidate.hour === hour);
  return cell ? cell.value : null;
};

// ── The document, read back ──────────────────────────────────────────────────

const text = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").replace(/\s+/g, " ").trim();

/** The chart box the kit wraps a root in — the element the reports are scoped to. */
export const cellOf = (root: HTMLElement, attribute: string): HTMLElement => {
  const node = root.querySelector<HTMLElement>(`[${attribute}]`);
  if (!node) throw new Error(`no cell under ${attribute}`);
  return node;
};

export const plotOf = (cell: HTMLElement): Element | null => cell.querySelector(PLOT_SELECTOR);

export const pointerLayerOf = (cell: HTMLElement): Element | null =>
  cell.querySelector(HOVER_RECT_SELECTOR) ?? cell.querySelector(CANVAS_SELECTOR);

/** The card the kit paints for a hovered category, if one is up. */
export const cardOf = (cell: HTMLElement): HTMLElement | null =>
  cell.querySelector<HTMLElement>(CARD_SELECTOR);

export const cardsUpOf = (cell: HTMLElement): number => cell.querySelectorAll(CARD_SELECTOR).length;

/** Every number the kit wrote into the card's inline style, as it wrote it. */
export const cardStyleOf = (card: HTMLElement): Record<string, string> => {
  const style = card.getAttribute("style") ?? "";
  const out: Record<string, string> = {};
  for (const part of style.split(";")) {
    const [key, ...rest] = part.split(":");
    if (key && rest.length > 0) out[key.trim()] = rest.join(":").trim();
  }
  return out;
};

/** The card's header line — the category, as the kit spelled it. */
export const cardHeaderOf = (card: HTMLElement): string => text(card.firstElementChild);

/**
 * The series names the card lists, in the order the kit listed them. The kit
 * writes the name in its subtle colour and the figure in bold, so the spans are
 * told apart by the style it wrote, not by position.
 */
export const cardRowsOf = (card: HTMLElement): string[] =>
  Array.from(card.querySelectorAll("span"))
    .filter((node) => (node.getAttribute("style") ?? "").includes("flex: 1 1 auto"))
    .map((node) => text(node))
    .filter((value) => value.length > 0);

/** The figures the card lists, in the same order. */
export const cardValuesOf = (card: HTMLElement): string[] =>
  Array.from(card.querySelectorAll("span"))
    .filter((node) => (node.getAttribute("style") ?? "").includes("tabular-nums"))
    .map((node) => text(node))
    .filter((value) => value.length > 0);

export const crosshairOf = (cell: HTMLElement): Element | null => cell.querySelector(CROSSHAIR_SELECTOR);

/** The crosshair's own geometry, read off the attributes the kit wrote. */
export const crosshairShapeOf = (cell: HTMLElement): { x: number; y1: number; y2: number } | null => {
  const line = crosshairOf(cell);
  if (!line) return null;
  return {
    x: Number(line.getAttribute("x1")),
    y1: Number(line.getAttribute("y1")),
    y2: Number(line.getAttribute("y2")),
  };
};

export const crosshairStrokeOf = (cell: HTMLElement): string | null =>
  crosshairOf(cell)?.getAttribute("stroke") ?? null;

/** One x-axis tick: what it is called, and where the kit put it. */
export interface AxisTick {
  label: string;
  x: number;
}

export const axisTicksOf = (cell: HTMLElement): AxisTick[] => {
  const axis = cell.querySelector(X_AXIS_SELECTOR);
  if (!axis) return [];
  return Array.from(axis.querySelectorAll("text"))
    .map((node) => ({ label: text(node), x: Number(node.getAttribute("x")) }))
    .filter((tick) => tick.label.length > 0 && Number.isFinite(tick.x));
};

/** The figures this member's own y axis is printing, top tick downwards. */
export const yTicksOf = (cell: HTMLElement): string[] => {
  const axis = cell.querySelector(Y_AXIS_SELECTOR);
  if (!axis) return [];
  return Array.from(axis.querySelectorAll("text"))
    .map((node) => text(node))
    .filter((label) => label.length > 0);
};

/** Where the kit put a named category on this chart's own x axis. */
export const tickXOf = (cell: HTMLElement, label: string): number | null => {
  const found = axisTicksOf(cell).find((tick) => tick.label === label);
  return found ? found.x : null;
};

export const legendChipsOf = (cell: HTMLElement): string[] =>
  Array.from(cell.querySelectorAll(LEGEND_BUTTON_SELECTOR)).map((node) => text(node));

/** The kit's own untranslated empty cover, if this chart is showing it. */
export const emptyCoverOf = (cell: HTMLElement): boolean => {
  const covers = Array.from(cell.querySelectorAll("div")).filter(
    (node) => text(node) === KIT_EMPTY_WORDS,
  );
  return covers.length > 0;
};

/**
 * How far each entrance has got, in pixels of plot width. The kit clips a
 * revealing line series with a rect inside a `clipPath`, and camel-case SVG
 * element names do not survive a CSS type selector in jsdom — so the search
 * goes through the lowercase `defs` that holds it.
 */
export const clipWidthsOf = (cell: HTMLElement): number[] =>
  Array.from(cell.querySelectorAll("defs rect"))
    .map((node) => Number(node.getAttribute("width") ?? NaN))
    .filter((value) => Number.isFinite(value));

export const seriesGroupsOf = (cell: HTMLElement): number =>
  cell.querySelectorAll(SERIES_GROUP_SELECTOR).length;

/** Every `d` the kit wrote in this chart, which is how the line marks are counted. */
export const pathCountOf = (cell: HTMLElement): number => cell.querySelectorAll("path").length;

/**
 * Marks of either kind. A line is a `path` and a set of columns is a `rect`, so
 * counting only one of them would report that the chart with bars in it had
 * drawn nothing.
 */
export const markCountOf = (cell: HTMLElement): number =>
  cell.querySelectorAll("path").length + cell.querySelectorAll("rect").length;

// ── The tables the page prints ───────────────────────────────────────────────

export const SYNCED_ROOT_TABLE: PropDoc[] = [
  {
    name: "sync",
    type: "boolean",
    default: "off",
    description:
      "Ask this chart to take part in the group it is inside. Both halves are needed — the prop and a Chart.Group above it — and neither one on its own puts anything on the page.",
  },
  {
    name: "height",
    type: "number",
    description:
      "This chart's own height. Two members may be different heights; nothing in the join compares them, because the message that travels is a category rather than a position.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "What this member is announced as, if it has no title of its own — the root prefers the chart's own title and falls back to the single English word “Chart” when neither is given. It is spelled in camel case: the hyphenated form is not read, because the root pulls this name out of its props. Each member is its own image with its own name, so a group of three is announced three times over.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Covers this member with a loader. It stays registered to the group while covered, so a chart nobody can see still answers the pointer's question and still paints a card over its own cover.",
  },
];

export const SYNCED_GROUP_TABLE: PropDoc[] = [
  {
    name: "children",
    type: "ReactNode",
    description:
      "The members, rendered inside one plain div of the kit's own. There is no className prop, so the grid the members sit in is markup the caller writes below the group rather than an attribute on it.",
  },
];

export const SYNCED_SERIES_TABLE: PropDoc[] = [
  {
    name: "categoryXField",
    type: "string | (row) => string | number",
    description:
      "Where the category comes from. It is the only thing a broadcast carries, so two members agree by spelling the same category the same way, not by agreeing on a scale.",
  },
  {
    name: "valueYField",
    type: "string | (row) => number",
    description:
      "The reading this series draws. It decides nothing about the join: an inbound card is put at the middle of the plot rather than at the value it lists.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The words on the chip and on the card's row. Every member writes its own, and no member ever borrows one from a sibling.",
  },
];

export const SYNCED_FEATURE_TABLE: PropDoc[] = [
  {
    name: "Chart.Hover",
    type: "element",
    description:
      "The flag that puts a pointer layer over the plot. Without it a member cannot ask the question, but it is still registered and still answers one — the crosshair and the card ignore the flag entirely.",
  },
  {
    name: "Chart.Tooltip",
    type: "element",
    default: "mode shared",
    description:
      "The card. It reads the root's hover state and nothing else, so it cannot tell a category it was told from one it was pointed at.",
  },
  {
    name: "Chart.Legend",
    type: "element",
    default: "position top",
    description:
      "One chip list per member, each hiding and showing that member's own series. Nothing in the group shares them, so a series hidden on one chart stays drawn on the next.",
  },
  {
    name: "Chart.YAxis",
    type: "element",
    description:
      "This member's own scale, pinned by one pair of numbers that the kit works out for itself when nobody hands them over. Two members are never asked to share one, which is the whole point of keying the join on a category.",
  },
];

// ── The excerpts ─────────────────────────────────────────────────────────────

export interface Excerpt {
  from: string;
  filename: string;
  code: string;
}

const lines = (...entries: string[]): string =>
  entries.map((entry) => `  ${entry}`).join("\n");

export const SYNCED_GROUP_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/react/ChartGroup.tsx — who a broadcast reaches, which is everybody but the chart that sent it",
    filename: "react/src/components/chart/react/ChartGroup.tsx",
    code: lines(
      "      for (const [id, apply] of membersRef.current) {",
      "        if (id !== sourceId) apply(rawX);",
      "      }",
    ),
  },
  {
    from:
      "react/src/components/chart/react/ChartGroup.tsx — the group's whole body, which is a provider around one plain div",
    filename: "react/src/components/chart/react/ChartGroup.tsx",
    code: lines(
      "    <ChartGroupContext.Provider",
      "      value={{ register, unregister, broadcast }}",
      "    >",
      "      <div>{children}</div>",
      "    </ChartGroupContext.Provider>",
    ),
  },
];

export const SYNCED_RECEIVE_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — what a member does with a category it was told: its own scale for the x, and the middle of its own plot for the y",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "      if (\"bandWidth\" in xs) {",
      "        const cat = String(rawX);",
      "        if (xs.domain.includes(cat)) px = xs.center(cat);",
      "      } else {",
      "        const num = typeof rawX === \"number\" ? rawX : Number(rawX);",
      "        if (Number.isFinite(num)) px = (xs as ContinuousScale).map(num as never);",
      "      }",
      "      if (px == null) return;",
    ),
  },
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — the two halves of membership, and the one line that decides whether a chart is in the group at all",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "  const syncing = Boolean(sync && group);",
      "…",
      "    group.register(syncId, applySync);",
    ),
  },
];

export const SYNCED_POINTER_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — what leaves a chart, which is the raw category, except when it is a date and then it is milliseconds",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "      broadcastSync(",
      "        h?.rawX instanceof Date",
      "          ? h.rawX.getTime()",
      "          : typeof h?.rawX === \"string\" || typeof h?.rawX === \"number\"",
      "            ? h.rawX",
      "            : null,",
      "      );",
    ),
  },
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — the crosshair, which is the root's own and is not behind the hover flag",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "            {hover && !radarLayout && !polarLayout && xScale && yScale && (",
      "              <line",
      "                x1={hover.x}",
      "                x2={hover.x}",
      "                y1={area.y}",
      "                y2={area.y + area.height}",
    ),
  },
];

// ── Keyboard ─────────────────────────────────────────────────────────────────

/**
 * The only focusable thing in this tree is the kit's own legend chip, and it has
 * no key handler — `Tab` reaches it and `Enter`/`Space` are what a `button` does
 * with them. The join itself has no keyboard path: no key moves the shared
 * cursor, and the preview test asserts that no `onKeyDown` exists anywhere in the
 * chart directory.
 */
export const SYNCED_KEYBOARD: KeyboardBinding[] = [
  { keys: ["Tab"], action: "Reaches the legend chips of each member in turn." },
  {
    keys: ["Enter"],
    action: "Hides or shows that member's own series — the button's own behaviour.",
  },
  {
    keys: ["Space"],
    action: "The same, and it scrolls the page unless the chip takes the key.",
  },
];

// ── What the reader is told, and where the tests read it back ────────────────

export const HINT_LEAD =
  "The two charts below are separate roots with separate scales, separate chips and separate clocks. The only thing that travels between them is the name of a category.";

export const HINT_JOIN =
  "A member is in the group when the prop and the wrapper are both there. Take either one away and the chart keeps its own perfectly good hover and stops being anyone's neighbour.";

export const HINT_TALK_AND_LISTEN =
  "Talking needs a pointer layer and a hit to send: a radar sends the axis it stands on, a heatmap the hour of the cell under the pointer, a pie the category of the wedge it landed in. Listening needs an x scale, which none of those three have, so they answer nothing.";

export const HINT_MID_HEIGHT =
  "The card a member is told to show is anchored at the middle of that member's own plot, because the message carries no height: the reading it lists is real, and the place it is put is not.";

export const HINT_DOMAIN =
  "Each member works its y span out of its own rows, and the two floor-and-ceiling levers open on the pair the kit lands on for these rows — so nothing is pinned until a reader moves one, and a card a sibling puts on this chart is drawn against whatever span this chart chose for itself.";

export const HINT_STALE =
  "A category this member has never heard of is not a clear. The member keeps whatever card it was already showing, so two charts can be naming two different months at once and nothing in the kit notices.";

export const HINT_CLEAR =
  "Leaving the plot is the commonest way to send no category, and it is the chart under the pointer that sends it: every other card goes down with it. Any hit that yields nothing sends the same message, so pointing at the empty middle of a pie switches the neighbours off as surely as walking away.";

export const HINT_CLOCKS =
  "Each member runs its own entrance from its own rows, so the two reveal on their own schedule and a broadcast that arrives mid-reveal finds the marks it belongs to still arriving.";

export const HINT_LEGENDS =
  "The chips belong to the member they are written under. Hiding a series on one chart leaves the same series drawn on the next, and the card on that next chart still lists it.";

export const SYNCED_TRANSLATED_BY_CALLER =
  "Every word a synced pair can show is one the caller wrote: the categories, the series names, the titles, the axis labels, and whatever formatter the caller handed the axis or the card.";

/**
 * The English the kit's own date formatters are built out of, taken from the
 * two tables in `engine/scales.ts` that `formatFullDate` and `formatTimeTick`
 * read. The weekday table spells the day out in full; the month table is
 * abbreviated, which is what a card header built without the caller's
 * `headerFormat` therefore shows. Neither table is a dictionary — there is no
 * locale lookup anywhere in the chart tree.
 */
export const KIT_ENGLISH_MONTH = "Mar";
export const KIT_ENGLISH_WEEKDAY = "Wednesday";

/**
 * The domain the kit works out for itself when nobody hands it one, for the
 * rows this stage paints. Measured, not guessed: with no `domain` the first
 * chart prints the ticks 10, 15, 20, 25, 30 and the second prints 0, 20, 40,
 * 60, 80, and pinning either chart to these two numbers prints those same
 * labels again — so while both levers sit here nothing is passed at all and
 * the chart is drawn on the kit's own scale. Move either one and the pin shows
 * up in the tick labels, which is what the snippet then has to account for.
 */
export const AUTO_DOMAIN_A: [number, number] = [10, 30];
export const AUTO_DOMAIN_B: [number, number] = [0, 80];
