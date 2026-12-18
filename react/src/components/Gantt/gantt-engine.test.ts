import { describe, it, expect } from "vitest";
import {
  toMs,
  daysBetween,
  startOfWeek,
  computeViewRange,
  buildTimeScale,
  snapDate,
  getIsoWeekNumber,
  formatDuration,
  dateToX,
  xToDate,
  pickBaseUnit,
  zoomForSpan,
  startOfHour,
  formatHour,
  formatClock,
  formatDayPeriod,
  formatWeekday,
  rungForZoom,
  zoomForRung,
  stepRung,
  snapToCell,
  clampViewRange,
  effectiveViewHorizon,
  GANTT_RUNG_HORIZONS,
  GANTT_CONTINUATION_STYLES,
  clipSegmentToWindow,
  offWindowSide,
  MS_PER_DAY,
  MS_PER_HOUR,
  MS_PER_WEEK,
} from "../../../../common/gantt/time";
import {
  GANTT_HOUR_PX_PER_DAY,
  GANTT_MAX_ZOOM,
  GANTT_MIN_ZOOM,
  GANTT_ZOOM_LADDER,
  GANTT_ZOOM_PRESETS,
} from "../../../../common/gantt/types";
import {
  buildRows,
  applyRowReorder,
  resolveDropBeforeId,
  reorderDragSubtree,
  rollupProgress,
  laneRollupProgress,
  taskRollupProgress,
  reorderPreviewTop,
} from "../../../../common/gantt/layout";
import {
  applyDragDates,
  commitDragEdit,
  linkPath,
  rubberLinkPath,
  computeLinkPaths,
  progressFromPointer,
  linkDistance,
  pickLinkAt,
  LINK_HIT_RADIUS,
  LINK_ENTRY_CLEAR,
  LINK_LANE_SPACING,
  LINK_RIGHT_GUTTER,
  computeLinkFanOffsets,
  fanHandleOffset,
  ganttLinkLayerWidth,
  todayScrollLeft,
} from "../../../../common/gantt/drag";
import { ganttCrossingPaths } from "../../../../common/gantt/crossings";
import { getGanttBarTokens, getGanttLaneTokens } from "../../../../common/gantt/tokens";
import {
  sampleGanttTasks,
  sampleGanttLinks,
  sampleGanttLanes,
} from "../../../../common/gantt/sample";
import type {
  GanttTask,
  GanttBarGeometry,
  GanttLink,
  GanttLinkPath,
} from "../../../../common/gantt/types";

// A Monday at *local* midnight — the engine's calendar math is local.
const MON = new Date(2026, 7, 24).getTime(); // 2026-08-24 is a Monday

describe("time engine", () => {
  it("normalises date inputs to epoch ms", () => {
    expect(toMs("2026-08-24T00:00:00Z")).toBe(toMs(new Date("2026-08-24T00:00:00Z")));
    expect(toMs(1234)).toBe(1234);
  });

  it("computes whole-day spans", () => {
    expect(daysBetween(MON, MON + 3 * MS_PER_DAY)).toBe(3);
  });

  it("aligns weeks to the configured weekday (Monday)", () => {
    // 2026-08-24 is a Monday; startOfWeek of a Wednesday should land on it.
    expect(startOfWeek(MON + 2 * MS_PER_DAY)).toBe(MON);
  });

  it("produces ISO week numbers", () => {
    // 2026-08-24 (Mon) belongs to ISO week 35 of 2026.
    expect(getIsoWeekNumber(MON)).toBe(35);
    // 2026-01-05 is the first Monday of the year → week 2 (W1 holds Jan 1, a Thursday).
    expect(getIsoWeekNumber(toMs("2026-01-05T00:00:00Z"))).toBe(2);
  });

  it("snaps to the configured unit", () => {
    const t = toMs("2026-08-24T15:30:00Z");
    expect(snapDate(t, "day")).toBe(startOfDay(t));
    expect(snapDate(t, "none")).toBe(t);
  });

  it("round-trips the date→x→date projection", () => {
    const x = dateToX(MON, MON - 7 * MS_PER_DAY, 16);
    expect(x).toBeCloseTo(7 * 16, 3);
    const back = xToDate(x, MON - 7 * MS_PER_DAY, 16);
    expect(back).toBeCloseTo(MON, 0);
  });

  it("computes a data-driven, zoom-independent view range", () => {
    const r = computeViewRange([MON], [MON + 10 * MS_PER_DAY]);
    expect(r.start).toBeLessThanOrEqual(MON - 7 * MS_PER_DAY);
    expect(r.end).toBeGreaterThanOrEqual(MON + 10 * MS_PER_DAY + 7 * MS_PER_DAY);
  });

  it("builds two header levels with calendar-true column widths", () => {
    const r = computeViewRange([MON], [MON + 40 * MS_PER_DAY]);
    // Week zoom → month (coarse) + week (fine).
    const scale = buildTimeScale(r.start, r.end, 16);
    expect(scale).toHaveLength(2);
    const [coarse, fine] = scale;
    expect(coarse.id).toBe("month");
    expect(fine.id).toBe("week");
    // Fine columns tile the range without gaps.
    const total = fine.columns.reduce((a, c) => a + c.width, 0);
    const expectWidth = ((r.end - r.start) / MS_PER_DAY) * 16;
    expect(total).toBeCloseTo(expectWidth, 0);
    // Inner week columns are exactly 7 days wide at 16px/day; the first and
    // last are clamped to the (non-week-aligned) range boundaries.
    for (const c of fine.columns.slice(1, -1)) {
      expect(c.width).toBeCloseTo(7 * 16, 0);
    }
  });

  it("picks day granularity at high zoom", () => {
    const r = computeViewRange([MON], [MON + 14 * MS_PER_DAY]);
    const scale = buildTimeScale(r.start, r.end, 48);
    expect(scale[scale.length - 1].id).toBe("day");
  });

  it("picks hour granularity past the hour-fine threshold", () => {
    expect(pickBaseUnit(288)).toBe("hour");
    expect(pickBaseUnit(GANTT_HOUR_PX_PER_DAY)).toBe("hour");
    expect(pickBaseUnit(GANTT_HOUR_PX_PER_DAY - 1)).toBe("day");
    expect(pickBaseUnit(96)).toBe("day");
  });

  it("builds whole-hour columns under a coarse day level at the hour rung", () => {
    // A day-aligned range: 24 clean hour columns per day.
    const d0 = startOfDay(MON);
    const scale = buildTimeScale(d0, d0 + 2 * MS_PER_DAY, 1152);
    expect(scale).toHaveLength(2);
    const [coarse, fine] = scale;
    expect(coarse.id).toBe("day");
    expect(fine.id).toBe("hour");
    expect(fine.columns).toHaveLength(48);
    // Every hour column is exactly one hour wide at 1152 px/day (48 px/hour).
    for (const c of fine.columns) expect(c.width).toBeCloseTo(1152 / 24, 6);
    // Labels are 24-hour numbers starting at midnight; midnight columns carry
    // the day-boundary emphasis.
    expect(fine.columns[0].label).toBe(formatHour(d0));
    expect(fine.columns[0].major).toBe(true);
    expect(fine.columns[24].major).toBe(true);
    expect(fine.columns[1].major).toBeUndefined();
    // Coarse: one column per day, day number + weekday sub-label.
    expect(coarse.columns).toHaveLength(2);
    expect(coarse.columns[0].subLabel).toBe(formatWeekday(d0));
  });

  it("labels every hour on the hour rung — wide enough to need no merging", () => {
    const d0 = startOfDay(MON);
    const scale = buildTimeScale(d0, d0 + MS_PER_DAY, 1152);
    const hour = scale.find((l) => l.id === "hour")!;
    // 48px cells: every hour draws its own label.
    expect(hour.columns.every((c) => c.labelSpan === 1)).toBe(true);
    // Only the fine level labels; the coarse day level stays static.
    const day = scale.find((l) => l.id === "day")!;
    expect(day.columns.every((c) => c.labelSpan === undefined)).toBe(true);
  });

  it("draws ten-minute cells under an hour band on the 10 min span's rung", () => {
    const d0 = startOfDay(MON);
    const scale = buildTimeScale(d0, d0 + MS_PER_HOUR, 2880);
    expect(scale).toHaveLength(2);
    const [coarse, fine] = scale;
    expect(coarse.id).toBe("hour");
    expect(fine.id).toBe("minute");
    // Six cells to the hour, each exactly 20px wide at 2880 px/day.
    expect(fine.columns).toHaveLength(6);
    for (const c of fine.columns) expect(c.width).toBeCloseTo(20, 6);
    // Cells carry HH:MM clocks; the full hour is the major line, and at
    // 20px every cell is labeled (no merging).
    expect(fine.columns[0].label).toBe(formatClock(d0));
    expect(fine.columns[1].label).toBe(formatClock(d0 + 10 * 60_000));
    expect(fine.columns[0].major).toBe(true);
    expect(fine.columns[1].major).toBeUndefined();
    expect(fine.columns.every((c) => c.labelSpan === 1)).toBe(true);
    // Coarse: the hour band; its midnight column is major and carries the
    // day number, the rest just the hour number.
    expect(coarse.columns).toHaveLength(1);
    expect(coarse.columns[0].major).toBe(true);
    expect(coarse.columns[0].subLabel).toBeDefined();
  });

  it("merges minute labels into readable groups on the 1-minute rung", () => {
    const d0 = startOfDay(MON);
    const scale = buildTimeScale(d0, d0 + 2 * MS_PER_HOUR, 5760);
    const fine = scale[1];
    expect(fine.id).toBe("minute");
    expect(fine.columns).toHaveLength(120);
    // 4px cells → the smallest divisor of the hour clearing 20px labels:
    // every 5 minutes, starting at :00.
    const labeled = fine.columns.filter((c) => c.labelSpan != null);
    expect(labeled).toHaveLength(24);
    expect(fine.columns[0].labelSpan).toBe(5);
    expect(fine.columns[1].labelSpan).toBeUndefined(); // 00:01 — between labels
    expect(fine.columns[5].labelSpan).toBe(5); // 00:05 carries one
    expect(fine.columns[30].labelSpan).toBe(5); // 00:30 divides 5
    // Every hour boundary is a major line.
    expect(fine.columns.filter((c) => c.major)).toHaveLength(2);
  });

  it("breaks the day into 00/06/12/18 blocks on the 6-hour rung", () => {
    const d0 = startOfDay(MON);
    const scale = buildTimeScale(d0, d0 + 2 * MS_PER_DAY, 384);
    const [coarse, fine] = scale;
    expect(coarse.id).toBe("day");
    expect(fine.id).toBe("hour6");
    expect(fine.columns).toHaveLength(8);
    for (const c of fine.columns) expect(c.width).toBeCloseTo(384 / 4, 6);
    expect(fine.columns.map((c) => c.label)).toEqual([
      formatHour(d0),
      formatHour(d0 + 6 * MS_PER_HOUR),
      formatHour(d0 + 12 * MS_PER_HOUR),
      formatHour(d0 + 18 * MS_PER_HOUR),
      formatHour(d0 + MS_PER_DAY),
      formatHour(d0 + MS_PER_DAY + 6 * MS_PER_HOUR),
      formatHour(d0 + MS_PER_DAY + 12 * MS_PER_HOUR),
      formatHour(d0 + MS_PER_DAY + 18 * MS_PER_HOUR),
    ]);
    // Midnight blocks are the major lines.
    expect(fine.columns.filter((c) => c.major)).toHaveLength(2);
    expect(fine.columns[0].major).toBe(true);
    expect(fine.columns[1].major).toBeUndefined();
  });

  it("splits the day into AM/PM halves on the 12-hour rung", () => {
    const d0 = startOfDay(MON);
    const scale = buildTimeScale(d0, d0 + MS_PER_DAY, 192);
    const [coarse, fine] = scale;
    expect(coarse.id).toBe("day");
    expect(fine.id).toBe("dayhalf");
    expect(fine.columns).toHaveLength(2);
    for (const c of fine.columns) expect(c.width).toBeCloseTo(192 / 2, 6);
    expect(fine.columns.map((c) => c.label)).toEqual([
      formatDayPeriod(d0),
      formatDayPeriod(d0 + 12 * MS_PER_HOUR),
    ]);
    expect(fine.columns[0].major).toBe(true); // midnight
    expect(fine.columns[1].major).toBeUndefined();
  });

  it("centers 'now' in the visible timeline region, clamped to the scroll range", () => {
    // Centered: today's x minus half the *visible* viewport (no fixed block).
    expect(todayScrollLeft(1000, 600, 5000)).toBe(700);
    // A fixed column block shrinks the region "now" centers in — the line
    // lands at the middle of what's actually visible, not of the scroller.
    expect(todayScrollLeft(1000, 600, 5000, 200)).toBe(800);
    // Left clamp: "now" near the start never scrolls negative.
    expect(todayScrollLeft(100, 600, 5000)).toBe(0);
    // A wide fixed block shrinks the region, so the centering target shifts
    // right — and only clamps once "now" is left of that region's middle.
    expect(todayScrollLeft(100, 600, 5000, 500)).toBe(50);
    expect(todayScrollLeft(10, 600, 5000, 500)).toBe(0);
    // Right clamp: cannot scroll past the content edge (clamps against the
    // full viewport width, fixed block included).
    expect(todayScrollLeft(4900, 600, 5000)).toBe(4400);
    // Content narrower than the viewport → nowhere to scroll.
    expect(todayScrollLeft(300, 1200, 800)).toBe(0);
  });

  it("resolves named zoom spans through the preset table", () => {
    // Each named span names a rung on the ladder.
    expect(zoomForSpan("10min")).toBe(2880);
    expect(zoomForSpan("hour")).toBe(1152);
    expect(zoomForSpan("day")).toBe(384);
    expect(zoomForSpan("week")).toBe(192);
    expect(zoomForSpan("month")).toBe(96);
    expect(zoomForSpan("quarter")).toBe(16);
    // Same numbers the toolbar renders — one source of truth.
    expect(GANTT_ZOOM_PRESETS.map((p) => zoomForSpan(p.label.toLowerCase() as never))).toEqual(
      GANTT_ZOOM_PRESETS.map((p) => p.value),
    );
  });

  it("follows the visible grid: snap takes the finer of its unit and the rung cell", () => {
    const t = MON + 15 * 3_600_000 + 37 * 60_000; // 15:37 local
    // Classic semantics without the zoom argument.
    expect(snapDate(t, "day")).toBe(startOfDay(t));
    expect(snapDate(t, "none")).toBe(t);
    // Sub-day rungs refine every snap down to the cell grid.
    expect(snapDate(t, "day", 1152)).toBe(startOfHour(t)); // 1h cells
    expect(snapDate(t, "none", 1152)).toBe(startOfHour(t));
    expect(snapDate(t, "day", 384)).toBe(MON + 12 * 3_600_000); // 6h blocks
    expect(snapDate(t, "none", 2880)).toBe(MON + 15 * 3_600_000 + 30 * 60_000); // 10m cells
    expect(snapDate(t, "none", 3456)).toBe(MON + 15 * 3_600_000 + 35 * 60_000); // 5m cells
    // A snap never refines past its nominal boundary when the grid is coarser.
    expect(snapDate(t, "day", 96)).toBe(startOfDay(t)); // 1d cells
    expect(snapDate(t, "none", 96)).toBe(t);
    expect(snapDate(t, "week", 96)).toBe(startOfDay(t)); // day grid: week → day
    expect(snapDate(t, "week", 16)).toBe(startOfWeek(t)); // week cells
  });

  it("snaps to calendar-aligned cells", () => {
    const t = MON + 15 * 3_600_000 + 37 * 60_000 + 500; // 15:37:00.5
    expect(snapToCell(t, 60_000)).toBe(MON + 15 * 3_600_000 + 37 * 60_000);
    expect(snapToCell(t, 5 * 60_000)).toBe(MON + 15 * 3_600_000 + 35 * 60_000);
    expect(snapToCell(t, 3_600_000)).toBe(startOfHour(t));
    expect(snapToCell(t, 6 * 3_600_000)).toBe(MON + 12 * 3_600_000); // block from midnight
    expect(snapToCell(t, 12 * 3_600_000)).toBe(MON + 12 * 3_600_000);
    expect(snapToCell(t, MS_PER_DAY)).toBe(startOfDay(t));
    expect(snapToCell(t, MS_PER_WEEK)).toBe(startOfWeek(t));
    // Sub-hour cells are seeded inside the hour — never across its boundary.
    expect(snapToCell(MON + 3_600_000 - 5 * 60_000, 10 * 60_000)).toBe(MON + 50 * 60_000);
  });

  it("lands zoom on the nearest ladder rung", () => {
    expect(GANTT_ZOOM_LADDER.map((r) => r.pxPerDay)).toEqual([
      5760, 3456, 2880, 1728, 1152, 384, 192, 96, 16,
    ]);
    expect(rungForZoom(1152).id).toBe("1h");
    expect(rungForZoom(1151).id).toBe("1h"); // tiny offsets stay put
    expect(rungForZoom(700).id).toBe("1h"); // log-nearest to 1152 beats 384
    expect(rungForZoom(100).id).toBe("1d"); // 96 — the month span's rung
    expect(rungForZoom(10_000).id).toBe("1m"); // clamps to the ladder's fine end
    expect(rungForZoom(1).id).toBe("1w"); // and to its wide end
    expect(zoomForRung("10m")).toBe(2880);
  });

  it("steps one rung per zoom action and clamps at the bounds", () => {
    expect(stepRung(2880, "in")).toBe(3456); // 10m → 5m
    expect(stepRung(2880, "out")).toBe(1728); // 10m → 30m
    expect(stepRung(192, "out")).toBe(96); // week span → month span
    expect(stepRung(5760, "in")).toBe(5760); // the fine end holds
    expect(stepRung(16, "out")).toBe(16); // the wide end holds
    // Off-rung values quantise first, then step from that rung.
    expect(stepRung(500, "out")).toBe(192); // → 6h rung → out → 12h
    // Custom bounds shrink the steppable pool.
    expect(stepRung(192, "in", 192, 5760)).toBe(384);
    expect(stepRung(192, "out", 192, 5760)).toBe(192);
  });

  it("exposes six span presets and a minute-to-week zoom range", () => {
    expect(GANTT_ZOOM_PRESETS.map((p) => p.label)).toEqual([
      "10 min",
      "Hour",
      "Day",
      "Week",
      "Month",
      "Quarter",
    ]);
    expect(GANTT_ZOOM_PRESETS.map((p) => p.value)).toEqual([2880, 1152, 384, 192, 96, 16]);
    expect(GANTT_MIN_ZOOM).toBe(16);
    expect(GANTT_MAX_ZOOM).toBe(5760);
    // Every preset value is a rung of the ladder.
    for (const p of GANTT_ZOOM_PRESETS) expect(rungForZoom(p.value).pxPerDay).toBe(p.value);
    // The legacy hour-fine constant survives (deprecated, same value).
    expect(GANTT_HOUR_PX_PER_DAY).toBe(192);
  });

  it("formats durations compactly", () => {
    expect(formatDuration(MON, MON + 2 * MS_PER_DAY + 8 * 3_600_000)).toBe("2d 8h");
    expect(formatDuration(MON, MON + 1 * MS_PER_DAY)).toBe("1d");
  });
});

// Local helper to avoid an import cycle with time's startOfDay export name.
function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

describe("layout engine", () => {
  const tasks = sampleGanttTasks(new Date("2026-08-30T12:00:00Z"));
  const { rows, tasksById } = buildRows(tasks, sampleGanttLanes, undefined, 44);

  it("flattens lanes + hierarchy into ordered rows with geometry", () => {
    expect(rows.length).toBeGreaterThan(10);
    // First row is the first lane header.
    expect(rows[0].key).toBe("lane:design");
    expect(rows[0].isGroup).toBe(true);
    expect(rows[0].top).toBe(0);
    // A nested child is indented (depth 1) and positioned after its parent.
    const visual = rows.find((r) => r.key === "task:visual");
    const visualTokens = rows.find((r) => r.key === "task:visual-tokens");
    expect(visual?.depth).toBe(0);
    expect(visualTokens?.depth).toBe(1);
    expect(visualTokens?.top).toBeGreaterThan(visual!.top);
  });

  it("computes duration-weighted roll-up progress for groups", () => {
    const visual = tasksById.get("visual")!;
    const children = new Map<string, GanttTask[]>([
      ["visual", tasks.filter((t) => t.parent === "visual")],
    ]);
    const p = rollupProgress(visual, tasksById, children);
    // tokens: 3d @ 1.0, flow: 4d @ 0.5 → (3 + 2) / 7 ≈ 0.7143
    expect(p).toBeCloseTo(5 / 7, 5);
  });

  it("re-rolls a lane's progress with a previewed edit of one of its children", () => {
    // Baseline: matches the committed lane header value from buildRows.
    const committed = laneRollupProgress(tasks, "webapp");
    expect(committed).not.toBeNull();
    expect(committed!.laneId).toBe("eng");
    const laneRow = rows.find((r) => r.key === "lane:eng")!;
    expect(laneRow.progress).toBeTruthy();
    expect(committed!.progress).toBeCloseTo(laneRow.progress!, 5);

    // Preview a progress edit on a leaf (knob drag webapp-screens 0.2 → 0.8)
    // → the lane moves. (A group's own progress is ignored by the
    // leaf-based roll-up, so the edit must land on a leaf.)
    const screens = tasks.find((t) => t.id === "webapp-screens")!;
    const edited = laneRollupProgress(tasks, "webapp-screens", {
      ...screens,
      progress: 0.8,
    })!;
    expect(edited.progress).toBeGreaterThan(committed!.progress);

    // Preview a duration change (resize api's start +2 days shrinks its
    // duration weight, and api is 100% done) → the lane moves too.
    const api = tasks.find((t) => t.id === "api")!;
    const resized = laneRollupProgress(
      tasks,
      "api",
      { ...api, start: toMs(api.start) + 2 * MS_PER_DAY },
    )!;
    expect(resized.progress).not.toBeCloseTo(committed!.progress, 5);

    // Unknown task → null.
    expect(laneRollupProgress(tasks, "nope")).toBeNull();
  });

  it("taskRollupProgress: own value for leaves, descendant roll-up for groups, live with an override", () => {
    // Leaf → its own progress.
    expect(taskRollupProgress(tasks, "api")).toBeCloseTo(1, 5);
    // Group → duration-weighted roll-up of its descendants (matches
    // rollupProgress and the committed group row value from buildRows).
    const committed = taskRollupProgress(tasks, "visual");
    expect(committed).toBeCloseTo(5 / 7, 5);
    const groupRow = rows.find((r) => r.key === "task:visual")!;
    expect(groupRow.progress).toBeCloseTo(committed!, 5);
    // Live: preview a leaf edit (flow mockups 0.5 → 1.0) → the group moves.
    const flow = tasks.find((t) => t.id === "visual-flow")!;
    const live = taskRollupProgress(tasks, "visual", { ...flow, progress: 1 });
    expect(live).toBeCloseTo(1, 5);
    expect(taskRollupProgress(tasks, "nope")).toBeNull();
  });

  it("collapses a lane to its header row when open === false", () => {
    const closedLanes = sampleGanttLanes.map((l) => (l.id === "eng" ? { ...l, open: false } : l));
    const { rows: collapsed } = buildRows(tasks, closedLanes, undefined, 44);
    const engRows = collapsed.filter((r) => r.lane?.id === "eng" || r.task?.lane === "eng");
    // Only the eng lane header remains.
    expect(engRows.filter((r) => r.task == null)).toHaveLength(1);
    expect(engRows.filter((r) => r.task != null)).toHaveLength(0);
  });

  it("reorders a top-level row within its lane", () => {
    // In the eng lane the input order is api, webapp, qa. Move webapp before api.
    const { order, tasks: outTasks } = applyRowReorder(tasks, "webapp", "api", undefined);
    const engIdx = (id: string) => order.indexOf(id);
    expect(engIdx("webapp")).toBeLessThan(engIdx("api"));
    expect(engIdx("api")).toBeLessThan(engIdx("qa"));
    // Top-level drags never reorder the flat tasks array.
    expect(outTasks).toBe(tasks);
  });

  it("reorders a child among its siblings without touching the top-level order", () => {
    // visual-tokens and visual-flow are siblings under "visual".
    const before = applyRowReorder(tasks, "visual-flow", "visual-tokens", undefined);
    expect(before.tasks).not.toBe(tasks);
    // Top-level order is untouched (same as a no-op top-level drop).
    expect(before.order).toEqual(applyRowReorder(tasks, "api", "api", undefined).order);
    const kids = before.tasks
      .filter((t) => t.parent === "visual")
      .map((t) => t.id);
    expect(kids).toEqual(["visual-flow", "visual-tokens"]);
    // Dropping a child onto itself or in another group is a no-op.
    const self = applyRowReorder(tasks, "visual-flow", "visual-flow", undefined);
    expect(self.tasks).toBe(tasks);
    const cross = applyRowReorder(tasks, "visual-flow", "webapp", undefined);
    expect(cross.tasks).toBe(tasks);
    // `null` appends to the end of the sibling list.
    const end = applyRowReorder(tasks, "visual-tokens", null, undefined);
    expect(
      end.tasks.filter((t) => t.parent === "visual").map((t) => t.id),
    ).toEqual(["visual-flow", "visual-tokens"]);
  });

  it("reorderPreviewTop resolves the insertion line from the displayed order", () => {
    const api = rows.find((r) => r.key === "task:api")!;
    // Inserting before a row → that row's top edge.
    expect(reorderPreviewTop(rows, "task:webapp", "api")).toBe(api.top);
    // Dropping at the lane's end → the first row of the next foreign lane
    // (segments are contiguous), or the bottom of the body.
    const webapp = rows.find((r) => r.key === "task:webapp")!;
    let expected: number;
    for (let i = rows.indexOf(webapp) + 1; i < rows.length; i++) {
      const r = rows[i];
      const rLane = r.task ? (r.task.lane ?? "") : (r.lane?.id ?? "");
      if (rLane !== "eng") {
        expected = r.top;
        break;
      }
    }
    expected ??= rows.reduce((sum, r) => sum + r.height, 0);
    expect(reorderPreviewTop(rows, "task:webapp", null)).toBe(expected);
    // A child's end drop sits at the bottom of its parent's visible block.
    const flowRow = rows.find((r) => r.key === "task:visual-flow")!;
    expect(reorderPreviewTop(rows, "task:visual-tokens", null)).toBe(
      flowRow.top + flowRow.height,
    );
    // Unknown drag key → null.
    expect(reorderPreviewTop(rows, "task:nope", null)).toBeNull();
  });

  it("no-ops a reorder onto itself or across lanes", () => {
    const before = applyRowReorder(tasks, "api", "api", undefined);
    expect(before.order).toEqual(applyRowReorder(tasks, "api", "api", undefined).order);
    // "docs" is in the launch lane; dropping "api" (eng) before it is a no-op.
    const cross = applyRowReorder(tasks, "api", "docs", undefined);
    const engOrder = cross.order.filter((id) => ["api", "webapp", "qa"].includes(id));
    expect(engOrder).toEqual(["api", "webapp", "qa"]);
  });

  it("decides before/after at the hovered block's midpoint", () => {
    const apiRow = rows.find((r) => r.key === "task:api")!;
    const qaRow = rows.find((r) => r.key === "task:qa")!;
    // Upper half of "api" → before "api" (drag webapp above api).
    expect(
      resolveDropBeforeId(rows, tasksById, "task:webapp", apiRow.top + apiRow.height * 0.25)
        .beforeId,
    ).toBe("api");
    // Lower half of "api" → after "api" = before the next block ("qa"):
    // moving webapp *down one* happens once the pointer is past api's
    // midpoint — not "almost over the second item".
    expect(
      resolveDropBeforeId(rows, tasksById, "task:webapp", apiRow.top + apiRow.height * 0.75)
        .beforeId,
    ).toBe("qa");
    // Above the first block (lane header band) → top of the lane.
    expect(
      resolveDropBeforeId(rows, tasksById, "task:webapp", apiRow.top - 10).beforeId,
    ).toBe("api");
    // Below the last block → end of the lane (`null`).
    expect(
      resolveDropBeforeId(rows, tasksById, "task:webapp", qaRow.top + qaRow.height + 10).beforeId,
    ).toBeNull();
  });

  it("keeps the preview while the pointer is over the dragged block (incl. a fresh press)", () => {
    const webappRow = rows.find((r) => r.key === "task:webapp")!;
    // The press itself: pointer inside the dragged row's band → nothing is
    // decided yet (no shift on press).
    const press = resolveDropBeforeId(
      rows,
      tasksById,
      "task:webapp",
      webappRow.top + webappRow.height * 0.5,
    );
    expect(press.beforeId).toBeUndefined();
    // A previous decision is kept while the pointer hovers the dragged
    // object (its expanded block, here: webapp + its children).
    const shellRow = rows.find((r) => r.key === "task:webapp-shell")!;
    const overObject = resolveDropBeforeId(
      rows,
      tasksById,
      "task:webapp",
      shellRow.top + shellRow.height * 0.5,
      "api",
    );
    expect(overObject.beforeId).toBe("api");
    // A decided target switches as soon as the pointer crosses a
    // neighbouring block's midpoint, despite the previous one.
    const apiRow = rows.find((r) => r.key === "task:api")!;
    const decided = resolveDropBeforeId(
      rows,
      tasksById,
      "task:webapp",
      apiRow.top + apiRow.height * 0.25,
      "qa",
    );
    expect(decided.beforeId).toBe("api");
  });

  it("reorders children among their siblings within the group", () => {
    const tokensRow = rows.find((r) => r.key === "task:visual-tokens")!;
    const flowRow = rows.find((r) => r.key === "task:visual-flow")!;
    const visualRow = rows.find((r) => r.key === "task:visual")!;
    // Upper half of the sibling → before it.
    expect(
      resolveDropBeforeId(rows, tasksById, "task:visual-tokens", flowRow.top + flowRow.height * 0.25)
        .beforeId,
    ).toBe("visual-flow");
    // Lower half of the sibling → after it (end of the siblings: `null`).
    expect(
      resolveDropBeforeId(rows, tasksById, "task:visual-tokens", flowRow.top + flowRow.height * 0.75)
        .beforeId,
    ).toBeNull();
    // Over the group's own header row → first sibling (top of the group).
    expect(
      resolveDropBeforeId(rows, tasksById, "task:visual-tokens", visualRow.top + visualRow.height * 0.5)
        .beforeId,
    ).toBe("visual-flow");
    // Far below the group (another top-level row) → end of the siblings,
    // never a cross-group move.
    const apiRow = rows.find((r) => r.key === "task:api")!;
    expect(
      resolveDropBeforeId(rows, tasksById, "task:visual-tokens", apiRow.top + apiRow.height * 0.5)
        .beforeId,
    ).toBeNull();
    // The pointer over the dragged child's own row keeps the preview.
    const overSelf = resolveDropBeforeId(
      rows,
      tasksById,
      "task:visual-tokens",
      tokensRow.top + tokensRow.height * 0.5,
    );
    expect(overSelf.beforeId).toBeUndefined();
  });

  it("reorderDragSubtree spans the visible block of an open group", () => {
    const webapp = reorderDragSubtree(rows, "task:webapp");
    expect(webapp?.map((r) => r.key)).toEqual([
      "task:webapp",
      "task:webapp-shell",
      "task:webapp-screens",
      "task:webapp-polish",
    ]);
    // A leaf subtree is a single row.
    const api = reorderDragSubtree(rows, "task:api");
    expect(api?.map((r) => r.key)).toEqual(["task:api"]);
    // A collapsed group (open === false) hides its children → single row.
    const collapsed = buildRows(
      tasks.map((t) => (t.id === "webapp" ? { ...t, open: false } : t)),
    ).rows;
    expect(reorderDragSubtree(collapsed, "task:webapp")?.map((r) => r.key)).toEqual([
      "task:webapp",
    ]);
    expect(reorderDragSubtree(rows, "task:nope")).toBeNull();
  });
});

describe("drag / interaction math", () => {
  it("moves a task, preserving duration, snapped to the unit", () => {
    const s = toMs("2026-01-01T08:00:00Z");
    const e = toMs("2026-01-05T08:00:00Z");
    const { start, end } = applyDragDates({ kind: "move", originStart: s, originEnd: e }, 64, 16, "day");
    // 64px @ 16px/day = 4 days → Jan 5 (snapped to day boundary).
    expect(start).toBe(toMs("2026-01-05T00:00:00Z"));
    expect(end - start).toBe(4 * MS_PER_DAY);
  });

  it("clamps a resize to the minimum duration", () => {
    const s = toMs("2026-01-01T00:00:00Z");
    const e = toMs("2026-01-02T00:00:00Z");
    const r = applyDragDates({ kind: "resize-start", originStart: s, originEnd: e }, 400, 16, "none");
    expect(r.end - r.start).toBe(3_600_000); // one-hour minimum
  });

  it("refines drags onto the current rung's cell grid", () => {
    const s = new Date(2026, 0, 1, 9, 15).getTime(); // 09:15 local
    const e = s + 2 * MS_PER_DAY;
    // On the 1h rung 12px is a quarter-hour → 09:30, snapped down to 09:00
    // even with snap=none — the visible cell owns the drag.
    const moved = applyDragDates({ kind: "move", originStart: s, originEnd: e }, 12, 1152, "day");
    expect(moved.start).toBe(new Date(2026, 0, 1, 9, 0).getTime());
    expect(moved.end - moved.start).toBe(2 * MS_PER_DAY);
    const free = applyDragDates({ kind: "move", originStart: s, originEnd: e }, 12, 1152, "none");
    expect(free.start).toBe(new Date(2026, 0, 1, 9, 0).getTime());
    // On the 6h rung the free drag lands on the block: 12px = 45min →
    // 10:00 → the 06:00 block.
    const block = applyDragDates({ kind: "move", originStart: s, originEnd: e }, 12, 384, "none");
    expect(block.start).toBe(new Date(2026, 0, 1, 6, 0).getTime());
    // On the day rung, snap=none still moves freely.
    const below = applyDragDates({ kind: "move", originStart: s, originEnd: e }, 12, 96, "none");
    expect(below.start).toBe(s + (12 / 96) * MS_PER_DAY);
  });

  it("commits edits as ISO dates and short-circuits no-ops", () => {
    const t: GanttTask = { id: "a", name: "A", start: "2026-01-01T00:00:00Z", end: "2026-01-03T00:00:00Z" };
    const same = commitDragEdit(t, toMs(t.start), toMs(t.end));
    expect(same).toBe(t);
    const moved = commitDragEdit(t, toMs(t.start) + MS_PER_DAY, toMs(t.end) + MS_PER_DAY);
    expect(moved).not.toBe(t);
    expect(moved.start).not.toBe(t.start);
  });

  it("computes progress from the pointer within the bar", () => {
    expect(progressFromPointer(50, 0, 100)).toBeCloseTo(0.5, 2);
    expect(progressFromPointer(200, 0, 100)).toBe(1);
    expect(progressFromPointer(-20, 0, 100)).toBe(0);
  });

  it("routes a finish-to-start arrow into the target's left edge via a clear channel", () => {
    const from = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false };
    const to = { taskId: "b", left: 220, width: 80, top: 88, height: 44, milestone: false };
    const { d, arrow, from: fp, to: tp } = linkPath(from, to, "fs");
    // Ports sit exactly on the bar edges: source RIGHT (100+80), target LEFT (220).
    expect(fp).toEqual({ x: 180, y: 22 });
    expect(tp).toEqual({ x: 220, y: 110 });
    // Departs the source right edge at the port, then routes through a vertical
    // channel in the gap between the two bars (x = midpoint of 180 and 220 = 200).
    expect(d.startsWith("M 184.5 22")).toBe(true);
    expect(d).toContain("200"); // the clear vertical channel between the bars
    expect(arrow).toBeDefined();
    // The arrowhead tip stops 8px short of the target's left edge (LINK_PORT_CLEAR),
    // pointing at the port dot instead of hiding under it.
    expect(arrow!.startsWith("212,110")).toBe(true);
  });

  it("routes a going-back (overlapping) link through the clear band into the target's left edge", () => {
    // Target starts before the source finishes: there is no horizontal gap, so
    // the connector steps out of the source row into the clear band (the row
    // boundary, where no bar is drawn), travels across it left of both bars,
    // and still enters the target's LEFT edge — it never crosses a bar and
    // never enters the "children" (right) side.
    const from = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false }; // right = 180
    const to = { taskId: "b", left: 140, width: 80, top: 88, height: 44, milestone: false }; // left = 140
    const { d, arrow, to: tp } = linkPath(from, to, "fs");
    // Enters the target's LEFT edge (140), pointing right.
    expect(tp).toEqual({ x: 140, y: 110 });
    expect(arrow!.startsWith("132,110")).toBe(true);
    // Travels across the clear band at the source row's bottom boundary (y = 44),
    // hugging LINK_ENTRY_CLEAR left of the target's left edge (x = 140 - 25 = 115)
    // so the elbow + arrowhead keep a straight approach into the port.
    expect(d).toContain("44"); // the clear row-boundary band
    expect(d).toContain("115"); // channel at the target's entry clearance
  });

  it("rubber previews the exact committed path when the pointer is over a target bar", () => {
    const source = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false };
    const target = { taskId: "b", left: 220, width: 80, top: 88, height: 44, milestone: false };
    const snapped = rubberLinkPath(source, 230, 110, target);
    const committed = linkPath(source, target, "fs");
    // The preview is identical to the committed connector (same path + ports).
    expect(snapped.d).toBe(committed.d);
    expect(snapped.from).toEqual(committed.from);
    expect(snapped.to).toEqual(committed.to);
    expect(snapped.arrow).toBe(committed.arrow);
    // It routes in the clear channel (does not cross either bar).
    expect(snapped.d).toContain("200");
  });

  it("swings a link around the right of every bar when a bar blocks the gap", () => {
    // Source row 0 (right edge 180), target row 2 (left edge 240): a gap
    // exists, but the intermediate bar (row 1, spanning 150→270) fills it.
    // The route must swing out to the right of every bar in the corridor
    // (x = 320 + 6 = 326), drop to the target row's clear band (a row
    // boundary), travel back along it, and enter the target's left port.
    const from = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false };
    const to = { taskId: "b", left: 240, width: 80, top: 88, height: 44, milestone: false };
    const obstacle = { taskId: "c", left: 150, width: 120, top: 44, height: 44, milestone: false };
    const { d, arrow } = linkPath(from, to, "fs", 0, 0, [obstacle]);
    expect(d).toContain("326"); // outside column: right of every bar in the corridor
    expect(d).toContain("221"); // the band travel stops 6px short of the drop corner (x = 215 + 6; 215 = 240 - 25)
    expect(arrow!.startsWith("232,110")).toBe(true);
  });

  it("keeps the channel in a clear column when a bar blocks the gap middle", () => {
    // Gap (186, 294), midpoint 240 — blocked by the intermediate bar
    // (174→246 expanded). The channel slides to the nearest clear column
    // (246) instead of crossing the bar.
    const from = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false };
    const to = { taskId: "b", left: 300, width: 80, top: 88, height: 44, milestone: false };
    const obstacle = { taskId: "c", left: 180, width: 60, top: 44, height: 44, milestone: false };
    const { d } = linkPath(from, to, "fs", 0, 0, [obstacle]);
    expect(d).toContain("246"); // clear column hugging the blocking bar's right edge
  });

  it("steps a going-back link left of a blocking bar when the tight slot is taken", () => {
    // Tight slot (x = 129) is blocked by the intermediate bar (104→176
    // expanded); the drop column steps to the nearest clear one (x = 104).
    const from = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false };
    const to = { taskId: "b", left: 140, width: 80, top: 88, height: 44, milestone: false };
    const obstacle = { taskId: "c", left: 110, width: 60, top: 44, height: 44, milestone: false };
    const { d } = linkPath(from, to, "fs", 0, 0, [obstacle]);
    expect(d).toContain("104"); // clear column hugging the blocking bar's left edge
    expect(d).toContain("44"); // still travels the clear row-boundary band
  });

  it("keeps the dangling rubber band clear of intermediate bars", () => {
    const source = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false };
    const obstacle = { taskId: "c", left: 200, width: 100, top: 44, height: 44, milestone: false };
    // Pointer (280, 110) sits in the blocking bar's column (194→306 expanded);
    // the preview descends in the nearest clear column (306) instead.
    const { d } = rubberLinkPath(source, 280, 110, undefined, [obstacle]);
    expect(d).toContain("306");
    expect(d.startsWith("M 184.5 22")).toBe(true);
    expect(d).not.toContain("L 280 22"); // the vertical run is not at the pointer x
  });

  it("rubber snapped preview matches the committed path, obstacles included", () => {
    const source = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false };
    const target = { taskId: "b", left: 240, width: 80, top: 88, height: 44, milestone: false };
    const obstacle = { taskId: "c", left: 150, width: 120, top: 44, height: 44, milestone: false };
    const snapped = rubberLinkPath(source, 280, 110, target, [obstacle]);
    const committed = linkPath(source, target, "fs", 0, 0, [obstacle]);
    expect(snapped.d).toBe(committed.d);
    expect(snapped.arrow).toBe(committed.arrow);
    expect(committed.d).toContain("326"); // the detour is shared by both
  });

  it("rubber dangles to the pointer, routed clear of the source bar", () => {
    const source = { taskId: "a", left: 100, width: 80, top: 0, height: 44, milestone: false }; // right = 180
    // Dangling to the right: a simple out-and-over run that stays right of the source.
    const right = rubberLinkPath(source, 260, 60);
    expect(right.d.startsWith("M 184.5 22")).toBe(true);
    expect(right.arrow).toBeUndefined(); // no target → no arrowhead
    // Dangling to the left: steps into the clear band (row boundary y = 44) so
    // it never crosses the source bar.
    const left = rubberLinkPath(source, 40, 130);
    expect(left.d).toContain("44"); // the clear row-boundary band
    expect(left.arrow).toBeUndefined();
  });

  it("resolves links to draw-ready paths and skips dangling ones", () => {
    const tasks = sampleGanttTasks(new Date("2026-08-30T12:00:00Z"));
    const { tasksById } = buildRows(tasks, sampleGanttLanes);
    const bars = new Map(
      tasks.filter((t) => ["research", "wireframes"].includes(t.id)).map((t) => {
        const s = toMs(t.start);
        const left = dateToX(s, s - 7 * MS_PER_DAY, 16);
        return [t.id, { taskId: t.id, left, width: 80, top: 0, height: 44, milestone: false }];
      }),
    );
    const paths = computeLinkPaths(sampleGanttLinks(), bars, "blue");
    // Only the research→wireframes link has both bars present.
    expect(paths).toHaveLength(1);
    expect(paths[0].link.source).toBe("research");
    expect(tasksById.size).toBe(tasks.length);
  });

  it("allocates overlapping vertical channels to stable adjacent lanes", () => {
    // Two "going back" links whose vertical drops overlap in y and naturally
    // prefer different clear columns. They must remain visibly independent.
    const bar = (
      taskId: string,
      left: number,
      width: number,
      top: number,
    ): GanttBarGeometry => ({ taskId, left, width, top, height: 44, milestone: false });
    const a0 = bar("a0", 250, 100, 0); // A source  (right edge 350)
    const b0 = bar("b0", 200, 90, 44); // B source  (right edge 290)
    const c = bar("c", 230, 80, 88); // obstacle in the way
    const b1 = bar("b1", 120, 80, 176); // B target (left edge 120)
    const a1 = bar("a1", 90, 220, 220); // A target  (left edge 90)
    const bars = new Map([a0, b0, c, b1, a1].map((g) => [g.taskId, g]));
    const links: GanttLink[] = [
      { source: "a0", target: "a1", type: "fs" },
      { source: "b0", target: "b1", type: "fs" },
    ];
    const paths = computeLinkPaths(links, bars, "blue");
    expect(paths).toHaveLength(2);

    const dropX = (pts: readonly [number, number][]): number => {
      let best = 0;
      let bestLen = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        if (pts[i][0] === pts[i + 1][0]) {
          const len = Math.abs(pts[i][1] - pts[i + 1][1]);
          if (len > 1 && len > bestLen) {
            bestLen = len;
            best = pts[i][0];
          }
        }
      }
      return best;
    };

    const xa = dropX(paths[0].points);
    const xb = dropX(paths[1].points);
    expect(Math.abs(xa - xb)).toBeGreaterThanOrEqual(LINK_LANE_SPACING);
    expect(xa).toBe(65);
    expect(xb).toBe(95);

    const reversed = computeLinkPaths([...links].reverse(), bars, "blue");
    for (const path of paths) {
      const match = reversed.find(
        (candidate) =>
          candidate.link.source === path.link.source &&
          candidate.link.target === path.link.target,
      );
      expect(match).toBeDefined();
      expect(dropX(match!.points)).toBe(dropX(path.points));
    }
  });

  it("keeps adjacent lanes near each route's preferred entry clearance", () => {
    // Two band drops share a corridor and both pass the middle bar `c`. Their
    // natural columns (35 and 54) put the group's mean (44.5) inside A's
    // entry-clearance window but a mean-based placement would float there at
    // an arbitrary margin. Lane allocation retains both safe preferences.
    const bar = (
      taskId: string,
      left: number,
      width: number,
      top: number,
    ): GanttBarGeometry => ({ taskId, left, width, top, height: 44, milestone: false });
    const a0 = bar("a0", 300, 100, 0); // A source (right edge 400)
    const b0 = bar("b0", 300, 100, 44); // B source (right edge 400)
    const c = bar("c", 100, 80, 88); // passed by both drops
    const a1 = bar("a1", 60, 200, 220); // A target (left edge 60)
    const b1 = bar("b1", 90, 200, 264); // B target (left edge 90)
    const bars = new Map([a0, b0, c, a1, b1].map((g) => [g.taskId, g]));
    const links: GanttLink[] = [
      { source: "a0", target: "a1", type: "fs" },
      { source: "b0", target: "b1", type: "fs" },
    ];
    const paths = computeLinkPaths(links, bars, "blue");
    expect(paths).toHaveLength(2);

    const dropX = (pts: readonly [number, number][]): number => {
      let best = 0;
      let bestLen = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        if (pts[i][0] === pts[i + 1][0]) {
          const len = Math.abs(pts[i][1] - pts[i + 1][1]);
          if (len > 1 && len > bestLen) {
            bestLen = len;
            best = pts[i][0];
          }
        }
      }
      return best;
    };

    const xa = dropX(paths[0].points);
    const xb = dropX(paths[1].points);
    expect(xa).toBe(a1.left - LINK_ENTRY_CLEAR);
    expect(xb).toBe(54);
    expect(Math.abs(xa - xb)).toBeGreaterThanOrEqual(LINK_LANE_SPACING);
  });
});

describe("link fan slots (port distribution)", () => {
  const bar = (
    taskId: string,
    left: number,
    width: number,
    top: number,
  ): GanttBarGeometry => ({ taskId, left, width, top, height: 44, milestone: false });

  it("a single link stays centred on both edges", () => {
    const s = bar("s", 100, 80, 0);
    const t = bar("t", 250, 80, 44);
    const bars = new Map([s, t].map((g) => [g.taskId, g]));
    const fan = computeLinkFanOffsets([{ source: "s", target: "t" }], bars);
    expect(fan.bars.get("s")!.out).toEqual([0]);
    expect(fan.bars.get("t")!.inc).toEqual([0]);
    expect(fan.perLink).toEqual([{ src: 0, tgt: 0 }]);
  });

  it("two links sharing a source fan out ±8, ordered by the other endpoint's Y", () => {
    const s = bar("s", 100, 80, 0); // centre y 22
    const tUp = bar("tUp", 250, 80, 88); // centre y 110
    const tDown = bar("tDown", 250, 80, 176); // centre y 198
    const bars = new Map([s, tUp, tDown].map((g) => [g.taskId, g]));
    const links = [
      { source: "s", target: "tDown" }, // listed first, but the lower target
      { source: "s", target: "tUp" },
    ];
    const fan = computeLinkFanOffsets(links, bars);
    // bar height 44 → visual 24 → spacing min(16, (24-8)/(2-1)) = 16 → ±8.
    // Dense slots in slot order (top → bottom): tUp takes -8, tDown +8.
    expect(fan.bars.get("s")!.out).toEqual([-8, 8]);
    // Per-link: the listed-first link (lower target) gets the lower slot.
    expect(fan.perLink[0].src).toBe(8);
    expect(fan.perLink[1].src).toBe(-8);
    expect(fan.bars.get("tUp")!.inc).toEqual([0]);
    expect(fan.bars.get("tDown")!.inc).toEqual([0]);
  });

  it("three links clamp to the bar edge (−8, 0, +8)", () => {
    const s = bar("s", 100, 80, 0);
    const t1 = bar("t1", 250, 80, 88);
    const t2 = bar("t2", 250, 80, 132);
    const t3 = bar("t3", 250, 80, 176);
    const bars = new Map([s, t1, t2, t3].map((g) => [g.taskId, g]));
    const links = [
      { source: "s", target: "t1" },
      { source: "s", target: "t2" },
      { source: "s", target: "t3" },
    ];
    const fan = computeLinkFanOffsets(links, bars);
    // spacing min(16, (24-8)/(3-1)) = 8 → −8, 0, +8 (all within ±8).
    expect(fan.bars.get("s")!.out).toEqual([-8, 0, 8]);
  });

  it("computeLinkPaths routes shared-source links through the fan slots", () => {
    const s = bar("s", 100, 80, 0);
    const t1 = bar("t1", 250, 80, 88);
    const t2 = bar("t2", 250, 80, 176);
    const bars = new Map([s, t1, t2].map((g) => [g.taskId, g]));
    const links = [
      { source: "s", target: "t1" },
      { source: "s", target: "t2" },
    ];
    const paths = computeLinkPaths(links, bars, "blue");
    expect(paths).toHaveLength(2);
    // Port y's differ by the 16px fan spread (not stacked on one point).
    const dy = Math.abs(paths[0].from.y - paths[1].from.y);
    expect(dy).toBeCloseTo(16, 5);
    // The upper target departs from the upper port.
    const up = paths.find((p) => p.link.target === "t1")!;
    const down = paths.find((p) => p.link.target === "t2")!;
    expect(up.from.y).toBeLessThan(down.from.y);
  });

  it("fanHandleOffset keeps the fan's spacing from existing ports", () => {
    // Empty side → bar centre.
    expect(fanHandleOffset(24, [])).toBe(0);
    // A single centred port → the handle floats LINK_FAN_MAX_SPREAD away,
    // toward the top edge (into the row padding), never on the port.
    expect(fanHandleOffset(24, [0])).toBe(-16);
    // Two ports at ±8 → the centre still reads clear of both (8px, the fan's
    // own port spacing) → it stays centred.
    expect(fanHandleOffset(24, [-8, 8])).toBe(0);
    // Crowded side (centre port plus ±8) → no slot keeps the spacing, so the
    // handle falls back to the largest free gap (the top edge gap).
    expect(fanHandleOffset(24, [-8, 0, 8])).toBeCloseTo(-15, 5);
  });

  it("rubberLinkPath departs from the requested slot offset", () => {
    const s = bar("s", 100, 80, 0);
    const plain = rubberLinkPath(s, 400, 200);
    const offset = rubberLinkPath(s, 400, 200, undefined, [], 5);
    expect(offset.from.y).toBeCloseTo(plain.from.y + 5, 5);
  });
});

describe("dependency crossing hops and drawing bounds", () => {
  const horizontal: [number, number][] = [[0, 22], [100, 22]];
  const vertical: [number, number][] = [[50, 0], [50, 44]];

  it("adds a hop only to the horizontal route at a true crossing", () => {
    const changed = ganttCrossingPaths(
      [
        { id: "horizontal", points: horizontal },
        { id: "vertical", points: vertical },
      ],
      6,
    );
    expect(changed.get("horizontal")?.d).toContain("A 6 6");
    expect(changed.get("vertical")).toBeUndefined();
    expect(Math.min(...changed.get("horizontal")!.hitPoints.map((point) => point[1])))
      .toBeCloseTo(16, 5);
  });

  it("does not add a hop for an endpoint touch or parallel overlap", () => {
    const changed = ganttCrossingPaths(
      [
        { id: "horizontal", points: horizontal },
        { id: "touch", points: [[100, 22], [100, 66]] },
        { id: "parallel", points: [[20, 22], [80, 22]] },
      ],
      6,
    );
    expect(changed.size).toBe(0);
  });

  it("gives the visible hop priority over the line underneath", () => {
    const crossing = ganttCrossingPaths(
      [
        { id: "horizontal", points: horizontal },
        { id: "vertical", points: vertical },
      ],
      6,
    ).get("horizontal")!;
    const h: GanttLinkPath = {
      link: { id: "horizontal", source: "hs", target: "ht" },
      d: crossing.d,
      points: crossing.hitPoints,
      hopPoints: crossing.hopPoints,
      from: { x: 0, y: 22 },
      to: { x: 100, y: 22 },
      type: "fs",
    };
    const v: GanttLinkPath = {
      link: { id: "vertical", source: "vs", target: "vt" },
      d: "M 50 0 L 50 44",
      points: vertical,
      from: { x: 50, y: 0 },
      to: { x: 50, y: 44 },
      type: "fs",
    };
    // The vertical link is listed first and occupies the same apex point, but
    // the bridge is the visible foreground route there.
    expect(pickLinkAt([v, h], 50, 16)?.link.id).toBe("horizontal");
  });

  it("keeps the minimum gutter and expands for routed geometry", () => {
    expect(ganttLinkLayerWidth([], 300)).toBe(300 + LINK_RIGHT_GUTTER);
    const path: GanttLinkPath = {
      link: { id: "outside", source: "s", target: "t" },
      d: "M 100 0 L 360 0",
      points: [[100, 0], [360, 0]],
      arrow: "400,0 393,-4 393,4",
      from: { x: 100, y: 0 },
      to: { x: 360, y: 0 },
      type: "fs",
    };
    expect(ganttLinkLayerWidth([path], 300)).toBe(408);
  });

  it("stops reserving scroll width past a horizon-clamped window", () => {
    const path: GanttLinkPath = {
      link: { id: "far", source: "s", target: "t" },
      d: "M 100 0 L 5000 0",
      points: [[100, 0], [5000, 0]],
      arrow: "5040,0 5033,-4 5033,4",
      from: { x: 100, y: 0 },
      to: { x: 5000, y: 0 },
      type: "fs",
    };
    // Uncapped, the off-window endpoint rules the scroll content…
    expect(ganttLinkLayerWidth([path], 300)).toBe(5048);
    // …but a clamped rung clips the route (and stubs inside the gutter),
    // so the layer ends at the window + minimum gutter.
    expect(ganttLinkLayerWidth([path], 300, 300)).toBe(300 + LINK_RIGHT_GUTTER);
  });
});

describe("pickLinkAt / linkDistance (hit radius)", () => {
  const mk = (id: string, points: [number, number][]): GanttLinkPath => ({
    link: { id, source: `${id}-s`, target: `${id}-t` },
    d: "M 0 0",
    points,
    from: { x: points[0][0], y: points[0][1] },
    to: { x: points[points.length - 1][0], y: points[points.length - 1][1] },
    type: "fs",
  });

  it("picks the nearest link when two connectors run close together", () => {
    const a = mk("a", [[0, 0], [100, 0]]);
    const b = mk("b", [[0, 4], [100, 4]]); // 4px below a
    // 1px from a, 3px from b → a wins.
    expect(pickLinkAt([a, b], 50, 1)?.link.id).toBe("a");
    // 3px from a, 1px from b → b wins (nearest, not first).
    expect(pickLinkAt([a, b], 50, 3)?.link.id).toBe("b");
  });

  it("breaks exact ties to the earlier link (deterministic)", () => {
    const a = mk("a", [[0, 0], [100, 0]]);
    const b = mk("b", [[0, 4], [100, 4]]);
    expect(pickLinkAt([a, b], 50, 2)?.link.id).toBe("a"); // 2px from both
  });

  it("returns null when the pointer is outside the hit radius", () => {
    const a = mk("a", [[0, 0], [100, 0]]);
    expect(pickLinkAt([a], 50, LINK_HIT_RADIUS + 0.5)).toBeNull();
    expect(pickLinkAt([a], 50, LINK_HIT_RADIUS - 0.5)?.link.id).toBe("a");
    // Honours a custom (tighter) radius.
    expect(pickLinkAt([a], 50, 3, 2)).toBeNull();
    expect(pickLinkAt([a], 50, 2, 2)?.link.id).toBe("a");
  });

  it("measures perpendicular distance to oblique and vertical legs", () => {
    const diag = mk("d", [[0, 0], [100, 100]]);
    // (50, 42) is 8/sqrt(2)≈5.66px off the diagonal → within radius 6.
    expect(pickLinkAt([diag], 50, 42)?.link.id).toBe("d");
    const vert = mk("v", [[50, 0], [50, 40]]);
    expect(pickLinkAt([vert], 53, 20)?.link.id).toBe("v"); // 3px right of the leg
    expect(pickLinkAt([vert], 58, 20)).toBeNull(); // 8px → outside
  });

  it("also hits near the route endpoints (port nodes)", () => {
    const a = mk("a", [[0, 0], [100, 0]]);
    expect(pickLinkAt([a], 4, 0)?.link.id).toBe("a"); // just past the start
    expect(pickLinkAt([a], 96, 0)?.link.id).toBe("a"); // just before the end
  });

  it("linkDistance is the min over all segments (Infinity for empty)", () => {
    expect(linkDistance([[0, 0], [10, 0], [10, 10]], 5, 3)).toBe(3);
    expect(linkDistance([], 5, 5)).toBe(Infinity);
  });

  it("computeLinkPaths exposes the raw route points for hit-testing", () => {
    const bars = new Map<string, GanttBarGeometry>([
      [
        "s",
        { taskId: "s", left: 100, width: 100, top: 44, height: 44, milestone: false },
      ],
      [
        "t",
        { taskId: "t", left: 250, width: 80, top: 132, height: 44, milestone: false },
      ],
    ]);
    const paths = computeLinkPaths(
      [{ id: "l", source: "s", target: "t" }],
      bars,
      "blue",
    );
    expect(paths).toHaveLength(1);
    expect(paths[0].points.length).toBeGreaterThanOrEqual(2);
    // The polyline departs from the source port and lands on the target port
    // (the endpoints sit at the port node's edge, i.e. within its radius).
    const [px0, py0] = paths[0].points[0];
    expect(Math.hypot(px0 - paths[0].from.x, py0 - paths[0].from.y)).toBeLessThanOrEqual(5);
    // …and stops at the arrowhead's base (the head covers the final 7px,
    // which itself sits 8px short of the port dot).
    const last = paths[0].points[paths[0].points.length - 1];
    expect(
      Math.hypot(last[0] - paths[0].to.x, last[1] - paths[0].to.y),
    ).toBeLessThanOrEqual(15);
  });
});

describe("tokens", () => {
  it("emits TrueColor-derived class maps (no hand hex)", () => {
    const bar = getGanttBarTokens("blue");
    expect(bar.fill).toBe("bg-blue-500");
    expect(bar.progress).toBe("bg-blue-700/70");
    const lane = getGanttLaneTokens("violet");
    expect(lane.band).toContain("bg-violet-50/70");
    expect(lane.band).toContain("dark:bg-violet-950/40");
  });
});

describe("view horizon (fine-rung window clamp)", () => {
  it("bounds every fine rung and leaves the week rung wide open", () => {
    expect(GANTT_RUNG_HORIZONS["1m"]).toBe(30 * 60_000); // ±30 min at a minute per cell
    expect(GANTT_RUNG_HORIZONS["1w"]).toBeUndefined(); // a quarter must render whole
    const fine = ["1m", "5m", "10m", "30m", "1h", "6h", "12h", "1d"] as const;
    for (let i = 1; i < fine.length; i++) {
      expect(GANTT_RUNG_HORIZONS[fine[i]]!).toBeGreaterThan(GANTT_RUNG_HORIZONS[fine[i - 1]]!);
    }
  });

  it("clamps to anchor ± horizon, grown to the minimum window", () => {
    const a = MON + 9 * 3_600_000; // 09:00 on a Monday
    expect(clampViewRange(30 * 60_000, a)).toEqual({
      start: a - 30 * 60_000,
      end: a + 30 * 60_000,
    });
    // A minimum window below the horizon changes nothing…
    expect(clampViewRange(30 * 60_000, a, 20 * 60_000).start).toBe(a - 30 * 60_000);
    // …above it, the window grows symmetrically, staying centred.
    expect(clampViewRange(30 * 60_000, a, 4 * 3_600_000)).toEqual({
      start: a - 2 * 3_600_000,
      end: a + 2 * 3_600_000,
    });
  });

  it("fills the viewport but never shrinks below the rung's horizon", () => {
    const h = 30 * 60_000;
    expect(effectiveViewHorizon(h, 5760, 0)).toBe(h); // unmeasured — pure horizon
    // 1000px at 5760 px/day is ~4.2h of day > the 30 min horizon → grows.
    expect(effectiveViewHorizon(h, 5760, 1000)).toBe((1000 / 5760) * MS_PER_DAY * 1.25 / 2);
    // A narrow pane stays at the horizon (never narrower than the table).
    expect(effectiveViewHorizon(h, 5760, 100)).toBe(h);
    expect(effectiveViewHorizon(h, 5760, -50)).toBe(h);
  });

  it("a clamped minute-rung window is 60 cells and a day of hours is 24", () => {
    const anchor = MON + 9.5 * MS_PER_DAY;
    const minute = clampViewRange(GANTT_RUNG_HORIZONS["1m"]!, anchor);
    const scale = buildTimeScale(minute.start, minute.end, 5760);
    const fine = scale[scale.length - 1];
    expect(fine.columns.length).toBe(60);
    const hours = clampViewRange(GANTT_RUNG_HORIZONS["1h"]!, anchor);
    const hourScale = buildTimeScale(hours.start, hours.end, 1152);
    expect(hourScale[hourScale.length - 1].columns.length).toBe(24);
  });
});

describe("edge continuation (horizon clipping)", () => {
  const W = 1000;

  it("exposes exactly the three approved continuation styles", () => {
    expect(GANTT_CONTINUATION_STYLES).toEqual(["chevron", "fade", "hatch"]);
  });

  it("passes a fully in-window segment through unclipped", () => {
    expect(clipSegmentToWindow(100, 300, W)).toEqual({
      left: 100,
      width: 200,
      clippedLeft: false,
      clippedRight: false,
    });
  });

  it("clips a bar running past the right edge", () => {
    expect(clipSegmentToWindow(900, 1400, W)).toEqual({
      left: 900,
      width: 100,
      clippedLeft: false,
      clippedRight: true,
    });
  });

  it("clips a bar starting before the window and one spanning all of it", () => {
    expect(clipSegmentToWindow(-200, 300, W)).toEqual({
      left: 0,
      width: 300,
      clippedLeft: true,
      clippedRight: false,
    });
    expect(clipSegmentToWindow(-200, 1400, W)).toEqual({
      left: 0,
      width: W,
      clippedLeft: true,
      clippedRight: true,
    });
  });

  it("collapses fully off-window segments to null (both sides)", () => {
    expect(clipSegmentToWindow(-500, -10, W)).toBeNull();
    expect(clipSegmentToWindow(1200, 1500, W)).toBeNull();
    expect(clipSegmentToWindow(50, 50, W)).toBeNull(); // zero width
  });

  it("treats an edge-flush segment as NOT clipped on that side", () => {
    // Exactly touching the edge is still inside — the marker is for cut
    // geometry only, so a bar ending exactly at the edge reads finished.
    const flush = clipSegmentToWindow(800, W, W)!;
    expect(flush.clippedRight).toBe(false);
    const flushLeft = clipSegmentToWindow(0, 200, W)!;
    expect(flushLeft.clippedLeft).toBe(false);
  });

  it("reports the off-window side of a point for edge chips", () => {
    expect(offWindowSide(-1, W)).toBe("left");
    expect(offWindowSide(500, W)).toBeNull();
    expect(offWindowSide(W + 1, W)).toBe("right");
    // Bounds count as inside — consistent with clipSegmentToWindow.
    expect(offWindowSide(0, W)).toBeNull();
    expect(offWindowSide(W, W)).toBeNull();
  });
});
