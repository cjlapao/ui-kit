/**
 * Everything the Polar playground, its stage and its tests agree on: the twelve sectors the
 * three rings are drawn from, the words the stage writes back after reading the DOM, the
 * prop tables and the source excerpts the page prints.
 *
 * Two rules hold the file honest. Nothing here cites a line number — a reader follows a
 * claim by opening the file, not by following a coordinate. And every number a test asserts
 * is a number the kit itself produced in the browser, from rows written down here rather
 * than generated.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Stage wiring ─────────────────────────────────────────────────────────────

export const STAGE_ATTR = "data-polar-stage";

/** The read-back lines under the chart, one per aspect the tests pin. */
export const PLOT_REPORT_ATTR = "data-polar-plot-report";
export const GRID_REPORT_ATTR = "data-polar-grid-report";
export const SEGMENTS_REPORT_ATTR = "data-polar-segments-report";
export const LABELS_REPORT_ATTR = "data-polar-labels-report";
export const CENTER_REPORT_ATTR = "data-polar-center-report";
export const LEGEND_REPORT_ATTR = "data-polar-legend-report";
export const POINTER_REPORT_ATTR = "data-polar-pointer-report";
export const PANEL_HINT_ATTR = "data-polar-panel-hint";

/** The plot element, whichever renderer is painting. */
export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
/** The layer the root paints the rings, the spokes and both sets of labels into. */
export const GRID_LAYER_SELECTOR = "[data-chart-layer='polar-grid']";
/** One series' wedges. */
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
/** What `loading` puts in the chart's place. */
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
/** The legend chip, which reports whether its ring is showing. */
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
/** The card the pointer raises over a wedge. */
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
/** The invisible rect the svg painter puts over the plot to catch the pointer. */
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
/** The centre readout, which is an HTML overlay rather than part of the image. */
export const CENTER_SELECTOR = '[style*="translate(-50%, -50%)"]';

// ── Geometry read off the painted paths ──────────────────────────────────────

/** `M` and `L` carry coordinates, `A` carries a radius; splitting by letter keeps both. */
const COMMANDS = /[MLAZmlaz][^MLAZmlaz]*/g;

const numbers = (text: string): number[] =>
  text
    .slice(1)
    .split(/[^-\d.eE]+/)
    .filter((piece) => piece !== "" && !/^[-.]$/.test(piece))
    .map(Number)
    .filter((value) => Number.isFinite(value));

/** Every radius the path sweeps through, in the order it sweeps them. */
export function arcRadii(path: Element | null): number[] {
  const d = path?.getAttribute("d") ?? "";
  const radii: number[] = [];
  for (const command of d.match(COMMANDS) ?? []) {
    if (command[0].toLowerCase() === "a") {
      const [radius] = numbers(command);
      if (radius !== undefined) radii.push(radius);
    }
  }
  return radii;
}

/** Every point the path puts its pen down at. */
export function pointsOf(path: Element | null): { x: number; y: number }[] {
  const d = path?.getAttribute("d") ?? "";
  const points: { x: number; y: number }[] = [];
  for (const command of d.match(COMMANDS) ?? []) {
    const letter = command[0].toLowerCase();
    if (letter !== "m" && letter !== "l") continue;
    const [x, y] = numbers(command);
    if (x !== undefined && y !== undefined) points.push({ x, y });
  }
  return points;
}

/**
 * How far the path reaches from the centre. The outer edge of a wedge is the
 * furthest thing in it — a rounded corner is always nearer the middle than
 * either arc it joins — so the same reading works for a square sector, a
 * rounded one, a circular ring and a polygonal ring.
 */
export function extentOf(path: Element | null, cx: number, cy: number): number | null {
  if (!path || (path.getAttribute("d") ?? "") === "") return null;
  const reach = [
    ...arcRadii(path),
    ...pointsOf(path).map((point) => Math.hypot(point.x - cx, point.y - cy)),
  ];
  return reach.length > 0 ? Math.max(...reach) : null;
}

/** Angles are measured the way the kit measures them: 0 at twelve o'clock, y downwards. */
const normalise = (angle: number): number => {
  let value = angle;
  while (value < -Math.PI / 2) value += 2 * Math.PI;
  while (value >= -Math.PI / 2 + 2 * Math.PI) value -= 2 * Math.PI;
  return value;
};

/** Where the wedge starts, in the kit's own angle space. */
export function startAngleOf(path: Element | null, cx: number, cy: number): number | null {
  const [first] = pointsOf(path);
  if (!first || (path?.getAttribute("d") ?? "") === "") return null;
  return normalise(Math.atan2(first.y - cy, first.x - cx));
}

/** How wide the wedge is, read off the two extremes of its own points. */
export function spanOf(path: Element | null, cx: number, cy: number): number | null {
  const angles = pointsOf(path)
    .filter(() => (path?.getAttribute("d") ?? "") !== "")
    .map((point) => normalise(Math.atan2(point.y - cy, point.x - cx)));
  if (angles.length < 2) return null;
  return Math.max(...angles) - Math.min(...angles);
}

/**
 * The polar centre, worked out from the spokes rather than typed in: they are
 * drawn at the same radius in every direction, so their far ends average to
 * the middle the engine used.
 */
export function centreOf(spokes: Element[]): { cx: number; cy: number } | null {
  if (spokes.length === 0) return null;
  let x = 0;
  let y = 0;
  for (const spoke of spokes) {
    x += Number(spoke.getAttribute("x2") ?? 0);
    y += Number(spoke.getAttribute("y2") ?? 0);
  }
  return { cx: x / spokes.length, cy: y / spokes.length };
}

export interface WedgeShapes {
  /** Every `<path>` in the group, in the order the kit painted them. */
  paths: Element[];
  /** The wedge's own colour. */
  fills: (string | null)[];
  /** The outline, which the kit only paints when it was asked for one. */
  strokes: (string | null)[];
  widths: (string | null)[];
  /** The brightening filter, which only the hovered wedge carries. */
  filters: (string | null)[];
  /** Wedges the engine built but could not draw, an empty `d` among them. */
  undrawn: number;
  /** How far each wedge reaches, or null where it was never drawn. */
  reaches: (number | null)[];
  /** How many of them were given rounded corners. */
  rounded: number;
  /**
   * How many are a sliver rather than a wedge: the engine gives a figure it cannot draw a
   * thickness of at all the same half-pixel band, so both arcs of such a path sit a
   * fraction of a pixel apart.
   */
  thin: number;
}

export function wedgeShapes(group: Element | null, cx = 0, cy = 0): WedgeShapes {
  const paths = Array.from(group?.querySelectorAll("path") ?? []);
  // A `<path>` is an SVGElement, not an HTMLElement, so the brightening filter has to be
  // read out of the style the kit wrote into the attribute rather than off a CSS object.
  const style = (path: Element): string | null => {
    const written = path.getAttribute("style") ?? "";
    const match = /filter:\s*([^;]+)/.exec(written);
    return match ? match[1].trim() : null;
  };
  return {
    paths,
    fills: paths.map((path) => path.getAttribute("fill")),
    strokes: paths.map((path) => path.getAttribute("stroke")),
    widths: paths.map((path) => path.getAttribute("stroke-width")),
    filters: paths.map(style),
    undrawn: paths.filter((path) => (path.getAttribute("d") ?? "") === "").length,
    reaches: paths.map((path) => extentOf(path, cx, cy)),
    rounded: paths.filter((path) => arcRadii(path).length > 2).length,
    thin: paths.filter((path) => {
      const radii = arcRadii(path);
      if (radii.length < 2) return false;
      return Math.abs(radii[0] - radii[radii.length - 1]) <= 1;
    }).length,
  };
}

export interface GridShapes {
  /** The ring paths, innermost first. */
  rings: Element[];
  /** One spoke per sector, in the order the kit drew them. */
  spokes: Element[];
  /** The numbers beside the rings, only ever there when they were asked for. */
  ringTicks: string[];
  /** The sector names round the rim. */
  sectorNames: string[];
  /** Whether the rings are circles or straight-sided. */
  circular: boolean;
}

export function gridShapes(root: Element | null): GridShapes {
  const layer = root?.querySelector(GRID_LAYER_SELECTOR) ?? null;
  const rings = Array.from(layer?.querySelectorAll("path") ?? []);
  const spokes = Array.from(layer?.querySelectorAll("line") ?? []);
  const ticks = Array.from(layer?.querySelectorAll("text[font-size='10']") ?? []);
  const names = Array.from(layer?.querySelectorAll("text[font-size='11']") ?? []);
  return {
    rings,
    spokes,
    ringTicks: ticks.map((text) => (text.textContent ?? "").trim()),
    sectorNames: names
      .map((text) => (text.textContent ?? "").trim())
      .filter((text) => !/^\d/.test(text)),
    circular: rings.length > 0 && arcRadii(rings[0]).length > 0,
  };
}

export interface CenterReadout {
  present: boolean;
  title: string;
  value: string;
  subtitle: string;
  /** Whether the readout is inside the element the screen reader is told to trust. */
  insideImage: boolean;
  /** The box the readout is allowed to fill, as the kit sized it. */
  boxWidth: string;
}

export function centerReadout(root: Element | null): CenterReadout {
  const node = root?.querySelector<HTMLElement>(CENTER_SELECTOR) ?? null;
  const rows = Array.from(node?.children ?? []).map((row) =>
    (row.textContent ?? "").trim(),
  );
  return {
    present: node !== null,
    title: rows[0] ?? "",
    value: rows[1] ?? "",
    subtitle: rows[2] ?? "",
    insideImage: node !== null && node.closest("[role='img']") !== null,
    boxWidth: node instanceof HTMLElement ? node.style.width ?? "" : "",
  };
}

// ── The story the stage tells ────────────────────────────────────────────────

export const CHART_TITLE = "AI workflow adoption";
export const SUBTITLE_STACK = "Weekly runs per sector, stacked by how much a person did";
export const SUBTITLE_GROUP = "Weekly runs per sector, laid out side by side";
export const STAGE_ARIA_LABEL = "Playground polar chart";

export const AUTONOMOUS_NAME = "Autonomous";
export const ASSISTED_NAME = "Assisted";
export const MANUAL_NAME = "Manual";

export const CENTER_TITLE = "Autonomous share";
export const CENTER_SUBTITLE = "of all weekly runs";
export const CENTER_RUNS_SUFFIX = " runs";

/** The one tone the theme's table does not carry, so the palette takes over. */
export const UNKNOWN_TONE = "periwinkle";

export const CYAN = "cyan";
export const PURPLE = "purple";
export const AMBER = "amber";
export const CYAN_HEX = "#06b6d4";
export const PURPLE_HEX = "#a855f7";
export const AMBER_HEX = "#f59e0b";
export const PALETTE_FIRST = "#8b5cf6";
export const PALETTE_SECOND = "#60a5fa";
export const PALETTE_THIRD = "#34d399";

/** The sector whose assisted figure the holed scenario takes away. */
export const BLANK_SECTOR = "Anomaly scan";
/** The sector the negative scenario answers below zero. */
export const BELOW_ZERO_SECTOR = "Group finder";
export const BELOW_ZERO_VALUE = -12;
/** The seventh sector, as the first ring calls it. */
export const EXTRA_SECTOR = "Vault audit";
/** What the two rings behind the first call the very same row. */
export const EXTRA_OTHERS_SECTOR = "Quiet archive";
/** The busiest sector by everything added together. */
export const HEAVIEST_SECTOR = "Prompt kit";
/** The quietest sector by everything added together. */
export const LIGHTEST_SECTOR = "QA sweep";

// ── The rows ─────────────────────────────────────────────────────────────────

export interface WorkflowRow {
  sector: string;
  autonomous: number | null;
  assisted: number | null;
  manual: number | null;
}

/**
 * Twelve product-workflow sectors, weekly runs split by who did the work. The
 * autonomous figures add up to 376 of 639 runs, which is where the centre's
 * share comes from; the tallest single figure is 48 and the tallest sector
 * total is 66, which is where the kit's own outer ring comes from.
 */
export const WORKFLOW: WorkflowRow[] = [
  { sector: "Sketch import", autonomous: 42, assisted: 14, manual: 6 },
  { sector: "Layout refine", autonomous: 36, assisted: 12, manual: 6 },
  { sector: "Prompt kit", autonomous: 48, assisted: 12, manual: 6 },
  { sector: "Search assist", autonomous: 30, assisted: 18, manual: 8 },
  { sector: "Anomaly scan", autonomous: 38, assisted: 13, manual: 5 },
  { sector: "Group finder", autonomous: 24, assisted: 18, manual: 10 },
  { sector: "Priority sort", autonomous: 33, assisted: 13, manual: 7 },
  { sector: "Diagram map", autonomous: 18, assisted: 20, manual: 12 },
  { sector: "Link review", autonomous: 22, assisted: 16, manual: 10 },
  { sector: "Release notes", autonomous: 40, assisted: 9, manual: 4 },
  { sector: "Code snippet", autonomous: 31, assisted: 12, manual: 5 },
  { sector: "QA sweep", autonomous: 14, assisted: 15, manual: 12 },
];

/** The first six sectors, which is all the busiest-half scenario needs. */
export const SIX_WORKFLOW: WorkflowRow[] = WORKFLOW.slice(0, 6);

/** Six sectors, the same six, with one figure nobody filled in. */
export const BLANK_WORKFLOW: WorkflowRow[] = SIX_WORKFLOW.map((row) =>
  row.sector === BLANK_SECTOR ? { ...row, assisted: null } : row,
);

/** One sector only: fewer than two categories, which the root refuses outright. */
export const LONE_WORKFLOW: WorkflowRow[] = [WORKFLOW[2]];

/** Two sectors: the smallest chart the root will draw at all. */
export const TWO_WORKFLOW: WorkflowRow[] = WORKFLOW.slice(0, 2);

/** Six sectors with one answered below zero. */
export const NEGATIVE_WORKFLOW: WorkflowRow[] = SIX_WORKFLOW.map((row) =>
  row.sector === BELOW_ZERO_SECTOR ? { ...row, manual: BELOW_ZERO_VALUE } : row,
);

/** Six sectors where nobody answered anything at all. */
export const ZERO_WORKFLOW: WorkflowRow[] = SIX_WORKFLOW.map((row) => ({
  sector: row.sector,
  autonomous: 0,
  assisted: 0,
  manual: 0,
}));

/**
 * A seventh sector. The first ring calls it `EXTRA_SECTOR` and the two rings behind it are
 * handed `EXTRA_OTHERS`, which calls the same row something else entirely: the names round
 * the rim come from the first ring's rows alone, and the other two are read by position, so
 * their seventh row lands on the first ring's seventh spoke whatever it is called there.
 */
export const EXTRA_WORKFLOW: WorkflowRow[] = [
  ...SIX_WORKFLOW,
  { sector: EXTRA_SECTOR, autonomous: 26, assisted: 11, manual: 7 },
];

/** The same seventh row, under the name only the first ring would recognise. */
export const EXTRA_OTHERS: WorkflowRow[] = [
  ...SIX_WORKFLOW,
  { sector: EXTRA_OTHERS_SECTOR, autonomous: 26, assisted: 11, manual: 7 },
];

/**
 * The same rows under the two-letter names the caller's rows really carry, which is
 * the only reason the three accessors ever appear in a working example.
 */
export interface ShortWorkflowRow {
  s: string;
  au: number | null;
  as: number | null;
  m: number | null;
}

export const shorten = (rows: WorkflowRow[]): ShortWorkflowRow[] =>
  rows.map((row) => ({ s: row.sector, au: row.autonomous, as: row.assisted, m: row.manual }));

export const SHORT_SECTOR = "s";
export const SHORT_AUTONOMOUS = "au";
export const SHORT_ASSISTED = "as";
export const SHORT_MANUAL = "m";

export const SECTOR_NAMES: string[] = WORKFLOW.map((row) => row.sector);

export const sectorOf = (row: WorkflowRow): string => row.sector;
export const autonomousOf = (row: WorkflowRow): number | null => row.autonomous;
export const assistedOf = (row: WorkflowRow): number | null => row.assisted;
export const manualOf = (row: WorkflowRow): number | null => row.manual;

export const answersOf = (row: WorkflowRow): (number | null)[] => [
  row.autonomous,
  row.assisted,
  row.manual,
];

export const sectorNamed = (rows: WorkflowRow[], sector: string): WorkflowRow => {
  const row = rows.find((each) => each.sector === sector);
  if (!row) throw new Error(`no sector called "${sector}" in the scenario`);
  return row;
};

/** Everything every ring answered, added together. */
export function totalOf(rows: WorkflowRow[]): number {
  let sum = 0;
  for (const row of rows) for (const value of answersOf(row)) sum += value ?? 0;
  return sum;
}

/** The tallest single answer any ring gives. */
export function highestAnswer(rows: WorkflowRow[]): number {
  let max = 0;
  for (const row of rows)
    for (const value of answersOf(row)) if (value !== null && value > max) max = value;
  return max;
}

/** The tallest sector when all three rings are added up. */
export function highestTotal(rows: WorkflowRow[]): number {
  let max = 0;
  for (const row of rows) {
    const total = answersOf(row).reduce<number>(
      (sum, value) => sum + (value ?? 0),
      0,
    );
    if (total > max) max = total;
  }
  return max;
}

export function heaviestSector(rows: WorkflowRow[]): string {
  let best = rows[0]?.sector ?? "";
  let bestTotal = -1;
  for (const row of rows) {
    const total = answersOf(row).reduce<number>(
      (sum, value) => sum + (value ?? 0),
      0,
    );
    if (total > bestTotal) {
      bestTotal = total;
      best = row.sector;
    }
  }
  return best;
}

export function lightestSector(rows: WorkflowRow[]): string {
  let best = rows[0]?.sector ?? "";
  let bestTotal = Number.POSITIVE_INFINITY;
  for (const row of rows) {
    const total = answersOf(row).reduce<number>(
      (sum, value) => sum + (value ?? 0),
      0,
    );
    if (total < bestTotal) {
      bestTotal = total;
      best = row.sector;
    }
  }
  return best;
}

/** The share the centre quotes: autonomous runs out of everything answered. */
export function autonomousRuns(rows: WorkflowRow[]): number {
  return rows.reduce<number>((sum, row) => sum + (row.autonomous ?? 0), 0);
}

/** The share the centre quotes: autonomous runs out of everything answered. */
export function autonomousShare(rows: WorkflowRow[]): string {
  const autonomous = autonomousRuns(rows);
  const total = totalOf(rows);
  if (total === 0) return "0%";
  return `${Math.round((autonomous / total) * 100)}%`;
}

/** How many sectors the first ring carries, which is how many the chart has. */
export const sectorCount = (rows: WorkflowRow[]): number => rows.length;

/** The value the centre prints when the caller hands it a number rather than words. */
export const CENTER_COUNT = autonomousRuns(WORKFLOW);

/** The same figure with the caller's own words after it. */
export const centerRunsLabel = (rows: WorkflowRow[]): string =>
  `${autonomousRuns(rows)}${CENTER_RUNS_SUFFIX}`;

// ── What the kit's own maths should produce, restated for the tests ──────────

/** The kit's rounding of the outer ring, restated so a test can disagree with it. */
export function niceMaxOf(value: number, rings: number): number {
  if (!Number.isFinite(value) || value <= 0) return rings;
  const raw = value / rings;
  const pow = 10 ** Math.floor(Math.log10(raw));
  for (const c of [1, 2, 2.5, 5, 10]) {
    const step = c * pow;
    if (step * rings >= value) return step * rings;
  }
  return 10 * pow * rings;
}

/** The ring labels the kit would write for that outer ring, in its own words. */
export function ringTicksOf(domainMax: number, rings: number): string[] {
  return Array.from({ length: rings }, (_, k) => {
    const value = domainMax * ((k + 1) / rings);
    return String(Math.round(value * 10) / 10);
  });
}

/** How many of `rings` rings survive a hole that swallows the inner ones. */
export function visibleRingsOf(rings: number, innerFraction: number, R: number): number {
  let kept = 0;
  for (let k = 0; k < rings; k++) {
    const radius = (R * (k + 1)) / rings;
    if (radius > innerFraction * R + 0.5) kept += 1;
  }
  return kept;
}

/**
 * The radial gap the root leaves between two bands of a pile — its own `bandGap: 3`, restated
 * here so a change in the kit can make a test fail rather than quietly move a number.
 */
export const BAND_GAP = 3;

/** The angular gap between two sector slots, the way the root works it out of the radius. */
export function gapAngleOf(R: number, sectorLane = 3): number {
  return Math.max(0.008, sectorLane / R);
}

/** The angle one sector owns, once the gaps between slots are taken off. */
export function slotSpanOf(sectorCount: number, R: number): number {
  return (2 * Math.PI) / sectorCount - gapAngleOf(R);
}

/** The ruler the rings stand side by side on: the usable radius over the outer ring. */
export function sharedScaleOf(usable: number, domainMax: number): number {
  return usable / domainMax;
}

/**
 * The ruler the first band of a pile is grown on: the usable radius less the gaps between the
 * bands, over the busiest sector rather than over the tallest figure.
 */
export function pileScaleOf(usable: number, total: number, bands: number): number {
  return (usable - Math.max(0, bands - 1) * BAND_GAP) / total;
}

// ── The API tables the page prints ───────────────────────────────────────────

export const POLAR_ROOT_TABLE: PropDoc[] = [
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the polar space is cut out of. The radius is half the shorter side less a margin wider than a radar's, because the sector names live outside the rim; a wider box buys nothing once the height is the short side.",
  },
  {
    name: "Chart.Svg / Chart.Canvas",
    type: "component",
    description:
      "The painter. Both take the same children. The canvas one registers a draw function per ring of wedges and paints rings, spokes and both sets of labels itself, which is why switching to it empties the document of shapes and leaves the chips and the centre standing.",
  },
  {
    name: "animation",
    type: "ChartAnimation | false",
    description:
      "The entrance. A rose chart grows outward from the hole, so a half-finished ring is a ring of short wedges; with the sweep kind it is a ring cut off at a clock hand instead, and with the fade kind a faint ring at full reach.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Asks for the built-in loader. Under the default kind the rings, the spokes, the wedges, the names and the chips are all replaced by one pulsing placeholder; the other two kinds leave the chart painted underneath an overlay.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Which of the three loading answers the chart gets, and the only one of them that speaks a translated word. Under the skeleton kind the loader props are not merely hidden, they are never read.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "How faint the other rings go while a wedge is under the pointer. Unlike a radar, a rose chart really does fade them: the pointer-hit ring keeps its own name in the hover and the rest are renamed, and a renamed ring is a faded one.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The name put on the image the chart is, and it is read only when the chart has no title. A chart with a title ignores this prop whatever it says.",
  },
  {
    name: "error",
    type: "boolean | ReactNode",
    description:
      "Swaps the chart for a red line saying the chart failed to render. Nobody asks the chart itself for that word: the kit never reaches an error state on its own, so a rose chart that cannot draw simply draws nothing.",
  },
];

export const POLAR_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "The rows this ring is drawn from. Only the first ring's rows are read for the list of sectors, and only its name, corner radius and gap are what the chart as a whole obeys.",
  },
  {
    name: "categoryField",
    type: "Accessor<T, string | number>",
    default: '"category"',
    description:
      "Which word on the row names the sector. A number is turned into words by the kit, and the same word twice means one sector with the second row's figure in it.",
  },
  {
    name: "valueYField",
    type: "Accessor<T, number>",
    default: '"value"',
    description:
      "Which word on the row carries the figure. A null, an undefined and anything that is not a finite number are all treated as nobody answered, so the wedge is simply not drawn.",
  },
  { name: "name", type: "string", description: "The word on the legend chip. Without one the chip carries the ring's id." },
  {
    name: "id",
    type: "string",
    default: "`series-${index}`",
    description:
      "The name on the group the wedges are wrapped in, which is what the pointer and the dimming look up. Two rings sharing one id are dimmed and un-hidden together.",
  },
  {
    name: "color",
    type: "ChartColor",
    default: "the palette entry for its place",
    description:
      "A tone from the theme's table, a raw colour, or a tone the table has never heard of. The last of those is not an error: the ring is quietly painted with the palette entry for its place, so three unknown tones come out violet, blue and emerald.",
  },
  {
    name: "mode",
    type: '"group" | "stack"',
    default: '"group"',
    description:
      "Whether a sector's wedges sit side by side inside it or pile outward from the hole. Each ring obeys its own answer, but the shared scale and everything the pointer hits come from the first ring's.",
  },
  {
    name: "innerRadius",
    type: "number",
    default: "0",
    description:
      "How far in from the rim the wedges start, as a fraction of the radius. The largest answer of any ring is the hole every ring shares, and it is held below one so a ring can never be asked to have no room to draw in.",
  },
  {
    name: "segmentGap",
    type: "number",
    default: "3",
    description:
      "How wide the lane between neighbouring sectors is, in px at the rim, and read off the first ring only. Asking for none still leaves a hairline, because the gap has a floor and it is the floor that keeps two wedges from sharing an edge.",
  },
  {
    name: "segmentRadius",
    type: "number",
    default: "0",
    description:
      "How round a wedge's corners are, in px, and read off the first ring only. The radius is argued down to fit the wedge, so a tall thin wedge with a generous request is drawn with square corners anyway.",
  },
  {
    name: "borderWidth",
    type: "number",
    default: "0",
    description:
      "An outline in the ring's own colour. Zero paints nothing and prints neither a stroke nor a width, so a wedge with no border has no stroke attribute to inspect.",
  },
  {
    name: "showLabels",
    type: "boolean",
    default: "true",
    description:
      "The sector names round the rim. The names are one layer shared by the whole chart, so it is the first ring's answer that decides whether anybody sees them.",
  },
  {
    name: "hoverBrightness",
    type: "number",
    default: "1.1",
    description:
      "A filter on whichever wedge is under the pointer. One or below paints no filter at all, and under the canvas painter the number is ignored in favour of one white stroke.",
  },
  {
    name: "hoverOffset",
    type: "number",
    default: "4",
    description:
      "How far the wedge under the pointer slides outward. Both its edges move together, so the wedge keeps its thickness and only its reach grows.",
  },
  {
    name: "animation",
    type: "ChartAnimation",
    description:
      "Documented as a per-ring override of the entrance. The kit writes it into the ring's description and never reads it back: every ring animates with the chart's own answer.",
  },
];

export const POLAR_AXIS_TABLE: PropDoc[] = [
  {
    name: "gridShape",
    type: '"circle" | "polygon"',
    default: '"circle"',
    description:
      "Whether a ring is two arcs or a straight-sided figure with one corner per sector. A polygon ring with two sectors is a line back and forth, which is all a two-cornered figure can be.",
  },
  {
    name: "gridLines",
    type: "number",
    default: "4",
    description:
      "How many rings, and so how many steps the outer value is divided into. Fewer rings do not just mean fewer lines: the outer value is rounded up to a step that divides the count, so asking for three can double the scale everything is drawn against.",
  },
  {
    name: "gridStyle",
    type: "GridStyle",
    default: '"solid"',
    description:
      "The stroke of the rings. The spokes keep their own rhythm whatever this says.",
  },
  {
    name: "gridWidth",
    type: "number",
    default: "1",
    description: "The weight of every ring and every spoke in px.",
  },
  {
    name: "gridColor",
    type: "string",
    default: "the theme's grid colour",
    description:
      "The colour every ring and spoke is stroked with. Anything that is not a colour is handed straight to the stroke, so a word draws nothing and says nothing.",
  },
  {
    name: "gridOpacity",
    type: "number",
    default: "1",
    description:
      "How solid the rings are. The spokes are always this much times a fixed fraction, so they stay fainter than the rings whatever the number is.",
  },
  {
    name: "showTickLabels",
    type: "boolean",
    default: "false",
    description:
      "The numbers beside the rings. Off unless asked for, which is why a chart that looks unlabelled is not a chart that cannot be labelled. The sector names round the rim are a different switch on the ring itself.",
  },
  {
    name: "tickFormat",
    type: "(value: number) => string",
    description:
      "How the ring numbers are written. Without one the kit writes the value with at most one decimal, which on a scale of tens is a list of round numbers and on a scale of hundreds can print the same label twice.",
  },
  {
    name: "domainMax",
    type: "number",
    description:
      "The outer ring's value. Left alone it is the tallest answer in the chart rounded up to a step — and in a stacked chart the tallest sector total, so stacking scales the rings by everything added together rather than by any single figure.",
  },
  {
    name: "sort",
    type: '"none" | "desc" | "asc"',
    default: '"none"',
    description:
      "Turns the sectors by the sum of every ring's answer for them, so the busiest sector lands at twelve o'clock. The rows the wedges are drawn from are the same rows in a different order, and the pointer's pop follows the position while the readout follows the row.",
  },
];

export const POLAR_CENTER_TABLE: PropDoc[] = [
  {
    name: "title",
    type: "string",
    description:
      "The small caps line above the figure. The moment a wedge is under the pointer it is replaced by that wedge's ring name, which is the only way this readout ever changes by itself.",
  },
  {
    name: "value",
    type: "string | number",
    description:
      "The figure itself. A number is written by the formatter; a string is printed exactly as it was typed and the formatter is never asked. With nothing hovered that is the whole of the difference.",
  },
  {
    name: "subtitle",
    type: "string",
    description:
      "The small line under the figure. It is the one line the readout keeps while the pointer is replacing everything above it, so it ends up describing a number it was never written for.",
  },
  {
    name: "valueFormatter",
    type: "(value: number) => string",
    default: "the kit's own compact number",
    description:
      "How a numeric figure, and the hovered wedge's figure, are written. It is never consulted for a string value, and the readout does not know the difference between the two until it is too late.",
  },
  {
    name: "render",
    type: "(state: { hovered }) => ReactNode",
    description:
      "The whole body, written by the caller. Given one, the three props above are never read at all — but the readout is still only mounted when the chart has a polar space to put it in.",
  },
];

// ── The source the page quotes ───────────────────────────────────────────────

export interface Excerpt {
  from: string;
  filename: string;
  code: string;
}

const lines = (...entries: string[]): string =>
  entries.map((entry) => `  ${entry}`).join("\n");

export const POLAR_SERIES_EXCERPTS: Excerpt[] = [
  {
    from: "react/src/components/chart/react/series/PolarSeries.tsx — a wedge is a path, and only a path",
    filename: "react/src/components/chart/react/series/PolarSeries.tsx",
    code: lines(
      "          <path",
      "            key={`seg-${seg.categoryIndex}-${i}`}",
      "            d={s2.path}",
      "            fill={seriesColor}",
      "            stroke={borderWidth > 0 ? seriesColor : undefined}",
      "            strokeWidth={borderWidth > 0 ? borderWidth : undefined}",
    ),
  },
  {
    from: "react/src/components/chart/react/series/PolarSeries.tsx — the wedge under the pointer is brightened, everything else is left alone",
    filename: "react/src/components/chart/react/series/PolarSeries.tsx",
    code: lines(
      "            style={",
      "              isHovered && hoverBrightness > 1",
      "                ? { filter: `brightness(${hoverBrightness})` }",
      "                : undefined",
      "            }",
    ),
  },
  {
    from: "react/src/components/chart/react/series/PolarSeries.tsx — a ring that was never given a shape draws nothing at all",
    filename: "react/src/components/chart/react/series/PolarSeries.tsx",
    code: lines(
      "  if (final === null) return null;",
      "",
      "  // ── SVG render ────────────────────────────────────────────────────────────",
      "  if (renderer !== \"svg\") return null;",
    ),
  },
  {
    from: "react/src/components/chart/react/series/PolarSeries.tsx — the fading rings, and the one that keeps its name",
    filename: "react/src/components/chart/react/series/PolarSeries.tsx",
    code: lines(
      "      style={{",
      "        opacity: hidden",
      "          ? 0",
      "          : polarSeriesDimStyle(hover, seriesId, hoverDim) *",
      "            (entrance && animType === \"fade\" ? Math.max(0.001, p) : 1),",
      "        transition: \"opacity 250ms ease\",",
      "        pointerEvents: hidden ? \"none\" : undefined,",
      "      }}",
    ),
  },
];

export const POLAR_ENGINE_EXCERPTS: Excerpt[] = [
  {
    from: "react/src/components/chart/engine/series/polar.ts — the ring count is also the scale",
    filename: "react/src/components/chart/engine/series/polar.ts",
    code: lines(
      "  for (let k = 0; k < rings; k++) {",
      "    const r = (R * (k + 1)) / rings;",
      "    // Rings (and their tick labels) inside the hole are omitted.",
      "    if (r <= innerR + 0.5) continue;",
      "    const v = domainMax * ((k + 1) / rings);",
    ),
  },
  {
    from: "react/src/components/chart/engine/series/polar.ts — where an answer is missing the wedges close ranks",
    filename: "react/src/components/chart/engine/series/polar.ts",
    code: lines(
      "      const present = series",
      "        .map((s, sIdx) => ({ sIdx, v: s.values[i] as number }))",
      "        .filter((item) => !isMissing(item.v));",
      "      const k = present.length || 1;",
      "      const subSpan = (aEnd - a0) / k;",
    ),
  },
  {
    from: "react/src/components/chart/engine/series/polar.ts — a stack that is not told a total scales on nothing",
    filename: "react/src/components/chart/engine/series/polar.ts",
    code: lines(
      "    if (mode === \"stack\") {",
      "      let running = innerR;",
      "      for (let sIdx = 0; sIdx < bands; sIdx++) {",
      "        const v = series[sIdx].values[i];",
      "        if (isMissing(v)) continue;",
      "        const r0 = running;",
      "        const r1 = running + v * kStack;",
      "        running = r1 + bandGap;",
    ),
  },
  {
    from: "react/src/components/chart/engine/series/polar.ts — the spokes start at the hole, not at the middle",
    filename: "react/src/components/chart/engine/series/polar.ts",
    code: lines(
      "  const spokes = categories.map((label, i) => {",
      "    const a = polarAngle(i, Math.max(1, n));",
      "    return {",
      "      x1: cx + innerR * Math.cos(a),",
      "      y1: cy + innerR * Math.sin(a),",
    ),
  },
];

export const POLAR_ROOT_EXCERPTS: Excerpt[] = [
  {
    from: "react/src/components/chart/react/ChartRoot.tsx — the minimum this chart will draw",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "    if (cats.length < 2) return null; // need ≥2 categories",
      "    const cx = area.x + area.width / 2;",
      "    const cy = area.y + area.height / 2;",
      "    const R = Math.max(10, Math.min(area.width, area.height) / 2 - 56);",
    ),
  },
  {
    from: "react/src/components/chart/react/ChartRoot.tsx — one ring answers for all of them",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "    const mode = first.polarMode ?? \"group\";",
      "    const rings = cfg?.gridLines ?? 4;",
      "    const gapPx = first.polarSegmentGap ?? 3;",
    ),
  },
  {
    from: "react/src/components/chart/react/ChartRoot.tsx — the hole every ring ends up sharing",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "    const innerR =",
      "      Math.max(",
      "        ...polarSeries.map(",
      "          (d) => Math.max(0, Math.min(0.95, d.polarInnerRadius ?? 0)),",
      "        ),",
      "        0,",
      "      ) * R;",
    ),
  },
  {
    from: "react/src/components/chart/react/ChartRoot.tsx — who is allowed to speak over the chart",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "                {polarSeries[0]?.polarShowLabels !== false &&",
      "                  polarGrid.spokes.map((sp, i) => {",
    ),
  },
];

// ── What the stage says, and what the page says about it ────────────────────

export const HINT_LEAD =
  "Everything said here was read out of the elements the kit painted just now.";

export const HINT_GRID =
  "The rings and the spokes are the root's, drawn once for the whole chart, and the spokes are fainter than the rings by a fixed fraction.";

export const HINT_HOLE =
  "A ring whose radius falls inside the hole is not drawn faintly, it is not drawn at all, and the spokes start at the hole's edge rather than at the middle.";

export const HINT_STACK =
  "Stacked wedges pile outward from the hole and are scaled by the busiest sector when everything is added together, not by the tallest single answer.";

export const HINT_GROUP =
  "Grouped wedges share one sector between them, and each one starts at the hole and reaches out by its own figure against the outer ring.";

export const HINT_BLANK =
  "Where an answer is missing the wedge is simply absent, and whoever is left over widens to fill the sector it shared with it.";

export const HINT_NEGATIVE =
  "A figure below zero is not refused: in a grouped chart the wedge is built, asked to draw nothing, and left in the document to be hit by the pointer.";

export const HINT_ZERO =
  "When nobody answers anything the chart still draws: the outer ring falls back to the ring count itself, so the rim is numbered by how many rings there are, and every wedge comes out a sliver at the edge of the hole.";

export const HINT_LONE =
  "One sector is not a chart. The root stops before the rings, before the spokes and before the readout, and says nothing at all about it.";

export const HINT_TWO =
  "Two sectors is the smallest chart the root will draw, and a ring around two corners is a line drawn out and back.";

export const HINT_EXTRA =
  "The names round the rim are the first ring's rows and nothing else; the rings behind it are read by position, so a row they call by another name still lands on the sector the first ring named.";

export const HINT_LABELS =
  "The names round the rim are one shared layer, and it is the first ring's answer that decides whether anybody sees them.";

export const HINT_TICKS =
  "The numbers beside the rings are off unless the caller asks, and they are written by whoever supplies the formatter rather than by the chart.";

export const HINT_SORT =
  "Sorting turns the sectors by the sum of every ring's answers for them; the rows themselves are untouched, only where they land.";

export const HINT_CENTER =
  "The readout is HTML standing over the chart rather than part of the image, so the screen reader hears it after the chart rather than inside it.";

export const HINT_CENTER_HOVER =
  "While a wedge is under the pointer the readout's line above the figure becomes that wedge's ring, and the line beneath it keeps saying what it was written to say.";

export const HINT_LEGEND =
  "A rose chart's chip carries a patch of colour, the same one a bar chart's chip carries, because the swatch is chosen by chart kind rather than by what the chart draws.";

export const HINT_LOADING =
  "Under the skeleton kind the rings, the wedges, the names and the chips are all gone; the progress kind announces an empty region and the spinner arrives carrying the kit's own translated word on the ring.";

export const HINT_CANVAS =
  "The canvas painter keeps no wedges, rings or spokes in the document to count, so every shape claim below reads nothing; the chips and the readout are HTML and stay.";

export const HINT_POINTER =
  "The wedge under the pointer slides outward and brightens while its neighbours fade, which is the one thing a rose chart does that a radar cannot.";

// ── Internationalisation, said honestly ─────────────────────────────────────

export const POLAR_TRANSLATED_BY_CALLER: string[] = [
  "Every word the rose chart shows belongs to the caller: the title, the subtitle, the sector names that come out of the rows, the chip labels and the three lines of the centre readout.",
  "The kit never translates a number either. A ring label is written by the caller's formatter or by the kit's own plain rounding, and the card's figure by the kit's compact number, so thousands separators follow neither locale nor language.",
];

export const POLAR_ENGLISH_ONLY: string[] = [
  "\"No data\" is a string typed into the chart's root, shown when every ring was handed an empty list of rows. It is the same two words in every language the kit speaks.",
  "\"Chart failed to render\" is typed into the same file and only ever appears when the caller asks for the error state, because the chart itself has no way to fail in a way it can report.",
  "The card's header is the sector name out of the rows, and its figure is a number, so there is nothing in it for a translation table to work on.",
];

export const POLAR_NEVER_IN_CATALOG: string[] = [
  "No string in the chart directory goes through the kit's translation hook: there is no import of it, and no key for a chart at all in either catalogue.",
  "Siblings elsewhere in the kit do translate — the task board, the network graph and the gantt each carry a namespace of their own in both catalogues — which is what makes the chart directory's silence a decision rather than an oversight.",
];

/** The one word the kit does translate anywhere near this chart. */
export const SPINNER_LOADING_KEY = "kit.spinner.loading";
