/**
 * The Nightingale page's fixture: what the stage opens on, what it can be made to say, and the
 * arithmetic the kit performs — restated here so the preview tests can compare the painted petals
 * against a number the engine produced rather than a number this file guessed.
 *
 * A Nightingale is not a series. It is `Chart.Pie` with `nightingale` set, and everything below
 * follows from that one fact: the wedges come from d3's pie layout fed a **unit** value per datum
 * (so the angles are equal), while each wedge's radius comes from `value / max` scaled into the
 * ring. `engine/series/pie.ts` is the authority for the radii, `react/series/PieSeries.tsx` for
 * the labels, the ticks, the group arcs and the peak word, and `react/ChartRoot.tsx` for what the
 * pointer is told it hit. Where a doc comment and the code disagree — and three of them do, all
 * on the rose's own props — the code wins and the page says so.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Stage plumbing ───────────────────────────────────────────────────────────

export const STAGE_ATTR = "data-nightingale-stage";
export const PLOT_REPORT_ATTR = "data-nightingale-plot-report";
export const PETAL_REPORT_ATTR = "data-nightingale-petal-report";
export const ANGLE_REPORT_ATTR = "data-nightingale-angle-report";
export const LABEL_REPORT_ATTR = "data-nightingale-label-report";
export const DECOR_REPORT_ATTR = "data-nightingale-decor-report";
export const CENTER_REPORT_ATTR = "data-nightingale-center-report";
export const LEGEND_REPORT_ATTR = "data-nightingale-legend-report";
export const POINTER_REPORT_ATTR = "data-nightingale-pointer-report";
export const ENTRANCE_REPORT_ATTR = "data-nightingale-entrance-report";
export const PANEL_HINT_ATTR = "data-nightingale-panel-hint";

export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
/** The readout has no attribute of its own; it is the box centred on the middle. */
export const CENTER_READOUT_SELECTOR = '[style*="translate(-50%, -50%)"]';
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
/** One `<g transform="translate(cx cy)">` per painted wedge — the rose's own petals. */
export const PETAL_LAYER_SELECTOR = "g[data-chart-series] > g[transform]";
export const PETAL_PATH_SELECTOR = `${PETAL_LAYER_SELECTOR} > path`;
/** A leader spoke carries no `opacity`; a per-petal tick always carries 0.45. */
export const SPOKE_SELECTOR = "g[data-chart-series] > g > line:not([opacity])";
export const TICK_LINE_SELECTOR = "g[data-chart-series] > g > line[opacity='0.45']";
/** The group arcs are the only stroked, unfilled path the series strikes itself. */
export const BAND_PATH_SELECTOR =
  "g[data-chart-series] > path[fill='none'][stroke-linecap='round']";
export const PERCENT_RECT_SELECTOR = "g[data-chart-series] > g[pointer-events='none'] > rect";
/** The peak word, which the kit paints white and bold at nine pixels. */
export const PEAK_TEXT_SELECTOR = "g[data-chart-series] > text[font-size='9'][font-weight='700']";

/** The rose's props, as the printed snippet and the painted tree must both spell them. */
export const NIGHTINGALE_FILENAME = "NightingaleChart.tsx";

// ── Reader-facing copy ───────────────────────────────────────────────────────

export const CHART_TITLE = "Monthly readings, equal wedges";
export const CHART_ARIA = "Nightingale rose of monthly readings";

/** The series name the stage opens with; the field beside it edits it. */
export const NIGHTINGALE_NAME = "Readings";

/** The word the peak marker opens on. The kit has no default for this one. */
export const PEAK_WORD = "PEAK";

export const CENTER_TITLE = "Total";
export const CENTER_SUBTITLE = "across the year";
export const CENTER_VALUE = "sum of the petals";

/** The two catalogue strings this page names, so the page and the test read one source. */
export const SPINNER_LOADING_KEY = "kit.spinner.loading";
export const SPINNER_LOADING_EN = "Loading";
export const SPINNER_LOADING_DE = "Wird geladen";

/** The theme's own first palette entry — what an uncoloured rose's first petal is painted with. */
export const PALETTE_FIRST = "#8b5cf6";
export const PALETTE_SECOND = "#0ea5e9";
export const SEASON_COLOURS = [
  "#60a5fa",
  "#60a5fa",
  "#f59e0b",
  "#f43f5e",
  "#f43f5e",
  "#f43f5e",
  "#f59e0b",
  "#f59e0b",
  "#f59e0b",
  "#60a5fa",
  "#60a5fa",
  "#60a5fa",
] as const;

/**
 * The entrance the kit runs when the caller hands it no `animation` at all: every wedge grows to
 * the rim over a second, travelling linearly. The subtlety is that the kit's own ease-out quart
 * belongs only to the branch where an animation object was handed over — leaving the prop out
 * altogether gets the reader a linear growth, so an untouched control has to say `linear`.
 */
export const KIT_ANIM_TYPE = "grow";
export const KIT_UNSET_EASING = "linear";
export const KIT_OBJECT_EASING = "easeOutQuart";
export const KIT_DURATION = 1000;

/** A tone the theme knows, and one it does not — both go through `resolveColor`. */
export const KNOWN_TONE = "rose";
export const KNOWN_TONE_HEX = "#f43f5e";
export const UNKNOWN_TONE = "seagreen";

// ── The datasets ─────────────────────────────────────────────────────────────

export interface RoseRow {
  name: string;
  value: number;
}

export interface RoseSet {
  /** The rows the stage paints and the snippet declares — the same array both. */
  rows: RoseRow[];
  /** The sentence under the title. */
  subtitle: string;
  /** How the numbers were made, for the reader of the snippet. */
  note: string;
}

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

const monthsWith = (values: readonly number[]): RoseRow[] =>
  MONTHS.map((name, i) => ({ name, value: values[i] }));

export const ROSE_SETS: Record<string, RoseSet> = {
  tornado: {
    rows: monthsWith([
      14.9, 19.5, 46.3, 97.3, 144.4, 110.9, 45.9, 32.9, 23.5, 26.2, 14.6, 8.5,
    ]),
    subtitle: "Nineteen ninety-one to twenty twenty average count by month",
    note: "the climatological monthly averages the shipped example carries",
  },
  precip: {
    rows: monthsWith([
      2.31, 2.18, 2.89, 3.02, 3.44, 3.21, 3.09, 3.19, 2.76, 2.54, 2.07, 2.48,
    ]),
    subtitle: "Inches per month, contiguous average",
    note: "the narrow range the shipped precipitation card carries, where every petal sits above six tenths of the ring",
  },
  equal: {
    rows: monthsWith([7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7]),
    subtitle: "Twelve identical months",
    note: "written by hand to show what the radius is doing: equal values, so the rose and a plain pie are the same picture",
  },
  spiky: {
    rows: monthsWith([2, 1, 3, 1, 96, 2, 1, 4, 1, 2, 1, 3]),
    subtitle: "One month carries the year",
    note: "written by hand so the shortest petals can be measured against the tallest",
  },
  zeros: {
    rows: monthsWith([0, 12, 0, 30, 0, 18, 0, 0, 9, 0, 24, 0]),
    subtitle: "Six of the twelve months recorded nothing",
    note: "written by hand: a petal at nought still gets its wedge, its label and its place in the legend",
  },
  blank: {
    rows: monthsWith([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    subtitle: "Nothing came in",
    note: "written by hand to find out what a rose with no total looks like",
  },
  negative: {
    rows: monthsWith([42, 30, 18, 24, 12, 8, -6, -14, 5, 9, -3, 7]),
    subtitle: "Some months gave back more than they took",
    note: "written by hand: negatives shrink the total the centre prints while the wedge angles ignore them",
  },
  single: {
    rows: [{ name: "The only month", value: 64 }],
    subtitle: "One datum, one full turn",
    note: "written by hand, to see what equal angles mean when there is one wedge to share them",
  },
  many: {
    rows: Array.from({ length: 24 }, (_unused, i) => ({
      name: `H${String(i).padStart(2, "0")}`,
      value: ((i * 37) % 11) * 10 + 5,
    })),
    subtitle: "Hourly, so the labels have to share the rim",
    note: "generated by an index formula, so it is the same twenty-four hours on every render",
  },
};

export const ROSE_SET_IDS = Object.keys(ROSE_SETS);

// ── The band and the ring ────────────────────────────────────────────────────

export interface RoseBand {
  from: number;
  to: number;
  color: string;
}

/** The group arcs the stage can ask for, by name. */
export const BAND_SETS: Record<string, { label: string; bands: RoseBand[] }> = {
  none: { label: "no group arcs", bands: [] },
  seasons: {
    label: "four seasons, one of them crossing twelve o'clock",
    bands: [
      { from: 10, to: 1, color: "#5daeea" },
      { from: 2, to: 4, color: "#4ecdc4" },
      { from: 5, to: 7, color: "#ffad5a" },
      { from: 8, to: 9, color: "#ff7a66" },
    ],
  },
  reversed: {
    label: "asked backwards, which is still drawn",
    bands: [{ from: 8, to: 2, color: "#a855f7" }],
  },
  outofrange: {
    label: "one arc reaching past the last wedge",
    bands: [
      { from: 0, to: 40, color: "#22c55e" },
      { from: 1, to: 3, color: "#0ea5e9" },
    ],
  },
  negative: {
    label: "one arc starting before the first wedge",
    bands: [
      { from: -2, to: 3, color: "#e11d48" },
      { from: 4, to: 6, color: "#f59e0b" },
    ],
  },
};

// ── The engine's arithmetic, restated ────────────────────────────────────────

export const TWO_PI = Math.PI * 2;

/** `Math.max(0, ...items.map(finite))` — the datum the whole rose is scaled against. */
export const maxOf = (rows: readonly RoseRow[]): number =>
  Math.max(0, ...rows.map((row) => (Number.isFinite(row.value) ? row.value : 0)));

/** The sum the centre prints: non-finite readings count as nought, negatives count as themselves. */
export const totalOf = (rows: readonly RoseRow[]): number =>
  rows.reduce((acc, row) => acc + (Number.isFinite(row.value) ? row.value : 0), 0);

/** `radiusT` — how far out a petal reaches, as a share of the ring. */
export const radiusTOf = (value: number, max: number): number =>
  max > 0 ? Math.max(0, Math.min(1, (Number.isFinite(value) ? value : 0) / max)) : 1;

/** `inner + (outer − inner) · t`, the engine's own petal radius. */
export const petalRadiusOf = (inner: number, outer: number, t: number): number =>
  inner + (outer - inner) * t;

/** `Math.max(0, outerRadius * Math.min(1, innerRadiusRatio))`. */
export const hubRadiusOf = (outer: number, ratio: number): number =>
  Math.max(0, outer * Math.min(1, ratio));

/**
 * The plot box, as the kit wrote it: the hover layer's own rect carries the area the wedges are
 * laid out inside, including the bands the title and the legend have already taken out of it. That
 * rect only exists while the hover layer is mounted and the loader is down — everything measured
 * against the ring has to say so when it is not there.
 */
export const plotAreaOf = (root: Element | null): PlotArea | null => {
  const rect = root?.querySelector(HOVER_RECT_SELECTOR);
  if (!rect) return null;
  const width = Number(rect.getAttribute("width"));
  const height = Number(rect.getAttribute("height"));
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  return {
    x: Number(rect.getAttribute("x")),
    y: Number(rect.getAttribute("y")),
    width,
    height,
  };
};

export interface PlotArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** `min(w,h)/2 − 8`: the radius the root answers inside, with no ratio in it. */
export const plotRadiusOf = (area: PlotArea): number =>
  Math.min(area.width, area.height) / 2 - 8;

/** `(min(w,h)/2 − 8) × ratio`, floored at ten — the series' own `outerRadius`. */
export const ringRadiusOf = (area: PlotArea, ratio: number): number =>
  Math.max(10, (Math.min(area.width, area.height) / 2 - 8) * ratio);

/** The middle the root and the series agree on: the centre of the plot box. */
export const centreOf = (area: PlotArea): { cx: number; cy: number } => ({
  cx: area.x + area.width / 2,
  cy: area.y + area.height / 2,
});

/** The rim the per-petal ticks are drawn out to: `outerRadius × 1.1`. */
export const tickRimOf = (outer: number): number => outer * 1.1;

/** The radius the group arcs are struck on: `outerRadius × 1.22`. */
export const bandRadiusOf = (outer: number): number => outer * 1.22;

/** The radius the outside labels sit on: `outerRadius + 14`. */
export const labelRadiusOf = (outer: number): number => outer + 14;

/** d3's convention, the same formula the kit's `pieLabelPoint` uses. */
export const pointAt = (
  cx: number,
  cy: number,
  radius: number,
  angle: number,
): { x: number; y: number } => ({
  x: cx + radius * Math.sin(angle),
  y: cy - radius * Math.cos(angle),
});

/** The equal angle each wedge is handed when the rose is on: the sweep, shared. */
export const equalAngleOf = (count: number, sweep: number): number =>
  count > 0 ? sweep / count : 0;

/** The share of the sweep a wedge would hold in a plain pie: its value over the total. */
export const valueShareOf = (value: number, total: number): number =>
  total > 0 ? (Number.isFinite(value) ? value : 0) / total : 0;

/** `Math.max(0, Math.min(cornerRadius, outerRadius / 2))` — not the ring width the comment says. */
export const clampedCornerOf = (cornerRadius: number, outer: number): number =>
  Math.max(0, Math.min(cornerRadius, outer / 2));

/** Whether a group arc is drawn the long way: `sweep > π` after the wrap. */
export const largeArcOf = (startAngle: number, endAngle: number): number => {
  const sweep = ((((endAngle - startAngle) % TWO_PI) + TWO_PI) % TWO_PI);
  return sweep > Math.PI ? 1 : 0;
};

/** How the kit's `Legend` words a slice's chip. */
export const chipNameOf = (rows: readonly RoseRow[], index: number): string =>
  String(rows[index]?.name ?? index);

/** The percentage the centre prints for a hovered wedge — a true share, whatever the wedge looks like. */
export const percentOf = (value: number, total: number): number =>
  total > 0 ? (value / total) * 100 : 0;

/** `Math.max(80, innerRadius × 1.7)`, the width of the centre's box. */
export const centerBoxWidthOf = (inner: number): number => Math.max(80, inner * 1.7);

// ── Scrapers: the DOM is the witness, never this file ────────────────────────

export const seriesGroupOf = (root: Element | null): Element | null =>
  root?.querySelector(SERIES_GROUP_SELECTOR) ?? null;

/** The middle the kit moved the petals to, out of the group's own `translate`. */
export const petalCentreOf = (root: Element | null): { cx: number; cy: number } | null => {
  const layer = root?.querySelector(PETAL_LAYER_SELECTOR);
  const found = /translate\(([-\d.]+)[,\s]+([-\d.]+)\)/u.exec(
    layer?.getAttribute("transform") ?? "",
  );
  if (!found) return null;
  return { cx: Number(found[1]), cy: Number(found[2]) };
};

export const petalPathsOf = (root: Element | null): Element[] =>
  Array.from(root?.querySelectorAll(PETAL_PATH_SELECTOR) ?? []);

/** Every radius in an arc's `d`, in the order the path strikes them. */
export const arcRadiiOf = (node: Element | null): number[] => {
  const d = node?.getAttribute("d") ?? "";
  const found: number[] = [];
  // d3 writes its arcs either way — `A 139.62 139.62 0 0 1 …` in the group arcs and
  // `A5,5,0,0,1,…` in the corner caps a rounded petal carries — so the space after the letter
  // is optional and the separators may be commas.
  const pattern = /A\s*([-\d.e+]+)[,\s]+([-\d.e+]+)/giu;
  let hit = pattern.exec(d);
  while (hit !== null) {
    const rx = Number(hit[1]);
    const ry = Number(hit[2]);
    if (Number.isFinite(rx)) found.push(rx);
    if (Number.isFinite(ry) && ry !== rx) found.push(ry);
    hit = pattern.exec(d);
  }
  return found;
};

/**
 * Every point a petal's path visits, as a distance from the middle the group was moved to.
 *
 * The petals are painted in the group's own space, so the largest of these is the petal's reach and
 * the tallest petal's is the ring itself. The path is read rather than measured because jsdom has no
 * layout engine: `M x,y` and `L x,y` carry a pair each, `A rx ry rot large sweep x,y` carries its
 * endpoint sixth, and `Z` carries nothing — which is the whole alphabet d3's arc generator emits.
 */
export const reachOf = (node: Element | null): number => {
  const d = node?.getAttribute("d") ?? "";
  let reach = 0;
  const visit = (x: number, y: number): void => {
    const distance = Math.hypot(x, y);
    if (distance > reach) reach = distance;
  };
  for (const match of d.matchAll(/([MLAZ])([^MLAZ]*)/giu)) {
    const command = (match[1] ?? "").toUpperCase();
    const numbers = (match[2] ?? "")
      .split(/[,\s]+/u)
      .filter((each) => each.length > 0)
      .map(Number)
      .filter(Number.isFinite);
    if (command === "A") {
      // rx ry rotation large-arc sweep x y — the endpoint is the sixth and seventh number.
      for (let i = 5; i + 1 < numbers.length; i += 7) {
        visit(numbers[i] ?? 0, numbers[i + 1] ?? 0);
      }
    } else if (command !== "Z") {
      for (let i = 0; i + 1 < numbers.length; i += 2) {
        visit(numbers[i] ?? 0, numbers[i + 1] ?? 0);
      }
    }
  }
  return reach;
};

/** The hub a wedge starts from — the smallest radius its path strikes. */
export const hubOf = (node: Element | null): number => {
  const radii = arcRadiiOf(node);
  return radii.length > 0 ? Math.min(...radii) : 0;
};

export const spokesOf = (root: Element | null): Element[] =>
  Array.from(root?.querySelectorAll(SPOKE_SELECTOR) ?? []);

export const tickLinesOf = (root: Element | null): Element[] =>
  Array.from(root?.querySelectorAll(TICK_LINE_SELECTOR) ?? []);

/** The label groups: each holds one leader line and the two lines of its name. */
export const labelGroupsOf = (root: Element | null): Element[] =>
  Array.from(
    root?.querySelectorAll("g[data-chart-series] > g[pointer-events='none']") ?? [],
  ).filter(
    // The tick ring is a `pointer-events: none` group of lines too; only a label carries text
    // beside its spoke, and the percent pills carry text without a spoke.
    (group) => group.querySelector("line") !== null && group.querySelector("text") !== null,
  );

/** The two lines a label group paints: the name, then the reading under it. */
export const labelLinesOf = (group: Element): string[] =>
  Array.from(group.querySelectorAll("text")).map((node) =>
    (node.textContent ?? "").trim(),
  );

/** The leader spoke a label group paints beside its two lines of text. */
export const labelSpokeOf = (group: Element): Element | null =>
  group.querySelector("line");

export const peakTextOf = (root: Element | null): string | null =>
  root?.querySelector(PEAK_TEXT_SELECTOR)?.textContent?.trim() ?? null;

/**
 * `formatSI` from `engine/scales.ts`, restated: the middle prints the total through it, so a rose
 * whose readings sum to five hundred and eighty-four and nine tenths says so to two decimals and a
 * rose past ten thousand starts abbreviating.
 */
export const siTextOf = (value: number): string => {
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);
  const trim = (n: number): string => {
    const text = n.toFixed(1);
    return text.endsWith(".0") ? text.slice(0, -2) : text;
  };
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${trim(value / 1_000)}k`;
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
};

/**
 * The kit's own `pctLabel` in `PieSeries.tsx`, restated: ten and above round to whole percent,
 * below ten keeps a single decimal, so a pill never shows the two digits its reader would not
 * parse.
 */
export const percentTextOf = (pct: number): string =>
  `${pct >= 10 ? String(Math.round(pct)) : String(Math.round(pct * 10) / 10)}%`;

/**
 * d3's own `pie()` layout, restated: the pad angle is taken off the sweep once per wedge and put
 * back as the gap, so a neighbour's mid-angles sit `pad` apart plus the average of the two wedges
 * they bracket. The kit's engine feeds this `1` per row in rose mode and the raw value in pie mode
 * (`engine/series/pie.ts`), which is exactly why a rose's mid-angles land on the sweep divided by
 * the row count however wide the gaps are, while a pie's land on the values.
 */
export const wedgeAnglesOf = (
  values: readonly number[],
  start: number,
  sweep: number,
  pad: number,
): number[] => {
  const tau = Math.PI * 2;
  const n = values.length;
  const da = Math.min(tau, Math.max(-tau, sweep));
  const p = Math.min(Math.abs(da) / Math.max(1, n), pad);
  const pa = p * (da < 0 ? -1 : 1);
  let sum = 0;
  for (const value of values) if (value > 0) sum += value;
  const k = sum > 0 ? (da - n * pa) / sum : 0;
  let a0 = start;
  return values.map((value) => {
    const a1 = a0 + (value > 0 ? value * k : 0) + pa;
    const mid = (a0 + a1) / 2;
    a0 = a1;
    return mid;
  });
};

/**
 * The arc flags and radius a painted band carries. The kit writes `A rx ry rot large sweep x y`
 * with no separators between the flags, so the two single digits after the rotation are the flags
 * and the pair before them is the radius the band was struck on.
 */
export const bandArcOf = (
  path: Element,
): { radius: number; large: number; sweep: number } | null => {
  const match =
    /A\s*([-\d.e+]+)[,\s]+([-\d.e+]+)[,\s]+([-\d.e+]+)[,\s]+([01])[,\s]+([01])/iu.exec(
    path.getAttribute("d") ?? "",
  );
  if (!match) return null;
  return {
    radius: Number(match[1]),
    large: Number(match[4]),
    sweep: Number(match[5]),
  };
};

/**
 * The angle a painted wedge actually covers, read back from the two ends of its outer arc. The
 * paths are written relative to the middle the group was moved to, so the vectors need no centre.
 */
export const arcSpanOf = (path: Element): number => {
  const d = path.getAttribute("d") ?? "";
  const far = reachOf(path);
  if (far <= 0) return 0;
  let cursor: [number, number] = [0, 0];
  let span = 0;
  for (const match of d.matchAll(/([MLAZ])([^MLAZ]*)/giu)) {
    const command = (match[1] ?? "").toUpperCase();
    const numbers = (match[2] ?? "")
      .split(/[,\s]+/u)
      .filter((each) => each.length > 0)
      .map(Number)
      .filter(Number.isFinite);
    if (command === "A") {
      for (let i = 5; i + 1 < numbers.length; i += 7) {
        const from = cursor;
        const to: [number, number] = [numbers[i] ?? 0, numbers[i + 1] ?? 0];
        cursor = to;
        // The wedge's own arc is the one whose two ends both stand on the ring; the arc closing
        // the inner edge of a holed wedge is not the span of the petal.
        if (
          Math.hypot(from[0], from[1]) > far * 0.9 &&
          Math.hypot(to[0], to[1]) > far * 0.9
        ) {
          const na = Math.hypot(from[0], from[1]);
          const nb = Math.hypot(to[0], to[1]);
          const cos = Math.max(
            -1,
            Math.min(1, (from[0] * to[0] + from[1] * to[1]) / (na * nb)),
          );
          span = Math.max(span, Math.acos(cos));
        }
      }
    } else if (command === "M" || command === "L") {
      for (let i = 0; i + 1 < numbers.length; i += 2) {
        cursor = [numbers[i] ?? 0, numbers[i + 1] ?? 0];
      }
    }
  }
  return span;
};

/** The angle a tick stands at, read back through the kit's own convention. */
export const tickAngleOf = (line: Element): number => {
  const x = Number(line.getAttribute("x2")) - Number(line.getAttribute("x1"));
  const y = Number(line.getAttribute("y2")) - Number(line.getAttribute("y1"));
  return Math.atan2(x, -y);
};

/** How far one end of a line sits from the middle the plot was drawn around. */
export const endRadiusOf = (
  line: Element,
  cx: number,
  cy: number,
  end: "start" | "end",
): number => {
  const x = Number(line.getAttribute(end === "start" ? "x1" : "x2"));
  const y = Number(line.getAttribute(end === "start" ? "y1" : "y2"));
  return Math.hypot(x - cx, y - cy);
};

export const bandPathsOf = (root: Element | null): Element[] =>
  Array.from(root?.querySelectorAll(BAND_PATH_SELECTOR) ?? []);

export const percentPillsOf = (root: Element | null): Element[] =>
  Array.from(root?.querySelectorAll(PERCENT_RECT_SELECTOR) ?? []);

export const textsOf = (root: Element | null): string[] =>
  Array.from(root?.querySelectorAll("text") ?? []).map((node) =>
    (node.textContent ?? "").trim(),
  );

/** The centre readout's three lines, or `null` when the kit refused to render it. */
export const centerReadoutOf = (
  root: Element | null,
): {
  title: string;
  value: string;
  subtitle: string;
  text: string;
  width: string;
} | null => {
  const box = root?.querySelector(CENTER_READOUT_SELECTOR);
  if (!box) return null;
  const lines = Array.from(box.querySelectorAll("div")).map((div) =>
    (div.textContent ?? "").trim(),
  );
  return {
    title: lines[0] ?? "",
    value: lines[1] ?? "",
    subtitle: lines[2] ?? "",
    text: (box.textContent ?? "").trim(),
    width: (box.getAttribute("style")?.match(/width:\s*([\d.]+)px/u) ?? [])[1] ?? "",
  };
};

export const chipsOf = (root: Element | null): HTMLButtonElement[] =>
  Array.from(root?.querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR) ?? []);

export const opacityOf = (node: Element | null | undefined): number => {
  const inline = node?.getAttribute("style") ?? "";
  const hit = /opacity:\s*([\d.]+)/u.exec(inline);
  if (hit) return Number(hit[1]);
  const attr = node?.getAttribute("opacity");
  return attr === null || attr === undefined ? 1 : Number(attr);
};

/** `#rrggbb` as the triple jsdom writes into `style` and `fill`. */
export const rgbOf = (hex: string): string => {
  const body = hex.replace("#", "");
  const full =
    body.length === 3
      ? body
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : body;
  const value = parseInt(full, 16);
  return `rgb(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255})`;
};

/** Two numbers, compared the way a reader reads them. */
export const closeTo = (actual: number, wanted: number, tolerance = 0.5): boolean =>
  Math.abs(actual - wanted) <= tolerance;

// ── The API tables ───────────────────────────────────────────────────────────
// `PropsTable` rows. These are the one place a source citation belongs, so the
// line references live here and nowhere a control prints.

export const NIGHTINGALE_ROOT_TABLE: PropDoc[] = [
  {
    name: "Chart.Svg / Chart.Canvas",
    type: "the root",
    description:
      "Both take the same children and the same props; only the painter differs. A rose in canvas mode keeps its petals, spokes, ticks and group arcs out of the document entirely — the series registers one draw function and returns nothing to the tree.",
  },
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the plot is laid out in (ChartRoot.tsx:892). The ring is sized from its shorter side, so a wide short box shrinks a rose long before it shrinks a bar chart.",
  },
  {
    name: "animation",
    type: "ChartAnimation | false",
    description:
      "Type, easing and duration, or false for none (ChartRoot.tsx:897). On a rose the type matters more than the duration: only fade animates the true petal radii.",
  },
  {
    name: "loading",
    type: "boolean | ReactNode",
    description:
      "Replaces the whole plot with a placeholder (ChartRoot.tsx:899). The rose's twelve labels, its ticks and its group arcs go with it — they are painted by the series, not by the root.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Which loader, and the only prop that decides what the reader loses (ChartRoot.tsx:2345). A skeleton is the branch that replaces the plot, so the wedges, their spokes, the ticks, the group arcs and the legend all leave the document; a spinner or a progress bar is an overlay laid on a series that keeps painting underneath, so the rose stays and the words arrive on top of it. The spinner's own word is the only string in this directory that reaches a catalogue.",
  },
  {
    name: "hoverDim",
    type: "number",
    description:
      "How far the other series step back while one is hovered (ChartRoot.tsx:908). A pie does consult it — through seriesDimStyle on its group — so unlike a dial this control does move pixels, though with one series in the chart there is nothing to step back.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The plot's accessible name (ChartRoot.tsx:903). With a Chart.Title above it the image is named by the title; this prop is what a rose without a title falls back to.",
  },
];

export const NIGHTINGALE_SERIES_TABLE: PropDoc[] = [
  {
    name: "data",
    type: "T[]",
    description:
      "The rows. Their order is the wedge order — the pie layout is built with sort disabled — and their count is what the equal angle is divided by (engine/series/pie.ts:67).",
  },
  {
    name: "valueField",
    type: "Accessor<T, number>",
    description:
      "Which member carries the reading. Defaults to the `value` field (series-utils.ts:202); a rose scales radii by it and angles ignore it entirely.",
  },
  {
    name: "categoryField",
    type: "Accessor<T, string>",
    description:
      "Which member names a wedge. Defaults to `name` (series-utils.ts:203); it words the outside label, the legend chip and the card's header.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The series name, which a rose hides: the legend expands a pie into one chip per wedge, so this word is only what the card's line and a single-chip fallback carry.",
  },
  {
    name: "id",
    type: "string",
    description:
      "The series id, and the key every one of those twelve chips hides and shows under (series-utils.ts:132 falls back to `series-${index}`).",
  },
  {
    name: "color",
    type: "ChartColor",
    description:
      "One colour for every wedge. The doc comment says labels keep the palette; they do — the spokes and the ticks are painted with the wedge colours, and the peak word is white whatever this says.",
  },
  {
    name: "colors",
    type: "ChartColor[]",
    description:
      "Per-wedge colours, cycled by index, so twelve months over a three-colour list is the same three colours four times over (PieSeries.tsx:189).",
  },
  {
    name: "innerRadius",
    type: "number",
    default: "0",
    description:
      "The hub as a share of the ring (series-utils.ts:208). In a rose it is also the floor every petal starts from: the radius is inner + (outer − inner) × value/max, so a petal at nought lands exactly on the hub, not at the middle.",
  },
  {
    name: "startAngle",
    type: "number",
    default: "0",
    description:
      "Where the first wedge begins, in radians with nought at twelve o'clock (engine/series/pie.ts:37). −π/12 puts January at the top, half a wedge's worth before it.",
  },
  {
    name: "sweepAngle",
    type: "number",
    default: "2π",
    description:
      "How far the wedges run (engine/series/pie.ts:38). Equal angles are equal shares of *this*, so a half rose still gives every month the same wedge — just a narrower one.",
  },
  {
    name: "padAngle",
    type: "number",
    default: "0",
    description:
      "The angular gap d3 leaves between wedges (engine/series/pie.ts:39). It is carved out of each wedge, and the pointer is told nothing about it: the hit test resolves by cumulative angle, so a gap still answers.",
  },
  {
    name: "cornerRadius",
    type: "number",
    default: "0",
    description:
      "Rounded wedge corners in pixels. The comment claims the clamp is half the ring width; the code clamps to half the **outer radius** (engine/series/pie.ts:40-43), which on a rose with a small hub is a far larger number than a reader would expect.",
  },
  {
    name: "nightingale",
    type: "boolean",
    default: "false",
    description:
      "The mode itself. Every datum is handed to the pie layout as a unit, so the angles come out equal and the value is spent entirely on the radius (engine/series/pie.ts:63-78).",
  },
  {
    name: "showLabels",
    type: "boolean",
    description:
      "Outside labels with a leader spoke. Its default is the mode: `pp.showLabels ?? pp.nightingale` (series-utils.ts:214), so switching a pie into a rose silently adds twelve labels, and switching it back silently takes them away.",
  },
  {
    name: "nightingaleTicks",
    type: "boolean",
    description:
      "A coloured radial tick per wedge — from that wedge's own tip out to one tenth past the ring (PieSeries.tsx:640-641). The comment says just outside the ring; a short petal's tick starts deep inside it and only its far end is outside.",
  },
  {
    name: "nightingaleBands",
    type: "{ from, to, color }[]",
    description:
      "Group arcs struck on a radius 22 percent past the ring, `from` and `to` inclusive wedge indices (PieSeries.tsx:671). Only out-of-range indices are refused; a range asked backwards is drawn the long way round, and in canvas mode a negative `to` reads a missing wedge.",
  },
  {
    name: "peakLabel",
    type: "string",
    description:
      "A bold word in the wedge with the largest value, at the midpoint between the hub and that wedge's own tip (PieSeries.tsx:695-718). The comment promises a default of PEAK; there is none — `piePeakLabel: pp.peakLabel` (series-utils.ts:217) passes it straight through, so the word has to be written.",
  },
  {
    name: "outerRadius",
    type: "number",
    default: "1",
    description:
      "The ring as a share of the plot radius, `(min(w,h)/2 − 8) × ratio` floored at ten (PieSeries.tsx:214-216). Nothing clamps it above one, and the hit test never reads it: the pointer keeps answering out to the full plot radius whatever this says.",
  },
  {
    name: "showPercentLabels",
    type: "boolean",
    default: "false",
    description:
      "Pills inside the wedges (series-utils.ts:212). The percentages are true shares of the sum, which on a rose is the one number that contradicts the picture: the angles say every month is equal.",
  },
  {
    name: "minPercentLabel",
    type: "number",
    default: "5",
    description:
      "The share below which a pill is dropped (series-utils.ts:213). On a twelve-month rose where each month is about an eighth, the default of 5 keeps them all; on the spiky set it drops every petal but one.",
  },
  {
    name: "animation",
    type: "ChartAnimation",
    description:
      "Per-series animation, which the root's clock answers to (ChartRoot.tsx:897). Mid-entrance a rose is not a rose: the sweep and radial paths are generated at the ring's full radius, so every petal reaches the rim and the differences arrive at the last frame.",
  },
  {
    name: "children",
    type: "ReactNode",
    description:
      "A string child is painted at the middle in the theme's title colour (PieSeries.tsx:722-735) — a second readout, on top of whatever Chart.PieCenter puts there.",
  },
];

export const NIGHTINGALE_CENTER_TABLE: PropDoc[] = [
  {
    name: "Chart.PieCenter",
    type: "the readout",
    description:
      "An absolutely positioned HTML box over the middle, sized `Math.max(80, innerRadius × 1.7)` (features/PieCenter.tsx:86). It renders nothing at all when the rose has no hub — `if (!pres || pres.innerRadius <= 0) return null` — so that 80 px floor only ever shows on a rose that has a hub, and a solid rose gets no readout however much is asked of it.",
  },
  {
    name: "title",
    type: "string",
    description:
      "Small caps above the figure; replaced by the hovered wedge's name while the pointer is on a petal (features/PieCenter.tsx:57).",
  },
  {
    name: "value",
    type: "string | number",
    description:
      "The figure when nothing is hovered. Left out, the readout prints the total it was handed — the sum of the readings, not the number of wedges (features/PieCenter.tsx:75).",
  },
  {
    name: "subtitle",
    type: "string",
    description:
      "The line under the figure, replaced while hovering by the percent line (features/PieCenter.tsx:78-82).",
  },
  {
    name: "valueFormatter",
    type: "(value: number) => string",
    description:
      "Applied to the default figure and to the hovered value alike; the default is the kit's own compact number (features/PieCenter.tsx:34).",
  },
  {
    name: "hoverSubtitle · render",
    type: "callbacks",
    description:
      "The percent line, and the whole body. `render` is handed `{ hovered, total }` where `total` is the sum — so a rose that prints the count of wedges has to count them itself.",
  },
];

export const NIGHTINGALE_FEATURES_TABLE: PropDoc[] = [
  {
    name: "Chart.Legend · position",
    type: '"top" | "bottom"',
    description:
      "Where the chips sit (props.ts:789). A rose's chips are one per wedge, so twelve months is twelve chips — a wide chart is a single row of them.",
  },
  {
    name: "Chart.Legend · orientation",
    type: '"horizontal" | "vertical"',
    description:
      "The row direction (props.ts:787). Vertical exists because a rose's legend is long, not because it is tall.",
  },
  {
    name: "Chart.Legend · renderEntry",
    type: "(entry) => ReactNode",
    description:
      "Each chip is a real button with the wedge colour in a circle swatch; every chip of one series carries that series' id, so clicking any one of the twelve hides all twelve petals (features/Legend.tsx:85-95).",
  },
  {
    name: "Chart.Tooltip · mode",
    type: "TooltipMode",
    description:
      "The card's shape. A rose hands it exactly one item per hover — the wedge under the pointer — with `rawX` set to the wedge's own name, so the header is the month rather than the chart title.",
  },
  {
    name: "Chart.Tooltip · itemFormat",
    type: "(value: number, name: string) => string",
    description:
      "How the one line is worded; the value it is handed is the reading, unclamped, exactly as the row holds it (ChartRoot.tsx:1707-1712).",
  },
  {
    name: "Chart.Hover",
    type: "the switch",
    description:
      "The element that raises the flag the root reads before it hit-tests anything. Without it there is no rect over the plot, no card, and no hovered readout — the centre keeps its three lines however the mouse moves.",
  },
];

// ── From the source ──────────────────────────────────────────────────────────

export interface Excerpt {
  from: string;
  filename: string;
  code: string;
}

const lines = (...entries: string[]): string =>
  entries.map((entry) => `  ${entry}`).join("\n");

const SERIES_FILE = "react/src/components/chart/react/series/PieSeries.tsx";
const ENGINE_FILE = "react/src/components/chart/engine/series/pie.ts";
const ROOT_FILE = "react/src/components/chart/react/ChartRoot.tsx";
const LEGEND_FILE = "react/src/components/chart/react/features/Legend.tsx";
const CENTER_FILE = "react/src/components/chart/react/features/PieCenter.tsx";
const UTILS_FILE = "react/src/components/chart/react/series-utils.ts";

export const NIGHTINGALE_SERIES_EXCERPTS: Excerpt[] = [
  {
    from: `${SERIES_FILE} — the ring is a share of the plot, and the labels sit fourteen pixels past a ring the pointer never hears about`,
    filename: SERIES_FILE,
    code: lines(
      "    const outerRadius =",
      "      (Math.min(area.width, area.height) / 2 - 8) *",
      "      (me.descriptor.pieOuterRadius ?? 1);",
      "    …",
      "        final.outerRadius + 14,",
    ),
  },
  {
    from: `${SERIES_FILE} — a tick starts at its own petal's tip and a group arc is struck well past the rim`,
    filename: SERIES_FILE,
    code: lines(
      "            const r0 = sl.sliceRadius + 2;",
      "            const r1 = final.outerRadius * 1.1;",
      "    …",
      "              b.from >= 0 &&",
      "              b.to >= 0 &&",
      "              b.from < final.slices.length &&",
      "              b.to < final.slices.length,",
    ),
  },
];

export const NIGHTINGALE_ENGINE_EXCERPTS: Excerpt[] = [
  {
    from: `${ENGINE_FILE} — equal angles are bought by handing the layout a unit per datum, and the value is spent on the radius instead`,
    filename: ENGINE_FILE,
    code: lines(
      "  const nightingale = input.nightingale === true;",
      "  const maxV = Math.max(0, ...items.map((d) => (Number.isFinite(d.value) ? d.value : 0)));",
      "    .value((d) => (nightingale ? 1 : d.value))",
      "    …",
      "      return innerRadius + (outerRadius - innerRadius) * t;",
    ),
  },
  {
    from: `${ENGINE_FILE} — a rose with no total has no wedges at all, and the corner clamp is the ring's, not the wedge's`,
    filename: ENGINE_FILE,
    code: lines(
      "  const sliceCorner = Math.max(",
      "    0,",
      "    Math.min(input.cornerRadius ?? 0, outerRadius / 2),",
      "  );",
      "    …",
      "  if (total <= 0) {",
      "    return {",
      "      slices: [],",
    ),
  },
];

export const NIGHTINGALE_ROOT_EXCERPTS: Excerpt[] = [
  {
    from: `${ROOT_FILE} — the answered band is the plot's, and a rose is resolved by wedge count rather than by value`,
    filename: ROOT_FILE,
    code: lines(
      "        const outer = Math.min(area.width, area.height) / 2 - 8;",
      "        if (dist > outer) return null;",
      "    …",
      "        const nightingale = s.descriptor.pieNightingale === true;",
      "        const total = nightingale",
      "          ? values.length",
    ),
  },
  {
    from: `${LEGEND_FILE} and ${CENTER_FILE} — one chip per wedge, all of them the same series, over a box nobody can click through`,
    filename: LEGEND_FILE,
    code: lines(
      "    if (d.type === \"pie\") {",
      "      const pres = ctx.piePresentations.get(d.id);",
      "      if (pres) {",
      "        return pres.slices.map((slice) => ({",
      "          id: d.id,",
    ),
  },
  {
    from: `${CENTER_FILE} and ${UTILS_FILE} — the readout's box, and the four props the rose adds to a pie`,
    filename: CENTER_FILE,
    code: lines(
      "  const boxW = Math.max(80, pres.innerRadius * 1.7);",
      "    …",
      "      pieNightingale: pp.nightingale ?? false,",
      "      pieShowLabels: pp.showLabels ?? pp.nightingale ?? false,",
    ),
  },
];

// ── Internationalization ─────────────────────────────────────────────────────

export const NIGHTINGALE_TRANSLATED_BY_CALLER: readonly string[] = [
  "Everything a rose puts in words is the caller's own text, so everything a reader can actually read here is the caller's to translate.",
  "The title, the subtitle, the twelve wedge names, the readings, the peak word, the group arcs and the three lines of the centre all come from props; nothing in the chart directory looks a translation function up.",
];

export const NIGHTINGALE_ENGLISH_ONLY: readonly string[] = [
  "The only string the kit writes itself in this chart is the loading spinner's word, and it does come from a catalogue: kit.spinner.loading is Loading in English and Wird geladen in German.",
  "The percentage line under a hovered wedge is the kit's own — `${Math.round(h.percent)}% of total` in features/PieCenter.tsx — with no catalogue key behind it, so a German page shows an English percent line unless the caller replaces it through hoverSubtitle.",
  "The peak word is not a default at all: the comment promises PEAK, and the kit hands over whatever the caller typed, which is why this page asks for it rather than assuming it.",
];

export const NIGHTINGALE_NEVER_IN_CATALOG: readonly string[] = [
  "There is no key in either catalogue for a rose, a petal, a wedge or a peak: searching the English catalogue for them returns nothing, because none of these words exist in the kit's own vocabulary.",
  "Siblings elsewhere in the kit do translate — the task board, the network graph and the gantt each carry a namespace of their own in both catalogues — which is what makes this directory's silence a decision rather than an oversight.",
];

// ── The panel hint and the readouts under the stage ──────────────────────────

export const HINT_LEAD =
  "Every wedge below is the same angle; only its distance from the middle carries a number.";
export const HINT_PETALS =
  "The petal readout counts the wedges and reads each one's reach off its own path, against the ring the engine computed.";
export const HINT_ANGLES =
  "The angle readout compares the wedge angles with the shares the values would have earned, which is the whole argument of this chart.";
export const HINT_LABELS =
  "The label readout counts the outside names, their values and the leader spokes that tie them to a petal.";
export const HINT_DECOR =
  "The decoration readout reports the ticks, the group arcs that survived their own bounds and the peak word.";
export const HINT_CENTER =
  "The centre readout quotes the three lines the kit painted and the width it gave the box.";
export const HINT_LEGEND =
  "The legend readout counts the chips and says what one chip does to the rest.";
export const HINT_POINTER =
  "The pointer readout quotes what the hit test answered at the radius and angle it was aimed at.";
export const HINT_LOADING =
  "Which loader was asked for decides what the reader loses: a skeleton takes the petals, their names, the ticks, the arcs and the legend out of the document altogether, while a spinner or a progress bar is laid over the picture the series paints underneath.";

export const HINT_MOTION =
  "The entrance is the reason the petals and the picture can disagree: grow and wipe round cut every wedge at the ring's full radius and reveal it by angle, and radial grows the whole rose at one radius, so no arrival shows a petal's depth — and the settled picture is cut by the same generator, which is why only the fade entrance paints a rose whose petals carry their readings.";

export const HINT_ENTRANCE =
  "The entrance readout says what the petals looked like while the chart was still growing.";

export const HINT_CENTER_HIDDEN =
  "The middle was switched off, which is the only way a rose with a hub has no readout: the component itself refuses to paint one when there is no hub to write into.";

export const HINT_SOLID_ROSE =
  "With no hub the readout gives up entirely, so the middle of this rose says nothing whatever the readings add up to — and every petal still starts at the exact centre.";

/** The words the stage prints when the kit painted nothing. */
export const NOTHING_PAINTED =
  "no wedges in the document — the engine returned an empty slice list and the root never asks a pie whether it is empty";
