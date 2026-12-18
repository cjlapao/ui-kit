/**
 * Gantt — framework-agnostic data model.
 *
 * The shape mirrors the best-in-class libraries (dhtmlxGantt, Bryntum Gantt,
 * Syncfusion Gantt): a flat `tasks[]` with an optional `parent` id forming the
 * hierarchy, a `links[]` array for dependencies, and optional `lanes[]`
 * (swimlanes) that group rows. All dates travel as ISO-8601 strings; the
 * engine normalises them to epoch-ms internally.
 */

import type { TrueColor } from "../theme/Theme";
import type { GanttPt } from "./drag";
export type { TrueColor };

/** A date accepted anywhere the model takes one: ISO string or Date. */
export type GanttDate = string | Date | number;

/**
 * Task kinds.
 * - `task` — a regular duration bar.
 * - `project` — a group header task; its bar spans its children and its
 *   progress is the roll-up of its descendants.
 * - `milestone` — zero-duration, rendered as a diamond.
 */
export type GanttTaskType = "task" | "project" | "milestone";

/** Dependency types (standard project-management relations). */
export type GanttLinkType = "fs" | "ff" | "sf" | "ss";

export interface GanttTask {
  id: string;
  name: string;
  /** Task start (ISO date / datetime, or Date, or epoch ms). */
  start: GanttDate;
  /** Task end — exclusive-style is fine; a milestone may equal `start`. */
  end: GanttDate;
  /** Completion, 0..1. Omitted = 0. */
  progress?: number;
  /** Defaults to `task`. */
  type?: GanttTaskType;
  /** Parent task id for hierarchy. Omitted/null = top level. */
  parent?: string | null;
  /** Swimlane / group id — see `GanttLane`. Omitted = default lane. */
  lane?: string | null;
  /** Bar colour. Defaults to the Gantt's `color` prop. */
  color?: TrueColor;
  /** Row collapsed/expanded (children hidden). Defaults to expanded. */
  open?: boolean;
  /** Optional owner label (rendered in a column when provided). */
  owner?: string;
  /** Optional short badge text (rendered in a column when provided). */
  badge?: string;
  /** Badge tone. */
  badgeColor?: TrueColor;
  /** Extra cell values for user-defined columns (`columns[].key`). */
  values?: Record<string, string | number | boolean | null | undefined>;
  /** Disable drag/resize/link for this task. */
  locked?: boolean;
  /** Extra data carried through events untouched. */
  [key: string]: unknown;
}

export interface GanttLink {
  id?: string;
  /** Task id the dependency points from. */
  source: string;
  /** Task id the dependency points to. */
  target: string;
  /** Defaults to `fs` (finish-to-start). */
  type?: GanttLinkType;
  /** Arrow colour. Defaults to the Gantt's `color` prop. */
  color?: TrueColor;
  [key: string]: unknown;
}

/** A swimlane (lane / group band) the tasks can be assigned to via `task.lane`. */
export interface GanttLane {
  id: string;
  label: string;
  /** Lane band colour. Defaults to `neutral`. */
  color?: TrueColor;
  /** Optional second line under the label. */
  description?: string;
  /** Lane collapsed (rows hidden). Defaults to expanded. */
  open?: boolean;
}

/**
 * A left-panel table column. `key` resolves against
 * `task.name` / `task.owner` / `task.badge` / `task.values[key]`.
 */
export interface GanttColumn {
  key: string;
  title: string;
  /** Column header tone. Defaults to `neutral`. */
  tone?: TrueColor;
  /** CSS width, e.g. `"180px"`. Defaults to `"160px"`. */
  width?: string;
  /** Cell content alignment. */
  align?: "left" | "center" | "right";
  /**
   * Custom cell renderer key: `"text"` | `"progress"` | `"owner"` |
   * `"badge"`. Defaults to `"text"`.
   */
  kind?: "text" | "progress" | "owner" | "badge";
  /**
   * When false, this column cannot be resized even when `resizableColumns`
   * is set on the Gantt. Defaults to true.
   */
  resizable?: boolean;
}

/** Snap targets for drag operations. */
export type GanttSnap = "none" | "hour" | "day" | "week";

/**
 * Zoom, expressed as pixels per day — but zoom is a **discrete ladder**:
 * every zoom state is one rung of `GANTT_ZOOM_LADDER` (1m/5m/10m/30m/1h/6h/
 * 12h/1d/1w cells), and any value handed in is quantized to the nearest rung.
 * The presets in `GANTT_ZOOM_PRESETS` map the named spans onto rungs.
 */
export type GanttZoom = number;

export interface GANTT_ZOOM_PRESET {
  label: string;
  /** px per day */
  value: number;
}

/**
 * Rung ids, zoomed-in → zoomed-out. The id names the cell (grid-line) size
 * of the scale: `1m` = one minute per cell … `1w` = one week per cell.
 */
export type GanttRungId = "1m" | "5m" | "10m" | "30m" | "1h" | "6h" | "12h" | "1d" | "1w";

/** One rung of the zoom ladder: a cell size and the px/day that draws it. */
export interface GanttRung {
  id: GanttRungId;
  /** Cell size in ms — the fine level's grid column width. */
  cellMs: number;
  /** Pixels per day at which that cell size reads comfortably. */
  pxPerDay: number;
}

/**
 * The discrete zoom ladder, most-zoomed-in (1-minute cells) first. Zoom never
 * sits between rungs: ± / pinch / keys hop to a neighbour, and a named span
 * jumps to the rung it names (see `GANTT_ZOOM_PRESETS`). Cell widths are the
 * tuned px/day column below — a rung is defined by its cell, not its width.
 */
export const GANTT_ZOOM_LADDER: GanttRung[] = [
  { id: "1m", cellMs: 60_000, pxPerDay: 5_760 },
  { id: "5m", cellMs: 5 * 60_000, pxPerDay: 3_456 },
  { id: "10m", cellMs: 10 * 60_000, pxPerDay: 2_880 },
  { id: "30m", cellMs: 30 * 60_000, pxPerDay: 1_728 },
  { id: "1h", cellMs: 3_600_000, pxPerDay: 1_152 },
  { id: "6h", cellMs: 6 * 3_600_000, pxPerDay: 384 },
  { id: "12h", cellMs: 12 * 3_600_000, pxPerDay: 192 },
  { id: "1d", cellMs: 86_400_000, pxPerDay: 96 },
  { id: "1w", cellMs: 7 * 86_400_000, pxPerDay: 16 },
];

/**
 * The named spans for the toolbar, each landing on a ladder rung: 10 min →
 * the 10-minute scale, hour → 1 hour, day → 6 hours, week → 12 hours, month →
 * 1 day, quarter → 1 week. Values are the rungs' px/day (the single source of
 * truth `zoomForSpan` reads).
 */
export const GANTT_ZOOM_PRESETS: GANTT_ZOOM_PRESET[] = [
  { label: "10 min", value: 2_880 },
  { label: "Hour", value: 1_152 },
  { label: "Day", value: 384 },
  { label: "Week", value: 192 },
  { label: "Month", value: 96 },
  { label: "Quarter", value: 16 },
];

/**
 * Named zoom span — the toolbar preset labels, lowercased. `10min` joins the
 * ladder's 10-minute rung so quick tasks open at a measurable size.
 */
export type GanttZoomTier = "10min" | "hour" | "day" | "week" | "month" | "quarter";

/**
 * Inclusive zoom bounds applied to wheel/button zoom — the ladder ends.
 * `minZoom`/`maxZoom` props narrow the steppable range further.
 */
export const GANTT_MIN_ZOOM = 16;
export const GANTT_MAX_ZOOM = 5_760;

/**
 * Zoom (px per day) at which the timeline becomes "hour-fine": the header
 * gains whole-hour columns (≥ 8 px per hour) and dragging refines day/none
 * snapping to the hour. Drives both `pickBaseUnit` and `snapDate`.
 *
 * @deprecated Legacy of the continuous zoom. Zoom is now the discrete
 * `GANTT_ZOOM_LADDER`; granularity follows the current rung's cell. Kept for
 * callers of `pickBaseUnit` / `snapDate` without a px/day context.
 */
export const GANTT_HOUR_PX_PER_DAY = 192;

/** Time scale header column. */
export interface GanttTimeColumn {
  id: string;
  /** e.g. "Jan 2026", "Q1", "12", "W03" */
  label: string;
  /** e.g. "Jan", "2026", "Mon" — sub-label for two-line headers. */
  subLabel?: string;
  /** Epoch ms of column start (exclusive of anything before). */
  start: number;
  /** Epoch ms of column end (exclusive). */
  end: number;
  /** Rendered width in px. */
  width: number;
  /**
   * Day-boundary emphasis: true on the midnight hour column at the hour
   * tier, so the scale and body grid draw a stronger border there.
   */
  major?: boolean;
  /**
   * Merged label: this column draws the level's label, centered across
   * itself plus the next `labelSpan − 1` columns. Absent on levels that
   * label every column, and on the unlabeled members of a merged level
   * (borders still draw there).
   */
  labelSpan?: number;
}

/** A resolved time scale level (one row of headers). */
export interface GanttTimeScaleLevel {
  /** Stable level id: "year" | "quarter" | "month" | "week" | "day" | "hour" */
  id: string;
  columns: GanttTimeColumn[];
}

/** A flattened, renderable row in the row model. */
export interface GanttRow {
  key: string;
  /** Task rows reference the task; group rows reference their lane. */
  task?: GanttTask;
  lane?: GanttLane;
  isGroup: boolean;
  /** Hierarchy depth (0 = top level). */
  depth: number;
  /** Number of descendant rows (for group indentation spans). */
  childCount: number;
  /** Row height in px (groups can be shorter). */
  height: number;
  /** Top offset from the top of the row area (excl. header), px. */
  top: number;
  /** Cumulative roll-up progress for group/project rows (0..1). */
  progress?: number;
}

/** Geometry needed to draw dependency arrows. */
export interface GanttBarGeometry {
  taskId: string;
  /** Left offset of the bar within the timeline, px. */
  left: number;
  /** Bar width, px (0 for milestones — drawn at `left`). */
  width: number;
  /** Row top, px (relative to the row area). */
  top: number;
  /** Row height, px. */
  height: number;
  /** Milestones are diamonds centred on their date. */
  milestone: boolean;
}

/** A point in the link layer's coordinate space (origin = timeline origin). */
export interface GanttLinkPoint {
  x: number;
  y: number;
}

/** A resolved dependency arrow path in timeline pixel space. */
export interface GanttLinkPath {
  link: GanttLink;
  /** SVG path `d` in the link layer's coordinate space (origin = timeline origin). */
  d: string;
  /**
   * Hit-test geometry in the link layer's coordinate space. Normally this is
   * the route polyline; crossing hops include sampled arc points so nearest-
   * route selection follows the visible connector rather than the line below.
   */
  points: GanttPt[];
  /** Sampled visible bridge arcs. Hit testing gives these priority over the
   *  straight connector passing underneath a crossing. */
  hopPoints?: GanttPt[][];
  /**
   * Arrowhead polygon points (SVG `<polygon points>`), or undefined when the
   * approach is too short for a head. Computed in the engine so the
   * framework layer never has to parse paths.
   */
  arrow?: string;
  /** Source port — the point on the source bar's edge the connector leaves. */
  from: GanttLinkPoint;
  /** Target port — the point on the target bar's edge the arrowhead lands on. */
  to: GanttLinkPoint;
  color?: TrueColor;
  type: GanttLinkType;
}

/** Label overrides for every string the Gantt renders. */
export interface GanttLabels {
  loading: string;
  empty: string;
  today: string;
  select: string;
  move: string;
  resize: string;
  link: string;
  progress: string;
  duration: string;
  task: string;
}

export const DEFAULT_GANTT_LABELS: GanttLabels = {
  loading: "Loading timeline…",
  empty: "No tasks to display",
  today: "Today",
  select: "Select task",
  move: "Move task",
  resize: "Resize task",
  link: "Create dependency",
  progress: "Adjust progress",
  duration: "Duration",
  task: "Task",
};

// ── Mobile-view vocabularies (shared: both kits' mobile lists read them) ────

/** How the mobile list groups its rows: per swimlane, or one flat list. */
export const GANTT_MOBILE_GROUPINGS = ["lane", "flat"] as const;
export type GanttMobileGrouping = (typeof GANTT_MOBILE_GROUPINGS)[number];

/**
 * Which tasks the mobile list shows, relative to the `today` anchor: that
 * day, its ISO week, or everything. The date-window twin of the chart's
 * zoom ladder — on a phone the window is a choice, not a drag.
 */
export const GANTT_MOBILE_DATE_SCOPES = ["today", "week", "all"] as const;
export type GanttMobileDateScope = (typeof GANTT_MOBILE_DATE_SCOPES)[number];
