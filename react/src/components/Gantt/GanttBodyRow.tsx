/**
 * GanttBodyRow — one row of the Gantt body: the sticky left cells plus the
 * timeline cell with the task bar (or lane band) and its interaction handles.
 */

import React, { useMemo } from "react";
import classNames from "classnames";
import { useKitT } from "../../i18n";

import {
  GanttBarGeometry,
  GanttContinuationStyle,
  GanttColumn,
  GanttLabels,
  GanttRow,
  GanttTask,
  TrueColor,
  clipSegmentToWindow,
  dateToX,
  formatDateTime,
  formatDuration,
  fanHandleOffset,
  getGanttBarTokens,
  getGanttLaneTokens,
  offWindowSide,
  toMs,
} from "../../../../common/gantt";
import { ChevronRight } from "../../icons/components/ChevronRight";
import { Drag } from "../../icons/components/Drag";

const BAR_HEIGHT = 24;
const MILESTONE_SIZE = 14;

interface GanttBodyRowProps {
  row: GanttRow;
  columns: GanttColumn[];
  leftWidth: number;
  timelineWidth: number;
  rangeStart: number;
  zoom: number;
  color: TrueColor;
  interactive: boolean;
  /** Static port slots on this bar's edges (offsets from centre) — the
   *  hover link handles avoid the fan and sit on the largest free slot. */
  fanOut?: number[];
  fanIn?: number[];
  selected: boolean;
  labels: GanttLabels;
  /** Locale for date/aria strings. */
  locale?: string;
  renderCell?: (value: unknown, task: GanttTask, column: GanttColumn) => React.ReactNode;
  renderBar?: (task: GanttTask, geo: GanttBarGeometry) => React.ReactNode;
  drag: { taskId: string; kind: string } | null;
  liveDates: { start: number; end: number } | null;
  /** Live percent complete (0..1) while this row's progress knob is dragged. */
  liveProgress: number | null;
  /** Live lane roll-up (0..1) while one of the lane's children is dragged. */
  liveLane?: number | null;
  /** Live group roll-up (0..1) while one of this row's descendants is dragged. */
  liveRollup?: number | null;
  onBarPointerDown: (task: GanttTask, e: React.PointerEvent) => void;
  onResizePointerDown: (task: GanttTask, edge: "start" | "end", e: React.PointerEvent) => void;
  onGripPointerDown: (rowKey: string, task: GanttTask, e: React.PointerEvent) => void;
  onLinkHandlePointerDown: (task: GanttTask, side: 1 | -1, e: React.PointerEvent, fromOffset?: number) => void;
  onProgressPointerDown: (task: GanttTask, e: React.PointerEvent) => void;
  onCaretClick: (taskId: string, isOpen: boolean) => void;
  onLaneCaretClick: (laneId: string, isOpen: boolean) => void;
  onSelect: (id: string) => void;
  onBarKeyDown: (e: React.KeyboardEvent, task: GanttTask) => void;
  selectionTokens: { ring: string; row: string };
  /** How bars clipped by the view horizon mark their cut edge. */
  continuationStyle: GanttContinuationStyle;
  /**
   * Hairline divider classes (border colour) for row / cell edges — the
   * Gantt passes its Panel surface divider so hairlines follow the variant.
   */
  dividerClass?: string;
  /**
   * Left hairline on the fixed-column block (its right edge, the
   * fixed/timeline seam, is always drawn) — see `GanttProps.columnEdges`.
   */
  columnEdges?: boolean;
}

export const GanttBodyRow: React.FC<GanttBodyRowProps> = ({
  row,
  columns,
  leftWidth,
  timelineWidth,
  rangeStart,
  zoom,
  color,
  interactive,
  fanOut,
  fanIn,
  selected,
  labels,
  locale,
  renderCell,
  renderBar,
  drag,
  liveDates,
  liveProgress,
  liveLane,
  liveRollup,
  onBarPointerDown,
  onResizePointerDown,
  onGripPointerDown,
  onLinkHandlePointerDown,
  onProgressPointerDown,
  onCaretClick,
  onLaneCaretClick,
  onSelect,
  onBarKeyDown,
  selectionTokens,
  continuationStyle,
  dividerClass = "border-neutral-100 dark:border-neutral-800",
  columnEdges = false,
}) => {
  const t = useKitT();
  const isDraggingThis = row.task != null && drag?.taskId === row.task.id;
  // While this row's reorder drag is live, the row sits in its previewed
  // slot (fully visible) with an accent cue on the grip and the row itself.
  const reorderDragging = isDraggingThis && drag?.kind === "reorder";

  return (
    <div
      data-row-key={row.key}
      className={classNames(
        // No overflow here: an overflow-hidden row root would become the
        // sticky halves' (non-scrolling) scrollport and stop them pinning to
        // the left edge while the timeline scrolls. The halves pin the
        // rendered row to its model height by clipping their own content
        // (their `min-height: auto` content can exceed the row with roomier
        // font metrics — zoom/DPI/fallback fonts).
        "group/row relative flex",
        selected && selectionTokens.row,
      )}
      style={{
        height: row.height,
        ...(reorderDragging
          ? {
              background: `color-mix(in srgb, var(--color-${color}-500) 7%, transparent)`,
              boxShadow: `inset 2px 0 0 var(--color-${color}-500)`,
            }
          : {}),
      }}
    >
      {row.task == null ? (
        <LaneHeader
          row={row}
          columns={columns}
          leftWidth={leftWidth}
          color={color}
          onCaretClick={onLaneCaretClick}
          dividerClass={dividerClass}
          columnEdges={columnEdges}
          liveProgress={liveLane}
        />
      ) : (
        <>
          {/* ── Left cells ─────────────────────────────────────────── */}
          {/* border-r on the sticky edge keeps the fixed/timeline divider
              continuous with the header and lane rows; border-b lives on
              the halves, not the row, so each half is the full row height
              and scrolling links/grid lines can't poke through a 1px gap
              under the sticky block. overflow-hidden (on the sticky element
              itself, which does not affect its own pinning) clips cell
              content to the row height. */}
          <div
            className={classNames(
              // The pinned block wears the card, not its own paint: the
              // stylesheet's sticky-cell base composites the panel's surface to
              // full alpha (`--ui-table-sticky-base`), so a tinted chart keeps
              // its hue across the fixed columns. `bg-transparent` keeps the
              // cell's own background out of the way of that base.
              "sticky left-0 z-20 flex items-stretch overflow-hidden border-r border-b ui-table-sticky-cell bg-transparent",
              dividerClass,
              columnEdges && "border-l",
            )}
            style={{ width: leftWidth }}
          >
            <div className="flex w-9 shrink-0 items-center justify-center">
              {interactive && !row.task.locked && (
                <span
                  className={classNames(
                    "flex cursor-grab touch-none items-center text-neutral-300 transition-opacity active:cursor-grabbing dark:text-neutral-600",
                    reorderDragging ? "opacity-100" : "opacity-0 group-hover/row:opacity-100",
                  )}
                  style={
                    reorderDragging ? { color: `var(--color-${color}-500)` } : undefined
                  }
                  onPointerDown={(e) => onGripPointerDown(row.key, row.task!, e)}
                  title={t("kit.gantt.dragReorder")}
                  aria-hidden="true"
                >
                  <Drag className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            {columns.map((col, i) => (
              <Cell
                key={col.key}
                col={col}
                task={row.task!}
                depth={row.depth}
                isGroup={row.isGroup}
                childCount={row.childCount}
                onCaretClick={onCaretClick}
                renderCell={renderCell}
                liveProgress={isDraggingThis ? liveProgress : null}
                liveRollup={row.isGroup ? liveRollup : null}
                rowProgress={row.progress ?? null}
                first={i === 0}
                dividerClass={dividerClass}
              />
            ))}
          </div>

          {/* ── Timeline cell ──────────────────────────────────────── */}
          <div
            className={classNames("relative shrink-0 overflow-hidden border-b", dividerClass)}
            style={{ width: timelineWidth }}
          >
            <TaskBar
              task={row.task!}
              row={row}
              rangeStart={rangeStart}
              zoom={zoom}
              timelineWidth={timelineWidth}
              continuationStyle={continuationStyle}
              color={color}
              interactive={interactive}
              fanOut={fanOut}
              fanIn={fanIn}
              selected={selected}
              labels={labels}
              locale={locale}
              isDraggingThis={isDraggingThis}
              liveDates={isDraggingThis ? liveDates : null}
              liveProgress={isDraggingThis ? liveProgress : null}
              liveRollup={row.isGroup ? liveRollup : null}
              renderBar={renderBar}
              onBarPointerDown={onBarPointerDown}
              onResizePointerDown={onResizePointerDown}
              onLinkHandlePointerDown={onLinkHandlePointerDown}
              onProgressPointerDown={onProgressPointerDown}
              onSelect={onSelect}
              onBarKeyDown={onBarKeyDown}
              selectionTokens={selectionTokens}
            />
          </div>
        </>
      )}
    </div>
  );
};

GanttBodyRow.displayName = "GanttBodyRow";

// ── Lane header ──────────────────────────────────────────────────────────────

const LaneHeader: React.FC<{
  row: GanttRow;
  columns: GanttColumn[];
  leftWidth: number;
  color: TrueColor;
  onCaretClick: (laneId: string, isOpen: boolean) => void;
  dividerClass?: string;
  columnEdges?: boolean;
  /** Live lane roll-up (0..1) while one of the lane's children is dragged. */
  liveProgress?: number | null;
}> = ({ row, columns, leftWidth, color, onCaretClick, dividerClass = "border-neutral-200 dark:border-neutral-800", columnEdges = false, liveProgress }) => {
  const t = useKitT();
  const lane = row.lane!;
  const laneColor = lane.color ?? color;
  const tokens = getGanttLaneTokens(laneColor);
  const isOpen = lane.open !== false;

  return (
    <>
      {/* Left block — zoned to the same column geometry as task rows so the
          lane progress sits in the Progress column. The tint sits on an
          opaque surface (not a translucent background) so the scrolling
          timeline can never show through the fixed lane cells. */}
      <div
        className={classNames(
          // The lane tint sits on the blended card surface, exactly like the
          // task rows' pinned block — the band overlay lands on top of it.
          "sticky left-0 z-20 flex items-stretch overflow-hidden border-r border-b ui-table-sticky-cell bg-transparent",
          dividerClass,
          columnEdges && "border-l",
        )}
        style={{ width: leftWidth }}
      >
        <div className={classNames("pointer-events-none absolute inset-0", tokens.band)} />
        <div className="relative flex w-9 shrink-0 items-center justify-center">
          <button
            type="button"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-white/60 focus-visible:ring-2 focus-visible:ring-neutral-400 dark:text-neutral-400 dark:hover:bg-white/10"
            onClick={() => onCaretClick(lane.id, isOpen)}
            aria-label={t(isOpen ? "kit.gantt.collapse" : "kit.gantt.expand", { name: lane.label })}
          >
            <ChevronRight className={classNames("h-3 w-3 transition-transform", isOpen && "rotate-90")} />
          </button>
        </div>
        {columns.map((col, i) => (
          <div
            key={col.key}
            className={classNames(
              "relative flex shrink-0 items-center gap-2 overflow-hidden border-r px-2 last:border-r-0",
              dividerClass,
            )}
            style={{ width: col.width ?? "160px" }}
          >
            {i === 0 ? (
              <>
                <span className={classNames("truncate text-[13px] font-semibold", tokens.label)}>{lane.label}</span>
                {lane.description && (
                  <span className="hidden truncate text-[11px] text-neutral-500 dark:text-neutral-400 lg:inline">
                    {lane.description}
                  </span>
                )}
                {row.childCount > 0 && (
                  <span className="shrink-0 rounded-full bg-white/70 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                    {row.childCount}
                  </span>
                )}
              </>
            ) : col.key === "progress" ? (
              <ProgressCell value={liveProgress ?? row.progress ?? 0} barClass={tokens.chip} />
            ) : null}
          </div>
        ))}
      </div>
      <div className={classNames("relative min-w-0 flex-1 border-b", dividerClass)}>
        <div className={classNames("absolute inset-0", tokens.band)} />
      </div>
    </>
  );
};

// ── Cell ─────────────────────────────────────────────────────────────────────

const Cell: React.FC<{
  col: GanttColumn;
  task: GanttTask;
  depth: number;
  isGroup: boolean;
  childCount: number;
  first: boolean;
  onCaretClick: (taskId: string, isOpen: boolean) => void;
  renderCell?: (value: unknown, task: GanttTask, column: GanttColumn) => React.ReactNode;
  /** Live percent complete (0..1) while this task's progress knob is dragged. */
  liveProgress?: number | null;
  /** Live group roll-up (0..1) while one of this group's descendants is dragged. */
  liveRollup?: number | null;
  /** Committed roll-up (0..1) for a group row (groups display their children's roll-up, not an own value). */
  rowProgress?: number | null;
  dividerClass?: string;
}> = ({ col, task, depth, isGroup, childCount, first, onCaretClick, renderCell, liveProgress, liveRollup, rowProgress, dividerClass = "border-neutral-100 dark:border-neutral-800" }) => {
  const t = useKitT();
  const value =
    col.key === "name"
      ? task.name
      : col.key === "owner"
        ? task.owner
        : col.key === "progress"
          ? isGroup
            ? (liveRollup ?? rowProgress ?? 0)
            : (liveProgress ?? task.progress ?? 0)
          : (task.values?.[col.key] ?? null);

  const custom = col.key !== "name" && renderCell ? renderCell(value, task, col) : null;

  return (
    <div
      className={classNames(
        "flex shrink-0 items-center gap-1.5 overflow-hidden border-r px-2 text-[12.5px] last:border-r-0",
        dividerClass,
      )}
      style={{
        width: col.width ?? "160px",
        justifyContent: col.align === "center" ? "center" : col.align === "right" ? "flex-end" : "flex-start",
      }}
    >
      {first ? (
        <>
          <span className="shrink-0" style={{ width: depth * 14 + 18 }}>
            {isGroup && (
              <button
                type="button"
                className="flex h-4 w-4 items-center justify-center rounded text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 focus-visible:ring-2 focus-visible:ring-neutral-400 dark:hover:bg-white/10 dark:hover:text-neutral-300"
                onClick={() => onCaretClick(task.id, task.open !== false)}
                aria-label={t(task.open === false ? "kit.gantt.expand" : "kit.gantt.collapse", { name: task.name })}
              >
                <ChevronRight className={classNames("h-3 w-3 transition-transform", task.open !== false && "rotate-90")} />
              </button>
            )}
          </span>
          {isGroup && childCount > 0 ? (
            <span className="flex min-w-0 items-center gap-1 font-semibold text-neutral-800 dark:text-neutral-100">
              <span className="truncate">{task.name}</span>
              <span className="shrink-0 rounded-full bg-neutral-100 px-1 text-[10px] font-semibold text-neutral-500 dark:bg-white/10 dark:text-neutral-400">
                {childCount}
              </span>
            </span>
          ) : (
            <span className="truncate font-medium text-neutral-700 dark:text-neutral-300">{task.name}</span>
          )}
        </>
      ) : col.kind === "owner" ? (
        value != null ? (
          <span className="flex min-w-0 items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
            <span
              className={classNames(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[8px] font-bold uppercase text-white",
                getGanttBarTokens(task.color ?? "blue").fill,
              )}
            >
              {String(value).slice(0, 1)}
            </span>
            <span className="truncate">{String(value)}</span>
          </span>
        ) : (
          <span className="text-neutral-400 dark:text-neutral-600">—</span>
        )
      ) : col.kind === "progress" ? (
        <ProgressCell value={typeof value === "number" ? value : 0} />
      ) : col.kind === "badge" ? (
        task.badge != null ? (
          <span
            className={classNames(
              "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
              getGanttBarTokens(task.badgeColor ?? "neutral").fill,
              "text-white",
            )}
          >
            {task.badge}
          </span>
        ) : (
          <span className="text-neutral-400 dark:text-neutral-600">—</span>
        )
      ) : (
        custom != null ? (
          custom
        ) : (
          <span className="truncate text-neutral-600 dark:text-neutral-400">
            {value == null || value === "" ? "—" : String(value)}
          </span>
        )
      )}
    </div>
  );
};

const ProgressCell: React.FC<{ value: number; barClass?: string }> = ({ value, barClass = "bg-emerald-500" }) => (
  <span className="flex w-full items-center gap-1.5">
    <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-neutral-200/80 dark:bg-white/10">
      <span className={classNames("block h-full rounded-full", barClass)} style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
    <span className="w-7 shrink-0 text-right text-[10px] font-semibold tabular-nums text-neutral-500 dark:text-neutral-400">
      {Math.round(value * 100)}%
    </span>
  </span>
);

// ── Task bar ──────────────────────────────────────────────────────────────────

const TaskBar: React.FC<{
  task: GanttTask;
  row: GanttRow;
  rangeStart: number;
  zoom: number;
  color: TrueColor;
  interactive: boolean;
  fanOut?: number[];
  fanIn?: number[];
  selected: boolean;
  labels: GanttLabels;
  /** Locale for date/aria strings. */
  locale?: string;
  isDraggingThis: boolean;
  liveDates: { start: number; end: number } | null;
  /** Live percent complete (0..1) while this bar's progress knob is dragged. */
  liveProgress?: number | null;
  /** Live group roll-up (0..1) while one of this group's descendants is dragged. */
  liveRollup?: number | null;
  renderBar?: (task: GanttTask, geo: GanttBarGeometry) => React.ReactNode;
  onBarPointerDown: (task: GanttTask, e: React.PointerEvent) => void;
  onResizePointerDown: (task: GanttTask, edge: "start" | "end", e: React.PointerEvent) => void;
  onLinkHandlePointerDown: (task: GanttTask, side: 1 | -1, e: React.PointerEvent, fromOffset?: number) => void;
  onProgressPointerDown: (task: GanttTask, e: React.PointerEvent) => void;
  onSelect: (id: string) => void;
  onBarKeyDown: (e: React.KeyboardEvent, task: GanttTask) => void;
  selectionTokens: { ring: string };
  timelineWidth: number;
  continuationStyle: GanttContinuationStyle;
}> = ({
  task,
  row,
  rangeStart,
  zoom,
  timelineWidth,
  continuationStyle,
  color,
  interactive,
  fanOut,
  fanIn,
  selected,
  labels,
  locale,
  liveDates,
  liveProgress,
  liveRollup,
  renderBar,
  onBarPointerDown,
  onResizePointerDown,
  onLinkHandlePointerDown,
  onProgressPointerDown,
  onSelect,
  onBarKeyDown,
  selectionTokens,
}) => {
  const t = useKitT();
  const milestone = task.type === "milestone";
  const barColor = task.color ?? color;
  const tokens = useMemo(() => getGanttBarTokens(barColor), [barColor]);

  const startMs = liveDates ? liveDates.start : toMs(task.start);
  const endMs = liveDates ? liveDates.end : toMs(task.end);
  const rawLeft = dateToX(startMs, rangeStart, zoom);
  const fullWidth = milestone ? 0 : Math.max(6, dateToX(endMs, rangeStart, zoom) - rawLeft);
  // Horizon-window clipping: the bar is cut at the window edge (never left
  // to "finish" in the gutter), and an item fully off-window collapses to an
  // edge chip so the row never reads as empty. A segment exactly flush with
  // an edge is not treated as clipped on that side.
  const clip = milestone ? null : clipSegmentToWindow(rawLeft, rawLeft + fullWidth, timelineWidth);
  const chipSide = milestone
    ? offWindowSide(rawLeft, timelineWidth)
    : clip == null
      ? rawLeft + fullWidth <= 0
        ? ("left" as const)
        : ("right" as const)
      : null;
  const left = clip ? clip.left : rawLeft;
  const width = clip ? clip.width : fullWidth;

  const top = (row.height - BAR_HEIGHT) / 2;
  const showName = !milestone && width > 44;
  const canEdit = interactive && !task.locked;
  // Progress: a leaf is its own (draggable) value; a group has no progress of
  // its own — it displays the (read-only) roll-up of its children, re-rolled
  // live while one of them is edited.
  const progress = row.isGroup
    ? (liveRollup ?? row.progress ?? 0)
    : (liveProgress ?? task.progress ?? 0);
  const progressPct = Math.round(progress * 100);
  // Progress geometry stays TRUE TO THE FULL task span: the fill spans
  // `progress × fullWidth` in BAR-LOCAL px, so a task clipped before — or
  // past — its progress edge shows the fill reaching its true position,
  // not 60 % of a visible sliver.
  const progressInset = progress * fullWidth - (clip ? clip.left - rawLeft : 0);
  const fadeMask =
    clip && continuationStyle === "fade" && (clip.clippedLeft || clip.clippedRight)
      ? clip.clippedLeft && clip.clippedRight
        ? "linear-gradient(90deg, transparent, #000 14px, #000 calc(100% - 14px), transparent)"
        : clip.clippedRight
          ? "linear-gradient(90deg, #000 calc(100% - 14px), transparent)"
          : "linear-gradient(90deg, transparent, #000 14px)"
      : undefined;
  const continuationSide =
    clip == null || (!clip.clippedLeft && !clip.clippedRight)
      ? undefined
      : clip.clippedLeft && clip.clippedRight
        ? "both"
        : clip.clippedLeft
          ? "left"
          : "right";
  // The un-done part of the bar is a light tint, so the label reads dark on
  // it (low progress) and white on the dark progress fill (high progress).
  const labelText =
    progress < 0.5 ? "text-neutral-800/80 dark:text-neutral-100/90" : "text-white";
  // Port slot on each edge: the centre of the largest free gap, so a handle
  // never sits on the static fan — and the rubber band departs from the same
  // slot the handle occupies.
  const inSlot = fanHandleOffset(BAR_HEIGHT, fanIn ?? []);
  const outSlot = fanHandleOffset(BAR_HEIGHT, fanOut ?? []);

  const ariaLabel = milestone
    ? t("kit.gantt.barAriaMilestone", {
        task: task.name,
        start: formatDateTime(startMs, locale),
        end: formatDateTime(endMs, locale),
      })
    : t("kit.gantt.barAria", {
        task: task.name,
        start: formatDateTime(startMs, locale),
        end: formatDateTime(endMs, locale),
        duration: formatDuration(startMs, endMs),
        pct: progressPct,
      });

  // Fully off-window items render as an edge chip pinned just inside the row's
  // window edge — the same continuation vocabulary, decorative (title carries
  // the dates) so no information lives only in the marker.
  if (chipSide) {
    const chipTitle = milestone
      ? `${task.name} — ${formatDateTime(startMs, locale)}`
      : `${task.name} · ${formatDateTime(startMs, locale)} → ${formatDateTime(endMs, locale)}`;
    return (
      <div
        aria-hidden="true"
        data-gantt-edge-chip={chipSide}
        data-gantt-edge-chip-kind={milestone ? "milestone" : "bar"}
        title={chipTitle}
        className={classNames(
          "pointer-events-none absolute z-10 flex items-center",
          chipSide === "left" ? "left-0.5" : "right-0.5",
        )}
        style={{ top: (row.height - 14) / 2 }}
      >
        {milestone ? (
          <span className={classNames("h-3 w-3 rotate-45 rounded-[2px] shadow-sm", tokens.milestone)} />
        ) : continuationStyle === "fade" ? (
          <span
            className="h-3.5 w-4 rounded-[3px]"
            style={{
              background:
                chipSide === "right"
                  ? `linear-gradient(90deg, var(--color-${barColor}-500), transparent)`
                  : `linear-gradient(90deg, transparent, var(--color-${barColor}-500))`,
            }}
          />
        ) : continuationStyle === "hatch" ? (
          <span
            className="h-3.5 w-3.5 rounded-[3px] shadow-sm"
            style={{
              backgroundColor: `var(--color-${barColor}-500)`,
              backgroundImage:
                "repeating-linear-gradient(45deg, rgba(255,255,255,.85) 0 2px, transparent 2px 5px)",
            }}
          />
        ) : (
          <span
            className={classNames(
              "flex h-3.5 w-3.5 items-center justify-center rounded-[3px] text-[9px] font-bold leading-none text-white shadow-sm",
              tokens.base,
            )}
          >
            {chipSide === "right" ? "»" : "«"}
          </span>
        )}
      </div>
    );
  }

  if (milestone) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        title={ariaLabel}
        data-gantt-bar={task.id}
        className={classNames(
          "absolute z-10 flex cursor-pointer items-center gap-1.5 outline-none",
          selected && selectionTokens.ring,
          "rounded",
        )}
        style={{ left: left - MILESTONE_SIZE / 2, top: (row.height - MILESTONE_SIZE) / 2, width: MILESTONE_SIZE + 160, height: MILESTONE_SIZE }}
        onPointerDown={(e) => canEdit && onBarPointerDown(task, e)}
        onClick={() => onSelect(task.id)}
        onKeyDown={(e) => onBarKeyDown(e, task)}
      >
        <span className={classNames("h-3.5 w-3.5 shrink-0 rotate-45 rounded-[2px] shadow-sm", tokens.milestone)} />
        <span className="truncate text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">{task.name}</span>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      title={`${task.name} · ${formatDateTime(startMs, locale)} → ${formatDateTime(endMs, locale)} · ${progressPct}%`}
      data-gantt-bar={task.id}
      className={classNames(
        "group/bar absolute z-10 cursor-grab touch-none shadow-sm outline-none transition-shadow active:cursor-grabbing",
        tokens.base,
        tokens.rim,
        "border",
        tokens.baseHover,
        selected && selectionTokens.ring,
        "hover:shadow-md",
        clip && (clip.clippedLeft || clip.clippedRight)
          ? classNames(!clip.clippedLeft && "rounded-l-md", !clip.clippedRight && "rounded-r-md")
          : "rounded-md",
      )}
      data-continuation={continuationSide}
      style={{
        left,
        top,
        width,
        height: BAR_HEIGHT,
        WebkitMaskImage: fadeMask,
        maskImage: fadeMask,
      }}
      onPointerDown={(e) => {
        if (canEdit) onBarPointerDown(task, e);
        else onSelect(task.id);
      }}
      onClick={() => onSelect(task.id)}
      onKeyDown={(e) => onBarKeyDown(e, task)}
    >
      {/* Progress overlay */}
      {progress > 0 && progressInset > 0 && (
        <div
          className={classNames(
            "absolute inset-y-0 left-0",
            !(clip?.clippedLeft || progressInset >= width) && "rounded-l-md",
            tokens.progress,
          )}
          style={{ width: Math.min(width, progressInset) }}
        />
      )}
      {/* Continuation markers on clipped edges (fade is the container mask) */}
      {clip?.clippedRight && continuationStyle === "chevron" && (
        <span
          aria-hidden="true"
          data-continuation-marker="chevron"
          className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-[3px] text-[11px] font-bold leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,.45)]"
        >
          &#187;
        </span>
      )}
      {clip?.clippedLeft && continuationStyle === "chevron" && (
        <span
          aria-hidden="true"
          data-continuation-marker="chevron"
          className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-[3px] text-[11px] font-bold leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,.45)]"
        >
          &#171;
        </span>
      )}
      {clip?.clippedRight && continuationStyle === "hatch" && (
        <span
          aria-hidden="true"
          data-continuation-marker="hatch"
          className="pointer-events-none absolute inset-y-0 right-0 w-3 border-l border-white/40"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, rgba(255,255,255,.8) 0 2px, transparent 2px 5px)",
          }}
        />
      )}
      {clip?.clippedLeft && continuationStyle === "hatch" && (
        <span
          aria-hidden="true"
          data-continuation-marker="hatch"
          className="pointer-events-none absolute inset-y-0 left-0 w-3 border-r border-white/40"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, rgba(255,255,255,.8) 0 2px, transparent 2px 5px)",
          }}
        />
      )}
      {/* Progress knob (drag to set progress) — groups are read-only roll-ups */}
      {canEdit && !row.isGroup && progress > 0 && progress < 1 && (
        <div
          className={classNames(
            "absolute inset-y-0 z-20 w-2 cursor-ew-resize touch-none opacity-0 transition-opacity group-hover/bar:opacity-100",
            liveProgress != null && "opacity-100",
          )}
          style={{ left: progressInset, marginLeft: -4 }}
          onPointerDown={(e) => onProgressPointerDown(task, e)}
          title={labels.progress}
          aria-hidden="true"
        >
          <div className="mx-auto h-full w-0.5 rounded-full bg-white/90" />
        </div>
      )}
      {/* Live % readout while the knob is dragged */}
      {liveProgress != null && (
        <div
          className="pointer-events-none absolute -top-5 z-30 -translate-x-1/2 rounded-full bg-neutral-900/90 px-1.5 py-px text-[10px] font-semibold tabular-nums text-white shadow-md"
          style={{ left: progressInset }}
        >
          {progressPct}%
        </div>
      )}
      {/* Label */}
      {showName &&
        (renderBar != null ? (
          <div className={classNames("pointer-events-none absolute inset-0 flex items-center px-1.5 text-[11px] font-medium", labelText)}>
            {renderBar(task, { taskId: task.id, left, width, top, height: row.height, milestone: false })}
          </div>
        ) : (
          <span className={classNames("pointer-events-none absolute inset-0 flex items-center truncate px-1.5 text-[11px] font-medium", labelText)}>
            {task.name}
          </span>
        ))}
      {/* Resize handles */}
      {canEdit && (
        <>
          {!clip?.clippedLeft && (
          <div
            className="absolute inset-y-0 -left-1 z-20 w-2 cursor-ew-resize touch-none"
            onPointerDown={(e) => onResizePointerDown(task, "start", e)}
            title={t("kit.gantt.resizeStart")}
            aria-hidden="true"
          >
            <div className="mx-auto h-full w-1 rounded-full bg-white/0 opacity-0 transition-opacity group-hover/bar:opacity-100" />
          </div>
          )}
          {!clip?.clippedRight && (
          <div
            className="absolute inset-y-0 -right-1 z-20 w-2 cursor-ew-resize touch-none"
            onPointerDown={(e) => onResizePointerDown(task, "end", e)}
            title={t("kit.gantt.resizeEnd")}
            aria-hidden="true"
          >
            <div className="mx-auto h-full w-1 rounded-full bg-white/0 opacity-0 transition-opacity group-hover/bar:opacity-100" />
          </div>
          )}
        </>
      )}
      {/* Link handles (create dependencies) */}
      {canEdit && (
        <>
          {!clip?.clippedLeft && (
          <button
            type="button"
            className="absolute -left-1.5 z-30 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-neutral-400 bg-white opacity-0 shadow-sm transition-opacity hover:scale-125 group-hover/bar:opacity-100 focus-visible:opacity-100 dark:border-neutral-300 dark:bg-neutral-800"
            style={{ top: `calc(50% + ${inSlot}px)` }}
            onPointerDown={(e) => onLinkHandlePointerDown(task, -1, e, inSlot)}
            title={labels.link}
            aria-label={t("kit.gantt.linkFromStart", { task: task.name })}
          />
          )}
          {!clip?.clippedRight && (
          <button
            type="button"
            className="absolute -right-1.5 z-30 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-neutral-400 bg-white opacity-0 shadow-sm transition-opacity hover:scale-125 group-hover/bar:opacity-100 focus-visible:opacity-100 dark:border-neutral-300 dark:bg-neutral-800"
            style={{ top: `calc(50% + ${outSlot}px)` }}
            onPointerDown={(e) => onLinkHandlePointerDown(task, 1, e, outSlot)}
            title={labels.link}
            aria-label={t("kit.gantt.linkFromEnd", { task: task.name })}
          />
          )}
        </>
      )}
    </div>
  );
};
