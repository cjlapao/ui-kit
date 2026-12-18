/**
 * Everything the Gauge playground, its stage and its tests agree on: the readings the dial is
 * handed, the zone sets it is painted with, the words the stage writes back after reading the
 * DOM, the prop tables and the source excerpts the page prints.
 *
 * Two rules hold the file honest. Nothing here cites a line number — a reader follows a claim
 * by opening the file, not by following a coordinate. And every number a test asserts is a
 * number the kit itself produced in jsdom, read out of the paths it painted, compared against
 * the arithmetic this file restates from `engine/series/gauge.ts` rather than against a model
 * of what a gauge is supposed to look like.
 */
import type { PropDoc } from "../../shared/A11ySections";

// ── Stage wiring ─────────────────────────────────────────────────────────────

export const STAGE_ATTR = "data-gauge-stage";

/** The read-back lines under the chart, one per aspect the tests pin. */
export const PLOT_REPORT_ATTR = "data-gauge-plot-report";
export const ARC_REPORT_ATTR = "data-gauge-arc-report";
export const ZONES_REPORT_ATTR = "data-gauge-zones-report";
export const TICKS_REPORT_ATTR = "data-gauge-ticks-report";
export const TARGET_REPORT_ATTR = "data-gauge-target-report";
export const CENTER_REPORT_ATTR = "data-gauge-center-report";
export const LEGEND_REPORT_ATTR = "data-gauge-legend-report";
export const POINTER_REPORT_ATTR = "data-gauge-pointer-report";
export const PANEL_HINT_ATTR = "data-gauge-panel-hint";

/** The plot element, whichever renderer is painting. */
export const PLOT_SELECTOR = "svg[role='img'], canvas[role='img']";
/** The one group the series wraps itself in, ticks and target included. */
export const SERIES_GROUP_SELECTOR = "g[data-chart-series]";
/** The inner group that is moved to the middle: the track and the coloured band live here. */
export const ARC_LAYER_SELECTOR = "g[data-chart-series] > g[transform]";
/** Tick marks, which are siblings of the moved group rather than children of it. */
export const TICK_LINE_SELECTOR = "g[data-chart-series] > line";
/** The target dot, and the only circle the series paints. */
export const TARGET_DOT_SELECTOR = "g[data-chart-series] > g > circle";
/** The words beside the dot, in the same wrapper as the dot itself. */
export const TARGET_TEXT_SELECTOR = "g[data-chart-series] > g > text";
/** What `loading` puts in the chart's place. */
export const SKELETON_SELECTOR = "[data-chart-loading='skeleton']";
/** The legend chip, which reports whether the reading is showing. */
export const LEGEND_BUTTON_SELECTOR = "button[aria-pressed]";
/** The card the pointer raises over the arc. */
export const CARD_SELECTOR = "[data-chart-feature='tooltip']";
/** The invisible rect the svg painter puts over the plot to catch the pointer. */
export const HOVER_RECT_SELECTOR = "rect[fill='transparent']";
/** The centre readout, which is an HTML overlay rather than part of the image. */
export const CENTER_SELECTOR = '[style*="translate(-50%, -50%)"]';

// ── The words the stage and its tests share ──────────────────────────────────

export const CHART_TITLE = "Release freeze guardrail";
export const STAGE_ARIA_LABEL = "Gauge playground stage";
export const GAUGE_NAME = "Burn rate";
export const CENTER_TITLE = "Current reading";
export const CENTER_SUBTITLE = "of the span on the dial";
export const TARGET_LABEL = "Freeze line";
/** What the engine paints where no zone covers the span, taken from its own constant. */
export const FALLBACK_HEX = "#e5e7eb";
/** The first entry of the kit's series palette, which is what an unknown tone becomes. */
export const PALETTE_FIRST = "#8b5cf6";

/**
 * The line under the title. It says where the figures came from, because a dial with one
 * number on it is the easiest chart in the kit to mistake for a live one.
 */
export const subtitleFor = (reading: GaugeReading, painted: "svg" | "canvas"): string =>
  `${written(reading)} — ${
    painted === "canvas"
      ? "the canvas painter keeps no paths in the document, so the claims under the chart read nothing"
      : "every claim under the chart is read out of the paths the kit painted just now"
  }`;

/** How the stage writes the reading it was handed, in words a reader can check. */
export const written = (reading: GaugeReading): string =>
  Number.isFinite(reading.value)
    ? `${reading.value} on a span of ${reading.min} to ${reading.max}`
    : `not a number at all, on a span of ${reading.min} to ${reading.max}`;

// ── The readings the dial can be handed ──────────────────────────────────────

export interface GaugeReading {
  value: number;
  min: number;
  max: number;
}

/**
 * The five spans the playground offers. Each is one object, printed verbatim by the Code view
 * and handed to the very same element, so the number on the dial and the number in the snippet
 * cannot come apart. `flat` is there because a span whose ends are the same number is the one
 * reading the engine refuses to do any arithmetic on, and `floor` because a reading below the
 * floor is quietly raised to it rather than refused.
 */
export const READINGS: Record<string, GaugeReading> = {
  kit: { value: 62, min: 0, max: 100 },
  full: { value: 100, min: 0, max: 100 },
  floor: { value: -12, min: 0, max: 100 },
  flat: { value: 40, min: 40, max: 40 },
  co2: { value: 422.8, min: 280, max: 450 },
};

export const READING_IDS: readonly string[] = [
  "kit",
  "full",
  "floor",
  "flat",
  "co2",
];

/** What the `not a number` lever puts in the reading's place. */
export const NAN_VALUE = Number.NaN;

// ── The zone sets ────────────────────────────────────────────────────────────

export interface GaugeZone {
  from: number;
  to: number;
  color: string;
}

/**
 * Seven answers to `zones`, none of them generated. `gap` leaves two stretches nobody covers,
 * `single` one stretch on either side, and both are how the kit's own grey gets onto the dial.
 * `broken` is the set a reader might type: one band whose ends are the wrong way round, one
 * whose floor is not a number, and one that sits wholly outside the span.
 */
export const ZONE_SETS: Record<string, GaugeZone[]> = {
  ramp: [
    { from: 0, to: 70, color: "#10b981" },
    { from: 70, to: 88, color: "#f59e0b" },
    { from: 88, to: 100, color: "#ef4444" },
  ],
  gap: [
    { from: 20, to: 45, color: "#10b981" },
    { from: 65, to: 80, color: "#f59e0b" },
  ],
  single: [{ from: 30, to: 70, color: "#f97316" }],
  co2: [
    { from: 280, to: 380, color: "#10b981" },
    { from: 380, to: 420, color: "#fbbf24" },
    { from: 420, to: 450, color: "#ef4444" },
  ],
  overlap: [
    { from: 10, to: 60, color: "#10b981" },
    { from: 40, to: 90, color: "#f59e0b" },
  ],
  broken: [
    { from: 90, to: 40, color: "#10b981" },
    { from: Number.NaN, to: 60, color: "#f59e0b" },
    { from: 200, to: 300, color: "#ef4444" },
  ],
  none: [],
};

export const ZONE_SET_IDS: readonly string[] = [
  "ramp",
  "gap",
  "single",
  "co2",
  "overlap",
  "broken",
  "none",
];

/** A value sitting in the uncovered stretch of `gap`, for the grey to be aimed at. */
export const GAP_VALUE = 55;

/** Where the two bands of `overlap` disagree, so the later one can be caught painting over it. */
export const OVERLAP_VALUE = 50;

// ── The tick rails ───────────────────────────────────────────────────────────

export interface GaugeTickOptions {
  count?: number;
  majorEvery?: number;
  length?: number;
}

/**
 * The five answers to `ticks`. Absent is the important one: the prop is an object, and an
 * absent object means the engine produces no tick marks at all, so `off` prints nothing on
 * purpose. The printed keys are exactly the keys this table holds — the kit's own answers for
 * the keys left out are filled in by `tickShape`, which is also what the stage paints with.
 */
export const TICK_SETTINGS: Record<string, GaugeTickOptions | null> = {
  off: null,
  kit: { count: 20 },
  coarse: { count: 8 },
  dense: { count: 40, majorEvery: 5, length: 9 },
  sparse: { count: 20, majorEvery: 10, length: 4 },
};

export const TICK_SET_IDS: readonly string[] = [
  "off",
  "kit",
  "coarse",
  "dense",
  "sparse",
];

/** The kit's own answers for the keys a caller leaves out. */
export const TICK_DEFAULTS = { count: 20, majorEvery: 5, length: 8 } as const;

/** The rail a caller asked for, with the kit's own answers filled in. */
export const tickShape = (settings: GaugeTickOptions | null): Required<GaugeTickOptions> => ({
  count: settings?.count ?? TICK_DEFAULTS.count,
  majorEvery: settings?.majorEvery ?? TICK_DEFAULTS.majorEvery,
  length: settings?.length ?? TICK_DEFAULTS.length,
});

/**
 * The attribute value the Code view prints, from the keys this file holds.
 *
 * The object reaches JSX inside a second pair of braces — `ticks={{ count: 20 }}` — so
 * this returns them. A single pair would print `ticks={ count: 20 }`, which is not a
 * prop at all: the reader copying the snippet gets a parse error, and the rail they can
 * see on the stage would not exist in the code they are handed.
 */
export const tickLiteral = (settings: GaugeTickOptions): string => {
  const parts: string[] = [];
  if (settings.count !== undefined) parts.push(`count: ${settings.count}`);
  if (settings.majorEvery !== undefined) parts.push(`majorEvery: ${settings.majorEvery}`);
  if (settings.length !== undefined) parts.push(`length: ${settings.length}`);
  return `{{ ${parts.join(", ")} }}`;
};

// ── The sweep and the start ──────────────────────────────────────────────────

export interface AngleOption {
  /** What the Code view prints between the braces. */
  expr: string;
  /** What the stage paints with. */
  value: number;
}

/**
 * `arcSpan` is a sweep in radians, so the Code view prints the expression rather than a decimal:
 * nobody types `4.71238898038469` into a dial. `sliver` is below the engine's own floor and is
 * the way to watch that floor clamp something.
 */
export const ARC_SPANS: Record<string, AngleOption> = {
  kit: { expr: "1.5 * Math.PI", value: 1.5 * Math.PI },
  half: { expr: "Math.PI", value: Math.PI },
  full: { expr: "Math.PI * 2", value: Math.PI * 2 },
  sliver: { expr: "0.02", value: 0.02 },
};

export const ARC_SPAN_IDS: readonly string[] = ["kit", "half", "full", "sliver"];

/** The sweep the engine settles on when the prop is absent. */
export const ARC_SPAN_DEFAULT = 1.5 * Math.PI;

/** `startAngle` options; `kit` is the absent prop, whose gap the engine centres itself. */
export const START_ANGLES: Record<string, AngleOption | null> = {
  kit: null,
  bottom: { expr: "Math.PI", value: Math.PI },
  top: { expr: "0", value: 0 },
};

export const START_ANGLE_IDS: readonly string[] = ["kit", "bottom", "top"];

// ── The hole, and the colour nobody paints with ──────────────────────────────

/** The donut cutout, as the ratio the engine reads. `flat` is the one that leaves no ring. */
export const HOLES: Record<string, number> = {
  kit: 0.78,
  thin: 0.9,
  wide: 0.6,
  none: 0,
  flat: 1,
};

export const HOLE_IDS: readonly string[] = ["kit", "thin", "wide", "none", "flat"];

/** The cutout the engine assumes when the prop is absent. */
export const HOLE_DEFAULT = 0.78;

/**
 * `color` is a tone the theme either knows or does not. `unknown` is a name from nobody's table,
 * and `literal` is a colour no zone set uses, so a fill carrying either of them would be a bug
 * rather than a coincidence.
 */
export const COLOR_MODES: Record<string, string> = {
  kit: "",
  tone: "fuchsia",
  unknown: "chartreuse",
  literal: "#7c3aed",
};

export const COLOR_MODE_IDS: readonly string[] = ["kit", "tone", "unknown", "literal"];

/** The tone name that resolves, and the hex the theme holds for it. */
export const TONE_NAME = "fuchsia";
export const TONE_HEX = "#d946ef";
/** The colour a real target marker is painted with, whatever `color` says. */
export const TARGET_HEX = "#ef4444";

// ── The engine's arithmetic, restated ────────────────────────────────────────

/** The engine splits every covered stretch into this many sub-segments. */
export const ZONE_SUBDIVISIONS = 16;

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

/** The sweep, clamped into the range the engine allows. */
export const spanOf = (arcSpan?: number): number =>
  Math.max(0.05, Math.min(Math.PI * 2, arcSpan ?? ARC_SPAN_DEFAULT));

/** Where the sweep starts, which is the gap's left edge when nobody named a start. */
export const startOf = (sweep: number, startAngle?: number): number =>
  startAngle ?? Math.PI + (Math.PI * 2 - sweep) / 2;

/** Whether the engine will do arithmetic on this span at all. */
export const spanUsable = (min: number, max: number): boolean =>
  Number.isFinite(min) && Number.isFinite(max) && max - min > 0;

/** The reading, raised to the floor and pressed under the ceiling, or the floor itself. */
export const clampedValueOf = (reading: GaugeReading): number =>
  spanUsable(reading.min, reading.max)
    ? Math.max(
        reading.min,
        Math.min(reading.max, Number.isFinite(reading.value) ? reading.value : reading.min),
      )
    : reading.min;

/** How far along the sweep the reading sits, once the span has been decided. */
export const fractionOf = (reading: GaugeReading): number => {
  const span = reading.max - reading.min;
  if (!spanUsable(reading.min, reading.max)) return 0;
  return clamp01((clampedValueOf(reading) - reading.min) / span);
};

/** Where a value lands on the sweep, in the kit's own angle space. */
export const angleFor = (
  value: number,
  reading: GaugeReading,
  sweep: number,
  start: number,
): number => {
  const span = reading.max - reading.min;
  if (!spanUsable(reading.min, reading.max)) return start;
  return start + sweep * clamp01((value - reading.min) / span);
};

/** A point at a radius and an angle, the way the kit's own `gaugePoint` puts one down. */
export const gaugePointOf = (
  cx: number,
  cy: number,
  radius: number,
  angle: number,
): { x: number; y: number } => ({
  x: cx + radius * Math.sin(angle),
  y: cy - radius * Math.cos(angle),
});

/** The hole, from the rim and the ratio, with the clamps the engine puts on both. */
export const innerRadiusOf = (outerRadius: number, ratio: number): number =>
  Math.max(0, outerRadius * Math.min(1, ratio));

/** `#rrggbb` → three channels, the way the engine reads one. */
const channels = (color: string): [number, number, number] => {
  let body = color.replace("#", "");
  if (body.length === 3) {
    body = body
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  return [
    parseInt(body.slice(0, 2), 16),
    parseInt(body.slice(2, 4), 16),
    parseInt(body.slice(4, 6), 16),
  ];
};

/** The engine's blend, which rounds each channel and writes two digits apiece. */
export const lerpHex = (a: string, b: string, t: number): string => {
  const pa = channels(a);
  const pb = channels(b);
  const mixed = pa.map((av, i) => Math.round(av + (pb[i] - av) * t));
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

export interface CoverageRun {
  from: number;
  to: number;
  color: string;
}

/**
 * Zones → the stretches the dial is painted with, one by one, gaps and all. The zones are
 * filtered, clamped into the span, filtered again and sorted by their floor; whatever is left
 * over, and whatever nobody covered, becomes a run of the kit's own grey.
 */
export const coverageOf = (zones: GaugeZone[], reading: GaugeReading): CoverageRun[] => {
  const usable = spanUsable(reading.min, reading.max);
  const kept = (usable ? zones : [])
    .filter((zone) => Number.isFinite(zone.from) && Number.isFinite(zone.to) && zone.to > zone.from)
    .map((zone) => ({
      from: Math.max(reading.min, zone.from),
      to: Math.min(reading.max, zone.to),
      color: zone.color,
    }))
    .filter((zone) => zone.to > zone.from)
    .sort((a, b) => a.from - b.from);

  const runs: CoverageRun[] = [];
  let cursor = reading.min;
  for (const zone of kept) {
    if (zone.from > cursor) runs.push({ from: cursor, to: zone.from, color: FALLBACK_HEX });
    runs.push({ from: zone.from, to: zone.to, color: zone.color });
    cursor = Math.max(cursor, zone.to);
  }
  if (cursor < reading.max) runs.push({ from: cursor, to: reading.max, color: FALLBACK_HEX });
  if (runs.length === 0) runs.push({ from: reading.min, to: reading.max, color: FALLBACK_HEX });
  return runs;
};

/**
 * The fill of every painted segment, in the order they are painted. A run whose neighbour is
 * another zone is blended across its own whole width rather than at the boundary, and only
 * towards the zone that follows it: a run with a follower ends on its own colour and opens on
 * nearly that follower's, and a run with only a predecessor opens on the predecessor.
 */
export const segmentColorsOf = (zones: GaugeZone[], reading: GaugeReading): string[] => {
  const runs = coverageOf(zones, reading);
  const out: string[] = [];
  runs.forEach((run, index) => {
    const grey = run.color === FALLBACK_HEX;
    const before =
      index > 0 && runs[index - 1].color !== FALLBACK_HEX ? runs[index - 1].color : null;
    const after =
      index < runs.length - 1 && runs[index + 1].color !== FALLBACK_HEX
        ? runs[index + 1].color
        : null;
    for (let i = 0; i < ZONE_SUBDIVISIONS; i++) {
      let color = run.color;
      if (!grey && after !== null) {
        color = lerpHex(run.color, after, 1 - (i + 1) / ZONE_SUBDIVISIONS);
      } else if (!grey && before !== null) {
        color = lerpHex(before, run.color, i / ZONE_SUBDIVISIONS);
      }
      out.push(color);
    }
  });
  return out;
};

/** How many segments the dial should be painted with. */
export const segmentCountOf = (zones: GaugeZone[], reading: GaugeReading): number =>
  coverageOf(zones, reading).length * ZONE_SUBDIVISIONS;

/** The tick marks, at the angles the engine puts them at. None at all without the object. */
export const ticksOf = (
  settings: GaugeTickOptions | null,
  reading: GaugeReading,
  sweep: number,
  start: number,
): { angle: number; major: boolean }[] => {
  if (!settings || !spanUsable(reading.min, reading.max)) return [];
  const shape = tickShape(settings);
  const out: { angle: number; major: boolean }[] = [];
  for (let i = 0; i <= shape.count; i++) {
    out.push({
      angle: start + sweep * (i / shape.count),
      major: i % shape.majorEvery === 0,
    });
  }
  return out;
};

/** Whether the grey band that stands for the rest of the span should be in the document. */
export const trackExpected = (reading: GaugeReading): boolean => fractionOf(reading) < 1;

/** The kit's own compact number, which is what the centre readout writes a figure with. */
export const siOf = (value: number): string => {
  if (!Number.isFinite(value)) return String(value);
  const abs = Math.abs(value);
  const trim = (n: number): string => {
    const fixed = n.toFixed(1);
    return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed;
  };
  if (abs >= 1_000_000_000) return `${trim(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${trim(value / 1_000)}k`;
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 100) / 100);
};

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

/** Every point the path puts its pen down at, in the order it puts them down. */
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

/** A segment's rim and its hole, out of the two arcs that close it. */
export function radiiOf(
  path: Element | null,
): { outer: number; inner: number } | null {
  const radii = arcRadii(path);
  if (radii.length < 2) return null;
  return { outer: radii[0], inner: radii[radii.length - 1] };
}

/** The middle the kit moved the band to, out of the group's own transform. */
export function centreOf(layer: Element | null): { cx: number; cy: number } | null {
  const written = layer?.getAttribute("transform") ?? "";
  const match = /translate\(\s*([-\d.eE]+)\s*,\s*([-\d.eE]+)\s*\)/.exec(written);
  if (!match) return null;
  return { cx: Number(match[1]), cy: Number(match[2]) };
}

/** An angle in the kit's own space: nought at twelve o'clock, growing clockwise. */
export function kitAngleOf(
  cx: number,
  cy: number,
  point: { x: number; y: number },
): number {
  let angle = Math.atan2(point.x - cx, -(point.y - cy));
  while (angle < 0) angle += Math.PI * 2;
  while (angle >= Math.PI * 2) angle -= Math.PI * 2;
  return angle;
}

/** Where the painted band begins and ends, off the first segment's first pen-down and the last one's last. */
export function bandOf(
  paths: Element[],
  cx: number,
  cy: number,
): { start: number; end: number; sweep: number } | null {
  const first = paths[0];
  const last = paths[paths.length - 1];
  if (!first || !last) return null;
  const [opening] = pointsOf(first);
  const closing = pointsOf(last).pop();
  if (!opening || !closing) return null;
  const start = kitAngleOf(cx, cy, opening);
  let end = kitAngleOf(cx, cy, closing);
  while (end < start) end += Math.PI * 2;
  return { start, end, sweep: end - start };
}

/** The one group the series painted, if it painted anything. */
export function seriesGroupOf(root: Element | null): Element | null {
  return root?.querySelector(SERIES_GROUP_SELECTOR) ?? null;
}

/** The moved group holding the track and the coloured band. */
export function arcLayerOf(root: Element | null): Element | null {
  return root?.querySelector(ARC_LAYER_SELECTOR) ?? null;
}

/** The paths inside the moved group: the grey band first, then every coloured segment. */
export function arcPaths(layer: Element | null): Element[] {
  return Array.from(layer?.children ?? []).filter(
    (node) => node.tagName.toLowerCase() === "path",
  );
}

/**
 * The one attribute telling the stand-in from a coloured segment: the stand-in is the only
 * path in the group painted faint, the colours are painted at full strength.
 */
export const TRACK_OPACITY = "0.35";

/** The grey stand-in for the part of the span the reading has not reached, if it was made. */
export function trackPathOf(layer: Element | null): Element | null {
  return (
    arcPaths(layer).find(
      (path) => path.getAttribute("opacity") === TRACK_OPACITY,
    ) ?? null
  );
}

/** The coloured segments, in painting order, with the stand-in left out. */
export function segmentPathsOf(layer: Element | null): Element[] {
  return arcPaths(layer).filter(
    (path) => path.getAttribute("opacity") !== TRACK_OPACITY,
  );
}

/** Every fill the band was painted with, in painting order. */
export function fillsOf(paths: Element[]): string[] {
  return paths.map((path) => path.getAttribute("fill") ?? "");
}

/** The tick marks, which live outside the moved group because they are drawn in absolute coordinates. */
export function tickLinesOf(root: Element | null): Element[] {
  return Array.from(root?.querySelectorAll(TICK_LINE_SELECTOR) ?? []);
}

/** How far each end of one tick sits from the middle. */
export function tickRadii(
  line: Element,
  cx: number,
  cy: number,
): { near: number; far: number } | null {
  const x1 = Number(line.getAttribute("x1"));
  const y1 = Number(line.getAttribute("y1"));
  const x2 = Number(line.getAttribute("x2"));
  const y2 = Number(line.getAttribute("y2"));
  if (![x1, y1, x2, y2].every((value) => Number.isFinite(value))) return null;
  return {
    near: Math.hypot(x1 - cx, y1 - cy),
    far: Math.hypot(x2 - cx, y2 - cy),
  };
}

/** The angle a tick stands at, in the kit's own space. */
export function tickAngleOf(line: Element, cx: number, cy: number): number | null {
  const x1 = Number(line.getAttribute("x1"));
  const y1 = Number(line.getAttribute("y1"));
  if (!Number.isFinite(x1) || !Number.isFinite(y1)) return null;
  return kitAngleOf(cx, cy, { x: x1, y: y1 });
}

/** The dot the target is painted as, if the target was painted at all. */
export function targetDotOf(root: Element | null): Element | null {
  return root?.querySelector(TARGET_DOT_SELECTOR) ?? null;
}

/** The words beside the dot, which only exist when the caller gave the target a label. */
export function targetTextOf(root: Element | null): Element | null {
  return root?.querySelector(TARGET_TEXT_SELECTOR) ?? null;
}

export interface CenterReadout {
  present: boolean;
  title: string;
  value: string;
  subtitle: string;
  boxWidth: string;
  insideImage: boolean;
}

/** The three lines of the centre, the box it was allowed, and which element it stands inside. */
export function centerReadout(root: Element | null): CenterReadout {
  const box = root?.querySelector<HTMLElement>(CENTER_SELECTOR) ?? null;
  if (!box) {
    return {
      present: false,
      title: "",
      value: "",
      subtitle: "",
      boxWidth: "",
      insideImage: false,
    };
  }
  const lines = Array.from(box.children).map((node) => (node.textContent ?? "").trim());
  const image = box.closest("svg, canvas");
  return {
    present: true,
    title: lines[0] ?? "",
    value: lines[1] ?? "",
    subtitle: lines[2] ?? "",
    boxWidth: box.getAttribute("style")?.match(/width:\s*([-\d.]+)px/)?.[1] ?? "",
    insideImage: image !== null,
  };
}

/** The colour the chip's swatch is painted with, whichever shape the legend gave this series. */
export function swatchOf(button: Element | null): { shape: string; color: string } {
  const svg = button?.querySelector("svg") ?? null;
  const line = svg?.querySelector("line") ?? null;
  const rect = svg?.querySelector("rect") ?? null;
  const circle = svg?.querySelector("circle") ?? null;
  if (rect) return { shape: "patch", color: rect.getAttribute("fill") ?? "" };
  if (line) {
    return {
      shape: "line",
      color: line.getAttribute("stroke") ?? circle?.getAttribute("fill") ?? "",
    };
  }
  if (circle) return { shape: "dot", color: circle.getAttribute("fill") ?? "" };
  return { shape: "nothing", color: "" };
}

// ── The API tables the page prints ───────────────────────────────────────────

export const GAUGE_ROOT_TABLE: PropDoc[] = [
  {
    name: "Chart.Svg / Chart.Canvas",
    type: "component",
    description:
      "The painter. A gauge registers a canvas draw function and returns nothing to the document when the canvas painter is asked for, so switching painters empties the tree of the band, the segments, the ticks and the dot while the chips and the centre readout — being HTML — stay.",
  },
  {
    name: "height",
    type: "number",
    default: "400",
    description:
      "The box the dial is cut out of, and the only one of its sides that matters: the rim is half the shorter side less a margin, so a wider box buys nothing once the height is the short side. In a document without layout the shorter side comes from the kit's own fallback width instead.",
  },
  {
    name: "animation",
    type: "ChartAnimation | false",
    description:
      "The entrance. Each coloured segment sweeps a fraction of its own width, so a half-finished gauge is the whole band drawn thin rather than a band drawn partway round. With `false` the kit skips the clock entirely, which is the honest way to inspect any measurement.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Asks for the built-in loader. A gauge is never empty on its own — the root's emptiness test excuses this one series kind — so this is the only way to see this chart without its dial.",
  },
  {
    name: "loaderType",
    type: '"skeleton" | "spinner" | "progress"',
    default: '"skeleton"',
    description:
      "Which of the three loading answers the chart gets, and the only one of them that speaks a translated word. Under the skeleton kind the band, the ticks, the dot, the chip and the centre all leave the document.",
  },
  {
    name: "hoverDim",
    type: "number",
    default: "1",
    description:
      "How faint the other series go while one is under the pointer. A gauge has one series, and the dimming is applied by the series kinds that read it from the context: this one reads the context for the painter, the box, the clock and the theme only, so the prop arrives and is never looked at.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The name put on the image the chart is, and it is read only when the chart has no title. A gauge with a title ignores this prop whatever it says.",
  },
  {
    name: "error",
    type: "boolean | ReactNode",
    description:
      "Swaps the chart for a line saying it failed to render. Nobody asks the chart itself for that word: a gauge whose span has no width left in it, whose reading is not a number, or whose zones are all refused still paints a dial, so the error state is the caller's to raise.",
  },
];

export const GAUGE_SERIES_TABLE: PropDoc[] = [
  {
    name: "value",
    type: "number",
    description:
      "The reading. Raised to the floor and pressed under the ceiling before anything is drawn, and replaced by the floor when it is not a number — the number itself is kept for the centre readout and the card, which is how a broken reading still gets quoted.",
  },
  {
    name: "min",
    type: "number",
    default: "0",
    description:
      "The floor of the span. With `max` it decides whether the engine will do arithmetic at all: two equal ends, or an end that is not a number, and the fraction, the ticks and the target are all simply not produced.",
  },
  {
    name: "max",
    type: "number",
    default: "100",
    description:
      "The ceiling of the span, and the figure the centre readout writes when it was given no value of its own — the ceiling, not the reading, which is the single most surprising thing about this chart.",
  },
  {
    name: "name",
    type: "string",
    description:
      "The word on the legend chip, on the card's line, and on the centre's top line while the pointer is on the dial. Without one the chip carries the id, which without one is the series' position.",
  },
  {
    name: "id",
    type: "string",
    default: "`series-${index}`",
    description:
      "The name on the group the band is wrapped in, and the key the centre readout is registered under. Two gauges sharing one id are hidden together and overwrite each other's readout.",
  },
  {
    name: "color",
    type: "ChartColor",
    default: "the palette entry for its place",
    description:
      "Says the truth about itself badly: the doc comment calls it the fallback colour for an uncovered span, and it is not — the uncovered grey is a constant in the engine. What this prop really reaches is the legend swatch, the card's line and the centre's figure while the pointer is on the band. An unknown tone is not an error either: the palette entry for the series' place is used, so a mistyped name paints a colour nobody chose.",
  },
  {
    name: "arcSpan",
    type: "number",
    default: "1.5 * Math.PI",
    description:
      "The sweep in radians, clamped into a minimum of a twentieth of a turn and a maximum of a whole one. The gap left over is centred at six o'clock unless `startAngle` says otherwise, so asking for a full turn leaves the band's ends meeting below the centre.",
  },
  {
    name: "startAngle",
    type: "number",
    default: "centred at six o'clock",
    description:
      "Where the sweep begins, in the kit's convention of nought at twelve o'clock and growing clockwise. Asking for the top of the circle is not the same as asking for the bottom and getting half of it: the band runs clockwise from wherever it was put.",
  },
  {
    name: "innerRadius",
    type: "number",
    default: "0.78",
    description:
      "The hole, as a ratio of the rim, held under one so the ring always has something to be. At zero the centre readout unmounts itself, because it asks the geometry for a hole before deciding whether it has anywhere to stand. At one the band has no thickness: the segments are still painted and still catch the pointer.",
  },
  {
    name: "zones",
    type: "Array<{ from: number; to: number; color: string }>",
    description:
      "Colour stops in value space. Each covered stretch is split into sixteen segments, and a stretch with another zone after it is blended across its own whole width towards that follower — so a wide band does not stay flat, it arrives at its own colour only at its own end. A stretch nobody covered, and any zone whose ends are equal, reversed or not numbers, becomes the grey.",
  },
  {
    name: "ticks",
    type: "GaugeTicksOptions",
    description:
      "The rail outside the band, and the reason the band is smaller than the box: the rim is drawn inside a margin wide enough for the longest rail, whether or not one was asked for. An absent object means no marks at all; a present one means count plus one of them, the first and the last standing on the ends of the sweep. The count is floored to a whole number and held at one or above, so a rail asked for in fractions still gets two marks.",
  },
  {
    name: "target",
    type: "number",
    description:
      "The dot at a value, sitting at the middle of the band's thickness rather than on its rim. A value outside the span is not refused: it is clamped onto the sweep, so a target far above the ceiling lands beside the reading's own end of the arc.",
  },
  {
    name: "targetLabel",
    type: "string",
    description:
      "The words outside the rim beside the dot. An empty string prints nothing, so a target given no label at all is a dot standing alone.",
  },
  {
    name: "animation",
    type: "ChartAnimation",
    description:
      "The entrance for this series. Only `duration` and `easing` reach the dial: the kind is read out of the root's answer and this series never asks for it, so naming a shape for the entrance changes what the snippet says and not what grows.",
  },
];

export const GAUGE_CENTER_TABLE: PropDoc[] = [
  {
    name: "title",
    type: "string",
    description:
      "The small caps line above the figure, and the only one of the three the readout keeps while the pointer is on the band — no: it replaces that line with the series' name too, so what survives a hover is only the line below the figure.",
  },
  {
    name: "value",
    type: "string | number",
    description:
      "The figure for when nothing is hovered. A number is written by the formatter, a string is printed exactly as typed, and with neither the readout writes the total it was handed — which for a gauge is the span's ceiling, not the reading on it.",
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
    description:
      "How a numeric figure, and the hovered reading, are written. Never consulted for a string value, and never consulted for the percent line either.",
  },
  {
    name: "hoverSubtitle",
    type: "(slice: { name; value; percent }) => string",
    description:
      "The line under the figure while the pointer is on the band. Left alone it says what share of the total the reading is, and for a gauge the total is the ceiling, so it reads as a percentage of the span rather than of anything a reader chose.",
  },
  {
    name: "render",
    type: "(state: { hovered; total }) => ReactNode",
    description:
      "The whole body, written by the caller. Given one, the four props above are never read at all — but the readout is still only mounted when the geometry has a hole to put it in, which is why a gauge with no hole loses it whatever this prop says.",
  },
];

export const GAUGE_FEATURES_TABLE: PropDoc[] = [
  {
    name: "Chart.Legend · position",
    type: '"top" | "bottom"',
    default: '"top"',
    description:
      "Where the row of chips sits. A gauge is not treated as a pie, so it gets one chip for the whole series rather than one per colour band, and the swatch falls through to the line-and-dot shape a line chart's chip carries.",
  },
  {
    name: "Chart.Legend · orientation",
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "Which way the row runs. With one chip in it there is very little for this to do, and it is the chip's own button that reports whether the dial is showing.",
  },
  {
    name: "Chart.Legend · renderEntry",
    type: "(entry: { id; name; color; hidden; swatch; dash }) => ReactNode",
    description:
      "The chip's body, written by the caller. The `color` handed to it is the resolved `color` of the series, which is why an unknown tone shows up here as the palette entry rather than as nothing.",
  },
  {
    name: "Chart.Tooltip · mode",
    type: '"shared" | "follow" | "crosshair"',
    default: '"shared"',
    description:
      "How the card is placed. A gauge's hover carries exactly one line whatever the mode, because the dial is hit as one thing: the reading, at index nought, with the series' colour.",
  },
  {
    name: "Chart.Tooltip · itemFormat",
    type: "(value: number, name: string) => string",
    description:
      "How the line's figure is written. It is handed the reading as the caller gave it, not as the geometry clamped it, so a reading outside the span is quoted in the card as the number it was typed as.",
  },
  {
    name: "Chart.Hover",
    type: "component",
    description:
      "The switch that lets the pointer be answered at all. Without it no card is raised, the centre keeps its unhovered lines, and the transparent rect over the plot is never even mounted.",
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

export const GAUGE_SERIES_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/react/series/GaugeSeries.tsx — the rim is bought back from the box by whatever the longest rail would need, and by a margin even when no rail was asked for",
    filename: "react/src/components/chart/react/series/GaugeSeries.tsx",
    code: lines(
      "  const outerRadius = Math.max(",
      "    10,",
      "    Math.min(area.width, area.height) / 2 - 8 - ((d?.gaugeTicks?.length ?? 8) + 10),",
      "  );",
    ),
  },
  {
    from:
      "react/src/components/chart/react/series/GaugeSeries.tsx — the grey band for the rest of the span is painted first, under the colours, at the same radii as they are",
    filename: "react/src/components/chart/react/series/GaugeSeries.tsx",
    code: lines(
      "        {final.trackSegment && (",
      "          <path",
      "            d={arcPath(",
      "              final.innerRadius,",
      "              final.outerRadius,",
      "              entranceEnd(",
      "                final.trackSegment.startAngle,",
      "                final.trackSegment.endAngle,",
      "              ),",
      "            )}",
      "            fill={trackColor}",
      "            opacity={0.35}",
      "          />",
      "        )}",
    ),
  },
  {
    from:
      "react/src/components/chart/react/series/GaugeSeries.tsx — what the centre readout is handed, where the total is the ceiling rather than the reading",
    filename: "react/src/components/chart/react/series/GaugeSeries.tsx",
    code: lines(
      "      total: max > min ? max : 0,",
      "      slices: [",
      "        {",
      "          name: d.name ?? \"Gauge\",",
      "          value,",
      "          color: baseColor,",
    ),
  },
  {
    from:
      "react/src/components/chart/react/series/GaugeSeries.tsx — the entrance, which squeezes every segment along its own sweep rather than sweeping round the dial",
    filename: "react/src/components/chart/react/series/GaugeSeries.tsx",
    code: lines(
      "  const entranceEnd = (startAngle: number, endAngle: number) => {",
      "    const full = endAngle - startAngle;",
      "    const sweep = full * p;",
      "    return { startAngle, endAngle: startAngle + Math.max(0.0001, sweep) };",
      "  };",
    ),
  },
  {
    from:
      "react/src/components/chart/react/series/GaugeSeries.tsx — a dial is a canvas painter's business as well as an svg one, and nothing at all is returned to the document",
    filename: "react/src/components/chart/react/series/GaugeSeries.tsx",
    code: lines(
      "  if (final === null) return null;",
      "",
      "  if (renderer !== \"svg\") return null;",
    ),
  },
];

export const GAUGE_ENGINE_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/engine/series/gauge.ts — the three clamps a sweep and a hole pass through before anybody sees them",
    filename: "react/src/components/chart/engine/series/gauge.ts",
    code: lines(
      "  const innerRadius = Math.max(",
      "    0,",
      "    outerRadius * Math.min(1, input.innerRadiusRatio ?? 0.78),",
      "  );",
      "  const arcSpan = Math.max(0.05, Math.min(Math.PI * 2, input.arcSpan ?? 1.5 * Math.PI));",
      "  // Default: the gap is centered at 6 o'clock (π in d3 convention).",
      "  const startAngle =",
      "    input.startAngle ?? Math.PI + (Math.PI * 2 - arcSpan) / 2;",
    ),
  },
  {
    from:
      "react/src/components/chart/engine/series/gauge.ts — what a span whose ends agree, or a reading that is not a number, is turned into",
    filename: "react/src/components/chart/engine/series/gauge.ts",
    code: lines(
      "  const ok = Number.isFinite(min) && Number.isFinite(max) && span > 0;",
      "  const value = ok",
      "    ? Math.max(min, Math.min(max, Number.isFinite(input.value) ? input.value : min))",
      "    : min;",
      "  const valueFraction = ok ? clamp01((value - min) / span) : 0;",
    ),
  },
  {
    from:
      "react/src/components/chart/engine/series/gauge.ts — the zones that survive, and the grey that covers whatever they left",
    filename: "react/src/components/chart/engine/series/gauge.ts",
    code: lines(
      "  const zones = (input.zones ?? [])",
      "    .filter((z) => Number.isFinite(z.from) && Number.isFinite(z.to) && z.to > z.from)",
      "    .map((z) => ({",
      "      from: Math.max(min, z.from),",
      "      to: Math.min(max, z.to),",
      "      color: z.color,",
      "    }))",
      "    .filter((z) => z.to > z.from)",
      "    .sort((a, b) => a.from - b.from);",
    ),
  },
  {
    from:
      "react/src/components/chart/engine/series/gauge.ts — the blend, which runs across a stretch's own width and only towards the zone that follows",
    filename: "react/src/components/chart/engine/series/gauge.ts",
    code: lines(
      "      let color = run.color;",
      "      // Blend only at zone-to-zone boundaries (fallback spans stay flat).",
      "      if (!isFallback && nextColor !== null) {",
      "        color = lerpColor(run.color, nextColor, 1 - (i + 1) / n);",
      "      } else if (!isFallback && prevColor !== null) {",
      "        color = lerpColor(prevColor, run.color, i / n);",
      "      }",
    ),
  },
  {
    from:
      "react/src/components/chart/engine/series/gauge.ts — the rail, which is asked for one mark more than its count, and only exists when the object was handed over",
    filename: "react/src/components/chart/engine/series/gauge.ts",
    code: lines(
      "    const tickCount = input.ticks",
      "      ? Math.max(1, Math.floor(input.ticks.count ?? 20))",
      "      : 0;",
      "    const majorEvery = input.ticks?.majorEvery ?? 5;",
      "    for (let i = 0; tickCount > 0 && i <= tickCount; i++) {",
    ),
  },
];

export const GAUGE_ROOT_EXCERPTS: Excerpt[] = [
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — where the pointer is allowed to hit the dial, measured on a rim the painted arc was never given",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "        const outer = Math.min(area.width, area.height) / 2 - 8;",
      "        const inner = outer * (d.gaugeInnerRadius ?? 0.78);",
      "        const dist = Math.hypot(px - cx, py - cy);",
      "        if (dist < inner * 0.9 || dist > outer * 1.1) return null;",
    ),
  },
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — the one line the card is built from, holding the reading as the caller wrote it",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "            {",
      "              seriesId: d.id,",
      "              name: d.name,",
      "              color: s.color,",
      "              value: d.gaugeValue ?? 0,",
      "              y: py,",
      "              item: null,",
      "              index: 0,",
      "            },",
    ),
  },
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — the one series kind excused from the emptiness test, which is why a dial is never told it has no data",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "    summary.series.every(",
      "      (d) => (d.type === \"gauge\" ? false : d.data.length === 0),",
      "    );",
    ),
  },
  {
    from:
      "react/src/components/chart/react/ChartRoot.tsx — outside the sweep the pointer is refused, which is the only thing the gap at the bottom of a dial is for",
    filename: "react/src/components/chart/react/ChartRoot.tsx",
    code: lines(
      "        let a = angle - start;",
      "        while (a < 0) a += Math.PI * 2;",
      "        while (a >= Math.PI * 2) a -= Math.PI * 2;",
      "        if (a > sweep) return null;",
    ),
  },
];

// ── What the stage says, and what the page says about it ─────────────────────

export const HINT_LEAD =
  "Everything said here was read out of the elements the kit painted just now.";

export const HINT_ARC =
  "The band is one grey stand-in painted first and a run of coloured segments painted over it, all of them inside a group the kit moved to the middle of the box; the ticks and the dot are outside that group, drawn from the middle outward.";

export const HINT_TRACK =
  "The grey band stands for the part of the span the reading has not reached, but it is painted under the colours and at the same radii, so on a dial with zones it is there and not visible — only a dial whose colours refused to draw shows it.";

export const HINT_FULL =
  "At the ceiling the grey band is not fainter, it is not in the document at all: the engine only makes one when the reading has not reached the end of the span.";

export const HINT_FLOOR =
  "A reading below the floor is raised to it rather than refused, so the arc, the card and the centre disagree about which number is on the dial.";

export const HINT_NAN =
  "A reading that is not a number is treated as the floor by the geometry and kept as itself by everything that has to say the figure out loud.";

export const HINT_FLAT =
  "Two equal ends are not a span: the fraction, the rail and the target are all refused, the colours collapse to nothing, and the one thing left painted is the grey stand-in across the whole sweep.";

export const HINT_ZONES =
  "Each covered stretch is cut into sixteen segments, and a stretch with another zone after it is blended across its own whole width towards that follower — the stretch arrives at its own colour only at its own end.";

export const HINT_GAP =
  "Where nobody covered the span the kit's own grey is painted flat, because a blend only happens between two zones and never towards the grey.";

export const HINT_BROKEN_ZONES =
  "A band whose ends are the wrong way round, one whose floor is not a number, and one sitting wholly outside the span are all refused before anything is painted, which leaves the whole dial grey rather than partly wrong.";

export const HINT_OVERLAP =
  "Two bands that overlap are both kept, both cut into sixteen, and painted in order — so the later one is simply drawn over the earlier and nobody is told.";

export const HINT_COLOUR =
  "The colour prop reaches the chip, the card's line and the centre's figure, and never an arc: the fills come out of the zones and the engine's own grey whatever this prop says.";

export const HINT_TICKS =
  "The rail is one mark more than the count it was given, the first and the last standing on the ends of the sweep, and its longest mark is subtracted from the rim before the band is drawn — which is why a longer rail is a thinner band.";

export const HINT_NO_TICKS =
  "Without the ticks object there are no marks at all, and the band still keeps the margin a rail would have needed: the reservation is made from the kit's own length, not from yours.";

export const HINT_TARGET =
  "The dot sits at the middle of the band's thickness, not on its rim, and it is painted with a red the kit chose; a value outside the span is clamped onto the sweep rather than refused.";

export const HINT_NO_TARGET =
  "The dot is only made when the span has room in it: on a dial whose ends are the same number there is no fraction to place a target at, and no dot appears however the value reads.";

export const HINT_HOLE =
  "The hole is the one prop the centre readout consults: at zero it unmounts itself, and at one the band has no thickness left in it and keeps its segments for the pointer alone.";

export const HINT_SPAN =
  "The sweep is clamped at both ends, and the leftover is a gap centred at six o'clock unless a start was named — a start is where the sweep begins, and the band runs clockwise from there.";

export const HINT_CENTER =
  "The readout is HTML standing over the chart rather than part of the image, so the screen reader hears it after the chart rather than inside it, and the figure it shows unasked is the span's ceiling.";

export const HINT_CENTER_HOVER =
  "While the pointer is on the band, the top line becomes the series' name, the figure becomes the reading as the caller wrote it, and the line below becomes a share of the ceiling.";

export const HINT_LEGEND =
  "A dial is not treated as a pie, so it gets one chip for the whole series and the line-and-dot swatch a line chart's chip carries, painted with the resolved colour rather than with any of the zones.";

export const HINT_HIDDEN =
  "Hiding the dial through the chip takes the group's opacity to nought and leaves every path standing in the document; the pointer stops answering, because the hidden series is not in the hit test.";

export const HINT_LOADING =
  "Under the skeleton kind the band, the rail, the dot, the chip and the readout are all gone; the progress kind announces an empty region and the spinner arrives carrying the kit's own translated word on the ring.";

export const HINT_CANVAS =
  "The canvas painter keeps no band, segments, rail or dot in the document to count — the series registers a draw function and returns nothing — so every shape claim below reads nothing, while the chip and the readout are HTML and stay.";

export const HINT_POINTER =
  "The dial is hit as one thing, and the band it answers for is wider than the band it paints: the hit test measures a rim the painted arc was never given, because the rail's margin is subtracted for the painting only.";

export const HINT_GAP_POINTER =
  "Outside the sweep there is nothing to hit, which is the only thing the gap at the bottom of a dial is for; inside it the pointer is answered even where no colour was painted.";

export const HINT_MOTION =
  "The entrance squeezes every segment along its own sweep, so a dial mid-growth is a whole band drawn thin rather than one drawn partway round; the kind of entrance the root was told never reaches this series.";

export const HINT_DIM =
  "The dimming the root was asked for is read by the series kinds that consult the context for it, and a dial never consults it — with one series in the chart there would be nothing to step back even if it did.";

// ── Internationalisation, said honestly ─────────────────────────────────────

export const GAUGE_TRANSLATED_BY_CALLER: string[] = [
  "Every word the dial shows belongs to the caller: the title, the subtitle, the series name on the chip and the card, the target's label, and all three lines of the centre readout.",
  "The kit never translates a number either. The centre's figure is written by the caller's formatter or by the kit's own compact number, and the card's figure the same way, so thousands separators follow neither locale nor language.",
];

export const GAUGE_ENGLISH_ONLY: string[] = [
  "\"No data\" is a string typed into the chart's root, shown when every series was handed an empty list of rows — and a dial is excused from that test by name, so a gauge is the one chart in the kit that can never be heard saying it.",
  "\"Chart failed to render\" is typed into the same file and only ever appears when the caller asks for the error state, because the dial has no way to fail in a way it can report: a broken span and a broken reading both still paint.",
  "The card's line is the series name out of the caller's props and a number, so there is nothing in it for a translation table to work on.",
];

export const GAUGE_NEVER_IN_CATALOG: string[] = [
  "No string in the chart directory goes through the kit's translation hook: there is no import of it anywhere under that tree, and no key in either catalogue that a file in it asks for.",
  "Siblings elsewhere in the kit do translate — the task board, the gantt, the table and the picker each carry their own keys in both catalogues — which is what makes the chart directory's silence a decision rather than an oversight.",
];

/** The one word the kit does translate anywhere near this chart. */
export const SPINNER_LOADING_KEY = "kit.spinner.loading";

/** What the two catalogues hold for that key, quoted from the files themselves. */
export const SPINNER_LOADING_EN = "Loading";
export const SPINNER_LOADING_DE = "Wird geladen";
