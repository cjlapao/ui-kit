/**
 * Gantt time engine — pure date/scale math, no framework imports.
 *
 * The timeline is a linear time→px projection: `x = (t - viewStart) *
 * pxPerDay / MS_PER_DAY`. Header levels are generated from the real calendar
 * (month columns have real widths, weeks start on the configured weekday), so
 * labels never drift from the grid.
 */

import { GANTT_HOUR_PX_PER_DAY, GANTT_MAX_ZOOM, GANTT_MIN_ZOOM, GANTT_ZOOM_LADDER, GANTT_ZOOM_PRESETS } from "./types";
import type { GanttDate, GanttRung, GanttRungId, GanttSnap, GanttTimeScaleLevel, GanttZoomTier } from "./types";

export const MS_PER_DAY = 86_400_000;
export const MS_PER_HOUR = 3_600_000;
export const MS_PER_WEEK = 7 * MS_PER_DAY;

/** Week starts Monday (0) … Sunday (6). Default 1 = Monday. */
export const GANTT_WEEK_START = 1;

// ── Normalisation ────────────────────────────────────────────────────────────

export function toMs(value: GanttDate): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`gantt: invalid date "${value}"`);
  }
  return parsed;
}

export function msToIso(ms: number): string {
  return new Date(ms).toISOString();
}

/** Whole days between two ms values (fractional). */
export function daysBetween(a: number, b: number): number {
  return (b - a) / MS_PER_DAY;
}

// ── Calendar alignment ───────────────────────────────────────────────────────

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfHour(ms: number): number {
  const d = new Date(ms);
  d.setMinutes(0, 0, 0);
  return d.getTime();
}

export function addDays(ms: number, days: number): number {
  return ms + days * MS_PER_DAY;
}

/**
 * Wall-clock hours (DST-safe): unlike `ms + n * MS_PER_HOUR`, a skipped or
 * repeated DST hour follows the calendar, so hour columns never duplicate
 * or go missing.
 */
export function addHours(ms: number, hours: number): number {
  const d = new Date(ms);
  d.setHours(d.getHours() + hours, 0, 0, 0);
  return d.getTime();
}

/** `weekday` 1 = Monday … 7 = Sunday, matching the ISO week (0 unused). */
export function startOfWeek(ms: number, weekday: number = GANTT_WEEK_START): number {
  const day = startOfDay(ms);
  const d = new Date(day);
  const iso = d.getDay() === 0 ? 7 : d.getDay(); // Mon=1 … Sun=7
  const delta = iso - weekday;
  return addDays(day, -delta);
}

export function startOfMonth(ms: number): number {
  const d = new Date(ms);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfQuarter(ms: number): number {
  const d = new Date(ms);
  const month = Math.floor(d.getMonth() / 3) * 3;
  d.setMonth(month, 1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfYear(ms: number): number {
  const d = new Date(ms);
  d.setMonth(0, 1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function endOfMonth(ms: number): number {
  const d = new Date(ms);
  d.setMonth(d.getMonth() + 1, 0);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

/** Start of the month `months` from `ms` (negative supported). */
export function addMonths(ms: number, months: number): number {
  const d = new Date(ms);
  d.setMonth(d.getMonth() + months, 1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// ── Labels (Intl, no dependencies) ──────────────────────────────────────────

type LabelLocale = string | undefined;

const fmtCache = new Map<string, Intl.DateTimeFormat>();

function formatter(locale: LabelLocale, init: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify([locale, init]);
  let f = fmtCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale ?? "en", init);
    fmtCache.set(key, f);
  }
  return f;
}

export function formatDay(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { day: "numeric", month: "short" }).format(new Date(ms));
}

export function formatDayNumber(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { day: "numeric" }).format(new Date(ms));
}

/**
 * Hour column label: a bare 24-hour number ("0"…"23"). Always short enough
 * for the narrow hour columns; the 12-hour "AM/PM" form truncates at this
 * width, and a time-of-day header is inherently 24-hour.
 */
export function formatHour(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { hour: "numeric", hourCycle: "h23" }).format(new Date(ms));
}

/** "09:05" — clock label for the minute rungs' fine columns. */
export function formatClock(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
    new Date(ms),
  );
}

/** "AM" / "PM" (locale-aware) — the half-day label on the 12-hour rung. */
export function formatDayPeriod(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { dayPeriod: "short" }).format(new Date(ms));
}

const rtfCache = new Map<string, Intl.RelativeTimeFormat>();

function relativeFormatter(locale: LabelLocale): Intl.RelativeTimeFormat {
  const key = locale ?? "en";
  let f = rtfCache.get(key);
  if (!f) {
    f = new Intl.RelativeTimeFormat(key, { numeric: "auto" });
    rtfCache.set(key, f);
  }
  return f;
}

/**
 * The day of `ms` spoken relative to the day of `referenceMs`: "Today",
 * "Yesterday", "Tomorrow", "in 3 days"… (Intl `numeric: "auto"`, so the
 * three near-days get their words). Whole calendar days are compared, so
 * 23:00 and 01:00 either side of midnight are one day apart, not two, and
 * `Math.round` absorbs DST-shortened/lengthened days.
 */
export function formatRelativeDay(
  ms: number,
  referenceMs: number,
  locale?: LabelLocale,
): string {
  const days = Math.round((startOfDay(ms) - startOfDay(referenceMs)) / MS_PER_DAY);
  return relativeFormatter(locale).format(days, "day");
}

export function formatWeekday(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { weekday: "short" }).format(new Date(ms));
}

export function formatMonth(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { month: "short", year: "2-digit" }).format(new Date(ms));
}

export function formatMonthName(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { month: "short" }).format(new Date(ms));
}

export function formatYear(ms: number, locale?: LabelLocale): string {
  return formatter(locale, { year: "numeric" }).format(new Date(ms));
}

export function formatQuarter(ms: number, _locale?: LabelLocale): string {
  const q = Math.floor(new Date(ms).getMonth() / 3) + 1;
  return `Q${q}`;
}

export function formatDateTime(ms: number, locale?: LabelLocale): string {
  return formatter(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));
}

/** "3d" / "1d 4h" / "6h" — duration label for tooltips & cells. */
export function formatDuration(startMs: number, endMs: number): string {
  let ms = Math.max(0, endMs - startMs);
  const days = Math.floor(ms / MS_PER_DAY);
  ms -= days * MS_PER_DAY;
  const hours = Math.round(ms / MS_PER_HOUR);
  if (days > 0 && hours > 0) return `${days}d ${hours}h`;
  if (days > 0) return `${days}d`;
  return `${hours}h`;
}

// ── View range ───────────────────────────────────────────────────────────────

/**
 * Compute the timeline's visible range from the data: from the earliest
 * start to the latest end, padded one week on each side so the outermost bar
 * is not glued to the edge. Zoom-independent on purpose — the zoom handler
 * anchors the date under the pointer, which is only exact when the range
 * does not move between zoom steps.
 */
export function computeViewRange(starts: number[], ends: number[]): {
  start: number;
  end: number;
} {
  const now = startOfDay(Date.now());
  const min = starts.length ? Math.min(...starts) : addDays(now, -14);
  const max = ends.length ? Math.max(...ends) : addDays(now, 14);
  return {
    start: startOfDay(min) - 7 * MS_PER_DAY,
    end: addDays(startOfDay(max), 7),
  };
}

// ── Projection ───────────────────────────────────────────────────────────────

export function dateToX(ms: number, viewStart: number, pxPerDay: number): number {
  return ((ms - viewStart) / MS_PER_DAY) * pxPerDay;
}

export function xToDate(x: number, viewStart: number, pxPerDay: number): number {
  return viewStart + (x / pxPerDay) * MS_PER_DAY;
}

/**
 * Snap a timestamp to the configured unit — refined to the **visible grid**
 * when a `pxPerDay` is given: the effective quantisation is the finer of the
 * nominal snap unit and the current rung's cell, so a dragged bar lands on
 * the grid lines the user can see (day-snapping on the 6-hour rung lands on
 * `06:00`; none-clamping on the 10-minute rung lands on `:10` boundaries).
 * A snap never refines past its nominal boundary when the grid is coarser
 * than it (`week` stays week-level on the `1d` rung's day grid).
 *
 * Omitting `pxPerDay` keeps the classic day/none semantics.
 */
export function snapDate(ms: number, snap: GanttSnap, pxPerDay?: number): number {
  if (pxPerDay == null) {
    switch (snap) {
      case "none":
        return ms;
      case "hour":
        return startOfHour(ms);
      case "day":
        return startOfDay(ms);
      case "week":
        return startOfWeek(ms);
    }
  }
  const cell = rungForZoom(pxPerDay).cellMs;
  switch (snap) {
    case "none":
      return cell < MS_PER_DAY ? snapToCell(ms, cell) : ms;
    case "hour":
      return cell < MS_PER_HOUR ? snapToCell(ms, cell) : startOfHour(ms);
    case "day":
      return cell < MS_PER_DAY ? snapToCell(ms, cell) : startOfDay(ms);
    case "week":
      return cell < MS_PER_WEEK ? snapToCell(ms, cell) : startOfWeek(ms);
  }
}

// ── Time scale header levels ─────────────────────────────────────────────────

/**
 * Pick the base header unit for a zoom. Two levels are produced: a coarse
 * level (year/month/day) and a fine level whose columns are the grid lines
 * of the timeline.
 */
export function pickBaseUnit(pxPerDay: number): GanttZoomTier {
  if (pxPerDay >= GANTT_HOUR_PX_PER_DAY) return "hour";
  if (pxPerDay >= 24) return "day";
  if (pxPerDay >= 4) return "week";
  if (pxPerDay >= 0.8) return "month";
  return "quarter";
}

/** Resolve a named zoom span to its preset px/day value (`GANTT_ZOOM_PRESETS` is the source of truth). Labels normalize whitespace — the `"10 min"` preset answers to `"10min"`. */
export function zoomForSpan(span: GanttZoomTier): number {
  const key = span.replace(/\s+/g, "");
  return (
    GANTT_ZOOM_PRESETS.find((p) => p.label.toLowerCase().replace(/\s+/g, "") === key)?.value ??
    zoomForSpan("week")
  );
}

// ── Zoom ladder ──────────────────────────────────────────────────────────────

/**
 * The rung whose px/day sits nearest (log distance — zoom symmetry) to a
 * value. Zoom is discrete: whatever number comes in, the chart renders on
 * this rung and nothing in between.
 */
export function rungForZoom(
  pxPerDay: number,
  ladder: readonly GanttRung[] = GANTT_ZOOM_LADDER,
): GanttRung {
  const target = Math.max(pxPerDay, 1e-9);
  let best = ladder[0];
  let bestDist = Infinity;
  for (const r of ladder) {
    const dist = Math.abs(Math.log(r.pxPerDay / target));
    if (dist < bestDist) {
      bestDist = dist;
      best = r;
    }
  }
  return best;
}

/** The px/day a named rung draws at. */
export function zoomForRung(id: GanttRungId): number {
  return GANTT_ZOOM_LADDER.find((r) => r.id === id)?.pxPerDay ?? zoomForSpan("week");
}

/**
 * Step one rung along the ladder (`in` = finer cells). The steppable range is
 * the rungs inside `[minZoom, maxZoom]`; both ends clamp.
 */
export function stepRung(
  pxPerDay: number,
  dir: "in" | "out",
  minZoom: number = GANTT_MIN_ZOOM,
  maxZoom: number = GANTT_MAX_ZOOM,
): number {
  const pool = GANTT_ZOOM_LADDER.filter((r) => r.pxPerDay >= minZoom && r.pxPerDay <= maxZoom);
  if (pool.length === 0) return Math.min(maxZoom, Math.max(minZoom, pxPerDay));
  const current = rungForZoom(pxPerDay, pool);
  const i = pool.indexOf(current);
  const j = dir === "in" ? i - 1 : i + 1;
  return pool[Math.max(0, Math.min(pool.length - 1, j))].pxPerDay;
}

/**
 * Render horizon per fine rung, in ms and measured **one-sided from the
 * anchor**: at a minute per cell the chart cannot draw (nor a human scan) a
 * quarter of minute columns, so the visible window clamps to anchor ±
 * horizon and zooming out one rung widens it again. The table is a floor,
 * not a ceiling — `clampViewRange` grows the window to at least fill the
 * viewport, so a horizon never leaves a dead strip beside the grid.
 *
 * Numbers keep the fine level between ~24 and ~90 columns (every column is
 * a DOM node three times over: header, coarse merge, body grid line) while
 * the window stays a meaningful slice of time: an hour of minutes, a
 * morning of quarter-hours, a day of hours, a weekend of blocks, a month
 * of days. The `1w` rung is absent — a week of cells is already cheap, and
 * the quarter span must render whole.
 */
export const GANTT_RUNG_HORIZONS: Partial<Record<GanttRungId, number>> = {
  "1m": 30 * 60_000, // ±30 min — 60 minute cells
  "5m": 2 * 3_600_000, // ±2 h — 48 cells
  "10m": 4 * 3_600_000, // ±4 h — 48 cells
  "30m": 8 * 3_600_000, // ±8 h — 32 cells
  "1h": 12 * 3_600_000, // ±12 h — 24 cells, a day's work
  "6h": 2 * MS_PER_DAY, // ±2 d — 16 cells, a long weekend
  "12h": 7 * MS_PER_DAY, // ±1 w — 28 cells, the week span
  "1d": 45 * MS_PER_DAY, // ±45 d — 90 cells, a month span with slack
};

/**
 * The renderable window on a horizon-bound rung: `anchor ± max(horizon,
 * minWindowMs / 2)`, kept centred on the anchor. `minWindowMs` (what the
 * viewport needs at this zoom) lets the grid always fill the pane; pass 0
 * for the pure horizon.
 */
export function clampViewRange(
  horizonMs: number,
  anchorMs: number,
  minWindowMs = 0,
): { start: number; end: number } {
  const half = Math.max(horizonMs, minWindowMs / 2);
  return { start: anchorMs - half, end: anchorMs + half };
}

/**
 * The horizon actually drawn on a horizon-bound rung: the table's one-sided
 * horizon, grown so the window spans at least the viewport's visible
 * timeline at this zoom (plus slack, so the horizon never leaves a dead
 * strip beside the grid). `visiblePx` of 0 or an unmeasurable viewport
 * leaves the horizon untouched — the caller treats it as "unmeasured yet".
 */
export function effectiveViewHorizon(
  horizonMs: number,
  pxPerDay: number,
  visiblePx: number,
  slackFactor = 1.25,
): number {
  if (!(visiblePx > 0) || !(pxPerDay > 0)) return horizonMs;
  const fillMs = (visiblePx / pxPerDay) * MS_PER_DAY * slackFactor;
  return Math.max(horizonMs, fillMs / 2);
}

/**
 * Quantise a timestamp down to the current rung's cell grid. Cells are
 * calendar-aligned: sub-hour cells never straddle an hour (they divide 60),
 * 6h/12h blocks run from local midnight (`00/06/12/18`, `00/12`) via
 * wall-clock `addHours`, and the week rung follows the configured weekday.
 */
export function snapToCell(ms: number, cellMs: number): number {
  if (cellMs >= MS_PER_WEEK) return startOfWeek(ms);
  if (cellMs >= MS_PER_DAY) return startOfDay(ms);
  if (cellMs === MS_PER_HOUR) return startOfHour(ms);
  if (cellMs > MS_PER_HOUR) {
    const blocks = cellMs / MS_PER_HOUR; // 6 or 12
    const dayStart = startOfDay(ms);
    const block = Math.min(Math.floor((ms - dayStart) / cellMs), Math.floor(24 / blocks) - 1);
    return addHours(dayStart, Math.max(0, block) * blocks);
  }
  const hourStart = startOfHour(ms);
  return hourStart + Math.floor((ms - hourStart) / cellMs) * cellMs;
}

interface ColumnSeed {
  start: number;
  end: number;
}

/**
 * Build the two header levels for the visible range, for the **rung** nearest
 * `pxPerDay` — zoom never sits between scales, so the columns are always the
 * cells of a known size (1m/5m/10m/30m/1h/6h/12h/1d/1w). Columns align to
 * real calendar boundaries and carry their true widths (a February is
 * narrower than a March). The coarse level always rides on top.
 */
export function buildTimeScale(
  rangeStart: number,
  rangeEnd: number,
  pxPerDay: number,
  locale?: string,
): GanttTimeScaleLevel[] {
  const rung = rungForZoom(pxPerDay);
  // Widths are drawn at the rung's own px/day, so a caller that passed a raw
  // number still gets a scale consistent with the quantised projection.
  const scale = rung.pxPerDay;
  const cell = rung.cellMs;
  const levels: GanttTimeScaleLevel[] = [];

  const seed = (
    from: number,
    to: number,
    step: (ms: number) => number,
    back: (ms: number) => number,
  ): ColumnSeed[] => {
    const seeds: ColumnSeed[] = [];
    let cur = back(from);
    while (cur < to) {
      const next = step(cur);
      if (next > cur) seeds.push({ start: cur, end: next });
      cur = next;
    }
    return seeds;
  };

  const pushLevel = (
    id: string,
    seeds: ColumnSeed[],
    labelOf: (s: number) => {
      label: string;
      subLabel?: string;
      major?: boolean;
      labelSpan?: number;
    },
  ) => {
    const columns = seeds
      .filter((s) => s.end > rangeStart && s.start < rangeEnd)
      .map((s, i) => {
        const clampedStart = Math.max(s.start, rangeStart);
        const clampedEnd = Math.min(s.end, rangeEnd);
        const text = labelOf(s.start);
        return {
          id: `${id}-${i}`,
          label: text.label,
          subLabel: text.subLabel,
          start: clampedStart,
          end: clampedEnd,
          width: ((clampedEnd - clampedStart) / MS_PER_DAY) * scale,
          ...(text.major ? { major: true } : {}),
          ...(text.labelSpan != null ? { labelSpan: text.labelSpan } : {}),
        };
      });
    if (columns.length > 0) levels.push({ id, columns });
  };

  const daySeeds = seed(rangeStart, rangeEnd, (m) => addDays(m, 1), startOfDay);
  const pushDayLevel = () =>
    pushLevel(
      "day",
      daySeeds,
      (s) => {
        const d = new Date(s);
        return {
          label: formatDayNumber(s, locale),
          subLabel: d.getDay() === 1 ? formatWeekday(s, locale) : undefined,
        };
      },
    );
  const pushMonthLevel = () =>
    pushLevel(
      "month",
      seed(rangeStart, rangeEnd, (m) => addMonths(m, 1), startOfMonth),
      (s) => ({ label: formatMonthName(s, locale), subLabel: formatYear(s, locale) }),
    );

  if (cell < MS_PER_HOUR) {
    // 1m / 5m / 10m / 30m: fine = the minute cells (seeded inside each hour,
    // so cells never straddle a DST-shifted hour boundary; every cell size
    // divides 60). Labels are `HH:MM`, merged into groups of `k` cells — the
    // smallest divisor of the hour whose merged width is comfortably readable;
    // midnight always carries one (k·cellMinutes divides a day). major marks
    // every full hour. Coarse: the hour band, whose midnight column carries
    // the day number.
    const cellMinutes = cell / 60_000;
    const cellsPerHour = MS_PER_HOUR / cell;
    const hourSeeds = seed(rangeStart, rangeEnd, (m) => addHours(m, 1), startOfHour);
    const cellSeeds: ColumnSeed[] = [];
    for (const h of hourSeeds) {
      for (let j = 0; j < cellsPerHour; j++) {
        cellSeeds.push({ start: h.start + j * cell, end: h.start + (j + 1) * cell });
      }
    }
    const cellWidth = (cell / MS_PER_DAY) * scale;
    const k =
      ([1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60] as const).find(
        (d) => cellsPerHour % d === 0 && cellWidth * d >= 20,
      ) ?? cellsPerHour;
    pushLevel("minute", cellSeeds, (s) => {
      const d = new Date(s);
      const minutes = d.getHours() * 60 + d.getMinutes();
      return {
        label: formatClock(s, locale),
        major: d.getMinutes() === 0,
        labelSpan: minutes % (k * cellMinutes) === 0 ? k : undefined,
      };
    });
    pushLevel("hour", hourSeeds, (s) => {
      const hours = new Date(s).getHours();
      return hours === 0
        ? { label: formatHour(s, locale), subLabel: formatDayNumber(s, locale), major: true }
        : { label: formatHour(s, locale) };
    });
  } else if (cell === MS_PER_HOUR) {
    // 1h: fine = whole hours (wall-clock steps, DST-safe), labels merged into
    // groups of `step` hours (the smallest divisor of 24 whose merged span is
    // comfortably readable; the rung's own width labels every hour). Coarse:
    // days.
    const hourWidth = scale / 24;
    const step = [1, 2, 3, 4, 6, 12].find((s) => hourWidth * s >= 20) ?? 12;
    pushLevel(
      "hour",
      seed(rangeStart, rangeEnd, (m) => addHours(m, 1), startOfHour),
      (s) => {
        const hours = new Date(s).getHours();
        return {
          label: formatHour(s, locale),
          major: hours === 0,
          labelSpan: hours % step === 0 ? step : undefined,
        };
      },
    );
    pushDayLevel();
  } else if (cell === 6 * MS_PER_HOUR || cell === 12 * MS_PER_HOUR) {
    // 6h / 12h: the day breaks into blocks from local midnight — `00/06/12/18`
    // or the AM/PM halves, each block drawing its label; midnight is major.
    // Coarse: days.
    const blocks = cell / MS_PER_HOUR;
    const blockSeeds: ColumnSeed[] = [];
    for (const d of daySeeds) {
      for (let j = 0; j < 24 / blocks; j++) {
        blockSeeds.push({
          start: addHours(d.start, j * blocks),
          end: addHours(d.start, (j + 1) * blocks),
        });
      }
    }
    pushLevel(blocks === 6 ? "hour6" : "dayhalf", blockSeeds, (s) => ({
      label: blocks === 6 ? formatHour(s, locale) : formatDayPeriod(s, locale),
      major: new Date(s).getHours() === 0,
    }));
    pushDayLevel();
  } else if (cell === MS_PER_DAY) {
    // 1d: fine = days, coarse = months.
    pushDayLevel();
    pushMonthLevel();
  } else {
    // 1w (the ladder's floor): fine = weeks, coarse = months.
    pushLevel(
      "week",
      seed(rangeStart, rangeEnd, (m) => addDays(m, 7), (m) => startOfWeek(m)),
      (s) => {
        const week = getIsoWeekNumber(s);
        return { label: `W${week}`, subLabel: formatDay(s, locale) };
      },
    );
    pushMonthLevel();
  }

  // Coarse first (top row), fine second — matches Gantt convention.
  levels.reverse();
  return levels;
}

/** ISO-8601 week number (used for the week header label). */
export function getIsoWeekNumber(ms: number): number {
  // Column starts are local midnights, so the local day-of-week is the true
  // weekday — keep the whole Thursday-rule computation in local time.
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  const dayNum = d.getDay() === 0 ? 7 : d.getDay();
  d.setDate(d.getDate() + 4 - dayNum);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - yearStart.getTime()) / MS_PER_DAY + 1) / 7);
}

/**
 * Width of the visible timeline in px.
 */
export function rangeWidth(rangeStart: number, rangeEnd: number, pxPerDay: number): number {
  return ((rangeEnd - rangeStart) / MS_PER_DAY) * pxPerDay;
}

// ── Edge continuation (horizon-clamped window) ─────────────────────────────

/**
 * How a bar clipped by the view horizon marks its cut end — one vocabulary
 * shared by bars, link stubs and off-window chips. `chevron` (the default)
 * squares the end and stamps a bold `»`/`«`; `fade` dissolves the last few
 * px toward the edge; `hatch` paints a diagonal-stripe band.
 */
export type GanttContinuationStyle = "chevron" | "fade" | "hatch";

/** All continuation styles, in picker order. */
export const GANTT_CONTINUATION_STYLES: readonly GanttContinuationStyle[] = [
  "chevron",
  "fade",
  "hatch",
];

/** Result of clipping a horizontal segment to the rendered window. */
export interface ClippedSegment {
  /** Window-relative left of the visible part (≥ 0). */
  left: number;
  /** Width of the visible part (> 0 whenever a segment is returned). */
  width: number;
  /** The true segment started before the window (its left end is cut). */
  clippedLeft: boolean;
  /** The true segment ended after the window (its right end is cut). */
  clippedRight: boolean;
}

/**
 * Clip a px segment `[startPx, endPx]` to the rendered window `[0, windowPx]`.
 * Returns `null` when fully outside — callers then decide whether the item
 * vanishes or shows an edge chip. A segment exactly flush with an edge is
 * NOT considered clipped on that side (its end is genuinely at the edge).
 */
export function clipSegmentToWindow(
  startPx: number,
  endPx: number,
  windowPx: number,
): ClippedSegment | null {
  const left = Math.max(0, startPx);
  const right = Math.min(endPx, windowPx);
  if (right - left <= 0) return null;
  return {
    left,
    width: right - left,
    clippedLeft: startPx < 0,
    clippedRight: endPx > windowPx,
  };
}

/**
 * Which side of the window an x falls outside — drives edge chips for
 * off-window milestones and stub sides for off-window link endpoints.
 * `null` when the point is inside the window.
 */
export function offWindowSide(
  x: number,
  windowPx: number,
): "left" | "right" | null {
  if (x < 0) return "left";
  if (x > windowPx) return "right";
  return null;
}
