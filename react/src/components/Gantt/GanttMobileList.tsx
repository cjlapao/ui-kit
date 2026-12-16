import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import classNames from "classnames";
import CollapsiblePanel from "../CollapsiblePanel";
import { InfiniteScrollPanel } from "../InfiniteScrollPanel";
import { Pill } from "../Pill";
import Progress from "../Progress";
import MultiToggle, { type MultiToggleOption } from "../MultiToggle";
import Spinner from "../Spinner";
import Loader, { type LoaderVariant } from "../Loader";
import Panel, { type PanelLoaderType } from "../Panel";
import { useKitT } from "../../i18n";
import { ChevronRight } from "../../icons/components/ChevronRight";
import {
  getSurfaceVariantClasses,
  type SurfaceTone,
  type SurfaceVariant,
  type TrueColor,
} from "../../theme/Theme";
import {
  deriveGanttStatus,
  formatClock,
  formatRelativeDay,
  getGanttBarTokens,
  getGanttLaneTokens,
  getGanttSelectionTokens,
  getGanttSurfaceHairline,
  laneRollupProgress,
  startOfDay,
  startOfWeek,
  toMs,
  MS_PER_DAY,
  type GanttColumn,
  type GanttDate,
  type GanttLabels,
  type GanttLane,
  type GanttMobileDateScope,
  type GanttMobileGrouping,
  type GanttRow,
  type GanttStatus,
  type GanttTask,
} from "../../../../common/gantt";

/**
 * The mobile rung's view (private — `Gantt` renders it when `format` is
 * `"mobile"`). Same data, different question: the chart answers *when*,
 * this answers *what is happening*. Lanes are separate tonal cards in an
 * infinite feed — `InfiniteScrollPanel` scrolls them through the kit's
 * `ScrollArea` and pages long lists, and each `CollapsiblePanel` wears its
 * lane's own hue as the Panel surface scale paints it. A card heads with a
 * task-count chip and a rolled-up percent bar; rows carry a derived status
 * pill, a
 * humanized time sentence, and (while running) an elapsed hairline. The
 * date-scope and grouping segmented controls live at the top, so the
 * window and the grouping stay one thumb-reach away.
 *
 * Hairlines rule with the card's tint, not a neutral grey: a TrueColor
 * `tone` takes `getGanttSurfaceHairline`, whose grey fallback keeps the
 * variant's own divider byte-identical.
 *
 * Selection, collapse and lane-closure state are the parent's — the same
 * `setSelected`/`toggleCollapse`/`toggleLane` the chart drives, so walking
 * the list on a phone and the chart on a desk land on the same task. Rows
 * keep `data-row-key` for exactly that reason.
 */

const STATUS_LABEL_KEYS: Record<GanttStatus, string> = {
  "not-started": "kit.gantt.statusNotStarted",
  running: "kit.gantt.statusRunning",
  finished: "kit.gantt.statusFinished",
  milestone: "kit.gantt.statusMilestone",
};

/** The ladder's status palette — `mobileStatusTones` overrides per rung. */
const DEFAULT_STATUS_TONES: Record<GanttStatus, TrueColor> = {
  "not-started": "neutral",
  running: "amber",
  finished: "green",
  milestone: "blue",
};

/**
 * Items the feed mounts before the sentinel asks for the next batch —
 * roughly a phone screen of lane cards (or flat task rows). The window only
 * ever grows downward; switching grouping or date scope resets it.
 */
const MOBILE_PAGE_SIZE = 8;

// Chunk the flat rows into families: the list is tree order, so a family
// is a row and the descendants that follow it. The parent link (not a bare
// depth drop) decides membership — a row whose parent the date scope
// filtered away opens its own family instead of being falsely adopted by
// the card above it.
function buildFlatFamilies(rows: GanttRow[]): FeedItem[] {
  const families: { kind: "flat"; rows: GanttRow[] }[] = [];
  const ancestors: { key: string; fam: (typeof families)[number] }[] = [];
  for (const r of rows) {
    ancestors.length = r.depth;
    const parentKey = r.task?.parent ? `task:${r.task.parent}` : null;
    const parent = r.depth > 0 ? ancestors[r.depth - 1] : undefined;
    let fam: (typeof families)[number];
    if (parent && parent.key === parentKey) {
      fam = parent.fam;
    } else {
      fam = { kind: "flat", rows: [] };
      families.push(fam);
    }
    fam.rows.push(r);
    ancestors[r.depth] = { key: r.key, fam };
  }
  return families;
}

/**
 * One feed item: a lane card, or (flat grouping) one card-stack family —
 * a top-level row and the descendants that follow it. The flat rung borrows
 * the lane card's anatomy without the shell: the stack raises the family's
 * root off the feed and contains its children in the parent's own panel,
 * exactly as a lane card does, and paging counts families the way it
 * counts lanes.
 */
type FeedItem =
  | { kind: "lane"; section: MobileSection }
  | { kind: "flat"; rows: GanttRow[] };

interface MobileSection {
  /** Feed key — the lane id, or a synthetic key for the ungrouped list. */
  key: string;
  lane: GanttLane | null;
  /** The lane's top-level count (from the model, not the filtered rows). */
  count: number;
  /** Lane roll-up progress 0..1 from the model. */
  progress: number;
  /** Visible (scope-filtered) task rows, in model order. */
  rows: GanttRow[];
}

export interface GanttMobileListProps {
  /** The full task list — the roll-up percentages are computed from it, the
   *  same way the chart's lane headers compute theirs. */
  tasks: GanttTask[];
  /** The committed row model — lane rows open sections, task rows fill them. */
  rows: GanttRow[];
  lanes: GanttLane[] | undefined;
  columns: GanttColumn[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  today: GanttDate | undefined;
  dateLocale: string | undefined;
  color: TrueColor;
  variant: SurfaceVariant;
  tone: SurfaceTone;
  loading: boolean;
  loaderType: PanelLoaderType;
  loadingState?: React.ReactNode;
  emptyState?: React.ReactNode;
  labels: GanttLabels;
  closedLanes: Set<string>;
  onToggleLane: (laneId: string, isOpen: boolean) => void;
  collapsed: Set<string>;
  onToggleCollapse: (taskId: string, isOpen: boolean) => void;
  icon?: React.ReactNode;
  subtitle?: React.ReactNode;
  title?: React.ReactNode;
  actions?: React.ReactNode;
  headerActions?: React.ReactNode;
  headerActionsAlign?: "start" | "end";
  grouping?: GanttMobileGrouping;
  onGroupingChange?: (grouping: GanttMobileGrouping) => void;
  dateScope?: GanttMobileDateScope;
  onDateScopeChange?: (scope: GanttMobileDateScope) => void;
  showGrouping: boolean;
  showDateScope: boolean;
  laneCount: boolean;
  laneProgress: boolean;
  status: boolean;
  times: boolean;
  timeBar: boolean;
  statusTones?: Partial<Record<GanttStatus, TrueColor>>;
  openAll: boolean;
  renderCell?: (value: unknown, task: GanttTask, column: GanttColumn) => React.ReactNode;
  renderMobileTask?: (task: GanttTask, lane: GanttLane | null) => React.ReactNode;
  renderMobileLane?: (
    lane: GanttLane,
    stats: { taskCount: number; progress: number },
  ) => React.ReactNode;
}

const hasNode = (v: unknown): boolean => v != null && v !== false;

export const GanttMobileList: React.FC<GanttMobileListProps> = ({
  tasks,
  rows,
  lanes,
  columns,
  selectedId,
  onSelect,
  today,
  dateLocale,
  color,
  variant,
  tone,
  loading,
  loaderType,
  loadingState,
  emptyState,
  labels,
  closedLanes,
  onToggleLane,
  collapsed,
  onToggleCollapse,
  icon,
  subtitle,
  title,
  actions,
  headerActions,
  headerActionsAlign,
  grouping: groupingProp,
  onGroupingChange,
  dateScope: dateScopeProp,
  onDateScopeChange,
  showGrouping,
  showDateScope,
  laneCount,
  laneProgress,
  status: showStatus,
  times: showTimes,
  timeBar: showTimeBar,
  statusTones,
  openAll,
  renderCell,
  renderMobileTask,
  renderMobileLane,
}) => {
  const t = useKitT();
  // Strips, in-card row rules and flat separators all rule with the card's
  // tint — grey lines on a tinted card read as scaffolding over the surface.
  const hairline = getGanttSurfaceHairline(tone, variant);

  // ── Controls state (controlled, with an internal fallback) ────────────────
  const [innerGrouping, setInnerGrouping] = useState<GanttMobileGrouping>("lane");
  const [innerScope, setInnerScope] = useState<GanttMobileDateScope>("all");
  const grouping = groupingProp ?? innerGrouping;
  const dateScope = dateScopeProp ?? innerScope;
  const changeGrouping = useCallback(
    (g: GanttMobileGrouping) => {
      if (groupingProp == null) setInnerGrouping(g);
      onGroupingChange?.(g);
    },
    [groupingProp, onGroupingChange],
  );
  const changeScope = useCallback(
    (s: GanttMobileDateScope) => {
      if (dateScopeProp == null) setInnerScope(s);
      onDateScopeChange?.(s);
    },
    [dateScopeProp, onDateScopeChange],
  );

  // ── Section open state ────────────────────────────────────────────────────
  // The parent's `closedLanes` remains the single collapse source (it also
  // feeds `effectiveLanes`, keeping the chart view in step); `userOpen` only
  // remembers mobile-specific choices, chiefly `openAll: false` lanes the
  // parent never saw closed. Reseeded with the same data-identity rule.
  const [userOpen, setUserOpen] = useState<Record<string, boolean>>({});
  const lanesRef = useRef(lanes);
  useEffect(() => {
    if (lanesRef.current !== lanes) {
      lanesRef.current = lanes;
      setUserOpen({});
    }
  }, [lanes]);

  const handleToggle = useCallback(
    (sectionId: string, willOpen: boolean) => {
      setUserOpen((prev) => ({ ...prev, [sectionId]: willOpen }));
      // Mirror into the parent so the chart view agrees the lane is open —
      // its model hides closed lanes' rows, and the list reads that model.
      if (sectionId !== "__flat__") onToggleLane(sectionId, !willOpen);
    },
    [onToggleLane],
  );

  // A section's open state: the user's own taps win, then the lane's model
  // (`open`, and the parent's `closedLanes`), then `openAll`.
  const isOpenFor = (s: MobileSection): boolean =>
    userOpen[s.key] ??
    (closedLanes.has(s.key) || s.lane?.open === false
      ? false
      : s.lane?.open === true
        ? true
        : openAll);

  // ── Date window ───────────────────────────────────────────────────────────
  // The window is `today`-anchored, like the chart's Today line.
  const nowMs = toMs(today ?? new Date());
  const [windowStart, windowEnd] = useMemo((): readonly [number, number] => {
    if (dateScope === "today") {
      const s = startOfDay(nowMs);
      return [s, s + MS_PER_DAY];
    }
    if (dateScope === "week") {
      const s = startOfWeek(nowMs);
      return [s, s + 7 * MS_PER_DAY];
    }
    return [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];
  }, [dateScope, nowMs]);

  // ── Sections (from the model, so collapse/visibility stay consistent) ─────
  // Lane roll-up progress comes from the engine's own `laneRollupProgress`,
  // evaluated over the full task list — a lane row carries no `progress`
  // until a drag overrides it, so the chart's lane headers compute it the
  // same way. A lane with no tasks at all has no roll-up to ask about.
  const sections = useMemo<MobileSection[]>(() => {
    const rollupFor = (lane: GanttLane): number => {
      const anyTask = tasks.find((t) => (t.lane ?? "") === lane.id);
      return anyTask ? laneRollupProgress(tasks, anyTask.id)?.progress ?? 0 : 0;
    };
    const out: MobileSection[] = [];
    let current: MobileSection | null = null;
    const inWindow = (r: GanttRow): boolean => {
      if (dateScope === "all" || !r.task) return true;
      const s = toMs(r.task.start);
      const e = toMs(r.task.end);
      return s <= windowEnd && e >= windowStart;
    };
    for (const row of rows) {
      if (row.task) {
        if (!inWindow(row)) continue;
        if (!current) {
          current = { key: "__ungrouped__", lane: null, count: 0, progress: 0, rows: [] };
          out.push(current);
        }
        current.rows.push(row);
      } else if (row.lane) {
        current = {
          key: row.lane.id,
          lane: row.lane,
          count: row.childCount ?? 0,
          progress: rollupFor(row.lane),
          rows: [],
        };
        out.push(current);
      }
    }
    return out;
  }, [rows, tasks, dateScope, windowStart, windowEnd]);

  const flatRows = useMemo<GanttRow[]>(
    () =>
      grouping === "flat"
        ? rows.filter(
            (r) =>
              !!r.task &&
              (dateScope === "all" ||
                (toMs(r.task.start) <= windowEnd && toMs(r.task.end) >= windowStart)),
          )
        : [],
    [rows, grouping, dateScope, windowStart, windowEnd],
  );

  // A section earns its card when it shows rows, when the plan has tasks at
  // all and the scope shows everything (an empty lane is still a lane), or
  // when its lane merely sits shut: the parent's model hides a closed
  // lane's rows, and a collapsed card is a folded list, not an absence of
  // tasks. Re-opening one hands the rows straight back.
  const sectionHasContent = (s: MobileSection): boolean =>
    s.rows.length > 0 ||
    (tasks.length > 0 &&
      (dateScope === "all" ||
        (!!s.lane &&
          !isOpenFor(s) &&
          tasks.some((tk) => (tk.lane ?? "") === s.lane!.id))));

  const isEmpty =
    grouping === "flat"
      ? flatRows.length === 0
      : sections.every((s) => !sectionHasContent(s));

  // ── Shared row renderer ───────────────────────────────────────────────────
  const selectionTokens = getGanttSelectionTokens(color);

  // Rows are always card rows: both rungs wear the same anatomy (the flat
  // rung just skips the shell), so a row sits on its own Panel and rounds
  // with it, flush or nested. `lane` colours the surface — the wash, the
  // selection ring, the focus ring — never the layout.
  const renderRow = (row: GanttRow, lane: GanttLane | null): React.ReactNode => {
    const task = row.task;
    if (!task) return null;
    const selected = selectedId === task.id;
    // A row inside a card speaks its lane's colour: the fill, the selection
    // ring and the focus ring are all tints of the lane, so a pressed row
    // reads as the lane's own highlight — never as a white box (the
    // browser's default outline) pinned to the card rim. Flat rows, which
    // wear no lane, keep the chart colour.
    const rowSelection = lane
      ? getGanttSelectionTokens(lane.color ?? color)
      : selectionTokens;

    if (renderMobileTask) {
      return (
        <div
          key={row.key}
          data-row-key={row.key}
          className={classNames(
            "relative flex rounded-md px-2",
          )}
        >
          <button
            type="button"
            onClick={() => onSelect(task.id)}
            aria-pressed={selected || undefined}
            className={classNames(
              // One arc per surface: the pressed row's ring and fill trace
              // the same curve as the panel underneath them — a 6px ring
              // over a 16px panel corner reads as a stray border at the
              // corner. Every row wears its own panel's corner, flush or
              // nested alike.
              "-mx-2 min-w-0 flex-1 cursor-pointer px-2 py-3 text-left rounded-2xl",
              rowSelection.focus,
              selected &&
                classNames(rowSelection.ring, "ring-inset", rowSelection.row),
            )}
          >
            {renderMobileTask(task, lane)}
          </button>
        </div>
      );
    }

    const status = deriveGanttStatus(task);
    const statusColor = statusTones?.[status] ?? DEFAULT_STATUS_TONES[status];
    const barTokens = getGanttBarTokens(statusColor);
    const startMs = toMs(task.start);
    const endMs = toMs(task.end);
    const isOpenGroup = !collapsed.has(task.id);
    const clock = (ms: number) => formatClock(ms, dateLocale);
    const when = (ms: number) =>
      `${formatRelativeDay(ms, nowMs, dateLocale)}, ${clock(ms)}`;

    let sentence: string;
    if (status === "finished") {
      sentence = t("kit.gantt.doneOn", {
        when: formatRelativeDay(endMs, nowMs, dateLocale),
        start: clock(startMs),
        end: clock(endMs),
      });
    } else if (status === "running") {
      sentence = t("kit.gantt.startedOn", { when: when(startMs) });
    } else {
      sentence = t("kit.gantt.startsOn", { when: when(startMs) });
    }

    const statusPill = (
      <span data-gantt-pill={status} className="inline-flex shrink-0">
      <Pill
        size="xs"
        tone={statusColor}
        variant={status === "not-started" ? "outline" : "soft"}
        {...(status === "finished"
          ? { icon: "Check" as const }
          : status === "running"
            ? { icon: <Spinner size="xs" color={statusColor} thickness="thin" /> }
            : {})}
      >
        {task.badge ?? t(STATUS_LABEL_KEYS[status])}
      </Pill>
      </span>
    );

    const extraColumns = columns.filter(
      (c) => c.kind !== "progress" && c.kind !== "owner" && c.key !== "name",
    );

    return (
      <div
        key={row.key}
        data-row-key={row.key}
        className={classNames(
          "relative flex items-start rounded-md px-2",
        )}
      >
        {row.isGroup && (
          // The fold control floats over the header's leading corner — it
          // is part of the header box, so a selected group wears its ring
          // around the chevron too (the fold sits inside the frame, never
          // stranded outside it, as the reference app draws it). Floating
          // rather than flexing keeps the ring flush with the item edges.
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse(task.id, isOpenGroup);
            }}
            aria-expanded={isOpenGroup}
            aria-label={task.name}
            className={classNames(
              "absolute left-1 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800",
              rowSelection.focus,
            )}
          >
            <ChevronRight
              className={classNames("h-3.5 w-3.5 transition-transform", isOpenGroup && "rotate-90")}
            />
          </button>
        )}
        <button
          type="button"
          onClick={() => onSelect(task.id)}
          aria-pressed={selected || undefined}
            className={classNames(
            // Every row shares its panel's arc — one curve, no stray
            // border at the corner (see the custom renderer).
            "-mx-2 min-w-0 flex-1 cursor-pointer px-2 py-3 text-left rounded-2xl",
            row.isGroup && "pl-10",
            rowSelection.focus,
            selected &&
              classNames(rowSelection.ring, "ring-inset", rowSelection.row),
          )}
        >
          {status === "milestone" && (
            <span
              aria-hidden="true"
              className={classNames("mr-1.5 inline-block h-1.5 w-1.5 rotate-45 align-middle", barTokens.fill)}
            />
          )}
          <span
            className={classNames(
              "block truncate text-sm",
              row.isGroup
                ? "font-semibold text-neutral-900 dark:text-white"
                : "font-medium text-neutral-800 dark:text-neutral-100",
            )}
          >
            {task.name}
          </span>
          <span className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            {showStatus && statusPill}
            {showTimes && (
              <span className="truncate text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                {sentence}
              </span>
            )}
            {task.owner && (
              <span className="ml-auto truncate text-[11px] text-neutral-400 dark:text-neutral-500">
                {task.owner}
              </span>
            )}
          </span>
          {showTimeBar && status === "running" && (
            <span aria-hidden="true" data-gantt-timebar="" className="mt-2 flex items-center gap-2">
              <span className="w-10 shrink-0 text-[10px] font-medium tabular-nums text-neutral-400 dark:text-neutral-500">
                {clock(startMs)}
              </span>
              <span className="relative block h-1 flex-1 rounded-full bg-neutral-200 dark:bg-neutral-700">
                <span
                  className={classNames("absolute inset-y-0 left-0 rounded-full", barTokens.fill)}
                  style={{ width: `${Math.round(Math.min(Math.max(task.progress ?? 0, 0), 1) * 100)}%` }}
                />
                <span
                  className={classNames(
                    "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white dark:bg-neutral-900",
                    barTokens.rim,
                  )}
                  style={{ left: `${Math.round(Math.min(Math.max(task.progress ?? 0, 0), 1) * 100)}%` }}
                />
              </span>
              <span className="w-8 shrink-0 text-right text-[10px] font-medium text-neutral-400 dark:text-neutral-500">
                {t("kit.gantt.now")}
              </span>
            </span>
          )}
          {extraColumns.length > 0 && task.values != null ? (
            <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              {extraColumns.map((c) => (
                <span key={c.key} className="truncate">
                  {renderCell
                    ? renderCell(task.values?.[c.key], task, c)
                    : String(task.values?.[c.key] ?? "—")}
                </span>
              ))}
            </span>
          ) : null}
        </button>
      </div>
    );
  };

  // ── Feed (lane cards, flat card stacks) ─────────────────────────────────
  // Not memoized per item: the row renderers close over selection, collapse
  // and the render overrides, and a phone-sized list re-renders cheaply
  // anyway — a stale memo here would render a stale selection far more
  // expensively. The window over the items pages; it does not virtualize
  // (the reference phone app appends too, and a lane card is a disclosure,
  // not a row to recycle).
  const feedItems: FeedItem[] =
    grouping === "flat" ? buildFlatFamilies(flatRows) : sections
          .filter(sectionHasContent)
          .map((section) => ({ kind: "lane" as const, section }));

  const [visible, setVisible] = useState(MOBILE_PAGE_SIZE);
  const windowKey = `${grouping}|${dateScope}`;
  const windowKeyRef = useRef(windowKey);
  if (windowKeyRef.current !== windowKey) {
    // The paging window belongs to the list it pages: switching grouping or
    // scope starts from the first page again, adjusted during render.
    windowKeyRef.current = windowKey;
    setVisible(MOBILE_PAGE_SIZE);
  }
  const shown = feedItems.slice(0, visible);
  const hasMore = shown.length < feedItems.length;
  const loadMore = useCallback(async () => {
    setVisible((v) => v + MOBILE_PAGE_SIZE);
  }, []);

  // A lane card's list is a stack, not a table: a row owns its descendants
  // the way the card owns the rows — sub items render INSIDE the parent's
  // Panel, one rung deeper on the nesting ladder, so containment reads as
  // surface instead of indentation guesses. A collapsed group simply has no
  // descendants in `rows`, so the walk stops at whatever the fold shows.
  const renderStack = (
    list: GanttRow[],
    lane: GanttLane | null,
    top: boolean,
  ): React.ReactNode[] => {
    const out: React.ReactNode[] = [];
    let i = 0;
    while (i < list.length) {
      const r = list[i];
      let j = i + 1;
      while (j < list.length && list[j].depth > r.depth) j += 1;
      const node = renderRow(r, lane);
      if (node) {
        out.push(
          <Panel
            key={r.key}
            data-gantt-item={r.key}
            variant="tonal"
            tone={lane?.color ?? color}
            corner="rounded-md"
            padding="none"
            raisedSurface={top}
            // Never its own scroll area: an `overflow-auto` body is a
            // square-cornered clip box sitting on the panel's border box,
            // and it shears the selected row's rounded corners into
            // squares at the rim. The card owns the scrolling.
            scrollable={false}
          >
            {node}
            {j > i + 1 && (
              <div className="space-y-1 p-1">
                {renderStack(list.slice(i + 1, j), lane, false)}
              </div>
            )}
          </Panel>,
        );
      }
      i = j;
    }
    return out;
  };

  const renderLaneCard = (s: MobileSection): React.ReactNode => {
    const lane = s.lane;
    const laneColor = lane?.color ?? color;
    const stats = { taskCount: s.count, progress: s.progress };
    return (
      <CollapsiblePanel
        data-gantt-lane-card={s.key}
        className="w-full"
        variant="tonal"
        tone={laneColor}
        corner="rounded-md"
        raisedSurface
        expanded={isOpenFor(s)}
        onToggle={(next) => handleToggle(s.key, next)}
        headerLabel={lane ? lane.label : labels.task}
        title={
          lane ? (
            renderMobileLane ? (
              renderMobileLane(lane, stats)
            ) : (
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={classNames(
                    "truncate font-semibold",
                    getGanttLaneTokens(laneColor).label,
                  )}
                >
                  {lane.label}
                </span>
                {laneCount && (
                  <Pill size="xs" variant="outline">
                    {t("kit.gantt.taskCount", { count: s.count })}
                  </Pill>
                )}
              </span>
            )
          ) : (
            <span className="truncate font-semibold text-neutral-700 dark:text-neutral-200">
              {labels.task}
            </span>
          )
        }
        subtitle={lane?.description}
        actions={
          laneProgress && lane && !renderMobileLane ? (
            <span className="flex w-28 shrink-0 items-center gap-2" aria-hidden="true">
              <Progress
                value={Math.round(Math.min(Math.max(s.progress, 0), 1) * 100)}
                size="xs"
                color={laneColor}
                barClassName="h-1"
              />
              <span className="w-8 shrink-0 text-right text-[11px] font-semibold tabular-nums text-neutral-500 dark:text-neutral-400">
                {Math.round(Math.min(Math.max(s.progress, 0), 1) * 100)}%
              </span>
            </span>
          ) : undefined
        }
        // The rows keep their own `px-4` and the content keeps the card's
        // inset on top: a card is a surface, and its list sits inside its
        // padding rather than flush to the rim.
        // A lane grows tall before it scrolls inside its card: the default
        // 320px cap would trap a phone screen's worth of rows.
        contentMaxHeight={560}
        // The list runs to the width: the rows take the lane and the card
        // keeps only a thumb's worth of inset — the selected box then reads
        // the same size as the rules above and below it.
        padding="xs"
        // ...and the card's own horizontal inset is refunded: the selection
        // ring is only honest when it spans the card's full content width,
        // so the body drops its left/right padding and the rows run flush to
        // the card's border on both edges. The vertical rhythm (p-2 sm:p-3
        // top/bottom, the thumb's lane) stays.
        contentClassName="px-0 sm:px-0"
      >
        <div data-gantt-section={s.key} className="my-1 space-y-1">
          {renderStack(s.rows, lane, true)}
        </div>
      </CollapsiblePanel>
    );
  };

  const renderFeedItem = (item: FeedItem): React.ReactNode =>
    item.kind === "lane" ? (
      renderLaneCard(item.section)
    ) : (
      // The flat rung is the lane card's anatomy minus the shell: the same
      // stack — root raised off the feed, children contained by their
      // parent's own panel — just no lane around it. No hairlines either:
      // surfaces, not rules, say what belongs to what.
      // `data-gantt-flat-card` names the feed's paging unit — the family
      // — the way `data-gantt-lane-card` names a lane's.
      <div data-gantt-flat-card={item.rows[0]!.key} className="my-1 space-y-1">
        {renderStack(item.rows, null, true)}
      </div>
    );

  // ── Controls ──────────────────────────────────────────────────────────────
  // The control strip's two switches are one component: a segmented
  // MultiToggle reads as exactly what it is — a choice between named
  // alternatives with a sliding indicator — and its radiogroup semantics
  // are the honest ones (a Tabs `tablist` promises tab panels these
  // switches never own).
  const groupOptions: MultiToggleOption[] = [
    { value: "lane", label: t("kit.gantt.groupLane"), disabled: loading },
    { value: "flat", label: t("kit.gantt.groupFlat"), disabled: loading },
  ];
  const scopeOptions: MultiToggleOption[] = [
    { value: "today", label: labels.today, disabled: loading },
    { value: "week", label: t("kit.gantt.scopeWeek"), disabled: loading },
    { value: "all", label: t("kit.gantt.scopeAll"), disabled: loading },
  ];

  const showControlsRow =
    showGrouping ||
    showDateScope ||
    (headerActionsAlign === "end" && !loading && hasNode(headerActions));

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-gantt-mobile>
      {/* ── Header strip — mirrors the chart's (icon tile, eyebrow + title,
            actions), minus the zoom selector, which the list has no use
            for. Host chrome vanishes while loading, exactly as up there. ── */}
      {(hasNode(icon) || title != null || subtitle != null || (hasNode(actions)) ||
        (headerActionsAlign === "start" && hasNode(headerActions))) && (
        <div
          className={classNames(
            "flex shrink-0 items-center gap-3 border-b px-4 py-3",
            hairline,
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {hasNode(icon) && (
              <div
                className={classNames(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  getSurfaceVariantClasses(variant, tone),
                )}
              >
                {icon}
              </div>
            )}
            {(title != null || subtitle != null) && (
              <div className="min-w-0">
                {subtitle != null && (
                  <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    {subtitle}
                  </div>
                )}
                {title != null && (
                  <div className="truncate text-lg font-semibold text-neutral-900 dark:text-white">
                    {title}
                  </div>
                )}
              </div>
            )}
            {headerActionsAlign === "start" && !loading && hasNode(headerActions) && (
              <div
                data-gantt-header-region="start"
                className="flex shrink-0 items-center gap-2"
              >
                {headerActions}
              </div>
            )}
          </div>
          {hasNode(actions) && !loading && (
            <div className="flex shrink-0 items-center gap-2">{actions}</div>
          )}
        </div>
      )}

      {/* ── Controls row — the window and the grouping, one tap away. ── */}
      {showControlsRow && (
        <div
          className={classNames(
            "flex shrink-0 items-center gap-2 border-b px-4 py-2",
            hairline,
          )}
        >
          {showGrouping && (
            <MultiToggle
              options={groupOptions}
              value={grouping}
              onChange={(value) => changeGrouping(value as GanttMobileGrouping)}
              size="sm"
              tone={color}
              aria-label={t("kit.gantt.groupAria")}
            />
          )}
          {showDateScope && (
            <MultiToggle
              options={scopeOptions}
              value={dateScope}
              onChange={(value) => changeScope(value as GanttMobileDateScope)}
              size="sm"
              tone={color}
              aria-label={t("kit.gantt.scopeAria")}
            />
          )}
          {headerActionsAlign === "end" && !loading && hasNode(headerActions) && (
            <div data-gantt-header-region="end" className="ml-auto flex shrink-0 items-center gap-2">
              {headerActions}
            </div>
          )}
        </div>
      )}

      {/* ── Body — the one loading/empty/list contract, same as the chart. ── */}
      <div className="relative min-h-0 flex-1">
        {loading && loaderType === "skeleton" ? (
          loadingState ?? <GanttMobileSkeleton />
        ) : !loading && isEmpty ? (
          <div
            data-gantt-empty
            className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500"
          >
            {emptyState ?? labels.empty}
          </div>
        ) : (
          <InfiniteScrollPanel<FeedItem>
            items={shown}
            hasMore={hasMore}
            onLoadMore={loadMore}
            renderItem={renderFeedItem}
            getItemKey={(item) =>
              item.kind === "lane" ? item.section.key : item.rows[0]!.key
            }
            layout="list"
            variant="plain"
            gap="sm"
            showEndMarker={false}
            className="gantt-mobile-scroll"
            bodyClassName="overscroll-contain"
            // The lane cards refund the thumb lane themselves (their rows
            // run flush to the card edge), so the feed does not also pay the
            // ScrollArea's reserved 10px — that dead strip is what made the
            // selection look short of the card it paints on.
            gutter={false}
            // And no thumb over the feed at all: this is the phone rung —
            // touch and wheel scroll it without one, while a grey thumb
            // floating at the cards' right edge reads as a selection cut
            // short of its own card. Nothing is hidden that anyone grabs.
            scrollbarVariant="hidden"
          />
        )}
        {loading && loaderType !== "skeleton" && (
          <div
            data-gantt-loader
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <Loader variant={loaderType as LoaderVariant} color={color} />
          </div>
        )}
      </div>
    </div>
  );
};

GanttMobileList.displayName = "GanttMobileList";

/** Skeleton twin of `GanttSkeleton` — same shimmer, list-shaped. */
const GanttMobileSkeleton: React.FC = () => (
  <div
    data-gantt-skeleton
    className="h-full animate-pulse space-y-4 overflow-hidden p-4 motion-reduce:animate-none"
    aria-busy="true"
  >
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="space-y-2">
        <div
          className="h-3.5 w-1/3 rounded-full bg-neutral-200 dark:bg-neutral-700"
          style={{ width: `${30 + ((i * 37) % 35)}%` }}
        />
        <div
          className="h-3 w-2/3 rounded-full bg-neutral-100 dark:bg-neutral-800"
          style={{ width: `${45 + ((i * 29) % 40)}%` }}
        />
        <div className="flex items-center gap-2">
          <div className="h-4 w-16 rounded-full bg-neutral-200/80 dark:bg-neutral-700/60" />
          <div className="h-2 flex-1 rounded-full bg-neutral-100 dark:bg-neutral-800" />
        </div>
      </div>
    ))}
  </div>
);
